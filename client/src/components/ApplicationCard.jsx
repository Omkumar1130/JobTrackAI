import React from 'react';
import {
  MapPin,
  Calendar,
  DollarSign,
  Clock,
  Sparkles,
  ExternalLink,
  MoreVertical,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export default function ApplicationCard({
  job,
  onStatusChange,
  onSelect,
  onEdit,
  onDelete,
  onOpenATSForJob
}) {
  const rounds = Array.isArray(job.interview_rounds)
    ? job.interview_rounds
    : typeof job.interview_rounds === 'string'
    ? JSON.parse(job.interview_rounds || '[]')
    : [];

  const passedRounds = rounds.filter((r) => r.status === 'Passed').length;

  const workplaceColors = {
    Remote: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50',
    Hybrid: 'text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800/50',
    'On-site': 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50',
  };

  return (
    <div className="group relative p-3.5 rounded-xl bg-white dark:bg-[#12151e] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.16] shadow-xs hover:shadow-sm transition-all duration-150">
      
      {/* Top Header: Company initial + Name + Workplace pill */}
      <div className="flex items-start justify-between gap-2.5 mb-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800/90 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center font-bold text-xs shrink-0">
            {job.company ? job.company[0].toUpperCase() : 'C'}
          </div>
          <div className="min-w-0">
            <h4
              onClick={() => onSelect(job)}
              className="font-semibold text-xs text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition cursor-pointer truncate"
              title={job.company}
            >
              {job.company}
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-normal" title={job.role}>
              {job.role}
            </p>
          </div>
        </div>

        {/* ATS Score badge if available */}
        {job.ats_score ? (
          <div
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold font-mono border shrink-0 flex items-center gap-1 ${
              job.ats_score >= 85
                ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50'
                : job.ats_score >= 70
                ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50'
                : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/50'
            }`}
            title="ATS Match Score"
          >
            <span>{job.ats_score}%</span>
          </div>
        ) : (
          <button
            onClick={() => onOpenATSForJob && onOpenATSForJob(job)}
            className="px-2 py-0.5 rounded-md text-[10px] font-medium text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-400 transition shrink-0"
            title="Analyze JD with AI"
          >
            Score JD
          </button>
        )}
      </div>

      {/* Meta Pills: Location, Salary, Type */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2.5 text-[11px]">
        <span
          className={`px-1.5 py-0.5 rounded-md border text-[10px] font-medium ${
            workplaceColors[job.workplace_type] || 'text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
          }`}
        >
          {job.workplace_type || 'Remote'}
        </span>

        {job.location && (
          <span className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40 px-1.5 py-0.5 rounded-md border border-slate-200/80 dark:border-slate-700/60">
            <MapPin className="w-2.5 h-2.5 text-slate-400" />
            <span className="truncate max-w-[85px]">{job.location}</span>
          </span>
        )}

        {job.salary_range && (
          <span className="flex items-center gap-1 text-[10px] font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/40 px-1.5 py-0.5 rounded-md border border-slate-200/80 dark:border-slate-700/60">
            <DollarSign className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />
            <span className="truncate max-w-[100px]">{job.salary_range}</span>
          </span>
        )}
      </div>

      {/* Interview Rounds tracker bar if present */}
      {rounds.length > 0 && (
        <div className="mb-2.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-150 dark:border-slate-800 text-[11px]">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1 text-[10px] font-medium">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-indigo-500" />
              Interview Rounds
            </span>
            <span className="text-indigo-600 dark:text-indigo-400 font-semibold font-mono">
              {passedRounds}/{rounds.length} Done
            </span>
          </div>
          <div className="w-full h-1 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden flex">
            {rounds.map((r, i) => (
              <div
                key={i}
                className={`h-full flex-1 border-r border-white dark:border-slate-900 last:border-0 ${
                  r.status === 'Passed'
                    ? 'bg-emerald-500'
                    : r.status === 'Rejected'
                    ? 'bg-rose-500'
                    : 'bg-indigo-500'
                }`}
                title={`Round ${i + 1}: ${r.name || r.type} (${r.status})`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Footer: Date & Quick Actions */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/[0.06] text-[10px] text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-1">
          <Calendar className="w-2.5 h-2.5 text-slate-400" />
          <span>
            {new Date(job.application_date || job.created_at).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            })}
          </span>
        </div>

        {/* Quick Status Select */}
        <select
          value={job.status}
          onChange={(e) => onStatusChange(job.id, e.target.value)}
          className="text-[10px] font-medium bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-md px-1.5 py-0.5 text-slate-700 dark:text-slate-300 focus:outline-none focus:border-indigo-500 cursor-pointer"
        >
          <option value="applied">Applied</option>
          <option value="shortlisted">Shortlisted</option>
          <option value="interview">Interview</option>
          <option value="offer">Offer</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>
    </div>
  );
}
