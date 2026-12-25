import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useAIConfig } from '../context/AIConfigContext';
import {
  Layers,
  FileSearch,
  Sparkles,
  BarChart3,
  DollarSign,
  Sun,
  Moon,
  Bot,
  LogOut,
  Zap,
  ChevronRight,
  Briefcase,
  Compass,
  Mail
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, onOpenEmailReview }) {
  const { user, logout, demoLogin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { mode, provider, setIsModalOpen } = useAIConfig();
  const aiLabel = mode === 'platform' ? 'JobTrack AI' : mode === 'local' ? 'Offline heuristics' : `Your ${provider}`;
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const navItems = [
    { id: 'dashboard', label: 'Pipeline & Home', icon: Layers },
    { id: 'discover', label: 'Live Job Discovery', icon: Compass },
    { id: 'resume', label: 'Resume ATS Studio', icon: FileSearch },
    { id: 'agents', label: 'AI Agent Suite', icon: Sparkles },
    { id: 'analytics', label: 'Funnel & Analytics', icon: BarChart3 },
    { id: 'salaries', label: 'Community Salaries', icon: DollarSign },
  ];

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()
    : 'AS';

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-16 z-40 flex flex-col items-center justify-between py-3.5 border-r transition-colors bg-white border-slate-200/90 dark:bg-[#0a0b10] dark:border-white/[0.07]">
      
      {/* Top Brand Logo */}
      <div className="flex flex-col items-center gap-5">
        <button
          onClick={() => setActiveTab('dashboard')}
          className="w-9 h-9 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shadow-xs transition active:scale-95 group relative"
          title="JobTrack AI Workbench"
        >
          <Briefcase className="w-4 h-4 text-white" />
          <span className="absolute left-14 hidden group-hover:flex items-center px-2 py-1 text-[11px] font-medium bg-slate-900 text-white dark:bg-slate-800 rounded-md whitespace-nowrap shadow-lg pointer-events-none z-50">
            JobTrack AI
          </span>
        </button>

        {/* Navigation Icons Dock */}
        <nav className="flex flex-col items-center gap-1.5" aria-label="Main Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`group relative w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
                  isActive
                    ? 'bg-slate-100 text-indigo-600 dark:bg-slate-800/90 dark:text-indigo-400 font-semibold'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/40'
                }`}
                aria-current={isActive ? 'page' : undefined}
                title={item.label}
              >
                <Icon className="w-4 h-4" />
                {isActive && (
                  <span className="absolute left-0 w-0.5 h-4 bg-indigo-600 dark:bg-indigo-500 rounded-r-full" />
                )}
                <span className="absolute left-14 hidden group-hover:flex items-center px-2 py-1 text-[11px] font-medium bg-slate-900 text-white dark:bg-slate-800 rounded-md whitespace-nowrap shadow-lg pointer-events-none z-50">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Actions: Email Review, Theme Toggle, AI Engine Badge, Profile Avatar */}
      <div className="flex flex-col items-center gap-2 relative">
        
        {/* Recruitment Email Review Queue Button */}
        <button
          onClick={onOpenEmailReview}
          className="group relative w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
          title="Recruitment Email Intelligence Review Queue"
        >
          <Mail className="w-4 h-4" />
          <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-indigo-500" />
          <span className="absolute left-14 hidden group-hover:flex items-center px-2 py-1 text-[11px] font-medium bg-slate-900 text-white dark:bg-slate-800 rounded-md whitespace-nowrap shadow-lg pointer-events-none z-50">
            Email Intelligence Queue
          </span>
        </button>

        {/* AI Provider Switcher Pill */}
        <button
          onClick={() => setIsModalOpen(true)}
          className="group relative w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
          title={`AI billing: ${aiLabel}`}
        >
          <Bot className="w-4 h-4" />
          <span className="absolute left-14 hidden group-hover:flex items-center px-2 py-1 text-[11px] font-medium bg-slate-900 text-white dark:bg-slate-800 rounded-md whitespace-nowrap shadow-lg pointer-events-none z-50">
            AI Engine: {aiLabel}
          </span>
        </button>

        {/* Theme Toggle (Light / Dark) */}
        <button
          onClick={toggleTheme}
          className="group relative w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-slate-600" />
          )}
          <span className="absolute left-14 hidden group-hover:flex items-center px-2 py-1 text-[11px] font-medium bg-slate-900 text-white dark:bg-slate-800 rounded-md whitespace-nowrap shadow-lg pointer-events-none z-50">
            Toggle {theme === 'dark' ? 'Light' : 'Dark'}
          </span>
        </button>

        {/* Profile Avatar */}
        <div className="relative pt-1 border-t border-slate-200 dark:border-white/[0.08] w-full flex justify-center">
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center justify-center border border-slate-200 dark:border-slate-700 transition"
            title={user?.name || 'Aman Sharma'}
          >
            {initials}
          </button>

          {showProfileMenu && (
            <div className="absolute left-12 bottom-0 w-56 rounded-xl bg-white dark:bg-[#11131a] border border-slate-200 dark:border-white/[0.09] p-1.5 shadow-xl z-50 text-xs animate-fadeIn">
              <div className="p-2 border-b border-slate-100 dark:border-slate-800/80 mb-1">
                <p className="font-semibold text-slate-900 dark:text-white">{user?.name || 'Aman Sharma'}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user?.email || 'demo@jobtrack.ai'}</p>
              </div>
              <div className="space-y-0.5">
                <button
                  onClick={() => {
                    demoLogin();
                    setShowProfileMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 font-medium transition text-left"
                >
                  <Zap className="w-3.5 h-3.5" />
                  1-Click Demo Profile
                </button>
                <button
                  onClick={() => {
                    logout();
                    setShowProfileMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-medium transition text-left"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>

      </div>

    </aside>
  );
}
