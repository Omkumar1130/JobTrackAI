import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Plus, Trash2, Calendar, DollarSign, MapPin, Link2, Sparkles } from 'lucide-react';

export default function ApplicationModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  initialStatus = 'applied'
}) {
  const [formData, setFormData] = useState({
    company: '',
    role: '',
    status: initialStatus,
    job_type: 'Full-time',
    workplace_type: 'Remote',
    location: 'Remote',
    salary_range: '',
    application_date: new Date().toISOString().split('T')[0],
    deadline_date: '',
    job_url: '',
    job_description: '',
    notes: '',
    interview_rounds: []
  });

  useEffect(() => {
    if (initialData) {
      const rounds = Array.isArray(initialData.interview_rounds)
        ? initialData.interview_rounds
        : typeof initialData.interview_rounds === 'string'
        ? JSON.parse(initialData.interview_rounds || '[]')
        : [];

      setFormData({
        company: initialData.company || '',
        role: initialData.role || '',
        status: initialData.status || 'applied',
        job_type: initialData.job_type || 'Full-time',
        workplace_type: initialData.workplace_type || 'Remote',
        location: initialData.location || 'Remote',
        salary_range: initialData.salary_range || '',
        application_date: initialData.application_date
          ? new Date(initialData.application_date).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0],
        deadline_date: initialData.deadline_date
          ? new Date(initialData.deadline_date).toISOString().split('T')[0]
          : '',
        job_url: initialData.job_url || '',
        job_description: initialData.job_description || '',
        notes: initialData.notes || '',
        interview_rounds: rounds
      });
    } else {
      setFormData({
        company: '',
        role: '',
        status: initialStatus,
        job_type: 'Full-time',
        workplace_type: 'Remote',
        location: 'Remote',
        salary_range: '',
        application_date: new Date().toISOString().split('T')[0],
        deadline_date: '',
        job_url: '',
        job_description: '',
        notes: '',
        interview_rounds: []
      });
    }
  }, [initialData, initialStatus, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddRound = () => {
    setFormData((prev) => ({
      ...prev,
      interview_rounds: [
        ...prev.interview_rounds,
        {
          round: prev.interview_rounds.length + 1,
          name: `Round ${prev.interview_rounds.length + 1}`,
          status: 'Scheduled',
          date: new Date().toISOString().split('T')[0],
          notes: ''
        }
      ]
    }));
  };

  const handleUpdateRound = (index, field, value) => {
    setFormData((prev) => {
      const updated = [...prev.interview_rounds];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, interview_rounds: updated };
    });
  };

  const handleRemoveRound = (index) => {
    setFormData((prev) => ({
      ...prev,
      interview_rounds: prev.interview_rounds.filter((_, i) => i !== index)
    }));
  };

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.company || !formData.role) return;
    onSubmit(formData);
  };

  return createPortal(
    <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 !m-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 dark:bg-black/70 backdrop-blur-sm overflow-hidden animate-fadeIn">
      {/* Outer Modal Card with max-h-[88vh] to prevent offscreen clipping */}
      <div className="relative w-full max-w-2xl max-h-[88vh] flex flex-col stitch-card bg-white dark:bg-[#111319] border border-slate-200 dark:border-white/[0.08] rounded-2xl shadow-2xl overflow-hidden my-auto">
        
        {/* Pinned Header */}
        <div className="flex items-start justify-between gap-4 p-5 sm:p-6 border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-[#0c0d12]/70 shrink-0">
          <div>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {initialData ? 'Edit Job Application' : 'Track New Job Application'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Log position details, interview rounds, deadlines, and JD for AI ATS scoring.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-100 dark:bg-white/[0.05] hover:bg-slate-200 dark:hover:bg-white/[0.08] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-white/[0.08] transition shadow-xs"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="app-modal-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 custom-scrollbar text-slate-800 dark:text-slate-200">
          
          {/* Row 1: Company & Role */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Company *</label>
              <input
                type="text"
                name="company"
                required
                placeholder="e.g. Google, Atlassian, Razorpay"
                value={formData.company}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Role Title *</label>
              <input
                type="text"
                name="role"
                required
                placeholder="e.g. Software Engineer, Frontend Dev"
                value={formData.role}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition"
              />
            </div>
          </div>

          {/* Row 2: Status & Workplace Type */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition cursor-pointer"
              >
                <option value="applied">Applied</option>
                <option value="shortlisted">Shortlisted</option>
                <option value="interview">Interview</option>
                <option value="offer">Offer</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Workplace</label>
              <select
                name="workplace_type"
                value={formData.workplace_type}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition cursor-pointer"
              >
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Job Type</label>
              <select
                name="job_type"
                value={formData.job_type}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition cursor-pointer"
              >
                <option value="Full-time">Full-time</option>
                <option value="Internship">Internship</option>
                <option value="Contract">Contract</option>
                <option value="Part-time">Part-time</option>
              </select>
            </div>
          </div>

          {/* Row 3: Salary, Location, Job URL */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Salary Range</label>
              <input
                type="text"
                name="salary_range"
                placeholder="e.g. ₹20-25 LPA or $120k"
                value={formData.salary_range}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Location</label>
              <input
                type="text"
                name="location"
                placeholder="e.g. Bengaluru, Remote, India"
                value={formData.location}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Job Posting URL</label>
              <input
                type="url"
                name="job_url"
                placeholder="https://..."
                value={formData.job_url}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition"
              />
            </div>
          </div>

          {/* Row 4: Application Date & Deadline Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Application Date</label>
              <input
                type="date"
                name="application_date"
                value={formData.application_date}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Next Follow-Up / Deadline Date
              </label>
              <input
                type="date"
                name="deadline_date"
                value={formData.deadline_date}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition"
              />
            </div>
          </div>

          {/* Interview Rounds Builder */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">Interview Rounds</label>
              <button
                type="button"
                onClick={handleAddRound}
                className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-500/30 px-2.5 py-1 rounded-lg transition"
              >
                <Plus className="w-3 h-3" />
                Add Round
              </button>
            </div>

            {formData.interview_rounds.length > 0 ? (
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                {formData.interview_rounds.map((round, idx) => (
                  <div key={idx} className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                    <input
                      type="text"
                      placeholder="Round Name (e.g. OA, DSA, System Design)"
                      value={round.name}
                      onChange={(e) => handleUpdateRound(idx, 'name', e.target.value)}
                      className="flex-1 px-2.5 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                    <select
                      value={round.status}
                      onChange={(e) => handleUpdateRound(idx, 'status', e.target.value)}
                      className="px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                    >
                      <option value="Scheduled">Scheduled</option>
                      <option value="Passed">Passed</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                    <input
                      type="date"
                      value={round.date}
                      onChange={(e) => handleUpdateRound(idx, 'date', e.target.value)}
                      className="px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveRound(idx)}
                      className="p-1 text-slate-400 hover:text-rose-600 transition"
                      title="Remove Round"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 italic">No interview rounds added yet.</p>
            )}
          </div>

          {/* Job Description (Crucial for ATS matching) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Job Description (Paste here to enable 1-Click AI ATS Scoring)
            </label>
            <textarea
              name="job_description"
              rows={3}
              placeholder="Paste the job requirements, responsibilities, and required qualifications..."
              value={formData.job_description}
              onChange={handleChange}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Personal Notes & Referrals</label>
            <textarea
              name="notes"
              rows={2}
              placeholder="e.g. Referred by Senior Engineer John Doe, recruiter follow-up on Friday..."
              value={formData.notes}
              onChange={handleChange}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition"
            />
          </div>

        </form>

        {/* Pinned Footer Submit */}
        <div className="flex items-center justify-end gap-3 p-4 sm:px-6 border-t border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-[#0c0d12]/70 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-200 dark:hover:bg-white/[0.06] transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="app-modal-form"
            className="px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition"
          >
            {initialData ? 'Save Changes' : 'Track Application'}
          </button>
        </div>

      </div>
    </div>,
    document.body
  );
}
