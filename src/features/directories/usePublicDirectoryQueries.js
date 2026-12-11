import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import axiosInstance from '../../api/axiosInstance'
import { getPublicPharmacies, revealPharmacyContact, getMyPharmacy, savePharmacy } from '../../api/pharmacyApi'
import { getBloodDonors, revealDonorContact, getMyDonorProfile, saveDonorProfile, toggleDonorAvailability, logDonation } from '../../api/bloodDonorApi'
import { getAmbulances, getCommunityAmbulances, getMyAmbulance, saveMyAmbulance } from '../../api/ambulanceApi'
import { getAppointmentById, verifyAppointmentCancelOtp, sendAppointmentCancelOtp, getPublicDisplayBoard, getPublicHospitalDisplayBoard } from '../../api/appointmentApi'
import { getMyProfile } from '../../api/authApi'
import { getDoctorById, getDoctors, getDoctorChambers } from '../../api/doctorApi'
import { getDivisions, getDistricts, getUpazilas, getUnions } from '../../api/locationApi'
import agentRecruitmentApi from '../../api/agentRecruitmentApi'
import { queryKeys, getActorCacheScope } from '../../lib/queryKeys'

// ==========================================
// 1. SHARED CACHED PUBLIC LOCATION CASCADES
// ==========================================

export function usePublicDivisions() {
  const query = useQuery({
    queryKey: queryKeys.locations.divisions(),
    queryFn: async () => {
      const res = await getDivisions()
      const list = res.data?.data || res.data || []
      return Array.isArray(list) ? list : []
    },
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })
  return { divisions: query.data || [], isLoading: query.isLoading }
}

export function usePublicAllDistricts() {
  const query = useQuery({
    queryKey: queryKeys.locations.districts('all'),
    queryFn: async () => {
      const res = await getDistricts()
      const payload = res?.data?.data ?? res?.data
      if (Array.isArray(payload)) return payload
      if (Array.isArray(payload?.data)) return payload.data
      return []
    },
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })
  return { districts: query.data || [], isLoading: query.isLoading }
}

export function usePublicDistricts(divisionId) {
  const normalized = divisionId ? String(divisionId) : null
  const query = useQuery({
    queryKey: queryKeys.locations.districts(normalized),
    queryFn: async () => {
      const res = await getDistricts({ division_id: normalized })
      const list = res.data?.data || res.data || []
      return Array.isArray(list) ? list : []
    },
    enabled: Boolean(normalized),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })
  return { districts: normalized ? (query.data || []) : [], isLoading: Boolean(normalized) && query.isLoading }
}

export function usePublicUpazilas(districtId) {
  const normalized = districtId ? String(districtId) : null
  const query = useQuery({
    queryKey: queryKeys.locations.upazilas(normalized),
    queryFn: async () => {
      const res = await getUpazilas({ district_id: normalized })
      const list = res.data?.data || res.data || []
      return Array.isArray(list) ? list : []
    },
    enabled: Boolean(normalized),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })
  return { upazilas: normalized ? (query.data || []) : [], isLoading: Boolean(normalized) && query.isLoading }
}

export function usePublicUnions(upazilaId) {
  const normalized = upazilaId ? String(upazilaId) : null
  const query = useQuery({
    queryKey: queryKeys.locations.unions(normalized),
    queryFn: async () => {
      const res = await getUnions({ upazila_id: normalized })
      const list = res.data?.data || res.data || []
      return Array.isArray(list) ? list : []
    },
    enabled: Boolean(normalized),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })
  return { unions: normalized ? (query.data || []) : [], isLoading: Boolean(normalized) && query.isLoading }
}

// ==========================================
// 2. PUBLIC PHARMACY DIRECTORY
// ==========================================

const DEFAULT_PHARMACY_PAGINATION = { current_page: 1, last_page: 1, total: 0 }

export function usePublicPharmaciesQuery(params = {}) {
  const query = useQuery({
    queryKey: queryKeys.pharmacies.list(params),
    queryFn: async () => {
      const res = await getPublicPharmacies(params)
      if (res.data?.success && res.data?.data) {
        const payload = res.data.data
        return {
          pharmacies: payload.data || [],
          pagination: {
            current_page: payload.current_page || 1,
            last_page: payload.last_page || 1,
            total: payload.total || 0,
          },
        }
      }
      return { pharmacies: [], pagination: DEFAULT_PHARMACY_PAGINATION }
    },
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  })

  return {
    pharmacies: query.data?.pharmacies || [],
    pagination: query.data?.pagination || DEFAULT_PHARMACY_PAGINATION,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}

export function useRevealPharmacyContactMutation() {
  return useMutation({
    mutationFn: (pharmacyId) => revealPharmacyContact(pharmacyId),
  })
}

// ==========================================
// 3. PUBLIC BLOOD DONORS DIRECTORY
// ==========================================

const DEFAULT_DONOR_PAGINATION = { current_page: 1, last_page: 1, total: 0, from: 0, to: 0 }

export function usePublicBloodDonorsQuery(params = {}) {
  const query = useQuery({
    queryKey: queryKeys.bloodDonors.list(params),
    queryFn: async () => {
      const res = await getBloodDonors(params)
      if (res.data?.success && res.data?.data) {
        return {
          donors: res.data.data.data || [],
          pagination: {
            current_page: res.data.data.current_page || 1,
            last_page: res.data.data.last_page || 1,
            total: res.data.data.total || 0,
            from: res.data.data.from || 0,
            to: res.data.data.to || 0,
          },
        }
      }
      return { donors: [], pagination: DEFAULT_DONOR_PAGINATION }
    },
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  })

  return {
    donors: query.data?.donors || [],
    pagination: query.data?.pagination || DEFAULT_DONOR_PAGINATION,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}

export function useRevealDonorContactMutation() {
  return useMutation({
    mutationFn: (donorId) => revealDonorContact(donorId),
  })
}

// ==========================================
// 4. PUBLIC AMBULANCES DIRECTORY
// ==========================================

const DEFAULT_AMBULANCE_PAGINATION = { current_page: 1, last_page: 1, total: 0 }

export function usePublicAmbulancesQuery(sourceFilter = 'all', params = {}) {
  const query = useQuery({
    queryKey: queryKeys.ambulances.list({ source: sourceFilter, ...params }),
    queryFn: async () => {
      if (sourceFilter === 'all') {
        const [hRes, cRes] = await Promise.allSettled([
          getAmbulances(params),
          getCommunityAmbulances(params),
        ])

        const hItems =
          hRes.status === 'fulfilled' && hRes.value.data?.success
            ? (hRes.value.data.data || []).map((item) => ({ ...item, _source: 'hospital' }))
            : []
        const cItems =
          cRes.status === 'fulfilled' && cRes.value.data?.success
            ? (cRes.value.data.data || []).map((item) => ({ ...item, _source: 'community' }))
            : []

        const hTotal =
          hRes.status === 'fulfilled' && hRes.value.data?.success
            ? (hRes.value.data.meta?.total ?? hItems.length)
            : 0
        const cTotal =
          cRes.status === 'fulfilled' && cRes.value.data?.success
            ? (cRes.value.data.meta?.total ?? cItems.length)
            : 0

        return {
          ambulances: [...cItems, ...hItems],
          pagination: { current_page: 1, last_page: 1, total: hTotal + cTotal },
          hospitalCount: hTotal,
          communityCount: cTotal,
        }
      }

      if (sourceFilter === 'hospital') {
        const res = await getAmbulances(params)
        if (res.data?.success) {
          const items = (res.data.data || []).map((item) => ({ ...item, _source: 'hospital' }))
          const total = res.data.meta?.total ?? items.length
          return {
            ambulances: items,
            pagination: {
              current_page: res.data.meta?.current_page || 1,
              last_page: res.data.meta?.last_page || 1,
              total,
            },
            hospitalCount: total,
            communityCount: null,
          }
        }
        return { ambulances: [], pagination: DEFAULT_AMBULANCE_PAGINATION, hospitalCount: 0, communityCount: null }
      }

      const res = await getCommunityAmbulances(params)
      if (res.data?.success) {
        const items = (res.data.data || []).map((item) => ({ ...item, _source: 'community' }))
        const total = res.data.meta?.total ?? items.length
        return {
          ambulances: items,
          pagination: {
            current_page: res.data.meta?.current_page || 1,
            last_page: res.data.meta?.last_page || 1,
            total,
          },
          hospitalCount: null,
          communityCount: total,
        }
      }
      return { ambulances: [], pagination: DEFAULT_AMBULANCE_PAGINATION, hospitalCount: null, communityCount: 0 }
    },
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  })

  return {
    ambulances: query.data?.ambulances || [],
    pagination: query.data?.pagination || DEFAULT_AMBULANCE_PAGINATION,
    hospitalCount: query.data?.hospitalCount ?? null,
    communityCount: query.data?.communityCount ?? null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}

export function usePublicAmbulanceCountsQuery(filterParams = {}) {
  const query = useQuery({
    queryKey: queryKeys.ambulances.list({ scope: 'counts', ...filterParams }),
    queryFn: async () => {
      const countParams = { page: 1, per_page: 1, ...filterParams }
      const [hRes, cRes] = await Promise.allSettled([
        getAmbulances(countParams),
        getCommunityAmbulances(countParams),
      ])
      return {
        hospitalCount: hRes.status === 'fulfilled' && hRes.value.data?.success ? (hRes.value.data.meta?.total || 0) : 0,
        communityCount: cRes.status === 'fulfilled' && cRes.value.data?.success ? (cRes.value.data.meta?.total || 0) : 0,
      }
    },
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  })

  return {
    hospitalCount: query.data?.hospitalCount ?? 0,
    communityCount: query.data?.communityCount ?? 0,
  }
}

// ==========================================
// 5. APPOINTMENT TICKET PAGE
// ==========================================

export function useAppointmentTicketQuery(id, initialData = null) {
  const query = useQuery({
    queryKey: queryKeys.appointments.detail(id || ''),
    queryFn: async () => {
      const res = await getAppointmentById(id)
      const data = res.data?.data || res.data
      if (!data) throw new Error('Appointment not found')
      return data
    },
    enabled: Boolean(id),
    initialData: initialData || undefined,
    staleTime: 20 * 1000,
    retry: 1,
  })

  return {
    appointment: query.data || initialData || null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}

export function useTicketDoctorContext(doctorId, doctorName = '') {
  const fallbackLookupQuery = useQuery({
    queryKey: queryKeys.doctors.list({ ticketFallbackSearch: doctorName }),
    queryFn: async () => {
      const cleanName = doctorName.replace('Dr.', '').trim()
      const res = await getDoctors({ search: cleanName })
      const results = res.data?.data || res.data || []
      const match = results.find((d) => d.name?.toLowerCase().includes(cleanName.toLowerCase())) || results[0]
      return match?.id || null
    },
    enabled: !doctorId && Boolean(doctorName),
    staleTime: 5 * 60 * 1000,
  })

  const resolvedDoctorId = doctorId || fallbackLookupQuery.data || null

  const doctorQuery = useQuery({
    queryKey: queryKeys.doctors.detail(resolvedDoctorId || ''),
    queryFn: async () => {
      const res = await getDoctorById(resolvedDoctorId)
      return res.data?.data || res.data || null
    },
    enabled: Boolean(resolvedDoctorId),
    staleTime: 5 * 60 * 1000,
  })

  const chambersQuery = useQuery({
    queryKey: queryKeys.chambers.byDoctor(resolvedDoctorId || ''),
    queryFn: async () => {
      const res = await getDoctorChambers({ doctor_id: resolvedDoctorId })
      const d = res.data?.data || res.data || []
      return Array.isArray(d) ? d : []
    },
    enabled: Boolean(resolvedDoctorId),
    staleTime: 5 * 60 * 1000,
  })

  return {
    extendedDoctor: doctorQuery.data || null,
    chambers: chambersQuery.data || [],
  }
}

export function useSendAppointmentCancelOtpMutation() {
  return useMutation({
    mutationFn: (appointmentId) => sendAppointmentCancelOtp(appointmentId),
  })
}

export function useVerifyAppointmentCancelOtpMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }) => verifyAppointmentCancelOtp(id, payload),
    onSuccess: (_data, variables) => {
      if (variables?.id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.appointments.detail(variables.id) })
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all })
      queryClient.invalidateQueries({ queryKey: ['my-appointments'] })
    },
  })
}

// ==========================================
// 6. SUPPORT & AGENT CAREER PORTAL
// ==========================================

export function useSubmitSupportTicketMutation() {
  return useMutation({
    mutationFn: (payload) => axiosInstance.post('/services', payload, { skipGlobalToast: true }),
  })
}

export function useAgentCareerInfoQuery() {
  const query = useQuery({
    queryKey: ['public', 'agent-career-info'],
    queryFn: async () => {
      const res = await agentRecruitmentApi.getCareerInfo()
      return res?.data || null
    },
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  })
  return {
    careerInfo: query.data || null,
    isLoading: query.isLoading,
  }
}

export function useSubmitAgentApplicationMutation() {
  return useMutation({
    mutationFn: (formData) => agentRecruitmentApi.submitApplication(formData),
  })
}

// ==========================================
// 7. SELF-SERVICE COMMUNITY REGISTRATIONS
// ==========================================

export function useMyAmbulanceQuery(enabled = true) {
  return useQuery({
    queryKey: [...queryKeys.ambulances.all, 'mine', getActorCacheScope()],
    queryFn: async () => {
      const res = await getMyAmbulance()
      return res.data || null
    },
    enabled: Boolean(enabled),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  })
}

export function useSaveMyAmbulanceMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => saveMyAmbulance(payload),
    onSuccess: (res) => {
      if (res.data?.success) {
        queryClient.setQueryData([...queryKeys.ambulances.all, 'mine', getActorCacheScope()], {
          success: true,
          registered: true,
          data: res.data.data,
        })
        queryClient.invalidateQueries({ queryKey: queryKeys.ambulances.all })
      }
    },
  })
}

export function useMyDonorProfileQuery(enabled = true) {
  return useQuery({
    queryKey: [...queryKeys.bloodDonors.all, 'mine', getActorCacheScope()],
    queryFn: async () => {
      const res = await getMyDonorProfile()
      return res.data || null
    },
    enabled: Boolean(enabled),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  })
}

export function useMyAuthProfileForDonorQuery(enabled = true) {
  return useQuery({
    queryKey: ['auth', 'my-profile', getActorCacheScope()],
    queryFn: async () => {
      const res = await getMyProfile()
      return res.data?.data || res.data || null
    },
    enabled: Boolean(enabled),
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
  })
}

export function useSaveDonorProfileMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (formData) => saveDonorProfile(formData),
    onSuccess: (res) => {
      if (res.data?.success) {
        queryClient.setQueryData([...queryKeys.bloodDonors.all, 'mine', getActorCacheScope()], {
          success: true,
          registered: true,
          data: res.data.data,
        })
        queryClient.invalidateQueries({ queryKey: queryKeys.bloodDonors.all })
      }
    },
  })
}

export function useLogDonationMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => logDonation(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.bloodDonors.all })
    },
  })
}

export function useToggleDonorAvailabilityMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => toggleDonorAvailability(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.bloodDonors.all })
    },
  })
}

export function useMyPharmacyQuery(enabled = true) {
  return useQuery({
    queryKey: [...queryKeys.pharmacies.all, 'mine', getActorCacheScope()],
    queryFn: async () => {
      const res = await getMyPharmacy()
      return res.data || null
    },
    enabled: Boolean(enabled),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  })
}

export function useSavePharmacyMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (formData) => savePharmacy(formData),
    onSuccess: (res) => {
      if (res.data?.success) {
        queryClient.setQueryData([...queryKeys.pharmacies.all, 'mine', getActorCacheScope()], {
          success: true,
          registered: true,
          data: res.data.data,
        })
        queryClient.invalidateQueries({ queryKey: queryKeys.pharmacies.all })
      }
    },
  })
}

// ==========================================
// 8. PUBLIC CONTACT, PARTNER, VERIFY & DISPLAY BOARD
// ==========================================

export function useSubmitContactMessageMutation() {
  return useMutation({
    mutationFn: (payload) => axiosInstance.post('/contact-messages', payload, { skipGlobalToast: true }),
  })
}

export function useTrackContactMessageMutation() {
  return useMutation({
    mutationFn: (cidOrPhone) =>
      axiosInstance.get(`/contact-messages/track/${encodeURIComponent(cidOrPhone)}`, {
        skipGlobalToast: true,
      }),
  })
}

export function usePartnerAgentLookupQuery(agentCode) {
  const cleanCode = String(agentCode || '').trim().toUpperCase()
  const query = useQuery({
    queryKey: ['public', 'partner', cleanCode],
    queryFn: async () => {
      const res = await axiosInstance.get(`/public/partner/${encodeURIComponent(cleanCode)}`)
      return res.data?.success && res.data?.data ? res.data.data : null
    },
    enabled: Boolean(cleanCode),
    staleTime: 10 * 60 * 1000,
    retry: false,
  })
  return {
    agentData: query.data || null,
    isLoading: Boolean(cleanCode) && query.isLoading,
  }
}

export function usePrescriptionVerifyQuery(id, sig = '') {
  return useQuery({
    queryKey: ['public', 'prescription-verify', id || '', sig || ''],
    queryFn: async () => {
      const queryStr = sig ? `?sig=${encodeURIComponent(sig)}` : ''
      try {
        const res = await axiosInstance.get(`/prescriptions/verify/${encodeURIComponent(id || '')}${queryStr}`, {
          skipGlobalToast: true,
        })
        return { data: res.data, errorMessage: null }
      } catch (err) {
        return {
          data: err.response?.data || null,
          errorMessage: err.response?.data?.message || 'প্রেসক্রিপশনটি যাচাই করা যায়নি।',
        }
      }
    },
    enabled: Boolean(id),
    staleTime: 2 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
  })
}

export function usePublicDisplayBoardQuery({ token, hospitalId, isHospitalMaster, refetchInterval = 45000 }) {
  const enabled = isHospitalMaster ? Boolean(hospitalId) : Boolean(token)
  return useQuery({
    queryKey: ['public', 'display-board', isHospitalMaster ? 'hospital' : 'chamber', isHospitalMaster ? hospitalId : token],
    queryFn: async () => {
      const res = isHospitalMaster
        ? await getPublicHospitalDisplayBoard(hospitalId)
        : await getPublicDisplayBoard(token)
      return res.data?.data || res.data
    },
    enabled,
    staleTime: 0,
    refetchInterval,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    retry: 1,
  })
}
