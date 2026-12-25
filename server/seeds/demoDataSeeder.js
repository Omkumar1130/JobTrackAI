const bcrypt = require('bcryptjs');

async function seedDemoDataIfEmpty(pool) {
  try {
    const [users] = await pool.query('SELECT id FROM users LIMIT 1');
    if (users.length > 0) {
      return; // Already seeded
    }

    console.log('[Seeder] Database is empty. Seeding realistic demo data for presentation...');

    const salt = await bcrypt.genSalt(10);
    const demoPasswordHash = await bcrypt.hash('password123', salt);

    // 1. Create Demo User
    const [userResult] = await pool.query(
      `INSERT INTO users (name, email, password_hash, target_title) VALUES (?, ?, ?, ?)`,
      ['Om Sharma', 'demo@jobtrack.ai', demoPasswordHash, 'Full Stack Software Engineer']
    );
    const userId = userResult.insertId;

    // 2. Seed Realistic Job Applications
    const applications = [
      {
        company: 'Atlassian',
        role: 'Associate Software Engineer',
        status: 'offer',
        job_type: 'Full-time',
        workplace_type: 'Remote',
        location: 'Bengaluru / Remote',
        salary_range: '₹26,00,000 - ₹30,00,000 CTC',
        application_date: '2026-02-15',
        deadline_date: '2026-03-30',
        job_url: 'https://atlassian.com/careers/ase-remote',
        job_description: 'Looking for a passionate junior software engineer proficient in Java, React, distributed systems, and CI/CD pipelines.',
        notes: 'Final Offer Received! Need to accept by March 30. Included ₹3L relocation + ₹10L RSUs.',
        ats_score: 94,
        interview_rounds: JSON.stringify([
          { round: 1, name: 'HackerRank Online Assessment', date: '2026-02-22', status: 'Passed', notes: '2 LeetCode Mediums on Graph & DP.' },
          { round: 2, name: 'Data Structures & Algorithms', date: '2026-03-02', status: 'Passed', notes: 'LRU Cache implementation with concurrency locks.' },
          { round: 3, name: 'System Design & Code Craft', date: '2026-03-08', status: 'Passed', notes: 'Design rate limiter and Jira notification queue.' },
          { round: 4, name: 'Values & Team Fit (Bar Raiser)', date: '2026-03-14', status: 'Passed', notes: 'Great conversation with Principal Engineer on mentorship.' }
        ])
      },
      {
        company: 'Google',
        role: 'Software Engineer - University Grad',
        status: 'interview',
        job_type: 'Full-time',
        workplace_type: 'Hybrid',
        location: 'Hyderabad, India',
        salary_range: '₹32,00,000 - ₹36,00,000 CTC',
        application_date: '2026-02-20',
        deadline_date: '2026-03-25',
        job_url: 'https://careers.google.com/jobs/results/swe-ug',
        job_description: 'Software engineers develop next-generation technologies that change how millions connect, explore, and interact. C++, Python, or Go with strong algorithmic complexity analysis.',
        notes: 'Completed Phone Screen. Final virtual on-site scheduled for March 25 (3 rounds).',
        ats_score: 88,
        interview_rounds: JSON.stringify([
          { round: 1, name: 'Recruiter Screening Call', date: '2026-02-26', status: 'Passed', notes: 'Discussed graduation date and preferred office.' },
          { round: 2, name: 'Technical Phone Screen (Google Docs)', date: '2026-03-09', status: 'Passed', notes: 'Trie-based autocomplete question with O(K log N) optimization.' },
          { round: 3, name: 'Virtual Onsite (Round 1 - Algorithms)', date: '2026-03-25', status: 'Scheduled', notes: 'Review Union-Find and Segment Trees.' },
          { round: 4, name: 'Virtual Onsite (Round 2 - Algorithms)', date: '2026-03-25', status: 'Scheduled', notes: 'Review Binary Lifting on Trees.' },
          { round: 5, name: 'Googleyness & Leadership', date: '2026-03-25', status: 'Scheduled', notes: 'STAR method stories prepared.' }
        ])
      },
      {
        company: 'Microsoft',
        role: 'Software Engineer 1 (Azure Core)',
        status: 'interview',
        job_type: 'Full-time',
        workplace_type: 'Hybrid',
        location: 'Bengaluru, India',
        salary_range: '₹24,00,000 - ₹28,00,000 CTC',
        application_date: '2026-02-28',
        deadline_date: '2026-03-20',
        job_url: 'https://careers.microsoft.com/azure-swe1',
        job_description: 'Azure Core team is seeking engineers to build planet-scale infrastructure with C#, Go, or Node.js, low latency networking, and microservices.',
        notes: 'OA passed with 100% score. Round 2 interview coming up on March 20.',
        ats_score: 91,
        interview_rounds: JSON.stringify([
          { round: 1, name: 'Codility OA', date: '2026-03-05', status: 'Passed', notes: '3 problems completed in 65 mins.' },
          { round: 2, name: 'Technical Round 1 (Problem Solving)', date: '2026-03-20', status: 'Scheduled', notes: 'Prepare concurrency and OS thread primitives.' }
        ])
      },
      {
        company: 'CRED',
        role: 'Backend Engineer (Growth & Payments)',
        status: 'shortlisted',
        job_type: 'Full-time',
        workplace_type: 'On-site',
        location: 'Bengaluru, India',
        salary_range: '₹22,00,000 - ₹26,00,000 CTC',
        application_date: '2026-03-01',
        deadline_date: '2026-03-22',
        job_url: 'https://careers.cred.club/backend-growth',
        job_description: 'High throughput distributed backend systems in Go, Node.js, Kafka, Redis, and MySQL.',
        notes: 'Application reviewed by Engineering Manager. Recruiter invited for preliminary call.',
        ats_score: 85,
        interview_rounds: JSON.stringify([
          { round: 1, name: 'Machine Coding Round', date: '2026-03-22', status: 'Scheduled', notes: 'Practice building clean in-memory wallet system with OOP.' }
        ])
      },
      {
        company: 'Zepto',
        role: 'Frontend Engineer (Quick Commerce Apps)',
        status: 'shortlisted',
        job_type: 'Full-time',
        workplace_type: 'On-site',
        location: 'Mumbai, India',
        salary_range: '₹18,00,000 - ₹22,00,000 CTC',
        application_date: '2026-03-03',
        deadline_date: '2026-03-18',
        job_url: 'https://zepto.recruitee.com/o/frontend-engineer',
        job_description: 'React, Next.js, Redux Toolkit, WebSockets for ultra-fast real-time rider and cart updates.',
        notes: 'Shortlisted through referral from senior engineer.',
        ats_score: 89,
        interview_rounds: JSON.stringify([])
      },
      {
        company: 'Razorpay',
        role: 'Software Development Engineer 1',
        status: 'applied',
        job_type: 'Full-time',
        workplace_type: 'Hybrid',
        location: 'Bengaluru, India',
        salary_range: '₹20,00,000 - ₹24,00,000 CTC',
        application_date: '2026-03-08',
        deadline_date: '2026-03-24',
        job_url: 'https://razorpay.com/jobs/sde1-checkout',
        job_description: 'Checkout team scaling payment processing engines handling 50k requests per second.',
        notes: 'Applied via company portal with tailored resume optimized for Go and Node.js.',
        ats_score: 82,
        interview_rounds: JSON.stringify([])
      },
      {
        company: 'Swiggy',
        role: 'Full Stack Engineer',
        status: 'applied',
        job_type: 'Full-time',
        workplace_type: 'Hybrid',
        location: 'Bengaluru, India',
        salary_range: '₹18,00,000 - ₹22,00,000 CTC',
        application_date: '2026-03-10',
        deadline_date: '2026-03-27',
        job_url: 'https://careers.swiggy.com/fse-instamart',
        job_description: 'React, TypeScript, Node.js, AWS infrastructure for warehouse dispatch console.',
        notes: 'Follow-up email sent to university talent recruiter.',
        ats_score: 79,
        interview_rounds: JSON.stringify([])
      },
      {
        company: 'Stripe',
        role: 'Software Engineer - Infrastructure',
        status: 'rejected',
        job_type: 'Full-time',
        workplace_type: 'Remote',
        location: 'Remote',
        salary_range: '₹40,00,000+ CTC',
        application_date: '2026-01-15',
        deadline_date: null,
        job_url: 'https://stripe.com/jobs/infra',
        job_description: 'Distributed database primitives, Ruby, Go, and financial ledgers.',
        notes: 'Rejected after Round 2 interview. Feedback: Needed deeper experience with Paxos/Raft consensus algorithms.',
        ats_score: 76,
        interview_rounds: JSON.stringify([
          { round: 1, name: 'HackerRank Screen', date: '2026-01-25', status: 'Passed', notes: 'Passed all tests.' },
          { round: 2, name: 'Bug Bash & System Debugging', date: '2026-02-05', status: 'Rejected', notes: 'Ran out of time debugging multi-threaded deadlock.' }
        ])
      }
    ];

    for (const app of applications) {
      await pool.query(
        `INSERT INTO job_applications 
          (user_id, company, role, status, job_type, workplace_type, location, salary_range, application_date, deadline_date, job_url, job_description, notes, interview_rounds, ats_score)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          app.company,
          app.role,
          app.status,
          app.job_type,
          app.workplace_type,
          app.location,
          app.salary_range,
          app.application_date,
          app.deadline_date,
          app.job_url,
          app.job_description,
          app.notes,
          app.interview_rounds,
          app.ats_score
        ]
      );
    }

    // 3. Seed Realistic Community Salaries
    const salaries = [
      { company: 'Google', role: 'Software Engineer (L3)', experience_years: '0-1 yrs', salary_ctc: '₹34,50,000', base_salary: '₹19,00,000', location: 'Hyderabad', offer_status: 'Accepted', difficulty_rating: 4, interview_experience: '4 rounds of LeetCode hard + Googleyness. Focus on Graphs, DP, and Trees.' },
      { company: 'Atlassian', role: 'Associate Software Engineer', experience_years: '0-1 yrs', salary_ctc: '₹28,00,000', base_salary: '₹16,50,000', location: 'Bengaluru (Remote)', offer_status: 'Accepted', difficulty_rating: 4, interview_experience: 'Values fit (Be the Change, Open Company) is weighted as heavily as DSA. Loved the respectful culture.' },
      { company: 'Microsoft', role: 'Software Engineer', experience_years: '1-2 yrs', salary_ctc: '₹26,00,000', base_salary: '₹17,00,000', location: 'Bengaluru', offer_status: 'Accepted', difficulty_rating: 3, interview_experience: 'Codility OA + 3 rounds. Heavy focus on OOP, clean code, and tree traversals.' },
      { company: 'CRED', role: 'Backend Engineer 1', experience_years: '1-3 yrs', salary_ctc: '₹24,00,000', base_salary: '₹20,00,000', location: 'Bengaluru', offer_status: 'Accepted', difficulty_rating: 5, interview_experience: 'Machine coding round was 90 minutes to design an in-memory PubSub queue. Very thorough!' },
      { company: 'Razorpay', role: 'Software Engineer', experience_years: '0-2 yrs', salary_ctc: '₹21,50,000', base_salary: '₹16,00,000', location: 'Bengaluru', offer_status: 'Accepted', difficulty_rating: 4, interview_experience: 'Concurrency, MySQL indexing questions, and a distributed caching design discussion.' },
      { company: 'Zomato', role: 'SDE 1 (Frontend)', experience_years: '1-2 yrs', salary_ctc: '₹19,00,000', base_salary: '₹16,00,000', location: 'Gurugram', offer_status: 'Accepted', difficulty_rating: 3, interview_experience: 'React performance profiling, custom hooks, and virtualized lists for live tracking.' },
      { company: 'Swiggy', role: 'Associate Software Engineer', experience_years: '0-1 yrs', salary_ctc: '₹18,50,000', base_salary: '₹15,00,000', location: 'Bengaluru', offer_status: 'Accepted', difficulty_rating: 3, interview_experience: 'Campus placement round. 2 DSA rounds + 1 managerial. Focus on arrays, strings, and project deep dive.' },
      { company: 'Uber', role: 'Software Engineer 1', experience_years: '0-2 yrs', salary_ctc: '₹38,00,000', base_salary: '₹22,00,000', location: 'Bengaluru', offer_status: 'Accepted', difficulty_rating: 5, interview_experience: 'Bar raiser was tough on system bottlenecks and Kafka partitions. Outstanding compensation structure.' }
    ];

    for (const sal of salaries) {
      await pool.query(
        `INSERT INTO community_salaries (company, role, experience_years, salary_ctc, base_salary, location, offer_status, difficulty_rating, interview_experience)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [sal.company, sal.role, sal.experience_years, sal.salary_ctc, sal.base_salary, sal.location, sal.offer_status, sal.difficulty_rating, sal.interview_experience]
      );
    }

    // 4. Seed Sample Resume Analysis
    await pool.query(
      `INSERT INTO resume_analyses 
        (user_id, target_role, target_company, match_score, ats_formatting_score, missing_keywords, matching_keywords, suggestions, bullet_improvements, executive_summary)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        'Senior Full Stack Engineer',
        'Atlassian',
        92,
        95,
        JSON.stringify(['Terraform', 'Kubernetes Helm', 'Datadog', 'Observability']),
        JSON.stringify(['React', 'TypeScript', 'Node.js', 'Express', 'MySQL', 'REST APIs', 'Docker', 'Redis', 'Jest', 'CI/CD']),
        JSON.stringify([
          'Add quantitative metrics to your distributed caching project (e.g. "reduced latency by 42%")',
          'Mention infrastructure-as-code experience in your DevOps bullet points to match cloud engineering filters',
          'Ensure your GitHub profile and LinkedIn URLs are formatted as clickable hyperlinks at top'
        ]),
        JSON.stringify([
          {
            original: 'Worked on backend API using Node.js and Express to fetch user jobs.',
            improved: 'Architected RESTful microservices in Node.js & Express, reducing payload latency by 38% for 50,000+ daily active users.',
            reason: 'Uses strong action verb, quantifies metric impact, and shows engineering scale.'
          },
          {
            original: 'Created dashboard using React and Chart.js.',
            improved: 'Engineered high-performance real-time analytics dashboard with React and Chart.js, rendering 10k+ data points with zero frame drops.',
            reason: 'Replaces generic "created" with "engineered" and highlights performance optimization.'
          }
        ]),
        'Your resume shows stellar alignment with core Full Stack engineering competencies (92% ATS Match). Adding cloud deployment and observability keywords will push this into the top 5% of candidate screenings.'
      ]
    );

    // 6. Seed Default Pipeline Templates
    const { ensureDefaultTemplates } = require('../controllers/pipelineTemplateController');
    await ensureDefaultTemplates(pool, userId);

    console.log('[Seeder] Demo seed completed successfully!');
  } catch (error) {
    console.error('[Seeder Error] Error seeding data:', error.message);
  }
}

module.exports = { seedDemoDataIfEmpty };
