import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import adminAgentApi from '../../api/adminAgentApi'
import agentRecruitmentApi from '../../api/agentRecruitmentApi'
import { queryKeys } from '../../lib/queryKeys'

const DEFAULT_APPLICATION_COUNTS = {
  all: 0,
  submitted: 0,
  under_review: 0,
  shortlisted: 0,
  approved: 0,
  rejected: 0,
}

// ==========================================
// 1. AGENT RECRUITMENT APPLICATIONS (ATS)
// ==========================================

export function useAdminAgentApplications(params = {}, options = {}) {
  const query = useQuery({
    queryKey: queryKeys.adminAgent.applicationsList(params),
    queryFn: async () => {
      const res = await agentRecruitmentApi.getApplications(params)
      return {
        items: Array.isArray(res?.data) ? res.data : [],
        total: res?.pagination?.total ?? (Array.isArray(res?.data) ? res.data.length : 0),
        counts: res?.counts || DEFAULT_APPLICATION_COUNTS,
      }
    },
    staleTime: 20 * 1000,
    placeholderData: keepPreviousData,
    ...options,
  })

  return {
    items: query.data?.items || [],
    total: query.data?.total || 0,
    counts: query.data?.counts || DEFAULT_APPLICATION_COUNTS,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

export function useUpdateAgentApplicationStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }) => agentRecruitmentApi.updateApplicationStatus(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminAgent.applications() })
    },
  })
}

export function useApproveAgentApplication() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }) => agentRecruitmentApi.approveApplication(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminAgent.applications() })
      queryClient.invalidateQueries({ queryKey: queryKeys.adminAgent.agents() })
    },
  })
}

export function useBulkAgentApplicationsAction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ ids, action }) => agentRecruitmentApi.bulkAction(ids, action),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminAgent.applications() })
    },
  })
}

// ==========================================
// 2. FIELD AGENT DIRECTORY
// ==========================================

export function useAdminAgents(params = {}, options = {}) {
  const query = useQuery({
    queryKey: queryKeys.adminAgent.agentsList(params),
    queryFn: async () => {
      const res = await adminAgentApi.getAgents(params)
      const list = Array.isArray(res?.data) ? res.data : []
      return {
        agents: list,
        total: res?.pagination?.total ?? list.length,
      }
    },
    staleTime: 20 * 1000,
    placeholderData: keepPreviousData,
    ...options,
  })

  return {
    agents: query.data?.agents || [],
    total: query.data?.total || 0,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

export function useCreateAdminAgent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => adminAgentApi.createAgent(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminAgent.agents() })
    },
  })
}

export function useUpdateAdminAgentStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status, reason }) => adminAgentApi.updateAgentStatus(id, status, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminAgent.agents() })
    },
  })
}

// ==========================================
// 3. ONBOARDING VERIFICATION DESK
// ==========================================

export function useAdminOnboardingQueue(params = {}, options = {}) {
  const query = useQuery({
    queryKey: queryKeys.adminAgent.onboardingQueueList(params),
    queryFn: async () => {
      const res = await adminAgentApi.getOnboardingQueue(params)
      const list = Array.isArray(res?.data) ? res.data : []
      return {
        queue: list,
        total: res?.pagination?.total ?? list.length,
      }
    },
    staleTime: 20 * 1000,
    placeholderData: keepPreviousData,
    ...options,
  })

  return {
    queue: query.data?.queue || [],
    total: query.data?.total || 0,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

export function useProcessOnboardingDecision() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }) => adminAgentApi.processDecision(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminAgent.onboardingQueue() })
      queryClient.invalidateQueries({ queryKey: queryKeys.agent.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.doctors.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.hospitals.all })
    },
  })
}

export function useRevokeOnboarding() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }) => adminAgentApi.revokeOnboarding(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminAgent.onboardingQueue() })
      queryClient.invalidateQueries({ queryKey: queryKeys.agent.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.doctors.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.hospitals.all })
    },
  })
}

// ==========================================
// 4. AGENT PAYOUT SETTLEMENT DESK
// ==========================================

export function useAdminPayoutsQueue(params = {}, options = {}) {
  const query = useQuery({
    queryKey: queryKeys.adminAgent.payoutsList(params),
    queryFn: async () => {
      const res = await adminAgentApi.getPayoutsQueue(params)
      const list = Array.isArray(res?.data) ? res.data : []
      return {
        payouts: list,
        total: res?.pagination?.total ?? list.length,
      }
    },
    staleTime: 15 * 1000,
    placeholderData: keepPreviousData,
    ...options,
  })

  return {
    payouts: query.data?.payouts || [],
    total: query.data?.total || 0,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

export function useSettleAgentPayout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }) => adminAgentApi.settlePayout(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminAgent.payouts() })
      queryClient.invalidateQueries({ queryKey: queryKeys.agent.wallet() })
    },
  })
}

export function useRejectAgentPayout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }) => adminAgentApi.rejectPayout(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminAgent.payouts() })
      queryClient.invalidateQueries({ queryKey: queryKeys.agent.wallet() })
    },
  })
}

// ==========================================
// 5. COMMISSION RULES & OVERRIDES
// ==========================================

export function useAdminCommissionConfig(options = {}) {
  const query = useQuery({
    queryKey: queryKeys.adminAgent.commissionConfig(),
    queryFn: async () => {
      const res = await adminAgentApi.getCommissionConfig()
      return res?.data || {}
    },
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
    ...options,
  })

  return {
    config: query.data || null,
    dataUpdatedAt: query.dataUpdatedAt,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

export function useSaveGlobalCommissionConfig() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => adminAgentApi.saveGlobalCommissionConfig(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminAgent.commissionConfig() })
    },
  })
}

export function useAdminAgentCommissionOverrides(agentId, options = {}) {
  const query = useQuery({
    queryKey: queryKeys.adminAgent.agentCommissionOverrides(agentId || ''),
    queryFn: async () => {
      const res = await adminAgentApi.getAgentCommissionOverrides(agentId)
      return res?.data || {}
    },
    enabled: Boolean(agentId),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
    ...options,
  })

  return {
    overrideData: query.data || null,
    dataUpdatedAt: query.dataUpdatedAt,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

export function useSaveAgentCommissionOverrides() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ agentId, payload }) => adminAgentApi.saveAgentCommissionOverrides(agentId, payload),
    onSuccess: (_data, variables) => {
      if (variables?.agentId) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.adminAgent.agentCommissionOverrides(variables.agentId),
        })
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.adminAgent.agents() })
    },
  })
}
