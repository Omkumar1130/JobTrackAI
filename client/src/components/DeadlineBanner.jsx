import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Clock, AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function DeadlineBanner({ onSelectJob }) {
  const [deadlines, setDeadlines] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDeadlines() {
      try {
        const res = await api.getUpcomingDeadlines();
        if (res.success) {
          setDeadlines(res.data || []);
        }
      } catch (err) {
        console.warn('Failed to load deadlines:', err);
      } finally {
        setLoading(false);
      }
    }
    loadDeadlines();
  }, []);

  if (loading || deadlines.length === 0) return null;

  return (
    <div className="mb-6 rounded-2xl bg-gradient-to-r from-amber-500/10 via-indigo-500/10 to-purple-500/10 border border-amber-500/30 p-4 backdrop-blur-md">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0">
            <Clock className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              Upcoming Deadlines & Follow-ups
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-extrabold uppercase">
                {deadlines.length} Actions Due
              </span>
            </h4>
            <p className="text-xs text-slate-300">
              Don't let opportunities go cold. Follow-up or prepare for rounds before deadlines pass.
            </p>
          </div>
        </div>

        {/* Scrollable Badges */}
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
          {deadlines.map((item) => {
            const deadlineDate = new Date(item.deadline_date);
            const today = new Date();
            const diffTime = deadlineDate - today;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            const isOverdue = diffDays < 0;

            return (
              <div
                key={item.id}
                onClick={() => onSelectJob && onSelectJob(item.id)}
                className="cursor-pointer group flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700/80 hover:border-amber-400/80 transition-all text-xs shrink-0"
              >
                <div className="w-6 h-6 rounded-lg bg-indigo-950 text-indigo-300 font-bold flex items-center justify-center text-[11px]">
                  {item.company[0]}
                </div>
                <div>
                  <span className="font-semibold text-white group-hover:text-amber-300 transition">
                    {item.company}
                  </span>
                  <span className="text-[11px] text-slate-400 ml-1.5">
                    ({item.role})
                  </span>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                    isOverdue
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                      : diffDays <= 3
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                  }`}
                >
                  {isOverdue ? 'Overdue' : `${diffDays}d left`}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
