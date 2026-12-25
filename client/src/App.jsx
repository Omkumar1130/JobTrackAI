import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AIConfigProvider } from './context/AIConfigContext';
import Sidebar from './components/Sidebar';
import AIProviderModal from './components/AIProviderModal';
import ApplicationModal from './components/ApplicationModal';
import DashboardPage from './pages/DashboardPage';
import JobDiscoveryPage from './pages/JobDiscoveryPage';
import ResumeAnalyzerPage from './pages/ResumeAnalyzerPage';
import AgentStudioPage from './pages/AgentStudioPage';
import AnalyticsPage from './pages/AnalyticsPage';
import CommunitySalaryPage from './pages/CommunitySalaryPage';
import EmailReviewModal from './components/EmailReviewModal';
import { api } from './services/api';

function MainLayout() {
  const { loading } = useAuth();
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [preloadedATSJob, setPreloadedATSJob] = useState(null);
  const [preloadedAgentConfig, setPreloadedAgentConfig] = useState(null);

  // Email Intelligence Review Modal
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);

  // Global Add Application Modal
  const [isGlobalAddOpen, setIsGlobalAddOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#08090d] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white mb-4 shadow-md animate-pulse">
          <span className="font-extrabold text-lg">JT</span>
        </div>
        <p className="text-sm font-bold text-white mb-1">JobTrack AI Command Center</p>
        <p className="text-xs text-slate-400">Loading intelligent workspace & MySQL session...</p>
      </div>
    );
  }

  const handleNavigateToATS = (job) => {
    setPreloadedATSJob(job);
    setActiveTab('resume');
  };

  const handleNavigateToAgents = (config) => {
    setPreloadedAgentConfig(config);
    setActiveTab('agents');
  };

  const handleGlobalCreateJob = async (formData) => {
    try {
      await api.createJob(formData);
      setIsGlobalAddOpen(false);
      setActiveTab('dashboard');
    } catch (err) {
      console.error('Failed to create job:', err);
    }
  };

  return (
    <div className="min-h-screen transition-colors duration-200 bg-[#f8fafc] text-slate-900 dark:bg-[#08090d] dark:text-slate-100 flex font-sans">
      
      {/* Left Vertical Dock (Stitch Style) */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenEmailReview={() => setIsEmailModalOpen(true)}
      />

      {/* Main Content Area (Offset by Sidebar width) */}
      <div className="flex-1 ml-16 min-h-screen flex flex-col">
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeTab === 'dashboard' && (
            <DashboardPage
              onNavigateToATS={handleNavigateToATS}
              onNavigateToAgents={handleNavigateToAgents}
              onOpenEmailReview={() => setIsEmailModalOpen(true)}
              onNavigateToDiscover={() => setActiveTab('discover')}
            />
          )}

          {activeTab === 'discover' && (
            <JobDiscoveryPage
              onNavigateToATS={handleNavigateToATS}
              onApplicationCreated={() => setActiveTab('dashboard')}
            />
          )}

          {activeTab === 'resume' && (
            <ResumeAnalyzerPage
              preloadedJob={preloadedATSJob}
              onNavigateToAgents={handleNavigateToAgents}
            />
          )}

          {activeTab === 'agents' && (
            <AgentStudioPage
              initialConfig={preloadedAgentConfig}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsPage />
          )}

          {activeTab === 'salaries' && (
            <CommunitySalaryPage />
          )}
        </main>
      </div>

      {/* AI Provider Config Modal */}
      <AIProviderModal />

      {/* Recruitment Email Review Queue Modal */}
      <EmailReviewModal
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
        onEventAccepted={() => setActiveTab('dashboard')}
      />

      {/* Global Add Application Modal */}
      <ApplicationModal
        isOpen={isGlobalAddOpen}
        onClose={() => setIsGlobalAddOpen(false)}
        onSubmit={handleGlobalCreateJob}
        initialStatus="applied"
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AIConfigProvider>
        <AuthProvider>
          <MainLayout />
        </AuthProvider>
      </AIConfigProvider>
    </ThemeProvider>
  );
}
