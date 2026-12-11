import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import axiosInstance from '../../api/axiosInstance'
import {
  getUsers,
  createAdminUser,
  resetUserTwoFactor,
  toggleBlockUser,
  getAdminSmsSettings,
  updateAdminSmsSettings,
  sendAdminTestSms,
  getAdminSmsLogs,
  getAdminSmsBalance,
  resetAdminSmsQuota,
  getSystemTelemetry,
  getMonitoringSsoTicket,
} from '../../api/adminApi'
import { getAuditLogs, getAuditStats, getSecurityAlerts } from '../../api/auditApi'
import { updatePasswordApi } from '../../api/authApi'
import { queryKeys } from '../../lib/queryKeys'

// ==========================================
// 1. ADMIN MANAGEMENT & 2FA GOVERNANCE
// ==========================================

export function useAdminManagementList(activeTab, params = {}) {
  const query = useQuery({
    queryKey: queryKeys.users.adminList({ tab: activeTab, ...params }),
    queryFn: async () => {
      const res = await getUsers(params)
      const data = res.data?.data || []
      const meta = res.data?.meta || {}

      if (activeTab === 'admins') {
        const filtered = data.filter(
          (u) =>
            u.role === 'admin' ||
            u.role === 'super-admin' ||
            u.registration_type === 'admin' ||
            (u.roles && (u.roles.includes('admin') || u.roles.includes('super-admin')))
        )
        return { list: filtered, total: meta.total ?? filtered.length }
      }
      return { list: data, total: meta.total ?? data.length }
    },
    staleTime: 20 * 1000,
    placeholderData: keepPreviousData,
  })

  return {
    listData: query.data?.list || [],
    total: query.data?.total ?? 0,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

export function useAdminManagementCounts() {
  const query = useQuery({
    queryKey: queryKeys.users.adminList({ scope: 'tab-counts' }),
    queryFn: async () => {
      const [adminRes, twoFaRes] = await Promise.all([
        getUsers({ per_page: 1, scope: 'admins', role: 'admin,super-admin' }),
        getUsers({ per_page: 1, two_factor: 1 }),
      ])
      return {
        adminCount: adminRes.data?.meta?.total ?? 0,
        twoFaCount: twoFaRes.data?.meta?.total ?? 0,
      }
    },
    staleTime: 30 * 1000,
  })

  return {
    adminCount: query.data?.adminCount ?? 0,
    twoFaCount: query.data?.twoFaCount ?? 0,
    refetch: query.refetch,
  }
}

export function useCreateAdminUserMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => createAdminUser(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all })
    },
  })
}

export function useResetUserTwoFactorMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (userId) => resetUserTwoFactor(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all })
    },
  })
}

export function useToggleBlockUserMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, isBlocking }) => toggleBlockUser(userId, isBlocking),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all })
    },
  })
}

// ==========================================
// 2. ADMIN SMS GATEWAY SETTINGS & LOGS
// ==========================================

export function useAdminSmsSettingsQuery() {
  const query = useQuery({
    queryKey: queryKeys.smsSettings.settings(),
    queryFn: async () => {
      const res = await getAdminSmsSettings()
      if (res.data?.success && res.data?.data) {
        return res.data.data
      }
      return null
    },
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  })

  return {
    settingsData: query.data || null,
    dataUpdatedAt: query.dataUpdatedAt,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  }
}

export function useAdminSmsBalanceQuery(provider = '') {
  const query = useQuery({
    queryKey: queryKeys.smsSettings.balance(provider),
    queryFn: async () => {
      const res = await getAdminSmsBalance(provider)
      return res.data?.success && res.data?.data ? res.data.data : null
    },
    staleTime: 20 * 1000,
  })

  return {
    balanceData: query.data || null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}

const DEFAULT_SMS_LOGS_STATS = { total_sent: 0, total_success: 0, total_failed: 0, today_count: 0 }
const DEFAULT_SMS_LOGS_PAGINATION = { current_page: 1, last_page: 1, total: 0 }

export function useAdminSmsLogsQuery(params = {}, enabled = true) {
  const query = useQuery({
    queryKey: queryKeys.smsSettings.logs(params),
    queryFn: async () => {
      const res = await getAdminSmsLogs(params)
      if (res.data?.success) {
        return {
          logs: res.data.data?.data || [],
          pagination: {
            current_page: res.data.data?.current_page || 1,
            last_page: res.data.data?.last_page || 1,
            total: res.data.data?.total || 0,
          },
          stats: res.data.stats || DEFAULT_SMS_LOGS_STATS,
        }
      }
      return {
        logs: [],
        pagination: DEFAULT_SMS_LOGS_PAGINATION,
        stats: DEFAULT_SMS_LOGS_STATS,
      }
    },
    enabled: Boolean(enabled),
    staleTime: 15 * 1000,
    placeholderData: keepPreviousData,
  })

  return {
    logs: query.data?.logs || [],
    pagination: query.data?.pagination || DEFAULT_SMS_LOGS_PAGINATION,
    stats: query.data?.stats || DEFAULT_SMS_LOGS_STATS,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}

export function useUpdateAdminSmsSettingsMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => updateAdminSmsSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.smsSettings.all })
    },
  })
}

export function useSendAdminTestSmsMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => sendAdminTestSms(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.smsSettings.all })
    },
  })
}

export function useResetAdminSmsQuotaMutation() {
  return useMutation({
    mutationFn: (payload) => resetAdminSmsQuota(payload),
  })
}

// ==========================================
// 3. ENCRYPTED SYSTEM SETTINGS
// ==========================================

export function useAdminSystemSettingsQuery() {
  const query = useQuery({
    queryKey: queryKeys.system.settings(),
    queryFn: async () => {
      const res = await axiosInstance.get('/admin/system-settings')
      return res.data?.data || null
    },
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  })

  return {
    settingsData: query.data || null,
    dataUpdatedAt: query.dataUpdatedAt,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

export function useUpdateAdminSystemSettingsMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (settingsPayload) => axiosInstance.put('/admin/system-settings', { settings: settingsPayload }),
    onSuccess: (res) => {
      if (res?.data?.data) {
        queryClient.setQueryData(queryKeys.system.settings(), res.data.data)
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.system.settings() })
    },
  })
}

export function useSendAdminTestEmailMutation() {
  return useMutation({
    mutationFn: (email) => axiosInstance.post('/admin/system-settings/test-mail', { email }),
  })
}

// ==========================================
// 4. AUDIT LOGS & SECURITY ALERTS
// ==========================================

const DEFAULT_AUDIT_PAGINATION = { current_page: 1, last_page: 1, total: 0, per_page: 10, from: 1, to: 10 }

export function useAuditLogsQuery(params = {}) {
  const query = useQuery({
    queryKey: queryKeys.audit.logs(params),
    queryFn: async () => {
      const res = await getAuditLogs(params)
      const data = res.data?.data || res.data || {}
      return {
        logs: data.data || (Array.isArray(data) ? data : []),
        pagination: data.current_page
          ? {
              current_page: data.current_page,
              last_page: data.last_page,
              total: data.total,
              per_page: data.per_page,
              from: data.from,
              to: data.to,
            }
          : DEFAULT_AUDIT_PAGINATION,
      }
    },
    staleTime: 15 * 1000,
    placeholderData: keepPreviousData,
  })

  return {
    logs: query.data?.logs || [],
    pagination: query.data?.pagination || DEFAULT_AUDIT_PAGINATION,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}

export function useAuditStatsQuery() {
  const query = useQuery({
    queryKey: queryKeys.audit.stats(),
    queryFn: async () => {
      const res = await getAuditStats()
      return res.data?.data || res.data || null
    },
    staleTime: 20 * 1000,
  })

  return {
    stats: query.data || null,
    isLoading: query.isLoading,
    refetch: query.refetch,
  }
}

export function useSecurityAlertsQuery() {
  const query = useQuery({
    queryKey: queryKeys.audit.alerts(),
    queryFn: async () => {
      const res = await getSecurityAlerts()
      return res.data?.success && Array.isArray(res.data?.threats) ? res.data.threats : []
    },
    staleTime: 15 * 1000,
  })

  return {
    threats: query.data || [],
    dataUpdatedAt: query.dataUpdatedAt,
    refetch: query.refetch,
  }
}

// ==========================================
// 5. SYSTEM HEALTH TELEMETRY
// ==========================================

export function useSystemTelemetryQuery(pollIntervalSec = 10, isTabVisible = true) {
  const query = useQuery({
    queryKey: queryKeys.system.telemetry(),
    queryFn: async () => {
      const res = await getSystemTelemetry()
      if (res.data?.success && res.data?.data) {
        return res.data.data
      }
      return null
    },
    staleTime: 0,
    refetchInterval: pollIntervalSec > 0 && isTabVisible ? pollIntervalSec * 1000 : false,
    refetchIntervalInBackground: false,
  })

  return {
    telemetry: query.data || null,
    dataUpdatedAt: query.dataUpdatedAt,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

export function useProbeSystemTelemetryMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const res = await getSystemTelemetry({ force_refresh: 1 })
      return res.data?.success && res.data?.data ? res.data.data : null
    },
    onSuccess: (data) => {
      if (data) {
        queryClient.setQueryData(queryKeys.system.telemetry(), data)
      }
    },
  })
}

export function useMonitoringSsoTicketMutation() {
  return useMutation({
    mutationFn: (service) => getMonitoringSsoTicket(service),
  })
}

// ==========================================
// 6. PASSWORD UPDATE & SERVICES FORM
// ==========================================

export function useUpdatePasswordMutation() {
  return useMutation({
    mutationFn: (payload) => updatePasswordApi(payload),
  })
}

export function useAdminServiceDetailQuery(id) {
  const query = useQuery({
    queryKey: queryKeys.services.detail(id || ''),
    queryFn: async () => {
      const res = await axiosInstance.get(`/admin/services/${id}`)
      return res.data
    },
    enabled: Boolean(id),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  })

  return {
    service: query.data || null,
    isLoading: query.isLoading,
    isError: query.isError,
  }
}

export function useSaveAdminServiceMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) =>
      id ? axiosInstance.put(`/admin/services/${id}`, data) : axiosInstance.post('/admin/services', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.services.all })
      queryClient.invalidateQueries({ queryKey: ['services-preview'] })
    },
  })
}
