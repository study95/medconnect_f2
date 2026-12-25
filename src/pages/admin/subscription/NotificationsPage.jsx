import { CardSkeleton } from '../../../components/common/Skeletons'
// NotificationsPage.jsx — Doctor notification inbox
import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import {
  useNotificationsList,
  useDoctorSeatInvitationsList,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  useAcceptDoctorSeatInvitation,
  useRejectDoctorSeatInvitation,
} from '../../../features/subscription/useSubscriptionQueries'
import { useSubscription } from '../../../context/SubscriptionContext'
import { useAuth } from '../../../context/AuthContext'
import { sanitizeHtml, safeRelativeRedirect } from '../../../utils/sanitizeHtml'
import toast from 'react-hot-toast'
import { 
  Award, Users, Calendar, ShieldCheck, Check, X, ChevronDown, ChevronUp, 
  ExternalLink, Bell, Building2, AlertTriangle, Gift, Search, CheckCheck, Clock,
  ShieldAlert, CreditCard, UserPlus, Mail, Star, ArrowUpRight
} from 'lucide-react'

const typeIcons = {
  warning: '⚠️', info: 'ℹ️', promo: '🎁', system: '🔧', expiry: '⏰'
}

const typeColors = {
  warning: { bg: '#FEF3C7', color: '#92400E' },
  info: { bg: '#DBEAFE', color: '#1E40AF' },
  promo: { bg: '#EDE9FE', color: '#6D28D9' },
  system: { bg: '#F1F5F9', color: '#475569' },
  expiry: { bg: '#FEE2E2', color: '#991B1B' },
}

const stripHtml = (html) => {
  if (!html) return ''
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

const getNotificationTeaser = (html, maxChars = 130) => {
  if (!html) return ''
  const parts = html.split(/<div style=/i)
  let clean = (parts[0] || html)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&ldquo;|&rdquo;|&quot;/g, '"')
    .replace(/&lsquo;|&rsquo;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (clean.length > maxChars) {
    clean = clean.slice(0, maxChars).trim() + '...'
  }
  return clean
}

// Format message HTML so that custom notes render cleanly inline without awkward multi-line break
function formatNotificationMessage(rawHtml) {
  if (!rawHtml || typeof rawHtml !== 'string') return ''
  let html = rawHtml
  // 1. Remove line break immediately following custom note header so it renders inline
  html = html.replace(/(<strong>💬\s*হাসপাতালের বিশেষ বার্তা[^<]*<\/strong>)\s*<br\s*\/?>/gi, '$1 ')
  // 2. Remove line breaks inside the quote block &ldquo;...&rdquo;
  html = html.replace(/(&ldquo;[\s\S]*?&rdquo;)/gi, (match) => {
    return match.replace(/<br\s*\/?>/gi, ' ').replace(/\r?\n+/g, ' ')
  })
  return sanitizeHtml(html)
}

export default function NotificationsPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const { isAdmin, isDoctor, isManager, isAgent } = useAuth()
  const isHospital = Boolean(isManager)
  const isPatientPortal = !isAdmin && !isDoctor && !isHospital && !isAgent
  const { refreshUnreadCount } = useSubscription()
  const {
    notifications,
    isLoading: loading,
    refetch: load,
  } = useNotificationsList()
  const {
    seatInvitations,
    refetch: loadInvitations,
  } = useDoctorSeatInvitationsList(Boolean(isDoctor))
  const markReadMutation = useMarkNotificationRead()
  const markAllReadMutation = useMarkAllNotificationsRead()
  const acceptInviteMutation = useAcceptDoctorSeatInvitation()
  const rejectInviteMutation = useRejectDoctorSeatInvitation()

  const [selectedNotification, setSelectedNotification] = useState(null)
  const [respondingInviteId, setRespondingInviteId] = useState(null)
  const [showFacilities, setShowFacilities] = useState(true)
  const [filterTab, setFilterTab] = useState(() => searchParams.get('tab') || 'all') // 'all' | 'unread' | 'invitations' | 'system'
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get('search') || '')

  const isSyncingFromUrlRef = useRef(false)
  const prevParamsRef = useRef(searchParams.toString())

  useEffect(() => {
    const currentStr = searchParams.toString()
    if (prevParamsRef.current === currentStr) return
    prevParamsRef.current = currentStr
    isSyncingFromUrlRef.current = true

    const t = searchParams.get('tab') || 'all'
    const s = searchParams.get('search') || ''
    setFilterTab(t)
    setSearchTerm(s)
  }, [searchParams])

  useEffect(() => {
    if (isSyncingFromUrlRef.current) {
      isSyncingFromUrlRef.current = false
      return
    }

    const params = new URLSearchParams(searchParams)
    if (filterTab && filterTab !== 'all') params.set('tab', filterTab)
    else params.delete('tab')

    if (searchTerm) params.set('search', searchTerm)
    else params.delete('search')

    const newQueryStr = params.toString()
    if (newQueryStr !== searchParams.toString()) {
      prevParamsRef.current = newQueryStr
      setSearchParams(params, { replace: true })
    }
  }, [filterTab, searchTerm, searchParams, setSearchParams])

  // Rejection reason modal state
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [rejectingInvitation, setRejectingInvitation] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const submittingReject = rejectInviteMutation.isPending

  const REJECT_PRESETS = [
    'বর্তমানে চেম্বার শিডিউল সম্পূর্ণ ব্যস্ত।',
    'হাসপাতালের লোকেশন বা দূরত্ব সুবিধাজনক নয়।',
    'সম্মানী বা প্রাতিষ্ঠানিক শর্তাবলীর সাথে সমন্বয় হচ্ছে না।',
    'অন্যান্য ব্যক্তিগত কারণ।'
  ]

  const openedTargetRef = useRef(null)

  const handleCloseModal = () => {
    setSelectedNotification(null)
    if (location.state?.selectedNotificationId || location.search.includes('open=')) {
      navigate(location.pathname, { replace: true, state: {} })
    }
  }

  const openRejectModal = (invitation) => {
    setRejectingInvitation(invitation)
    setRejectReason('')
    setRejectModalOpen(true)
  }

  const submitRejection = async () => {
    if (!rejectingInvitation) return
    try {
      const res = await rejectInviteMutation.mutateAsync({
        id: rejectingInvitation.id,
        reason: rejectReason,
      })
      toast.success(res.message || 'আমন্ত্রণটি সফলভাবে প্রত্যাখ্যান করা হয়েছে।')
      setRejectModalOpen(false)
      handleCloseModal()
      refreshUnreadCount()
      window.dispatchEvent(new Event('notification-read-updated'))
    } catch (err) {
      toast.error(err.response?.data?.message || 'আমন্ত্রণ প্রত্যাখ্যান করতে ব্যর্থ হয়েছে।')
    }
  }

  // Real-time cross-tab sync when another tab updates read state (Reverb push auto-invalidates ['notifications'])
  useEffect(() => {
    const onLiveUpdate = () => load()
    const onStorage = (e) => {
      if (e.key === 'notif-sync-broadcast') load()
    }
    window.addEventListener('notification-received', onLiveUpdate)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('notification-received', onLiveUpdate)
      window.removeEventListener('storage', onStorage)
    }
  }, [load])

  // Auto-open notification if navigated from bell dropdown with state
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search)
    const targetId = location.state?.selectedNotificationId || searchParams.get('open')
    if (targetId && notifications.length > 0) {
      if (openedTargetRef.current !== String(targetId)) {
        const found = notifications.find(n => String(n.id) === String(targetId))
        if (found) {
          openedTargetRef.current = String(targetId)
          handleViewNotification(found)
          // Clean history state so modal doesn't re-trigger on subsequent updates or closes
          navigate(location.pathname, { replace: true, state: {} })
        }
      }
    }
  }, [notifications, location, navigate])

  const handleMarkRead = async (id) => {
    try {
      await markReadMutation.mutateAsync(id)
      refreshUnreadCount()
      window.dispatchEvent(new Event('notification-read-updated'))
      try { localStorage.setItem('notif-sync-broadcast', String(Date.now())) } catch {}
    } catch {}
  }

  const handleViewNotification = (notification) => {
    if (!notification.is_read) {
      handleMarkRead(notification.id)
    }

    setSelectedNotification(notification)
  }

  const handleMarkAllRead = async () => {
    try {
      await markAllReadMutation.mutateAsync()
      refreshUnreadCount()
      window.dispatchEvent(new Event('notification-read-updated'))
      try { localStorage.setItem('notif-sync-broadcast', String(Date.now())) } catch {}
    } catch {}
  }

  const handleAcceptInvitation = async (invitation) => {
    try {
      setRespondingInviteId(invitation.id)
      const res = await acceptInviteMutation.mutateAsync(invitation.id)
      toast.success(res.message || 'আমন্ত্রণটি সফলভাবে গৃহীত হয়েছে!')
      handleCloseModal()
      refreshUnreadCount()
      window.dispatchEvent(new Event('notification-read-updated'))
    } catch (err) {
      toast.error(err.response?.data?.message || 'আমন্ত্রণ গ্রহণ করতে ব্যর্থ হয়েছে।')
    } finally {
      setRespondingInviteId(null)
    }
  }

  const handleRejectInvitation = async (invitation) => {
    const hospName = invitation.hospital?.name || 'এই হাসপাতাল'
    if (!window.confirm(`আপনি কি নিশ্চিতভাবে ${hospName}-এর প্রাতিষ্ঠানিক সিট বরাদ্দ আমন্ত্রণ প্রত্যাখ্যান করতে চান?`)) {
      return
    }
    try {
      setRespondingInviteId(invitation.id)
      const res = await rejectInviteMutation.mutateAsync({ id: invitation.id })
      toast.success(res.message || 'আমন্ত্রণটি প্রত্যাখ্যান করা হয়েছে।')
      handleCloseModal()
      refreshUnreadCount()
      window.dispatchEvent(new Event('notification-read-updated'))
    } catch (err) {
      toast.error(err.response?.data?.message || 'আমন্ত্রণ প্রত্যাখ্যান করতে ব্যর্থ হয়েছে।')
    } finally {
      setRespondingInviteId(null)
    }
  }

  const unread = notifications.filter(n => !n.is_read).length

  const filteredNotifications = notifications.filter(n => {
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase()
      const matchTitle = (n.title || '').toLowerCase().includes(q)
      const matchMsg = (n.message || '').toLowerCase().includes(q)
      const matchSender = (n.sender?.name || '').toLowerCase().includes(q)
      if (!matchTitle && !matchMsg && !matchSender) return false
    }

    if (filterTab === 'unread') {
      return !n.is_read
    }
    if (isAdmin) {
      const cat = n.category || 'general'
      if (filterTab === 'billing') return cat === 'billing'
      if (filterTab === 'onboarding') return cat === 'onboarding'
      if (filterTab === 'security_reviews') return cat === 'security' || cat === 'reviews'
      if (filterTab === 'support') return cat === 'support' || cat === 'operations' || cat === 'general'
      return true
    }
    if (isAgent) {
      const cat = n.category || 'general'
      if (filterTab === 'onboarding') return cat === 'onboarding'
      if (filterTab === 'billing') return cat === 'billing'
      if (filterTab === 'account') return cat === 'account' || cat === 'general'
      return true
    }
    if (isPatientPortal) {
      const cat = n.category || 'general'
      if (filterTab === 'appointments') return cat === 'appointments'
      if (filterTab === 'reviews') return cat === 'reviews'
      return true
    }
    if (filterTab === 'appointments') {
      return n.category === 'appointments' || n.category === 'operations'
    }
    if (filterTab === 'billing') {
      return n.category === 'billing'
    }
    if (filterTab === 'invitations') {
      return (
        n.category === 'invitations' ||
        n.type?.includes('invitation') ||
        (n.title && n.title.includes('আমন্ত্রণ')) ||
        (n.message && n.message.includes('আমন্ত্রণ'))
      )
    }
    if (filterTab === 'system') {
      const cat = n.category || 'system'
      return ['system', 'reviews', 'account', 'general'].includes(cat) && !(
        n.type?.includes('invitation') || (n.title && n.title.includes('আমন্ত্রণ'))
      )
    }
    return true
  })

  return (
    <div className="notif-page-shell">
      <style>{`
        .notification-html-body { text-align: left; }
        .notification-html-body p { text-align: left; margin: 0 0 8px 0; }
        .notification-html-body p:last-child { margin-bottom: 0; }
        .notification-html-body ul, .notification-html-body ol { margin: 0 0 8px 0; padding-left: 20px; text-align: left; }
        .notification-html-body a { color: #00A88C; text-decoration: underline; }

        .notif-page-header {
          margin-bottom: 18px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
        }
        .notif-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 18px;
          flex-wrap: wrap;
        }
        .notif-tabs-bar {
          display: flex;
          align-items: center;
          gap: 6px;
          background: var(--admin-bg-alt, #F1F5F9);
          padding: 4px;
          border-radius: 12px;
          border: 1px solid var(--admin-border, #E2E8F0);
          flex-wrap: wrap;
        }
        .notif-tabs-bar::-webkit-scrollbar {
          display: none;
        }
        .notif-search-wrap {
          position: relative;
          min-width: 240px;
          flex: 0 1 280px;
        }
        .notif-item-card {
          border-radius: 16px;
          padding: 18px 20px;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
          position: relative;
        }
        .notif-item-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 14px;
        }
        .notif-item-main {
          display: flex;
          gap: 14px;
          flex: 1;
          min-width: 0;
        }
        .notif-item-icon {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .notif-item-actions {
          display: flex;
          align-items: center;
          flex-shrink: 0;
        }
        .notif-empty-card {
          background: var(--admin-card-bg, #FFFFFF);
          border: 1px solid var(--admin-border, #E2E8F0);
          box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
          padding: 52px 20px;
          text-align: center;
          border-radius: 16px;
        }
        @keyframes notifModalPopIn {
          from { opacity: 0; transform: scale(0.95) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .notif-detail-modal {
          max-width: 440px;
          width: 100%;
          padding: 0 !important;
          background: #FFFFFF;
          border-radius: 20px;
          box-shadow: 0 24px 56px -12px rgba(15, 23, 42, 0.28);
          overflow: hidden;
          border: 1px solid #E2E8F0;
          animation: notifModalPopIn 0.22s cubic-bezier(0.16, 1, 0.3, 1);
          font-family: 'Hind Siliguri', sans-serif;
        }

        .notif-page-header {
          display: flex !important;
          flex-direction: row !important;
          align-items: center !important;
          justify-content: space-between !important;
          gap: 12px;
          margin-bottom: 18px;
          text-align: left !important;
        }
        .notif-header-left {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
        }
        .notif-header-icon {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          background: linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%);
          border: 1px solid #A7F3D0;
          color: #059669;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .notif-unread-chip {
          display: inline-flex;
          align-items: center;
          padding: 2px 8px;
          border-radius: 999px;
          background: #ECFDF5;
          border: 1px solid #A7F3D0;
          color: #047857;
          font-size: 11.5px;
          font-weight: 700;
          white-space: nowrap;
        }
        .notif-mark-all-btn {
          padding: 7px 13px;
          border-radius: 999px;
          font-weight: 700;
          font-size: 12.5px;
          background: #ECFDF5;
          border: 1px solid #A7F3D0;
          color: #047857;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          cursor: pointer;
          transition: background 0.15s ease, border-color 0.15s ease, transform 0.14s ease;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .notif-mark-all-btn:hover {
          background: #D1FAE5;
          border-color: #6EE7B7;
        }
        .notif-mark-all-btn:active {
          transform: scale(0.96);
        }

        @media (max-width: 767px) {
          .notif-page-header {
            margin-bottom: 12px !important;
            gap: 8px !important;
          }
          .notif-header-icon {
            width: 34px;
            height: 34px;
            border-radius: 10px;
          }
          .notif-page-title {
            font-size: 18px !important;
          }
          .notif-page-subtitle {
            display: none !important;
          }
          .notif-unread-chip {
            font-size: 11px;
            padding: 1px 7px;
          }
          .notif-mark-all-btn {
            width: auto !important;
            padding: 6px 11px !important;
            font-size: 11.5px !important;
          }
          .notif-toolbar {
            flex-direction: column;
            align-items: stretch;
            gap: 10px;
            margin-bottom: 14px;
          }
          .notif-tabs-bar {
            flex-wrap: nowrap;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
            width: 100%;
            padding: 4px;
          }
          .notif-tab-btn {
            white-space: nowrap;
            flex-shrink: 0;
            padding: 6px 11px !important;
            font-size: 12px !important;
          }
          .notif-search-wrap {
            width: 100%;
            min-width: 0;
            flex: 1 1 auto;
          }
          .notif-item-card {
            padding: 13px 14px;
            border-radius: 14px;
          }
          .notif-item-row {
            flex-direction: column;
            align-items: stretch;
            gap: 10px;
          }
          .notif-item-main {
            gap: 11px;
          }
          .notif-item-icon {
            width: 36px;
            height: 36px;
            border-radius: 10px;
          }
          .notif-item-title {
            font-size: 14px !important;
            line-height: 1.35;
          }
          .notif-item-actions {
            width: 100%;
            padding-top: 8px;
            border-top: 1px dashed var(--admin-border, #E2E8F0);
            justify-content: flex-end;
          }
          .notif-item-actions button {
            width: 100%;
            justify-content: center;
            padding: 8px 14px !important;
            font-size: 12.5px !important;
          }
          .notif-empty-card {
            padding: 38px 16px;
            border-radius: 14px;
          }
        }
      `}</style>

      {/* Clean Modern 1-Row Page Header */}
      <div className="notif-page-header">
        <div className="notif-header-left">
          <span className="notif-header-icon">
            <Bell size={19} strokeWidth={2.2} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'nowrap' }}>
              <h2 className="notif-page-title" style={{ margin: 0, fontSize: 22, fontWeight: 800, color: 'var(--admin-text, #0F172A)', lineHeight: 1.2, whiteSpace: 'nowrap' }}>
                নোটিফিকেশন
              </h2>
              {unread > 0 && (
                <span className="notif-unread-chip">
                  {String(unread).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d])} নতুন
                </span>
              )}
            </div>
            <p className="notif-page-subtitle" style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--admin-text-muted, #64748B)' }}>
              {unread > 0
                ? `আপনার ${String(unread).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d])}টি নতুন অপঠিত নোটিফিকেশন রয়েছে`
                : 'সব নোটিফিকেশন পড়া সম্পন্ন! কোনো নতুন অপঠিত বার্তা নেই।'}
            </p>
          </div>
        </div>

        {unread > 0 && (
          <button
            type="button"
            className="notif-mark-all-btn"
            onClick={handleMarkAllRead}
          >
            <CheckCheck size={14} strokeWidth={2.4} />
            <span>সব পঠিত</span>
          </button>
        )}
      </div>

      {/* Modern Filter Tabs & Search Bar */}
      <div className="notif-toolbar">
        {/* Tabs (Role-Aware: horizontal swipeable pill bar on mobile) */}
        <div className="notif-tabs-bar">
          {(isAdmin ? [
            { id: 'all', label: 'সবগুলো', count: notifications.length, icon: '📌' },
            { id: 'unread', label: 'অপঠিত', count: unread, icon: '🟢', highlight: unread > 0 },
            { id: 'billing', label: 'বিলিং ও পেমেন্ট', count: notifications.filter(n => n.category === 'billing').length, icon: '💰' },
            { id: 'onboarding', label: 'অনবোর্ডিং', count: notifications.filter(n => n.category === 'onboarding').length, icon: '🩺' },
            { id: 'security_reviews', label: 'সিকিউরিটি ও রিভিউ', count: notifications.filter(n => n.category === 'security' || n.category === 'reviews').length, icon: '🛡️' },
            { id: 'support', label: 'সাপোর্ট ও ছুটি', count: notifications.filter(n => ['support', 'operations', 'general'].includes(n.category || 'general')).length, icon: '📩' },
          ] : isAgent ? [
            { id: 'all', label: 'সবগুলো', count: notifications.length, icon: '📌' },
            { id: 'unread', label: 'অপঠিত', count: unread, icon: '🟢', highlight: unread > 0 },
            { id: 'onboarding', label: 'অনবোর্ডিং স্ট্যাটাস', count: notifications.filter(n => n.category === 'onboarding').length, icon: '🩺' },
            { id: 'billing', label: 'কমিশন ও পে-আউট', count: notifications.filter(n => n.category === 'billing').length, icon: '💰' },
            { id: 'account', label: 'অ্যাকাউন্ট', count: notifications.filter(n => ['account', 'general'].includes(n.category || 'general')).length, icon: '🛡️' },
          ] : isPatientPortal ? [
            { id: 'all', label: 'সবগুলো', count: notifications.length, icon: '📌' },
            { id: 'unread', label: 'অপঠিত', count: unread, icon: '🟢', highlight: unread > 0 },
            { id: 'appointments', label: 'অ্যাপয়েন্টমেন্ট', count: notifications.filter(n => n.category === 'appointments').length, icon: '📅' },
            { id: 'reviews', label: 'রিভিউ ও উত্তর', count: notifications.filter(n => n.category === 'reviews').length, icon: '⭐' },
          ] : [
            { id: 'all', label: 'সবগুলো', count: notifications.length, icon: '📌' },
            { id: 'unread', label: 'অপঠিত', count: unread, icon: '🟢', highlight: unread > 0 },
            {
              id: 'appointments',
              label: isDoctor ? 'অ্যাপয়েন্টমেন্ট' : 'অ্যাপয়েন্টমেন্ট ও ছুটি',
              count: notifications.filter(n => n.category === 'appointments' || n.category === 'operations').length,
              icon: '📅'
            },
            {
              id: 'billing',
              label: 'বিলিং ও পেমেন্ট',
              count: notifications.filter(n => n.category === 'billing').length,
              icon: '💳'
            },
            {
              id: 'invitations',
              label: isDoctor ? 'সিট আমন্ত্রণ' : 'ডাক্তার সিট',
              count: notifications.filter(n => n.category === 'invitations' || n.type?.includes('invitation') || n.title?.includes('আমন্ত্রণ')).length,
              icon: '🏥'
            },
            {
              id: 'system',
              label: 'রিভিউ ও নোটিশ',
              count: notifications.filter(n => ['system', 'reviews', 'account', 'general'].includes(n.category || 'system') && !(n.type?.includes('invitation') || n.title?.includes('আমন্ত্রণ'))).length,
              icon: '🔔'
            },
          ]).map(tab => {
            const active = filterTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                className="notif-tab-btn"
                onClick={() => setFilterTab(tab.id)}
                style={{
                  border: 'none',
                  padding: '7px 14px',
                  borderRadius: 9,
                  fontSize: 13,
                  fontWeight: active ? 700 : 500,
                  background: active ? 'var(--admin-card-bg, #FFFFFF)' : 'transparent',
                  color: active ? 'var(--admin-text, #0F172A)' : 'var(--admin-text-muted, #64748B)',
                  boxShadow: active ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                <span style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '1px 6px',
                  borderRadius: 999,
                  background: active 
                    ? (tab.highlight ? '#DCFCE7' : '#F1F5F9') 
                    : (tab.highlight ? '#DCFCE7' : '#E2E8F0'),
                  color: tab.highlight ? '#15803D' : '#475569'
                }}>
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>

        {/* Search Input */}
        <div className="notif-search-wrap">
          <Search size={15} color="#94A3B8" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="নোটিফিকেশন খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '9px 32px 9px 34px',
              borderRadius: 10,
              border: '1px solid var(--admin-border, #E2E8F0)',
              background: 'var(--admin-card-bg, #FFFFFF)',
              fontSize: 13,
              outline: 'none',
              transition: 'border-color 0.2s',
              color: 'var(--admin-text, #0F172A)'
            }}
            onFocus={(e) => e.target.style.borderColor = '#00B875'}
            onBlur={(e) => e.target.style.borderColor = 'var(--admin-border, #E2E8F0)'}
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              style={{
                position: 'absolute',
                right: 8,
                top: '50%',
                transform: 'translateY(-50%)',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                color: '#94A3B8',
                fontSize: 14
              }}
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div style={{ padding: "16px" }}><CardSkeleton count={4} /></div>
      ) : filteredNotifications.length === 0 ? (
        <div className="notif-empty-card">
          <div style={{ fontSize: 42, marginBottom: 12 }}>
            {filterTab === 'unread' ? '🎉' : '📭'}
          </div>
          <h4 style={{ fontWeight: 700, fontSize: 15.5, color: 'var(--admin-text, #0F172A)', marginBottom: 6 }}>
            {filterTab === 'unread' 
              ? 'সব অপঠিত নোটিফিকেশন পড়া হয়ে গেছে!' 
              : 'কোনো নোটিফিকেশন পাওয়া যায়নি'}
          </h4>
          <p style={{ color: 'var(--admin-text-muted, #64748B)', fontSize: 13, maxWidth: 380, margin: '0 auto', lineHeight: 1.5 }}>
            {searchTerm 
              ? `"${searchTerm}" কি-ওয়ার্ড দিয়ে কোনো ফলাফল পাওয়া যায়নি।` 
              : filterTab === 'unread'
                ? 'আপনার ইনবক্সে এই মুহূর্তে কোনো নতুন অপঠিত বার্তা নেই।'
                : 'আপনার জন্য এই ক্যাটাগরিতে কোনো নোটিশ নেই।'}
          </p>
          {(searchTerm || filterTab !== 'all') && (
            <button
              onClick={() => { setFilterTab('all'); setSearchTerm(''); }}
              className="admin-btn admin-btn-outline"
              style={{ marginTop: 16, borderRadius: 8, fontSize: 12.5 }}
            >
              সব নোটিফিকেশন দেখুন
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {filteredNotifications.map(n => {
            const isUnread = !n.is_read
            const isInv = Boolean(
              n.type?.includes('invitation') ||
              (n.title && n.title.includes('আমন্ত্রণ')) ||
              (n.message && n.message.includes('আমন্ত্রণ')) ||
              Boolean(n.hospital_id)
            )

            // Dynamic icon (Category & Priority aware)
            const getIcon = () => {
              if (n.priority === 'critical' || n.category === 'security' || n.type === 'error') {
                return <ShieldAlert size={22} color="#EF4444" />
              }
              if (n.category === 'appointments' || n.category === 'operations') {
                return <Calendar size={22} color={isUnread ? '#00B875' : '#64748B'} />
              }
              if (n.category === 'account') {
                return <ShieldCheck size={22} color={isUnread ? '#10B981' : '#64748B'} />
              }
              if (n.category === 'billing') {
                return <CreditCard size={22} color={isUnread ? '#D97706' : '#64748B'} />
              }
              if (n.category === 'onboarding') {
                return <UserPlus size={22} color={isUnread ? '#0284C7' : '#64748B'} />
              }
              if (n.category === 'reviews') {
                return <Star size={22} color={isUnread ? '#F59E0B' : '#64748B'} />
              }
              if (n.category === 'support') {
                return <Mail size={22} color={isUnread ? '#6366F1' : '#64748B'} />
              }
              if (isInv) {
                return <Building2 size={22} color={isUnread ? '#00B875' : '#64748B'} />
              }
              if (n.type === 'warning' || n.type === 'expiry') {
                return <AlertTriangle size={22} color={isUnread ? '#D97706' : '#64748B'} />
              }
              if (n.type === 'promo') {
                return <Gift size={22} color={isUnread ? '#7C3AED' : '#64748B'} />
              }
              return <Bell size={22} color={isUnread ? '#3B82F6' : '#64748B'} />
            }

            const getIconBg = () => {
              if (n.priority === 'critical' || n.category === 'security' || n.type === 'error') return 'rgba(239, 68, 68, 0.12)'
              if (n.category === 'appointments' || n.category === 'operations') return isUnread ? 'rgba(0, 184, 117, 0.12)' : 'var(--admin-bg-alt, #F1F5F9)'
              if (n.category === 'account') return isUnread ? 'rgba(16, 185, 129, 0.14)' : 'var(--admin-bg-alt, #F1F5F9)'
              if (n.category === 'billing') return isUnread ? 'rgba(245, 158, 11, 0.14)' : 'var(--admin-bg-alt, #F1F5F9)'
              if (n.category === 'onboarding') return isUnread ? 'rgba(2, 132, 199, 0.12)' : 'var(--admin-bg-alt, #F1F5F9)'
              if (n.category === 'reviews') return isUnread ? 'rgba(245, 158, 11, 0.14)' : 'var(--admin-bg-alt, #F1F5F9)'
              if (n.category === 'support') return isUnread ? 'rgba(99, 102, 241, 0.12)' : 'var(--admin-bg-alt, #F1F5F9)'
              if (isInv) return isUnread ? 'rgba(0, 184, 117, 0.12)' : 'var(--admin-bg-alt, #F1F5F9)'
              if (n.type === 'warning' || n.type === 'expiry') return isUnread ? 'rgba(245, 158, 11, 0.15)' : 'var(--admin-bg-alt, #F1F5F9)'
              if (n.type === 'promo') return isUnread ? 'rgba(124, 58, 237, 0.12)' : 'var(--admin-bg-alt, #F1F5F9)'
              return isUnread ? 'rgba(59, 130, 246, 0.12)' : 'var(--admin-bg-alt, #F1F5F9)'
            }

            const safeActionLink = n.action_url ? safeRelativeRedirect(n.action_url, '') : ''

            return (
              <div
                key={n.id}
                className="notif-item-card"
                onClick={() => handleViewNotification(n)}
                style={{
                  background: isUnread 
                    ? (n.priority === 'critical' ? 'rgba(239, 68, 68, 0.06)' : 'rgba(0, 184, 117, 0.06)')
                    : 'var(--admin-card-bg, #FFFFFF)',
                  border: isUnread
                    ? (n.priority === 'critical' ? '1.5px solid rgba(239, 68, 68, 0.45)' : '1.5px solid rgba(0, 184, 117, 0.45)')
                    : '1px solid var(--admin-border, #E2E8F0)',
                  borderLeft: isUnread
                    ? (n.priority === 'critical' ? '5px solid #EF4444' : '5px solid #00B875')
                    : '4px solid var(--admin-border, #CBD5E1)',
                  boxShadow: isUnread 
                    ? '0 4px 18px rgba(0, 184, 117, 0.08), 0 1px 3px rgba(0,0,0,0.02)' 
                    : '0 1px 3px rgba(0, 0, 0, 0.02)',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.boxShadow = isUnread 
                    ? '0 8px 24px rgba(0, 184, 117, 0.14)' 
                    : '0 6px 16px rgba(0, 0, 0, 0.06)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = isUnread 
                    ? '0 4px 18px rgba(0, 184, 117, 0.08), 0 1px 3px rgba(0,0,0,0.02)' 
                    : '0 1px 3px rgba(0, 0, 0, 0.02)'
                }}
              >
                <div className="notif-item-row">
                  <div className="notif-item-main">
                    <div className="notif-item-icon" style={{ background: getIconBg() }}>
                      {getIcon()}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5, flexWrap: 'wrap' }}>
                        <h4 className="notif-item-title" style={{
                          margin: 0,
                          fontWeight: isUnread ? 800 : 600,
                          fontSize: 15,
                          color: isUnread ? 'var(--admin-text, #0F172A)' : 'var(--admin-text-muted, #475569)'
                        }}>
                          {n.title}
                        </h4>

                        {/* Status Pills */}
                        {isUnread ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            background: '#DCFCE7',
                            color: '#15803D',
                            padding: '3px 10px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 800,
                            letterSpacing: '0.3px',
                            border: '1px solid #86EFAC'
                          }}>
                            <span style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: '#16A34A',
                              boxShadow: '0 0 0 2px rgba(22, 163, 74, 0.3)'
                            }} />
                            নতুন (Unread)
                          </span>
                        ) : (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            background: '#F8FAFC',
                            color: '#64748B',
                            padding: '2px 9px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 600,
                            border: '1px solid #E2E8F0'
                          }}>
                            ✓ পঠিত (Seen)
                          </span>
                        )}

                        {isInv && (
                          <span style={{
                            background: '#E0F2FE',
                            color: '#0369A1',
                            padding: '2px 9px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            border: '1px solid #BAE6FD',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4
                          }}>
                            🏥 সিট বরাদ্দ আমন্ত্রণ
                          </span>
                        )}
                      </div>

                      <p style={{
                        margin: '0 0 8px',
                        fontSize: 13.5,
                        color: isUnread ? '#334155' : '#64748B',
                        lineHeight: 1.5,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        wordBreak: 'break-word'
                      }}>
                        {getNotificationTeaser(n.message, 130)}
                      </p>

                      {/* Subtle Badge if custom note is attached */}
                      {typeof n.message === 'string' && (n.message.includes('হাসপাতালের বিশেষ বার্তা') || n.message.includes('response_note')) && (
                        <div style={{ marginBottom: 8 }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            background: '#ECFDF5',
                            border: '1px solid #A7F3D0',
                            color: '#065F46',
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontSize: 11.5,
                            fontWeight: 600
                          }}>
                            ✉️ হাসপাতালের বিশেষ বার্তা / অফার সংযুক্ত
                          </span>
                        </div>
                      )}

                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 16,
                        flexWrap: 'wrap',
                        fontSize: 12,
                        color: isUnread ? '#475569' : '#94A3B8'
                      }}>
                        {n.sender?.name && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: isUnread ? 700 : 500 }}>
                            <Building2 size={13} style={{ color: isUnread ? '#00B875' : '#94A3B8' }} />
                            {n.sender.name}
                          </span>
                        )}
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <Clock size={13} />
                          {n.created_at ? new Date(n.created_at).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          }) : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="notif-item-actions">
                    {isInv && isUnread ? (
                      <button
                        type="button"
                        style={{
                          padding: '8px 18px',
                          borderRadius: 10,
                          fontWeight: 700,
                          fontSize: 13,
                          background: '#00B875',
                          color: '#FFFFFF',
                          border: 'none',
                          boxShadow: '0 2px 8px rgba(0, 184, 117, 0.25)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          flexShrink: 0
                        }}
                      >
                        আমন্ত্রণ দেখুন
                      </button>
                    ) : safeActionLink ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          if (!n.is_read) handleMarkRead(n.id)
                          navigate(safeActionLink)
                        }}
                        style={{
                          padding: '8px 16px',
                          borderRadius: 10,
                          fontWeight: 700,
                          fontSize: 12.5,
                          background: isUnread ? '#00B875' : 'var(--admin-bg-alt, #F8FAFC)',
                          color: isUnread ? '#FFFFFF' : 'var(--admin-text, #0F172A)',
                          border: isUnread ? 'none' : '1px solid var(--admin-border, #E2E8F0)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          flexShrink: 0
                        }}
                      >
                        সরাসরি যান <ArrowUpRight size={14} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        style={{
                          padding: '7px 16px',
                          borderRadius: 10,
                          fontWeight: 600,
                          fontSize: 12.5,
                          background: 'var(--admin-card-bg, #FFFFFF)',
                          color: isUnread ? 'var(--admin-text, #0F172A)' : 'var(--admin-text-muted, #64748B)',
                          border: '1px solid var(--admin-border, #E2E8F0)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          flexShrink: 0
                        }}
                      >
                        বিস্তারিত পড়ুন
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Notification Detail Modal */}
      {selectedNotification && (() => {
        const isRejectedNotice = Boolean(
          selectedNotification.title?.includes('প্রত্যাখ্যাত') ||
          selectedNotification.message?.includes('প্রত্যাখ্যাত') ||
          selectedNotification.message?.includes('গ্রহণ করেননি')
        )
        const isAcceptedNotice = Boolean(
          selectedNotification.title?.includes('গৃহীত') ||
          selectedNotification.message?.includes('গৃহীত')
        )
        const isIncomingDoctorInvitation = Boolean(
          !isRejectedNotice &&
          !isAcceptedNotice &&
          selectedNotification.target_type !== 'hospital' &&
          (
            selectedNotification.type?.includes('invitation') ||
            (selectedNotification.title && selectedNotification.title.includes('নতুন') && selectedNotification.title.includes('আমন্ত্রণ')) ||
            (selectedNotification.message && selectedNotification.message.includes('আমন্ত্রণ জানিয়েছে'))
          )
        )

        const anyMatchingInvitation = isIncomingDoctorInvitation
          ? seatInvitations.find(inv => 
              (
                (selectedNotification.hospital_id && String(inv.hospital_id) === String(selectedNotification.hospital_id)) ||
                (selectedNotification.sent_by && String(inv.invited_by) === String(selectedNotification.sent_by)) ||
                (inv.hospital?.name && selectedNotification.title?.includes(inv.hospital.name)) ||
                (inv.hospital?.name && selectedNotification.message?.includes(inv.hospital.name))
              )
            ) || seatInvitations[0]
          : null

        const isInviteExpired = Boolean(
          anyMatchingInvitation &&
          (anyMatchingInvitation.status === 'expired' || 
           (anyMatchingInvitation.expires_at && new Date(anyMatchingInvitation.expires_at) < new Date()))
        )

        const matchingInvitation = (anyMatchingInvitation && !isInviteExpired && (anyMatchingInvitation.status === 'pending' || anyMatchingInvitation.status?.value === 'pending'))
          ? anyMatchingInvitation
          : null

        return (
          <div 
            className="admin-modal-overlay" 
            onClick={handleCloseModal} 
            style={{ 
              position: 'fixed', inset: 0, 
              background: 'rgba(15, 23, 42, 0.45)', 
              backdropFilter: 'blur(3px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', 
              zIndex: 99999, padding: 16 
            }}
          >
            <div 
              className="notif-detail-modal" 
              onClick={e => e.stopPropagation()} 
              style={{ 
                borderTop: `4px solid ${isRejectedNotice ? '#EF4444' : '#00B875'}`
              }}
            >
              {/* Clean Edge-to-Edge Modern Header */}
              <div style={{ 
                padding: '16px 18px 14px', 
                background: isRejectedNotice
                  ? 'linear-gradient(180deg, #FEF2F2 0%, #FFFFFF 100%)'
                  : 'linear-gradient(180deg, #F0FDF4 0%, #FFFFFF 100%)',
                borderBottom: '1px solid #F1F5F9', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between',
                gap: 12
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 12,
                    background: isRejectedNotice ? '#FEE2E2' : '#DCFCE7',
                    border: `1px solid ${isRejectedNotice ? '#FECACA' : '#86EFAC'}`,
                    color: isRejectedNotice ? '#DC2626' : '#059669',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    {isRejectedNotice ? <AlertTriangle size={20} strokeWidth={2.2} /> : <Bell size={19} strokeWidth={2.2} />}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <h4 style={{ margin: 0, fontSize: 14.5, fontWeight: 800, color: '#0F172A', lineHeight: 1.25 }}>
                      {selectedNotification.sender?.name || 'Doctor Booklet'}
                    </h4>
                    <span style={{ fontSize: 11.5, color: '#64748B', display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <Clock size={11.5} />
                      {selectedNotification.created_at ? new Date(selectedNotification.created_at).toLocaleString([], { 
                        month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' 
                      }) : ''}
                    </span>
                  </div>
                </div>

                <button 
                  type="button"
                  onClick={handleCloseModal}
                  aria-label="বন্ধ করুন"
                  style={{
                    width: 32, height: 32, borderRadius: '50%',
                    border: '1px solid #E2E8F0', background: '#FFFFFF',
                    cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    color: '#64748B', flexShrink: 0, transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#F1F5F9'; e.currentTarget.style.color = '#0F172A' }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#FFFFFF'; e.currentTarget.style.color = '#64748B' }}
                  title="বন্ধ করুন"
                >
                  <X size={16} strokeWidth={2.3} />
                </button>
              </div>
              
              {/* Clean Readable Message Body */}
              <div style={{ padding: '18px 18px 16px', maxHeight: 'calc(80vh - 140px)', overflowY: 'auto' }}>
                {/* Notice Title / Subject */}
                <h3 style={{ 
                  margin: '0 0 12px', 
                  fontSize: 16, 
                  fontWeight: 800, 
                  color: isRejectedNotice ? '#991B1B' : '#0F172A', 
                  lineHeight: 1.4 
                }}>
                  {selectedNotification.title}
                </h3>

                {/* Message Text inside calm soft container with subtle accent */}
                <div 
                  className="notification-html-body"
                  style={{ 
                    color: '#334155', 
                    fontSize: 13.8,
                    lineHeight: 1.65,
                    wordBreak: 'break-word',
                    background: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    borderLeft: `3.5px solid ${isRejectedNotice ? '#EF4444' : '#10B981'}`,
                    borderRadius: 12,
                    padding: '13px 15px'
                  }}
                  dangerouslySetInnerHTML={{ __html: formatNotificationMessage(selectedNotification.message) }}
                />

                {/* Fallback Custom Note Display if not already in message HTML */}
                {isIncomingDoctorInvitation && (matchingInvitation?.notes || matchingInvitation?.response_note) && !selectedNotification.message?.includes('হাসপাতালের বিশেষ বার্তা') && (
                  <div style={{
                    marginTop: 14,
                    background: '#F0FDF4',
                    border: '1px solid #A7F3D0',
                    borderLeft: '4px solid #10B981',
                    borderRadius: 10,
                    padding: '10px 14px',
                    fontSize: 13.5,
                    color: '#065F46',
                    lineHeight: 1.5
                  }}>
                    <strong style={{ display: 'inline', fontSize: 12, color: '#047857', marginRight: 4 }}>
                      💬 হাসপাতালের বিশেষ বার্তা / অফার:
                    </strong>
                    &ldquo;{(matchingInvitation.notes || matchingInvitation.response_note)?.replace(/\r?\n+/g, ' ').trim()}&rdquo;
                  </div>
                )}

                {/* Facilities Accordion Card (Only for Incoming Pending Doctor Invitation) */}
                {isIncomingDoctorInvitation && (
                  <div style={{
                    background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)',
                    border: '1.5px solid #a7f3d0',
                    borderRadius: 14,
                    padding: '16px 18px',
                    marginTop: 18,
                    boxShadow: '0 2px 8px rgba(16, 185, 129, 0.05)'
                  }}>
                    <div 
                      onClick={() => setShowFacilities(!showFacilities)}
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'space-between', 
                        cursor: 'pointer',
                        userSelect: 'none'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1, marginRight: 8 }}>
                        <span style={{ fontSize: 16 }}>🎁</span>
                        <span style={{ fontWeight: 800, fontSize: 13.5, color: '#065f46' }}>
                          এই প্রাতিষ্ঠানিক সিটের আওতায় প্রাপ্ত সুবিধাসমূহ
                        </span>
                      </div>
                      <button
                        type="button"
                        style={{
                          border: 'none',
                          background: 'rgba(5, 150, 105, 0.12)',
                          color: '#047857',
                          borderRadius: 6,
                          padding: '4px 10px',
                          fontSize: 11.5,
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          flexShrink: 0
                        }}
                      >
                        {showFacilities ? 'সংক্ষিপ্ত করুন' : 'সুবিধাসমূহ দেখুন'}
                        {showFacilities ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    </div>

                    {showFacilities && (
                      <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13, color: '#047857' }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                          <Award size={16} style={{ flexShrink: 0, color: '#059669', marginTop: 2 }} />
                          <div>
                            <strong style={{ color: '#065f46' }}>অফিসিয়াল পার্টনারশিপ:</strong> {matchingInvitation?.hospital?.name || selectedNotification.sender?.name || 'হাসপাতাল'}-এর পাবলিক প্রোফাইল ও ডিরেক্টরিতে আপনার অফিসিয়াল সংযুক্তি ও প্রাতিষ্ঠানিক ব্যাজ।
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                          <Users size={16} style={{ flexShrink: 0, color: '#059669', marginTop: 2 }} />
                          <div>
                            <strong style={{ color: '#065f46' }}>রোগী বৃদ্ধি ও রেফারেল:</strong> হাসপাতালের ওপিডি (OPD) ও প্রাতিষ্ঠানিক পেশেন্ট নেটওয়ার্ক থেকে সরাসরি রোগী প্রাপ্তির সুযোগ।
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                          <Calendar size={16} style={{ flexShrink: 0, color: '#059669', marginTop: 2 }} />
                          <div>
                            <strong style={{ color: '#065f46' }}>সমন্বিত চেম্বার ও রোস্টার:</strong> হাসপাতালের নিজস্ব ডেডিকেটেড শিডিউল এবং সেন্ট্রালাইজড অনলাইন/অফলাইন বুকিং সুবিধা।
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                          <ShieldCheck size={16} style={{ flexShrink: 0, color: '#059669', marginTop: 2 }} />
                          <div>
                            <strong style={{ color: '#065f46' }}>হাসপাতাল সহায়তা:</strong> ফ্রন্টডেস্ক অ্যাসিস্ট্যান্স ও ভেরিফাইড ক্লিনিক্যাল সাপোর্ট।
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div style={{ 
                padding: '13px 18px 16px', 
                borderTop: '1px solid #F1F5F9', 
                display: 'flex', 
                alignItems: 'center',
                justifyContent: isIncomingDoctorInvitation && matchingInvitation ? 'space-between' : 'flex-end',
                background: '#FFFFFF',
                gap: 10,
                flexWrap: 'wrap'
              }}>
                {isIncomingDoctorInvitation && matchingInvitation ? (
                  <>
                    <button 
                      type="button"
                      className="admin-btn admin-btn-outline" 
                      style={{ 
                        padding: '7px 14px', 
                        borderRadius: 8, 
                        fontWeight: 600,
                        fontSize: 12.5,
                        cursor: 'pointer',
                        background: '#FFFFFF',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6
                      }}
                      onClick={() => {
                        handleCloseModal()
                        navigate('/doctor/my-profile')
                      }}
                    >
                      <ExternalLink size={13} />
                      প্রোফাইলে দেখুন
                    </button>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button 
                        type="button"
                        disabled={submittingReject}
                        style={{ 
                          padding: '7px 16px', 
                          borderRadius: 8, 
                          fontWeight: 600,
                          fontSize: 13,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                          background: '#FEF2F2',
                          border: '1px solid #FCA5A5',
                          color: '#DC2626',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          transition: '0.15s'
                        }}
                        onClick={() => openRejectModal(matchingInvitation)}
                      >
                        <X size={14} />
                        প্রত্যাখ্যান
                      </button>

                      <button 
                        type="button"
                        disabled={respondingInviteId !== null}
                        style={{ 
                          padding: '7px 18px', 
                          borderRadius: 8, 
                          fontWeight: 700,
                          fontSize: 13,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                          background: '#00B875',
                          border: 'none',
                          color: '#FFFFFF',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          boxShadow: '0 2px 6px rgba(0, 184, 117, 0.3)',
                          transition: '0.15s'
                        }}
                        onClick={() => handleAcceptInvitation(matchingInvitation)}
                      >
                        <Check size={14} />
                        {respondingInviteId === matchingInvitation.id ? 'গ্রহণ করা হচ্ছে...' : 'গ্রহণ করুন (Accept)'}
                      </button>
                    </div>
                  </>
                ) : (isIncomingDoctorInvitation && isInviteExpired) ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 10 }}>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      background: '#FEF2F2',
                      border: '1px solid #FCA5A5',
                      color: '#DC2626',
                      padding: '6px 12px',
                      borderRadius: 8,
                      fontSize: 12.5,
                      fontWeight: 700
                    }}>
                      ⚠️ এই আমন্ত্রণের মেয়াদ উত্তীর্ণ হয়েছে (Expired)
                    </span>
                    <button 
                      type="button"
                      className="admin-btn admin-btn-outline" 
                      style={{ padding: '7px 20px', borderRadius: 8, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
                      onClick={handleCloseModal}
                    >
                      বন্ধ করুন
                    </button>
                  </div>
                ) : (() => {
                  const modalActionLink = selectedNotification.action_url
                    ? safeRelativeRedirect(selectedNotification.action_url, '')
                    : ''
                  return (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%' }}>
                      {modalActionLink && (
                        <button
                          type="button"
                          onClick={() => {
                            handleCloseModal()
                            navigate(modalActionLink)
                          }}
                          style={{
                            flex: 1.35,
                            height: 43,
                            padding: '0 14px',
                            borderRadius: 12,
                            fontWeight: 700,
                            fontSize: 13.5,
                            cursor: 'pointer',
                            background: 'linear-gradient(135deg, #00B875 0%, #059669 100%)',
                            border: 'none',
                            color: '#FFFFFF',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            textAlign: 'center',
                            gap: 6,
                            boxShadow: '0 4px 12px rgba(0, 184, 117, 0.28)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <span>বিস্তারিত দেখুন</span>
                          <ArrowUpRight size={15} style={{ flexShrink: 0 }} />
                        </button>
                      )}
                      <button 
                        type="button"
                        style={{ 
                          flex: 1,
                          height: 43,
                          padding: '0 14px', 
                          borderRadius: 12, 
                          fontWeight: 700,
                          fontSize: 13.5,
                          cursor: 'pointer',
                          background: '#F1F5F9',
                          color: '#334155',
                          border: '1px solid #E2E8F0',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          textAlign: 'center',
                          whiteSpace: 'nowrap',
                        }}
                        onClick={handleCloseModal}
                      >
                        বন্ধ করুন
                      </button>
                    </div>
                  )
                })()}
              </div>
            </div>
          </div>
        )
      })()}

      {/* Rejection Reason Modal */}
      {rejectModalOpen && (
        <div 
          className="admin-modal-overlay" 
          onClick={() => !submittingReject && setRejectModalOpen(false)}
          style={{
            position: 'fixed', inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 100000, padding: 16
          }}
        >
          <div 
            className="admin-modal"
            onClick={e => e.stopPropagation()}
            style={{
              maxWidth: 480,
              width: '100%',
              background: '#FFFFFF',
              borderRadius: 18,
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              overflow: 'hidden',
              border: '1px solid #E2E8F0'
            }}
          >
            {/* Header */}
            <div style={{
              padding: '18px 24px',
              borderBottom: '1px solid #F1F5F9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#FFF5F5'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: '50%',
                  background: '#FEE2E2',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#DC2626', flexShrink: 0
                }}>
                  <AlertTriangle size={18} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#991B1B' }}>
                    আমন্ত্রণ প্রত্যাখ্যানের কারণ
                  </h4>
                  <span style={{ fontSize: 12, color: '#DC2626' }}>
                    {rejectingInvitation?.hospital?.name || 'হাসপাতাল'}-এর জন্য কারণ উল্লেখ করুন
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={submittingReject}
                onClick={() => setRejectModalOpen(false)}
                style={{
                  border: 'none', background: 'transparent',
                  cursor: 'pointer', color: '#94A3B8', fontSize: 16
                }}
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div style={{ padding: '22px 24px' }}>
              <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#475569', lineHeight: 1.6 }}>
                হাসপাতাল কর্তৃপক্ষকে জানাতে আপনি কেন আমন্ত্রণটি গ্রহণ করতে পারছেন না তা নির্বাচন করুন বা লিখে দিন:
              </p>

              {/* Presets */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                {REJECT_PRESETS.map((preset, idx) => {
                  const isSelected = rejectReason === preset
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={submittingReject}
                      onClick={() => setRejectReason(preset)}
                      style={{
                        textAlign: 'left',
                        padding: '9px 14px',
                        borderRadius: 10,
                        fontSize: 12.5,
                        fontWeight: isSelected ? 700 : 500,
                        border: isSelected ? '1.5px solid #EF4444' : '1px solid #E2E8F0',
                        background: isSelected ? '#FEF2F2' : '#F8FAFC',
                        color: isSelected ? '#991B1B' : '#334155',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {isSelected ? '✓ ' : '• '} {preset}
                    </button>
                  )
                })}
              </div>

              {/* Custom Text Area */}
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 6 }}>
                  অথবা বিস্তারিত মন্তব্য / কারণ লিখুন:
                </label>
                <textarea
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="যেমন: বর্তমানে চেম্বার শিডিউল ব্যস্ত, আগামী মাসে আলোচনা করতে পারি..."
                  disabled={submittingReject}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid #CBD5E1',
                    fontSize: 13,
                    outline: 'none',
                    resize: 'vertical',
                    fontFamily: 'inherit',
                    color: '#0F172A'
                  }}
                  onFocus={e => e.target.style.borderColor = '#EF4444'}
                  onBlur={e => e.target.style.borderColor = '#CBD5E1'}
                />
              </div>
            </div>

            {/* Footer */}
            <div style={{
              padding: '14px 24px',
              borderTop: '1px solid #F1F5F9',
              background: '#FAFBFD',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 10
            }}>
              <button
                type="button"
                disabled={submittingReject}
                onClick={() => setRejectModalOpen(false)}
                className="admin-btn admin-btn-outline"
                style={{ padding: '8px 18px', borderRadius: 8, fontSize: 13, background: '#FFFFFF' }}
              >
                বাতিল করুন
              </button>

              <button
                type="button"
                disabled={submittingReject}
                onClick={submitRejection}
                style={{
                  padding: '8px 20px',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 700,
                  border: 'none',
                  background: '#DC2626',
                  color: '#FFFFFF',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  boxShadow: '0 2px 8px rgba(220, 38, 38, 0.3)'
                }}
              >
                {submittingReject ? 'প্রত্যাখ্যান করা হচ্ছে...' : '✕ নিশ্চিতভাবে প্রত্যাখ্যান করুন'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
