import React from 'react';
import confetti from 'canvas-confetti';
import ApplicationCard from './ApplicationCard';
import {
  Send,
  Star,
  Users,
  Trophy,
  XCircle,
  Plus
} from 'lucide-react';

const COLUMNS = [
  {
    id: 'applied',
    label: 'Applied',
    icon: Send,
    color: 'border-blue-500/60 text-blue-400 bg-blue-500/10',
    headerBadge: 'bg-blue-500/20 text-blue-300',
    dotColor: 'bg-blue-400'
  },
  {
    id: 'shortlisted',
    label: 'Shortlisted',
    icon: Star,
    color: 'border-amber-500/60 text-amber-400 bg-amber-500/10',
    headerBadge: 'bg-amber-500/20 text-amber-300',
    dotColor: 'bg-amber-400'
  },
  {
    id: 'interview',
    label: 'Interviewing',
    icon: Users,
    color: 'border-purple-500/60 text-purple-400 bg-purple-500/10',
    headerBadge: 'bg-purple-500/20 text-purple-300',
    dotColor: 'bg-purple-400'
  },
  {
    id: 'offer',
    label: 'Offers',
    icon: Trophy,
    color: 'border-emerald-500/60 text-emerald-400 bg-emerald-500/10',
    headerBadge: 'bg-emerald-500/20 text-emerald-300',
    dotColor: 'bg-emerald-400'
  },
  {
    id: 'rejected',
    label: 'Archived / Rejected',
    icon: XCircle,
    color: 'border-slate-600 text-slate-400 bg-slate-500/10',
    headerBadge: 'bg-slate-700 text-slate-300',
    dotColor: 'bg-slate-500'
  }
];

export default function KanbanBoard({
  jobs = [],
  onStatusChange,
  onSelectJob,
  onEditJob,
  onDeleteJob,
  onOpenATSForJob,
  onOpenAddModalWithStatus
}) {
  const handleStatusChangeWithConfetti = (jobId, newStatus) => {
    if (newStatus === 'offer') {
      try {
        confetti({
          particleCount: 120,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch (e) {
        // Fallback gracefully
      }
    }
    onStatusChange(jobId, newStatus);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5 items-start">
      {COLUMNS.map((col) => {
        const colJobs = jobs.filter((j) => j.status === col.id);
        const Icon = col.icon;

        return (
          <div
            key={col.id}
            className="flex flex-col rounded-xl bg-slate-100/60 dark:bg-[#0d0f15] border border-slate-200/80 dark:border-white/[0.06] p-3 min-h-[520px]"
          >
            {/* Column Header */}
            <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-200/80 dark:border-white/[0.06]">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${col.dotColor}`} />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  {col.label}
                </h3>
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  {colJobs.length}
                </span>
              </div>

              <button
                onClick={() => onOpenAddModalWithStatus && onOpenAddModalWithStatus(col.id)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition"
                title={`Add application to ${col.label}`}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Application Cards List */}
            <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[75vh] pr-0.5">
              {colJobs.map((job) => (
                <ApplicationCard
                  key={job.id}
                  job={job}
                  onStatusChange={handleStatusChangeWithConfetti}
                  onSelect={onSelectJob}
                  onEdit={onEditJob}
                  onDelete={onDeleteJob}
                  onOpenATSForJob={onOpenATSForJob}
                />
              ))}

              {colJobs.length === 0 && (
                <div className="flex flex-col items-center justify-center py-10 px-3 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 text-center">
                  <Icon className="w-5 h-5 text-slate-400 dark:text-slate-600 mb-1.5" />
                  <p className="text-xs text-slate-500 font-medium">No applications</p>
                  <button
                    onClick={() => onOpenAddModalWithStatus && onOpenAddModalWithStatus(col.id)}
                    className="mt-1.5 text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
                  >
                    + Add first
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
