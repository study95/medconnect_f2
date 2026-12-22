// DashboardPage.jsx — Enterprise Executive Health System Command Center
// Inspired by Google Cloud Console & Stripe Dashboard Architecture: High-Density, Zero-Clutter, Action-Oriented
import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { toast } from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import { useSubscription } from '../../context/SubscriptionContext'
import { getDashboardStats, getDashboardAnalytics, getSystemTelemetry } from '../../api/adminApi'
import { getAuditLogs } from '../../api/auditApi'
import { queryKeys } from '../../lib/queryKeys'
import { DashboardSkeleton } from '../../components/common/Skeletons'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import {
  DollarSign, Calendar, Stethoscope, Users, Building2,
  CheckCircle2, AlertCircle, ArrowUpRight, RefreshCw, ShieldCheck,
  ChevronRight, Clock, FileText, ArrowRight, Activity, ShieldAlert,
  MessageSquare, Zap, Shield
} from 'lucide-react'

const RANGE_OPTIONS = [
  { key: 'day', label: '30D' },
  { key: 'week', label: '12W' },
  { key: 'month', label: '12M' },
]

// Professional clean tooltip
function MetricTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'var(--admin-card-bg)',
      padding: '10px 14px', borderRadius: 8,
      border: '1px solid var(--admin-border)',
      boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
      fontSize: 12,
      fontFamily: 'inherit'
    }}>
      <div style={{ fontWeight: 600, color: 'var(--admin-text-muted)', marginBottom: 6 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, margin: '3px 0' }}>
          <span style={{ color: p.color, fontWeight: 600 }}>{p.name}:</span>
          <span style={{ fontWeight: 800, color: 'var(--admin-text)', fontVariantNumeric: 'tabular-nums' }}>
            {p.dataKey === 'Revenue' ? `৳${Number(p.value).toLocaleString()}` : Number(p.value).toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  )
}

// Executive KPI Metric Card (Stripe-Style)
function ExecutiveMetricCard({ title, value, subtext, icon: Icon, badge, trendPositive, to }) {
  const card = (
    <div
      className="exec-kpi-card"
      style={{
        background: 'var(--admin-card-bg)',
        border: '1px solid var(--admin-border)',
        borderRadius: 14,
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'all 0.2s ease',
        cursor: to ? 'pointer' : 'default',
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: 160,
        boxSizing: 'border-box'
      }}
      onMouseEnter={e => { if (to) e.currentTarget.style.borderColor = 'var(--admin-primary)' }}
      onMouseLeave={e => { if (to) e.currentTarget.style.borderColor = 'var(--admin-border)' }}
    >
      <div className="exec-kpi-head" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
        <span className="exec-kpi-title" style={{ fontSize: 13, fontWeight: 600, color: 'var(--admin-text-muted)', letterSpacing: '0.2px', minWidth: 0 }}>
          {title}
        </span>
        <div className="exec-kpi-icon" style={{
          width: 32, height: 32, borderRadius: 8,
          background: 'var(--admin-bg)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--admin-text-muted)',
          flexShrink: 0
        }}>
          <Icon size={16} />
        </div>
      </div>

      <div className="exec-kpi-val-row" style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, margin: 'auto 0', flexWrap: 'wrap' }}>
        <div className="exec-kpi-val" style={{
          fontSize: 26, fontWeight: 800, color: 'var(--admin-text)',
          fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.5px', lineHeight: 1.1
        }}>
          {value}
        </div>
        {badge && (
          <span className="exec-kpi-badge" style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 11, fontWeight: 700, height: 22, padding: '0 8px', borderRadius: 6,
            background: trendPositive ? 'rgba(0, 184, 117, 0.1)' : 'rgba(245, 158, 11, 0.1)',
            color: trendPositive ? '#00B875' : '#D97706',
            lineHeight: 1,
            fontVariantNumeric: 'tabular-nums',
            whiteSpace: 'nowrap'
          }}>
            {badge}
          </span>
        )}
      </div>

      <div className="exec-kpi-foot" style={{
        marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--admin-border)',
        fontSize: 12, color: 'var(--admin-text-muted)', fontWeight: 500,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6
      }}>
        <span className="exec-kpi-sub" style={{ minWidth: 0 }}>{subtext}</span>
        {to && <ArrowUpRight size={13} color="var(--admin-text-muted)" style={{ flexShrink: 0 }} />}
      </div>
    </div>
  )

  return to ? <Link to={to} style={{ textDecoration: 'none', display: 'flex', width: '100%', height: '100%', minWidth: 0 }}>{card}</Link> : card
}

// Executive Subscription Cycle Tracker Card
function SubscriptionCycleCard({ info, to }) {
  const {
    planName = 'কোনো সক্রিয় প্যাকেজ নেই',
    totalDays = 0,
    daysUsed = 0,
    daysRemaining = 0,
    percentUsed = 0,
    isTrial = false,
    isExpired = false,
    hasNoPlan = false,
    isInstitutional = false,
    hospitalName = null,
    status = 'none',
  } = info || {}

  const isLoadingPlan = status === 'loading'
  const isUnassigned = !isLoadingPlan && (hasNoPlan || (status === 'none' && !isExpired))

  // Determine status color theme
  let statusBadgeColor = '#10B981'
  let statusBadgeBg = 'rgba(16, 185, 129, 0.1)'
  let statusBadgeText = 'সক্রিয়'
  let progressGradient = 'linear-gradient(90deg, #00A88C, #00C9A7)'

  if (isLoadingPlan) {
    statusBadgeColor = '#64748B'
    statusBadgeBg = 'rgba(100, 116, 139, 0.1)'
    statusBadgeText = 'যাচাই চলছে'
    progressGradient = '#94A3B8'
  } else if (isUnassigned) {
    statusBadgeColor = '#D97706'
    statusBadgeBg = 'rgba(245, 158, 11, 0.1)'
    statusBadgeText = 'প্যাকেজ নেই'
    progressGradient = '#F59E0B'
  } else if (isExpired) {
    statusBadgeColor = '#EF4444'
    statusBadgeBg = 'rgba(239, 68, 68, 0.1)'
    statusBadgeText = 'মেয়াদোত্তীর্ণ'
    progressGradient = '#EF4444'
  } else if (daysRemaining <= 3) {
    statusBadgeColor = '#EF4444'
    statusBadgeBg = 'rgba(239, 68, 68, 0.1)'
    statusBadgeText = `${daysRemaining} দিন বাকি`
    progressGradient = 'linear-gradient(90deg, #F87171, #EF4444)'
  } else if (daysRemaining <= 7) {
    statusBadgeColor = '#D97706'
    statusBadgeBg = 'rgba(245, 158, 11, 0.1)'
    statusBadgeText = `${daysRemaining} দিন বাকি`
    progressGradient = 'linear-gradient(90deg, #FBBF24, #F59E0B)'
  } else if (isTrial) {
    statusBadgeColor = '#00A88C'
    statusBadgeBg = 'rgba(0, 168, 140, 0.1)'
    statusBadgeText = 'ট্রায়াল চলছে'
    progressGradient = 'linear-gradient(90deg, #00A88C, #00C9A7)'
  }

  const card = (
    <div
      style={{
        background: 'var(--admin-card-bg)',
        border: '1px solid var(--admin-border)',
        borderRadius: 14,
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'all 0.2s ease',
        cursor: 'pointer',
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: 160,
        boxSizing: 'border-box'
      }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--admin-primary)' }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--admin-border)' }}
    >
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--admin-text-muted)', letterSpacing: '0.2px' }}>
          সক্রিয় প্যাকেজ
        </span>
        <div style={{
          width: 32, height: 32, borderRadius: 8,
          background: 'rgba(0, 168, 140, 0.08)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#00A88C'
        }}>
          <Zap size={16} />
        </div>
      </div>

      {/* Plan Name & Status Badge + Progress (Middle section) */}
      <div style={{ margin: 'auto 0', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
          <div
            title={planName}
            style={{
              fontSize: 16, fontWeight: 800, color: 'var(--admin-text)',
              letterSpacing: '-0.3px', lineHeight: 1.2,
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '62%'
            }}
          >
            {planName}
          </div>
          <span style={{
            fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 6,
            background: statusBadgeBg,
            color: statusBadgeColor,
            display: 'inline-flex', alignItems: 'center', gap: 5,
            whiteSpace: 'nowrap'
          }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: statusBadgeColor }} />
            {statusBadgeText}
          </span>
        </div>

        {/* Progress Bar & Day Usage */}
        <div>
          <div style={{
            width: '100%', height: 6, borderRadius: 999,
            background: 'var(--admin-border)',
            overflow: 'hidden', position: 'relative'
          }}>
            <div style={{
              width: `${percentUsed}%`, height: '100%',
              borderRadius: 999,
              background: progressGradient,
              transition: 'width 0.4s ease'
            }} />
          </div>

          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            marginTop: 6, fontSize: 11, color: 'var(--admin-text-muted)'
          }}>
            {isLoadingPlan ? (
              <span>প্যাকেজের তথ্য লোড হচ্ছে...</span>
            ) : isUnassigned ? (
              <>
                <span>কোনো প্যাকেজ সক্রিয় নেই</span>
                <span style={{ fontWeight: 600, color: '#D97706' }}>প্ল্যান শুরু করুন</span>
              </>
            ) : (
              <>
                <span>
                  {totalDays > 0 ? (
                    <>
                      <strong style={{ color: 'var(--admin-text)', fontWeight: 700 }}>{daysUsed}</strong>/{totalDays} দিন ব্যবহৃত
                    </>
                  ) : 'মেয়াদ শেষ'}
                </span>
                <span style={{ fontWeight: 600, color: isExpired ? '#EF4444' : undefined }}>
                  {isExpired ? 'মেয়াদ শেষ (০ দিন)' : `${daysRemaining} দিন বাকি (${percentUsed}%)`}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Footer Link */}
      <div style={{
        marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--admin-border)',
        fontSize: 12, color: 'var(--admin-text-muted)', fontWeight: 500,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between'
      }}>
        <span>
          {isUnassigned
            ? 'নতুন প্ল্যান বেছে নিন'
            : isExpired
            ? (isInstitutional ? 'হাসপাতালের প্যাকেজের মেয়াদ শেষ' : 'প্যাকেজের মেয়াদ শেষ')
            : (isInstitutional ? 'প্রাতিষ্ঠানিক সিট বিস্তারিত' : 'প্ল্যান ও রিনিউয়াল ম্যানেজ')}
        </span>
        <ArrowUpRight size={13} color="var(--admin-text-muted)" />
      </div>
    </div>
  )

  return to ? <Link to={to} style={{ textDecoration: 'none', display: 'flex', width: '100%', height: '100%' }}>{card}</Link> : card
}

export default function DashboardPage() {
  const { isAdmin, isDoctor, isManager, user } = useAuth()
  const subscriptionContext = useSubscription()
  const [range, setRange] = useState('month')
  const [inboundTab, setInboundTab] = useState('doctors') // 'doctors' | 'hospitals' | 'tickets' | 'reports' | 'commissions'
  const [ledgerTab, setLedgerTab] = useState('bookings') // 'bookings' | 'audit'
  const [isManualRefreshing, setIsManualRefreshing] = useState(false)

  // Custom Month & Year trend filter state
  const currentYear = useMemo(() => new Date().getFullYear(), [])
  const [trendYear, setTrendYear] = useState(String(new Date().getFullYear()))
  const [trendMonth, setTrendMonth] = useState('all') // 'all' or '1'..'12'
  const [isCustomTrend, setIsCustomTrend] = useState(false)

  // Smart User-Scoped Session Key for Instant 0ms Load
  const todayDateStr = useMemo(() => new Date().toISOString().slice(0, 10), [])
  const actorId = useMemo(() => {
    if (user?.id || user?.public_id) return user.id || user.public_id
    try {
      const saved = localStorage.getItem('user')
      if (saved) {
        const parsed = JSON.parse(saved)
        return parsed?.id || parsed?.public_id || 'guest'
      }
    } catch {}
    return 'guest'
  }, [user])
  const sessionCacheKey = `db_kpi_snapshot_${actorId}_${todayDateStr}`

  const { data: stats = null, isLoading: loading, isFetching: statsFetching, refetch: refetchStats } = useQuery({
    queryKey: queryKeys.dashboard.stats(),
    queryFn: async () => {
      try {
        const res = await getDashboardStats()
        const fetchedData = res.data?.data || null
        if (fetchedData && typeof window !== 'undefined') {
          try {
            // Persist lightweight snapshot for instant 0ms reload (omit deep activity lists)
            const snapshot = { ...fetchedData }
            delete snapshot.recent_activities
            sessionStorage.setItem(sessionCacheKey, JSON.stringify(snapshot))
          } catch {}
        }
        return fetchedData
      } catch (err) {
        console.error('Stats fetch error:', err)
        return null
      }
    },
    initialData: () => {
      if (typeof window === 'undefined') return undefined
      try {
        const cached = sessionStorage.getItem(sessionCacheKey)
        if (cached) {
          return JSON.parse(cached)
        }
      } catch {}
      return undefined
    },
    staleTime: 0,
    refetchOnMount: 'always',
    refetchInterval: 3 * 60 * 1000, // 3 minutes silent background auto-sync
    refetchIntervalInBackground: false, // PAUSE when tab is hidden or browser minimized
  })

  // Lightweight cached system telemetry query (Admin only, 60s background sync)
  const { data: telemetry = null } = useQuery({
    queryKey: ['admin', 'telemetry', 'summary'],
    queryFn: async () => {
      try {
        const res = await getSystemTelemetry()
        return res.data?.data || null
      } catch {
        return null
      }
    },
    enabled: !!isAdmin,
    staleTime: 60 * 1000,
    refetchInterval: 60 * 1000,
    refetchIntervalInBackground: false,
  })

  // Lazy-loaded Security & Governance Audit Log Stream (Admin only, 45s cache)
  const { data: auditLogs = [], isLoading: auditLoading } = useQuery({
    queryKey: ['admin', 'audit-logs', 'recent-stream'],
    queryFn: async () => {
      try {
        const res = await getAuditLogs({ per_page: 6 })
        return res.data?.data?.data || res.data?.data || []
      } catch {
        return []
      }
    },
    enabled: !!isAdmin && ledgerTab === 'audit',
    staleTime: 45 * 1000,
  })

  const subInfo = useMemo(() => {
    // 1. From backend stats API if available (handles active, trialing, expired, and none truthfully)
    if (stats?.subscription) {
      const s = stats.subscription
      const hasSub = Boolean(s.has_subscription)
      const isExpired = Boolean(s.is_expired)
      const hasNoPlan = !hasSub && !isExpired && (s.status === 'none' || !s.has_previous_subscription)
      const totalDays = Math.max(0, Number(s.total_days ?? 0))
      const daysRemaining = isExpired || hasNoPlan ? 0 : Math.max(0, Number(s.days_remaining ?? 0))
      const daysUsed = totalDays > 0
        ? Math.max(0, Math.min(totalDays, Number(s.days_used ?? (totalDays - daysRemaining))))
        : 0
      const percentUsed = totalDays > 0
        ? Math.min(100, Math.max(0, Number(s.percent_used ?? Math.round((daysUsed / totalDays) * 100))))
        : (isExpired ? 100 : 0)

      return {
        planName: s.plan_name || (hasNoPlan ? 'কোনো সক্রিয় প্যাকেজ নেই' : (s.is_trial ? 'ফ্রি ট্রায়াল' : 'স্ট্যান্ডার্ড প্যাকেজ')),
        totalDays,
        daysUsed,
        daysRemaining,
        percentUsed,
        isTrial: Boolean(s.is_trial),
        isExpired,
        hasNoPlan,
        isInstitutional: Boolean(s.is_institutional),
        hospitalName: s.hospital_name || null,
        status: s.status || (hasNoPlan ? 'none' : (isExpired ? 'expired' : 'active'))
      }
    }

    // 2. From SubscriptionContext once loaded
    if (subscriptionContext?.loaded) {
      if (subscriptionContext.hasNoPlan) {
        return {
          planName: 'কোনো সক্রিয় প্যাকেজ নেই',
          totalDays: 0,
          daysUsed: 0,
          daysRemaining: 0,
          percentUsed: 0,
          isTrial: false,
          isExpired: false,
          hasNoPlan: true,
          status: 'none'
        }
      }

      const sub = subscriptionContext.subscription
      const isTrial = Boolean(subscriptionContext.isTrial)
      const isExpired = Boolean(subscriptionContext.isExpired)

      const startsAt = sub?.current_period_starts_at ? new Date(sub.current_period_starts_at) : null
      const endsAt = sub?.current_period_ends_at ? new Date(sub.current_period_ends_at) : null
      const now = new Date()

      let totalDays = Number(subscriptionContext.totalDays) || 0
      if (totalDays <= 0 && startsAt && endsAt) {
        const diffMs = endsAt.getTime() - startsAt.getTime()
        totalDays = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)))
      }

      let remaining = subscriptionContext.daysRemaining
      if (remaining === null && endsAt) {
        remaining = Math.max(0, Math.ceil((endsAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
      }
      const safeRemaining = isExpired ? 0 : Math.max(0, Number(remaining ?? 0))
      if (totalDays <= 0 && safeRemaining > 0) {
        totalDays = safeRemaining
      }

      const safeUsed = totalDays > 0 ? Math.max(0, Math.min(totalDays, totalDays - safeRemaining)) : 0
      const percentUsed = totalDays > 0
        ? Math.min(100, Math.max(0, Math.round((safeUsed / totalDays) * 100)))
        : (isExpired ? 100 : 0)

      return {
        planName: subscriptionContext.planName || (isTrial ? 'ফ্রি ট্রায়াল' : 'স্ট্যান্ডার্ড প্যাকেজ'),
        totalDays,
        daysUsed: safeUsed,
        daysRemaining: safeRemaining,
        percentUsed,
        isTrial,
        isExpired,
        hasNoPlan: false,
        status: isExpired ? 'expired' : (isTrial ? 'trialing' : 'active')
      }
    }

    // 3. Neutral loading fallback (never invent fake 14-day trial numbers)
    return {
      planName: 'প্যাকেজ যাচাই হচ্ছে...',
      totalDays: 0,
      daysUsed: 0,
      daysRemaining: 0,
      percentUsed: 0,
      isTrial: false,
      isExpired: false,
      hasNoPlan: false,
      status: 'loading'
    }
  }, [stats?.subscription, subscriptionContext])

  const analyticsParams = useMemo(() => {
    if (isCustomTrend) {
      return { year: trendYear, month: trendMonth }
    }
    return { range }
  }, [isCustomTrend, trendYear, trendMonth, range])

  const analyticsCacheKey = `db_analytics_snapshot_${actorId}_${isCustomTrend ? `${trendYear}_${trendMonth}` : range}`

  const { data: analytics = null, isLoading: analyticsLoading, isFetching: analyticsFetching, refetch: refetchAnalytics } = useQuery({
    queryKey: queryKeys.dashboard.analytics(analyticsParams),
    queryFn: async () => {
      try {
        const res = await getDashboardAnalytics(analyticsParams)
        const data = res.data?.data || null
        if (data && typeof window !== 'undefined') {
          try {
            sessionStorage.setItem(analyticsCacheKey, JSON.stringify(data))
          } catch {}
        }
        return data
      } catch (err) {
        console.error('Analytics fetch error:', err)
        return null
      }
    },
    initialData: () => {
      if (typeof window === 'undefined') return undefined
      try {
        const cached = sessionStorage.getItem(analyticsCacheKey)
        if (cached) {
          return JSON.parse(cached)
        }
      } catch {}
      return undefined
    },
    placeholderData: keepPreviousData,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchInterval: 3 * 60 * 1000,
    refetchIntervalInBackground: false,
  })

  // Only show loading spinner on the button when manual refresh is clicked
  const isRefreshing = isManualRefreshing

  const handleRefresh = async () => {
    if (isRefreshing) return
    setIsManualRefreshing(true)
    try {
      await Promise.all([
        refetchStats ? refetchStats() : Promise.resolve(),
        refetchAnalytics ? refetchAnalytics() : Promise.resolve(),
        subscriptionContext?.refreshSubscription ? subscriptionContext.refreshSubscription() : Promise.resolve()
      ])
      toast.success('ড্যাশবোর্ড তথ্য আপডেট হয়েছে', { id: 'dash-refresh', duration: 2500 })
    } catch {
      toast.error('তথ্য রিফ্রেশ করতে সমস্যা হয়েছে')
    } finally {
      setTimeout(() => {
        setIsManualRefreshing(false)
      }, 500)
    }
  }

  // Format label for chart timeline
  const formatLabel = (period) => {
    if (!period) return ''
    if (isCustomTrend && trendMonth !== 'all') {
      const parts = String(period).split('-')
      if (parts.length === 3) {
        return `${parseInt(parts[2], 10)} তারিখ`
      }
      const d = new Date(period)
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }
    if (range === 'day') {
      const d = new Date(period)
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }
    if (range === 'week') return String(period).replace(/^\d{4}-/, '')
    if (range === 'month' || (isCustomTrend && trendMonth === 'all')) {
      const parts = String(period).split('-')
      if (parts.length >= 2) {
        const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
        return `${months[parseInt(parts[1])-1] || ''} '${parts[0]?.slice(2) || ''}`
      }
    }
    return period
  }

  // Combined chart dataset
  const combinedTrendData = useMemo(() => {
    const appts = analytics?.appointments?.trend || []
    const payments = analytics?.payments?.paid || []

    return appts.map((item, idx) => ({
      name: formatLabel(item.period),
      Appointments: item.value || 0,
      Revenue: payments[idx]?.value || 0,
      Completed: analytics?.appointments?.by_status?.completed?.find(x => x.period === item.period)?.value || 0,
    }))
  }, [analytics, range, isCustomTrend, trendMonth])

  // Action desk critical items
  const actionItems = useMemo(() => {
    const list = []
    if (stats?.action_required?.inactive_doctors > 0) {
      list.push({
        id: 'doc',
        title: 'ডাক্তার প্রোফাইল যাচাইকরণ',
        description: `${stats.action_required.inactive_doctors} জন নতুন ডাক্তারের তথ্য ও BMDC সনদ যাচাই বাকি`,
        linkText: 'যাচাই করুন',
        to: '/admin/doctors?is_active=0',
        severity: 'amber'
      })
    }
    if (stats?.action_required?.inactive_hospitals > 0) {
      list.push({
        id: 'hosp',
        title: 'হাসপাতাল সক্রিয়করণ',
        description: `${stats.action_required.inactive_hospitals} টি হাসপাতালের অনবোর্ডিং অনুমোদন অপেক্ষমান`,
        linkText: 'অনুমোদন দিন',
        to: '/admin/hospitals?is_active=0',
        severity: 'amber'
      })
    }
    if (stats?.action_required?.pending_reports > 0) {
      list.push({
        id: 'rep',
        title: 'রিভিউ বিরোধ ও মডারেশন',
        description: `${stats.action_required.pending_reports} টি বিতর্কিত রোগীর রিভিউ রিপোর্টের সিদ্ধান্ত প্রয়োজন`,
        linkText: 'রিভিউ দেখুন',
        to: '/admin/reviews/reports',
        severity: 'red'
      })
    }
    if (stats?.action_required?.pending_commissions > 0) {
      list.push({
        id: 'comm',
        title: 'কমিশন সেটেলমেন্ট',
        description: `${stats.action_required.pending_commissions} টি অ্যাপয়েন্টমেন্টের কমিশন বকেয়া নিষ্পত্তি প্রয়োজন`,
        linkText: 'নিষ্পত্তি করুন',
        to: '/admin/reports/commission?commission_status=pending',
        severity: 'blue'
      })
    }
    return list
  }, [stats])

  // Success rate computation
  const successRate = useMemo(() => {
    if (!stats?.total_appointments) return 100
    return Math.round(((stats.completed_appointments || 0) / stats.total_appointments) * 100)
  }, [stats])

  if (loading && !stats) {
    return <DashboardSkeleton />
  }

  return (
    <div style={{ animation: 'fadeIn 0.3s ease-out', maxWidth: 1400, margin: '0 auto' }}>
      {/* 1. EXECUTIVE HEADER BAR */}
      <div
        className="dashboard-header-bar"
        style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          flexWrap: 'wrap', gap: 16, marginBottom: 20, paddingBottom: 16,
          borderBottom: '1px solid var(--admin-border)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 style={{
                margin: 0, fontSize: 20, fontWeight: 800, color: 'var(--admin-text)',
                letterSpacing: '-0.3px', lineHeight: 1.2
              }}>
                {isDoctor ? `Dr. ${user?.name} · Clinical Overview` : isManager ? 'Hospital Operations Portal' : 'Executive Overview'}
              </h1>

              {/* Live System & Telemetry Pill */}
              <Link
                to={isAdmin ? '/admin/system-health' : '#'}
                title={telemetry?.database?.write_node_ms ? `ডেটাবেজ রেসপন্স: ${telemetry.database.write_node_ms}ms · স্কোর: ${telemetry.score}%` : (statsFetching ? 'সার্ভারের সাথে রিয়েল-টাইম ডেটা সিঙ্ক হচ্ছে...' : 'সিস্টেম সম্পূর্ণ লাইভ ও সংযুক্ত')}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '3px 10px', borderRadius: 20,
                  background: statsFetching ? 'rgba(59, 130, 246, 0.1)' : 'rgba(0, 184, 117, 0.08)',
                  border: `1px solid ${statsFetching ? 'rgba(59, 130, 246, 0.25)' : 'rgba(0, 184, 117, 0.25)'}`,
                  fontSize: 11, fontWeight: 700, 
                  color: statsFetching ? '#2563EB' : '#00B875',
                  textDecoration: 'none',
                  transition: 'all 0.2s ease'
                }}
              >
                <span style={{ 
                  width: 6, height: 6, borderRadius: '50%', 
                  background: statsFetching ? '#2563EB' : '#00B875',
                  animation: statsFetching ? 'dashPulse 1s infinite' : 'none'
                }} />
                <span>
                  {statsFetching
                    ? 'সিঙ্ক হচ্ছে...'
                    : telemetry?.score
                      ? `System ${telemetry.score}% · DB ${telemetry?.database?.write_node_ms ?? 2}ms`
                      : 'Live System'}
                </span>
                {isAdmin && <ArrowUpRight size={11} />}
              </Link>

              {/* SMS Gateway Pill for Admin */}
              {isAdmin && (
                <Link
                  to="/admin/sms-settings"
                  title="এসএমএস ও ওটিপি গেটওয়ে পর্যবেক্ষণ"
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                    padding: '3px 9px', borderRadius: 20,
                    background: 'var(--admin-bg)',
                    border: '1px solid var(--admin-border)',
                    fontSize: 11, fontWeight: 700,
                    color: 'var(--admin-text-muted)',
                    textDecoration: 'none',
                    transition: '0.15s ease'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--admin-primary)'; e.currentTarget.style.color = 'var(--admin-text)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--admin-border)'; e.currentTarget.style.color = 'var(--admin-text-muted)' }}
                >
                  <MessageSquare size={12} color="var(--admin-primary)" />
                  <span>SMS Gateway</span>
                </Link>
              )}
            </div>

            {isAdmin && (
              <div className="dashboard-coverage-strip" style={{
                display: 'flex', alignItems: 'center', gap: 6, marginTop: 6,
                fontSize: 11, color: 'var(--admin-text-muted)', fontWeight: 600, flexWrap: 'wrap'
              }}>
                <span style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  padding: '2px 7px', borderRadius: 5, background: 'rgba(0, 184, 117, 0.08)',
                  color: 'var(--admin-primary)', fontWeight: 700, whiteSpace: 'nowrap'
                }}>
                  জাতীয় কভারেজ:
                </span>
                <span style={{ color: 'var(--admin-text)', whiteSpace: 'nowrap' }}>{stats?.total_districts || 64} জেলা</span> · 
                <span style={{ color: 'var(--admin-text)', whiteSpace: 'nowrap' }}>{stats?.total_divisions || 8} বিভাগ</span> · 
                <span style={{ color: 'var(--admin-text)', whiteSpace: 'nowrap' }}>{stats?.total_upazilas || 0} উপজেলা</span> · 
                <span style={{ color: 'var(--admin-text)', whiteSpace: 'nowrap' }}>{stats?.total_specialties || 0} স্পেশালিটি</span>
              </div>
            )}
          </div>
        </div>

        {/* Minimal Time-Horizon Controls */}
        <div className="dashboard-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="dashboard-range-group" style={{
            display: 'flex', padding: 2, background: 'var(--admin-bg)',
            borderRadius: 8, border: '1px solid var(--admin-border)'
          }}>
            {RANGE_OPTIONS.map(opt => (
              <button
                key={opt.key}
                className="dashboard-range-btn"
                onClick={() => setRange(opt.key)}
                style={{
                  padding: '6px 12px', borderRadius: 6, border: 'none',
                  fontSize: 12, fontWeight: 700, cursor: 'pointer',
                  transition: '0.15s ease',
                  background: range === opt.key ? 'var(--admin-card-bg)' : 'transparent',
                  color: range === opt.key ? 'var(--admin-text)' : 'var(--admin-text-muted)',
                  boxShadow: range === opt.key ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            className="dashboard-refresh-btn"
            onClick={handleRefresh}
            disabled={isRefreshing}
            title={isRefreshing ? 'রিফ্রেশ হচ্ছে...' : 'রিফ্রেশ করুন'}
            style={{
              width: 34, height: 34, borderRadius: 8, flexShrink: 0,
              border: isRefreshing ? '1px solid #00B875' : '1px solid var(--admin-border)',
              background: isRefreshing ? 'rgba(0, 184, 117, 0.08)' : 'var(--admin-card-bg)',
              color: isRefreshing ? '#00B875' : 'var(--admin-text-muted)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: isRefreshing ? 'not-allowed' : 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { if (!isRefreshing) e.currentTarget.style.color = 'var(--admin-text)' }}
            onMouseLeave={e => { if (!isRefreshing) e.currentTarget.style.color = 'var(--admin-text-muted)' }}
          >
            <RefreshCw
              size={14}
              style={{
                animation: isRefreshing ? 'dashSpin 0.75s linear infinite' : 'none',
                transformOrigin: 'center'
              }}
            />
          </button>
        </div>
      </div>

      {/* 2. THE 6 EXECUTIVE NORTH STAR METRICS (STRIPE-STYLE) */}
      <div
        className="dashboard-kpi-grid"
        style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 14, marginBottom: 20, alignItems: 'stretch'
        }}
      >
        {isAdmin && (
          <>
            <ExecutiveMetricCard
              title="মোট সংগৃহীত ফি (Gross Collections)"
              value={`৳${Number(stats?.total_payments_collected || 0).toLocaleString()}`}
              subtext={`আজ সংগৃহীত: ৳${Number(stats?.today?.revenue_collected || 0).toLocaleString()} · পরামর্শ ফি`}
              icon={DollarSign}
              badge={`+৳${Number(stats?.today?.revenue_collected || 0).toLocaleString()} আজ`}
              trendPositive={Boolean(stats?.today?.revenue_collected)}
              to="/admin/payments"
            />
            <ExecutiveMetricCard
              title="কনসালটেশন থ্রুপুট (Consultations)"
              value={`${Number(stats?.total_appointments || 0).toLocaleString()} টি`}
              subtext={`সফলতার হার: ${successRate}% · সম্পন্ন: ${stats?.completed_appointments || 0} · বাতিল: ${stats?.cancelled_appointments || 0}`}
              icon={Calendar}
              badge={`${stats?.today?.appointments_total || 0} টি আজ`}
              trendPositive={Boolean(stats?.today?.appointments_total)}
              to="/admin/appointments"
            />
            <ExecutiveMetricCard
              title="নিবন্ধিত ডাক্তার (Doctor Network)"
              value={`${Number(stats?.total_doctors || 0).toLocaleString()} জন`}
              subtext={`সক্রিয়: ${Math.max(0, (stats?.total_doctors || 0) - (stats?.action_required?.inactive_doctors || 0))} জন · ${stats?.action_required?.inactive_doctors || 0} জন যাচাই বাকি`}
              icon={Stethoscope}
              badge={`+${stats?.today?.new_doctors || 0} আজ`}
              trendPositive={Boolean(stats?.today?.new_doctors)}
              to="/admin/doctors"
            />
            <ExecutiveMetricCard
              title="হাসপাতাল ও ক্লিনিক (Facilities)"
              value={`${Number(stats?.total_hospitals || 0).toLocaleString()} টি`}
              subtext={`সক্রিয়: ${Math.max(0, (stats?.total_hospitals || 0) - (stats?.action_required?.inactive_hospitals || 0))} টি · ${stats?.action_required?.inactive_hospitals || 0} টি অপেক্ষমান`}
              icon={Building2}
              badge={`+${stats?.today?.new_hospitals || 0} আজ`}
              trendPositive={Boolean(stats?.today?.new_hospitals)}
              to="/admin/hospitals"
            />
            <ExecutiveMetricCard
              title="নিবন্ধিত রোগী (Patients)"
              value={`${Number(stats?.total_patients ?? stats?.total_users ?? 0).toLocaleString()} জন`}
              subtext={`${Number(stats?.total_prescriptions || 0).toLocaleString()} টি ডিজিটাল প্রেসক্রিপশন সংরক্ষিত`}
              icon={Users}
              badge={`+${stats?.today?.new_patients || 0} আজ`}
              trendPositive={Boolean(stats?.today?.new_patients)}
              to="/admin/patients"
            />
            <ExecutiveMetricCard
              title="সক্রিয় সাবস্ক্রিপশন (Subscriptions)"
              value={`${Number(stats?.business?.active_subscribers || 0).toLocaleString()} টি`}
              subtext="প্যাকেজ ও সেবা সক্রিয় সাবস্ক্রাইবার"
              icon={Zap}
              badge="Active"
              trendPositive={true}
              to="/admin/billing/subscribers"
            />
          </>
        )}

        {isDoctor && (
          <>
            <ExecutiveMetricCard
              title="আমার অর্জিত ফি"
              value={`৳${Number(stats?.total_payments_collected || 0).toLocaleString()}`}
              subtext="মোট সংগৃহীত পরামর্শ ফি"
              icon={DollarSign}
              to="/doctor/payments"
            />
            <ExecutiveMetricCard
              title="মোট রোগী ও বুকিং"
              value={Number(stats?.total_appointments || 0).toLocaleString()}
              subtext={`সম্পন্ন: ${stats?.completed_appointments || 0} · পেন্ডিং: ${stats?.pending_appointments || 0}`}
              icon={Calendar}
              to="/doctor/appointments"
            />
            <ExecutiveMetricCard
              title="সক্রিয় চেম্বার"
              value={`${stats?.total_chambers || 0} টি`}
              subtext="রোগী দেখার নির্ধারিত চেম্বার"
              icon={Building2}
              to="/doctor/chambers"
            />
            <SubscriptionCycleCard
              info={subInfo}
              to={subInfo?.isInstitutional ? '/doctor/my-profile' : '/doctor/subscription'}
            />
          </>
        )}

        {isManager && (
          <>
            <ExecutiveMetricCard
              title="হাসপাতাল বুকিং"
              value={Number(stats?.total_appointments || 0).toLocaleString()}
              subtext={`পেন্ডিং: ${stats?.pending_appointments || 0}`}
              icon={Calendar}
              to="/hospital/appointments"
            />
            <ExecutiveMetricCard
              title="হাসপাতালের ডাক্তার"
              value={`${stats?.total_doctors || 0} জন`}
              subtext="তালিকাভুক্ত বিশেষজ্ঞ চিকিৎসক"
              icon={Stethoscope}
              to="/hospital/doctors"
            />
            <ExecutiveMetricCard
              title="সক্রিয় চেম্বার ও বিভাগ"
              value={`${stats?.total_chambers || 0} টি`}
              subtext="কার্যক্রম চলমান চেম্বার"
              icon={Building2}
              to="/hospital/chambers"
            />
            <SubscriptionCycleCard
              info={subInfo}
              to="/hospital/hospital-subscription"
            />
          </>
        )}
      </div>

      {/* 2.5 DAILY OPERATIONAL TRIAGE & ACTION RIBBON (ADMIN ONLY) */}
      {isAdmin && (
        <div
          className="dashboard-alert-ribbon"
          style={{
            background: 'var(--admin-card-bg)',
            border: '1px solid var(--admin-border)',
            borderRadius: 12,
            padding: '12px 18px',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              fontSize: 12, fontWeight: 800, color: 'var(--admin-text)',
              textTransform: 'uppercase', letterSpacing: '0.4px'
            }}>
              <AlertCircle size={15} color="#D97706" />
              <span>দৈনিক অপারেশন ওয়াচলিস্ট:</span>
            </span>

            {/* Inactive Doctors Warning */}
            {stats?.action_required?.inactive_doctors > 0 ? (
              <Link
                to="/admin/doctors?is_active=0"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  minHeight: 28, padding: '4px 10px', borderRadius: 8,
                  background: 'rgba(245, 158, 11, 0.1)',
                  border: '1px solid rgba(245, 158, 11, 0.25)',
                  color: '#D97706', fontSize: 11.5, fontWeight: 700,
                  textDecoration: 'none', transition: '0.15s ease',
                  lineHeight: 1
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#D97706', flexShrink: 0 }} />
                <span style={{ lineHeight: 1 }}>{stats.action_required.inactive_doctors} জন ডাক্তার যাচাই বাকি</span>
                <ChevronRight size={12} style={{ flexShrink: 0 }} />
              </Link>
            ) : null}

            {/* Inactive Hospitals Warning */}
            {stats?.action_required?.inactive_hospitals > 0 ? (
              <Link
                to="/admin/hospitals?is_active=0"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  minHeight: 28, padding: '4px 10px', borderRadius: 8,
                  background: 'rgba(59, 130, 246, 0.1)',
                  border: '1px solid rgba(59, 130, 246, 0.25)',
                  color: '#2563EB', fontSize: 11.5, fontWeight: 700,
                  textDecoration: 'none', transition: '0.15s ease',
                  lineHeight: 1
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#2563EB', flexShrink: 0 }} />
                <span style={{ lineHeight: 1 }}>{stats.action_required.inactive_hospitals} টি হাসপাতাল অনবোর্ডিং বাকি</span>
                <ChevronRight size={12} style={{ flexShrink: 0 }} />
              </Link>
            ) : null}

            {/* Pending Dispute Reports */}
            {stats?.action_required?.pending_reports > 0 ? (
              <Link
                to="/admin/reviews/reports"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  minHeight: 28, padding: '4px 10px', borderRadius: 8,
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.25)',
                  color: '#EF4444', fontSize: 11.5, fontWeight: 700,
                  textDecoration: 'none', transition: '0.15s ease',
                  lineHeight: 1
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#EF4444', flexShrink: 0 }} />
                <span style={{ lineHeight: 1 }}>{stats.action_required.pending_reports} টি রিভিউ বিরোধ নিষ্পত্তি বাকি</span>
                <ChevronRight size={12} style={{ flexShrink: 0 }} />
              </Link>
            ) : null}

            {/* Pending Commissions Settlement */}
            {stats?.action_required?.pending_commissions > 0 ? (
              <Link
                to="/admin/reports/commission?commission_status=pending"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  minHeight: 28, padding: '4px 10px', borderRadius: 8,
                  background: 'rgba(139, 92, 246, 0.1)',
                  border: '1px solid rgba(139, 92, 246, 0.25)',
                  color: '#7C3AED', fontSize: 11.5, fontWeight: 700,
                  textDecoration: 'none', transition: '0.15s ease',
                  lineHeight: 1
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#7C3AED', flexShrink: 0 }} />
                <span style={{ lineHeight: 1 }}>{stats.action_required.pending_commissions} টি কমিশন সেটেলমেন্ট বাকি</span>
                <ChevronRight size={12} style={{ flexShrink: 0 }} />
              </Link>
            ) : null}

            {/* Support Tickets Waiting */}
            {(stats?.action_required?.pending_tickets > 0 || stats?.inbound_requests?.counts?.tickets > 0) ? (
              <Link
                to="/admin/services"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '4px 10px', borderRadius: 8,
                  background: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  color: '#059669', fontSize: 11.5, fontWeight: 700,
                  textDecoration: 'none', transition: '0.15s ease'
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10B981' }} />
                <span>{stats?.action_required?.pending_tickets || stats?.inbound_requests?.counts?.tickets} টি সাপোর্ট টিকিট ওপেন</span>
                <ChevronRight size={12} />
              </Link>
            ) : null}

            {/* If all clean */}
            {(!stats?.action_required?.inactive_doctors &&
              !stats?.action_required?.inactive_hospitals &&
              !stats?.action_required?.pending_reports &&
              !stats?.action_required?.pending_commissions &&
              !stats?.action_required?.pending_tickets) && (
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '4px 10px', borderRadius: 8,
                background: 'rgba(0, 184, 117, 0.08)',
                color: '#00B875', fontSize: 12, fontWeight: 700
              }}>
                <ShieldCheck size={14} color="#00B875" />
                <span>আজকের সকল দৈনন্দিন অপারেশনাল কিউ ক্লিয়ার — কোনো জরুরি পেন্ডিং কাজ নেই ✓</span>
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Link
              to="/admin/doctor-leaves"
              style={{
                fontSize: 11.5, fontWeight: 700, color: 'var(--admin-text-muted)',
                textDecoration: 'none', padding: '4px 8px', borderRadius: 6,
                border: '1px solid var(--admin-border)', background: 'var(--admin-bg)',
                display: 'inline-flex', alignItems: 'center', gap: 4
              }}
            >
              <Calendar size={12} />
              <span>ডাক্তারদের ছুটি</span>
            </Link>
            <Link
              to="/admin/billing/dashboard"
              style={{
                fontSize: 11.5, fontWeight: 700, color: 'var(--admin-primary)',
                textDecoration: 'none', padding: '4px 8px', borderRadius: 6,
                border: '1px solid rgba(0, 184, 117, 0.3)', background: 'rgba(0, 184, 117, 0.06)',
                display: 'inline-flex', alignItems: 'center', gap: 4
              }}
            >
              <DollarSign size={12} />
              <span>বিলিং কনসোল ↗</span>
            </Link>
          </div>
        </div>
      )}

      {/* 3. DUAL GRID: UNIFIED ANALYTICAL TREND (60%) + ACTION DESK (40%) */}
      <div
        className="dashboard-dual-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: isAdmin ? '1.5fr 1fr' : '1fr',
          gap: 16, marginBottom: 20
        }}
      >
        {/* Left: Primary Operational Trend Chart */}
        <div className="dashboard-chart-card" style={{
          background: 'var(--admin-card-bg)',
          border: '1px solid var(--admin-border)',
          borderRadius: 14,
          padding: '20px',
          display: 'flex', flexDirection: 'column',
          minWidth: 0
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--admin-text)' }}>
                অ্যাপয়েন্টমেন্ট ভলিউম ও সেবা সমাপ্তির ট্রেন্ড
              </div>
              <div style={{ fontSize: 11, color: 'var(--admin-text-muted)', fontWeight: 500, marginTop: 2 }}>
                {isCustomTrend
                  ? `${trendMonth !== 'all' ? (['','জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'][parseInt(trendMonth, 10)] || '') : 'সকল মাস'}, ${trendYear}-এর বিস্তারিত ট্রেন্ড`
                  : 'নির্বাচিত সময়কালের বুকিং চাহিদা ও সম্পন্ন সেবার বিশ্লেষণ'}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 11, fontWeight: 600 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#00B875' }} />
                  <span style={{ color: 'var(--admin-text)' }}>মোট বুকিং</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981' }} />
                  <span style={{ color: 'var(--admin-text-muted)' }}>সম্পন্ন সেবা</span>
                </div>
                {isAdmin && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#3B82F6' }} />
                    <span style={{ color: '#2563EB' }}>আদায়কৃত ফি (৳)</span>
                  </div>
                )}
              </div>

              {/* Month & Year Selectors */}
              <div className="dashboard-chart-filters" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <select
                  value={isCustomTrend ? trendMonth : 'default'}
                  onChange={(e) => {
                    const val = e.target.value
                    if (val === 'default') {
                      setIsCustomTrend(false)
                    } else {
                      setIsCustomTrend(true)
                      setTrendMonth(val)
                    }
                  }}
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    padding: '4px 8px',
                    borderRadius: 7,
                    border: '1px solid var(--admin-border)',
                    background: 'var(--admin-bg)',
                    color: 'var(--admin-text)',
                    cursor: 'pointer',
                    outline: 'none',
                    fontFamily: 'inherit'
                  }}
                  title="মাস নির্বাচন"
                >
                  <option value="default">ডিফল্ট রেঞ্জ</option>
                  <option value="all">পুরো বছর ({trendYear})</option>
                  <option value="1">জানুয়ারি</option>
                  <option value="2">ফেব্রুয়ারি</option>
                  <option value="3">মার্চ</option>
                  <option value="4">এপ্রিল</option>
                  <option value="5">মে</option>
                  <option value="6">জুন</option>
                  <option value="7">জুলাই</option>
                  <option value="8">আগস্ট</option>
                  <option value="9">সেপ্টেম্বর</option>
                  <option value="10">অক্টোবর</option>
                  <option value="11">নভেম্বর</option>
                  <option value="12">ডিসেম্বর</option>
                </select>

                <select
                  value={trendYear}
                  onChange={(e) => {
                    setTrendYear(e.target.value)
                    setIsCustomTrend(true)
                  }}
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    padding: '4px 8px',
                    borderRadius: 7,
                    border: '1px solid var(--admin-border)',
                    background: 'var(--admin-bg)',
                    color: 'var(--admin-text)',
                    cursor: 'pointer',
                    outline: 'none',
                    fontFamily: 'inherit'
                  }}
                  title="বছর নির্বাচন"
                >
                  {[currentYear, currentYear - 1, currentYear - 2, currentYear - 3].map(yr => (
                    <option key={yr} value={String(yr)}>{yr}</option>
                  ))}
                </select>

                {isCustomTrend && (
                  <button
                    onClick={() => {
                      setIsCustomTrend(false)
                      setTrendMonth('all')
                    }}
                    title="রিসেট করুন (ডিফল্ট রেঞ্জে ফিরুন)"
                    style={{
                      border: 'none',
                      background: 'rgba(239, 68, 68, 0.1)',
                      color: '#EF4444',
                      padding: '4px 8px',
                      borderRadius: 6,
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center'
                    }}
                  >
                    ✕ রিসেট
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="dashboard-chart-canvas" style={{ height: 260, width: '100%' }}>
            {(analyticsLoading && !analytics) ? (
              <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, color: 'var(--admin-text-muted)', fontSize: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', border: '3px solid rgba(0,184,117,0.15)', borderTopColor: '#00B875', animation: 'spin 0.8s linear infinite' }} />
                <span>লোড হচ্ছে ট্রেন্ড ডেটা...</span>
              </div>
            ) : combinedTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={combinedTrendData} margin={{ top: 10, right: isAdmin ? 15 : 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="primaryAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00B875" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#00B875" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="revenueAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--admin-border)" vertical={false} opacity={0.6} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--admin-text-muted)' }} tickLine={false} axisLine={false} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11, fill: 'var(--admin-text-muted)' }} tickLine={false} axisLine={false} allowDecimals={false} />
                  {isAdmin && (
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tick={{ fontSize: 10, fill: '#3B82F6' }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => `৳${val >= 1000 ? `${Math.round(val / 1000)}k` : val}`}
                    />
                  )}
                  <Tooltip content={<MetricTooltip />} />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="Appointments"
                    name="মোট বুকিং"
                    stroke="#00B875"
                    strokeWidth={2}
                    fill="url(#primaryAreaGrad)"
                  />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="Completed"
                    name="সম্পন্ন সেবা"
                    stroke="#10B981"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    fill="none"
                  />
                  {isAdmin && (
                    <Area
                      yAxisId="right"
                      type="monotone"
                      dataKey="Revenue"
                      name="আদায়কৃত ফি"
                      stroke="#3B82F6"
                      strokeWidth={2}
                      fill="url(#revenueAreaGrad)"
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--admin-text-muted)', fontSize: 12 }}>
                কোনো ট্রেন্ড রেকর্ড নেই
              </div>
            )}
          </div>
        </div>

        {/* Right: Inbound Requests & Approvals Pipeline (Admin Only) */}
        {isAdmin && (() => {
          const inbound = stats?.inbound_requests || {
            counts: { doctors: 0, hospitals: 0, tickets: 0, reports: 0, total: 0 },
            doctors: [],
            hospitals: [],
            tickets: [],
            reports: []
          }

          const inboundTabs = [
            { key: 'doctors', label: 'ডাক্তার', count: inbound.counts?.doctors || 0, viewAll: '/admin/doctors?is_active=0' },
            { key: 'hospitals', label: 'হাসপাতাল', count: inbound.counts?.hospitals || 0, viewAll: '/admin/hospitals?is_active=0' },
            { key: 'tickets', label: 'সাপোর্ট টিকিট', count: inbound.counts?.tickets || 0, viewAll: '/admin/services' },
            { key: 'reports', label: 'রিভিউ বিরোধ', count: inbound.counts?.reports || 0, viewAll: '/admin/reviews/reports' },
            { key: 'commissions', label: 'কমিশন', count: stats?.action_required?.pending_commissions || 0, viewAll: '/admin/reports/commission?commission_status=pending' },
          ]

          const activeInboundList = inboundTab === 'commissions'
            ? (stats?.action_required?.pending_commissions > 0 ? [{
                id: 'comm-pending',
                title: `${stats.action_required.pending_commissions}টি অ্যাপয়েন্টমেন্টের কমিশন সেটেলমেন্ট বাকি`,
                subtitle: 'ডাক্তার ও হাসপাতাল কমিশন নিষ্পত্তির অপেক্ষায়',
                time: 'চলমান বকেয়া',
                action_url: '/admin/reports/commission?commission_status=pending'
              }] : [])
            : (inbound[inboundTab] || [])

          return (
            <div className="dashboard-inbound-card" style={{
              background: 'var(--admin-card-bg)',
              border: '1px solid var(--admin-border)',
              borderRadius: 14,
              padding: '18px 20px',
              display: 'flex', flexDirection: 'column',
              minWidth: 0
            }}>
              <div className="dashboard-inbound-head" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--admin-text)' }}>
                    আগত আবেদন ও টিকিট কিউ
                  </span>
                  {inbound.counts?.total > 0 ? (
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 11, fontWeight: 800, height: 22, padding: '0 8px', borderRadius: 10,
                      background: '#EF4444', color: '#FFFFFF', lineHeight: 1, whiteSpace: 'nowrap'
                    }}>
                      {inbound.counts.total}টি অপেক্ষমান
                    </span>
                  ) : (
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 11, fontWeight: 700, height: 22, padding: '0 8px', borderRadius: 10,
                      background: 'rgba(0, 184, 117, 0.1)', color: '#00B875', lineHeight: 1, whiteSpace: 'nowrap'
                    }}>
                      সব সম্পন্ন ✓
                    </span>
                  )}
                </div>
                <Link
                  to={inboundTabs.find(t => t.key === inboundTab)?.viewAll || '/admin'}
                  style={{ fontSize: 11, fontWeight: 700, color: 'var(--admin-primary)', textDecoration: 'none', whiteSpace: 'nowrap' }}
                >
                  সবগুলো দেখুন →
                </Link>
              </div>

              {/* Pipeline Category Sub-tabs */}
              <div className="dashboard-inbound-tabs" style={{
                display: 'flex', gap: 4, background: 'var(--admin-bg)', padding: 3,
                borderRadius: 8, border: '1px solid var(--admin-border)', marginBottom: 12,
                overflowX: 'auto', WebkitOverflowScrolling: 'touch'
              }}>
                {inboundTabs.map(tab => (
                  <button
                    key={tab.key}
                    className="dashboard-inbound-tab"
                    onClick={() => setInboundTab(tab.key)}
                    style={{
                      flex: 1, border: 'none', padding: '6px 8px', borderRadius: 6,
                      fontSize: 11, fontWeight: 700, cursor: 'pointer', transition: '0.15s',
                      background: inboundTab === tab.key ? 'var(--admin-card-bg)' : 'transparent',
                      color: inboundTab === tab.key ? 'var(--admin-text)' : 'var(--admin-text-muted)',
                      boxShadow: inboundTab === tab.key ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <span>{tab.label}</span>
                    {tab.count > 0 && (
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 10, fontWeight: 800, minWidth: 16, height: 16, padding: '0 4px', borderRadius: 8,
                        background: inboundTab === tab.key ? '#EF4444' : 'rgba(239, 68, 68, 0.2)',
                        color: inboundTab === tab.key ? '#FFFFFF' : '#EF4444',
                        lineHeight: 1
                      }}>
                        {tab.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Request Items List */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {activeInboundList.length > 0 ? (
                  activeInboundList.map(item => (
                    <div key={item.id} style={{
                      padding: '10px 12px', borderRadius: 8,
                      background: 'var(--admin-bg)',
                      border: '1px solid var(--admin-border)',
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      gap: 10
                    }}>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{
                          fontSize: 12, fontWeight: 700, color: 'var(--admin-text)',
                          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                        }}>
                          {item.title}
                        </div>
                        <div style={{
                          fontSize: 11, color: 'var(--admin-text-muted)', marginTop: 2,
                          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                        }}>
                          {item.subtitle} · <span style={{ color: 'var(--admin-text-muted)' }}>{item.time}</span>
                        </div>
                      </div>
                      <Link
                        to={item.action_url}
                        style={{
                          padding: '5px 10px', borderRadius: 6,
                          background: 'var(--admin-card-bg)',
                          border: '1px solid var(--admin-border)',
                          color: 'var(--admin-text)', textDecoration: 'none',
                          fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap',
                          display: 'flex', alignItems: 'center', gap: 3,
                          transition: '0.15s'
                        }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--admin-primary)'; e.currentTarget.style.color = 'var(--admin-primary)' }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--admin-border)'; e.currentTarget.style.color = 'var(--admin-text)' }}
                      >
                        <span>{inboundTab === 'tickets' ? 'সমাধান' : inboundTab === 'reports' ? 'মডারেশন' : inboundTab === 'commissions' ? 'নিষ্পত্তি' : 'যাচাই'}</span>
                        <ChevronRight size={11} />
                      </Link>
                    </div>
                  ))
                ) : (
                  <div style={{
                    height: '100%', minHeight: 180,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    padding: 16, textAlign: 'center',
                    background: 'var(--admin-bg)', borderRadius: 8, border: '1px dashed var(--admin-border)'
                  }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: '50%', background: 'rgba(0, 184, 117, 0.1)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8,
                      color: '#00B875'
                    }}>
                      <ShieldCheck size={20} />
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--admin-text)' }}>
                      ইনবক্স একদম ক্লিয়ার
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--admin-text-muted)', marginTop: 2 }}>
                      এই ক্যাটাগরিতে কোনো পেন্ডিং আবেদন বা টিকিট নেই।
                    </div>
                  </div>
                )}
              </div>
            </div>
          )
        })()}
      </div>

      {/* 4. LIVE TRANSACTION & RECENT ACTIVITY LEDGER (DUAL-TAB: BOOKINGS VS AUDIT) */}
      {isAdmin && (
        <div className="dashboard-ledger-card" style={{
          background: 'var(--admin-card-bg)',
          border: '1px solid var(--admin-border)',
          borderRadius: 14,
          overflow: 'hidden',
          marginBottom: 20
        }}>
          <div className="dashboard-ledger-head" style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--admin-border)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            flexWrap: 'wrap', gap: 12,
            background: 'var(--admin-card-bg)'
          }}>
            {/* Dual Tabs for Ledger */}
            <div className="dashboard-ledger-tabs" style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--admin-bg)', padding: 3, borderRadius: 8, border: '1px solid var(--admin-border)' }}>
              <button
                type="button"
                className="dashboard-ledger-tab"
                onClick={() => setLedgerTab('bookings')}
                style={{
                  border: 'none', padding: '6px 12px', borderRadius: 6,
                  fontSize: 12, fontWeight: 700, cursor: 'pointer', transition: '0.15s ease',
                  background: ledgerTab === 'bookings' ? 'var(--admin-card-bg)' : 'transparent',
                  color: ledgerTab === 'bookings' ? 'var(--admin-text)' : 'var(--admin-text-muted)',
                  boxShadow: ledgerTab === 'bookings' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  whiteSpace: 'nowrap'
                }}
              >
                <span>চলমান বুকিং <span className="dash-hide-sm">লেজার (Bookings)</span></span>
                <span style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 10, fontWeight: 700, height: 18, padding: '0 6px', borderRadius: 8,
                  background: 'var(--admin-border)', color: 'var(--admin-text-muted)',
                  lineHeight: 1
                }}>
                  {stats?.recent_activities?.length || 0}
                </span>
              </button>

              <button
                type="button"
                className="dashboard-ledger-tab"
                onClick={() => setLedgerTab('audit')}
                style={{
                  border: 'none', padding: '6px 12px', borderRadius: 6,
                  fontSize: 12, fontWeight: 700, cursor: 'pointer', transition: '0.15s ease',
                  background: ledgerTab === 'audit' ? 'var(--admin-card-bg)' : 'transparent',
                  color: ledgerTab === 'audit' ? 'var(--admin-text)' : 'var(--admin-text-muted)',
                  boxShadow: ledgerTab === 'audit' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  whiteSpace: 'nowrap'
                }}
              >
                <Shield size={13} color={ledgerTab === 'audit' ? 'var(--admin-primary)' : 'currentColor'} />
                <span>অডিট স্ট্রিম <span className="dash-hide-sm">(Audit Log)</span></span>
              </button>
            </div>

            <Link
              to={ledgerTab === 'bookings' ? '/admin/appointments' : '/admin/audit-logs'}
              style={{
                fontSize: 12, fontWeight: 700, color: 'var(--admin-primary)',
                textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap'
              }}
            >
              <span>{ledgerTab === 'bookings' ? 'সকল অ্যাপয়েন্টমেন্ট দেখুন' : 'পূর্ণাঙ্গ অডিট হিস্ট্রি দেখুন'}</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          {/* Mobile Card List View (<= 640px) — Zero Horizontal Table Scroll */}
          <div className="dashboard-ledger-mobile">
            {ledgerTab === 'bookings' ? (
              stats?.recent_activities && stats.recent_activities.length > 0 ? (
                stats.recent_activities.map((act) => (
                  <Link
                    key={act.id}
                    to={`/admin/appointments/view/${act.id}`}
                    style={{
                      display: 'flex', flexDirection: 'column', gap: 8,
                      padding: '12px 13px', borderRadius: 11,
                      background: 'var(--admin-bg)', border: '1px solid var(--admin-border)',
                      textDecoration: 'none'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--admin-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {act.patient_name}
                        </div>
                        <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--admin-text-muted)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {act.doctor_name}{act.hospital_name ? ` · ${act.hospital_name}` : ''}
                        </div>
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--admin-text)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                        ৳{act.amount}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 7, borderTop: '1px dashed var(--admin-border)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{
                          fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 5,
                          background: act.payment_status === 'Paid' ? 'rgba(0, 184, 117, 0.12)' : 'rgba(245, 158, 11, 0.12)',
                          color: act.payment_status === 'Paid' ? '#00B875' : '#D97706', textTransform: 'uppercase'
                        }}>
                          {act.payment_status}
                        </span>
                        <span style={{
                          fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 5,
                          background: 'var(--admin-card-bg)', color: 'var(--admin-text)',
                          border: '1px solid var(--admin-border)', textTransform: 'capitalize'
                        }}>
                          {act.status}
                        </span>
                      </div>
                      <span style={{ fontSize: 11, color: 'var(--admin-text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                        {act.time} <ArrowUpRight size={12} color="var(--admin-primary)" />
                      </span>
                    </div>
                  </Link>
                ))
              ) : (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--admin-text-muted)', fontSize: 12 }}>
                  কোনো সাম্প্রতিক ট্রানজ্যাকশন নেই
                </div>
              )
            ) : (
              auditLoading ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--admin-text-muted)', fontSize: 12 }}>
                  লোড হচ্ছে অডিট স্ট্রিম...
                </div>
              ) : auditLogs && auditLogs.length > 0 ? (
                auditLogs.map((log) => {
                  const isHighRisk = log.risk_level === 'high' || log.risk_level === 'critical'
                  return (
                    <Link
                      key={log.id}
                      to="/admin/audit-logs"
                      style={{
                        display: 'flex', flexDirection: 'column', gap: 6,
                        padding: '12px 13px', borderRadius: 11,
                        background: 'var(--admin-bg)', border: '1px solid var(--admin-border)',
                        textDecoration: 'none'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--admin-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {log.user_name || log.user?.name || 'System / Staff'}
                        </div>
                        <span style={{
                          fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 5,
                          background: isHighRisk ? 'rgba(239, 68, 68, 0.14)' : 'rgba(0, 184, 117, 0.1)',
                          color: isHighRisk ? '#DC2626' : '#00B875', textTransform: 'uppercase', flexShrink: 0
                        }}>
                          {log.risk_level || 'low'}
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--admin-text-muted)', lineHeight: 1.4 }}>
                        {log.description || `${log.action} on ${log.model_type || log.module}`}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, paddingTop: 6, borderTop: '1px dashed var(--admin-border)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 6px', borderRadius: 4, background: 'var(--admin-card-bg)', border: '1px solid var(--admin-border)', color: 'var(--admin-text)', textTransform: 'uppercase' }}>
                            {log.module}
                          </span>
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: 'rgba(16, 185, 129, 0.1)', color: '#059669', textTransform: 'capitalize' }}>
                            {log.action}
                          </span>
                        </div>
                        <span style={{ fontSize: 10.5, color: 'var(--admin-text-muted)', whiteSpace: 'nowrap' }}>
                          {log.created_at ? new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recently'}
                        </span>
                      </div>
                    </Link>
                  )
                })
              ) : (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--admin-text-muted)', fontSize: 12 }}>
                  কোনো সাম্প্রতিক অডিট রেকর্ড নেই
                </div>
              )
            )}
          </div>

          <div className="dashboard-ledger-desktop" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            {ledgerTab === 'bookings' ? (
              <table style={{ width: '100%', minWidth: 680, borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: 'var(--admin-bg)', borderBottom: '1px solid var(--admin-border)' }}>
                    <th style={{ padding: '10px 18px', textAlign: 'left', fontWeight: 600, color: 'var(--admin-text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.4px' }}>রোগী</th>
                    <th style={{ padding: '10px 18px', textAlign: 'left', fontWeight: 600, color: 'var(--admin-text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.4px' }}>চিকিৎসক ও প্রতিষ্ঠান</th>
                    <th style={{ padding: '10px 18px', textAlign: 'right', fontWeight: 600, color: 'var(--admin-text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.4px' }}>পরামর্শ ফি</th>
                    <th style={{ padding: '10px 18px', textAlign: 'center', fontWeight: 600, color: 'var(--admin-text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.4px' }}>পেমেন্ট</th>
                    <th style={{ padding: '10px 18px', textAlign: 'center', fontWeight: 600, color: 'var(--admin-text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.4px' }}>স্ট্যাটাস</th>
                    <th style={{ padding: '10px 18px', textAlign: 'right', fontWeight: 600, color: 'var(--admin-text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.4px' }}>সময়কাল</th>
                    <th style={{ padding: '10px 18px', textAlign: 'center', fontWeight: 600, color: 'var(--admin-text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.4px' }}>অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody>
                  {stats?.recent_activities && stats.recent_activities.length > 0 ? (
                    stats.recent_activities.map((act) => (
                      <tr
                        key={act.id}
                        style={{
                          borderBottom: '1px solid var(--admin-border)',
                          transition: 'background 0.15s'
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--admin-bg)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <td style={{ padding: '12px 18px', fontWeight: 700, color: 'var(--admin-text)' }}>
                          {act.patient_name}
                        </td>
                        <td style={{ padding: '12px 18px' }}>
                          <div style={{ fontWeight: 600, color: 'var(--admin-text)' }}>{act.doctor_name}</div>
                          {act.hospital_name && (
                            <div style={{ fontSize: 11, color: 'var(--admin-text-muted)', marginTop: 2 }}>{act.hospital_name}</div>
                          )}
                        </td>
                        <td style={{ padding: '12px 18px', textAlign: 'right', fontWeight: 800, color: 'var(--admin-text)', fontVariantNumeric: 'tabular-nums' }}>
                          ৳{act.amount}
                        </td>
                        <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                          <span style={{
                            display: 'inline-block', fontSize: 10, fontWeight: 800, padding: '2px 8px', borderRadius: 4,
                            background: act.payment_status === 'Paid' ? 'rgba(0, 184, 117, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                            color: act.payment_status === 'Paid' ? '#00B875' : '#D97706',
                            textTransform: 'uppercase'
                          }}>
                            {act.payment_status}
                          </span>
                        </td>
                        <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                          <span style={{
                            display: 'inline-block', fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 4,
                            background: 'var(--admin-bg)', color: 'var(--admin-text)', border: '1px solid var(--admin-border)',
                            textTransform: 'capitalize'
                          }}>
                            {act.status}
                          </span>
                        </td>
                        <td style={{ padding: '12px 18px', textAlign: 'right', fontSize: 12, color: 'var(--admin-text-muted)', whiteSpace: 'nowrap' }}>
                          {act.time}
                        </td>
                        <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                          <Link
                            to={`/admin/appointments/view/${act.id}`}
                            style={{
                              fontSize: 11, fontWeight: 700, color: 'var(--admin-primary)',
                              textDecoration: 'none', padding: '4px 8px', borderRadius: 4
                            }}
                          >
                            দেখুন
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} style={{ padding: 32, textAlign: 'center', color: 'var(--admin-text-muted)', fontSize: 12 }}>
                        কোনো সাম্প্রতিক ট্রানজ্যাকশন নেই
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table style={{ width: '100%', minWidth: 680, borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: 'var(--admin-bg)', borderBottom: '1px solid var(--admin-border)' }}>
                    <th style={{ padding: '10px 18px', textAlign: 'left', fontWeight: 600, color: 'var(--admin-text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.4px' }}>ব্যবহারকারী ও ভূমিকা</th>
                    <th style={{ padding: '10px 18px', textAlign: 'left', fontWeight: 600, color: 'var(--admin-text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.4px' }}>মডিউল ও অ্যাকশন</th>
                    <th style={{ padding: '10px 18px', textAlign: 'left', fontWeight: 600, color: 'var(--admin-text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.4px' }}>বিবরণ</th>
                    <th style={{ padding: '10px 18px', textAlign: 'center', fontWeight: 600, color: 'var(--admin-text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.4px' }}>ঝুঁকির মাত্রা</th>
                    <th style={{ padding: '10px 18px', textAlign: 'right', fontWeight: 600, color: 'var(--admin-text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.4px' }}>আইপি ও সময়</th>
                    <th style={{ padding: '10px 18px', textAlign: 'center', fontWeight: 600, color: 'var(--admin-text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.4px' }}>অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLoading ? (
                    <tr>
                      <td colSpan={6} style={{ padding: 32, textAlign: 'center', color: 'var(--admin-text-muted)', fontSize: 12 }}>
                        লোড হচ্ছে অডিট স্ট্রিম...
                      </td>
                    </tr>
                  ) : auditLogs && auditLogs.length > 0 ? (
                    auditLogs.map((log) => {
                      const isHighRisk = log.risk_level === 'high' || log.risk_level === 'critical'
                      return (
                        <tr
                          key={log.id}
                          style={{
                            borderBottom: '1px solid var(--admin-border)',
                            transition: 'background 0.15s'
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = 'var(--admin-bg)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          <td style={{ padding: '12px 18px' }}>
                            <div style={{ fontWeight: 700, color: 'var(--admin-text)' }}>
                              {log.user_name || log.user?.name || 'System / Staff'}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--admin-text-muted)', textTransform: 'capitalize' }}>
                              {log.user_role || log.user?.role || 'User'}
                            </div>
                          </td>
                          <td style={{ padding: '12px 18px' }}>
                            <span style={{
                              display: 'inline-block', fontSize: 10, fontWeight: 800, padding: '2px 8px', borderRadius: 4,
                              background: 'var(--admin-bg)', border: '1px solid var(--admin-border)',
                              color: 'var(--admin-text)', textTransform: 'uppercase', marginRight: 6
                            }}>
                              {log.module}
                            </span>
                            <span style={{
                              display: 'inline-block', fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4,
                              background: log.action === 'delete' ? 'rgba(239, 68, 68, 0.1)' : log.action === 'login' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                              color: log.action === 'delete' ? '#EF4444' : log.action === 'login' ? '#2563EB' : '#059669',
                              textTransform: 'capitalize'
                            }}>
                              {log.action}
                            </span>
                          </td>
                          <td style={{ padding: '12px 18px', color: 'var(--admin-text)', fontSize: 12, maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {log.description || `${log.action} on ${log.model_type || log.module}`}
                          </td>
                          <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                            <span style={{
                              display: 'inline-block', fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 4,
                              background: isHighRisk ? 'rgba(239, 68, 68, 0.15)' : 'rgba(0, 184, 117, 0.1)',
                              color: isHighRisk ? '#DC2626' : '#00B875', textTransform: 'uppercase'
                            }}>
                              {log.risk_level || 'low'}
                            </span>
                          </td>
                          <td style={{ padding: '12px 18px', textAlign: 'right', fontSize: 11, color: 'var(--admin-text-muted)', whiteSpace: 'nowrap' }}>
                            <div>{log.created_at ? new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recently'}</div>
                            <div style={{ fontSize: 10, opacity: 0.7 }}>{log.ip_address || '127.0.0.1'}</div>
                          </td>
                          <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                            <Link
                              to="/admin/audit-logs"
                              style={{
                                fontSize: 11, fontWeight: 700, color: 'var(--admin-primary)',
                                textDecoration: 'none', padding: '4px 8px', borderRadius: 4
                              }}
                            >
                              অডিট
                            </Link>
                          </td>
                        </tr>
                      )
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} style={{ padding: 32, textAlign: 'center', color: 'var(--admin-text-muted)', fontSize: 12 }}>
                        কোনো সাম্প্রতিক অডিট রেকর্ড নেই
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* 5. TOP PERFORMING SPECIALTIES & HEALTHCARE FOOTPRINT (RATIO BAR + GRID) */}
      {isAdmin && stats?.top_specialties && stats.top_specialties.length > 0 && (() => {
        const totalTopSpecialtyDocs = stats.top_specialties.reduce((sum, s) => sum + (s.doctors_count || 0), 0) || 1
        const palette = ['#00B875', '#3B82F6', '#8B5CF6', '#F59E0B', '#EC4899', '#06B6D4']

        return (
          <div className="dashboard-specialty-card" style={{
            background: 'var(--admin-card-bg)',
            border: '1px solid var(--admin-border)',
            borderRadius: 14,
            padding: '18px 20px',
            marginBottom: 20
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <div>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--admin-text)' }}>
                  জনপ্রিয় স্পেশালিটি ও ডাক্তার কভারেজ শেয়ার (Specialty Market Share)
                </span>
                <span style={{ fontSize: 11, color: 'var(--admin-text-muted)', marginLeft: 8 }}>
                  শীর্ষ {stats.top_specialties.length}টি বিভাগে মোট {totalTopSpecialtyDocs} জন বিশেষজ্ঞ
                </span>
              </div>
              <Link to="/admin/specialties" style={{ fontSize: 11, fontWeight: 700, color: 'var(--admin-primary)', textDecoration: 'none' }}>
                সকল স্পেশালিটি ডিরেক্টরি →
              </Link>
            </div>

            {/* Segmented Distribution Ratio Bar */}
            <div style={{
              display: 'flex', height: 8, borderRadius: 999, overflow: 'hidden',
              width: '100%', marginBottom: 16, background: 'var(--admin-border)'
            }}>
              {stats.top_specialties.map((spec, i) => {
                const pct = Math.round((spec.doctors_count / totalTopSpecialtyDocs) * 100)
                return (
                  <div
                    key={spec.id}
                    title={`${spec.name}: ${spec.doctors_count} জন (${pct}%)`}
                    style={{
                      width: `${Math.max(4, pct)}%`,
                      background: palette[i % palette.length],
                      transition: 'width 0.3s ease'
                    }}
                  />
                )
              })}
            </div>

            {/* Specialty Cards with Color Dot & Percentage Share */}
            <div className="dashboard-specialty-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
              {stats.top_specialties.map((spec, i) => {
                const pct = Math.round((spec.doctors_count / totalTopSpecialtyDocs) * 100)
                const color = palette[i % palette.length]
                return (
                  <div key={spec.id} style={{
                    background: 'var(--admin-bg)',
                    border: '1px solid var(--admin-border)',
                    borderRadius: 8,
                    padding: '10px 14px',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 }} />
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--admin-text)' }}>{spec.name}</span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--admin-text)', fontVariantNumeric: 'tabular-nums' }}>
                        {spec.doctors_count} জন
                      </span>
                      <span style={{ fontSize: 10, fontWeight: 700, color: color, marginLeft: 4 }}>
                        ({pct}%)
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )
      })()}

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes dashSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes dashPulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.4; transform: scale(0.85); } }

        .dashboard-ledger-mobile {
          display: none;
        }

        .dashboard-inbound-tabs::-webkit-scrollbar,
        .dashboard-coverage-strip::-webkit-scrollbar {
          display: none;
        }

        @media (max-width: 992px) {
          .dashboard-dual-grid {
            grid-template-columns: 1fr !important;
          }
          .dashboard-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 12px !important;
          }
        }

        @media (max-width: 640px) {
          .dashboard-header-bar {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 10px !important;
            margin-bottom: 14px !important;
            padding-bottom: 12px !important;
          }
          .dashboard-header-bar h1 {
            font-size: 18px !important;
          }
          .dashboard-coverage-strip {
            flex-wrap: nowrap !important;
            overflow-x: auto !important;
            scrollbar-width: none;
            -webkit-overflow-scrolling: touch;
            padding-bottom: 2px;
          }
          .dashboard-header-actions {
            width: 100% !important;
            justify-content: space-between !important;
          }
          .dashboard-range-group {
            flex: 1 !important;
            display: grid !important;
            grid-template-columns: repeat(3, 1fr) !important;
          }
          .dashboard-range-btn {
            padding: 7px 6px !important;
            text-align: center !important;
          }
          .dashboard-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 9px !important;
            margin-bottom: 14px !important;
          }
          .exec-kpi-card {
            padding: 12px 11px !important;
            min-height: 118px !important;
            border-radius: 13px !important;
          }
          .exec-kpi-head {
            margin-bottom: 8px !important;
            align-items: flex-start !important;
          }
          .exec-kpi-title {
            font-size: 11px !important;
            line-height: 1.3 !important;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }
          .exec-kpi-icon {
            width: 26px !important;
            height: 26px !important;
            border-radius: 7px !important;
          }
          .exec-kpi-icon svg {
            width: 13px !important;
            height: 13px !important;
          }
          .exec-kpi-val-row {
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 4px !important;
          }
          .exec-kpi-val {
            font-size: 19px !important;
            letter-spacing: -0.4px !important;
          }
          .exec-kpi-badge {
            font-size: 10px !important;
            height: 19px !important;
            padding: 0 6px !important;
          }
          .exec-kpi-foot {
            margin-top: 8px !important;
            padding-top: 7px !important;
            font-size: 10.5px !important;
          }
          .exec-kpi-sub {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .dashboard-chart-card,
          .dashboard-inbound-card,
          .dashboard-specialty-card {
            padding: 14px 12px !important;
            border-radius: 13px !important;
          }
          .dashboard-chart-canvas {
            height: 210px !important;
          }
          .dashboard-chart-filters {
            width: 100% !important;
          }
          .dashboard-chart-filters select {
            flex: 1 !important;
            min-width: 0 !important;
          }
          .dashboard-inbound-tabs {
            scrollbar-width: none;
          }
          .dashboard-inbound-tab {
            flex: 0 0 auto !important;
            padding: 6px 10px !important;
          }
          .dashboard-ledger-head {
            padding: 12px !important;
            gap: 10px !important;
          }
          .dashboard-ledger-tabs {
            width: 100% !important;
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
          }
          .dashboard-ledger-tab {
            padding: 7px 8px !important;
            font-size: 11.5px !important;
          }
          .dash-hide-sm {
            display: none !important;
          }
          .dashboard-ledger-desktop {
            display: none !important;
          }
          .dashboard-ledger-mobile {
            display: flex !important;
            flex-direction: column !important;
            gap: 9px !important;
            padding: 12px !important;
          }
          .dashboard-specialty-grid {
            grid-template-columns: 1fr !important;
            gap: 8px !important;
          }
          .dashboard-alert-ribbon {
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 10px !important;
          }
        }
      `}} />
    </div>
  )
}
