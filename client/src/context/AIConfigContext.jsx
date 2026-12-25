import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { api } from '../services/api';

const AIConfigContext = createContext(null);

export function AIConfigProvider({ children }) {
  const [mode, setMode] = useState('platform');
  const [provider, setProvider] = useState('gemini');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const initialConfig = useRef(null);

  useEffect(() => {
    try {
      if (!initialConfig.current) {
        const saved = localStorage.getItem('jobtrack_ai_config');
        const parsed = saved ? JSON.parse(saved) : {};
        const legacyMode = parsed.provider === 'fallback' ? 'local' : parsed.apiKey ? 'byok' : 'platform';
        const candidateMode = parsed.mode || legacyMode;
        const savedMode = ['platform', 'byok', 'local'].includes(candidateMode) ? candidateMode : 'platform';
        const savedProvider = ['gemini', 'openrouter'].includes(parsed.provider) ? parsed.provider : 'gemini';
        initialConfig.current = {
          mode: savedMode,
          provider: savedProvider,
          apiKey: savedMode === 'byok' ? (parsed.apiKey || '') : '',
          model: parsed.model || ''
        };
        localStorage.setItem('jobtrack_ai_config', JSON.stringify({
          mode: savedMode,
          provider: savedProvider,
          model: parsed.model || ''
        }));
      }

      const config = initialConfig.current;
      setMode(config.mode);
      setProvider(config.provider);
      setApiKey(config.apiKey);
      setModel(config.model);
      api.setAIConfig(config);
    } catch (error) {
      console.warn('Error reading AI config from storage:', error);
      localStorage.removeItem('jobtrack_ai_config');
      api.setAIConfig({ mode: 'platform', provider: 'gemini' });
    }
  }, []);

  const saveConfig = (newConfig) => {
    const nextMode = newConfig.mode || mode;
    const nextProvider = newConfig.provider || provider;
    const nextApiKey = nextMode === 'byok'
      ? (newConfig.apiKey !== undefined ? newConfig.apiKey : apiKey)
      : '';
    const nextModel = nextMode === 'byok'
      ? (newConfig.model !== undefined ? newConfig.model : model)
      : '';

    setMode(nextMode);
    setProvider(nextProvider);
    setApiKey(nextApiKey);
    setModel(nextModel);
    api.setAIConfig({
      mode: nextMode,
      provider: nextProvider,
      apiKey: nextApiKey,
      model: nextModel
    });

    localStorage.setItem('jobtrack_ai_config', JSON.stringify({
      mode: nextMode,
      provider: nextProvider,
      model: nextModel
    }));
  };

  return (
    <AIConfigContext.Provider value={{
      mode,
      provider,
      apiKey,
      model,
      saveConfig,
      isModalOpen,
      setIsModalOpen
    }}>
      {children}
    </AIConfigContext.Provider>
  );
}

export function useAIConfig() {
  const ctx = useContext(AIConfigContext);
  if (!ctx) throw new Error('useAIConfig must be used within an AIConfigProvider');
  return ctx;
}
