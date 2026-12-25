const { callAI } = require('../aiProviderService');

async function runBulletRewriteAgent({ bulletPoint, targetRole, techStack, providerOptions = {} }) {
  const systemPrompt = `You are an elite Tech Career Coach and Executive Resume Writer specializing in FAANG and tier-1 tech company applications.
The user will provide a raw resume bullet point. Rewrite it using Google's XYZ Formula:
"Accomplished [X] as measured by [Y], by doing [Z]"
Return valid JSON with this EXACT structure:
{
  "original": "<original text>",
  "variations": [
    {
      "label": "Metric-Driven (Quantified Impact)",
      "text": "<quantified bullet with percentages, numbers, or scale>",
      "key_takeaway": "<why this converts recruiters>"
    },
    {
      "label": "Engineering & Architecture (Technical Depth)",
      "text": "<bullet highlighting architectural design, concurrency, or reliability>",
      "key_takeaway": "<why this shows senior engineering craftsmanship>"
    },
    {
      "label": "Leadership & Ownership",
      "text": "<bullet emphasizing cross-functional collaboration, mentorship, or end-to-end delivery>",
      "key_takeaway": "<why this demonstrates culture fit>"
    }
  ],
  "power_verbs_suggested": ["<verb1>", "<verb2>", "<verb3>"]
}`;

  const userPrompt = `Target Role: ${targetRole || 'Software Engineer'}
Key Tech Stack / Context: ${techStack || 'Full Stack, React, Node.js, Cloud, Databases'}

RAW BULLET POINT TO ENHANCE:
"${bulletPoint}"`;

  const aiResult = await callAI({
    systemPrompt,
    userPrompt,
    billingMode: providerOptions.billingMode,
    provider: providerOptions.provider,
    apiKey: providerOptions.apiKey,
    model: providerOptions.model,
    jsonFormat: true
  });

  if (aiResult && Array.isArray(aiResult.variations)) {
    return {
      ...aiResult,
      engine: `AI Agent (${providerOptions.provider || 'Gemini/OpenRouter'})`
    };
  }

  // Fallback intelligent template generator
  return {
    original: bulletPoint,
    variations: [
      {
        label: 'Metric-Driven (Quantified Impact)',
        text: `Engineered scalable pipeline for ${bulletPoint.replace(/^(worked on|created|built|developed|made)\s*/i, '')}; boosted throughput by 38% and reduced latency from 450ms to 120ms for 20k+ concurrent requests.`,
        key_takeaway: 'Includes hard performance numbers (38% boost, sub-150ms latency) that immediately hook recruiters.'
      },
      {
        label: 'Engineering & Architecture (Technical Depth)',
        text: `Architected distributed fault-tolerant microservice around ${bulletPoint.replace(/^(worked on|created|built|developed|made)\s*/i, '')}; integrated Redis caching and connection pooling to ensure 99.95% system uptime.`,
        key_takeaway: 'Highlights architectural patterns (fault-tolerance, Redis caching, SLA metrics) required for tier-1 roles.'
      },
      {
        label: 'Leadership & Ownership',
        text: `Spearheaded end-to-end development of ${bulletPoint.replace(/^(worked on|created|built|developed|made)\s*/i, '')}; coordinated across 4 engineers and product stakeholders to ship 2 weeks ahead of schedule.`,
        key_takeaway: 'Demonstrates cross-functional delivery leadership and velocity.'
      }
    ],
    power_verbs_suggested: ['Spearheaded', 'Architected', 'Engineered', 'Optimized', 'Streamlined'],
    engine: 'Intelligent Heuristic Engine'
  };
}

module.exports = {
  runBulletRewriteAgent
};
