const { getPool } = require('../config/db');

async function getSalaries(req, res) {
  try {
    const { search, company, role, sort = 'recent' } = req.query;
    const pool = getPool();

    let query = 'SELECT * FROM community_salaries WHERE 1=1';
    const params = [];

    if (company && company !== 'all') {
      query += ' AND company = ?';
      params.push(company);
    }

    if (role && role !== 'all') {
      query += ' AND role LIKE ?';
      params.push(`%${role}%`);
    }

    if (search && search.trim() !== '') {
      query += ' AND (company LIKE ? OR role LIKE ? OR location LIKE ?)';
      const s = `%${search.trim()}%`;
      params.push(s, s, s);
    }

    if (sort === 'highest') {
      query += ' ORDER BY salary_ctc DESC';
    } else {
      query += ' ORDER BY created_at DESC';
    }

    const [rows] = await pool.query(query, params);
    res.json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    console.error('[getSalaries Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve community salary entries.' });
  }
}

async function addSalary(req, res) {
  try {
    const {
      company,
      role,
      experience_years,
      salary_ctc,
      base_salary = null,
      location,
      offer_status = 'Accepted',
      difficulty_rating = 3,
      interview_experience = ''
    } = req.body;

    if (!company || !role || !experience_years || !salary_ctc || !location) {
      return res.status(400).json({
        success: false,
        message: 'Company, role, experience, CTC, and location are required.'
      });
    }

    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO community_salaries 
        (company, role, experience_years, salary_ctc, base_salary, location, offer_status, difficulty_rating, interview_experience)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        company.trim(),
        role.trim(),
        experience_years.trim(),
        salary_ctc.trim(),
        base_salary ? base_salary.trim() : null,
        location.trim(),
        offer_status,
        Math.min(5, Math.max(1, parseInt(difficulty_rating || 3, 10))),
        interview_experience ? interview_experience.trim() : null
      ]
    );

    const [created] = await pool.query('SELECT * FROM community_salaries WHERE id = ?', [result.insertId]);
    res.status(201).json({
      success: true,
      message: 'Anonymous salary & interview insight submitted successfully! Thank you for helping the community.',
      data: created[0]
    });
  } catch (error) {
    console.error('[addSalary Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to submit salary data.' });
  }
}

async function getSalaryStats(req, res) {
  try {
    const pool = getPool();
    const [totalRows] = await pool.query('SELECT COUNT(*) as total FROM community_salaries');
    const [companies] = await pool.query('SELECT DISTINCT company FROM community_salaries LIMIT 20');
    const [topOffers] = await pool.query('SELECT company, role, salary_ctc, location FROM community_salaries ORDER BY id DESC LIMIT 5');

    res.json({
      success: true,
      stats: {
        total_reports: totalRows[0]?.total || 0,
        unique_companies: companies.length,
        recent_highlights: topOffers
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch salary statistics.' });
  }
}

module.exports = {
  getSalaries,
  addSalary,
  getSalaryStats
};
