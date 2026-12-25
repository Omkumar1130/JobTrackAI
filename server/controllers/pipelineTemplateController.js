const { getPool } = require('../config/db');
const crypto = require('crypto');

/**
 * Ensure default pipeline templates exist for a given user.
 */
async function ensureDefaultTemplates(pool, userId) {
  const defaults = [
    {
      name: 'Standard Tech Loop (4 Rounds)',
      role_family: 'Software Engineering',
      is_default: true,
      stages: [
        { key: 'submission', title: 'Application Submitted', sort: 1, optional: false, days: 0 },
        { key: 'screening', title: 'Online Assessment / Screening', sort: 2, optional: false, days: 3 },
        { key: 'tech_round', title: 'Technical Architecture & DSA', sort: 3, optional: false, days: 7 },
        { key: 'final_round', title: 'Values & Offer Negotiation', sort: 4, optional: false, days: 14 }
      ]
    },
    {
      name: 'Rapid Startup Track (3 Rounds)',
      role_family: 'General Tech / Full-Stack',
      is_default: false,
      stages: [
        { key: 'submission', title: 'Application Submitted', sort: 1, optional: false, days: 0 },
        { key: 'founder_chat', title: 'Founder & Vision Alignment', sort: 2, optional: false, days: 2 },
        { key: 'pair_coding', title: 'Hands-on Pair Coding Project', sort: 3, optional: false, days: 5 }
      ]
    },
    {
      name: 'Enterprise & FAANG (5 Rounds)',
      role_family: 'Big Tech',
      is_default: false,
      stages: [
        { key: 'submission', title: 'Application Submitted', sort: 1, optional: false, days: 0 },
        { key: 'recruiter_screen', title: 'Recruiter Screening Call', sort: 2, optional: false, days: 3 },
        { key: 'oa_codility', title: 'Online Coding Assessment (OA)', sort: 3, optional: false, days: 7 },
        { key: 'system_design', title: 'Distributed System Design', sort: 4, optional: false, days: 12 },
        { key: 'bar_raiser', title: 'Leadership & Bar Raiser Round', sort: 5, optional: false, days: 16 }
      ]
    }
  ];

  for (const tpl of defaults) {
    const [existing] = await pool.query(
      'SELECT id FROM pipeline_templates WHERE user_id = ? AND name = ? LIMIT 1',
      [userId, tpl.name]
    );
    if (existing.length > 0) continue;
    const tplId = `tpl_${crypto.randomUUID()}`;
    await pool.query(
      `INSERT INTO pipeline_templates (id, user_id, name, role_family, is_default)
       VALUES (?, ?, ?, ?, ?)`,
      [tplId, userId, tpl.name, tpl.role_family, tpl.is_default]
    );

    for (const s of tpl.stages) {
      const stageId = `stg_${crypto.randomUUID()}`;
      await pool.query(
        `INSERT INTO pipeline_template_stages (id, template_id, stage_key, title, sort_order, optional_stage, default_reminder_days)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [stageId, tplId, s.key, s.title, s.sort, s.optional, s.days]
      );
    }
  }
}

async function getPipelineTemplates(req, res) {
  try {
    const userId = req.user.id;
    const pool = getPool();

    // Auto-seed defaults if user has none
    await ensureDefaultTemplates(pool, userId);

    const [templates] = await pool.query(
      `SELECT * FROM pipeline_templates WHERE user_id = ? ORDER BY is_default DESC, created_at ASC`,
      [userId]
    );

    const [allStages] = await pool.query(
      `SELECT s.* FROM pipeline_template_stages s
       JOIN pipeline_templates t ON s.template_id = t.id
       WHERE t.user_id = ?
       ORDER BY s.sort_order ASC`,
      [userId]
    );

    const stageMap = {};
    for (const s of allStages) {
      if (!stageMap[s.template_id]) stageMap[s.template_id] = [];
      stageMap[s.template_id].push(s);
    }

    const data = templates.map((t) => ({
      ...t,
      stages: stageMap[t.id] || []
    }));

    res.json({ success: true, count: data.length, data });
  } catch (err) {
    console.error('[getPipelineTemplates Error]:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve pipeline templates.' });
  }
}

async function createPipelineTemplate(req, res) {
  try {
    const userId = req.user.id;
    const { name, role_family = 'General', is_default = false, stages = [] } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: 'Template name is required.' });
    }

    const pool = getPool();
    const tplId = `tpl_${crypto.randomUUID()}`;

    if (is_default) {
      await pool.query('UPDATE pipeline_templates SET is_default = FALSE WHERE user_id = ?', [userId]);
    }

    await pool.query(
      `INSERT INTO pipeline_templates (id, user_id, name, role_family, is_default)
       VALUES (?, ?, ?, ?, ?)`,
      [tplId, userId, name.trim(), role_family, is_default]
    );

    const insertedStages = [];
    for (let i = 0; i < stages.length; i++) {
      const s = stages[i];
      const stageId = `stg_${crypto.randomUUID()}`;
      await pool.query(
        `INSERT INTO pipeline_template_stages (id, template_id, stage_key, title, sort_order, optional_stage, default_reminder_days)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [stageId, tplId, s.stage_key || `stage_${i + 1}`, s.title, s.sort_order || i + 1, s.optional_stage || false, s.default_reminder_days || 0]
      );
      insertedStages.push({ id: stageId, template_id: tplId, ...s });
    }

    res.status(201).json({
      success: true,
      message: 'Pipeline template created successfully.',
      data: { id: tplId, user_id: userId, name, role_family, is_default, stages: insertedStages }
    });
  } catch (err) {
    console.error('[createPipelineTemplate Error]:', err);
    res.status(500).json({ success: false, message: 'Failed to create pipeline template.' });
  }
}

async function deletePipelineTemplate(req, res) {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const pool = getPool();

    const [result] = await pool.query('DELETE FROM pipeline_templates WHERE id = ? AND user_id = ?', [id, userId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Pipeline template not found.' });
    }

    res.json({ success: true, message: 'Pipeline template deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete template.' });
  }
}

module.exports = {
  getPipelineTemplates,
  createPipelineTemplate,
  deletePipelineTemplate,
  ensureDefaultTemplates
};
