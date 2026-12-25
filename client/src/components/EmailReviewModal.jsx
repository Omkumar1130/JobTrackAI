import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Mail, CheckCircle2, XCircle, Clock, ShieldCheck, Sparkles, RefreshCw, X, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

export default function EmailReviewModal({ isOpen, onClose, onEventAccepted }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const res = await api.getEmailEvents();
      if (res.success) {
        setEvents(res.data || []);
      }
    } catch (err) {
      console.error('Failed to load email events:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchEvents();
    }
  }, [isOpen]);

  const handleAccept = async (eventId) => {
    try {
      setActionLoading(eventId);
      const res = await api.acceptEmailEvent(eventId);
      if (res.success) {
        setEvents((prev) => prev.filter((e) => e.id !== eventId));
        if (onEventAccepted) onEventAccepted(res.data);
      }
    } catch (err) {
      console.error('Failed to accept event:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDismiss = async (eventId) => {
    try {
      setActionLoading(eventId);
      await api.dismissEmailEvent(eventId);
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
    } catch (err) {
      console.error('Failed to dismiss event:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleSimulate = async () => {
    try {
      setLoading(true);
      await api.simulateEmailEvents();
      await fetchEvents();
    } catch (err) {
      console.error('Failed to simulate:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 !m-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/70 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-2xl stitch-card bg-white dark:bg-[#111319] border border-slate-200 dark:border-white/[0.08] rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-[#0c0d12]/70 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Recruitment Email Intelligence
                <span className="text-[10px] px-2 py-0.5 rounded-full font-mono font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20">
                  {events.length} Pending
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Verified candidate notifications requiring human-in-the-loop confirmation.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSimulate}
              className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition flex items-center gap-1.5"
              title="Simulate incoming recruiter email"
            >
              <RefreshCw className="w-3 h-3" />
              Simulate Email
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 flex-1">
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-indigo-400" />
              Analyzing recruitment inbox with delta query...
            </div>
          ) : events.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Review Queue All Clear</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                No pending recruitment emails require your attention. Any newly detected assessment or interview invites will surface here.
              </p>
              <button
                onClick={handleSimulate}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition shadow-sm"
              >
                Simulate Recruiter Event
              </button>
            </div>
          ) : (
            events.map((ev) => {
              const evidence = typeof ev.evidence_json === 'string'
                ? JSON.parse(ev.evidence_json || '{}')
                : (ev.evidence_json || {});

              return (
                <div
                  key={ev.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-[#0d0e13] border border-slate-200 dark:border-slate-800 space-y-3 transition"
                >
                  {/* Top Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                        {ev.category.replace('_', ' ')}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {ev.sender_domain}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(ev.received_at || ev.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20 text-[10px]">
                        {Math.round((ev.confidence || 0.9) * 100)}% Confidence
                      </span>
                    </div>
                  </div>

                  {/* Subject & Snippet */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-1">
                      {ev.subject}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-[#111319] p-2.5 rounded-lg border border-slate-200 dark:border-slate-800/80 leading-relaxed font-sans">
                      "{ev.minimal_snippet}"
                    </p>
                  </div>

                  {/* Extracted Evidence Chips */}
                  {Object.keys(evidence).length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="text-slate-400 font-medium">Extracted Evidence:</span>
                      {Object.entries(evidence).map(([key, val]) => (
                        <span
                          key={key}
                          className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[10px]"
                        >
                          {key}: <strong className="text-indigo-400">{val}</strong>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Suggested Pipeline Update */}
                  <div className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/20 text-xs flex items-center justify-between text-purple-300">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                      Suggested Stage Update: <strong className="text-white">{ev.suggested_stage_title || 'Next Round'}</strong>
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-200 dark:border-slate-800/60">
                    <button
                      onClick={() => handleDismiss(ev.id)}
                      disabled={actionLoading === ev.id}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white transition"
                    >
                      Dismiss
                    </button>
                    <button
                      onClick={() => handleAccept(ev.id)}
                      disabled={actionLoading === ev.id}
                      className="px-4 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition flex items-center gap-1.5 shadow-sm active:scale-95"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {actionLoading === ev.id ? 'Applying...' : 'Accept & Update Pipeline'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-100 dark:bg-[#0a0b10] border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 flex items-center justify-between px-5">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Zero private mailbox scraping · Scoped only to recruitment domains
          </span>
          <span className="font-mono text-[10px]">Audit Log Traceable</span>
        </div>

      </div>
    </div>,
    document.body
  );
}
