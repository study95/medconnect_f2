import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import {
  getAdminAmbulances,
  approveAdminAmbulance,
  rejectAdminAmbulance,
  deleteAdminAmbulance,
  bulkApproveAdminAmbulances,
  bulkDeleteAdminAmbulances,
} from '../../api/ambulanceApi'
import {
  getAdminBloodDonors,
  getAdminBloodDonorStats,
  revertDonorDonation,
  updateAdminDonorStatus,
  deleteAdminDonor,
} from '../../api/bloodDonorApi'
import {
  getAdminPharmacies,
  getAdminPharmacyStats,
  verifyAdminPharmacy,
  rejectAdminPharmacy,
  updateAdminPharmacyStatus,
  deleteAdminPharmacy,
} from '../../api/pharmacyApi'
import { getDivisions, getDistricts, getUpazilas } from '../../api/locationApi'
import { queryKeys } from '../../lib/queryKeys'

// ==========================================
// SHARED LOCATION LOOKUPS FOR ADMIN FILTERS
// ==========================================

export function useAllDistrictsFilterOptions() {
  const query = useQuery({
    queryKey: queryKeys.locations.districts(null),
    queryFn: async () => {
      const res = await getDistricts()
      return res.data?.data || []
    },
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })
  return { districts: query.data || [], isLoading: query.isLoading }
}

export function useAdminDivisionsOptions() {
  const query = useQuery({
    queryKey: queryKeys.locations.divisions(),
    queryFn: async () => {
      const res = await getDivisions()
      return res.data?.data || []
    },
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })
  return { divisions: query.data || [], isLoading: query.isLoading }
}

export function useAdminDistrictsByDivision(divisionId) {
  const normalized = divisionId ? String(divisionId) : null
  const query = useQuery({
    queryKey: queryKeys.locations.districts(normalized),
    queryFn: async () => {
      const res = await getDistricts({ division_id: normalized })
      return res.data?.data || []
    },
    enabled: Boolean(normalized),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })
  return { districts: normalized ? (query.data || []) : [], isLoading: Boolean(normalized) && query.isLoading }
}

export function useAdminUpazilasByDistrict(districtId) {
  const normalized = districtId ? String(districtId) : null
  const query = useQuery({
    queryKey: queryKeys.locations.upazilas(normalized),
    queryFn: async () => {
      const res = await getUpazilas({ district_id: normalized })
      return res.data?.data || []
    },
    enabled: Boolean(normalized),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })
  return { upazilas: normalized ? (query.data || []) : [], isLoading: Boolean(normalized) && query.isLoading }
}

// ==========================================
// 1. ADMIN AMBULANCES MODERATION
// ==========================================

const DEFAULT_AMBULANCE_STATS = { total: 0, pending: 0, approved: 0, rejected: 0 }

export function useAdminAmbulances(params = {}, options = {}) {
  const query = useQuery({
    queryKey: queryKeys.ambulances.adminList(params),
    queryFn: async () => {
      const res = await getAdminAmbulances(params)
      if (res.data?.success) {
        return {
          ambulances: res.data.data || [],
          stats: res.data.stats || DEFAULT_AMBULANCE_STATS,
          totalCount: res.data.meta?.total || 0,
        }
      }
      return { ambulances: [], stats: DEFAULT_AMBULANCE_STATS, totalCount: 0 }
    },
    staleTime: 20 * 1000,
    placeholderData: keepPreviousData,
    ...options,
  })

  return {
    ambulances: query.data?.ambulances || [],
    stats: query.data?.stats || DEFAULT_AMBULANCE_STATS,
    totalCount: query.data?.totalCount || 0,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

export function useApproveAdminAmbulance() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id) => approveAdminAmbulance(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.ambulances.all })
    },
  })
}

export function useRejectAdminAmbulance() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }) => rejectAdminAmbulance(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.ambulances.all })
    },
  })
}

export function useDeleteAdminAmbulance() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id) => deleteAdminAmbulance(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.ambulances.all })
    },
  })
}

export function useBulkApproveAdminAmbulances() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (ids) => bulkApproveAdminAmbulances(ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.ambulances.all })
    },
  })
}

export function useBulkDeleteAdminAmbulances() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (ids) => bulkDeleteAdminAmbulances(ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.ambulances.all })
    },
  })
}

// ==========================================
// 2. ADMIN BLOOD DONORS MANAGEMENT
// ==========================================

const DEFAULT_DONOR_STATS = { total_donors: 0, ready_donors: 0, cooldown_donors: 0, paused_donors: 0 }

export function useAdminBloodDonors(params = {}, options = {}) {
  const query = useQuery({
    queryKey: queryKeys.bloodDonors.adminList(params),
    queryFn: async () => {
      const res = await getAdminBloodDonors(params)
      if (res.data?.success) {
        const list = res.data.data || []
        return {
          donors: list,
          total: res.data.meta?.total || list.length,
        }
      }
      return { donors: [], total: 0 }
    },
    staleTime: 20 * 1000,
    placeholderData: keepPreviousData,
    ...options,
  })

  return {
    donors: query.data?.donors || [],
    total: query.data?.total || 0,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

export function useAdminBloodDonorStats(options = {}) {
  const query = useQuery({
    queryKey: queryKeys.bloodDonors.adminStats(),
    queryFn: async () => {
      const res = await getAdminBloodDonorStats()
      if (res.data?.success && res.data?.stats) {
        return res.data.stats
      }
      return DEFAULT_DONOR_STATS
    },
    staleTime: 20 * 1000,
    ...options,
  })

  return {
    stats: query.data || DEFAULT_DONOR_STATS,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}

export function useRevertDonorDonation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id) => revertDonorDonation(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.bloodDonors.all })
    },
  })
}

export function useUpdateAdminDonorStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateAdminDonorStatus(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.bloodDonors.all })
    },
  })
}

export function useDeleteAdminDonor() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id) => deleteAdminDonor(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.bloodDonors.all })
    },
  })
}

// ==========================================
// 3. ADMIN PHARMACIES VERIFICATION DESK
// ==========================================

const DEFAULT_PHARMACY_STATS = { total: 0, pending: 0, active: 0, rejected: 0, verified: 0, open_24h: 0 }
const DEFAULT_PHARMACY_PAGINATION = { total: 0, from: 0, to: 0, lastPage: 1 }

export function useAdminPharmacies(params = {}, options = {}) {
  const query = useQuery({
    queryKey: queryKeys.pharmacies.adminList(params),
    queryFn: async () => {
      const res = await getAdminPharmacies(params)
      if (res.data?.success) {
        return {
          pharmacies: res.data.data?.data || [],
          pagination: {
            total: res.data.data?.total || 0,
            from: res.data.data?.from || 0,
            to: res.data.data?.to || 0,
            lastPage: res.data.data?.last_page || 1,
          },
        }
      }
      return { pharmacies: [], pagination: DEFAULT_PHARMACY_PAGINATION }
    },
    staleTime: 20 * 1000,
    placeholderData: keepPreviousData,
    ...options,
  })

  return {
    pharmacies: query.data?.pharmacies || [],
    pagination: query.data?.pagination || DEFAULT_PHARMACY_PAGINATION,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

export function useAdminPharmacyStats(options = {}) {
  const query = useQuery({
    queryKey: queryKeys.pharmacies.adminStats(),
    queryFn: async () => {
      const res = await getAdminPharmacyStats()
      if (res.data?.success && res.data?.data) {
        return res.data.data
      }
      return DEFAULT_PHARMACY_STATS
    },
    staleTime: 20 * 1000,
    ...options,
  })

  return {
    stats: query.data || DEFAULT_PHARMACY_STATS,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}

export function useVerifyAdminPharmacy() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id) => verifyAdminPharmacy(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.pharmacies.all })
    },
  })
}

export function useRejectAdminPharmacy() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => rejectAdminPharmacy(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.pharmacies.all })
    },
  })
}

export function useUpdateAdminPharmacyStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => updateAdminPharmacyStatus(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.pharmacies.all })
    },
  })
}

export function useDeleteAdminPharmacy() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id) => deleteAdminPharmacy(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.pharmacies.all })
    },
  })
}
