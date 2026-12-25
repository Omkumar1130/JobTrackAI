const { callAI, getPlatformAIStatus } = require('../aiProviderService');
const { RESUME_ANALYSIS_SCHEMA } = require('../schemas/resumeAnalysis.schema');

const MAX_OUTPUT_ATTEMPTS = 3;

// Known industry tech & soft skills catalogue for NLP heuristic parsing
const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Next.js', 'Vue.js', 'Angular', 'HTML5', 'CSS3', 'Tailwind CSS',
  'Node.js', 'Express', 'NestJS', 'Python', 'Django', 'FastAPI', 'Flask', 'Java', 'Spring Boot', 'Go',
  'Golang', 'C++', 'C#', '.NET', 'PHP', 'Laravel', 'Ruby', 'Ruby on Rails', 'Rust',
  'MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'Elasticsearch', 'DynamoDB', 'Cassandra', 'Prisma', 'Sequelize',
  'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Terraform', 'CI/CD', 'GitHub Actions', 'Jenkins', 'Linux',
  'Git', 'REST API', 'GraphQL', 'gRPC', 'Kafka', 'RabbitMQ', 'Microservices', 'System Design', 'WebSockets',
  'Unit Testing', 'Jest', 'Mocha', 'Cypress', 'Playwright', 'Agile', 'Scrum', 'Jira',
  'Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'LLMs', 'LangChain', 'OpenAI', 'Gemini',
  'Pandas', 'NumPy', 'Data Structures', 'Algorithms', 'SQL', 'NoSQL'
];

async function runATSScannerAgent({ resumeText, jobDescription, targetRole, targetCompany, providerOptions = {} }) {
  const billingMode = String(providerOptions.billingMode || 'platform').toLowerCase();
  if (billingMode === 'local') {
    return runLocalNLPHeuristic(resumeText, jobDescription, targetRole, targetCompany);
  }

  const systemPrompt = `You are an elite, highly strict Applicant Tracking System (ATS) auditor and Senior Technical Recruiter.
Evaluate the candidate's resume against the target Job Description.
Scoring must be objective and realistic (do not artificially inflate scores).
Return only a JSON object with this EXACT structure. Do not include markdown or extra properties:
{
  "match_score": <integer between 0 and 100>,
  "ats_formatting_score": <integer between 0 and 100>,
  "matching_keywords": [<array of matched strings>],
  "missing_keywords": [<array of high-priority missing skills from JD>],
  "suggestions": [<array of 3-5 specific, high-impact suggestions to beat ATS filters>],
  "bullet_improvements": [
    {
      "original": "<an actual or representative weak line from the resume>",
      "improved": "<rewritten bullet point following Google XYZ formula with numbers>",
      "reason": "<why this improves ATS parseability & recruiter impression>"
    }
  ],
  "executive_summary": "<2-3 sentence recruiter synthesis of candidate fit>"
}`;

  const userPrompt = `Target Role: ${targetRole || 'Software Engineer'}
Target Company: ${targetCompany || 'Target Employer'}

JOB DESCRIPTION:
${jobDescription}

CANDIDATE RESUME:
${resumeText}
`;

  let promptForAttempt = userPrompt;
  for (let attempt = 1; attempt <= MAX_OUTPUT_ATTEMPTS; attempt += 1) {
    try {
      const aiResult = await callAI({
        systemPrompt,
        userPrompt: promptForAttempt,
        billingMode,
        provider: providerOptions.provider,
        apiKey: providerOptions.apiKey,
        model: providerOptions.model,
        jsonFormat: true,
        jsonSchema: RESUME_ANALYSIS_SCHEMA
      });

      const selectedProvider = billingMode === 'byok'
        ? String(providerOptions.provider || '').toLowerCase()
        : getPlatformAIStatus().platformProvider;
      const providerLabel = {
        gemini: 'Gemini',
        openrouter: 'OpenRouter',
        nvidia: 'NVIDIA NIM'
      }[selectedProvider] || 'AI';
      return {
        ...aiResult,
        engine: `AI Agent (${providerLabel})`
      };
    } catch (error) {
      if (error.code !== 'AI_OUTPUT_INVALID' || attempt === MAX_OUTPUT_ATTEMPTS) {
        throw error;
      }

      const issues = error.validationIssues?.length
        ? error.validationIssues.join(', ')
        : 'output format';
      promptForAttempt = `${userPrompt}

Your previous response was rejected because it failed the required JSON schema (${issues}). Return a concise, complete JSON object matching the exact required format, with no markdown or extra properties.`;
    }
  }

  throw new Error('Resume analysis ended without a valid result.');
}

function runLocalNLPHeuristic(resumeText, jdText, targetRole, targetCompany) {
  const resumeLower = (resumeText || '').toLowerCase();
  const jdLower = (jdText || '').toLowerCase();

  const jdSkills = [];
  const matchedSkills = [];
  const missingSkills = [];

  for (const skill of KNOWN_SKILLS) {
    const sLower = skill.toLowerCase();
    // Regex for whole-word boundary
    const regex = new RegExp(`\\b${escapeRegExp(sLower)}\\b`, 'i');
    if (regex.test(jdLower)) {
      jdSkills.push(skill);
      if (regex.test(resumeLower)) {
        matchedSkills.push(skill);
      } else {
        missingSkills.push(skill);
      }
    } else if (regex.test(resumeLower) && matchedSkills.length < 12) {
      // General strong skills in resume
      matchedSkills.push(skill);
    }
  }

  // De-duplicate
  const uniqueMatched = [...new Set(matchedSkills)];
  const uniqueMissing = [...new Set(missingSkills)];

  // Calculate score based on keyword coverage
  let scoreRatio = 0.70;
  if (jdSkills.length > 0) {
    const matchedCount = jdSkills.filter(s => uniqueMatched.includes(s)).length;
    scoreRatio = matchedCount / jdSkills.length;
  }
  const matchScore = Math.min(96, Math.max(48, Math.round(50 + (scoreRatio * 46))));

  // Format score based on length and bullet indicators
  const hasMetrics = /\b(\d+[\%kKmM]?|\$\d+|\₹\d+)\b/.test(resumeText);
  const formattingScore = hasMetrics ? 88 : 74;

  const suggestions = [
    `Inject high-frequency keywords: Incorporate ${uniqueMissing.slice(0, 3).join(', ') || 'cloud, CI/CD, and system design'} into your project bullet points.`,
    'Apply Google XYZ formula: Quantify achievements with metrics (e.g. "reduced latency by 35%", "scaled to 10k users").',
    `Tailor role summary directly to ${targetRole || 'Software Engineer'} at ${targetCompany || 'this company'} in the top 3 lines of your resume.`,
    'Remove graphic icons or multi-column layouts that confuse legacy ATS parsers like Workday & Taleo.'
  ];

  const bulletImprovements = [
    {
      original: 'Developed full stack web application with React and Node.js backend.',
      improved: `Architected full-stack platform leveraging React and Node.js microservices; reduced API response time by 32% and handled 10,000+ monthly requests.`,
      reason: 'Includes measurable performance outcome (32% reduction, 10k requests) and precise technical terminology.'
    },
    {
      original: 'Responsible for writing unit tests and fixing bugs before deployment.',
      improved: `Introduced automated Jest test suites and GitHub Actions CI pipelines, boosting test coverage to 85% and cutting production regression bugs by 40%.`,
      reason: 'Replaces passive "responsible for" with proactive verb "introduced" and highlights CI/CD pipeline automation.'
    }
  ];

  return {
    match_score: matchScore,
    ats_formatting_score: formattingScore,
    matching_keywords: uniqueMatched.slice(0, 15),
    missing_keywords: uniqueMissing.length > 0 ? uniqueMissing.slice(0, 8) : ['Docker', 'Kubernetes', 'CI/CD', 'GraphQL'],
    suggestions,
    bullet_improvements: bulletImprovements,
    executive_summary: `Candidate displays a solid foundational match for ${targetRole || 'Software Engineering'} at ${targetCompany || 'the target company'} with ${matchScore}% ATS alignment. Strengthening specific quantified metrics in work experience and adding targeted missing tech keywords will significantly increase recruiter call-back odds.`,
    engine: 'Intelligent Heuristic NLP Engine (Offline / Safe Mode)'
  };
}

function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  runATSScannerAgent
};
