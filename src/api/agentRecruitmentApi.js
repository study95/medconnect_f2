import axiosInstance from './axiosInstance'

export const agentRecruitmentApi = {
  // Public Career Portal & Application
  getCareerInfo: async () => {
    const res = await axiosInstance.get('/v1/public/agent-careers/info')
    return res.data
  },

  sendOtp: async (phone, turnstileToken = '') => {
    const payload = { phone }
    if (turnstileToken) payload.cf_turnstile_response = turnstileToken
    const res = await axiosInstance.post('/v1/public/agent-applications/send-otp', payload)
    return res.data
  },

  verifyOtp: async (phone, otp) => {
    const res = await axiosInstance.post('/v1/public/agent-applications/verify-otp', { phone, otp })
    return res.data
  },

  submitApplication: async (formData) => {
    const res = await axiosInstance.post('/v1/public/agent-applications', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data
  },

  trackApplication: async (application_code, phone) => {
    const res = await axiosInstance.post('/v1/public/agent-applications/track', {
      application_code,
      phone,
    })
    return res.data
  },

  // Admin Recruitment ATS Desk
  getApplications: async (params = {}) => {
    const res = await axiosInstance.get('/v1/admin/agent-applications', { params })
    return res.data
  },

  getApplicationDetail: async (id) => {
    const res = await axiosInstance.get(`/v1/admin/agent-applications/${id}`)
    return res.data
  },

  fetchDocumentBlob: async (id, docType) => {
    const res = await axiosInstance.get(`/v1/admin/agent-applications/${id}/document/${docType}`, {
      responseType: 'blob',
    })
    return res.data
  },

  updateApplicationStatus: async (id, payload) => {
    const res = await axiosInstance.patch(`/v1/admin/agent-applications/${id}/status`, payload)
    return res.data
  },

  approveApplication: async (id, payload = {}) => {
    const res = await axiosInstance.post(`/v1/admin/agent-applications/${id}/approve`, payload)
    return res.data
  },

  bulkAction: async (ids, action) => {
    const res = await axiosInstance.post('/v1/admin/agent-applications/bulk-action', { ids, action })
    return res.data
  },
}

export default agentRecruitmentApi
