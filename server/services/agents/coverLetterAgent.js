const { callAI } = require('../aiProviderService');

async function runCoverLetterAgent({ company, role, jobDescription, candidateSkills, candidateName = 'Om Sharma', providerOptions = {} }) {
  const systemPrompt = `You are a world-class Executive Career Strategist and Copywriter.
Create a high-converting, personalized application package.
Return valid JSON with this EXACT structure:
{
  "cover_letter": "<Full tailored cover letter markdown formatted with greetings, 3 compelling paragraphs showing proof of work, and call to action>",
  "cold_outreach_email": "<Short 100-word high-reply cold email to the Engineering Manager / Recruiter with catchy subject line>",
  "linkedin_connection_note": "<Under 300 characters high-impact connection request note>",
  "elevator_pitch": "<30-second conversational spoken pitch for networking calls>"
}`;

  const userPrompt = `Candidate Name: ${candidateName}
Target Company: ${company || 'Target Company'}
Target Role: ${role || 'Software Engineer'}
Candidate Skills/Projects: ${candidateSkills || 'Full Stack development with React, Node.js, MySQL, Cloud architecture, high-throughput systems'}

Job Description context:
${jobDescription || 'Looking for an ambitious engineer with strong problem solving and modern web technologies.'}`;

  const aiResult = await callAI({
    systemPrompt,
    userPrompt,
    billingMode: providerOptions.billingMode,
    provider: providerOptions.provider,
    apiKey: providerOptions.apiKey,
    model: providerOptions.model,
    jsonFormat: true
  });

  if (aiResult && aiResult.cover_letter) {
    return {
      ...aiResult,
      engine: `AI Agent (${providerOptions.provider || 'Gemini/OpenRouter'})`
    };
  }

  // Fallback intelligent templates
  return {
    cover_letter: `Dear Hiring Team at ${company || 'your organization'},

I am writing to express my strong enthusiasm for the **${role || 'Software Engineer'}** position. Having built high-concurrency web applications with React, Node.js, and relational databases, I have developed a strong appreciation for building clean, resilient software that directly drives business impact.

In my recent engineering work, I engineered end-to-end full stack platforms featuring real-time state synchronization, automated CI/CD pipelines, and optimized database queries that reduced server response latencies by over 30%. I understand that at ${company || 'your team'}, scalability, developer ergonomics, and customer experience are foundational priorities. My background in crafting responsive interfaces coupled with robust RESTful microservices positions me to contribute immediately to your product roadmap.

I would welcome the opportunity to discuss how my technical skill set and proactive problem-solving mindset can support ${company || 'your team'}'s engineering goals this quarter. Thank you for your time and consideration.

Warm regards,  
**${candidateName}**`,
    cold_outreach_email: `Subject: ${role || 'Software Engineer'} role @ ${company || 'your team'} — Quick note from ${candidateName}

Hi [Hiring Manager / Recruiter Name],

I noticed ${company || 'your company'} is currently expanding the engineering team for the ${role || 'Software Engineer'} position. 

I’ve followed your product innovations closely, and recently built a high-throughput full stack system with React, Node.js, and MySQL that achieved sub-150ms query latencies under load. Given your focus on robust, scalable user experiences, I believe my skills in modern web architecture would be a strong asset.

I’d love to connect for a brief 10-minute chat if you're open to it. My portfolio and resume are available here: [Link].

Best regards,  
${candidateName}`,
    linkedin_connection_note: `Hi [Name], loved seeing ${company || 'your company'}'s recent product updates! I'm an engineer specializing in React & Node.js scalable architectures. Would love to connect and follow your engineering journey.`,
    elevator_pitch: `"Hi, I'm ${candidateName}. I'm a software engineer specialized in building high-performance full-stack web applications with React, Node.js, and cloud backends. I focus on reducing system latency, building intuitive UI, and turning product requirements into scalable software."`,
    engine: 'Intelligent Heuristic Engine'
  };
}

module.exports = {
  runCoverLetterAgent
};
