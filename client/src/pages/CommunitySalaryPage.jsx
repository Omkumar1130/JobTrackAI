import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import {
  DollarSign,
  Building2,
  MapPin,
  Star,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  X,
  Shield,
  Briefcase
} from 'lucide-react';

export default function CommunitySalaryPage() {
  const [salaries, setSalaries] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('recent'); // 'recent' | 'highest'

  // Submit modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    company: '',
    role: '',
    experience_years: '0-1 yrs (Fresher)',
    salary_ctc: '',
    base_salary: '',
    location: 'Bengaluru, India',
    offer_status: 'Accepted',
    difficulty_rating: 4,
    interview_experience: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const loadData = async () => {
    try {
      const [salRes, statRes] = await Promise.all([
        api.getSalaries({ search, sort }),
        api.getSalaryStats()
      ]);
      if (salRes.success) setSalaries(salRes.data || []);
      if (statRes.success) setStats(statRes.stats);
    } catch (err) {
      console.error('Failed to load salary insights:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, sort]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.addSalary(formData);
      if (res.success) {
        setSuccessMessage('Thank you! Your salary report was contributed anonymously.');
        setTimeout(() => {
          setSuccessMessage('');
          setIsModalOpen(false);
        }, 1200);
        loadData();
      }
    } catch (err) {
      alert('Error submitting: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header */}
      <div className="stitch-card p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                Community Compensation & Offer Insights
              </h1>
              <span className="flex items-center gap-1 text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-white/[0.08]">
                <Shield className="w-3 h-3 text-emerald-500" /> Anonymous
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Verified compensation benchmarks and interview difficulty ratings contributed by developers.
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Share An Offer
        </button>
      </div>

      {/* Stat Cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="stitch-card p-4 flex flex-col justify-between">
            <span className="text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider block mb-1">
              Total Community Submissions
            </span>
            <div className="flex items-baseline gap-2 my-1">
              <span className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
                {stats.total_reports}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">offers verified</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Anonymously collected & vetted</p>
          </div>

          <div className="stitch-card p-4 flex flex-col justify-between">
            <span className="text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider block mb-1">
              Tracked Tech Companies
            </span>
            <div className="flex items-baseline gap-2 my-1">
              <span className="text-2xl sm:text-3xl font-bold tracking-tight text-indigo-600 dark:text-indigo-400 tabular-nums">
                {stats.unique_companies}+
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">employers</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Across startups & FAANG tier</p>
          </div>

          <div className="stitch-card p-4 flex flex-col justify-between col-span-2 lg:col-span-1">
            <span className="text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider block mb-1">
              Transparency Standard
            </span>
            <div className="flex items-baseline gap-2 my-1">
              <span className="text-sm font-bold text-slate-900 dark:text-white">Crowdsourced & Open</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Empowering candidate negotiation leverage</p>
          </div>
        </div>
      )}

      {/* Search & Sort Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search company (e.g. Google, Atlassian), role, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg bg-white dark:bg-[#12141c] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition shadow-xs"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">Sort by:</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-[#12141c] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 focus:outline-none focus:border-indigo-500 cursor-pointer shadow-xs"
          >
            <option value="recent">Most Recent</option>
            <option value="highest">Highest Compensation</option>
          </select>
        </div>
      </div>

      {/* Salary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {salaries.map((item) => (
          <div
            key={item.id}
            className="stitch-card p-5 hover:border-slate-300 dark:hover:border-white/[0.15] transition-all flex flex-col justify-between space-y-4"
          >
            <div>
              {/* Header: Company & Role */}
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <h2 className="font-bold text-sm text-slate-900 dark:text-white">{item.company}</h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">{item.role}</p>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-white/[0.08]">
                  {item.experience_years}
                </span>
              </div>

              {/* Salary Figures */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.06] mb-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-0.5">
                  Total CTC Reported
                </span>
                <div className="flex items-baseline justify-between">
                  <span className="text-lg font-bold text-slate-900 dark:text-white tracking-tight tabular-nums">
                    {item.salary_ctc}
                  </span>
                  {item.base_salary && (
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                      Base: {item.base_salary}
                    </span>
                  )}
                </div>
              </div>

              {/* Interview Difficulty Rating */}
              <div className="flex items-center gap-2 mb-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Difficulty:</span>
                <div className="flex items-center text-amber-500">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < (item.difficulty_rating || 3) ? 'fill-amber-500' : 'text-slate-300 dark:text-slate-700'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Interview Notes if provided */}
              {item.interview_experience && (
                <div className="text-xs text-slate-600 dark:text-slate-300 italic bg-slate-50 dark:bg-[#0a0c10] p-2.5 rounded-lg border border-slate-200 dark:border-white/[0.06] leading-relaxed max-h-24 overflow-y-auto custom-scrollbar">
                  "{item.interview_experience}"
                </div>
              )}
            </div>

            {/* Card Footer: Location & Date */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-white/[0.06] text-[11px] text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3 text-slate-400" />
                {item.location}
              </span>
              <span>{new Date(item.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        ))}
      </div>

      {salaries.length === 0 && (
        <div className="stitch-card p-16 border-dashed text-center flex flex-col items-center justify-center">
          <DollarSign className="w-8 h-8 text-slate-400 dark:text-slate-600 mb-2" />
          <p className="text-xs text-slate-500 dark:text-slate-400">No salary records found for this query.</p>
        </div>
      )}

      {/* Modal: Share Your Offer */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/70 backdrop-blur-sm overflow-y-auto animate-fadeIn">
          <div className="relative w-full max-w-lg stitch-card bg-white dark:bg-[#111319] border border-slate-200 dark:border-white/[0.08] rounded-2xl shadow-2xl p-6 text-slate-800 dark:text-slate-200 my-8">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-1">
              <Shield className="w-5 h-5 text-indigo-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                Share Anonymous Salary & Offer Data
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              Help candidates understand true compensation benchmarks. No identifying personal data is stored.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Company *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Swiggy, Google, Flipkart"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.08] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Role Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SDE 1, Frontend Engineer"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.08] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Experience Level *</label>
                  <select
                    value={formData.experience_years}
                    onChange={(e) => setFormData({ ...formData, experience_years: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.08] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="0-1 yrs (Fresher)">0-1 yrs (Fresher)</option>
                    <option value="1-2 yrs">1-2 yrs</option>
                    <option value="2-4 yrs">2-4 yrs</option>
                    <option value="4+ yrs">4+ yrs</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Location *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Bengaluru, Hyderabad, Remote"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.08] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Total CTC Offered *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ₹22,00,000 or $125k"
                    value={formData.salary_ctc}
                    onChange={(e) => setFormData({ ...formData, salary_ctc: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.08] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Base Salary Component</label>
                  <input
                    type="text"
                    placeholder="e.g. ₹16,00,000"
                    value={formData.base_salary}
                    onChange={(e) => setFormData({ ...formData, base_salary: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.08] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Interview Difficulty (1-5)</label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={formData.difficulty_rating}
                    onChange={(e) => setFormData({ ...formData, difficulty_rating: parseInt(e.target.value, 10) })}
                    className="flex-1 accent-indigo-600 cursor-pointer"
                  />
                  <span className="font-bold text-amber-500 w-16 text-right">
                    {formData.difficulty_rating} / 5
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Interview Insights & Rounds Advice</label>
                <textarea
                  rows={3}
                  placeholder="Describe the rounds (e.g. 2 DSA, 1 System Design, 1 Bar Raiser) and helpful tips for candidates..."
                  value={formData.interview_experience}
                  onChange={(e) => setFormData({ ...formData, interview_experience: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0d0f15] border border-slate-200 dark:border-white/[0.08] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              {successMessage ? (
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 text-center font-semibold flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  {successMessage}
                </div>
              ) : (
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 rounded-lg font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition disabled:opacity-50"
                  >
                    {submitting ? 'Submitting...' : 'Post Anonymous Offer'}
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
