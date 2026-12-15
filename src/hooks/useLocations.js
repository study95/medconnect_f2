// WHY THIS FILE EXISTS:
// The search filter on Home page AND Doctors page both need
// divisions + districts. Instead of copy-pasting the same
// fetch logic twice, we put it in ONE custom hook.
//
// OPTIMIZATION: Now uses TanStack Query for each cascade level.
// - Divisions cached 30min (they never change)
// - Districts cached by division_id
// - Upazilas cached by district_id
// - Unions cached by upazila_id
// On back-navigation, all data is instantly available from cache.

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getDivisions, getDistricts, getUpazilas, getUnions } from '../api/locationApi'
import { queryKeys } from '../lib/queryKeys'

function useLocations(initialState = {}) {
  const [selectedDivision, setSelectedDivision] = useState(initialState.division_id || '')
  const [selectedDistrict, setSelectedDistrict] = useState(initialState.district_id || '')
  const [selectedUpazila, setSelectedUpazila]   = useState(initialState.upazila_id || '')
  const [selectedUnion, setSelectedUnion]       = useState(initialState.union_id || '')

  // Divisions — cached 30min, fetched once
  const divisionsQuery = useQuery({
    queryKey: queryKeys.locations.divisions(),
    queryFn: async () => {
      const res = await getDivisions()
      return res.data?.data || res.data || []
    },
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })

  // Districts — cached by division; also loads all districts when navigated directly via ?district_id=X without division_id
  const districtsQuery = useQuery({
    queryKey: queryKeys.locations.districts(selectedDivision || 'all'),
    queryFn: async () => {
      const res = await getDistricts(selectedDivision ? { division_id: selectedDivision } : {})
      return res.data?.data || res.data || []
    },
    enabled: Boolean(selectedDivision || selectedDistrict),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })

  // Upazilas — cached by district
  const upazilasQuery = useQuery({
    queryKey: queryKeys.locations.upazilas(selectedDistrict || null),
    queryFn: async () => {
      const res = await getUpazilas({ district_id: selectedDistrict })
      return res.data?.data || res.data || []
    },
    enabled: !!selectedDistrict,
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })

  // Unions — cached by upazila
  const unionsQuery = useQuery({
    queryKey: queryKeys.locations.unions(selectedUpazila || null),
    queryFn: async () => {
      const res = await getUnions({ upazila_id: selectedUpazila })
      return res.data?.data || res.data || []
    },
    enabled: !!selectedUpazila,
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })

  // Cascade reset wrappers — when parent changes, reset children
  const handleSetDivision = (val) => {
    setSelectedDivision(val)
    setSelectedDistrict('')
    setSelectedUpazila('')
    setSelectedUnion('')
  }

  const handleSetDistrict = (val) => {
    setSelectedDistrict(val)
    setSelectedUpazila('')
    setSelectedUnion('')
  }

  const handleSetUpazila = (val) => {
    setSelectedUpazila(val)
    setSelectedUnion('')
  }

  const setAllLocations = ({ division_id = '', district_id = '', upazila_id = '', union_id = '' } = {}) => {
    setSelectedDivision(division_id)
    setSelectedDistrict(district_id)
    setSelectedUpazila(upazila_id)
    setSelectedUnion(union_id)
  }

  return {
    divisions: divisionsQuery.data || [],
    districts: districtsQuery.data || [],
    upazilas: upazilasQuery.data || [],
    unions: unionsQuery.data || [],
    selectedDivision, selectedDistrict, selectedUpazila, selectedUnion,
    setSelectedDivision: handleSetDivision,
    setSelectedDistrict: handleSetDistrict,
    setSelectedUpazila: handleSetUpazila,
    setSelectedUnion,
    setAllLocations,
    loadingDivisions: divisionsQuery.isLoading,
    loadingDistricts: districtsQuery.isLoading,
    loadingUpazilas: upazilasQuery.isLoading,
    loadingUnions: unionsQuery.isLoading,
    refresh: () => {
      divisionsQuery.refetch()
    }
  }
}

export default useLocations
