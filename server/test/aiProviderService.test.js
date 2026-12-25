const test = require('node:test');
const assert = require('node:assert/strict');
const axios = require('axios');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { callAI, cleanOutput, resolveProviderConfig } = require('../services/aiProviderService');
const { RESUME_ANALYSIS_SCHEMA } = require('../services/schemas/resumeAnalysis.schema');
const { runATSScannerAgent } = require('../services/agents/atsScannerAgent');

const VALID_RESUME_ANALYSIS = {
  match_score: 82,
  ats_formatting_score: 91,
  matching_keywords: ['JavaScript', 'React'],
  missing_keywords: ['Kubernetes'],
  suggestions: [
    'Add quantified outcomes to the most relevant project bullets.',
    'Move the strongest matching skills into a clearly labeled skills section.',
    'Use standard headings so applicant tracking systems can parse experience reliably.'
  ],
  bullet_improvements: [
    {
      original: 'Built a web application.',
      improved: 'Built a React application that served 5,000 monthly users.',
      reason: 'Adds a concrete outcome and relevant implementation detail.'
    }
  ],
  executive_summary: 'The candidate has a strong technical overlap with the role and should clarify measurable outcomes.'
};

function makeGeminiResponse(text, finishReason = 'STOP') {
  return {
    response: {
      candidates: [{
        index: 0,
        finishReason,
        content: { parts: [{ text }] }
      }]
    }
  };
}

test('platform requests use only the server-configured provider key', () => {
  const originalProvider = process.env.DEFAULT_AI_PROVIDER;
  const originalGeminiKey = process.env.GEMINI_API_KEY;
  const originalOpenRouterKey = process.env.OPENROUTER_API_KEY;
  const originalGeminiModel = process.env.DEFAULT_GEMINI_MODEL;

  process.env.DEFAULT_AI_PROVIDER = 'gemini';
  process.env.GEMINI_API_KEY = 'server-test-key';
  process.env.OPENROUTER_API_KEY = 'other-server-test-key';
  delete process.env.DEFAULT_GEMINI_MODEL;

  try {
    const config = resolveProviderConfig({
      billingMode: 'platform',
      provider: 'openrouter',
      apiKey: 'client-supplied-key'
    });
    assert.equal(config.provider, 'gemini');
    assert.equal(config.apiKey, 'server-test-key');
    assert.equal(config.model, 'gemini-3.8-flash');
  } finally {
    if (originalProvider === undefined) delete process.env.DEFAULT_AI_PROVIDER;
    else process.env.DEFAULT_AI_PROVIDER = originalProvider;
    if (originalGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalGeminiKey;
    if (originalOpenRouterKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = originalOpenRouterKey;
    if (originalGeminiModel === undefined) delete process.env.DEFAULT_GEMINI_MODEL;
    else process.env.DEFAULT_GEMINI_MODEL = originalGeminiModel;
  }
});

test('BYOK requests require a user key and never fall back to platform credentials', () => {
  const originalGeminiKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'server-test-key';

  try {
    assert.throws(
      () => resolveProviderConfig({ billingMode: 'byok', provider: 'gemini' }),
      /Add your provider API key/
    );
    assert.equal(
      resolveProviderConfig({
        billingMode: 'byok',
        provider: 'gemini',
        apiKey: 'user-test-key'
      }).apiKey,
      'user-test-key'
    );
  } finally {
    if (originalGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalGeminiKey;
  }
});

test('NVIDIA NIM can be selected as the platform provider', () => {
  const originalProvider = process.env.DEFAULT_AI_PROVIDER;
  const originalNvidiaKey = process.env.NVIDIA_API_KEY;

  process.env.DEFAULT_AI_PROVIDER = 'nvidia';
  process.env.NVIDIA_API_KEY = 'server-nvidia-test-key';

  try {
    const config = resolveProviderConfig({ billingMode: 'platform' });
    assert.equal(config.provider, 'nvidia');
    assert.equal(config.apiKey, 'server-nvidia-test-key');
    assert.equal(config.model, 'deepseek-ai/deepseek-v4-flash');
  } finally {
    if (originalProvider === undefined) delete process.env.DEFAULT_AI_PROVIDER;
    else process.env.DEFAULT_AI_PROVIDER = originalProvider;
    if (originalNvidiaKey === undefined) delete process.env.NVIDIA_API_KEY;
    else process.env.NVIDIA_API_KEY = originalNvidiaKey;
  }
});

test('NVIDIA requests use the official chat endpoint and selected billing key', async () => {
  const originalProvider = process.env.DEFAULT_AI_PROVIDER;
  const originalNvidiaKey = process.env.NVIDIA_API_KEY;
  const originalPost = axios.post;
  const requests = [];
  process.env.DEFAULT_AI_PROVIDER = 'nvidia';
  process.env.NVIDIA_API_KEY = 'server-nvidia-test-key';
  axios.post = async (...args) => {
    requests.push(args);
    return { data: { choices: [{ message: { content: '{"result":"ok"}' } }] } };
  };

  try {
    const platformResult = await callAI({
      billingMode: 'platform',
      systemPrompt: 'system',
      userPrompt: 'platform request',
      jsonFormat: true
    });
    const userResult = await callAI({
      billingMode: 'byok',
      provider: 'nvidia',
      apiKey: 'user-nvidia-test-key',
      model: 'meta/llama-3.3-70b-instruct',
      systemPrompt: 'system',
      userPrompt: 'user request',
      jsonFormat: true
    });

    assert.deepEqual(platformResult, { result: 'ok' });
    assert.deepEqual(userResult, { result: 'ok' });
    assert.equal(requests[0][0], 'https://integrate.api.nvidia.com/v1/chat/completions');
    assert.equal(requests[0][2].headers.Authorization, 'Bearer server-nvidia-test-key');
    assert.equal(requests[1][2].headers.Authorization, 'Bearer user-nvidia-test-key');
    assert.equal(requests[1][1].model, 'meta/llama-3.3-70b-instruct');
  } finally {
    axios.post = originalPost;
    if (originalProvider === undefined) delete process.env.DEFAULT_AI_PROVIDER;
    else process.env.DEFAULT_AI_PROVIDER = originalProvider;
    if (originalNvidiaKey === undefined) delete process.env.NVIDIA_API_KEY;
    else process.env.NVIDIA_API_KEY = originalNvidiaKey;
  }
});

test('local mode does not require or use a provider key', async () => {
  const result = await callAI({
    billingMode: 'local',
    systemPrompt: 'test',
    userPrompt: 'test'
  });
  assert.equal(result, null);
});

test('platform mode fails explicitly when the server provider key is missing', async () => {
  const originalProvider = process.env.DEFAULT_AI_PROVIDER;
  const originalGeminiKey = process.env.GEMINI_API_KEY;

  process.env.DEFAULT_AI_PROVIDER = 'gemini';
  delete process.env.GEMINI_API_KEY;
  try {
    await assert.rejects(
      callAI({ billingMode: 'platform', systemPrompt: 'test', userPrompt: 'test' }),
      /JobTrack AI is not configured/
    );
  } finally {
    if (originalProvider === undefined) delete process.env.DEFAULT_AI_PROVIDER;
    else process.env.DEFAULT_AI_PROVIDER = originalProvider;
    if (originalGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalGeminiKey;
  }
});

test('Gemini retries a transient 503 before returning a successful response', async () => {
  const originalProvider = process.env.DEFAULT_AI_PROVIDER;
  const originalGeminiKey = process.env.GEMINI_API_KEY;
  const originalModelFactory = GoogleGenerativeAI.prototype.getGenerativeModel;
  let attempts = 0;
  process.env.DEFAULT_AI_PROVIDER = 'gemini';
  process.env.GEMINI_API_KEY = 'server-test-key';
  GoogleGenerativeAI.prototype.getGenerativeModel = () => ({
    generateContent: async () => {
      attempts += 1;
      if (attempts === 1) {
        const error = new Error('temporary unavailable');
        error.status = 503;
        throw error;
      }
      return makeGeminiResponse('{"result":"ok"}');
    }
  });

  try {
    const result = await callAI({
      billingMode: 'platform',
      systemPrompt: 'system',
      userPrompt: 'resume analysis',
      jsonFormat: true
    });
    assert.deepEqual(result, { result: 'ok' });
    assert.equal(attempts, 2);
  } finally {
    GoogleGenerativeAI.prototype.getGenerativeModel = originalModelFactory;
    if (originalProvider === undefined) delete process.env.DEFAULT_AI_PROVIDER;
    else process.env.DEFAULT_AI_PROVIDER = originalProvider;
    if (originalGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalGeminiKey;
  }
});

test('Gemini receives its supported response schema and response text comes from the candidate', async () => {
  const originalProvider = process.env.DEFAULT_AI_PROVIDER;
  const originalGeminiKey = process.env.GEMINI_API_KEY;
  const originalModelFactory = GoogleGenerativeAI.prototype.getGenerativeModel;
  let modelOptions;
  process.env.DEFAULT_AI_PROVIDER = 'gemini';
  process.env.GEMINI_API_KEY = 'server-test-key';
  GoogleGenerativeAI.prototype.getGenerativeModel = (options) => {
    modelOptions = options;
    return {
      generateContent: async () => makeGeminiResponse(JSON.stringify(VALID_RESUME_ANALYSIS))
    };
  };

  try {
    const result = await callAI({
      billingMode: 'platform',
      systemPrompt: 'system',
      userPrompt: 'resume analysis',
      jsonFormat: true,
      jsonSchema: RESUME_ANALYSIS_SCHEMA
    });
    assert.deepEqual(result, VALID_RESUME_ANALYSIS);
    assert.equal(modelOptions.generationConfig.responseMimeType, 'application/json');
    assert.equal(modelOptions.generationConfig.responseSchema.properties.match_score.type, 'integer');
    assert.equal(modelOptions.generationConfig.responseSchema.minimum, undefined);
  } finally {
    GoogleGenerativeAI.prototype.getGenerativeModel = originalModelFactory;
    if (originalProvider === undefined) delete process.env.DEFAULT_AI_PROVIDER;
    else process.env.DEFAULT_AI_PROVIDER = originalProvider;
    if (originalGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalGeminiKey;
  }
});

test('Gemini blocked responses return an explicit blocked error', async () => {
  const originalProvider = process.env.DEFAULT_AI_PROVIDER;
  const originalGeminiKey = process.env.GEMINI_API_KEY;
  const originalModelFactory = GoogleGenerativeAI.prototype.getGenerativeModel;
  process.env.DEFAULT_AI_PROVIDER = 'gemini';
  process.env.GEMINI_API_KEY = 'server-test-key';
  GoogleGenerativeAI.prototype.getGenerativeModel = () => ({
    generateContent: async () => ({
      response: {
        promptFeedback: { blockReason: 'SAFETY' },
        candidates: []
      }
    })
  });

  try {
    await assert.rejects(
      callAI({
        billingMode: 'platform',
        systemPrompt: 'system',
        userPrompt: 'resume analysis',
        jsonFormat: true
      }),
      { code: 'AI_RESPONSE_BLOCKED', status: 422 }
    );
  } finally {
    GoogleGenerativeAI.prototype.getGenerativeModel = originalModelFactory;
    if (originalProvider === undefined) delete process.env.DEFAULT_AI_PROVIDER;
    else process.env.DEFAULT_AI_PROVIDER = originalProvider;
    if (originalGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalGeminiKey;
  }
});

test('every configured provider rejects schema-invalid resume output', async () => {
  const originalProvider = process.env.DEFAULT_AI_PROVIDER;
  const originalOpenRouterKey = process.env.OPENROUTER_API_KEY;
  const originalNvidiaKey = process.env.NVIDIA_API_KEY;
  const originalPost = axios.post;
  axios.post = async () => ({
    data: { choices: [{ message: { content: JSON.stringify({ ...VALID_RESUME_ANALYSIS, match_score: 101 }) } }] }
  });

  try {
    for (const provider of ['openrouter', 'nvidia']) {
      process.env.DEFAULT_AI_PROVIDER = provider;
      if (provider === 'openrouter') process.env.OPENROUTER_API_KEY = 'server-openrouter-test-key';
      else process.env.NVIDIA_API_KEY = 'server-nvidia-test-key';

      await assert.rejects(
        callAI({
          billingMode: 'platform',
          systemPrompt: 'system',
          userPrompt: 'resume analysis',
          jsonFormat: true,
          jsonSchema: RESUME_ANALYSIS_SCHEMA
        }),
        { code: 'AI_OUTPUT_INVALID' }
      );
    }
  } finally {
    axios.post = originalPost;
    if (originalProvider === undefined) delete process.env.DEFAULT_AI_PROVIDER;
    else process.env.DEFAULT_AI_PROVIDER = originalProvider;
    if (originalOpenRouterKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = originalOpenRouterKey;
    if (originalNvidiaKey === undefined) delete process.env.NVIDIA_API_KEY;
    else process.env.NVIDIA_API_KEY = originalNvidiaKey;
  }
});

test('resume schema rejects extra fields instead of accepting an approximate shape', () => {
  assert.throws(
    () => cleanOutput(JSON.stringify({ ...VALID_RESUME_ANALYSIS, extra: 'unexpected' }), true, RESUME_ANALYSIS_SCHEMA),
    { code: 'AI_OUTPUT_INVALID' }
  );
});

test('ATS analysis retries invalid model output and returns only schema-valid data', async () => {
  const originalModelFactory = GoogleGenerativeAI.prototype.getGenerativeModel;
  let attempts = 0;
  GoogleGenerativeAI.prototype.getGenerativeModel = () => ({
    generateContent: async () => {
      attempts += 1;
      return makeGeminiResponse(attempts === 1
        ? '{"match_score":82}'
        : JSON.stringify(VALID_RESUME_ANALYSIS));
    }
  });

  try {
    const result = await runATSScannerAgent({
      resumeText: 'A software engineer with React and JavaScript experience.',
      jobDescription: 'Looking for a React and JavaScript software engineer.',
      providerOptions: {
        billingMode: 'byok',
        provider: 'gemini',
        apiKey: 'user-test-key'
      }
    });
    assert.equal(attempts, 2);
    assert.equal(result.match_score, VALID_RESUME_ANALYSIS.match_score);
    assert.equal(result.engine, 'AI Agent (Gemini)');
    assert.equal(Object.hasOwn(result, 'extra'), false);
  } finally {
    GoogleGenerativeAI.prototype.getGenerativeModel = originalModelFactory;
  }
});

test('ATS analysis stops after its bounded output attempts instead of using a heuristic result', async () => {
  const originalModelFactory = GoogleGenerativeAI.prototype.getGenerativeModel;
  let attempts = 0;
  GoogleGenerativeAI.prototype.getGenerativeModel = () => ({
    generateContent: async () => {
      attempts += 1;
      return makeGeminiResponse('{"match_score":82}');
    }
  });

  try {
    await assert.rejects(
      runATSScannerAgent({
        resumeText: 'A software engineer with React and JavaScript experience.',
        jobDescription: 'Looking for a React and JavaScript software engineer.',
        providerOptions: {
          billingMode: 'byok',
          provider: 'gemini',
          apiKey: 'user-test-key'
        }
      }),
      { code: 'AI_OUTPUT_INVALID' }
    );
    assert.equal(attempts, 3);
  } finally {
    GoogleGenerativeAI.prototype.getGenerativeModel = originalModelFactory;
  }
});

test('ATS heuristic analysis is available when local mode is explicitly selected', async () => {
  const result = await runATSScannerAgent({
    resumeText: 'A software engineer with React and JavaScript experience.',
    jobDescription: 'Looking for a React and JavaScript software engineer.',
    providerOptions: { billingMode: 'local' }
  });
  assert.equal(result.engine, 'Intelligent Heuristic NLP Engine (Offline / Safe Mode)');
  assert.equal(typeof result.match_score, 'number');
});
