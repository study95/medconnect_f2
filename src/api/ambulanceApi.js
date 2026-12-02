import axiosInstance from './axiosInstance'

export const getAmbulances = (params = {}) =>
  axiosInstance.get('/ambulances', { params })

export const getCommunityAmbulances = (params = {}) =>
  axiosInstance.get('/ambulances/community', { params })

export const onboardAmbulance = (payload) =>
  axiosInstance.post('/ambulances/onboard', payload)

// ===== PATIENT / USER AMBULANCE SELF-MANAGEMENT =====
export const getMyAmbulance = () =>
  axiosInstance.get('/user/ambulance')

export const saveMyAmbulance = (payload) =>
  axiosInstance.post('/user/ambulance', payload, { skipGlobalToast: true })

// Admin APIs
export const getAdminAmbulances = (params = {}) =>
  axiosInstance.get('/admin/ambulances', { params })

export const approveAdminAmbulance = (id) =>
  axiosInstance.post(`/admin/ambulances/${id}/approve`)

export const rejectAdminAmbulance = (id, reason) =>
  axiosInstance.post(`/admin/ambulances/${id}/reject`, { reason })

export const deleteAdminAmbulance = (id) =>
  axiosInstance.delete(`/admin/ambulances/${id}`)

export const bulkApproveAdminAmbulances = (ids) =>
  axiosInstance.post('/admin/ambulances/bulk-approve', { ids })

export const bulkDeleteAdminAmbulances = (ids) =>
  axiosInstance.post('/admin/ambulances/bulk-delete', { ids })
