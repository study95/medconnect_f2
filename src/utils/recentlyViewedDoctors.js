import { useState, useEffect, useCallback } from 'react'
import { getDoctorUrl, getBookingUrl } from './identifierHelper'

const STORAGE_KEY = 'doctorbooklet_recently_viewed_doctors_v1'
const SYNC_EVENT = 'recently-viewed-doctors-sync'
const MAX_ITEMS = 15

const EN_TO_BN = {
  '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
  '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯',
}

function toBnDigits(val) {
  return String(val ?? '').replace(/\d/g, (d) => EN_TO_BN[d] ?? d)
}

function sanitizeInternalPath(path, fallback) {
  if (typeof path !== 'string') return fallback
  const trimmed = path.trim()
  // Only allow safe internal paths (prevent javascript: or protocol-relative external redirects)
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback
  return trimmed
}

function extractSpecialtyLabel(doc) {
  if (!doc) return 'বিশেষজ্ঞ ডাক্তার'
  if (doc.specialty && typeof doc.specialty === 'object') {
    const label = doc.specialty.name_bn || doc.specialty.bangla_name || doc.specialty.name || doc.specialty.title_bn || doc.specialty.title
    if (typeof label === 'string' && label.trim()) return label.trim()
  }
  const direct = doc.specialty_bn || doc.specialty_name || (typeof doc.specialty === 'string' ? doc.specialty : '') || doc.department
  if (typeof direct === 'string' && direct.trim()) return direct.trim()
  return 'বিশেষজ্ঞ ডাক্তার'
}

function extractHospitalLabel(doc) {
  if (!doc) return ''
  const hospitalName =
    doc.hospitals?.[0]?.name_bn ||
    doc.hospitals?.[0]?.name ||
    doc.hospital?.name_bn ||
    doc.hospital?.name ||
    doc.hospital_name ||
    doc.workplace_bn ||
    doc.workplace ||
    doc.working_in ||
    ''
  const districtName =
    doc.district?.bangla_name ||
    doc.district?.name_bn ||
    doc.district?.name ||
    doc.city ||
    ''

  const cleanHosp = typeof hospitalName === 'string' ? hospitalName.trim() : ''
  const cleanDist = typeof districtName === 'string' ? districtName.trim() : ''

  if (cleanHosp && cleanDist && !cleanHosp.toLowerCase().includes(cleanDist.toLowerCase())) {
    return `${cleanHosp}, ${cleanDist}`
  }
  return cleanHosp || cleanDist || 'বাংলাদেশ'
}

function normalizeDoctorSnapshot(doc) {
  if (!doc || typeof doc !== 'object') return null
  const rawId = doc.id ?? doc.public_id ?? doc.slug
  if (rawId === null || rawId === undefined || String(rawId).trim() === '') return null

  const id = String(rawId).trim()
  const nameBn = typeof doc.name_bn === 'string' ? doc.name_bn.trim() : ''
  const nameEn = typeof doc.name === 'string' ? doc.name.trim() : (typeof doc.doctor_name === 'string' ? doc.doctor_name.trim() : '')
  const displayName = nameEn || nameBn || 'Specialist Doctor'

  const photo =
    (typeof doc.photo === 'string' && doc.photo.trim()) ||
    (typeof doc.photo_url === 'string' && doc.photo_url.trim()) ||
    (typeof doc.image === 'string' && doc.image.trim()) ||
    (typeof doc.avatar === 'string' && doc.avatar.trim()) ||
    (typeof doc.profile_image === 'string' && doc.profile_image.trim()) ||
    ''

  const ratingNum = Number(doc.rating_avg ?? doc.rating ?? doc.avg_rating ?? 0)
  const reviewsNum = Number(doc.review_count ?? doc.reviews_count ?? doc.rating_count ?? doc.total_reviews ?? 0)

  const url = sanitizeInternalPath(getDoctorUrl(doc), '/doctors')
  const bookingUrl = sanitizeInternalPath(getBookingUrl(doc), '/book-appointment')

  return {
    id,
    public_id: typeof doc.public_id === 'string' ? doc.public_id : '',
    slug: typeof doc.slug === 'string' ? doc.slug : '',
    name: nameEn || displayName,
    name_bn: nameBn || displayName,
    photo,
    specialty: extractSpecialtyLabel(doc),
    hospital: extractHospitalLabel(doc),
    rating: Number.isFinite(ratingNum) && ratingNum > 0 ? Number(ratingNum.toFixed(1)) : 0,
    reviews_count: Number.isFinite(reviewsNum) && reviewsNum > 0 ? Math.floor(reviewsNum) : 0,
    url,
    booking_url: bookingUrl,
    viewed_at: Date.now(),
  }
}

function isValidStoredEntry(item) {
  return (
    item &&
    typeof item === 'object' &&
    typeof item.id === 'string' &&
    item.id.trim() !== '' &&
    typeof (item.name_bn || item.name) === 'string'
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

/**
 * Safely read recently viewed doctors from localStorage.
 */
export function getRecentlyViewedDoctors() {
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
        url: sanitizeInternalPath(item.url, '/doctors'),
        booking_url: sanitizeInternalPath(item.booking_url, '/book-appointment'),
      }))
  } catch {
    return []
  }
}

/**
 * Record a viewed doctor profile (deduplicated, newest first, capped at MAX_ITEMS).
 */
export function addRecentlyViewedDoctor(doctor) {
  if (typeof window === 'undefined') return []
  const snapshot = normalizeDoctorSnapshot(doctor)
  if (!snapshot) return getRecentlyViewedDoctors()

  try {
    const existing = getRecentlyViewedDoctors()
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
    // Private mode / quota exceeded — degrade gracefully without crashing UI
    return getRecentlyViewedDoctors()
  }
}

/**
 * Remove a single doctor from the recently viewed list.
 */
export function removeRecentlyViewedDoctor(doctorId) {
  if (typeof window === 'undefined' || doctorId === null || doctorId === undefined) return []
  try {
    const targetId = String(doctorId)
    const updated = getRecentlyViewedDoctors().filter((item) => String(item.id) !== targetId)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    broadcastSync()
    return updated
  } catch {
    return getRecentlyViewedDoctors()
  }
}

/**
 * Clear all recently viewed doctors from localStorage.
 */
export function clearRecentlyViewedDoctors() {
  if (typeof window === 'undefined') return []
  try {
    window.localStorage.removeItem(STORAGE_KEY)
    broadcastSync()
  } catch {
    // ignore storage errors
  }
  return []
}

/**
 * Human-readable Bengali relative timestamp for a viewed_at ms value.
 */
export function formatRelativeViewedTimeBn(timestamp) {
  const ts = Number(timestamp)
  if (!Number.isFinite(ts) || ts <= 0) return ''
  const diffMs = Math.max(0, Date.now() - ts)
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 1) return 'এইমাত্র দেখেছেন'
  if (diffMin < 60) return `${toBnDigits(diffMin)} মিনিট আগে`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${toBnDigits(diffHr)} ঘণ্টা আগে`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay === 1) return 'গতকাল দেখেছেন'
  if (diffDay < 30) return `${toBnDigits(diffDay)} দিন আগে`
  return 'আগে দেখেছেন'
}

/**
 * Reactive hook for components displaying recently viewed doctors.
 */
export function useRecentlyViewedDoctors() {
  const [doctors, setDoctors] = useState(() => getRecentlyViewedDoctors())

  useEffect(() => {
    const sync = () => setDoctors(getRecentlyViewedDoctors())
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

  const addDoctor = useCallback((doc) => {
    const updated = addRecentlyViewedDoctor(doc)
    setDoctors(updated)
    return updated
  }, [])

  const removeDoctor = useCallback((docId) => {
    const updated = removeRecentlyViewedDoctor(docId)
    setDoctors(updated)
    return updated
  }, [])

  const clearAll = useCallback(() => {
    clearRecentlyViewedDoctors()
    setDoctors([])
  }, [])

  return {
    doctors,
    count: doctors.length,
    addDoctor,
    removeDoctor,
    clearAll,
  }
}

export default useRecentlyViewedDoctors
