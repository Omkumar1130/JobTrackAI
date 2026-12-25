import React, { useState, useEffect } from 'react';
import {
  Search,
  Compass,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ExternalLink,
  Sparkles,
  MapPin,
  Building2,
  RefreshCw,
  SlidersHorizontal,
  ChevronRight,
  ShieldCheck,
  Layers,
  ArrowRight
} from 'lucide-react';
import { api } from '../services/api';

export default function JobDiscoveryPage({ onNavigateToATS, onApplicationCreated }) {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeWorkplace, setActiveWorkplace] = useState('all');
  const [savedJobIds, setSavedJobIds] = useState(new Set());
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [successToast, setSuccessToast] = useState('');

  // Direct ATS Board State (Greenhouse, Lever, Ashby)
  const [boardSource, setBoardSource] = useState('greenhouse');
  const [boardSlug, setBoardSlug] = useState('');
  const [isDirectBoardActive, setIsDirectBoardActive] = useState(false);
  const [activeBoardTitle, setActiveBoardTitle] = useState('');
  const [boardError, setBoardError] = useState('');

  const fetchJobs = async () => {
    try {
      setLoading(true);
      setIsDirectBoardActive(false);
      setBoardError('');
      const res = await api.getDiscoverJobs({ query: search, workplace_type: activeWorkplace });
      if (res.success) {
        setJobs(res.data || []);
        const saved = new Set((res.data || []).filter((j) => j.is_saved).map((j) => j.id));
        setSavedJobIds(saved);
      }
    } catch (err) {
      console.error('Failed to load live jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDirectBoard = async (source, slug) => {
    const cleanSlug = (slug || boardSlug).trim().toLowerCase();
    const cleanSource = source || boardSource;
    if (!cleanSlug) return;

    try {
      setLoading(true);
      setBoardError('');
      const res = await api.getPublicBoardJobs(cleanSource, cleanSlug);
      if (res.success && res.data) {
        setJobs(res.data);
        setIsDirectBoardActive(true);
        setActiveBoardTitle(`${cleanSlug.toUpperCase()} (${cleanSource})`);
        const saved = new Set((res.data || []).filter((j) => j.is_saved).map((j) => j.id));
        setSavedJobIds(saved);
        showToast(`Loaded ${res.count} live openings from ${cleanSlug} ATS!`);
      } else {
        setBoardError(res.message || 'No postings found on this board.');
      }
    } catch (err) {
      console.error('Public board error:', err);
      setBoardError(err.message || 'Failed to connect to ATS board.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isDirectBoardActive) {
      const timer = setTimeout(() => {
        fetchJobs();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [search, activeWorkplace]);

  const handleSaveToggle = async (job) => {
    try {
      const isCurrentlySaved = savedJobIds.has(job.id);
      if (isCurrentlySaved) {
        await api.unsaveJob(job.id);
        setSavedJobIds((prev) => {
          const next = new Set(prev);
          next.delete(job.id);
          return next;
        });
        showToast(`Removed from Saved Jobs`);
      } else {
        await api.saveJob(job.id, job);
        setSavedJobIds((prev) => new Set(prev).add(job.id));
        showToast(`Bookmarked to Saved Jobs`);
      }
    } catch (err) {
      console.error('Save toggle error:', err);
    }
  };

  const handleMarkAsApplied = async (job) => {
    try {
      setActionLoadingId(job.id);
      const res = await api.markJobAsApplied(job, 'career_site', 'Applied via Live Job Explorer');
      if (res.success) {
        showToast(`Marked as Applied to ${job.company_name}! Added to Pipeline.`);
        if (onApplicationCreated) onApplicationCreated(res.data);
      }
    } catch (err) {
      console.error('Mark applied error:', err);
    } finally {
      setActionLoadingId(null);
    }
  };

  const showToast = (msg) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(''), 3500);
  };

  return (
    <div className="space-y-5 pb-12">
      
      {/* Toast Notification */}
      {successToast && (
        <div className="fixed top-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-medium shadow-xl flex items-center gap-2 animate-fadeIn border border-slate-800 dark:border-slate-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <span>{successToast}</span>
        </div>
      )}

      {/* 1. Header Area */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-1">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 font-mono">Live ATS Aggregator (Arbeitnow & Greenhouse)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Live Job Discovery
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Continuously updated opportunities pulled directly from official company ATS platforms. Discovered jobs remain separate from your active applications until you explicitly <strong>Mark as Applied</strong>.
          </p>
        </div>

        {/* Search & Refresh */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter by title, skill, company..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64 pl-8 pr-4 py-1.5 text-xs rounded-lg bg-white dark:bg-[#11131a] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
            />
          </div>

          <button
            onClick={fetchJobs}
            className="p-1.5 rounded-lg bg-white dark:bg-[#11131a] border border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition shadow-xs"
            title="Refresh Live Listings"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Direct ATS Connector Bar */}
      <div className="p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-white uppercase tracking-wider">
              Direct Public ATS Board Ingestion
            </h3>
            <span className="text-[10px] font-mono font-semibold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/40 px-1.5 py-0.5 rounded-md">
              Zero-Scraping Official APIs
            </span>
          </div>

          {isDirectBoardActive && (
            <button
              onClick={fetchJobs}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline self-start sm:self-auto"
            >
              ← Back to Aggregated Feed
            </button>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchDirectBoard();
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
        >
          {/* ATS Provider Selector */}
          <select
            value={boardSource}
            onChange={(e) => setBoardSource(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-[#0d0e14] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
          >
            <option value="greenhouse">Greenhouse (boards-api)</option>
            <option value="lever">Lever (api.lever.co)</option>
            <option value="ashby">Ashby (api.ashbyhq.com)</option>
          </select>

          {/* Company Slug Input */}
          <div className="relative flex-1">
            <input
              type="text"
              value={boardSlug}
              onChange={(e) => setBoardSlug(e.target.value)}
              placeholder="Enter company slug (e.g. cloudflare, palantir, linear, stripe)..."
              className="w-full px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-[#0d0e14] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="px-3.5 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition shadow-xs flex items-center justify-center gap-1.5 shrink-0"
          >
            <Compass className="w-3.5 h-3.5" />
            Query Board
          </button>
        </form>

        {/* Quick Click Badges */}
        <div className="flex items-center gap-1.5 flex-wrap pt-0.5 text-[11px] text-slate-500">
          <span className="font-medium text-slate-500 dark:text-slate-400">Quick connect:</span>
          {[
            { name: 'Cloudflare', slug: 'cloudflare', src: 'greenhouse' },
            { name: 'Palantir', slug: 'palantir', src: 'lever' },
            { name: 'Linear', slug: 'linear', src: 'ashby' },
            { name: 'Twitch', slug: 'twitch', src: 'greenhouse' }
          ].map((preset) => (
            <button
              key={preset.slug}
              type="button"
              onClick={() => {
                setBoardSource(preset.src);
                setBoardSlug(preset.slug);
                fetchDirectBoard(preset.src, preset.slug);
              }}
              className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 border border-slate-200 dark:border-slate-700 transition font-medium"
            >
              {preset.name} ({preset.src})
            </button>
          ))}
        </div>

        {boardError && (
          <p className="text-xs text-rose-600 dark:text-rose-400 font-medium pt-1">
            ⚠️ {boardError}
          </p>
        )}
      </div>

      {/* 2. Workplace Filter Pills */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
        <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/[0.06]">
          {[
            { id: 'all', label: 'All Workplaces' },
            { id: 'remote', label: '100% Remote' },
            { id: 'hybrid', label: 'Hybrid' },
            { id: 'onsite', label: 'On-site' }
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => setActiveWorkplace(pill.id)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                activeWorkplace === pill.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {isDirectBoardActive && (
          <span className="text-xs font-medium font-mono text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 px-2.5 py-1 rounded-lg">
            Active: {activeBoardTitle} ({jobs.length} roles)
          </span>
        )}
      </div>

      {/* 3. Job Listings Grid */}
      {loading ? (
        <div className="py-20 text-center text-xs text-slate-400 space-y-2">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto text-indigo-600 dark:text-indigo-400" />
          <p>Querying live ATS feeds and normalizing recruitment rounds...</p>
        </div>
      ) : jobs.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] space-y-2">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">No jobs matched your filter</p>
          <p className="text-xs text-slate-500">Try broadening your search or switching workplace mode.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start">
          {jobs.map((job) => {
            const isSaved = savedJobIds.has(job.id);
            const isApplying = actionLoadingId === job.id;

            return (
              <div
                key={job.id}
                className="p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.16] shadow-xs hover:shadow-sm transition flex flex-col justify-between space-y-3"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-semibold font-mono px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        {job.source}
                      </span>
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md border ${
                        job.workplace_type === 'remote'
                          ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40'
                          : 'bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}>
                        {job.workplace_type.toUpperCase()}
                      </span>
                    </div>

                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white pt-0.5">
                      {job.title}
                    </h3>
                    <p className="text-xs font-normal text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      {job.company_name} · <MapPin className="w-3.5 h-3.5 text-slate-400" /> {job.location_text}
                    </p>
                  </div>

                  {/* Bookmark Button */}
                  <button
                    onClick={() => handleSaveToggle(job)}
                    className={`p-1.5 rounded-lg border transition ${
                      isSaved
                        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/40 text-amber-600 dark:text-amber-400'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                    title={isSaved ? 'Bookmarked' : 'Save for later'}
                  >
                    {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                  </button>
                </div>

                {/* Tags / Requirements */}
                {job.tags && job.tags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {job.tags.slice(0, 5).map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                {/* Extracted Selection Rounds Preview */}
                {job.suggested_rounds && (
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-white/[0.06] space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-indigo-500" />
                        Recruitment Rounds ({job.suggested_rounds.length})
                      </span>
                      <span className="text-[10px] text-slate-400">Snapshot upon apply</span>
                    </div>
                    <div className="flex items-center gap-1 overflow-x-auto text-[10px] text-slate-500 dark:text-slate-400 scrollbar-none">
                      {job.suggested_rounds.map((r, idx) => (
                        <span key={r.name} className="flex items-center gap-1 whitespace-nowrap">
                          <strong className="text-slate-800 dark:text-slate-200 font-medium">{r.name}</strong>
                          {idx < job.suggested_rounds.length - 1 && <ChevronRight className="w-3 h-3 text-slate-400" />}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/[0.06] gap-2">
                  <div className="flex items-center gap-2">
                    {job.apply_url && (
                      <a
                        href={job.apply_url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 transition flex items-center gap-1"
                        title="Open external employer application page"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Apply on Site
                      </a>
                    )}
                    <button
                      onClick={() => onNavigateToATS && onNavigateToATS({ company: job.company_name, role: job.title, jd: job.description_text })}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 transition flex items-center gap-1"
                      title="Test ATS Match with uploaded resume"
                    >
                      <Sparkles className="w-3 h-3 text-indigo-500" />
                      ATS Scan
                    </button>
                  </div>

                  {/* Mark as Applied (Primary Trigger) */}
                  <button
                    onClick={() => handleMarkAsApplied(job)}
                    disabled={isApplying}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 transition active:scale-95 shadow-xs flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isApplying ? 'Recording...' : 'Mark as Applied'}
                  </button>
                </div>

              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
