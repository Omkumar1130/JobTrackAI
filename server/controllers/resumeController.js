const pdfParse = require('pdf-parse');
const { getPool } = require('../config/db');
const { runATSScannerAgent } = require('../services/agents/atsScannerAgent');

async function analyzeResume(req, res) {
  try {
    const userId = req.user.id;
    let resumeText = req.body.resume_text || '';
    const {
      job_description,
      target_role = 'Software Engineer',
      target_company = 'Target Company',
      job_application_id = null,
      ai_mode = 'platform',
      ai_provider = null,
      api_key = null,
      ai_model = null
    } = req.body;

    // Check if a file was uploaded
    if (req.file) {
      if (req.file.mimetype === 'application/pdf') {
        const parsed = await pdfParse(req.file.buffer);
        resumeText = parsed.text || '';
      } else {
        resumeText = req.file.buffer.toString('utf-8');
      }
    }

    if (!resumeText || resumeText.trim().length < 20) {
      return res.status(400).json({
        success: false,
        message: 'Please provide resume content by either uploading a PDF or pasting the resume text.'
      });
    }

    if (!job_description || job_description.trim().length < 20) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid Job Description to compare the resume against.'
      });
    }

    // Run ATS Scanner Agent
    const analysis = await runATSScannerAgent({
      resumeText,
      jobDescription: job_description,
      targetRole: target_role,
      targetCompany: target_company,
      providerOptions: {
        billingMode: ai_mode,
        provider: ai_provider,
        apiKey: api_key,
        model: ai_model
      }
    });

    const pool = getPool();

    // Save analysis in database
    const [result] = await pool.query(
      `INSERT INTO resume_analyses 
        (user_id, job_application_id, target_role, target_company, match_score, ats_formatting_score, missing_keywords, matching_keywords, suggestions, bullet_improvements, executive_summary)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        job_application_id ? parseInt(job_application_id, 10) : null,
        target_role,
        target_company,
        analysis.match_score,
        analysis.ats_formatting_score ?? 85,
        JSON.stringify(analysis.missing_keywords || []),
        JSON.stringify(analysis.matching_keywords || []),
        JSON.stringify(analysis.suggestions || []),
        JSON.stringify(analysis.bullet_improvements || []),
        analysis.executive_summary || ''
      ]
    );

    // If linked to a job application, update its ats_score
    if (job_application_id) {
      await pool.query(
        'UPDATE job_applications SET ats_score = ? WHERE id = ? AND user_id = ?',
        [analysis.match_score, job_application_id, userId]
      );
    }

    res.json({
      success: true,
      data: {
        id: result.insertId,
        ...analysis,
        target_role,
        target_company,
        job_application_id
      }
    });
  } catch (error) {
    console.error('[analyzeResume Error]:', error);
    res.status(error.status || 500).json({ success: false, message: error.message || 'Failed to complete resume analysis.' });
  }
}

async function getSavedAnalyses(req, res) {
  try {
    const userId = req.user.id;
    const pool = getPool();
    const [rows] = await pool.query(
      'SELECT * FROM resume_analyses WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
      [userId]
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch saved analyses.' });
  }
}

async function deleteAnalysis(req, res) {
  try {
    const userId = req.user.id;
    const analysisId = req.params.id;
    const pool = getPool();
    const [result] = await pool.query('DELETE FROM resume_analyses WHERE id = ? AND user_id = ?', [analysisId, userId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Analysis not found.' });
    }
    res.json({ success: true, message: 'Analysis deleted successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete analysis.' });
  }
}

module.exports = {
  analyzeResume,
  getSavedAnalyses,
  deleteAnalysis,
};
