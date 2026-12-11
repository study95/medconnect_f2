import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import agentApi from '../../api/agentApi'
import axiosInstance from '../../api/axiosInstance'
import { queryKeys } from '../../lib/queryKeys'

const DEFAULT_WALLET_SUMMARY = {
  settled_balance: 0.0,
  pending_payouts: 0.0,
  available_balance: 0.0,
  total_withdrawn: 0.0,
  lifetime_earnings: 0.0,
  currency: 'BDT',
}

/**
 * Fetch agent wallet statement & ledger entries.
 * Short staleTime (20s) so financial balances stay accurate while avoiding redundant fetches.
 */
export function useAgentWalletStatement(params = {}, options = {}) {
  const query = useQuery({
    queryKey: queryKeys.agent.walletStatement(params),
    queryFn: async () => {
      const res = await agentApi.getWalletStatement(params)
      return res?.data || {}
    },
    staleTime: 20 * 1000,
    placeholderData: keepPreviousData,
    ...options,
  })

  const statement = query.data || null
  const summary = statement?.summary || DEFAULT_WALLET_SUMMARY
  const entries = Array.isArray(statement?.entries) ? statement.entries : []

  return {
    statement,
    summary,
    entries,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

/**
 * Fetch agent onboarding requests list (doctor & hospital submissions).
 */
export function useAgentOnboardingRequests(params = {}, options = {}) {
  const query = useQuery({
    queryKey: queryKeys.agent.onboardingRequests(params),
    queryFn: async () => {
      const res = await agentApi.getOnboardingRequests(params)
      return {
        items: Array.isArray(res?.data) ? res.data : [],
        meta: res?.meta || null,
      }
    },
    staleTime: 20 * 1000,
    placeholderData: keepPreviousData,
    ...options,
  })

  return {
    requests: query.data?.items || [],
    meta: query.data?.meta || null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

/**
 * Fetch single onboarding request by request_code (for revision edit mode).
 * refetchOnWindowFocus is disabled so editing a form never unexpectedly re-triggers hydration.
 */
export function useAgentOnboardingRequest(requestCode, options = {}) {
  const query = useQuery({
    queryKey: queryKeys.agent.onboardingRequest(requestCode || ''),
    queryFn: async () => {
      const res = await agentApi.getOnboardingRequestByCode(requestCode)
      return res?.data || null
    },
    enabled: Boolean(requestCode),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
    ...options,
  })

  return {
    request: query.data || null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

/**
 * Cached geographic & directory reference lookups shared by Agent Onboarding Wizards.
 * Reuses centralized queryKeys.locations.* and ['specialties'] cache entries.
 */
export function useDivisionOptions() {
  const query = useQuery({
    queryKey: queryKeys.locations.divisions(),
    queryFn: async () => {
      const res = await axiosInstance.get('/divisions')
      const list = res.data?.data || res.data || []
      return Array.isArray(list) ? list : []
    },
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })

  return {
    divisions: query.data || [],
    isLoading: query.isLoading,
  }
}

export function useDistrictOptions(divisionId) {
  const normalizedId = divisionId ? String(divisionId) : null
  const query = useQuery({
    queryKey: queryKeys.locations.districts(normalizedId),
    queryFn: async () => {
      const res = await axiosInstance.get('/districts', { params: { division_id: normalizedId } })
      const list = res.data?.data || res.data || []
      return Array.isArray(list) ? list : []
    },
    enabled: Boolean(normalizedId),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })

  return {
    districts: normalizedId ? (query.data || []) : [],
    isLoading: Boolean(normalizedId) && query.isLoading,
  }
}

export function useUpazilaOptions(districtId) {
  const normalizedId = districtId ? String(districtId) : null
  const query = useQuery({
    queryKey: queryKeys.locations.upazilas(normalizedId),
    queryFn: async () => {
      const res = await axiosInstance.get('/upazilas', { params: { district_id: normalizedId } })
      const list = res.data?.data || res.data || []
      return Array.isArray(list) ? list : []
    },
    enabled: Boolean(normalizedId),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })

  return {
    upazilas: normalizedId ? (query.data || []) : [],
    isLoading: Boolean(normalizedId) && query.isLoading,
  }
}

export function useUnionOptions(upazilaId) {
  const normalizedId = upazilaId ? String(upazilaId) : null
  const query = useQuery({
    queryKey: queryKeys.locations.unions(normalizedId),
    queryFn: async () => {
      const res = await axiosInstance.get('/unions', { params: { upazila_id: normalizedId } })
      const list = res.data?.data || res.data || []
      return Array.isArray(list) ? list : []
    },
    enabled: Boolean(normalizedId),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })

  return {
    unions: normalizedId ? (query.data || []) : [],
    isLoading: Boolean(normalizedId) && query.isLoading,
  }
}

export function useSpecialtyOptions() {
  const query = useQuery({
    queryKey: ['specialties'],
    queryFn: async () => {
      const res = await axiosInstance.get('/specialties')
      const list = res.data?.data || res.data || []
      return Array.isArray(list) ? list : []
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  })

  return {
    specialties: query.data || [],
    isLoading: query.isLoading,
  }
}

export function useHospitalSuggestionOptions() {
  const query = useQuery({
    queryKey: queryKeys.hospitals.lookup({ per_page: 80 }),
    queryFn: async () => {
      const res = await axiosInstance.get('/hospitals', { params: { per_page: 80 } })
      const raw = res.data
      if (raw?.data?.data && Array.isArray(raw.data.data)) return raw.data.data
      if (raw?.data && Array.isArray(raw.data)) return raw.data
      if (Array.isArray(raw)) return raw
      return []
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  })

  return {
    hospitalsList: query.data || [],
    isLoading: query.isLoading,
  }
}

/**
 * Mutations with automatic Agent cache invalidation
 */
export function useSubmitDoctorOnboarding() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => agentApi.submitDoctorOnboarding(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.agent.onboarding() })
    },
  })
}

export function useSubmitHospitalOnboarding() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => agentApi.submitHospitalOnboarding(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.agent.onboarding() })
    },
  })
}

export function useResubmitOnboardingRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ requestCode, payload }) => agentApi.resubmitOnboardingRequest(requestCode, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.agent.onboarding() })
    },
  })
}

export function useRequestPayoutWithdrawal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => agentApi.requestPayoutWithdrawal(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.agent.wallet() })
    },
  })
}
