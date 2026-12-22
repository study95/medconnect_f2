import { useState, Suspense, useRef, useEffect } from 'react'
import { Outlet, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import Sidebar from './Sidebar'
import ExpiryWarningBanner from './ExpiryWarningBanner'
import NotificationPopup from './NotificationPopup'
import NotificationDropdown from '../layout/NotificationDropdown'
import { IconLayoutSidebarLeftCollapse, IconLayoutSidebarLeftExpand, IconExternalLink } from '@tabler/icons-react'
import { Bell, ChevronDown, User, Lock, LogOut, Sun, Moon, ShieldCheck } from 'lucide-react'
import { useSubscription } from '../../context/SubscriptionContext'
import { useTheme } from '../../context/ThemeContext'
import { getMediaUrl } from '../../utils/mediaUtils'
import '../../styles/admin.css'

function TopRouteProgress() {
  return (
    <div 
      style={{
        position: 'fixed',
        top: 'var(--admin-header-height, 64px)',
        left: 0,
        right: 0,
        height: 3,
        zIndex: 9999,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <div 
        style={{
          width: '100%',
          height: '100%',
          background: 'linear-gradient(90deg, transparent, #10B981, #00B875, #059669, transparent)',
          backgroundSize: '200% 100%',
          animation: 'routeProgressShimmer 1.2s infinite ease-in-out',
        }} 
      />
      <style>{`
        @keyframes routeProgressShimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>
    </div>
  )
}

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(() => {
    return localStorage.getItem('admin_sidebar_collapsed') === 'true'
  })

  const toggleCollapse = () => {
    const newState = !isCollapsed
    setIsCollapsed(newState)
    localStorage.setItem('admin_sidebar_collapsed', newState)
  }

  const { user, isAdmin, isDoctor, isManager, getRoles, logout } = useAuth()
  const roleName = getRoles()[0] || 'user'
  const portalBase = isDoctor ? '/doctor' : ((roleName === 'manager' || roleName === 'hospital' || isManager) ? '/hospital' : '/admin')
  const { unreadCount } = useSubscription()
  const { theme, toggleTheme } = useTheme()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [avatarImgError, setAvatarImgError] = useState(false)
  const userDropdownRef = useRef(null)

  // Close user dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target)) {
        setDropdownOpen(false)
      }
    }
    if (dropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('touchstart', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('touchstart', handleClickOutside)
    }
  }, [dropdownOpen])

  return (
    <div className="admin-wrapper">
      <Sidebar
        isOpen={sidebarOpen}
        onOpen={() => setSidebarOpen(true)}
        onClose={() => setSidebarOpen(false)}
        isCollapsed={isCollapsed}
        onToggleCollapse={toggleCollapse}
      />

      <div className={`admin-main ${isCollapsed ? 'sidebar-collapsed' : ''}`}>
        {/* Premium Header */}
        <header className="admin-header">
          <div className="admin-header-left">
            <button
              className="sidebar-toggle"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle sidebar"
            >
              ☰
            </button>
            <button
              type="button"
              className="header-collapse-btn"
              onClick={toggleCollapse}
              aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {isCollapsed ? <IconLayoutSidebarLeftExpand size={20} /> : <IconLayoutSidebarLeftCollapse size={20} />}
            </button>
            
            <div style={{ marginLeft: 8, display: 'flex', alignItems: 'center' }}>
              <span className="admin-header-role-title" style={{ 
                fontSize: 16, 
                fontWeight: 900, 
                color: '#00B875',
                textTransform: 'uppercase', 
                letterSpacing: '0.5px',
                display: 'inline-block',
                whiteSpace: 'nowrap'
              }}>
                {(roleName === 'admin' || roleName === 'super-admin' || isAdmin) ? 'Admin Panel' : (roleName === 'manager' || roleName === 'hospital' || isManager) ? 'Hospital Panel' : (roleName === 'doctor' || isDoctor) ? 'Doctor Panel' : 'User Panel'}
              </span>
            </div>
          </div>

          <div className="admin-header-right">
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              {/* Dark / Light Toggle Switch */}
              <button
                onClick={toggleTheme}
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: 34, height: 34,
                  background: theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                  border: '1.5px solid var(--admin-border)',
                  borderRadius: '50%',
                  cursor: 'pointer', transition: '0.2s'
                }}
              >
                {theme === 'dark'
                  ? <Sun size={16} color="#F59E0B" />
                  : <Moon size={16} color="#6366F1" />
                }
              </button>

              <div className="header-divider" style={{ width: 1, height: 24, background: 'var(--admin-border)' }} />

              {/* Global Notification Bell Dropdown */}
              <NotificationDropdown targetPath={`${portalBase}/notifications`} iconColor="var(--admin-text)" />

              <div className="header-divider" style={{ width: 1, height: 24, background: 'var(--admin-border)' }} />

              {/* User Dropdown */}
              <div style={{ position: 'relative' }} ref={userDropdownRef}>
                <button 
                  type="button"
                  onClick={() => setDropdownOpen(prev => !prev)}
                  className="admin-user-pill-btn"
                  style={{ 
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '4px 10px 4px 6px',
                    borderRadius: 999,
                    background: dropdownOpen ? 'var(--admin-hover, #F1F5F9)' : 'var(--admin-bg-alt, #F8FAFC)',
                    border: dropdownOpen ? '1px solid #059669' : '1px solid var(--admin-border, #E2E8F0)',
                    boxShadow: dropdownOpen ? '0 0 0 3px rgba(5, 150, 105, 0.12)' : 'none',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.15s ease',
                    outline: 'none'
                  }}
                  aria-expanded={dropdownOpen}
                  aria-label="User menu"
                >
                  <div style={{ width: 28, height: 28, borderRadius: '50%', overflow: 'hidden', border: '1.5px solid rgba(0, 184, 117, 0.35)', background: 'rgba(0, 184, 117, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 2px 4px rgba(6, 95, 70, 0.15)' }}>
                    {user?.photo && !avatarImgError ? (
                      <img
                        src={getMediaUrl(user.photo)}
                        alt=""
                        onError={() => setAvatarImgError(true)}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <span style={{ fontWeight: 800, color: '#00B875', fontSize: 12 }}>{(user?.name || 'U').charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="header-user-details" style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--admin-text)' }}>{user?.name || 'User'}</span>
                    <span style={{ fontSize: 10, fontWeight: 800, color: '#00B875', textTransform: 'uppercase' }}>{roleName === 'manager' ? 'hospital' : roleName}</span>
                  </div>
                  <ChevronDown size={14} color="var(--admin-text-muted)" style={{ transition: '0.2s', transform: dropdownOpen ? 'rotate(180deg)' : 'rotate(0)', flexShrink: 0 }} />
                </button>

                {dropdownOpen && (
                  <div className="admin-user-dropdown-menu">
                    <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--admin-border)', background: 'var(--admin-bg-alt)' }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--admin-text)' }}>{user?.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--admin-text-muted)' }}>{user?.email}</div>
                    </div>
                    <div style={{ padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <Link to={`${portalBase}/profile`} onClick={() => setDropdownOpen(false)} className="admin-user-dropdown-item">
                        <User size={16} /> <span>Update Profile</span>
                      </Link>
                      <Link to={`${portalBase}/password`} onClick={() => setDropdownOpen(false)} className="admin-user-dropdown-item">
                        <Lock size={16} /> <span>Update Password</span>
                      </Link>
                      <Link to={`${portalBase}/security`} onClick={() => setDropdownOpen(false)} className="admin-user-dropdown-item item-2fa">
                        <ShieldCheck size={16} /> <span>Two-Factor Security (2FA)</span>
                      </Link>
                    </div>
                    <div style={{ padding: '6px 8px', borderTop: '1px solid var(--admin-border)' }}>
                      <button onClick={logout} className="admin-user-dropdown-item item-logout">
                        <LogOut size={16} /> <span>Logout</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="header-divider" style={{ width: 1, height: 24, background: 'var(--admin-border)' }} />
              
              <Link to="/" className="admin-back-link" title="Go to Website">
                <span className="back-link-text">Go to Website</span> <IconExternalLink size={15} />
              </Link>
            </div>
          </div>
        </header>

        {/* Page Content — rendered by nested routes via <Outlet /> with Zero-Layout-Shift Suspense */}
        <main className="admin-content">
          <ExpiryWarningBanner />
          <Suspense fallback={<TopRouteProgress />}>
            <Outlet />
          </Suspense>
        </main>

        {/* Fixed White Copyright Footer (Always in bottom just like header) */}
        <footer className="admin-footer">
          <span>© {new Date().getFullYear()} Doctor Booklet. All Rights Reserved.</span>
          <span>Made with ❤️ by <strong style={{ color: '#00B875' }}>Doctor Booklet</strong></span>
        </footer>
      </div>

      {/* Notification Popup — shows on login for unread popup notifications */}
      <NotificationPopup />
    </div>
  )
}
