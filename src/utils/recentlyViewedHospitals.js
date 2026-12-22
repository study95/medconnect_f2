import { useState, useEffect, useCallback } from 'react'
import { getHospitalUrl } from './identifierHelper'

const STORAGE_KEY = 'doctorbooklet_recently_viewed_hospitals_v1'
const SYNC_EVENT = 'recently-viewed-hospitals-sync'
const MAX_ITEMS = 15

function sanitizeInternalPath(path, fallback) {
  if (typeof path !== 'string') return fallback
  const trimmed = path.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback
  return trimmed
}

function normalizeHospitalSnapshot(hosp) {
  if (!hosp || typeof hosp !== 'object') return null
  const rawId = hosp.id ?? hosp.public_id ?? hosp.slug
  if (rawId === null || rawId === undefined || String(rawId).trim() === '') return null

  const id = String(rawId).trim()
  const name = typeof hosp.name === 'string' && hosp.name.trim() ? hosp.name.trim() : 'হাসপাতাল'

  const bannerUrl =
    (typeof hosp.banner_url === 'string' && hosp.banner_url.trim()) ||
    (typeof hosp.hospital_banner === 'string' && hosp.hospital_banner.trim()) ||
    ''

  const photoUrl =
    (typeof hosp.photo_url === 'string' && hosp.photo_url.trim()) ||
    (typeof hosp.photo === 'string' && hosp.photo.trim()) ||
    ''

  const logoUrl =
    (typeof hosp.logo_url === 'string' && hosp.logo_url.trim()) ||
    (typeof hosp.hospital_logo === 'string' && hosp.hospital_logo.trim()) ||
    ''

  const ratingNum = Number(hosp.rating_avg ?? hosp.rating ?? hosp.avg_rating ?? 0)
  const reviewsNum = Number(hosp.review_count ?? hosp.reviews_count ?? hosp.rating_count ?? hosp.total_reviews ?? 0)
  const doctorsNum = Number(hosp.doctors_count ?? hosp.doctor_count ?? 0)

  const url = sanitizeInternalPath(getHospitalUrl(hosp), '/hospitals')

  return {
    id,
    public_id: typeof hosp.public_id === 'string' ? hosp.public_id : '',
    slug: typeof hosp.slug === 'string' ? hosp.slug : '',
    name,
    hospital_type: typeof hosp.hospital_type === 'string' ? hosp.hospital_type : (typeof hosp.type === 'string' ? hosp.type : ''),
    address: typeof hosp.address === 'string' ? hosp.address : '',
    district: hosp.district && typeof hosp.district === 'object' ? { id: hosp.district.id, name: hosp.district.name, slug: hosp.district.slug } : null,
    upazila: hosp.upazila && typeof hosp.upazila === 'object' ? { id: hosp.upazila.id, name: hosp.upazila.name, slug: hosp.upazila.slug } : null,
    division: hosp.division && typeof hosp.division === 'object' ? { id: hosp.division.id, name: hosp.division.name } : null,
    latitude: hosp.latitude ?? null,
    longitude: hosp.longitude ?? null,
    banner_url: bannerUrl,
    photo_url: photoUrl,
    logo_url: logoUrl,
    rating_avg: Number.isFinite(ratingNum) && ratingNum > 0 ? Number(ratingNum.toFixed(1)) : 0,
    review_count: Number.isFinite(reviewsNum) && reviewsNum > 0 ? Math.floor(reviewsNum) : 0,
    doctors_count: Number.isFinite(doctorsNum) && doctorsNum > 0 ? Math.floor(doctorsNum) : 0,
    is_active: hosp.is_active !== false,
    top_10_hospital: hosp.top_10_hospital || null,
    url,
    viewed_at: Date.now(),
  }
}

function isValidStoredEntry(item) {
  return (
    item &&
    typeof item === 'object' &&
    typeof item.id === 'string' &&
    item.id.trim() !== '' &&
    typeof item.name === 'string'
  )
}

function broadcastSync() {
  if (typeof window === 'undefined') return
  try {
    window.dispatchEvent(new Event(SYNC_EVENT))
  } catch {
    // ignore event errors
  }
}

export function getRecentlyViewedHospitals() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(isValidStoredEntry)
      .slice(0, MAX_ITEMS)
      .map((item) => ({
        ...item,
        url: sanitizeInternalPath(item.url, '/hospitals'),
      }))
  } catch {
    return []
  }
}

export function addRecentlyViewedHospital(hospital) {
  if (typeof window === 'undefined') return []
  const snapshot = normalizeHospitalSnapshot(hospital)
  if (!snapshot) return getRecentlyViewedHospitals()

  try {
    const existing = getRecentlyViewedHospitals()
    const filtered = existing.filter((item) => {
      if (String(item.id) === String(snapshot.id)) return false
      if (snapshot.slug && item.slug && item.slug === snapshot.slug) return false
      return true
    })
    const updated = [snapshot, ...filtered].slice(0, MAX_ITEMS)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    broadcastSync()
    return updated
  } catch {
    return getRecentlyViewedHospitals()
  }
}

export function removeRecentlyViewedHospital(hospitalId) {
  if (typeof window === 'undefined' || hospitalId === null || hospitalId === undefined) return []
  try {
    const targetId = String(hospitalId)
    const updated = getRecentlyViewedHospitals().filter((item) => String(item.id) !== targetId)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    broadcastSync()
    return updated
  } catch {
    return getRecentlyViewedHospitals()
  }
}

export function clearRecentlyViewedHospitals() {
  if (typeof window === 'undefined') return []
  try {
    window.localStorage.removeItem(STORAGE_KEY)
    broadcastSync()
  } catch {
    // ignore storage errors
  }
  return []
}

export function useRecentlyViewedHospitals() {
  const [hospitals, setHospitals] = useState(() => getRecentlyViewedHospitals())

  useEffect(() => {
    const sync = () => setHospitals(getRecentlyViewedHospitals())
    const handleStorage = (e) => {
      if (!e || e.key === null || e.key === STORAGE_KEY) sync()
    }
    window.addEventListener(SYNC_EVENT, sync)
    window.addEventListener('storage', handleStorage)
    window.addEventListener('focus', sync)
    window.addEventListener('pageshow', sync)
    return () => {
      window.removeEventListener(SYNC_EVENT, sync)
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener('focus', sync)
      window.removeEventListener('pageshow', sync)
    }
  }, [])

  const addHospital = useCallback((hosp) => {
    const updated = addRecentlyViewedHospital(hosp)
    setHospitals(updated)
    return updated
  }, [])

  const removeHospital = useCallback((hospId) => {
    const updated = removeRecentlyViewedHospital(hospId)
    setHospitals(updated)
    return updated
  }, [])

  const clearAll = useCallback(() => {
    clearRecentlyViewedHospitals()
    setHospitals([])
  }, [])

  return {
    hospitals,
    count: hospitals.length,
    addHospital,
    removeHospital,
    clearAll,
  }
}

export default useRecentlyViewedHospitals
