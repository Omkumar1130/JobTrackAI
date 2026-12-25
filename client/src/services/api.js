const rawBase = import.meta.env.VITE_API_BASE_URL;
const API_BASE_URL = rawBase ? `${rawBase.replace(/\/$/, '')}/api` : '/api';

let activeAIConfig = { mode: 'platform', provider: 'gemini', apiKey: '', model: '' };

class ApiService {
  getToken() {
    return localStorage.getItem('jobtrack_token');
  }

  setToken(token) {
    if (token) {
      localStorage.setItem('jobtrack_token', token);
    } else {
      localStorage.removeItem('jobtrack_token');
    }
  }

  getAIConfig() {
    return activeAIConfig;
  }

  setAIConfig(config) {
    activeAIConfig = {
      mode: config.mode || 'platform',
      provider: config.provider || 'gemini',
      apiKey: config.mode === 'byok' ? (config.apiKey || '') : '',
      model: config.mode === 'byok' ? (config.model || '') : ''
    };
  }

  getAIRequestFields() {
    const config = this.getAIConfig();
    return {
      ai_mode: config.mode,
      ...(config.mode === 'byok' ? {
        ai_provider: config.provider,
        api_key: config.apiKey,
        ai_model: config.model
      } : {})
    };
  }

  async getAIConfigStatus() {
    return this.request('/ai/config');
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = this.getToken();

    const headers = {
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (!(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    const config = {
      ...options,
      headers,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Request failed with status ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error(`[API Error] ${endpoint}:`, error);
      throw error;
    }
  }

  // Auth endpoints
  async login(email, password) {
    const res = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.token) this.setToken(res.token);
    return res;
  }

  async register(name, email, password, target_title) {
    const res = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, target_title }),
    });
    if (res.token) this.setToken(res.token);
    return res;
  }

  async demoLogin() {
    const res = await this.request('/auth/demo-login', {
      method: 'POST',
    });
    if (res.token) this.setToken(res.token);
    return res;
  }

  async getMe() {
    return this.request('/auth/me');
  }

  // Job Applications
  async getJobs(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/jobs${query ? `?${query}` : ''}`);
  }

  async getUpcomingDeadlines() {
    return this.request('/jobs/deadlines');
  }

  async getJobById(id) {
    return this.request(`/jobs/${id}`);
  }

  async createJob(jobData) {
    return this.request('/jobs', {
      method: 'POST',
      body: JSON.stringify(jobData),
    });
  }

  async updateJob(id, jobData) {
    return this.request(`/jobs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(jobData),
    });
  }

  async updateJobStatus(id, status) {
    return this.request(`/jobs/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  // Application Stages & Invariants (Phase 3 Prebuild Lifecycle)
  async getApplicationStages(id) {
    return this.request(`/jobs/${id}/stages`);
  }

  async updateApplicationStage(jobId, stageId, data) {
    return this.request(`/jobs/${jobId}/stages/${stageId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async addApplicationStage(jobId, data) {
    return this.request(`/jobs/${jobId}/stages`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async undoLastChange(jobId) {
    return this.request(`/jobs/${jobId}/undo`, {
      method: 'POST',
    });
  }

  // Round Suggestions & Evidence Panel
  async getJobRoundSuggestions(jobId) {
    return this.request(`/jobs/${jobId}/round-suggestions`);
  }

  async updateJobRoundSuggestion(jobId, suggestionId, decision) {
    return this.request(`/jobs/${jobId}/round-suggestions/${suggestionId}`, {
      method: 'PATCH',
      body: JSON.stringify({ decision }),
    });
  }

  // Pipeline Templates
  async getPipelineTemplates() {
    return this.request('/pipeline-templates');
  }

  async createPipelineTemplate(templateData) {
    return this.request('/pipeline-templates', {
      method: 'POST',
      body: JSON.stringify(templateData),
    });
  }

  async deletePipelineTemplate(templateId) {
    return this.request(`/pipeline-templates/${templateId}`, {
      method: 'DELETE',
    });
  }

  // Notifications Center
  async getNotifications() {
    return this.request('/notifications');
  }

  async markNotificationRead(id) {
    return this.request(`/notifications/${id}/read`, {
      method: 'PATCH',
    });
  }

  async dismissNotification(id) {
    return this.request(`/notifications/${id}`, {
      method: 'DELETE',
    });
  }

  async updateApplicationRounds(id, interview_rounds) {
    return this.request(`/jobs/${id}/rounds`, {
      method: 'PATCH',
      body: JSON.stringify({ interview_rounds }),
    });
  }

  async getApplicationAuditLogs(id) {
    return this.request(`/jobs/${id}/audit`);
  }

  async deleteJob(id) {
    return this.request(`/jobs/${id}`, {
      method: 'DELETE',
    });
  }

  async getUpcomingDeadlines() {
    return this.request('/jobs/deadlines');
  }

  // Reminders Engine
  async getReminders() {
    return this.request('/reminders');
  }

  async createReminder(reminderData) {
    return this.request('/reminders', {
      method: 'POST',
      body: JSON.stringify(reminderData),
    });
  }

  async completeReminder(id) {
    return this.request(`/reminders/${id}/complete`, {
      method: 'PATCH',
    });
  }

  async deleteReminder(id) {
    return this.request(`/reminders/${id}`, {
      method: 'DELETE',
    });
  }

  async getPublicBoardJobs(source, board) {
    return this.request(`/jobs/public-board?source=${encodeURIComponent(source)}&board=${encodeURIComponent(board)}`);
  }

  // Prebuild Architecture: Discovery & Three-Record Lifecycle
  async getDiscoverJobs(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/jobs/discover${query ? `?${query}` : ''}`);
  }

  async saveJob(jobId, jobData, notes = '') {
    return this.request('/jobs/save', {
      method: 'POST',
      body: JSON.stringify({ jobId, jobData, notes }),
    });
  }

  async unsaveJob(jobId) {
    return this.request(`/jobs/save/${jobId}`, {
      method: 'DELETE',
    });
  }

  async getSavedJobs() {
    return this.request('/jobs/saved');
  }

  async markJobAsApplied(job, method = 'career_site', notes = '') {
    return this.request('/jobs/mark-applied', {
      method: 'POST',
      body: JSON.stringify({ job, method, notes }),
    });
  }

  // Email Intelligence & Review Queue
  async getEmailEvents() {
    return this.request('/email/events');
  }

  async acceptEmailEvent(id) {
    return this.request(`/email/events/${id}/accept`, {
      method: 'POST',
    });
  }

  async dismissEmailEvent(id) {
    return this.request(`/email/events/${id}/dismiss`, {
      method: 'POST',
    });
  }

  async simulateEmailEvents() {
    return this.request('/email/simulate', {
      method: 'POST',
    });
  }

  // Reminders & Deadlines Engine (Prebuild Architecture)
  async getReminders() {
    return this.request('/reminders');
  }

  async createReminder(reminderData) {
    return this.request('/reminders', {
      method: 'POST',
      body: JSON.stringify(reminderData),
    });
  }

  async completeReminder(id) {
    return this.request(`/reminders/${id}/complete`, {
      method: 'PATCH',
    });
  }

  async deleteReminder(id) {
    return this.request(`/reminders/${id}`, {
      method: 'DELETE',
    });
  }

  // Resume & ATS
  async analyzeResume(formData) {
    const aiConfig = this.getAIConfig();
    if (formData instanceof FormData) {
      formData.set('ai_mode', aiConfig.mode);
      formData.delete('ai_provider');
      formData.delete('api_key');
      formData.delete('ai_model');
      if (aiConfig.mode === 'byok') {
        formData.set('ai_provider', aiConfig.provider);
        formData.set('api_key', aiConfig.apiKey);
        formData.set('ai_model', aiConfig.model);
      }
    }
    return this.request('/resume/analyze', {
      method: 'POST',
      body: formData,
    });
  }

  async getSavedAnalyses() {
    return this.request('/resume/history');
  }

  async deleteAnalysis(id) {
    return this.request(`/resume/${id}`, {
      method: 'DELETE',
    });
  }

  // AI Agents Studio
  async enhanceBullet(data) {
    return this.request('/agents/enhance-bullet', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        ...this.getAIRequestFields()
      }),
    });
  }

  async generateCoverLetter(data) {
    return this.request('/agents/cover-letter', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        ...this.getAIRequestFields()
      }),
    });
  }

  async generateInterviewPrep(data) {
    return this.request('/agents/interview-prep', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        ...this.getAIRequestFields()
      }),
    });
  }

  async saveArtifact(data) {
    return this.request('/agents/artifacts', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getSavedArtifacts(agent_type) {
    const query = agent_type ? `?agent_type=${agent_type}` : '';
    return this.request(`/agents/artifacts${query}`);
  }

  // Community Salaries
  async getSalaries(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/salaries${query ? `?${query}` : ''}`);
  }

  async getSalaryStats() {
    return this.request('/salaries/stats');
  }

  async addSalary(salaryData) {
    return this.request('/salaries', {
      method: 'POST',
      body: JSON.stringify(salaryData),
    });
  }

  // Analytics
  async getAnalytics() {
    return this.request('/analytics');
  }
}

export const api = new ApiService();
