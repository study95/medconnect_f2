import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import {
  getSubscriptionPackages,
  purchaseSubscription,
  getSubscriptionHistory,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getAdminPackages,
  createAdminPackage,
  updateAdminPackage,
  deleteAdminPackage,
  getAdminPromoCodes,
  createAdminPromoCode,
  updateAdminPromoCode,
  deleteAdminPromoCode,
  getAdminTrialDays,
  grantTrialDays,
  deleteTrialDay,
  getAdminSubscriptions,
  updateAdminSubscription,
  deleteAdminSubscription,
  getDoctorBillingOverview,
  getDoctorAvailablePlans,
  cancelDoctorBillingSubscription,
  emailDoctorInvoice,
  getHospitalBillingOverview,
  getHospitalAvailablePlans,
  cancelHospitalBillingSubscription,
  allocateHospitalDoctorSeat,
  emailHospitalInvoice,
  getHospitalSeatSummary,
  getHospitalAllocatedDoctors,
  getHospitalSeatInvitations,
  sendHospitalDoctorInvitation,
  cancelHospitalDoctorInvitation,
  revokeHospitalDoctorSeatRecord,
  getHospitalSeatHistory,
  getDoctorSeatInvitations,
  acceptDoctorSeatInvitation,
  rejectDoctorSeatInvitation,
  createCheckoutSession,
  cancelCheckoutSession,
  submitManualPayment,
} from '../../api/subscriptionApi'
import { getDoctors } from '../../api/adminApi'
import { queryKeys, getActorCacheScope } from '../../lib/queryKeys'

// ==========================================
// 1. DOCTOR ENTERPRISE SUBSCRIPTION
// ==========================================

export function useDoctorBillingOverview(options = {}) {
  const query = useQuery({
    queryKey: queryKeys.subscription.doctorBillingOverview(),
    queryFn: async () => {
      const res = await getDoctorBillingOverview()
      return res?.data || null
    },
    staleTime: 15 * 1000,
    ...options,
  })
  return {
    overview: query.data || null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

export function useDoctorAvailablePlans(options = {}) {
  const query = useQuery({
    queryKey: queryKeys.subscription.doctorPlans(),
    queryFn: async () => {
      const res = await getDoctorAvailablePlans()
      return Array.isArray(res?.data) ? res.data : []
    },
    staleTime: 5 * 60 * 1000,
    ...options,
  })
  return {
    plans: query.data || [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}

export function useCancelDoctorBillingSubscription() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (immediately = false) => cancelDoctorBillingSubscription(immediately),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.all })
      queryClient.invalidateQueries({ queryKey: ['doctor', 'dashboard'] })
    },
  })
}

export function useEmailDoctorInvoice() {
  return useMutation({
    mutationFn: (invoiceId) => emailDoctorInvoice(invoiceId),
  })
}

// ==========================================
// 2. HOSPITAL ENTERPRISE SUBSCRIPTION & SEATS
// (Keys intentionally match AuthContext.jsx WebSocket invalidations:
//  ['hospital', 'billing', 'overview'] and ['hospital', 'subscription'])
// ==========================================

export function useHospitalBillingOverview(options = {}) {
  const query = useQuery({
    queryKey: ['hospital', 'billing', 'overview', getActorCacheScope()],
    queryFn: async () => {
      const res = await getHospitalBillingOverview()
      return res?.data || null
    },
    staleTime: 15 * 1000,
    ...options,
  })
  return {
    overview: query.data || null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

export function useHospitalAvailablePlans(options = {}) {
  const query = useQuery({
    queryKey: ['hospital', 'subscription', 'plans'],
    queryFn: async () => {
      const res = await getHospitalAvailablePlans()
      return Array.isArray(res?.data) ? res.data : []
    },
    staleTime: 5 * 60 * 1000,
    ...options,
  })
  return {
    plans: query.data || [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}

export function useHospitalSeatSummary(options = {}) {
  const query = useQuery({
    queryKey: ['hospital', 'subscription', 'seat-summary', getActorCacheScope()],
    queryFn: async () => {
      try {
        const res = await getHospitalSeatSummary()
        return res?.data?.summary || null
      } catch {
        return null
      }
    },
    staleTime: 15 * 1000,
    ...options,
  })
  return {
    seatSummary: query.data || null,
    isLoading: query.isLoading,
    refetch: query.refetch,
  }
}

export function useHospitalSeatInvitations(options = {}) {
  const query = useQuery({
    queryKey: ['hospital', 'subscription', 'seat-invitations', getActorCacheScope()],
    queryFn: async () => {
      try {
        const res = await getHospitalSeatInvitations()
        const raw = res?.data
        if (Array.isArray(raw?.data)) return raw.data
        return Array.isArray(raw) ? raw : []
      } catch {
        return []
      }
    },
    staleTime: 15 * 1000,
    ...options,
  })
  return {
    invitations: query.data || [],
    isLoading: query.isLoading,
    refetch: query.refetch,
  }
}

export function useHospitalAllocatedDoctors(options = {}) {
  const query = useQuery({
    queryKey: ['hospital', 'subscription', 'allocated-doctors', getActorCacheScope()],
    queryFn: async () => {
      try {
        const res = await getHospitalAllocatedDoctors()
        return Array.isArray(res?.data) ? res.data : null
      } catch {
        return null
      }
    },
    staleTime: 15 * 1000,
    ...options,
  })
  return {
    liveAllocatedDoctors: query.data ?? null,
    isLoading: query.isLoading,
    refetch: query.refetch,
  }
}

export function useHospitalSeatHistory(enabled = false) {
  const query = useQuery({
    queryKey: ['hospital', 'subscription', 'seat-history', getActorCacheScope()],
    queryFn: async () => {
      const res = await getHospitalSeatHistory({ per_page: 30 })
      const raw = res?.data
      if (Array.isArray(raw?.data)) return raw.data
      return Array.isArray(raw) ? raw : []
    },
    enabled: Boolean(enabled),
    staleTime: 20 * 1000,
  })
  return {
    seatHistory: query.data || [],
    isLoading: query.isLoading,
    refetch: query.refetch,
  }
}

function invalidateHospitalBillingCaches(queryClient) {
  queryClient.invalidateQueries({ queryKey: ['hospital', 'billing', 'overview'] })
  queryClient.invalidateQueries({ queryKey: ['hospital', 'subscription'] })
  queryClient.invalidateQueries({ queryKey: queryKeys.subscription.all })
}

export function useAllocateHospitalDoctorSeat() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (doctorId) => allocateHospitalDoctorSeat(doctorId),
    onSuccess: () => invalidateHospitalBillingCaches(queryClient),
  })
}

export function useSendHospitalDoctorInvitation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data) => sendHospitalDoctorInvitation(data),
    onSuccess: () => invalidateHospitalBillingCaches(queryClient),
  })
}

export function useCancelHospitalDoctorInvitation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (invitationId) => cancelHospitalDoctorInvitation(invitationId),
    onSuccess: () => invalidateHospitalBillingCaches(queryClient),
  })
}

export function useRevokeHospitalDoctorSeatRecord() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data) => revokeHospitalDoctorSeatRecord(data),
    onSuccess: () => invalidateHospitalBillingCaches(queryClient),
  })
}

export function useCancelHospitalBillingSubscription() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (immediately = false) => cancelHospitalBillingSubscription(immediately),
    onSuccess: () => invalidateHospitalBillingCaches(queryClient),
  })
}

export function useEmailHospitalInvoice() {
  return useMutation({
    mutationFn: (invoiceId) => emailHospitalInvoice(invoiceId),
  })
}

// ==========================================
// 3. PUBLIC PACKAGES, HISTORY & CHECKOUT
// ==========================================

export function useSubscriptionPackages(options = {}) {
  const query = useQuery({
    queryKey: queryKeys.subscription.packages(),
    queryFn: async () => {
      const res = await getSubscriptionPackages()
      return res.data?.data || []
    },
    staleTime: 5 * 60 * 1000,
    ...options,
  })
  return {
    packages: query.data || [],
    isLoading: query.isLoading,
    refetch: query.refetch,
  }
}

export function useSubscriptionHistory(options = {}) {
  const query = useQuery({
    queryKey: queryKeys.subscription.history(),
    queryFn: async () => {
      const res = await getSubscriptionHistory()
      const raw = res.data?.data
      return Array.isArray(raw) ? raw : (raw?.data || [])
    },
    staleTime: 15 * 1000,
    ...options,
  })
  return {
    items: query.data || [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}

export function useCreateCheckoutSession() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => createCheckoutSession(payload),
    onSuccess: () => invalidateHospitalBillingCaches(queryClient),
  })
}

export function useCancelCheckoutSession() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (sessionId) => cancelCheckoutSession(sessionId),
    onSuccess: () => invalidateHospitalBillingCaches(queryClient),
  })
}

export function useSubmitManualPayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (formData) => submitManualPayment(formData),
    onSuccess: () => invalidateHospitalBillingCaches(queryClient),
  })
}

export function usePurchaseLegacySubscription() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => purchaseSubscription(payload),
    onSuccess: () => invalidateHospitalBillingCaches(queryClient),
  })
}

// ==========================================
// 4. ADMIN SUBSCRIPTION MANAGEMENT (4 PAGES)
// ==========================================

export function useAdminPackages(options = {}) {
  const query = useQuery({
    queryKey: queryKeys.subscription.adminPackages(),
    queryFn: async () => {
      const res = await getAdminPackages()
      return res.data?.data || []
    },
    staleTime: 30 * 1000,
    ...options,
  })
  return {
    packages: query.data || [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}

export function useCreateAdminPackage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data) => createAdminPackage(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.adminPackages() })
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.packages() })
    },
  })
}

export function useUpdateAdminPackage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateAdminPackage(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.adminPackages() })
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.packages() })
    },
  })
}

export function useDeleteAdminPackage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id) => deleteAdminPackage(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.adminPackages() })
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.packages() })
    },
  })
}

export function useAdminPromoCodes(options = {}) {
  const query = useQuery({
    queryKey: queryKeys.subscription.promoCodes(),
    queryFn: async () => {
      const res = await getAdminPromoCodes()
      return res.data?.data || []
    },
    staleTime: 30 * 1000,
    ...options,
  })
  return {
    promos: query.data || [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}

export function useCreateAdminPromoCode() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data) => createAdminPromoCode(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.promoCodes() })
    },
  })
}

export function useUpdateAdminPromoCode() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateAdminPromoCode(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.promoCodes() })
    },
  })
}

export function useDeleteAdminPromoCode() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id) => deleteAdminPromoCode(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.promoCodes() })
    },
  })
}

export function useAdminSubscriptions(params = {}, options = {}) {
  const query = useQuery({
    queryKey: queryKeys.subscription.adminList(params),
    queryFn: async () => {
      const res = await getAdminSubscriptions(params)
      const data = res.data?.data?.data || res.data?.data || []
      return Array.isArray(data) ? data : []
    },
    staleTime: 20 * 1000,
    placeholderData: keepPreviousData,
    ...options,
  })
  return {
    subscriptions: query.data || [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}

export function useUpdateAdminSubscription() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }) => updateAdminSubscription(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.all })
    },
  })
}

export function useDeleteAdminSubscription() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id) => deleteAdminSubscription(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.all })
    },
  })
}

export function useAdminTrialDays(options = {}) {
  const query = useQuery({
    queryKey: queryKeys.subscription.trialDays(),
    queryFn: async () => {
      const res = await getAdminTrialDays()
      return res.data?.data || []
    },
    staleTime: 20 * 1000,
    ...options,
  })
  return {
    trials: query.data || [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}

export function useAdminDoctorsDropdown(options = {}) {
  const query = useQuery({
    queryKey: queryKeys.doctors.lookup({ scope: 'admin-trials' }),
    queryFn: async () => {
      const res = await getDoctors()
      const data = res.data?.data || res.data || []
      return Array.isArray(data) ? data : (data.data || [])
    },
    staleTime: 5 * 60 * 1000,
    ...options,
  })
  return {
    doctors: query.data || [],
    isLoading: query.isLoading,
  }
}

export function useGrantTrialDays() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data) => grantTrialDays(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.trialDays() })
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.all })
    },
  })
}

export function useDeleteTrialDay() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id) => deleteTrialDay(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.trialDays() })
    },
  })
}

// ==========================================
// 5. NOTIFICATIONS & DOCTOR SEAT INVITATIONS
// (Keys start with ['notifications'] to match AuthContext.jsx Reverb WebSocket!)
// ==========================================

export function useNotificationsList(options = {}) {
  const query = useQuery({
    queryKey: queryKeys.notifications.list(),
    queryFn: async () => {
      const res = await getNotifications()
      const data = res.data?.data
      return data?.data || data || []
    },
    staleTime: 15 * 1000,
    ...options,
  })
  return {
    notifications: query.data || [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}

export function useDoctorSeatInvitationsList(enabled = false) {
  const query = useQuery({
    queryKey: ['notifications', 'seat-invitations', getActorCacheScope()],
    queryFn: async () => {
      try {
        const res = await getDoctorSeatInvitations()
        const list = res.data || []
        return Array.isArray(list) ? list : []
      } catch {
        return []
      }
    },
    enabled: Boolean(enabled),
    staleTime: 15 * 1000,
  })
  return {
    seatInvitations: query.data || [],
    isLoading: query.isLoading,
    refetch: query.refetch,
  }
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id) => markNotificationRead(id),
    onMutate: async (id) => {
      const key = queryKeys.notifications.list()
      await queryClient.cancelQueries({ queryKey: key })
      queryClient.setQueryData(key, (prev) =>
        Array.isArray(prev) ? prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)) : prev
      )
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
    },
  })
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => markAllNotificationsRead(),
    onMutate: async () => {
      const key = queryKeys.notifications.list()
      await queryClient.cancelQueries({ queryKey: key })
      queryClient.setQueryData(key, (prev) =>
        Array.isArray(prev) ? prev.map((n) => ({ ...n, is_read: true })) : prev
      )
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
    },
  })
}

export function useAcceptDoctorSeatInvitation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id) => acceptDoctorSeatInvitation(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.all })
      queryClient.invalidateQueries({ queryKey: ['hospital', 'subscription'] })
    },
  })
}

export function useRejectDoctorSeatInvitation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason = '' }) => rejectDoctorSeatInvitation(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
      queryClient.invalidateQueries({ queryKey: ['hospital', 'subscription'] })
    },
  })
}
