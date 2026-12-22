import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

/**
 * GuestOnlyRoute
 *
 * Prevents an already-authenticated browser session from opening login pages
 * in additional tabs and creating conflicting overlapping sessions.
 */
export default function GuestOnlyRoute({ children }) {
  const location = useLocation()
  const {
    isLoggedIn,
    isAdmin,
    isDoctor,
    isManager,
    isAgent,
    isPendingDoctor,
    isPendingHospital,
    loading,
  } = useAuth()

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    )
  }

  if (isLoggedIn) {
    if (isPendingDoctor || isPendingHospital) {
      return <Navigate to="/pending-verification" replace />
    }
    if (isAdmin) {
      return <Navigate to="/admin/dashboard" replace />
    }
    if (isDoctor) {
      return <Navigate to="/doctor/dashboard" replace />
    }
    if (isManager) {
      return <Navigate to="/hospital/dashboard" replace />
    }
    if (isAgent) {
      return <Navigate to="/agent/dashboard" replace />
    }

    // Resolve return URL if user came from a specific page or action
    let returnUrl = null
    const rawFrom = location.state?.from
    if (rawFrom) {
      if (typeof rawFrom === 'string') {
        returnUrl = rawFrom
      } else if (rawFrom.pathname) {
        returnUrl = rawFrom.pathname + (rawFrom.search || '') + (rawFrom.hash || '')
      }
    }

    // Check post_login_return_url or post-idle session return URL as fallback
    if (!returnUrl) {
      try {
        const saved = sessionStorage.getItem('post_login_return_url') || sessionStorage.getItem('post_idle_return_url')
        if (saved) {
          sessionStorage.removeItem('post_login_return_url')
          sessionStorage.removeItem('post_idle_return_url')
          returnUrl = saved
        }
      } catch {}
    }

    // Guard against redirecting back to login / register / auth pages
    const isForbiddenReturn = (url) => {
      if (!url || typeof url !== 'string' || url === '/') return true
      const lower = url.toLowerCase()
      return (
        lower.startsWith('/login') ||
        lower.startsWith('/register') ||
        lower.startsWith('/pending-verification') ||
        lower.startsWith('/forgot-password') ||
        lower.startsWith('/reset-password')
      )
    }

    if (returnUrl && !isForbiddenReturn(returnUrl)) {
      return <Navigate to={returnUrl} replace />
    }

    return <Navigate to="/profile" replace />
  }

  return children
}
