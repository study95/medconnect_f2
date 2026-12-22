import React, { memo } from 'react'
import {
  Star,
  MessageSquare,
  ShieldAlert,
  CheckCircle,
  Bell,
  Building2,
  CreditCard,
  UserPlus,
  Mail,
  CalendarOff,
  CalendarCheck,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react'
import { formatReviewDate } from '../../features/reviews/mappers'

/**
 * Renders an individual notification card for public navbar & admin/portal header.
 * Supports Light & Dark themes via CSS variables, priority accents, and deep-link hints.
 */
const NotificationItem = memo(function NotificationItem({
  notification,
  onMarkRead,
  onClick,
}) {
  if (!notification) return null

  const isRead = Boolean(notification.is_read || notification.read_at)
  const data = notification.data || {}
  const type = String(notification.type || data.type || 'system')
  const category = String(notification.category || data.category || 'general')
  const priority = String(notification.priority || data.priority || 'normal')
  const actionUrl = notification.action_url || data.action_url || null

  const getVisuals = () => {
    if (priority === 'critical' || category === 'security' || type === 'error') {
      return {
        icon: <ShieldAlert size={16} color="#EF4444" />,
        bg: 'rgba(239, 68, 68, 0.12)',
        accent: '#EF4444',
      }
    }
    if (category === 'billing' || type.includes('payment') || type.includes('commission')) {
      return {
        icon: <CreditCard size={16} color="#D97706" />,
        bg: 'rgba(245, 158, 11, 0.14)',
        accent: '#D97706',
      }
    }
    if (category === 'appointments') {
      return {
        icon: <CalendarCheck size={16} color="#00B875" />,
        bg: 'rgba(0, 184, 117, 0.14)',
        accent: '#00B875',
      }
    }
    if (category === 'account') {
      return {
        icon: <ShieldCheck size={16} color="#10B981" />,
        bg: 'rgba(16, 185, 129, 0.14)',
        accent: '#10B981',
      }
    }
    if (category === 'onboarding') {
      return {
        icon: <UserPlus size={16} color="#0284C7" />,
        bg: 'rgba(2, 132, 199, 0.12)',
        accent: '#0284C7',
      }
    }
    if (category === 'invitations' || type.includes('invitation') || (notification.title && notification.title.includes('আমন্ত্রণ'))) {
      return {
        icon: <Building2 size={16} color="#00A88C" />,
        bg: 'rgba(0, 168, 140, 0.12)',
        accent: '#00A88C',
      }
    }
    if (category === 'reviews' || type.includes('Review') || data.title?.includes('Review')) {
      return {
        icon: <Star size={16} color="#F59E0B" fill="#F59E0B" />,
        bg: 'rgba(245, 158, 11, 0.14)',
        accent: '#F59E0B',
      }
    }
    if (category === 'support') {
      return {
        icon: <Mail size={16} color="#6366F1" />,
        bg: 'rgba(99, 102, 241, 0.12)',
        accent: '#6366F1',
      }
    }
    if (category === 'operations') {
      return {
        icon: <CalendarOff size={16} color="#0D9488" />,
        bg: 'rgba(13, 148, 136, 0.12)',
        accent: '#0D9488',
      }
    }
    if (type.includes('Reply') || data.title?.includes('Reply')) {
      return {
        icon: <MessageSquare size={16} color="#3B82F6" />,
        bg: 'rgba(59, 130, 246, 0.12)',
        accent: '#3B82F6',
      }
    }
    if (type === 'success' || type.includes('Status') || data.title?.includes('Approved')) {
      return {
        icon: <CheckCircle size={16} color="#10B981" />,
        bg: 'rgba(16, 185, 129, 0.12)',
        accent: '#10B981',
      }
    }
    return {
      icon: <Bell size={16} color="#64748B" />,
      bg: 'rgba(100, 116, 139, 0.12)',
      accent: '#00B875',
    }
  }

  const visuals = getVisuals()
  const title = notification.title || data.title || 'New Notification'
  const rawMessage = notification.message || data.message || data.comment_preview || ''

  const teaser = typeof rawMessage === 'string'
    ? rawMessage
        .split(/<div style=/i)[0]
        .replace(/<[^>]*>/g, ' ')
        .replace(/&ldquo;|&rdquo;|&quot;/g, '"')
        .replace(/&lsquo;|&rsquo;/g, "'")
        .replace(/&amp;/g, '&')
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    : ''

  const hasCustomNote = typeof rawMessage === 'string' && (rawMessage.includes('হাসপাতালের বিশেষ বার্তা') || rawMessage.includes('response_note'))
  const createdAt = notification.created_at || data.created_at

  return (
    <div
      onClick={() => {
        if (onClick) {
          onClick(notification)
        } else if (!isRead && onMarkRead) {
          onMarkRead(notification.id)
        }
      }}
      className="p-3 d-flex align-items-start gap-3"
      style={{
        cursor: 'pointer',
        width: '100%',
        boxSizing: 'border-box',
        overflow: 'hidden',
        borderBottom: '1px solid var(--admin-border, rgba(15, 23, 42, 0.08))',
        borderLeft: !isRead ? `3px solid ${visuals.accent}` : '3px solid transparent',
        background: !isRead
          ? (priority === 'critical' ? 'rgba(239, 68, 68, 0.06)' : 'rgba(0, 184, 117, 0.05)')
          : 'var(--admin-card-bg, #ffffff)',
        transition: 'background 0.15s ease',
      }}
    >
      <div
        className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 mt-1"
        style={{
          width: '34px',
          height: '34px',
          background: visuals.bg,
        }}
      >
        {visuals.icon}
      </div>

      <div style={{ flex: '1 1 0%', minWidth: 0, overflow: 'hidden' }}>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-1" style={{ minWidth: 0 }}>
          <div
            className="small"
            style={{
              flex: '1 1 auto',
              minWidth: 0,
              fontWeight: !isRead ? 700 : 600,
              lineHeight: 1.35,
              whiteSpace: 'normal',
              wordBreak: 'break-word',
              overflowWrap: 'anywhere',
              color: !isRead ? 'var(--admin-text, #0f172a)' : 'var(--admin-text-muted, #64748b)',
            }}
          >
            {title}
          </div>
          {!isRead && (
            <span
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                background: visuals.accent,
                flexShrink: 0,
                marginTop: '5px',
              }}
              title="Unread"
            />
          )}
        </div>

        {teaser && (
          <p
            className="mb-1 lh-base"
            style={{
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              fontSize: '12px',
              lineHeight: 1.45,
              whiteSpace: 'normal',
              wordBreak: 'break-word',
              overflowWrap: 'anywhere',
              color: 'var(--admin-text-muted, #64748b)',
            }}
          >
            {teaser}
          </p>
        )}

        {hasCustomNote && (
          <div style={{ marginBottom: '4px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: '10.5px',
                fontWeight: 600,
                background: 'rgba(16, 185, 129, 0.12)',
                color: '#047857',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                padding: '1px 6px',
                borderRadius: '5px',
              }}
            >
              ✉️ বিশেষ বার্তা সংযুক্ত
            </span>
          </div>
        )}

        <div className="d-flex align-items-center justify-content-between gap-2" style={{ fontSize: '0.72rem', color: 'var(--admin-text-muted, #64748b)' }}>
          <span>{formatReviewDate(createdAt)}</span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 2,
              fontWeight: 700,
              color: '#00A88C',
              fontSize: '11px',
              whiteSpace: 'nowrap',
            }}
          >
            দেখুন <ArrowUpRight size={11} />
          </span>
        </div>
      </div>
    </div>
  )
})

export default NotificationItem
