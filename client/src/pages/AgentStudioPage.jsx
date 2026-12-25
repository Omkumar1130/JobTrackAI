import React, { useState } from 'react';
import { api } from '../services/api';
import { useAIConfig } from '../context/AIConfigContext';
import {
  FileText,
  Mail,
  Share2,
  Mic,
  MessageSquareCode,
  Copy,
  Check,
  Send,
  Sliders,
  Bot,
  BrainCircuit,
  Wand2,
  Sparkles,
  ArrowRight,
  Terminal,
  HelpCircle,
  Briefcase
} from 'lucide-react';

export default function AgentStudioPage({ initialConfig = null }) {
  const { mode, provider, setIsModalOpen } = useAIConfig();
  const aiLabel = mode === 'platform' ? 'JobTrack AI' : mode === 'local' ? 'Offline heuristics' : `Your ${provider}`;

  const [activeTab, setActiveTab] = useState(initialConfig?.mode || 'bullet'); // 'bullet' | 'outreach' | 'interview'

  // Bullet Rewriter State
  const [bulletInput, setBulletInput] = useState('Worked on backend API using Node.js and Express to fetch user jobs.');
  const [bulletRole, setBulletRole] = useState('Software Engineer');
  const [bulletTech, setBulletTech] = useState('Node.js, Express, MySQL, Redis, AWS');
  const [bulletResult, setBulletResult] = useState(null);
  const [loadingBullet, setLoadingBullet] = useState(false);

  // Cover Letter / Outreach State
  const [outreachCompany, setOutreachCompany] = useState(initialConfig?.job?.company || 'Atlassian');
  const [outreachRole, setOutreachRole] = useState(initialConfig?.job?.role || 'Associate Software Engineer');
  const [outreachJD, setOutreachJD] = useState(initialConfig?.job?.job_description || 'Looking for an engineer proficient in React, distributed systems, and modern APIs.');
  const [outreachSkills, setOutreachSkills] = useState('React, TypeScript, Node.js, Express, MySQL, Docker, CI/CD');
  const [outreachResult, setOutreachResult] = useState(null);
  const [loadingOutreach, setLoadingOutreach] = useState(false);

  // Interview Coach State
  const [coachCompany, setCoachCompany] = useState(initialConfig?.job?.company || 'Google');
  const [coachRole, setCoachRole] = useState(initialConfig?.job?.role || 'Software Engineer');
  const [coachJD, setCoachJD] = useState(initialConfig?.job?.job_description || 'Algorithmic complexity, system design, concurrency, distributed storage.');
  const [coachResult, setCoachResult] = useState(null);
  const [loadingCoach, setLoadingCoach] = useState(false);

  // Copy helper
  const [copiedId, setCopiedId] = useState(null);
  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  // Run Bullet Rewriter
  const handleRunBullet = async (e) => {
    e.preventDefault();
    setLoadingBullet(true);
    try {
      const res = await api.enhanceBullet({
        bulletPoint: bulletInput,
        targetRole: bulletRole,
        techStack: bulletTech,
      });
      if (res.success) setBulletResult(res.data);
    } catch (err) {
      alert('Bullet Enhancer Error: ' + err.message);
    } finally {
      setLoadingBullet(false);
    }
  };

  // Run Outreach Generator
  const handleRunOutreach = async (e) => {
    e.preventDefault();
    setLoadingOutreach(true);
    try {
      const res = await api.generateCoverLetter({
        company: outreachCompany,
        role: outreachRole,
        jobDescription: outreachJD,
        candidateSkills: outreachSkills,
      });
      if (res.success) setOutreachResult(res.data);
    } catch (err) {
      alert('Outreach Error: ' + err.message);
    } finally {
      setLoadingOutreach(false);
    }
  };

  // Run Interview Coach
  const handleRunCoach = async (e) => {
    e.preventDefault();
    setLoadingCoach(true);
    try {
      const res = await api.generateInterviewPrep({
        company: coachCompany,
        role: coachRole,
        jobDescription: coachJD,
      });
      if (res.success) setCoachResult(res.data);
    } catch (err) {
      alert('Interview Coach Error: ' + err.message);
    } finally {
      setLoadingCoach(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Workbench Header */}
      <div className="stitch-card p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <BrainCircuit className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              AI Multi-Agent Career Suite
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Deterministic prompt orchestration for XYZ bullet points, cold recruiter outreach, and interview prep.
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.05] dark:hover:bg-white/[0.09] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/[0.08] transition shadow-xs"
        >
          <Bot className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
          <span>{aiLabel}</span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        </button>
      </div>

      {/* Segmented Mode Switcher */}
      <div className="flex p-1 rounded-xl bg-slate-100 dark:bg-[#12141c] border border-slate-200 dark:border-white/[0.08] gap-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('bullet')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
            activeTab === 'bullet'
              ? 'bg-white dark:bg-[#1c1f2b] text-indigo-600 dark:text-indigo-400 shadow-xs border border-slate-200/80 dark:border-white/[0.08]'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Wand2 className="w-3.5 h-3.5" />
          XYZ Bullet Rewriter
        </button>

        <button
          onClick={() => setActiveTab('outreach')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
            activeTab === 'outreach'
              ? 'bg-white dark:bg-[#1c1f2b] text-indigo-600 dark:text-indigo-400 shadow-xs border border-slate-200/80 dark:border-white/[0.08]'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          Cover & Cold Outreach
        </button>

        <button
          onClick={() => setActiveTab('interview')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
            activeTab === 'interview'
              ? 'bg-white dark:bg-[#1c1f2b] text-indigo-600 dark:text-indigo-400 shadow-xs border border-slate-200/80 dark:border-white/[0.08]'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <MessageSquareCode className="w-3.5 h-3.5" />
          Interview Round Playbook
        </button>
      </div>

      {/* TAB 1: Bullet Rewriter */}
      {activeTab === 'bullet' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Input Form */}
          <div className="lg:col-span-5 stitch-card p-5 space-y-4">
            <div className="border-b border-slate-100 dark:border-white/[0.06] pb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Source Bullet Specification
              </h2>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Target Role
              </label>
              <input
                type="text"
                value={bulletRole}
                onChange={(e) => setBulletRole(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-[#12141c] transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Key Tech Stack / Context
              </label>
              <input
                type="text"
                value={bulletTech}
                onChange={(e) => setBulletTech(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-[#12141c] transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Raw Bullet Point to Supercharge *
              </label>
              <textarea
                rows={4}
                required
                value={bulletInput}
                onChange={(e) => setBulletInput(e.target.value)}
                placeholder="e.g. Worked on frontend app with React and Redux..."
                className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-[#12141c] transition"
              />
            </div>

            <button
              onClick={handleRunBullet}
              disabled={loadingBullet}
              className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition flex items-center justify-center gap-2 shadow-xs disabled:opacity-50"
            >
              <Wand2 className="w-3.5 h-3.5" />
              {loadingBullet ? 'Enhancing with AI...' : 'Re-engineer Bullet Point'}
            </button>
          </div>

          {/* Results Output */}
          <div className="lg:col-span-7 space-y-4">
            {bulletResult ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-1">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Google XYZ Formula Rewrites
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    Engine: <strong className="text-indigo-600 dark:text-indigo-400">{bulletResult.engine}</strong>
                  </span>
                </div>

                {bulletResult.variations?.map((v, i) => (
                  <div key={i} className="stitch-card p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">{v.label}</span>
                      <button
                        onClick={() => handleCopy(v.text, `b-${i}`)}
                        className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] transition"
                      >
                        {copiedId === `b-${i}` ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                        {copiedId === `b-${i}` ? 'Copied' : 'Copy'}
                      </button>
                    </div>

                    <p className="text-xs text-slate-900 dark:text-slate-100 font-mono leading-relaxed bg-slate-50 dark:bg-[#0a0c10] p-3 rounded-lg border border-slate-200 dark:border-white/[0.06]">
                      {v.text}
                    </p>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                      💡 {v.key_takeaway}
                    </p>
                  </div>
                ))}

                {bulletResult.power_verbs_suggested && (
                  <div className="stitch-inner-card p-3.5 space-y-2">
                    <span className="text-slate-600 dark:text-slate-400 font-semibold text-xs block">Recommended Action Verbs:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {bulletResult.power_verbs_suggested.map((verb, idx) => (
                        <span key={idx} className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-medium border border-indigo-200/80 dark:border-indigo-800/60">
                          {verb}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="stitch-card p-12 border-dashed text-center flex flex-col items-center justify-center">
                <Wand2 className="w-7 h-7 text-slate-400 dark:text-slate-600 mb-2" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Click "Re-engineer Bullet Point" to inspect XYZ formula variations.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Cover Letter & Cold Outreach */}
      {activeTab === 'outreach' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Input Form */}
          <div className="lg:col-span-5 stitch-card p-5 space-y-4">
            <div className="border-b border-slate-100 dark:border-white/[0.06] pb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Target Outreach Context
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Company</label>
                <input
                  type="text"
                  value={outreachCompany}
                  onChange={(e) => setOutreachCompany(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-[#12141c] transition"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Role Title</label>
                <input
                  type="text"
                  value={outreachRole}
                  onChange={(e) => setOutreachRole(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-[#12141c] transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Your Key Skills & Strengths</label>
              <input
                type="text"
                value={outreachSkills}
                onChange={(e) => setOutreachSkills(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-[#12141c] transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Job Description or Company Notes</label>
              <textarea
                rows={4}
                value={outreachJD}
                onChange={(e) => setOutreachJD(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-[#12141c] transition"
              />
            </div>

            <button
              onClick={handleRunOutreach}
              disabled={loadingOutreach}
              className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition flex items-center justify-center gap-2 shadow-xs disabled:opacity-50"
            >
              <Mail className="w-3.5 h-3.5" />
              {loadingOutreach ? 'Drafting with AI...' : 'Generate Application Package'}
            </button>
          </div>

          {/* Results Output */}
          <div className="lg:col-span-7 space-y-4">
            {outreachResult ? (
              <div className="space-y-4">
                
                {/* Cold Email to Hiring Manager */}
                <div className="stitch-card p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-indigo-500" /> High-Response Cold Email to Recruiter
                    </span>
                    <button
                      onClick={() => handleCopy(outreachResult.cold_outreach_email, 'cold-email')}
                      className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] transition"
                    >
                      {copiedId === 'cold-email' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      {copiedId === 'cold-email' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <pre className="text-xs text-slate-900 dark:text-slate-100 font-mono whitespace-pre-wrap bg-slate-50 dark:bg-[#0a0c10] p-3 rounded-lg border border-slate-200 dark:border-white/[0.06] leading-relaxed">
                    {outreachResult.cold_outreach_email}
                  </pre>
                </div>

                {/* LinkedIn Connection Note */}
                <div className="stitch-card p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Share2 className="w-3.5 h-3.5 text-indigo-500" /> 300-Char LinkedIn Connection Request Note
                    </span>
                    <button
                      onClick={() => handleCopy(outreachResult.linkedin_connection_note, 'linkedin-note')}
                      className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] transition"
                    >
                      {copiedId === 'linkedin-note' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      {copiedId === 'linkedin-note' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-900 dark:text-slate-100 font-mono bg-slate-50 dark:bg-[#0a0c10] p-3 rounded-lg border border-slate-200 dark:border-white/[0.06]">
                    {outreachResult.linkedin_connection_note}
                  </p>
                </div>

                {/* 30-Sec Elevator Pitch */}
                {outreachResult.elevator_pitch && (
                  <div className="stitch-card p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Mic className="w-3.5 h-3.5 text-indigo-500" /> 30-Second Spoken Elevator Pitch
                      </span>
                      <button
                        onClick={() => handleCopy(outreachResult.elevator_pitch, 'pitch')}
                        className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] transition"
                      >
                        {copiedId === 'pitch' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                        {copiedId === 'pitch' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 italic bg-slate-50 dark:bg-[#0a0c10] p-3 rounded-lg border border-slate-200 dark:border-white/[0.06] leading-relaxed">
                      "{outreachResult.elevator_pitch}"
                    </p>
                  </div>
                )}

                {/* Full Cover Letter */}
                <div className="stitch-card p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-indigo-500" /> Full Tailored Cover Letter
                    </span>
                    <button
                      onClick={() => handleCopy(outreachResult.cover_letter, 'cover-letter')}
                      className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] transition"
                    >
                      {copiedId === 'cover-letter' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      {copiedId === 'cover-letter' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="text-xs text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-[#0a0c10] p-4 rounded-lg border border-slate-200 dark:border-white/[0.06] whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto custom-scrollbar">
                    {outreachResult.cover_letter}
                  </div>
                </div>

              </div>
            ) : (
              <div className="stitch-card p-12 border-dashed text-center flex flex-col items-center justify-center">
                <Mail className="w-7 h-7 text-slate-400 dark:text-slate-600 mb-2" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Click "Generate Application Package" to draft customized recruiter letters & notes.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Interview Coach & Round Playbook */}
      {activeTab === 'interview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Input Form */}
          <div className="lg:col-span-5 stitch-card p-5 space-y-4">
            <div className="border-b border-slate-100 dark:border-white/[0.06] pb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Target Interview Setup
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Company</label>
                <input
                  type="text"
                  value={coachCompany}
                  onChange={(e) => setCoachCompany(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-[#12141c] transition"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Role Title</label>
                <input
                  type="text"
                  value={coachRole}
                  onChange={(e) => setCoachRole(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-[#12141c] transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Target JD / Tech Stack Focus</label>
              <textarea
                rows={5}
                value={coachJD}
                onChange={(e) => setCoachJD(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-[#12141c] transition"
              />
            </div>

            <button
              onClick={handleRunCoach}
              disabled={loadingCoach}
              className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition flex items-center justify-center gap-2 shadow-xs disabled:opacity-50"
            >
              <MessageSquareCode className="w-3.5 h-3.5" />
              {loadingCoach ? 'Assembling Playbook...' : 'Generate Interview Playbook'}
            </button>
          </div>

          {/* Results Output */}
          <div className="lg:col-span-7 space-y-4">
            {coachResult ? (
              <div className="space-y-4">
                
                {/* Technical & Coding Questions */}
                <div className="stitch-card p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Target Technical & Coding Questions
                  </h3>
                  <div className="space-y-2.5">
                    {coachResult.technical_questions?.map((q, i) => (
                      <div key={i} className="p-3 rounded-lg bg-slate-50 dark:bg-[#0a0c10] border border-slate-200 dark:border-white/[0.06] text-xs space-y-1.5">
                        <div className="flex items-start justify-between text-slate-600 dark:text-slate-400 gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">{q.question}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-mono font-medium border border-indigo-200 dark:border-indigo-800/60 shrink-0">
                            {q.topic}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300">
                          <strong className="text-slate-900 dark:text-white">Key points:</strong> {q.key_points_to_mention}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* System Design Challenges */}
                {coachResult.system_design_topics && (
                  <div className="stitch-card p-4 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      System Design & Architecture Prompts
                    </h3>
                    <div className="space-y-2">
                      {coachResult.system_design_topics.map((sd, i) => (
                        <div key={i} className="p-3 rounded-lg bg-slate-50 dark:bg-[#0a0c10] border border-slate-200 dark:border-white/[0.06] text-xs space-y-1">
                          <p className="font-semibold text-slate-900 dark:text-white">{sd.topic}</p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300">{sd.architectural_considerations}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Behavioral Questions */}
                {coachResult.behavioral_star_questions && (
                  <div className="stitch-card p-4 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      STAR Behavioral Framework Questions
                    </h3>
                    <div className="space-y-2">
                      {coachResult.behavioral_star_questions.map((b, i) => (
                        <div key={i} className="p-3 rounded-lg bg-slate-50 dark:bg-[#0a0c10] border border-slate-200 dark:border-white/[0.06] text-xs space-y-1">
                          <p className="font-semibold text-slate-900 dark:text-white">{b.question}</p>
                          <p className="text-[11px] text-amber-600 dark:text-amber-400 italic">💡 Strategy: {b.recommended_star_angle}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Reverse Interview Questions */}
                {coachResult.smart_questions_to_ask_interviewer && (
                  <div className="stitch-card p-4 space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Questions To Ask Your Interviewer
                    </h3>
                    <ul className="list-disc list-inside space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                      {coachResult.smart_questions_to_ask_interviewer.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}

              </div>
            ) : (
              <div className="stitch-card p-12 border-dashed text-center flex flex-col items-center justify-center">
                <MessageSquareCode className="w-7 h-7 text-slate-400 dark:text-slate-600 mb-2" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Click "Generate Interview Playbook" to prepare technical, design, and STAR answers.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
