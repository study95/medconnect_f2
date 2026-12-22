// src/utils/detailCache.js
// Lightweight sessionStorage cache (max 20 entries per entity) + idle JS chunk preloader
// for instant 0ms Doctor & Hospital detail page loads on mobile without extra API calls.

const MAX_ENTRIES = 20
const STORAGE_PREFIX = 'db_detail_cache_v1_'

function readStore(type) {
  if (typeof window === 'undefined' || !window.sessionStorage) return {}
  try {
    const raw = window.sessionStorage.getItem(STORAGE_PREFIX + type)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeStore(type, store) {
  if (typeof window === 'undefined' || !window.sessionStorage) return
  try {
    const keys = Object.keys(store)
    if (keys.length > MAX_ENTRIES) {
      keys
        .sort((a, b) => (store[a]?.ts || 0) - (store[b]?.ts || 0))
        .slice(0, keys.length - MAX_ENTRIES)
        .forEach((k) => delete store[k])
    }
    window.sessionStorage.setItem(STORAGE_PREFIX + type, JSON.stringify(store))
  } catch {
    // Ignore Safari private mode / quota errors silently
  }
}

export function getCachedDetail(type, identifiers = []) {
  const store = readStore(type)
  for (const id of identifiers) {
    if (!id) continue
    const entry = store[String(id)]
    if (entry?.data) return entry.data
  }
  return undefined
}

export function setCachedDetail(type, identifiers = [], data) {
  if (!data) return
  const store = readStore(type)
  const ts = Date.now()
  for (const id of identifiers) {
    if (!id) continue
    store[String(id)] = { ts, data }
  }
  writeStore(type, store)
}

let chunksPreloaded = false

/**
 * Preload DoctorDetailPage & HospitalDetailPage JS chunks while the browser is idle.
 * Respects Data Saver & slow 2G connections so mobile data is never wasted.
 */
export function scheduleDetailChunksPreload() {
  if (chunksPreloaded || typeof window === 'undefined') return
  const conn = navigator?.connection
  if (conn?.saveData || conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g') {
    return
  }

  chunksPreloaded = true
  const run = () => {
    import('../pages/DoctorDetailPage').catch(() => {})
    import('../pages/HospitalDetailPage').catch(() => {})
  }

  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 3000 })
  } else {
    window.setTimeout(run, 1500)
  }
}
