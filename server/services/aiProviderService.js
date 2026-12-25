const axios = require('axios');
const Ajv = require('ajv');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const ajv = new Ajv({ allErrors: true, strict: true });
const schemaValidators = new WeakMap();

function getErrorStatus(error) {
  const status = Number(error.status || error.response?.status);
  return Number.isInteger(status) ? status : null;
}

function isRetryableGeminiStatus(status) {
  return status === 408 || status === 429 || (status >= 500 && status <= 599);
}

async function generateGeminiContentWithRetry(model, userPrompt) {
  const maxAttempts = 3;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      return await model.generateContent(userPrompt);
    } catch (error) {
      const status = getErrorStatus(error);
      if (!isRetryableGeminiStatus(status) || attempt === maxAttempts - 1) {
        error.geminiAttempts = attempt + 1;
        throw error;
      }

      const backoffMs = 1000 * (2 ** attempt) + Math.floor(Math.random() * 250);
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
    }
  }

  throw new Error('Gemini retry loop ended unexpectedly.');
}

function aiError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function aiOutputError(message, validationIssues = []) {
  const error = aiError(message, 502);
  error.code = 'AI_OUTPUT_INVALID';
  error.validationIssues = validationIssues;
  return error;
}

function providerRequestError(providerName, error) {
  const status = getErrorStatus(error);
  const statusText = status ? ` (HTTP ${status})` : '';
  const retryMessage = status === 429 || (status >= 500 && status <= 599)
    ? ' The provider may be temporarily unavailable or rate-limited; retry shortly.'
    : ' Check the API key, model, and provider billing.';
  const message = providerName === 'OpenRouter'
    ? `OpenRouter could not complete this request${statusText}.${retryMessage}`
    : providerName === 'NVIDIA NIM'
      ? `NVIDIA NIM could not complete this request${statusText}.${retryMessage}`
      : `Gemini could not complete this request${statusText}.${retryMessage}`;
  return aiError(message, status === 429 ? 429 : status && status < 500 ? 502 : 503);
}

function getOpenAIResponseText(response, providerName) {
  const content = response?.data?.choices?.[0]?.message?.content;
  if (typeof content === 'string' && content.trim()) return content;
  if (Array.isArray(content)) {
    const text = content
      .map((part) => (typeof part === 'string' ? part : part?.text))
      .filter((part) => typeof part === 'string')
      .join('');
    if (text.trim()) return text;
  }
  throw aiOutputError(`${providerName} returned no usable text. Please retry.`);
}

function extractGeminiText(response) {
  const blockReason = response?.promptFeedback?.blockReason;
  if (blockReason && blockReason !== 'BLOCK_REASON_UNSPECIFIED') {
    const error = aiError(`Gemini blocked the prompt (${blockReason}). Edit the resume or job description and try again.`, 422);
    error.code = 'AI_RESPONSE_BLOCKED';
    throw error;
  }

  const candidate = response?.candidates?.[0];
  if (!candidate) {
    throw aiOutputError('Gemini returned no candidate response. Please retry.');
  }

  const finishReason = candidate.finishReason;
  if (finishReason && !['STOP', 'FINISH_REASON_UNSPECIFIED'].includes(finishReason)) {
    if (['SAFETY', 'RECITATION', 'BLOCKLIST', 'PROHIBITED_CONTENT', 'SPII', 'IMAGE_SAFETY'].includes(finishReason)) {
      const error = aiError(`Gemini blocked the response (${finishReason}). Edit the resume or job description and try again.`, 422);
      error.code = 'AI_RESPONSE_BLOCKED';
      throw error;
    }
    throw aiOutputError(
      `Gemini did not finish its response (${finishReason}). Please retry.`,
      ['complete response']
    );
  }

  const text = (candidate.content?.parts || [])
    .map((part) => part?.text)
    .filter((part) => typeof part === 'string')
    .join('');
  if (!text.trim()) {
    throw aiOutputError('Gemini returned an empty response. Please retry.');
  }
  return text;
}

function toGeminiResponseSchema(schema) {
  const geminiFields = ['type', 'description', 'nullable', 'enum', 'required'];
  const converted = {};

  for (const field of geminiFields) {
    if (schema[field] !== undefined) converted[field] = schema[field];
  }
  if (schema.items) converted.items = toGeminiResponseSchema(schema.items);
  if (schema.properties) {
    converted.properties = Object.fromEntries(
      Object.entries(schema.properties).map(([key, value]) => [key, toGeminiResponseSchema(value)])
    );
  }
  return converted;
}

function getPlatformAIStatus() {
  const provider = String(process.env.DEFAULT_AI_PROVIDER || 'gemini').toLowerCase();
  const key = provider === 'openrouter'
    ? process.env.OPENROUTER_API_KEY
    : provider === 'nvidia'
      ? process.env.NVIDIA_API_KEY
    : provider === 'gemini'
      ? process.env.GEMINI_API_KEY
      : '';
  const platformAvailable = ['gemini', 'openrouter', 'nvidia'].includes(provider) && Boolean(
    key && key.trim() && !/^your_.*_here$/i.test(key.trim())
  );
  const configuredLimit = Number.parseInt(process.env.PLATFORM_AI_DAILY_LIMIT || '20', 10);

  return {
    platformAvailable,
    platformProvider: platformAvailable ? provider : null,
    dailyLimit: Number.isInteger(configuredLimit) && configuredLimit > 0 ? configuredLimit : null
  };
}

function resolveProviderConfig({ billingMode = 'platform', provider, apiKey, model }) {
  const mode = String(billingMode || 'platform').toLowerCase();

  if (mode === 'local') {
    return { mode };
  }

  if (mode === 'byok') {
    const selectedProvider = String(provider || '').toLowerCase();
    if (!['gemini', 'openrouter', 'nvidia'].includes(selectedProvider)) {
      throw aiError('Choose Gemini, OpenRouter, or NVIDIA for your own API key.', 400);
    }
    if (!apiKey || !String(apiKey).trim()) {
      throw aiError('Add your provider API key to use your own billing.', 400);
    }
    return {
      mode,
      provider: selectedProvider,
      apiKey: String(apiKey).trim(),
      model: model ? String(model).trim() : null
    };
  }

  if (mode !== 'platform') {
    throw aiError('Unsupported AI billing mode.', 400);
  }

  const status = getPlatformAIStatus();
  const selectedProvider = String(process.env.DEFAULT_AI_PROVIDER || 'gemini').toLowerCase();
  const platformKey = selectedProvider === 'openrouter'
    ? process.env.OPENROUTER_API_KEY
    : selectedProvider === 'nvidia'
      ? process.env.NVIDIA_API_KEY
      : process.env.GEMINI_API_KEY;

  if (!status.platformAvailable) {
    throw aiError('JobTrack AI is not configured yet. Choose your own API key or contact the administrator.', 503);
  }

  if (!['gemini', 'openrouter', 'nvidia'].includes(selectedProvider)) {
    throw aiError('The JobTrack AI provider configuration is invalid.', 500);
  }

  return {
    mode,
    provider: selectedProvider,
    apiKey: platformKey.trim(),
    model: selectedProvider === 'openrouter'
      ? (process.env.OPENROUTER_MODEL || 'deepseek/deepseek-chat')
      : selectedProvider === 'nvidia'
        ? (process.env.NVIDIA_MODEL || 'deepseek-ai/deepseek-v4-flash')
        : (process.env.DEFAULT_GEMINI_MODEL || 'gemini-3.8-flash')
  };
}

async function callAI({
  systemPrompt,
  userPrompt,
  billingMode = 'platform',
  provider,
  apiKey = null,
  model = null,
  temperature = 0.3,
  jsonFormat = false,
  jsonSchema = null,
}) {
  const config = resolveProviderConfig({ billingMode, provider, apiKey, model });
  if (config.mode === 'local') return null;

  if (config.provider === 'openrouter') {
    let response;
    try {
      response = await axios.post(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          model: config.model || 'deepseek/deepseek-chat',
          messages: [
            { role: 'system', content: systemPrompt + (jsonFormat ? '\nIMPORTANT: Respond with valid JSON only.' : '') },
            { role: 'user', content: userPrompt }
          ],
          temperature,
          ...(jsonFormat ? { response_format: { type: 'json_object' } } : {})
        },
        {
          headers: {
            Authorization: `Bearer ${config.apiKey}`,
            'HTTP-Referer': process.env.CLIENT_URL || 'https://jobtrack-ai.onrender.com',
            'X-Title': 'JobTrack AI',
            'Content-Type': 'application/json'
          },
          timeout: 45000
        }
      );
    } catch (error) {
      console.error('[OpenRouter] AI request failed.');
      throw providerRequestError('OpenRouter', error);
    }
    return cleanOutput(getOpenAIResponseText(response, 'OpenRouter'), jsonFormat, jsonSchema);
  }

  if (config.provider === 'nvidia') {
    let response;
    try {
      response = await axios.post(
        'https://integrate.api.nvidia.com/v1/chat/completions',
        {
          model: config.model || 'deepseek-ai/deepseek-v4-flash',
          messages: [
            { role: 'system', content: systemPrompt + (jsonFormat ? '\nIMPORTANT: Respond with valid JSON only.' : '') },
            { role: 'user', content: userPrompt }
          ],
          temperature
        },
        {
          headers: {
            Authorization: `Bearer ${config.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 45000
        }
      );
    } catch (error) {
      console.error('[NVIDIA NIM] AI request failed.');
      throw providerRequestError('NVIDIA NIM', error);
    }
    return cleanOutput(getOpenAIResponseText(response, 'NVIDIA NIM'), jsonFormat, jsonSchema);
  }

  let result;
  try {
    const genAI = new GoogleGenerativeAI(config.apiKey);
    const geminiModel = genAI.getGenerativeModel({
      model: config.model || 'gemini-3.8-flash',
      systemInstruction: systemPrompt + (jsonFormat ? '\nIMPORTANT: Return valid raw JSON only.' : ''),
      generationConfig: {
        temperature,
        ...(jsonFormat ? { responseMimeType: 'application/json' } : {}),
        ...(jsonSchema ? { responseSchema: toGeminiResponseSchema(jsonSchema) } : {})
      }
    });

    result = await generateGeminiContentWithRetry(geminiModel, userPrompt);
  } catch (error) {
    const status = getErrorStatus(error);
    console.error(
      '[Gemini] AI request failed.',
      status ? `HTTP ${status} after ${error.geminiAttempts || 1} attempt(s)` : ''
    );
    throw providerRequestError('Gemini', error);
  }
  return cleanOutput(extractGeminiText(result?.response), jsonFormat, jsonSchema);
}

function cleanOutput(text, jsonFormat, jsonSchema) {
  if (!jsonFormat && !jsonSchema) return text;
  if (typeof text !== 'string') {
    throw aiOutputError('The AI provider returned no text for the requested output.');
  }

  let cleaned = text.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json\s*/i, '').replace(/\s*```$/, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw aiOutputError('The AI provider returned invalid JSON. Please retry.', ['valid JSON']);
  }

  if (jsonSchema) {
    let validate = schemaValidators.get(jsonSchema);
    if (!validate) {
      validate = ajv.compile(jsonSchema);
      schemaValidators.set(jsonSchema, validate);
    }
    if (!validate(parsed)) {
      const validationIssues = (validate.errors || []).map((issue) => (
        `${issue.instancePath || '/'} ${issue.keyword}`
      ));
      throw aiOutputError('The AI provider response did not match the required resume-analysis schema.', validationIssues);
    }
  }
  return parsed;
}

module.exports = {
  callAI,
  resolveProviderConfig,
  getPlatformAIStatus,
  cleanOutput
};
