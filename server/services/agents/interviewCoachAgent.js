const { callAI } = require('../aiProviderService');

async function runInterviewCoachAgent({ company, role, jobDescription, providerOptions = {} }) {
  const systemPrompt = `You are a Principal Engineer and Hiring Committee Lead who has interviewed hundreds of engineers at top tech companies.
Prepare an end-to-end interview playbook for this specific company and role.
Return valid JSON with this EXACT structure:
{
  "technical_questions": [
    {
      "question": "<specific technical or coding problem>",
      "topic": "<Data Structures / Concurrency / DB / Framework>",
      "key_points_to_mention": "<what interviewers look for in a 10/10 answer>"
    }
  ],
  "system_design_topics": [
    {
      "topic": "<System Design scenario suited for this role/company>",
      "architectural_considerations": "<bottlenecks, caching, DB partitioning, load balancers>"
    }
  ],
  "behavioral_star_questions": [
    {
      "question": "<behavioral question targeting leadership/conflict/ownership>",
      "recommended_star_angle": "<Situation/Task/Action/Result talking points>"
    }
  ],
  "smart_questions_to_ask_interviewer": [
    "<thoughtful question showing engineering curiosity>",
    "<question about team roadmap or engineering culture>"
  ]
}`;

  const userPrompt = `Target Company: ${company || 'Top Tech Company'}
Target Role: ${role || 'Software Engineer'}

Job Description context:
${jobDescription || 'High performance web systems, backend services, API design, scalable databases, and modern frontend.'}`;

  const aiResult = await callAI({
    systemPrompt,
    userPrompt,
    billingMode: providerOptions.billingMode,
    provider: providerOptions.provider,
    apiKey: providerOptions.apiKey,
    model: providerOptions.model,
    jsonFormat: true
  });

  if (aiResult && Array.isArray(aiResult.technical_questions)) {
    return {
      ...aiResult,
      engine: `AI Agent (${providerOptions.provider || 'Gemini/OpenRouter'})`
    };
  }

  // Fallback intelligent curated interview guide
  return {
    technical_questions: [
      {
        question: `How would you design a caching strategy in Node.js/Express to avoid cache stampede / thundering herd when an item expires?`,
        topic: 'Concurrency & Caching',
        key_points_to_mention: 'Discuss probabilistic early expiration (XFetch algorithm), mutex locks via Redis, and background TTL revalidation.'
      },
      {
        question: `Explain how MySQL handles index lookups for composite indexes (B-Tree) and why column order matters (Leftmost Prefix Rule).`,
        topic: 'Database Internals',
        key_points_to_mention: 'Explain B-Tree node layout, range filters stopping index usability for subsequent columns, and covering index optimizations with EXPLAIN.'
      },
      {
        question: `In React, how do you diagnose and eliminate unnecessary re-renders in large component trees with frequent updates?`,
        topic: 'Frontend Performance',
        key_points_to_mention: 'Mention React DevTools Profiler, state colocality, memoization (useMemo/useCallback pitfalls), and immutable data structures.'
      }
    ],
    system_design_topics: [
      {
        topic: `Design a high-scale Job Application & Notification Pipeline handling 50k events/sec for ${company || 'this platform'}.`,
        architectural_considerations: 'Message brokers (Kafka/RabbitMQ) for backpressure, idempotent consumer workers, MySQL partitioning by user_id, and Redis read-through cache.'
      },
      {
        topic: 'Design a distributed rate limiter for API endpoints.',
        architectural_considerations: 'Token bucket vs sliding window log in Redis using Lua scripts for atomicity, handling Redis node failovers.'
      }
    ],
    behavioral_star_questions: [
      {
        question: 'Tell me about a time you encountered an ambiguous requirement or technical hurdle close to a deadline. How did you resolve it?',
        recommended_star_angle: 'Situation: Unclear API contract; Task: Meet sprint release; Action: Authored quick RFC, aligned stakeholders on MVP scope; Result: Shipped on time with zero regressions.'
      },
      {
        question: 'Describe a disagreement you had with a team member over an architectural decision.',
        recommended_star_angle: 'Focus on decoupling ego from decisions, running quick benchmarks/spikes to let empirical data guide the choice.'
      }
    ],
    smart_questions_to_ask_interviewer: [
      `What is the most challenging technical debt or architectural bottleneck currently on your team's roadmap for ${company || 'this department'}?`,
      'How does the engineering team balance building new product features against reliability and test automation?',
      'What does a successful engineer in this role accomplish in their first 90 days?'
    ],
    engine: 'Intelligent Heuristic Engine'
  };
}

module.exports = {
  runInterviewCoachAgent
};
