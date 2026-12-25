const { getPool } = require('../config/db');
const { runBulletRewriteAgent } = require('../services/agents/bulletRewriteAgent');
const { runCoverLetterAgent } = require('../services/agents/coverLetterAgent');
const { runInterviewCoachAgent } = require('../services/agents/interviewCoachAgent');

async function enhanceBullet(req, res) {
  try {
    const { bulletPoint, targetRole, techStack, ai_mode = 'platform', ai_provider, api_key, ai_model } = req.body;
    if (!bulletPoint || bulletPoint.trim().length < 5) {
      return res.status(400).json({ success: false, message: 'Please provide a valid resume bullet point.' });
    }

    const result = await runBulletRewriteAgent({
      bulletPoint,
      targetRole,
      techStack,
      providerOptions: {
        billingMode: ai_mode,
        provider: ai_provider,
        apiKey: api_key,
        model: ai_model
      }
    });

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('[enhanceBullet Error]:', error);
    res.status(error.status || 500).json({ success: false, message: error.message || 'Failed to rewrite bullet point.' });
  }
}

async function generateCoverLetter(req, res) {
  try {
    const { company, role, jobDescription, candidateSkills, candidateName, ai_mode = 'platform', ai_provider, api_key, ai_model } = req.body;

    const result = await runCoverLetterAgent({
      company,
      role,
      jobDescription,
      candidateSkills,
      candidateName: candidateName || req.user.name,
      providerOptions: {
        billingMode: ai_mode,
        provider: ai_provider,
        apiKey: api_key,
        model: ai_model
      }
    });

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('[generateCoverLetter Error]:', error);
    res.status(error.status || 500).json({ success: false, message: error.message || 'Failed to generate cover letter.' });
  }
}

async function generateInterviewPrep(req, res) {
  try {
    const { company, role, jobDescription, ai_mode = 'platform', ai_provider, api_key, ai_model } = req.body;

    const result = await runInterviewCoachAgent({
      company,
      role,
      jobDescription,
      providerOptions: {
        billingMode: ai_mode,
        provider: ai_provider,
        apiKey: api_key,
        model: ai_model
      }
    });

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('[generateInterviewPrep Error]:', error);
    res.status(error.status || 500).json({ success: false, message: error.message || 'Failed to generate interview prep materials.' });
  }
}

async function saveAgentArtifact(req, res) {
  try {
    const userId = req.user.id;
    const { agent_type, title, content, job_application_id = null, metadata = {} } = req.body;

    if (!agent_type || !title || !content) {
      return res.status(400).json({ success: false, message: 'agent_type, title, and content are required.' });
    }

    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO ai_agent_artifacts (user_id, job_application_id, agent_type, title, content, metadata)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, job_application_id, agent_type, title, content, JSON.stringify(metadata)]
    );

    res.status(201).json({ success: true, id: result.insertId, message: 'Artifact saved successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to save artifact.' });
  }
}

async function getSavedArtifacts(req, res) {
  try {
    const userId = req.user.id;
    const { agent_type } = req.query;
    const pool = getPool();

    let query = 'SELECT * FROM ai_agent_artifacts WHERE user_id = ?';
    const params = [userId];

    if (agent_type) {
      query += ' AND agent_type = ?';
      params.push(agent_type);
    }
    query += ' ORDER BY created_at DESC';

    const [rows] = await pool.query(query, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch saved artifacts.' });
  }
}

module.exports = {
  enhanceBullet,
  generateCoverLetter,
  generateInterviewPrep,
  saveAgentArtifact,
  getSavedArtifacts
};
