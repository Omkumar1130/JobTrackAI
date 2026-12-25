import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAIConfig } from '../context/AIConfigContext';
import { api } from '../services/api';
import { Bot, Key, ShieldCheck, Check, X } from 'lucide-react';

const modeCardClass = (selected) => `w-full text-left p-3.5 rounded-xl border transition-all ${
  selected
    ? 'bg-indigo-50/50 dark:bg-indigo-950/30 border-indigo-500 shadow-xs'
    : 'bg-slate-50 dark:bg-[#0d0f15] border-slate-200 dark:border-white/[0.06] hover:border-slate-300 dark:hover:border-white/[0.12]'
}`;

export default function AIProviderModal() {
  const {
    mode,
    provider,
    apiKey,
    model,
    saveConfig,
    isModalOpen,
    setIsModalOpen
  } = useAIConfig();
  const [selectedMode, setSelectedMode] = useState(mode);
  const [selectedProvider, setSelectedProvider] = useState(provider);
  const [tempKey, setTempKey] = useState(apiKey);
  const [tempModel, setTempModel] = useState(model);
  const [platformStatus, setPlatformStatus] = useState(null);
  const [validationMessage, setValidationMessage] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!isModalOpen) return;
    setSelectedMode(mode);
    setSelectedProvider(provider);
    setTempKey(apiKey);
    setTempModel(model);
    setValidationMessage('');
    api.getAIConfigStatus()
      .then((response) => setPlatformStatus(response.data))
      .catch(() => setPlatformStatus({ platformAvailable: false, dailyLimit: null }));
  }, [isModalOpen, mode, provider, apiKey, model]);

  if (!isModalOpen) return null;

  const handleSave = () => {
    if (selectedMode === 'byok' && !tempKey.trim()) {
      setValidationMessage('Enter your provider API key to use your own billing.');
      return;
    }

    saveConfig({
      mode: selectedMode,
      provider: selectedProvider,
      apiKey: tempKey.trim(),
      model: tempModel.trim()
    });
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      setIsModalOpen(false);
    }, 800);
  };

  return createPortal(
    <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 !m-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/70 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto stitch-card bg-white dark:bg-[#111319] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-6 shadow-2xl text-slate-800 dark:text-slate-200">
        <button
          onClick={() => setIsModalOpen(false)}
          aria-label="Close AI billing settings"
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3.5 mb-5">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              AI access & billing
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Choose who provides and pays for AI requests.
            </p>
          </div>
        </div>

        <div className="space-y-3 mb-5">
          <button type="button" onClick={() => setSelectedMode('platform')} className={modeCardClass(selectedMode === 'platform')}>
            <div className="flex items-center justify-between mb-1">
              <span className="font-semibold text-xs text-slate-900 dark:text-white">Use JobTrack AI</span>
              {selectedMode === 'platform' && <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Requests use the AI provider configured by JobTrack. You do not need a key. Usage is limited to {platformStatus?.dailyLimit || 20} requests per day.
            </p>
            <p className={`mt-2 text-[11px] font-medium ${platformStatus?.platformAvailable ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
              {platformStatus === null ? 'Checking availability…' : platformStatus.platformAvailable
                ? `Available${platformStatus.platformProvider ? ` · ${platformStatus.platformProvider}` : ''}`
                : 'Not configured on this server yet'}
            </p>
          </button>

          <button type="button" onClick={() => setSelectedMode('byok')} className={modeCardClass(selectedMode === 'byok')}>
            <div className="flex items-center justify-between mb-1">
              <span className="font-semibold text-xs text-slate-900 dark:text-white">Use my own API key</span>
              {selectedMode === 'byok' && <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Your AI provider bills you directly. Your key is held in memory for this browser session and is not saved in local storage or the JobTrack database.
            </p>
          </button>

          <button type="button" onClick={() => setSelectedMode('local')} className={modeCardClass(selectedMode === 'local')}>
            <div className="flex items-center justify-between mb-1">
              <span className="font-semibold text-xs text-slate-900 dark:text-white">Offline heuristic mode</span>
              {selectedMode === 'local' && <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Uses local templates and keyword heuristics without calling an AI provider.
            </p>
          </button>
        </div>

        {selectedMode === 'byok' && (
          <div className="space-y-3 mb-6 p-4 rounded-xl bg-slate-50 dark:bg-[#0a0c10] border border-slate-200 dark:border-white/[0.06]">
            <div className="flex gap-2">
              {['nvidia', 'gemini', 'openrouter'].map((providerOption) => (
                <button
                  type="button"
                  key={providerOption}
                  onClick={() => setSelectedProvider(providerOption)}
                  className={`px-3 py-1.5 text-xs rounded-lg border capitalize ${
                    selectedProvider === providerOption
                      ? 'border-indigo-500 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {providerOption === 'nvidia' ? 'NVIDIA NIM' : providerOption === 'gemini' ? 'Google Gemini' : 'OpenRouter'}
                </button>
              ))}
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                <Key className="w-3.5 h-3.5 text-indigo-500" />
                {selectedProvider === 'nvidia' ? 'NVIDIA API key' : selectedProvider === 'openrouter' ? 'OpenRouter API key' : 'Gemini API key'}
              </label>
              <input
                type="password"
                autoComplete="off"
                placeholder={selectedProvider === 'nvidia' ? 'nvapi-...' : selectedProvider === 'openrouter' ? 'sk-or-v1-...' : 'AIzaSy...'}
                value={tempKey}
                onChange={(event) => setTempKey(event.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#12141c] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition font-mono"
              />
            </div>

            {(selectedProvider === 'openrouter' || selectedProvider === 'nvidia') && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Model identifier (optional)
                </label>
                <input
                  type="text"
                  value={tempModel}
                  onChange={(event) => setTempModel(event.target.value)}
                  placeholder={selectedProvider === 'nvidia' ? 'deepseek-ai/deepseek-v4-flash' : 'deepseek/deepseek-chat'}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#12141c] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition font-mono"
                />
              </div>
            )}

            <div className="flex items-start gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
              <span>The key is sent to the JobTrack server only with your AI request, then forwarded to your selected provider. Use HTTPS in production; re-enter it after a page reload.</span>
            </div>
          </div>
        )}

        {validationMessage && <p role="alert" className="mb-3 text-xs text-red-600 dark:text-red-400">{validationMessage}</p>}

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
          <button
            onClick={() => setIsModalOpen(false)}
            className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.06] transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition"
          >
            {savedNotice ? <><Check className="w-4 h-4 text-white" />Saved!</> : 'Save settings'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
