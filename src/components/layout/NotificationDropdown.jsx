import React, { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axiosInstance from '../../api/axiosInstance'
import NotificationItem from './NotificationItem'
import NotificationSkeleton from './NotificationSkeleton'
import { Bell, CheckCheck, BellOff, ExternalLink, Wifi } from 'lucide-react'
import toast from 'react-hot-toast'
import { isWebSocketConnected, onConnectionStateChange } from '../../utils/echoService'

/**
 * Enterprise Global Notification Bell Dropdown Component
 * Features:
 *  - Instant Laravel Reverb WebSocket updates + automatic fallback polling (X-Background-Poll)
 *  - Multi-tab synchronization via localStorage storage events
 *  - Deep-Link navigation via validated safeRelativeRedirect(action_url)
 *  - Full Light & Dark theme support via CSS variables
 */
export default function NotificationDropdown({
  targetPath = '/admin/notifications',
  iconColor = 'currentColor',
  className = '',
  variant = 'default',
}) {
  const isTopbar = variant === 'topbar'
  const [isOpen, setIsOpen] = useState(false)
  const [wsConnected, setWsConnected] = useState(() => isWebSocketConnected())
  const dropdownRef = useRef(null)
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  useEffect(() => {
    return onConnectionStateChange((state) => {
      setWsConnected(state === 'connected')
    })
  }, [])

  // 1. Fetch unread count (Reverb-first: 120s safety sync when WS connected, 45s fallback when disconnected)
  const { data: countData } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: async () => {
      try {
        const res = await axiosInstance.get('/v1/notifications/unread-count', {
          headers: { 'X-Background-Poll': 'true' },
        })
        return (
          res.data?.unread_count ??
          res.data?.count ??
          res.data?.data?.unread_count ??
          res.data?.data?.count ??
          0
        )
      } catch {
        return 0
      }
    },
    refetchInterval: wsConnected ? 1000 * 120 : 1000 * 45,
    refetchOnWindowFocus: false,
  })

  const unreadCount = Number(countData) || 0

  // Sync across same-tab events (Reverb push, NotificationsPage reads) AND cross-tab localStorage updates
  useEffect(() => {
    const handleUpdate = () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    }
    const handleStorage = (e) => {
      if (e.key === 'notif-sync-broadcast') {
        queryClient.invalidateQueries({ queryKey: ['notifications'] })
      }
    }

    window.addEventListener('notification-read-updated', handleUpdate)
    window.addEventListener('notification-received', handleUpdate)
    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener('notification-read-updated', handleUpdate)
      window.removeEventListener('notification-received', handleUpdate)
      window.removeEventListener('storage', handleStorage)
    }
  }, [queryClient])

  // 2. Fetch unread notifications list when dropdown is open
  const { data: notificationsData, isLoading } = useQuery({
    queryKey: ['notifications', 'list', 'unread'],
    queryFn: async () => {
      const res = await axiosInstance.get('/v1/notifications?unread_only=true&per_page=15')
      const raw = res.data?.data || res.data || []
      return Array.isArray(raw) ? raw : raw.data || []
    },
    enabled: isOpen,
    staleTime: 1000 * 5,
  })

  const notifications = (Array.isArray(notificationsData) ? notificationsData : [])
    .filter((item) => !item.is_read && !item.read_at)

  // 3. Mark single notification read mutation (with optimistic count decrement)
  const markReadMutation = useMutation({
    mutationFn: (id) => axiosInstance.put(`/v1/notifications/${encodeURIComponent(String(id))}/read`),
    onMutate: async () => {
      queryClient.setQueryData(['notifications', 'unread-count'], (prev) => Math.max(0, (Number(prev) || 0) - 1))
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      window.dispatchEvent(new Event('notification-read-updated'))
      try {
        localStorage.setItem('notif-sync-broadcast', String(Date.now()))
      } catch {}
    },
  })

  // 4. Mark all as read mutation
  const markAllReadMutation = useMutation({
    mutationFn: () => axiosInstance.post('/v1/notifications/mark-all-read'),
    onMutate: async () => {
      queryClient.setQueryData(['notifications', 'unread-count'], 0)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      window.dispatchEvent(new Event('notification-read-updated'))
      try {
        localStorage.setItem('notif-sync-broadcast', String(Date.now()))
      } catch {}
      toast.success('সব নোটিফিকেশন পঠিত চিহ্নিত করা হয়েছে')
    },
  })

  // Close dropdown when clicked outside or pressing Escape
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const handleNotificationClick = (item) => {
    setIsOpen(false)
    if (!item.is_read && !item.read_at) {
      markReadMutation.mutate(item.id)
    }

    const path = targetPath || '/notifications'
    navigate(path, { state: { selectedNotificationId: item.id } })
  }

  return (
    <div className={`position-relative d-inline-block ${className}`} ref={dropdownRef}>
      <style>{`
        @keyframes bellPulseAura {
          0% { transform: scale(0.9); opacity: 0.8; }
          70% { transform: scale(1.7); opacity: 0; }
          100% { transform: scale(1.9); opacity: 0; }
        }
        @keyframes bellBadgeBounce {
          0% { transform: scale(0); }
          70% { transform: scale(1.2); }
          100% { transform: scale(1); }
        }
        @keyframes bellSubtleSwing {
          0%, 100% { transform: rotate(0deg); }
          15% { transform: rotate(12deg); }
          30% { transform: rotate(-10deg); }
          45% { transform: rotate(8deg); }
          60% { transform: rotate(-4deg); }
          75% { transform: rotate(0deg); }
        }
        .bell-has-unread {
          animation: bellSubtleSwing 3s ease-in-out infinite;
          transform-origin: top center;
        }
        .notification-bell-btn:hover {
          background: rgba(0, 184, 117, 0.12) !important;
          border-color: rgba(0, 184, 117, 0.35) !important;
        }
        .notification-bell-btn.topbar-bell:hover {
          background: #FFFFFF !important;
          color: #00803D !important;
          border-color: #FFFFFF !important;
          box-shadow: 0 3px 12px rgba(0, 0, 0, 0.15);
          transform: translateY(-1px);
        }
        .notif-popover-panel {
          background: var(--admin-card-bg, #ffffff);
          color: var(--admin-text, #0f172a);
          border: 1px solid var(--admin-border, rgba(15, 23, 42, 0.08));
          width: 380px;
          max-width: calc(100vw - 24px);
          z-index: 1050;
          animation: fadeIn 0.15s ease;
        }
        @media (max-width: 575px) {
          .notif-popover-panel {
            position: fixed !important;
            top: 62px !important;
            left: 10px !important;
            right: 10px !important;
            width: auto !important;
            max-width: none !important;
            margin-top: 0 !important;
          }
        }
        .notif-popover-header,
        .notif-popover-footer {
          background: var(--admin-bg-alt, #f8fafc);
          border-color: var(--admin-border, rgba(15, 23, 42, 0.08)) !important;
        }
      `}</style>

      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`notification-bell-btn ${isTopbar ? 'topbar-bell' : ''} position-relative d-flex align-items-center justify-content-center`}
        style={
          isTopbar
            ? {
                width: 28,
                height: 28,
                borderRadius: '50%',
                border: isOpen ? '1px solid #FFFFFF' : '1px solid rgba(255, 255, 255, 0.38)',
                background: isOpen ? '#FFFFFF' : 'rgba(255, 255, 255, 0.18)',
                color: isOpen ? '#00803D' : '#FFFFFF',
                backdropFilter: 'blur(4px)',
                boxShadow: isOpen ? '0 2px 10px rgba(0, 0, 0, 0.15)' : 'none',
                outline: 'none',
                cursor: 'pointer',
                padding: 0,
                transition: 'all 0.2s ease',
              }
            : {
                width: 36,
                height: 36,
                borderRadius: '50%',
                border: '1.5px solid var(--admin-border, rgba(0, 0, 0, 0.1))',
                background: isOpen ? 'rgba(0, 184, 117, 0.12)' : 'transparent',
                color: iconColor,
                outline: 'none',
                cursor: 'pointer',
                padding: 0,
                transition: 'all 0.2s ease',
              }
        }
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <Bell
          size={isTopbar ? 14 : 18}
          className={unreadCount > 0 ? 'bell-has-unread' : ''}
          style={{ strokeWidth: 2.2 }}
        />

        {unreadCount > 0 && (
          <>
            <span
              style={{
                position: 'absolute',
                top: isTopbar ? -3 : -1,
                right: isTopbar ? -3 : -1,
                width: isTopbar ? 14 : 18,
                height: isTopbar ? 14 : 18,
                borderRadius: '50%',
                backgroundColor: '#EF4444',
                animation: 'bellPulseAura 2s cubic-bezier(0, 0, 0.2, 1) infinite',
                pointerEvents: 'none',
              }}
            />

            <span
              style={{
                position: 'absolute',
                top: isTopbar ? -4 : -3,
                right: isTopbar ? -4 : -3,
                minWidth: isTopbar ? 15 : 18,
                height: isTopbar ? 15 : 18,
                padding: isTopbar ? '0 3px' : '0 4px',
                borderRadius: '999px',
                background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
                color: '#ffffff',
                fontSize: isTopbar ? 9 : 10,
                fontWeight: 800,
                lineHeight: isTopbar ? '13px' : '18px',
                textAlign: 'center',
                boxShadow: isTopbar
                  ? '0 1px 4px rgba(0, 0, 0, 0.25)'
                  : '0 2px 6px rgba(239, 68, 68, 0.5), 0 0 0 2px var(--admin-card-bg, #ffffff)',
                border: isTopbar ? '1.5px solid #009B5D' : '1.5px solid #ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 2,
                userSelect: 'none',
                pointerEvents: 'none',
                animation: 'bellBadgeBounce 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
              }}
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          </>
        )}
      </button>

      {/* Popover Dropdown Container */}
      {isOpen && (
        <div
          className="notif-popover-panel position-absolute end-0 mt-2 shadow-lg rounded-4 overflow-hidden"
        >
          {/* Popover Header */}
          <div className="notif-popover-header p-3 border-bottom d-flex align-items-center justify-content-between">
            <div className="d-flex align-items-center gap-2">
              <h6 className="mb-0 fw-bold" style={{ color: 'var(--admin-text, #0f172a)' }}>
                Notifications
              </h6>
              {unreadCount > 0 ? (
                <span className="badge rounded-pill bg-danger-subtle text-danger fw-bold small">
                  {unreadCount} unread
                </span>
              ) : (
                <span className="badge rounded-pill bg-secondary-subtle text-secondary fw-semibold small">
                  All caught up
                </span>
              )}
              {wsConnected && (
                <span
                  title="Real-time Live Connected"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    fontSize: '10px',
                    fontWeight: 700,
                    color: '#10B981',
                    background: 'rgba(16, 185, 129, 0.12)',
                    padding: '2px 6px',
                    borderRadius: 999,
                  }}
                >
                  <Wifi size={10} /> Live
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllReadMutation.mutate()}
                disabled={markAllReadMutation.isPending}
                className="btn btn-link p-0 text-decoration-none d-inline-flex align-items-center gap-1"
                style={{ fontSize: '0.78rem', color: 'var(--admin-text-muted, #64748b)', fontWeight: 600 }}
              >
                <CheckCheck size={14} />
                Mark all read
              </button>
            )}
          </div>

          {/* Scrollable Notification Items List */}
          <div style={{ maxHeight: '380px', overflowY: 'auto', overflowX: 'hidden' }}>
            {isLoading ? (
              <NotificationSkeleton count={3} />
            ) : notifications.length === 0 ? (
              <div className="text-center py-5 px-3" style={{ color: 'var(--admin-text-muted, #64748b)' }}>
                <BellOff size={32} className="mb-2 opacity-50 d-block mx-auto text-success" />
                <div className="fw-semibold small" style={{ color: 'var(--admin-text, #0f172a)' }}>
                  কোনো অপঠিত নোটিফিকেশন নেই
                </div>
                <div style={{ fontSize: '12px', marginTop: 4 }}>
                  নতুন কোনো গুরুত্বপূর্ণ ইভেন্ট বা নোটিশ আসলে তা সাথে সাথে এখানে দেখতে পাবেন।
                </div>
              </div>
            ) : (
              notifications.map((item) => (
                <NotificationItem
                  key={item.id || item.public_id}
                  notification={item}
                  onMarkRead={(id) => markReadMutation.mutate(id)}
                  onClick={handleNotificationClick}
                />
              ))
            )}
          </div>

          {/* Popover Footer */}
          {targetPath && (
            <div className="notif-popover-footer p-2 text-center border-top">
              <Link
                to={targetPath}
                onClick={() => setIsOpen(false)}
                className="small fw-semibold text-decoration-none d-inline-flex align-items-center gap-1"
                style={{ color: '#00A88C' }}
              >
                সব নোটিফিকেশন দেখুন
                <ExternalLink size={13} />
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
