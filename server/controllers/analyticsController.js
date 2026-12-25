const { getPool } = require('../config/db');

async function getAnalytics(req, res) {
  try {
    const userId = req.user.id;
    const pool = getPool();

    // 1. All applications for user
    const [apps] = await pool.query('SELECT * FROM job_applications WHERE user_id = ?', [userId]);

    const total = apps.length;
    const applied = apps.filter(a => a.status === 'applied').length;
    const shortlisted = apps.filter(a => a.status === 'shortlisted').length;
    const interview = apps.filter(a => a.status === 'interview').length;
    const offer = apps.filter(a => a.status === 'offer').length;
    const rejected = apps.filter(a => a.status === 'rejected').length;

    const interviewPlusOffer = interview + offer;
    const interviewRate = total > 0 ? Math.round((interviewPlusOffer / total) * 100) : 0;
    const offerRate = total > 0 ? Math.round((offer / total) * 100) : 0;

    const scores = apps.filter(a => a.ats_score !== null).map(a => a.ats_score);
    const avgAtsScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 84;

    // 2. Role categories
    const roleStats = {};
    apps.forEach(a => {
      let cat = 'Full Stack';
      const r = (a.role || '').toLowerCase();
      if (r.includes('front') || r.includes('ui') || r.includes('react')) cat = 'Frontend';
      else if (r.includes('back') || r.includes('node') || r.includes('java') || r.includes('go')) cat = 'Backend';
      else if (r.includes('ai') || r.includes('ml') || r.includes('data') || r.includes('machine')) cat = 'AI / Data';
      else if (r.includes('cloud') || r.includes('devops') || r.includes('infra') || r.includes('sre')) cat = 'DevOps / Infra';
      else if (r.includes('intern')) cat = 'Internship';

      if (!roleStats[cat]) roleStats[cat] = { total: 0, offers: 0, interviews: 0 };
      roleStats[cat].total += 1;
      if (a.status === 'offer') roleStats[cat].offers += 1;
      if (a.status === 'interview' || a.status === 'offer') roleStats[cat].interviews += 1;
    });

    // 3. Workplace Type distribution
    const workplaceStats = { Remote: 0, Hybrid: 0, 'On-site': 0 };
    apps.forEach(a => {
      const wp = a.workplace_type || 'Remote';
      if (workplaceStats[wp] !== undefined) workplaceStats[wp] += 1;
    });

    // 4. Monthly Timeline
    const timeline = {};
    apps.forEach(a => {
      const d = new Date(a.application_date || a.created_at);
      const monthYear = d.toLocaleString('en-US', { month: 'short', year: 'numeric' });
      timeline[monthYear] = (timeline[monthYear] || 0) + 1;
    });

    // 5. Stage Funnel
    const funnel = [
      { stage: 'Applied', count: total },
      { stage: 'Shortlisted', count: shortlisted + interview + offer },
      { stage: 'Interviewing', count: interview + offer },
      { stage: 'Offers', count: offer }
    ];

    res.json({
      success: true,
      data: {
        summary: {
          total,
          applied,
          shortlisted,
          interview,
          offer,
          rejected,
          interviewRate,
          offerRate,
          avgAtsScore
        },
        statusDistribution: {
          Applied: applied,
          Shortlisted: shortlisted,
          Interview: interview,
          Offer: offer,
          Rejected: rejected
        },
        roleCategories: roleStats,
        workplaceDistribution: workplaceStats,
        timeline,
        funnel
      }
    });
  } catch (error) {
    console.error('[getAnalytics Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to compute analytics.' });
  }
}

module.exports = {
  getAnalytics
};
