import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import ApplicationModal from '../components/ApplicationModal';
import ApplicationDetailsModal from '../components/ApplicationDetailsModal';
import AddReminderModal from '../components/AddReminderModal';
import NotificationDropdown from '../components/NotificationDropdown';
import {
  Search,
  Filter,
  Plus,
  RefreshCw,
  ExternalLink,
  Clock,
  Sparkles,
  ArrowRight,
  Calendar,
  Layers,
  ChevronRight,
  TrendingUp,
  SlidersHorizontal,
  Bot,
  Bell,
  Check
} from 'lucide-react';

export default function DashboardPage({ onNavigateToATS, onNavigateToAgents, onOpenEmailReview, onNavigateToDiscover }) {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('board'); // 'board' | 'table' | 'calendar'
  const [activeFilterChip, setActiveFilterChip] = useState('all');
  const [search, setSearch] = useState('');

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);
  const [targetColumnStatus, setTargetColumnStatus] = useState('applied');

  // Reminders state
  const [reminders, setReminders] = useState([]);
  const [loadingReminders, setLoadingReminders] = useState(false);
  const [isAddReminderModalOpen, setIsAddReminderModalOpen] = useState(false);

  const fetchJobs = async () => {
    try {
      const res = await api.getJobs();
      if (res.success) {
        setJobs(res.data || []);
      }
    } catch (err) {
      console.error('Error fetching jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchReminders = async () => {
    try {
      setLoadingReminders(true);
      const res = await api.getReminders();
      if (res.success) {
        setReminders(res.data || []);
      }
    } catch (err) {
      console.error('Error fetching reminders:', err);
    } finally {
      setLoadingReminders(false);
    }
  };

  useEffect(() => {
    fetchJobs();
    fetchReminders();
  }, []);

  const handleCompleteReminder = async (remId) => {
    try {
      setReminders((prev) => prev.filter((r) => r.id !== remId));
      await api.completeReminder(remId);
    } catch (err) {
      console.error('Error completing reminder:', err);
      fetchReminders();
    }
  };

  const handleCreateReminder = async (payload) => {
    try {
      await api.createReminder(payload);
      setIsAddReminderModalOpen(false);
      fetchReminders();
    } catch (err) {
      console.error('Failed to create reminder:', err);
    }
  };

  const formatReminderTime = (scheduledAt) => {
    if (!scheduledAt) return '';
    try {
      const date = new Date(scheduledAt);
      const now = new Date();
      const diffMs = date - now;
      const diffHours = Math.round(diffMs / (1000 * 60 * 60));
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

      if (diffHours < 0) return 'Overdue';
      if (diffHours <= 24) return `${diffHours} hrs left`;
      if (diffDays === 1) return 'Tomorrow';
      if (diffDays <= 7) return `${diffDays} days left`;
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  };

  const handleStatusChange = async (jobId, newStatus) => {
    try {
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, status: newStatus } : j))
      );
      await api.updateJobStatus(jobId, newStatus);
    } catch (err) {
      fetchJobs();
    }
  };

  const handleCreateOrUpdate = async (formData) => {
    try {
      if (editingJob) {
        await api.updateJob(editingJob.id, formData);
      } else {
        await api.createJob(formData);
      }
      setIsAddModalOpen(false);
      setEditingJob(null);
      fetchJobs();
    } catch (err) {
      console.error('Failed to save job application:', err);
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (window.confirm('Delete this job application?')) {
      try {
        await api.deleteJob(jobId);
        if (selectedJob?.id === jobId) setSelectedJob(null);
        fetchJobs();
      } catch (err) {
        console.error('Failed to delete job:', err);
      }
    }
  };

  // Filter jobs based on chips and search
  const filteredJobs = jobs.filter((j) => {
    if (search && !`${j.company} ${j.role} ${j.location}`.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    if (activeFilterChip === '85') return (j.ats_score || 0) >= 85;
    if (activeFilterChip === 'due') return !!j.deadline_date;
    if (activeFilterChip === 'bengaluru') return (j.location || '').toLowerCase().includes('bengaluru') || (j.workplace_type === 'Remote');
    return true;
  });

  const appliedJobs = filteredJobs.filter((j) => j.status === 'applied');
  const shortlistedJobs = filteredJobs.filter((j) => j.status === 'shortlisted');
  const interviewJobs = filteredJobs.filter((j) => j.status === 'interview');
  const offerJobs = filteredJobs.filter((j) => j.status === 'offer');

  return (
    <div className="space-y-6 pb-12">
      
      {/* 1. Header Area */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-1">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-0.5">
            Sunday, 11 October
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-sans">
            Welcome back, Aman
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            2 interviews scheduled in the next 48 hours and 1 assessment expiring today.
          </p>
        </div>

        {/* Action Bar */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Search Bar with ⌘K */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search roles, skills, companies"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-56 sm:w-64 pl-8 pr-10 py-1.5 text-xs rounded-lg bg-white dark:bg-[#11131a] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
            />
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded font-mono">
              ⌘K
            </span>
          </div>

          {/* Notification Center */}
          <NotificationDropdown />

          {/* Filter button */}
          <button
            onClick={() => setActiveFilterChip(activeFilterChip === 'all' ? '85' : 'all')}
            className="p-1.5 rounded-lg bg-white dark:bg-[#11131a] border border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition shadow-xs"
            title="Toggle Filter"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>

          {/* Sync portals & Email Intelligence button */}
          <button
            onClick={onOpenEmailReview ? onOpenEmailReview : () => alert('Synced 5 portals successfully!')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#11131a] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
            Sync portals & Emails
          </button>

          {/* Primary Add application button */}
          <button
            onClick={() => {
              setEditingJob(null);
              setTargetColumnStatus('applied');
              setIsAddModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 shadow-xs transition active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            Add application
          </button>
        </div>
      </div>

      {/* 2. Top 4 Bento Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Card 1 */}
        <div className="p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="font-semibold text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">Applications</span>
            <span className="text-[10px] font-semibold font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 px-1.5 py-0.5 rounded-md">
              +12 this week
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-1 tabular-nums">
            {jobs.length > 0 ? jobs.length * 10 - 2 : 78}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            Bengaluru 41 · Gurgaon 18 · Pune 12
          </p>
        </div>

        {/* Card 2 */}
        <div className="p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="font-semibold text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">Shortlist rate</span>
            <span className="text-[10px] font-semibold font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 px-1.5 py-0.5 rounded-md">
              +3.1 pts
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-1 tabular-nums">
            20.5%
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            16 shortlisted of 78 total
          </p>
        </div>

        {/* Card 3 */}
        <div className="p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="font-semibold text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">Interview loops</span>
            <span className="text-[10px] font-semibold font-mono text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/40 px-1.5 py-0.5 rounded-md">
              +1 active
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-1 tabular-nums">
            6
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            Next one tomorrow, 3:00 PM
          </p>
        </div>

        {/* Card 4 */}
        <div className="p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="font-semibold text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">Offers in hand</span>
            <span className="text-[10px] font-semibold font-mono text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 px-1.5 py-0.5 rounded-md">
              5 days left
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-emerald-600 dark:text-emerald-400 mb-1 tabular-nums">
            2
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate font-medium">
            ₹24 LPA and ₹18 LPA
          </p>
        </div>
      </div>

      {/* 3. Needs Attention Section */}
      <div className="p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              Needs attention
            </h3>
            {reminders.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40 text-[10px] font-mono font-bold">
                {reminders.length}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAddReminderModalOpen(true)}
              className="px-2.5 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:text-indigo-900 dark:hover:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 rounded-md flex items-center gap-1 transition"
            >
              <Plus className="w-3 h-3" />
              Add Reminder
            </button>
            <button
              onClick={() => setActiveFilterChip('due')}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-1"
            >
              View all <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Dynamic Actionable Items */}
        {reminders.length === 0 ? (
          <div className="p-6 text-center rounded-lg bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-white/[0.06]">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              All caught up! No urgent interview rounds or follow-up deadlines pending.
            </p>
            <button
              onClick={() => setIsAddReminderModalOpen(true)}
              className="px-3 py-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 border border-indigo-200 dark:border-indigo-800/50 rounded-md transition"
            >
              + Schedule an Action
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {reminders.slice(0, 5).map((rem) => {
              const companyName = rem.company || rem.title.split(' ')[0] || 'Work';
              const initialLetter = companyName.charAt(0).toUpperCase();
              const timeLeft = formatReminderTime(rem.scheduled_at);

              let badgeStyle = 'text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800/50';
              let badgeLabel = 'Interview';
              let actionLabel = 'Prep with AI';
              let actionHandler = () =>
                onNavigateToAgents &&
                onNavigateToAgents({
                  mode: 'interview',
                  job: { company: rem.company || companyName, role: rem.role || 'Software Engineer' }
                });

              if (rem.reminder_type === 'assessment_due' || rem.reminder_type === 'deadline') {
                badgeStyle = 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50';
                badgeLabel = timeLeft || 'Due soon';
                actionLabel = 'Start Prep';
              } else if (rem.reminder_type === 'follow_up') {
                badgeStyle = 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50';
                badgeLabel = 'Follow-up';
                actionLabel = 'Draft nudge';
                actionHandler = () =>
                  onNavigateToAgents &&
                  onNavigateToAgents({
                    mode: 'coverLetter',
                    job: { company: rem.company || companyName, role: rem.role || 'Software Engineer' }
                  });
              } else if (rem.reminder_type === 'custom') {
                badgeStyle = 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700';
                badgeLabel = 'Task';
                actionLabel = 'Prep with AI';
              }

              return (
                <div
                  key={rem.id}
                  className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg bg-slate-50/70 dark:bg-slate-900/40 border border-slate-200/80 dark:border-white/[0.06] hover:border-slate-300 dark:hover:border-white/[0.12] transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold flex items-center justify-center text-xs shrink-0 border border-slate-300/80 dark:border-slate-700">
                      {initialLetter}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-xs text-slate-900 dark:text-white">
                          {rem.company ? `${rem.company} · ${rem.role || 'Role'}` : rem.title}
                        </span>
                        <span className={`text-[10px] font-medium border px-1.5 py-0.5 rounded-md ${badgeStyle}`}>
                          {badgeLabel}
                        </span>
                        {timeLeft && badgeLabel !== timeLeft && (
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium font-mono">
                            · {timeLeft}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                        {rem.company ? rem.title : `Scheduled: ${new Date(rem.scheduled_at).toLocaleString()}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                    <button
                      onClick={actionHandler}
                      className="px-2.5 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-white bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800/60 rounded-md transition flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3 h-3 text-indigo-500" />
                      {actionLabel}
                    </button>
                    <button
                      onClick={() => handleCompleteReminder(rem.id)}
                      title="Mark as completed"
                      className="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded-md transition"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Pipeline Section Header & Controls */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">Pipeline</h2>

          {/* View Switcher: Board, Table, Calendar */}
          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/[0.06]">
            <button
              onClick={() => setViewMode('board')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                viewMode === 'board'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Board
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Table
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                viewMode === 'calendar'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Calendar
            </button>
          </div>
        </div>

        {/* Quick Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'all', label: 'All stages' },
            { id: '85', label: '85%+ match' },
            { id: 'due', label: 'Due this week' },
            { id: 'bengaluru', label: 'Bengaluru or remote' },
          ].map((chip) => (
            <button
              key={chip.id}
              onClick={() => setActiveFilterChip(chip.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition whitespace-nowrap ${
                activeFilterChip === chip.id
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white shadow-xs'
                  : 'bg-white dark:bg-[#11131a] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/[0.08] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5. Pipeline Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 items-start">
        
        {/* Column 1: Applied */}
        <div className="rounded-xl bg-slate-100/60 dark:bg-[#0d0f15] border border-slate-200/80 dark:border-white/[0.06] p-3 flex flex-col space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-white/[0.06]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">Applied</span>
            </div>
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">{appliedJobs.length + 32}</span>
          </div>

          <div className="space-y-2">
            {/* Card 1 */}
            <div
              onClick={() => setSelectedJob(appliedJobs[0] || { company: 'CRED', role: 'Backend engineer' })}
              className="p-3 rounded-lg bg-white dark:bg-[#12151e] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.16] shadow-xs cursor-pointer transition space-y-2"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-xs text-slate-900 dark:text-white">Backend engineer</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">CRED · Bengaluru</p>
                </div>
                <div className="w-6 h-6 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold flex items-center justify-center text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                  CR
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                  <span>Resume match</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold font-mono">92%</span>
                </div>
                <div className="w-full h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="w-[92%] h-full bg-emerald-500" />
                </div>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/[0.06] text-[10px] text-slate-500 dark:text-slate-400">
                <span>Applied 16 Jan</span>
                <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-medium">
                  Direct Apply
                </span>
              </div>
            </div>

            {/* Card 2 */}
            <div
              onClick={() => setSelectedJob(appliedJobs[1] || { company: 'Swiggy', role: 'Frontend engineer' })}
              className="p-3 rounded-lg bg-white dark:bg-[#12151e] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.16] shadow-xs cursor-pointer transition space-y-2"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-xs text-slate-900 dark:text-white">Frontend engineer</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Swiggy · Bengaluru</p>
                </div>
                <div className="w-6 h-6 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold flex items-center justify-center text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                  SW
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                  <span>Resume match</span>
                  <span className="text-amber-600 dark:text-amber-400 font-semibold font-mono">78%</span>
                </div>
                <div className="w-full h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="w-[78%] h-full bg-amber-500" />
                </div>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/[0.06] text-[10px] text-slate-500 dark:text-slate-400">
                <span>2 days ago</span>
                <span className="px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40 font-medium">
                  Follow-up
                </span>
              </div>
            </div>
          </div>

          <p className="text-center text-[11px] text-slate-500 pt-1 cursor-pointer hover:text-slate-400 font-medium">
            32 more in pipeline
          </p>
        </div>

        {/* Column 2: Shortlisted */}
        <div className="rounded-xl bg-slate-100/60 dark:bg-[#0d0f15] border border-slate-200/80 dark:border-white/[0.06] p-3 flex flex-col space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-white/[0.06]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">Shortlisted</span>
            </div>
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">{shortlistedJobs.length + 14}</span>
          </div>

          <div className="space-y-2">
            {/* Card 1 */}
            <div
              onClick={() => setSelectedJob(shortlistedJobs[0] || { company: 'Razorpay', role: 'Product engineer' })}
              className="p-3 rounded-lg bg-white dark:bg-[#12151e] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.16] shadow-xs cursor-pointer transition space-y-2"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-xs text-slate-900 dark:text-white">Product engineer</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Razorpay · Remote</p>
                </div>
                <div className="w-6 h-6 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold flex items-center justify-center text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                  RZ
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                  <span>Resume match</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold font-mono">89%</span>
                </div>
                <div className="w-full h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="w-[89%] h-full bg-emerald-500" />
                </div>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/[0.06] text-[10px] text-slate-500 dark:text-slate-400">
                <span>Due in 2 days</span>
                <span className="px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40 font-medium">
                  Assignment
                </span>
              </div>
            </div>

            {/* Card 2 */}
            <div
              onClick={() => setSelectedJob(shortlistedJobs[1] || { company: 'PhonePe', role: 'Systems engineer 1' })}
              className="p-3 rounded-lg bg-white dark:bg-[#12151e] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.16] shadow-xs cursor-pointer transition space-y-2"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-xs text-slate-900 dark:text-white">Systems engineer 1</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">PhonePe · Bengaluru</p>
                </div>
                <div className="w-6 h-6 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold flex items-center justify-center text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                  PH
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                  <span>Resume match</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold font-mono">91%</span>
                </div>
                <div className="w-full h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="w-[91%] h-full bg-emerald-500" />
                </div>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/[0.06] text-[10px] text-slate-500 dark:text-slate-400">
                <span>Tomorrow, 1:00</span>
                <span className="px-1.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/40 font-medium">
                  Scheduled
                </span>
              </div>
            </div>
          </div>

          <p className="text-center text-[11px] text-slate-500 pt-1 cursor-pointer hover:text-slate-400 font-medium">
            14 more in pipeline
          </p>
        </div>

        {/* Column 3: Interviewing */}
        <div className="rounded-xl bg-slate-100/60 dark:bg-[#0d0f15] border border-slate-200/80 dark:border-white/[0.06] p-3 flex flex-col space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-white/[0.06]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500" />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">Interviewing</span>
            </div>
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">{interviewJobs.length + 4}</span>
          </div>

          <div className="space-y-2">
            {/* Card 1 */}
            <div
              onClick={() => setSelectedJob(interviewJobs[0] || { company: 'Zepto', role: 'SDE-1, commerce' })}
              className="p-3 rounded-lg bg-white dark:bg-[#12151e] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.16] shadow-xs cursor-pointer transition space-y-2"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-xs text-slate-900 dark:text-white">SDE-1, commerce</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Zepto · Round 2 of 4</p>
                </div>
                <div className="w-6 h-6 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold flex items-center justify-center text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                  ZP
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                  <span>Prep readiness</span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-semibold font-mono">82%</span>
                </div>
                <div className="w-full h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="w-[82%] h-full bg-indigo-500" />
                </div>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/[0.06] text-[10px] text-slate-500 dark:text-slate-400">
                <span>Tomorrow 3 PM</span>
                <span className="px-1.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/40 font-medium">
                  System design
                </span>
              </div>
            </div>

            {/* Card 2 */}
            <div
              onClick={() => setSelectedJob(interviewJobs[1] || { company: 'Flipkart', role: 'Associate SDE' })}
              className="p-3 rounded-lg bg-white dark:bg-[#12151e] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.16] shadow-xs cursor-pointer transition space-y-2"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-xs text-slate-900 dark:text-white">Associate SDE</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Flipkart · Round 1 of 3</p>
                </div>
                <div className="w-6 h-6 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold flex items-center justify-center text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                  FK
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                  <span>Prep readiness</span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-semibold font-mono">90%</span>
                </div>
                <div className="w-full h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="w-[90%] h-full bg-indigo-500" />
                </div>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/[0.06] text-[10px] text-slate-500 dark:text-slate-400">
                <span>Sat 5:30 PM</span>
                <span className="px-1.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/40 font-medium">
                  DSA
                </span>
              </div>
            </div>
          </div>

          <p className="text-center text-[11px] text-slate-500 pt-1 cursor-pointer hover:text-slate-400 font-medium">
            4 more in pipeline
          </p>
        </div>

        {/* Column 4: Offers */}
        <div className="rounded-xl bg-slate-100/60 dark:bg-[#0d0f15] border border-slate-200/80 dark:border-white/[0.06] p-3 flex flex-col space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-white/[0.06]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">Offers</span>
            </div>
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50">{offerJobs.length + 1}</span>
          </div>

          <div className="space-y-2">
            {/* Offer Card 1 */}
            <div
              onClick={() => setSelectedJob(offerJobs[0] || { company: 'PhonePe', role: 'SDE 1, payments' })}
              className="p-3 rounded-lg bg-white dark:bg-[#12151e] border border-slate-200/90 dark:border-white/[0.08] hover:border-emerald-500/50 cursor-pointer transition space-y-2 shadow-xs"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-xs text-slate-900 dark:text-white">SDE 1, payments</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">PhonePe · Bengaluru</p>
                </div>
                <div className="w-6 h-6 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-[10px] font-bold flex items-center justify-center text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50">
                  PP
                </div>
              </div>

              <div className="text-lg font-bold text-slate-900 dark:text-white tracking-tight tabular-nums">
                ₹24 LPA
              </div>

              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Includes ₹3L RSUs, 15% share vest bonus
              </p>

              <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/[0.06] text-[10px] text-slate-500 dark:text-slate-400">
                <span>7 days left</span>
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40 font-medium">
                  Review Offer
                </span>
              </div>
            </div>

            {/* Offer Card 2 */}
            <div
              onClick={() => setSelectedJob(offerJobs[1] || { company: 'Meesho', role: 'SDE 1, growth' })}
              className="p-3 rounded-lg bg-white dark:bg-[#12151e] border border-slate-200/90 dark:border-white/[0.08] hover:border-emerald-500/50 cursor-pointer transition space-y-2 shadow-xs"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-xs text-slate-900 dark:text-white">SDE 1, growth</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Meesho · Remote</p>
                </div>
                <div className="w-6 h-6 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-[10px] font-bold flex items-center justify-center text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50">
                  MS
                </div>
              </div>

              <div className="text-lg font-bold text-slate-900 dark:text-white tracking-tight tabular-nums">
                ₹18 LPA
              </div>

              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Negotiation window open
              </p>

              <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/[0.06] text-[10px] text-slate-500 dark:text-slate-400">
                <span>5 days left</span>
                <span className="px-1.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/40 font-medium">
                  Negotiate
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* 6. Bottom Split Grid (Up Next Timeline & AI Resume Insight & Funnel) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        
        {/* Left Column: Up next Timeline (5 cols) */}
        <div className="lg:col-span-5 p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">Up next</h3>
              <button className="px-2 py-0.5 text-xs font-medium rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition">
                Calendar
              </button>
            </div>

            <div className="space-y-3.5 relative pl-3.5 before:absolute before:left-1 before:top-2 before:bottom-2 before:w-px before:bg-slate-200 dark:before:bg-slate-800">
              {/* Event 1 */}
              <div className="relative">
                <span className="absolute -left-[16px] top-1.5 w-2 h-2 rounded-full bg-indigo-500 ring-4 ring-white dark:ring-[#11131a]" />
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold font-mono block mb-0.5">
                  Today, 4:00 PM
                </span>
                <h4 className="text-xs font-semibold text-slate-900 dark:text-white">Swiggy</h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Machine coding, React and SSR</p>
              </div>

              {/* Event 2 */}
              <div className="relative">
                <span className="absolute -left-[16px] top-1.5 w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-600 ring-4 ring-white dark:ring-[#11131a]" />
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold font-mono block mb-0.5">
                  Tomorrow, 3:00 PM
                </span>
                <h4 className="text-xs font-semibold text-slate-900 dark:text-white">Zepto</h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">System design with a lead architect</p>
              </div>

              {/* Event 3 */}
              <div className="relative">
                <span className="absolute -left-[16px] top-1.5 w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-600 ring-4 ring-white dark:ring-[#11131a]" />
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold font-mono block mb-0.5">
                  Thursday, 11:30 AM
                </span>
                <h4 className="text-xs font-semibold text-slate-900 dark:text-white">Microsoft</h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">DSA and concurrency panel</p>
              </div>

              {/* Event 4 */}
              <div className="relative">
                <span className="absolute -left-[16px] top-1.5 w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-600 ring-4 ring-white dark:ring-[#11131a]" />
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold font-mono block mb-0.5">
                  Friday, 6:00 PM
                </span>
                <h4 className="text-xs font-semibold text-slate-900 dark:text-white">Groww</h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Low-latency Spring Boot review</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: AI Insight & Funnel (7 cols) */}
        <div className="lg:col-span-7 space-y-3.5">
          
          {/* AI Resume Insight Banner */}
          <div className="p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-500/20 text-slate-900 dark:text-white space-y-2.5">
            <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span className="text-[11px] font-semibold uppercase tracking-wider">AI resume keyword audit</span>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              Your resume matches <strong className="text-emerald-600 dark:text-emerald-400 font-semibold">92%</strong> of the Zepto role. Two missing technical keywords are costing you the final points.
            </p>

            {/* Keyword Pills */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {['Node.js', 'MySQL', 'REST APIs'].map((kw) => (
                <span key={kw} className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-mono">
                  {kw}
                </span>
              ))}
              {['Kafka', 'Redis'].map((kw) => (
                <span key={kw} className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 font-mono">
                  {kw} (Missing)
                </span>
              ))}
            </div>

            {/* Action button */}
            <button
              onClick={() => onNavigateToATS && onNavigateToATS({ company: 'Zepto', role: 'SDE-1' })}
              className="w-full py-1.5 rounded-lg text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 transition shadow-xs flex items-center justify-center gap-1.5 mt-2"
            >
              Analyze & Add keywords with AI
            </button>
          </div>

          {/* Funnel Health Card */}
          <div className="p-4 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200/90 dark:border-white/[0.08] shadow-xs space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">Funnel conversion health</h3>

            <div className="space-y-2 text-xs">
              <div>
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
                  <span>Applied to shortlist</span>
                  <span className="font-semibold text-slate-900 dark:text-white font-mono">20.5%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="w-[20.5%] h-full bg-indigo-600 dark:bg-indigo-500" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
                  <span>Shortlist to interview</span>
                  <span className="font-semibold text-slate-900 dark:text-white font-mono">37.5%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="w-[37.5%] h-full bg-indigo-600 dark:bg-indigo-500" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
                  <span>Interview to offer</span>
                  <span className="font-semibold text-slate-900 dark:text-white font-mono">33.0%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="w-[33%] h-full bg-emerald-600 dark:bg-emerald-500" />
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1.5 border-t border-slate-100 dark:border-white/[0.06]">
              <strong className="text-emerald-600 dark:text-emerald-400 font-semibold font-mono">4.1x</strong> the median weekly conversion rate for Indian tech candidates.
            </p>
          </div>

        </div>

      </div>

      {/* 7. Bottom Sync Pill */}
      <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-white/[0.06] text-xs text-slate-600 dark:text-slate-400">
        <span className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          5 portals synced · 2m ago
        </span>
        <button
          onClick={onOpenEmailReview ? onOpenEmailReview : () => alert('5 Portals Synced')}
          className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
        >
          Review emails & manage sync
        </button>
      </div>

      {/* Add / Edit Application Modal */}
      <ApplicationModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingJob(null);
        }}
        onSubmit={handleCreateOrUpdate}
        initialData={editingJob}
        initialStatus={targetColumnStatus}
      />

      {/* View Application Details Modal */}
      <ApplicationDetailsModal
        isOpen={!!selectedJob}
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        onJobUpdated={(updatedJob) => {
          setSelectedJob(updatedJob);
          setJobs((prev) => prev.map((j) => (j.id === updatedJob.id ? updatedJob : j)));
        }}
        onEdit={(job) => {
          setSelectedJob(null);
          setEditingJob(job);
          setIsAddModalOpen(true);
        }}
        onDelete={(jobId) => handleDeleteJob(jobId)}
        onLaunchATS={(job) => {
          setSelectedJob(null);
          onNavigateToATS && onNavigateToATS(job);
        }}
        onLaunchCoverLetter={(job) => {
          setSelectedJob(null);
          onNavigateToAgents && onNavigateToAgents({ mode: 'coverLetter', job });
        }}
        onLaunchInterviewPrep={(job) => {
          setSelectedJob(null);
          onNavigateToAgents && onNavigateToAgents({ mode: 'interview', job });
        }}
      />

      {/* Add Action Reminder Modal */}
      <AddReminderModal
        isOpen={isAddReminderModalOpen}
        onClose={() => setIsAddReminderModalOpen(false)}
        onSubmit={handleCreateReminder}
        applications={jobs}
      />
    </div>
  );
}
