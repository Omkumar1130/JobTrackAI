import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAIConfig } from '../context/AIConfigContext';
import {
  FileSearch,
  Upload,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  RotateCcw,
  Bot,
  Sliders,
  History,
  Trash2,
  ArrowRight
} from 'lucide-react';

export default function ResumeAnalyzerPage({ preloadedJob = null, onNavigateToAgents }) {
  const { mode, provider, setIsModalOpen } = useAIConfig();
  const aiLabel = mode === 'platform' ? 'JobTrack AI' : mode === 'local' ? 'Offline heuristics' : `Your ${provider}`;

  const [inputMode, setInputMode] = useState('upload'); // 'upload' | 'text'
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState(preloadedJob?.job_description || '');
  const [targetRole, setTargetRole] = useState(preloadedJob?.role || 'Full Stack Software Engineer');
  const [targetCompany, setTargetCompany] = useState(preloadedJob?.company || 'Target Tech Company');
  const [linkedJobId, setLinkedJobId] = useState(preloadedJob?.id || '');

  const [allJobs, setAllJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [copiedKeyword, setCopiedKeyword] = useState(null);

  // History state
  const [historyOpen, setHistoryOpen] = useState(false);
  const [savedAnalyses, setSavedAnalyses] = useState([]);

  useEffect(() => {
    async function loadData() {
      try {
        const [jobsRes, histRes] = await Promise.all([
          api.getJobs(),
          api.getSavedAnalyses()
        ]);
        if (jobsRes.success) setAllJobs(jobsRes.data || []);
        if (histRes.success) {
          setSavedAnalyses(histRes.data || []);
          if (histRes.data && histRes.data.length > 0 && !analysisResult && !preloadedJob) {
            // Load the most recent analysis by default
            const latest = histRes.data[0];
            setAnalysisResult({
              ...latest,
              matching_keywords: typeof latest.matching_keywords === 'string' ? JSON.parse(latest.matching_keywords) : latest.matching_keywords,
              missing_keywords: typeof latest.missing_keywords === 'string' ? JSON.parse(latest.missing_keywords) : latest.missing_keywords,
              suggestions: typeof latest.suggestions === 'string' ? JSON.parse(latest.suggestions) : latest.suggestions,
              bullet_improvements: typeof latest.bullet_improvements === 'string' ? JSON.parse(latest.bullet_improvements) : latest.bullet_improvements,
            });
          }
        }
      } catch (err) {
        console.warn('Error loading initial data:', err);
      }
    }
    loadData();
  }, []);

  const handleSelectJobFromDropdown = (jobId) => {
    setLinkedJobId(jobId);
    const selected = allJobs.find((j) => j.id === parseInt(jobId, 10));
    if (selected) {
      setTargetRole(selected.role || '');
      setTargetCompany(selected.company || '');
      if (selected.job_description) {
        setJobDescription(selected.job_description);
      }
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setResumeFile(file);
    }
  };

  const handleRunAnalysis = async (e) => {
    e.preventDefault();
    setLoading(true);
    setAnalysisResult(null);

    try {
      const formData = new FormData();
      if (inputMode === 'upload' && resumeFile) {
        formData.append('resume_file', resumeFile);
      } else {
        formData.append('resume_text', resumeText);
      }

      formData.append('job_description', jobDescription);
      formData.append('target_role', targetRole);
      formData.append('target_company', targetCompany);
      if (linkedJobId) {
        formData.append('job_application_id', linkedJobId);
      }

      const res = await api.analyzeResume(formData);
      if (res.success) {
        setAnalysisResult(res.data);
        // Refresh history
        const histRes = await api.getSavedAnalyses();
        if (histRes.success) setSavedAnalyses(histRes.data || []);
      }
    } catch (err) {
      alert('Analysis Error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyKeyword = (keyword) => {
    navigator.clipboard.writeText(keyword);
    setCopiedKeyword(keyword);
    setTimeout(() => setCopiedKeyword(null), 1500);
  };

  const handleDeleteHistory = async (id, e) => {
    e.stopPropagation();
    try {
      await api.deleteAnalysis(id);
      setSavedAnalyses((prev) => prev.filter((a) => a.id !== id));
      if (analysisResult?.id === id) setAnalysisResult(null);
    } catch (err) {
      console.error('Failed to delete history item:', err);
    }
  };

  return (
    <div className="space-y-5 pb-12">
      
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-indigo-600 text-white shadow-xs">
            <FileSearch className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">AI Resume Analyser & ATS Match Studio</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Score your resume against any Job Description, identify missing ATS keywords, and rewrite weak bullet points.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg border border-slate-200 dark:border-slate-700 transition"
          >
            <Bot className="w-3.5 h-3.5 text-indigo-500" />
            <span>{aiLabel}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          </button>

          <button
            onClick={() => setHistoryOpen(!historyOpen)}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg border border-slate-200 dark:border-slate-700 transition"
          >
            <History className="w-3.5 h-3.5" />
            History ({savedAnalyses.length})
          </button>
        </div>
      </div>

      {/* History Drawer if toggled */}
      {historyOpen && (
        <div className="p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] shadow-xs animate-fadeIn">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-semibold text-slate-900 dark:text-white uppercase tracking-wider">Saved Resume Analyses</h4>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Click any card to inspect past ATS results</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-h-48 overflow-y-auto">
            {savedAnalyses.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  setAnalysisResult({
                    ...item,
                    matching_keywords: typeof item.matching_keywords === 'string' ? JSON.parse(item.matching_keywords) : item.matching_keywords,
                    missing_keywords: typeof item.missing_keywords === 'string' ? JSON.parse(item.missing_keywords) : item.missing_keywords,
                    suggestions: typeof item.suggestions === 'string' ? JSON.parse(item.suggestions) : item.suggestions,
                    bullet_improvements: typeof item.bullet_improvements === 'string' ? JSON.parse(item.bullet_improvements) : item.bullet_improvements,
                  });
                }}
                className="cursor-pointer p-3 rounded-lg bg-slate-50 dark:bg-[#0d0e14] border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 transition flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white truncate max-w-[150px]">{item.target_company}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[150px]">{item.target_role}</p>
                  <p className="text-[10px] text-slate-400 font-mono">{new Date(item.created_at).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded-md font-mono font-bold text-xs bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60">
                    {item.match_score}%
                  </span>
                  <button
                    onClick={(e) => handleDeleteHistory(item.id, e)}
                    className="p-1 text-slate-400 hover:text-rose-600 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Analysis Form */}
      <form onSubmit={handleRunAnalysis} className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Left Column: Resume Input (5 cols) */}
        <div className="lg:col-span-5 p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] shadow-xs space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.06] pb-2.5">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              1. Your Resume
            </h3>

            {/* Input Mode Toggle */}
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/[0.06]">
              <button
                type="button"
                onClick={() => setInputMode('upload')}
                className={`px-2.5 py-0.5 rounded-md text-xs font-medium transition ${
                  inputMode === 'upload' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Upload PDF
              </button>
              <button
                type="button"
                onClick={() => setInputMode('text')}
                className={`px-2.5 py-0.5 rounded-md text-xs font-medium transition ${
                  inputMode === 'text' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Paste Text
              </button>
            </div>
          </div>

          {inputMode === 'upload' ? (
            <div className="border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 rounded-xl p-6 text-center bg-slate-50/50 dark:bg-slate-900/30 transition">
              <input
                type="file"
                id="resumeUpload"
                accept=".pdf,.txt"
                onChange={handleFileChange}
                className="hidden"
              />
              <label htmlFor="resumeUpload" className="cursor-pointer flex flex-col items-center">
                <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-center mb-2.5">
                  <Upload className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-slate-900 dark:text-white mb-0.5">
                  {resumeFile ? resumeFile.name : 'Click to upload your Resume (PDF or TXT)'}
                </span>
                <span className="text-[11px] text-slate-500">
                  {resumeFile ? `${(resumeFile.size / 1024).toFixed(1)} KB — Ready to parse` : 'Parsed automatically on our Node.js backend'}
                </span>
              </label>
            </div>
          ) : (
            <div>
              <textarea
                rows={10}
                placeholder="Paste the full text of your resume here (Contact info, Skills, Experience, Education, Projects)..."
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50/50 dark:bg-[#0d0e14] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition font-mono leading-relaxed"
              />
            </div>
          )}

          {/* Quick populate sample resume button */}
          <button
            type="button"
            onClick={() => {
              setInputMode('text');
              setResumeText(`OM SHARMA
Full Stack Software Engineer | Bengaluru, India | om.sharma@example.com | linkedin.com/in/om-sharma

SUMMARY:
Results-driven Software Engineer with 2+ years of experience building high-performance web applications, distributed APIs, and real-time platforms using React, Node.js, TypeScript, and MySQL.

TECHNICAL SKILLS:
- Languages & Frameworks: JavaScript (ES6+), TypeScript, React.js, Next.js, Node.js, Express, HTML5, CSS3, Tailwind CSS, Python
- Databases & Storage: MySQL, PostgreSQL, Redis, MongoDB, Prisma ORM
- Cloud & DevOps: Docker, Git, GitHub Actions, AWS EC2, S3, RESTful APIs, WebSockets
- Engineering: System Design, Data Structures & Algorithms, Agile/Scrum, Jest Unit Testing

PROFESSIONAL EXPERIENCE:
Associate Software Engineer | TechFlow Systems (2024 - Present)
- Developed and maintained microservices in Node.js and Express handling 40,000+ daily requests with 99.9% uptime.
- Built responsive user dashboards in React and Tailwind CSS, reducing page load times by 35% through code splitting and memoization.
- Migrated legacy SQL queries to indexed MySQL relations, optimizing query latency from 320ms to 85ms under high concurrent read loads.
- Implemented JWT-based session security and role-based access control (RBAC).

PROJECTS:
Real-time Queue Dispatch Platform
- Engineered full stack queue orchestration platform using React, Express, and Redis pub/sub for real-time customer dispatch.
- Integrated automated CI/CD deployment pipeline via GitHub Actions.`);
            }}
            className="w-full py-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-lg transition text-center"
          >
            📋 Pre-fill with Sample Engineer Resume
          </button>
        </div>

        {/* Right Column: Job Description & Target Setup (7 cols) */}
        <div className="lg:col-span-7 p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] shadow-xs space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.06] pb-2.5">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              2. Target Role & Job Description
            </h3>

            {/* Quick Link from Tracked Jobs */}
            {allJobs.length > 0 && (
              <select
                value={linkedJobId}
                onChange={(e) => handleSelectJobFromDropdown(e.target.value)}
                className="text-[11px] bg-slate-50 dark:bg-[#0d0e14] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-md px-2 py-1 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="">Load from Tracked Job...</option>
                {allJobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.company} — {j.role}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Target Company</label>
              <input
                type="text"
                placeholder="e.g. Google, Atlassian, Razorpay"
                value={targetCompany}
                onChange={(e) => setTargetCompany(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50/50 dark:bg-[#0d0e14] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Target Role</label>
              <input
                type="text"
                placeholder="e.g. Software Engineer 1"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50/50 dark:bg-[#0d0e14] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Job Description (JD) *</label>
              <button
                type="button"
                onClick={() => {
                  setJobDescription(`We are seeking a talented Software Engineer to join our Core Platform team.
Responsibilities:
- Build, test, and ship resilient RESTful microservices and web client experiences.
- Collaborate with product designers and engineering leads to architect scalable database models in MySQL and Redis.
- Write clean, maintainable TypeScript and Node.js code with high unit test coverage.
- Work with Docker containers, CI/CD pipelines, and cloud monitoring tools like Datadog.

Qualifications:
- Bachelor's degree in Computer Science or equivalent practical experience.
- Strong proficiency in JavaScript/TypeScript, React, Node.js, and Express.
- Experience with relational databases (MySQL, PostgreSQL) and distributed caching (Redis).
- Familiarity with Docker, Kubernetes, CI/CD pipelines, and microservices architecture.
- Solid understanding of Data Structures, Algorithms, and System Design principles.`);
                }}
                className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
              >
                + Load Sample JD
              </button>
            </div>
            <textarea
              rows={8}
              required
              placeholder="Paste requirements, tech stack, and responsibilities from LinkedIn, Indeed, or careers page..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50/50 dark:bg-[#0d0e14] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition font-mono leading-relaxed"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg font-medium text-xs text-white bg-indigo-600 hover:bg-indigo-500 transition shadow-xs flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Analyzing ATS Semantic Match with {aiLabel}...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                Run AI ATS Scoring & Keyword Gap Audit
              </>
            )}
          </button>

        </div>

      </form>

      {/* Results View */}
      {analysisResult && (
        <div className="space-y-4 pt-1 animate-fadeIn">
          
          {/* Header & Gauge Scores */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            
            {/* Overall Match Score */}
            <div className="p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">ATS Match Score</span>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60">
                  {analysisResult.match_score >= 80 ? 'High Likelihood' : 'Needs Optimization'}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-3xl font-bold text-slate-900 dark:text-white tabular-nums">{analysisResult.match_score}%</span>
                <span className="text-xs text-slate-500">match with JD</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full transition-all duration-700"
                  style={{ width: `${analysisResult.match_score}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                Engine: <span className="text-slate-700 dark:text-slate-300 font-medium">{analysisResult.engine || 'AI Multi-Agent'}</span>
              </p>
            </div>

            {/* ATS Format Score */}
            <div className="p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] shadow-xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Formatting & Layout</span>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                  Parsable
                </span>
              </div>
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-3xl font-bold text-slate-900 dark:text-white tabular-nums">{analysisResult.ats_formatting_score || 85}%</span>
                <span className="text-xs text-slate-500">structural health</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full"
                  style={{ width: `${analysisResult.ats_formatting_score || 85}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                Font, bullet readability, and section parsability.
              </p>
            </div>

            {/* Executive Summary */}
            <div className="p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
                  Recruiter Synthesis
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed italic">
                  "{analysisResult.executive_summary}"
                </p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigateToAgents && onNavigateToAgents({
                    mode: 'coverLetter',
                    job: { company: targetCompany, role: targetRole, job_description: jobDescription }
                  })}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                >
                  Generate Tailored Cover Letter <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

          </div>

          {/* Keywords Breakdown (Matched vs Missing) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            
            {/* Missing Keywords (Crucial to add!) */}
            <div className="p-4 rounded-xl bg-amber-50/40 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase text-amber-800 dark:text-amber-400 tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Missing High-Priority Keywords
                </h4>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Click tag to copy</span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                These core skills appear in the Job Description but were not found in your resume:
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(analysisResult.missing_keywords || []).map((keyword, i) => (
                  <button
                    key={i}
                    onClick={() => handleCopyKeyword(keyword)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium font-mono bg-white dark:bg-slate-900 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-700/60 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition group"
                  >
                    <span>{keyword}</span>
                    {copiedKeyword === keyword ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3 text-slate-400 group-hover:text-amber-700 dark:group-hover:text-amber-300" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Matched Keywords */}
            <div className="p-4 rounded-xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase text-emerald-800 dark:text-emerald-400 tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Matched Skills Found ({analysisResult.matching_keywords?.length || 0})
                </h4>
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">Verified</span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                These keywords in your resume matched the employer's screening criteria:
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(analysisResult.matching_keywords || []).map((keyword, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-md text-xs font-medium font-mono bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700/60"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            </div>

          </div>

          {/* Actionable Recommendations to Beat Filters */}
          <div className="p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] shadow-xs space-y-3">
            <h4 className="text-xs font-semibold uppercase text-slate-900 dark:text-white tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              Tactical Steps to Beat ATS Filters
            </h4>
            <div className="space-y-2">
              {(analysisResult.suggestions || []).map((sugg, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-white/[0.06] text-xs">
                  <div className="w-5 h-5 rounded-md bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 font-bold flex items-center justify-center shrink-0 text-[10px] border border-indigo-200 dark:border-indigo-800/60">
                    {i + 1}
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{sugg}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Bullet Point Improvements (Before vs After) */}
          {(analysisResult.bullet_improvements || []).length > 0 && (
            <div className="p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase text-slate-900 dark:text-white tracking-wider">
                  Resume Bullet Point Enhancements (Google XYZ Formula)
                </h4>
                <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">Accomplished [X] by [Y] measured by [Z]</span>
              </div>

              <div className="space-y-3">
                {analysisResult.bullet_improvements.map((b, i) => (
                  <div key={i} className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-white/[0.06] text-xs space-y-2">
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-rose-600 dark:text-rose-400 block mb-0.5">Original (Unquantified):</span>
                      <p className="text-slate-700 dark:text-slate-400 font-mono text-[11px] bg-white dark:bg-[#0d0e14] p-2 rounded-md border border-slate-200 dark:border-slate-800">
                        {b.original}
                      </p>
                    </div>

                    <div>
                      <span className="text-[10px] font-semibold uppercase text-emerald-600 dark:text-emerald-400 block mb-0.5">Rewritten for Recruiter Impact:</span>
                      <p className="text-emerald-800 dark:text-emerald-300 font-mono text-[11px] bg-emerald-50/50 dark:bg-emerald-950/30 p-2 rounded-md border border-emerald-200 dark:border-emerald-800/40 leading-relaxed">
                        {b.improved}
                      </p>
                    </div>

                    {b.reason && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 italic pt-0.5">
                        💡 Recruiter insight: {b.reason}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
}
