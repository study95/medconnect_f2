// AuthContext.jsx — Updated with dual patient/doctor auth flows and role-based helpers
// Every component can call useAuth() to check user role

import { createContext, useContext, useState, useEffect } from 'react'
import { loginApi, logoutApi, logoutAllApi, registerApi, patientLoginApi, doctorLoginApi, patientRegisterApi, doctorRegisterApi, hospitalLoginApi, hospitalRegisterApi } from '../api/authApi'
import axiosInstance from '../api/axiosInstance'
import { getErrorMessage } from '../utils/errorHelper'
import { toast } from 'react-hot-toast'
import { subscribeToUserChannel, subscribeToPublicDirectory, disconnectEcho, isWebSocketConnected, onConnectionStateChange } from '../utils/echoService'
import { queryClient } from '../lib/queryClient'
import { invalidateDoctors, invalidateHospitals } from '../lib/cacheInvalidation'
import { clearPersistedCache } from '../lib/cachePersister'
import useIdleTimeout, { getRoleIdleTimeoutMs } from '../hooks/useIdleTimeout'
import { useRuntimeConfig } from '../utils/runtimeConfig'
import IdleWarningModal from '../components/auth/IdleWarningModal'
import SudoVerifyModal from '../components/auth/SudoVerifyModal'

const TRUSTED_DEVICE_MAP_KEY = 'medconnect_trusted_devices_v1'

function normalizeTrustedIdentifier(value) {
  if (!value) return ''
  const raw = String(value).trim().toLowerCase()
  if (!raw) return ''
  if (raw.includes('@')) return raw
  const digits = raw.replace(/\D/g, '')
  if (digits.length === 13 && digits.startsWith('880')) return digits.slice(2)
  if (digits.length === 10 && digits.startsWith('1')) return `0${digits}`
  return digits || raw
}

function readTrustedDeviceMap() {
  try {
    const parsed = JSON.parse(localStorage.getItem(TRUSTED_DEVICE_MAP_KEY) || '{}')
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

function saveTrustedDeviceToken(token, userData = null) {
  if (!token) return
  try {
    const map = readTrustedDeviceMap()
    const keys = [
      normalizeTrustedIdentifier(userData?.email),
      normalizeTrustedIdentifier(userData?.phone),
    ].filter(Boolean)
    keys.forEach((k) => {
      map[k] = token
    })
    if (keys.length > 0) {
      localStorage.setItem(TRUSTED_DEVICE_MAP_KEY, JSON.stringify(map))
    }
    localStorage.setItem('doctor_trusted_device_token', token)
    localStorage.setItem('hospital_trusted_device_token', token)
    localStorage.setItem('provider_trusted_device_token', token)
  } catch {}
}

function getTrustedDeviceTokenForIdentifier(identifier) {
  try {
    const norm = normalizeTrustedIdentifier(identifier)
    if (norm) {
      const map = readTrustedDeviceMap()
      if (map[norm]) return map[norm]
    }
    return (
      localStorage.getItem('doctor_trusted_device_token') ||
      localStorage.getItem('hospital_trusted_device_token') ||
      localStorage.getItem('provider_trusted_device_token') ||
      null
    )
  } catch {
    return null
  }
}

function clearProviderTrustedDeviceTokens() {
  try {
    localStorage.removeItem(TRUSTED_DEVICE_MAP_KEY)
    localStorage.removeItem('provider_trusted_device_token')
    localStorage.removeItem('doctor_trusted_device_token')
    localStorage.removeItem('hospital_trusted_device_token')
  } catch {}
}

/**
 * Purge all client-side session, draft, WebSocket, and TanStack Query caches.
 * Prevents cross-tenant data leakage when switching between Admin, Doctor,
 * Hospital, and Patient accounts in the same browser.
 * Preserves Doctor/Hospital trusted device tokens across normal/idle logout so
 * "Don't ask again on this device (30 days)" works; always purges admin bypass tokens,
 * and purges all trusted device tokens on Logout All.
 */
function purgeClientSessionState({ preserveIdleReturn = false, clearTrustedDevices = false } = {}) {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  localStorage.removeItem('userType')
  localStorage.removeItem('medconnect_last_active_at')
  localStorage.removeItem('admin_trusted_device_token')
  if (clearTrustedDevices) {
    clearProviderTrustedDeviceTokens()
  }

  try {
    const keysToRemove = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (
        key &&
        (key.startsWith('dr_rx_draft_') ||
          key.startsWith('dr_notes_') ||
          key.startsWith('doctor_advice_notes_') ||
          key.startsWith('doctor_onboard_draft_') ||
          key.startsWith('hospital_onboard_draft_') ||
          key.startsWith('agent_onboard_draft_'))
      ) {
        keysToRemove.push(key)
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k))
  } catch {}

  try {
    const savedReturn = preserveIdleReturn ? sessionStorage.getItem('post_idle_return_url') : null
    sessionStorage.clear()
    if (savedReturn) {
      sessionStorage.setItem('post_idle_return_url', savedReturn)
    }
  } catch {}

  try {
    queryClient.clear()
    clearPersistedCache()
  } catch {}

  try {
    disconnectEcho()
  } catch {}
}

let sharedAuthChannel = null
function getAuthSyncChannel() {
  if (typeof BroadcastChannel === 'undefined') return null
  if (!sharedAuthChannel) {
    try {
      sharedAuthChannel = new BroadcastChannel('medconnect_auth_sync')
    } catch {
      return null
    }
  }
  return sharedAuthChannel
}

function postAuthSync(payload) {
  try {
    getAuthSyncChannel()?.postMessage(payload)
  } catch {}
}

// Singleton pattern for AuthContext to prevent duplicate instances during HMR or module resolution mismatches
if (!window.__AuthContext) {
  window.__AuthContext = createContext(null)
}
export const AuthContext = window.__AuthContext

export function AuthProvider({ children }) {
  // Synchronous session hydration for instant 0ms mount (eliminates blank spinner/guest mismatch on reload)
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('user')
      return savedUser ? JSON.parse(savedUser) : null
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(() => {
    const savedUser = localStorage.getItem('user')
    return !savedUser
  })
  const [userType, setUserType] = useState(() => {
    return localStorage.getItem('userType') || null
  })

  // On app start: purge any legacy localStorage bearer token and verify HttpOnly session cookie via /me
  useEffect(() => {
    localStorage.removeItem('token')
    const savedUser = localStorage.getItem('user')
    const savedUserType = localStorage.getItem('userType')
    
    const init = async () => {
      if (savedUser) {
        try {
          const parsed = JSON.parse(savedUser)
          setUser(parsed)
          setUserType(savedUserType || null)
          setLoading(false)

          // Check if session timed out while browser was closed / tab was away
          const lastActiveStr = localStorage.getItem('medconnect_last_active_at')
          const lastActive = lastActiveStr ? parseInt(lastActiveStr, 10) : 0
          const idleLimit = getRoleIdleTimeoutMs(savedUserType, false, false, false)
          if (lastActive && (Date.now() - lastActive) > idleLimit) {
            window.__sessionIdleExpired = true
          }

          fetchCurrentUser()
        } catch (e) {
          console.error("Auth init error:", e)
          purgeClientSessionState()
          setUser(null)
          setUserType(null)
          setLoading(false)
        }
      } else {
        setLoading(false)
      }
    }

    init()

    const clearLocalSession = () => {
      purgeClientSessionState()
      setUser(null)
      setUserType(null)
    }

    const syncSessionFromBroadcast = (userData, resolvedType) => {
      if (!userData) return
      setUser((prev) => {
        if (prev?.id && String(prev.id) !== String(userData.id)) {
          try {
            queryClient.clear()
            disconnectEcho()
          } catch {}
        }
        return userData
      })
      setUserType(resolvedType || null)
    }

    const handleAuthExpired = () => {
      purgeClientSessionState({ preserveIdleReturn: true })
      setUser(null)
      setUserType(null)
      postAuthSync({ type: 'LOGOUT' })
    }

    // Multi-tab auth sync via persistent BroadcastChannel
    const authChannel = getAuthSyncChannel()
    const handleChannelMessage = (event) => {
      if (event?.data?.type === 'LOGOUT') {
        clearLocalSession()
      } else if (event?.data?.type === 'LOGIN') {
        syncSessionFromBroadcast(event.data.user, event.data.userType)
      }
    }
    if (authChannel) {
      authChannel.addEventListener('message', handleChannelMessage)
    }

    // Fallback multi-tab sync via localStorage 'storage' event (watches non-sensitive 'user' hydration key)
    const handleStorageChange = (e) => {
      if (e.key === 'user') {
        if (!e.newValue) {
          clearLocalSession()
        } else {
          try {
            const parsedUser = JSON.parse(e.newValue)
            const storedType = localStorage.getItem('userType') || null
            syncSessionFromBroadcast(parsedUser, storedType)
          } catch {}
        }
      }
    }

    // Guard against browser back-forward cache (bfcache) showing stale authenticated UI after logout
    const handlePageShow = (e) => {
      if (e.persisted && !localStorage.getItem('user')) {
        clearLocalSession()
      }
    }

    window.addEventListener('auth-expired', handleAuthExpired)
    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('pageshow', handlePageShow)
    return () => {
      window.removeEventListener('auth-expired', handleAuthExpired)
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('pageshow', handlePageShow)
      if (authChannel) {
        authChannel.removeEventListener('message', handleChannelMessage)
      }
    }
  }, [])

  const fetchCurrentUser = async (isBackgroundPoll = false) => {
    try {
      const response = await axiosInstance.get(
        '/me',
        isBackgroundPoll ? { headers: { 'X-Background-Poll': 'true' } } : undefined
      )
      if (response.data?.success) {
        const userData = response.data.user
        const rolesList = Array.isArray(userData.roles) 
          ? userData.roles.map(r => typeof r === 'object' ? (r.name || '') : String(r)).map(s => s.toLowerCase())
          : (userData.role ? [String(userData.role).toLowerCase()] : ['user'])
        const resolvedType = rolesList.includes('admin') || rolesList.includes('super-admin') ? 'admin' 
          : rolesList.includes('doctor') ? 'doctor' 
          : (rolesList.includes('manager') || rolesList.includes('hospital')) ? 'hospital' 
          : (rolesList.includes('agent') || userData?.registration_type === 'agent' || Boolean(userData?.agent)) ? 'agent'
          : (userData?.registration_type === 'doctor' ? 'doctor' : userData?.registration_type === 'hospital' ? 'hospital' : 'user')

        setUser((prevUser) => {
          if (prevUser && prevUser.id === userData.id) {
            const prevDocActive = prevUser.doctor?.is_active
            const newDocActive = userData.doctor?.is_active
            if (prevDocActive !== undefined && newDocActive !== undefined && prevDocActive !== newDocActive) {
              invalidateDoctors(queryClient, { doctorId: userData?.doctor?.id, includeChambers: true })
              queryClient.invalidateQueries({ queryKey: ['doctor', 'my-profile'] })
              queryClient.invalidateQueries({ queryKey: ['doctor', 'dashboard'] })
              window.dispatchEvent(new CustomEvent('profile-status-updated', { detail: { is_active: newDocActive, doctor_id: userData?.doctor?.id, role: resolvedType } }))
            }
          }
          return userData
        })

        setUserType(resolvedType)
        localStorage.setItem('user', JSON.stringify(userData))
        localStorage.setItem('userType', resolvedType)
      }
    } catch (err) {
      if (err.response?.status === 401 || (err.response?.status === 403 && err.response?.data?.code === 'ACCOUNT_BLOCKED')) {
        console.warn('Session unauthorized or blocked. Clearing session.')
        logout()
        return
      }
      if (err.response?.status >= 500) {
        console.warn('Backend server error on /me. Keeping current session alive.', err)
      }
    }
  }

  // Reverb WebSocket-First Sync with Throttled Focus & Disconnected Fallback Polling
  useEffect(() => {
    if (!user?.id) return

    let lastFocusFetch = 0
    const handleFocus = () => {
      const now = Date.now()
      if (now - lastFocusFetch >= 60000 && document.visibilityState === 'visible') {
        lastFocusFetch = now
        fetchCurrentUser(true)
      }
    }
    window.addEventListener('focus', handleFocus)

    let interval = null
    const syncPollingMode = (connected) => {
      if (interval) {
        clearInterval(interval)
        interval = null
      }
      // Only poll /me (every 60s) when Reverb WebSocket is disconnected
      if (!connected) {
        interval = setInterval(() => {
          if (document.visibilityState === 'visible') {
            fetchCurrentUser(true)
          }
        }, 60000)
      }
    }

    syncPollingMode(isWebSocketConnected())
    const unsubConn = onConnectionStateChange((state) => {
      syncPollingMode(state === 'connected')
    })

    return () => {
      window.removeEventListener('focus', handleFocus)
      unsubConn()
      if (interval) clearInterval(interval)
    }
  }, [user?.id])

  // Live Status Synchronization (WebSockets via Reverb & Laravel Echo)
  useEffect(() => {
    // 1. Subscribe to Public Directory Channel (Updates cached directory lists for everyone live)
    const unsubPublic = subscribeToPublicDirectory(
      (e) => {
        invalidateDoctors(queryClient, { doctorId: e.doctor_id, includeChambers: true })
        queryClient.invalidateQueries({ queryKey: ['doctors-infinite'] })
        queryClient.invalidateQueries({ queryKey: ['doctors'] })
        window.dispatchEvent(new CustomEvent('directory-doctor-updated', { detail: e }))
      },
      (e) => {
        invalidateHospitals(queryClient, { hospitalId: e.hospital_id, includeChambers: true })
        queryClient.invalidateQueries({ queryKey: ['hospitals-infinite'] })
        queryClient.invalidateQueries({ queryKey: ['hospitals'] })
        window.dispatchEvent(new CustomEvent('directory-hospital-updated', { detail: e }))
      }
    )

    // 2. Subscribe to Private User Channel (Only if user is logged in)
    let unsubUser = null
    if (user?.id) {
      unsubUser = subscribeToUserChannel(
        user.id,
        (e) => {
          fetchCurrentUser()
          invalidateDoctors(queryClient, { doctorId: e.doctor_id, includeChambers: true })
          queryClient.invalidateQueries({ queryKey: ['doctor', 'my-profile'] })
          queryClient.invalidateQueries({ queryKey: ['doctor', 'dashboard'] })
          window.dispatchEvent(new CustomEvent('profile-status-updated', { detail: e }))

          if (e.is_active) {
            toast.success(e.message || 'আপনার ডাক্তার প্রোফাইলটি সক্রিয় করা হয়েছে এবং ১৪ দিনের ফ্রি ট্রায়াল চালু হয়েছে!', { duration: 6000, id: `doc-active-${e.doctor_id}` })
          } else {
            toast.error(e.message || 'আপনার ডাক্তার প্রোফাইলটি নিষ্ক্রিয় করা হয়েছে।', { duration: 6000, id: `doc-inactive-${e.doctor_id}` })
          }
        },
        (e) => {
          fetchCurrentUser()
          invalidateHospitals(queryClient, { hospitalId: e.hospital_id, includeChambers: true })
          queryClient.invalidateQueries({ queryKey: ['hospital', 'billing', 'overview'] })
          queryClient.invalidateQueries({ queryKey: ['hospital', 'subscription'] })
          window.dispatchEvent(new CustomEvent('profile-status-updated', { detail: e }))

          if (e.is_active) {
            toast.success(e.message || 'আপনার হাসপাতাল প্রোফাইলটি সক্রিয় করা হয়েছে এবং ১৪ দিনের ফ্রি ট্রায়াল চালু হয়েছে!', { duration: 6000, id: `hosp-active-${e.hospital_id}` })
          } else {
            toast.error(e.message || 'আপনার হাসপাতাল প্রোফাইলটি নিষ্ক্রিয় করা হয়েছে।', { duration: 6000, id: `hosp-inactive-${e.hospital_id}` })
          }
        },
        (e) => {
          toast.error(e?.message || 'নিরাপত্তা বা অ্যাকাউন্ট পরিবর্তনের কারণে আপনার সেশনটি বন্ধ করা হয়েছে।', {
            duration: 6000,
            id: 'force-logout-ws',
          })
          logout()
        },
        (notif) => {
          // Instant real-time notification push from Reverb
          queryClient.invalidateQueries({ queryKey: ['notifications'] })
          queryClient.invalidateQueries({ queryKey: ['dashboard', 'stats'] })
          window.dispatchEvent(new CustomEvent('notification-received', { detail: notif }))
          try {
            localStorage.setItem('notif-sync-broadcast', String(Date.now()))
          } catch {}

          const title = notif?.title || 'নতুন নোটিফিকেশন'
          const toastId = notif?.id ? `ws-notif-${notif.id}` : `ws-notif-${Date.now()}`
          if (notif?.priority === 'critical' || notif?.type === 'error') {
            toast.error(title, { duration: 6000, id: toastId })
          } else {
            toast.success(title, { duration: 4500, id: toastId, icon: '🔔' })
          }
        }
      )
    }

    return () => {
      if (typeof unsubPublic === 'function') unsubPublic()
      if (typeof unsubUser === 'function') unsubUser()
    }
  }, [user?.id])

  const storeAuth = (_token, userData, type = null) => {
    // If switching between different user accounts in the same browser tab,
    // immediately purge the previous account's TanStack Query cache & WebSocket channels.
    try {
      const prevRaw = localStorage.getItem('user')
      const prevUser = prevRaw ? JSON.parse(prevRaw) : null
      if (prevUser?.id && String(prevUser.id) !== String(userData?.id)) {
        queryClient.clear()
        disconnectEcho()
      }
    } catch {}

    // HttpOnly Cookie Auth: NEVER persist raw bearer tokens in localStorage
    localStorage.removeItem('token')
    localStorage.setItem('user', JSON.stringify(userData))
    const rolesList = Array.isArray(userData?.roles) 
      ? userData.roles.map(r => typeof r === 'object' ? (r.name || '') : String(r)).map(s => s.toLowerCase())
      : (userData?.role ? [String(userData.role).toLowerCase()] : [])
    const resolvedType = rolesList.includes('admin') || rolesList.includes('super-admin') ? 'admin' 
      : rolesList.includes('doctor') ? 'doctor' 
      : (rolesList.includes('manager') || rolesList.includes('hospital')) ? 'hospital' 
      : (rolesList.includes('agent') || userData?.registration_type === 'agent' || Boolean(userData?.agent) || type === 'agent') ? 'agent'
      : (userData?.registration_type === 'doctor' ? 'doctor' : userData?.registration_type === 'hospital' ? 'hospital' : (type || 'user'))
    localStorage.setItem('userType', resolvedType)
    localStorage.setItem('medconnect_last_active_at', String(Date.now()))
    if (typeof window !== 'undefined') {
      window.__sessionIdleExpired = false
    }
    setUser(userData)
    setUserType(resolvedType)
    postAuthSync({ type: 'LOGIN', user: userData, userType: resolvedType })
  }

  const login = async (email, password, role = null, extraParams = {}) => {
    try {
      const deviceToken = getTrustedDeviceTokenForIdentifier(email)
      const response = await loginApi({ 
        email, 
        identifier: email, 
        password, 
        role, 
        type: role,
        device_token: deviceToken,
        ...extraParams
      })

      // If backend triggers 2FA (Google Authenticator TOTP or SMS OTP)
      if (response.data?.requires_2fa) {
        return {
          success: false,
          requires_2fa: true,
          method: response.data.method || 'sms',
          role: response.data.role || role,
          session_key: response.data.session_key,
          masked_mobile: response.data.masked_mobile,
          otp_pending: Boolean(response.data.otp_pending),
          cooldown_seconds: Number(response.data.cooldown_seconds || 0),
          daily_used: response.data.daily_used ?? null,
          daily_limit: response.data.daily_limit ?? null,
          daily_remaining: response.data.daily_remaining ?? null,
          message: response.data.message
        }
      }

      const { token, user: userData } = response.data
      storeAuth(token, userData)
      return { success: true, user: userData }
    } catch (error) {
      const message = getErrorMessage(error, 'লগইন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।')
      return { success: false, message }
    }
  }

  const verifyDoctor2Fa = async ({ session_key, otp, code, trust_device = false }) => {
    try {
      const deviceName = typeof navigator !== 'undefined' && navigator.userAgent 
        ? (navigator.userAgent.includes('Windows') ? 'Windows PC' : navigator.userAgent.includes('Mac') ? 'Mac' : 'Mobile Browser') 
        : 'Web Browser'

      const inputVal = code || otp
      const response = await axiosInstance.post('/doctor-verify-2fa', {
        session_key,
        otp: inputVal,
        code: inputVal,
        trust_device,
        device_name: deviceName
      })

      if (response.data?.success) {
        const { token, user: userData, trusted_device_token } = response.data
        if (trusted_device_token) {
          saveTrustedDeviceToken(trusted_device_token, userData)
        }
        storeAuth(token, userData)
        return { success: true, user: userData }
      }
      return { success: false, message: response.data?.message || 'যাচাইকরণ ব্যর্থ হয়েছে।' }
    } catch (error) {
      const message = getErrorMessage(error, 'ভুল সিকিউরিটি কোড! সঠিক কোডটি দিন।')
      return { success: false, message }
    }
  }

  const resendDoctor2Fa = async ({ session_key }) => {
    try {
      const response = await axiosInstance.post('/doctor-resend-2fa', {
        session_key,
      })

      if (response.data?.success) {
        return {
          success: true,
          otp_pending: Boolean(response.data.otp_pending),
          cooldown_seconds: Number(response.data.cooldown_seconds || 60),
          daily_used: response.data.daily_used ?? null,
          daily_limit: response.data.daily_limit ?? null,
          daily_remaining: response.data.daily_remaining ?? null,
          message: response.data.message || 'আপনার মোবাইলে নতুন ৬-সংখ্যার ওটিপি পাঠানো হয়েছে।'
        }
      }
      return {
        success: false,
        cooldown_seconds: Number(response.data?.cooldown_seconds || 0),
        session_expired: Boolean(response.data?.session_expired),
        message: response.data?.message || 'ওটিপি পুনরায় পাঠানো সম্ভব হয়নি।'
      }
    } catch (error) {
      const errData = error?.response?.data || {}
      const message = getErrorMessage(error, 'ওটিপি পুনরায় পাঠানো সম্ভব হয়নি। আবার চেষ্টা করুন।')
      return {
        success: false,
        cooldown_seconds: Number(errData.cooldown_seconds || errData.retry_after_seconds || 0),
        session_expired: Boolean(errData.session_expired),
        message
      }
    }
  }

  const loginAsPatient = async (identifier, password, extraParams = {}) => {
    return login(identifier, password, 'patient', extraParams)
  }

  const loginAsDoctor = async (identifier, password, extraParams = {}) => {
    return login(identifier, password, 'doctor', extraParams)
  }

  const loginAsHospital = async (identifier, password, extraParams = {}) => {
    return login(identifier, password, 'hospital', extraParams)
  }

  const loginAsAgent = async (identifier, password, extraParams = {}) => {
    return login(identifier, password, 'agent', extraParams)
  }

  const register = async (name, email, password) => {
    try {
      const response = await registerApi({ name, email, password, role: 'patient' })
      if (response.data?.user || response.data?.token) {
        const { token, user: userData } = response.data
        storeAuth(token, userData)
      }
      return { success: true }
    } catch (error) {
      const message = getErrorMessage(error, 'রেজিস্ট্রেশন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।')
      return { success: false, message }
    }
  }

  const registerPatient = async (formData) => {
    try {
      if (formData instanceof FormData) {
        formData.append('role', 'patient')
        formData.append('type', 'patient')
      } else {
        formData.role = 'patient'
        formData.type = 'patient'
      }
      
      const response = await patientRegisterApi(formData)
      if (response.data?.user || response.data?.token) {
        const { token, user: userData } = response.data
        storeAuth(token, userData, 'patient')
      }
      return { success: true, data: response.data }
    } catch (error) {
      const message = getErrorMessage(error, 'রেজিস্ট্রেশন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।')
      const errors = error.response?.data?.errors || {}
      return { 
        success: false, 
        message, 
        errors, 
        is_otp_expired: error.response?.data?.is_otp_expired || false,
        status: error.response?.status 
      }
    }
  }

  const registerDoctor = async (formData) => {
    try {
      if (formData instanceof FormData) {
        formData.append('role', 'doctor')
        formData.append('type', 'doctor')
      } else {
        formData.role = 'doctor'
        formData.type = 'doctor'
      }
 
      const response = await doctorRegisterApi(formData)
      if (response.data?.user || response.data?.token) {
        const { token, user: userData } = response.data
        storeAuth(token, userData, 'user')
      }
      return { success: true, data: response.data }
    } catch (error) {
      const message = getErrorMessage(error, 'রেজিস্ট্রেশন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।')
      const errors = error.response?.data?.errors || {}
      return { 
        success: false, 
        message, 
        errors, 
        is_otp_expired: error.response?.data?.is_otp_expired || false,
        status: error.response?.status 
      }
    }
  }

  const registerHospital = async (formData) => {
    try {
      if (formData instanceof FormData) {
        formData.append('role', 'hospital')
        formData.append('type', 'hospital')
      } else {
        formData.role = 'hospital'
        formData.type = 'hospital'
      }
 
      const response = await hospitalRegisterApi(formData)
      if (response.data?.user || response.data?.token) {
        const { token, user: userData } = response.data
        storeAuth(token, userData, 'user')
      }
      return { success: true, data: response.data }
    } catch (error) {
      const message = getErrorMessage(error, 'রেজিস্ট্রেশন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।')
      const errors = error.response?.data?.errors || {}
      return { 
        success: false, 
        message, 
        errors, 
        is_otp_expired: error.response?.data?.is_otp_expired || false,
        status: error.response?.status 
      }
    }
  }

  const performLogout = async (apiCall = logoutApi, { clearTrustedDevices = false } = {}) => {
    const hadSession = Boolean(localStorage.getItem('user') || user)
    purgeClientSessionState({ clearTrustedDevices })
    setUser(null)
    setUserType(null)
    postAuthSync({ type: 'LOGOUT' })

    if (hadSession) {
      try {
        await apiCall()
      } catch {
        // Ignore network errors so client logout always succeeds immediately
      }
    }
  }

  const logout = () => performLogout(logoutApi)
  const logoutAll = () => performLogout(logoutAllApi, { clearTrustedDevices: true })

  const isLoggedIn = !!user

  const getRoles = () => {
    if (!user) return []
    
    let roles = []
    const rawRoles = user.roles || user.role
    
    if (Array.isArray(rawRoles)) {
      roles = rawRoles
    } else if (rawRoles) {
      roles = [rawRoles]
    }
    
    return roles.map(r => {
      if (typeof r === 'object' && r !== null) {
        return String(r.name || r.role || '').toLowerCase()
      }
      return String(r).toLowerCase()
    }).filter(Boolean)
  }

  const hasRole = (role) => getRoles().includes(role.toLowerCase())
  
  const isSuperAdmin = hasRole('super-admin');

  const isAdmin = 
    isSuperAdmin || hasRole('admin') || user?.role_id === 1;
    
  const isDoctor = 
    !isAdmin && (hasRole('doctor') || user?.role_id === 2 || String(user?.role_id) === 'doctor' || 
    Boolean(user?.is_doctor) || Boolean(user?.isDoctor));
    
  const isManager = 
    !isAdmin && !isDoctor && (hasRole('manager') || hasRole('hospital') || user?.role_id === 3 || String(user?.role_id) === 'manager' || String(user?.role_id) === 'hospital' ||
    Boolean(user?.is_manager) || Boolean(user?.isManager));

  // Determine pending verification status for Doctor or Hospital applicant
  const isPendingDoctor = 
    !isAdmin && !isDoctor && (
      user?.registration_type === 'doctor' ||
      (Boolean(user?.doctor) && user?.doctor?.is_active === false)
    );

  const isPendingHospital = 
    !isAdmin && !isManager && (
      user?.registration_type === 'hospital' ||
      (Boolean(user?.hospital) && user?.hospital?.is_active === false)
    );

  const isPendingVerification = isPendingDoctor || isPendingHospital;

  const isAgent = hasRole('agent') || Boolean(user?.agent);

  const isPatient = !isAdmin && !isDoctor && !isManager && !isAgent && !isPendingVerification;
    
  const isStaff = isAdmin || isDoctor || isManager;

  const hasPermission = (permissionName) => {
    if (isAdmin) return true;
    if (!user) return false;
    
    const permissions = user.permissions || [];
    if (Array.isArray(permissions)) {
      const perms = permissions.map(p => typeof p === 'object' ? p.name : p);
      if (perms.includes(permissionName)) return true;
    }

    return false;
  }

  const isDoctorOnly = isDoctor && !isAdmin && !isManager

  const value = {
    user,
    userType,
    isLoggedIn,
    loading,
    storeAuth,
    login,
    verifyDoctor2Fa,
    resendDoctor2Fa,
    loginAsPatient,
    loginAsDoctor,
    loginAsHospital,
    loginAsAgent,
    register,
    registerPatient,
    registerDoctor,
    registerHospital,
    logout,
    logoutAll,
    fetchCurrentUser,
    hasRole,
    hasPermission,
    isSuperAdmin,
    isAdmin,
    isDoctor,
    isDoctorOnly,
    isPendingDoctor,
    isPendingHospital,
    isPendingVerification,
    isPatient,
    isManager,
    isStaff,
    isAgent,
    getRoles,
  }

  const runtimeConfig = useRuntimeConfig()
  const idleTimeoutMs = getRoleIdleTimeoutMs(
    userType,
    isAdmin,
    isStaff,
    isAgent,
    runtimeConfig?.idle_timeouts_minutes
  )
  const { showWarning, remainingSeconds, stayLoggedIn } = useIdleTimeout({
    enabled: !!user?.id,
    timeoutMs: idleTimeoutMs,
    onTimeout: () => {
      const wasAdmin = isAdmin
      let savedReturnPath = null
      if (typeof window !== 'undefined') {
        const currentPath = window.location.pathname + window.location.search + window.location.hash
        if (
          currentPath &&
          !currentPath.includes('/login') &&
          !currentPath.includes('/admin-secure-access') &&
          !currentPath.includes('/register')
        ) {
          savedReturnPath = currentPath
        }
        window.__sessionIdleExpired = true
      }

      // Active session termination: immediately clear tokens, drafts, IndexedDB, and React state
      // so unattended clinic/hospital/admin terminals never expose PHI or privileged dashboards.
      performLogout(logoutApi).finally(() => {
        if (typeof window !== 'undefined') {
          if (savedReturnPath) {
            try {
              sessionStorage.setItem('post_idle_return_url', savedReturnPath)
            } catch {}
          }
          toast('নিরাপত্তার স্বার্থে নিষ্ক্রিয়তার কারণে আপনার সেশন লগআউট করা হয়েছে।', {
            id: 'idle-timeout-logout',
            icon: '🔒',
          })
          const targetLogin = wasAdmin ? '/admin-secure-access' : '/login'
          if (window.location.pathname !== targetLogin) {
            window.location.assign(targetLogin)
          }
        }
      })
    },
    onKeepAlive: () => {
      // Non-poll request so backend resets last_activity_at
      fetchCurrentUser(false)
    },
  })

  return (
    <AuthContext.Provider value={value}>
      {children}
      <IdleWarningModal
        show={showWarning}
        remainingSeconds={remainingSeconds}
        onStayLoggedIn={stayLoggedIn}
        onLogoutNow={logout}
      />
      <SudoVerifyModal />
    </AuthContext.Provider>
  )
}

const defaultAuth = {
  user: null,
  isLoggedIn: false,
  isAdmin: false,
  isDoctor: false,
  isPendingDoctor: false,
  isPendingHospital: false,
  isPendingVerification: false,
  isManager: false,
  isPatient: false,
  loading: false,
  getRoles: () => [],
  hasRole: () => false,
  hasPermission: () => false,
  login: () => Promise.resolve(),
  logout: () => {},
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    return defaultAuth
  }
  return context
}
