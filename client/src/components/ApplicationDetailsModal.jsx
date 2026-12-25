import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Building2,
  MapPin,
  Calendar,
  DollarSign,
  Clock,
  ExternalLink,
  Edit,
  Trash2,
  Sparkles,
  CheckCircle2,
  FileText,
  MessageSquareCode,
  ShieldCheck,
  Plus,
  History,
  Layers,
  Check,
  AlertCircle,
  Tag,
  ArrowRight,
  RotateCcw,
  CheckCheck,
  ChevronRight,
  HelpCircle
} from 'lucide-react';
import { api } from '../services/api';

/**
 * Decode HTML entities and strip unwanted HTML tags to ensure
 * clean, readable job descriptions across all ATS sources.
 */
function cleanJobDescription(raw) {
  if (!raw) return '';
  let str = String(raw);

  const decodeEntities = (s) => {
    return s
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&apos;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .replace(/&#160;/g, ' ')
      .replace(/&bull;/g, '•')
      .replace(/&middot;/g, '·')
      .replace(/&mdash;/g, '—')
      .replace(/&ndash;/g, '–');
  };

  str = decodeEntities(decodeEntities(str));

  str = str
    .replace(/<br\s*[\/]?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '');

  const lines = str
    .split('\n')
    .map((l) => l.trim())
    .filter((l, idx, arr) => !(l === '' && arr[idx - 1] === ''));

  return lines.join('\n').trim();
}

export default function ApplicationDetailsModal({
  job,
  isOpen,
  onClose,
  onEdit,
  onDelete,
  onJobUpdated,
  onLaunchATS,
  onLaunchCoverLetter,
  onLaunchInterviewPrep
}) {
  const [activeTab, setActiveTab] = useState('pipeline'); // 'pipeline' | 'evidence' | 'audit'
  const [stages, setStages] = useState([]);
  const [loadingStages, setLoadingStages] = useState(false);
  const [isAddingRound, setIsAddingRound] = useState(false);
  const [newRoundName, setNewRoundName] = useState('');
  const [newRoundDate, setNewRoundDate] = useState(new Date().toISOString().split('T')[0]);

  // Round suggestions state
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  // Audit state
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [undoLoading, setUndoLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const loadStages = async () => {
    if (!job?.id) return;
    try {
      setLoadingStages(true);
      const res = await api.getApplicationStages(job.id);
      if (res.success && res.data) {
        setStages(res.data);
      }
    } catch (err) {
      console.error('Failed to load application stages:', err);
      // Fallback to job.interview_rounds
      const parsed = Array.isArray(job.interview_rounds)
        ? job.interview_rounds
        : (typeof job.interview_rounds === 'string' ? JSON.parse(job.interview_rounds || '[]') : []);
      setStages(parsed.map((r, i) => ({
        id: `legacy_${i}`,
        title: r.name,
        status: r.status === 'Passed' ? 'completed' : (r.status === 'Scheduled' ? 'in_progress' : 'not_started'),
        is_current: r.status === 'Scheduled',
        provenance: 'template',
        scheduled_at: r.date
      })));
    } finally {
      setLoadingStages(false);
    }
  };

  const loadSuggestions = async () => {
    if (!job?.id) return;
    try {
      setLoadingSuggestions(true);
      const res = await api.getJobRoundSuggestions(job.id);
      if (res.success) {
        setSuggestions(res.data || []);
      }
    } catch (err) {
      console.error('Failed to load round suggestions:', err);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const loadAuditLogs = async () => {
    if (!job?.id) return;
    try {
      setLoadingAudit(true);
      const res = await api.getApplicationAuditLogs(job.id);
      if (res.success) {
        setAuditLogs(res.data || []);
      }
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoadingAudit(false);
    }
  };

  useEffect(() => {
    if (isOpen && job?.id) {
      loadStages();
      if (activeTab === 'evidence') loadSuggestions();
      if (activeTab === 'audit') loadAuditLogs();
    }
  }, [isOpen, job?.id, activeTab]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      setStatusMessage('');
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen || !job) return null;

  const showToast = (msg) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(''), 3500);
  };

  const handleAdvanceStage = async (stageId) => {
    try {
      const res = await api.updateApplicationStage(job.id, stageId, { advanceToNext: true });
      if (res.success) {
        setStages(res.data);
        showToast(res.message || 'Advanced to next interview round!');
        if (onJobUpdated) onJobUpdated({ ...job, interview_rounds: res.data });
      }
    } catch (err) {
      console.error('Failed to advance stage:', err);
    }
  };

  const handleUpdateStageStatus = async (stageId, newStatus) => {
    try {
      const res = await api.updateApplicationStage(job.id, stageId, { status: newStatus });
      if (res.success) {
        setStages(res.data);
        if (onJobUpdated) onJobUpdated({ ...job, interview_rounds: res.data });
      }
    } catch (err) {
      console.error('Failed to update stage status:', err);
    }
  };

  const handleAddRoundSubmit = async (e) => {
    e.preventDefault();
    if (!newRoundName.trim()) return;

    try {
      const res = await api.addApplicationStage(job.id, {
        title: newRoundName.trim(),
        scheduled_at: newRoundDate || null
      });
      if (res.success) {
        setStages(res.data);
        setIsAddingRound(false);
        setNewRoundName('');
        showToast(`Added "${newRoundName.trim()}" to pipeline.`);
        if (onJobUpdated) onJobUpdated({ ...job, interview_rounds: res.data });
      }
    } catch (err) {
      console.error('Failed to add stage:', err);
    }
  };

  const handleUndo = async () => {
    try {
      setUndoLoading(true);
      const res = await api.undoLastChange(job.id);
      if (res.success) {
        setStages(res.data);
        showToast('Reverted last transition successfully!');
        if (onJobUpdated) onJobUpdated({ ...job, interview_rounds: res.data });
        if (activeTab === 'audit') loadAuditLogs();
      }
    } catch (err) {
      console.error('Failed to undo:', err);
      showToast(err.message || 'No prior state found to undo.');
    } finally {
      setUndoLoading(false);
    }
  };

  const handleSuggestionDecision = async (sugId, decision) => {
    try {
      await api.updateJobRoundSuggestion(job.id, sugId, decision);
      setSuggestions((prev) =>
        prev.map((s) => (s.id === sugId ? { ...s, user_decision: decision } : s))
      );
      if (decision === 'accepted') {
        showToast('Accepted suggestion and added round to pipeline!');
        loadStages();
      }
    } catch (err) {
      console.error('Failed to update suggestion:', err);
    }
  };

  const statusColors = {
    applied: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30',
    shortlisted: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30',
    interview: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30',
    offer: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
    rejected: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30',
  };

  const stageStatusBadges = {
    completed: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
    in_progress: 'bg-purple-500/20 text-purple-600 dark:text-purple-300 border-purple-500/40 shadow-sm animate-pulse',
    not_started: 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700',
    skipped: 'bg-zinc-500/15 text-zinc-500 dark:text-zinc-400 border-zinc-500/30'
  };

  if (!isOpen || !job) return null;

  const cleanedDescription = cleanJobDescription(job?.job_description);

  return createPortal(
    <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 !m-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 dark:bg-black/70 backdrop-blur-sm overflow-hidden animate-fadeIn">
      {/* Outer Modal Card with max-h-[88vh] to prevent offscreen clipping */}
      <div className="relative w-full max-w-2xl max-h-[88vh] flex flex-col stitch-card bg-white dark:bg-[#111319] border border-slate-200 dark:border-white/[0.08] rounded-2xl shadow-2xl overflow-hidden my-auto">
        
        {/* Pinned Header */}
        <div className="flex items-start justify-between gap-4 p-5 sm:p-6 border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-[#0c0d12]/70 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-lg text-white shadow-xs shrink-0">
              {job.company?.[0]?.toUpperCase() || 'J'}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight truncate">
                  {job.company}
                </h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${statusColors[job.status] || ''}`}>
                  {job.status}
                </span>
                {job.ats_score && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60">
                    ATS {job.ats_score}%
                  </span>
                )}
              </div>
              <p className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold truncate mt-0.5">
                {job.role}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleUndo}
              disabled={undoLoading}
              className="p-2 rounded-lg bg-slate-100 dark:bg-white/[0.05] hover:bg-slate-200 dark:hover:bg-white/[0.08] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-white/[0.08] transition shadow-xs"
              title="Undo last change (Invariant 5)"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${undoLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => onEdit(job)}
              className="p-2 rounded-lg bg-slate-100 dark:bg-white/[0.05] hover:bg-slate-200 dark:hover:bg-white/[0.08] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-white/[0.08] transition shadow-xs"
              title="Edit Application"
            >
              <Edit className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onDelete(job.id)}
              className="p-2 rounded-lg bg-slate-100 dark:bg-white/[0.05] hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 border border-slate-200 dark:border-white/[0.08] transition shadow-xs"
              title="Delete Application"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-100 dark:bg-white/[0.05] hover:bg-slate-200 dark:hover:bg-white/[0.08] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-white/[0.08] transition shadow-xs ml-1"
              title="Close Modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Status Toast */}
        {statusMessage && (
          <div className="px-5 py-2 bg-indigo-600 text-white text-xs font-semibold flex items-center justify-between animate-fadeIn">
            <span>{statusMessage}</span>
            <button onClick={() => setStatusMessage('')}><X className="w-3.5 h-3.5" /></button>
          </div>
        )}

        {/* Tab Segmented Control */}
        <div className="flex items-center px-5 sm:px-6 pt-3 pb-1 border-b border-slate-100 dark:border-slate-800/60 bg-white dark:bg-[#111319] shrink-0 gap-3">
          <button
            onClick={() => setActiveTab('pipeline')}
            className={`flex items-center gap-1.5 pb-2 px-1 text-xs font-bold border-b-2 transition ${
              activeTab === 'pipeline'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Stages & Pipeline
          </button>
          <button
            onClick={() => setActiveTab('evidence')}
            className={`flex items-center gap-1.5 pb-2 px-1 text-xs font-bold border-b-2 transition ${
              activeTab === 'evidence'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Round Evidence & AI
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`flex items-center gap-1.5 pb-2 px-1 text-xs font-bold border-b-2 transition ${
              activeTab === 'audit'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Audit Log (Invariant 5)
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 custom-scrollbar text-slate-800 dark:text-slate-200">
          
          {/* TAB 1: PIPELINE & LIVE STAGES */}
          {activeTab === 'pipeline' && (
            <>
              {/* Key Info Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Salary / CTC</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{job.salary_range || 'Not specified'}</span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Workplace</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{job.workplace_type || 'Remote'}</span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Location</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{job.location || 'Remote'}</span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Applied On</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {new Date(job.application_date || job.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* AI Multi-Agent Accelerators */}
              <div className="stitch-inner-card p-3.5 space-y-2.5 rounded-xl border border-slate-200 dark:border-white/[0.08]">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">AI Multi-Agent Accelerators</h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    onClick={() => onLaunchATS(job)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-[#1a1d27] hover:bg-slate-50 dark:hover:bg-[#222533] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/[0.08] shadow-xs transition text-center"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
                    ATS Match Score
                  </button>
                  <button
                    onClick={() => onLaunchCoverLetter(job)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-[#1a1d27] hover:bg-slate-50 dark:hover:bg-[#222533] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/[0.08] shadow-xs transition text-center"
                  >
                    <FileText className="w-3.5 h-3.5 text-indigo-500" />
                    Cover & Cold Email
                  </button>
                  <button
                    onClick={() => onLaunchInterviewPrep(job)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-[#1a1d27] hover:bg-slate-50 dark:hover:bg-[#222533] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/[0.08] shadow-xs transition text-center"
                  >
                    <MessageSquareCode className="w-3.5 h-3.5 text-indigo-500" />
                    Interview Prep
                  </button>
                </div>
              </div>

              {/* Per-Application Stages with Invariant 4 (Single Active Stage) */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">
                      Interview Stages ({stages.length})
                    </h4>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-mono font-bold bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
                      Single-Active Invariant
                    </span>
                  </div>
                  <button
                    onClick={() => setIsAddingRound(!isAddingRound)}
                    className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-500/30 px-2.5 py-1 rounded-lg transition"
                  >
                    <Plus className="w-3 h-3" />
                    Add Stage
                  </button>
                </div>

                {/* Inline Add Stage Form */}
                {isAddingRound && (
                  <form onSubmit={handleAddRoundSubmit} className="mb-3 p-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Stage Title (e.g. System Design, Bar Raiser)"
                        required
                        value={newRoundName}
                        onChange={(e) => setNewRoundName(e.target.value)}
                        className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                      />
                      <input
                        type="date"
                        value={newRoundDate}
                        onChange={(e) => setNewRoundDate(e.target.value)}
                        className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsAddingRound(false)}
                        className="px-3 py-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-sm"
                      >
                        Save Stage
                      </button>
                    </div>
                  </form>
                )}

                {loadingStages ? (
                  <p className="text-xs text-slate-400 italic">Syncing application stages...</p>
                ) : stages.length > 0 ? (
                  <div className="space-y-2.5">
                    {stages.map((stage, i) => {
                      const provenanceTag = stage.provenance === 'explicit_source'
                        ? 'Company Source'
                        : stage.provenance === 'ai_suggested'
                        ? 'AI Suggestion'
                        : stage.provenance === 'manual'
                        ? 'Manual Entry'
                        : 'Template';

                      return (
                        <div
                          key={stage.id || i}
                          className={`flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl border text-xs gap-2 transition ${
                            stage.is_current
                              ? 'bg-purple-500/5 dark:bg-purple-950/20 border-purple-500/40 shadow-sm'
                              : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-[11px] shrink-0 ${
                                stage.status === 'completed'
                                  ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                                  : stage.is_current
                                  ? 'bg-purple-500/30 text-purple-600 dark:text-purple-300 font-extrabold'
                                  : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {i + 1}
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-semibold text-slate-900 dark:text-white">
                                  {stage.title || stage.name}
                                </p>
                                {stage.is_current && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded font-mono font-bold bg-purple-500/20 text-purple-400 border border-purple-500/30">
                                    [CURRENT ACTIVE ROUND]
                                  </span>
                                )}
                                <span className="text-[9px] px-1.5 py-0.5 rounded font-mono font-medium bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                                  [{provenanceTag}]
                                </span>
                              </div>
                              {stage.scheduled_at && (
                                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                                  Scheduled: {new Date(stage.scheduled_at).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Stage Controls: Advance or Change Status */}
                          <div className="flex items-center gap-2 self-end sm:self-center">
                            {stage.is_current && (
                              <button
                                onClick={() => handleAdvanceStage(stage.id)}
                                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-white bg-purple-600 hover:bg-purple-500 shadow-sm transition"
                                title="Complete this round and advance to next stage"
                              >
                                Advance
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            )}

                            <select
                              value={stage.status || 'not_started'}
                              onChange={(e) => handleUpdateStageStatus(stage.id, e.target.value)}
                              className={`px-2 py-1 rounded text-[11px] font-bold border cursor-pointer focus:outline-none ${stageStatusBadges[stage.status] || stageStatusBadges.not_started} bg-transparent`}
                            >
                              <option value="not_started" className="bg-white dark:bg-slate-900 text-slate-500">Not Started</option>
                              <option value="in_progress" className="bg-white dark:bg-slate-900 text-purple-500">In Progress</option>
                              <option value="completed" className="bg-white dark:bg-slate-900 text-emerald-500">Completed</option>
                              <option value="skipped" className="bg-white dark:bg-slate-900 text-zinc-500">Skipped</option>
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">No interview stages recorded.</p>
                )}
              </div>

              {/* Target Job Description Preview */}
              {cleanedDescription && (
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider mb-2">
                    Target Job Description
                  </h4>
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 max-h-44 overflow-y-auto text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line custom-scrollbar">
                    {cleanedDescription}
                  </div>
                </div>
              )}

              {/* Personal Notes */}
              {job.notes && (
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider mb-2">
                    Personal Notes
                  </h4>
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {job.notes}
                  </div>
                </div>
              )}
            </>
          )}

          {/* TAB 2: ROUND SUGGESTIONS & EVIDENCE */}
          {activeTab === 'evidence' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-900 dark:text-white tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                    Interview Round Extraction & Provenance Evidence
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Extracted from target company job description with evidence citations and confidence scoring.
                  </p>
                </div>
                <button
                  onClick={loadSuggestions}
                  className="text-[11px] text-indigo-500 hover:underline"
                >
                  Refresh
                </button>
              </div>

              {loadingSuggestions ? (
                <p className="text-xs text-slate-400 italic">Extracting round evidence from job posting...</p>
              ) : suggestions.length > 0 ? (
                <div className="space-y-3">
                  {suggestions.map((sug) => {
                    const isAccepted = sug.user_decision === 'accepted';
                    const isDismissed = sug.user_decision === 'dismissed';

                    return (
                      <div
                        key={sug.id}
                        className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                          isAccepted
                            ? 'bg-emerald-500/5 dark:bg-emerald-950/20 border-emerald-500/30'
                            : isDismissed
                            ? 'bg-slate-100/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-60'
                            : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {sug.title}
                            </span>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                              sug.provenance === 'explicit_source'
                                ? 'bg-indigo-500/10 text-indigo-500 border border-indigo-500/20'
                                : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                            }`}>
                              [{sug.provenance === 'explicit_source' ? 'Company Source' : 'AI Suggestion'}]
                            </span>
                            {sug.confidence && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded font-mono bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                                {Math.round(sug.confidence * 100)}% Confidence
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isAccepted ? (
                              <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-500">
                                <CheckCheck className="w-3.5 h-3.5" />
                                Accepted
                              </span>
                            ) : isDismissed ? (
                              <span className="text-[11px] text-slate-400">Dismissed</span>
                            ) : (
                              <>
                                <button
                                  onClick={() => handleSuggestionDecision(sug.id, 'accepted')}
                                  className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition"
                                >
                                  Accept & Add
                                </button>
                                <button
                                  onClick={() => handleSuggestionDecision(sug.id, 'dismissed')}
                                  className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
                                >
                                  Dismiss
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {sug.source_excerpt && (
                          <div className="p-2.5 rounded-lg bg-white/80 dark:bg-black/40 border border-slate-200/80 dark:border-slate-800/80 text-[11px] text-slate-600 dark:text-slate-300 italic">
                            "{sug.source_excerpt}"
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-slate-400 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800">
                  <HelpCircle className="w-6 h-6 mx-auto mb-2 text-slate-500" />
                  <p>No round extraction evidence recorded for this posting.</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: AUDIT TRAIL */}
          {activeTab === 'audit' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between mb-1">
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-900 dark:text-white tracking-wider">
                    Immutable State Audit Trail (Invariant 5)
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Traceable log of all stage transitions, status updates, and user/AI decisions.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleUndo}
                    disabled={undoLoading}
                    className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg bg-indigo-600/10 hover:bg-indigo-600 text-indigo-600 hover:text-white border border-indigo-300 dark:border-indigo-500/30 transition"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Undo Last
                  </button>
                  <button
                    onClick={loadAuditLogs}
                    className="text-[11px] text-indigo-500 hover:underline"
                  >
                    Refresh
                  </button>
                </div>
              </div>

              {loadingAudit ? (
                <p className="text-xs text-slate-400 italic">Loading audit trail...</p>
              ) : auditLogs.length > 0 ? (
                <div className="space-y-2">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-slate-900 dark:text-white capitalize">
                          {log.action.replace(/_/g, ' ')}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {new Date(log.created_at).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Actor: <strong className="text-indigo-400">{log.actor_type}</strong></span>
                        {log.source_reference && <span>· Details: {log.source_reference}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-slate-400 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800">
                  <Clock className="w-6 h-6 mx-auto mb-2 text-slate-500" />
                  <p>No audit events recorded yet for this application.</p>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Pinned Footer */}
        <div className="flex items-center justify-between p-4 sm:px-6 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#0c0d12]/70 shrink-0 text-xs">
          {job.job_url ? (
            <a
              href={job.job_url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-medium"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Job Posting
            </a>
          ) : <span />}

          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-white rounded-xl transition"
          >
            Close
          </button>
        </div>

      </div>
    </div>,
    document.body
  );
}
