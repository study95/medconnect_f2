import React, { useState, useEffect, useMemo, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-hot-toast'
import {
  getAdminSubscribers,
  getAdminSubscriberDetails,
  cancelAdminSubscriber,
  resumeAdminSubscriber,
  reactivateAdminSubscriber,
  updateAdminSubscriber,
  getAdminManualPaymentSlipUrl,
  approveAdminManualPayment,
  rejectAdminManualPayment,
} from '../../../api/billingAdminApi'
import axiosInstance from '../../../api/axiosInstance'
import {
  Search,
  Users,
  Eye,
  XCircle,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  X,
  Stethoscope,
  Building2,
  Grid,
  Layers,
  Sparkles,
  Receipt,
  CreditCard,
  Tag,
  Settings,
  Calendar,
  CalendarPlus,
  RotateCcw,
  ShieldCheck,
  Ban,
  ArrowUpRight,
  ExternalLink,
  FileText,
  Check,
  Image as ImageIcon,
} from 'lucide-react'
import useDebounce from '../../../hooks/useDebounce'
import { useAuth } from '../../../context/AuthContext'
import '../../../styles/admin-billing.css'
import AdminBillingTabs from '../../../components/admin/AdminBillingTabs'
import { PulseLight } from '../../../components/common/NewItemPulseLight'

export default function AdminSubscribersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { hasPermission } = useAuth()
  const queryClient = useQueryClient()
  const canManageSubscription = hasPermission('billing.manual.approve') || hasPermission('billing.plans.manage')

  const [search, setSearch] = useState(() => searchParams.get('search') || '')
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') || searchParams.get('statusFilter') || '')
  const [entityFilter, setEntityFilter] = useState(() => searchParams.get('entity') || 'all')
  const [page, setPage] = useState(() => Math.max(1, parseInt(searchParams.get('page') || '1', 10)))

  const debouncedSearch = useDebounce(search, 400)
  const isSyncingFromUrlRef = useRef(false)
  const prevParamsRef = useRef(searchParams.toString())

  // Drawer state
  const [selectedSub, setSelectedSub] = useState(null)
  const [drawerLoading, setDrawerLoading] = useState(false)
  const [timeline, setTimeline] = useState([])

  // Approval / Rejection state
  const [approvalProcessing, setApprovalProcessing] = useState(false)
  const [approvalNote, setApprovalNote] = useState('')
  const [approvalError, setApprovalError] = useState(null)
  const [approvalSuccess, setApprovalSuccess] = useState(null)
  const [slipBlobUrl, setSlipBlobUrl] = useState(null)
  const [slipBlobLoading, setSlipBlobLoading] = useState(false)

  // Enterprise Lifecycle Confirmation Modal state
  // 'cancel_period_end' | 'cancel_immediate' | 'resume' | 'reactivate' | 'extend' | null
  const [lifecycleModal, setLifecycleModal] = useState(null)
  const [lifecycleProcessing, setLifecycleProcessing] = useState(false)
  const [lifecycleError, setLifecycleError] = useState('')
  const [lifecycleReason, setLifecycleReason] = useState('')
  const [lifecycleDays, setLifecycleDays] = useState(30)

  useEffect(() => {
    if (!lifecycleModal) return
    const handleEsc = (e) => {
      if (e.key === 'Escape' && !lifecycleProcessing) {
        setLifecycleModal(null)
        setLifecycleError('')
        setLifecycleReason('')
      }
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [lifecycleModal, lifecycleProcessing])

  // Sync state when URL changes externally (Back / Forward)
  useEffect(() => {
    const currentStr = searchParams.toString()
    if (prevParamsRef.current === currentStr) return
    prevParamsRef.current = currentStr
    isSyncingFromUrlRef.current = true

    const s = searchParams.get('search') || ''
    const stat = searchParams.get('status') || searchParams.get('statusFilter') || ''
    const ent = searchParams.get('entity') || 'all'
    const p = Math.max(1, parseInt(searchParams.get('page') || '1', 10))

    setSearch(s)
    setStatusFilter(stat)
    setEntityFilter(ent)
    setPage(p)
  }, [searchParams])

  // Sync state to URL
  useEffect(() => {
    if (isSyncingFromUrlRef.current) {
      isSyncingFromUrlRef.current = false
      return
    }

    const next = new URLSearchParams()
    if (debouncedSearch && debouncedSearch.trim()) next.set('search', debouncedSearch.trim())
    if (statusFilter) next.set('status', statusFilter)
    if (entityFilter && entityFilter !== 'all') next.set('entity', entityFilter)
    if (page > 1) next.set('page', String(page))

    const currentStr = searchParams.toString()
    const nextStr = next.toString()
    if (currentStr !== nextStr) {
      prevParamsRef.current = nextStr
      setSearchParams(next, { replace: true })
    }
  }, [debouncedSearch, statusFilter, entityFilter, page, searchParams, setSearchParams])

  // TanStack Query for Subscribers
  const {
    data: subResponse,
    isLoading: loading,
    isFetching,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['admin', 'billing', 'subscribers', {
      search: debouncedSearch.trim() || undefined,
      status: statusFilter || undefined,
      entity_type: entityFilter !== 'all' ? (entityFilter === 'doctor' ? 'Doctor' : 'Hospital') : undefined,
      page,
    }],
    queryFn: async () => {
      const res = await getAdminSubscribers({
        search: debouncedSearch.trim() || undefined,
        status: statusFilter || undefined,
        entity_type: entityFilter !== 'all' ? (entityFilter === 'doctor' ? 'Doctor' : 'Hospital') : undefined,
        page,
        per_page: 15,
      })
      return res.data || {}
    },
    staleTime: 60 * 1000,
  })

  const subscribers = useMemo(() => {
    const list = subResponse?.data || []
    return Array.isArray(list) ? list : []
  }, [subResponse])

  const meta = subResponse?.meta || {}
  const error = queryError?.response?.data?.message || (queryError ? 'গ্রাহক তালিকা লোড করা সম্ভব হয়নি। আবার চেষ্টা করুন।' : null)

  // Reset page to 1 whenever filters or search change
  useEffect(() => {
    setPage(1)
  }, [statusFilter, entityFilter, debouncedSearch])

  const fetchSlipBlob = async (txId) => {
    setSlipBlobLoading(true)
    try {
      const res = await axiosInstance.get(`/admin/billing/manual-payments/${txId}/slip`, {
        responseType: 'blob'
      })
      const url = URL.createObjectURL(res.data)
      setSlipBlobUrl(url)
    } catch (err) {
      console.error('Failed to load slip', err)
      setSlipBlobUrl(null)
    } finally {
      setSlipBlobLoading(false)
    }
  }

  const closeDrawer = () => {
    if (slipBlobUrl) {
      URL.revokeObjectURL(slipBlobUrl)
      setSlipBlobUrl(null)
    }
    setSelectedSub(null)
    setApprovalNote('')
    setApprovalError(null)
    setApprovalSuccess(null)
    setLifecycleModal(null)
    setLifecycleError('')
    setLifecycleReason('')
  }

  const openDrawer = async (sub) => {
    try {
      if (slipBlobUrl) {
        URL.revokeObjectURL(slipBlobUrl)
        setSlipBlobUrl(null)
      }
      setSelectedSub(sub)
      setApprovalNote('')
      setApprovalError(null)
      setApprovalSuccess(null)
      setLifecycleModal(null)
      setLifecycleError('')
      setLifecycleReason('')
      setDrawerLoading(true)
      const res = await getAdminSubscriberDetails(sub.id)
      const fullSub = res.data?.subscription || sub
      setSelectedSub(fullSub)
      setTimeline(res.data?.timeline || [])

      if (fullSub.payment_evidence?.transaction_id && fullSub.payment_evidence?.has_slip) {
        fetchSlipBlob(fullSub.payment_evidence.transaction_id)
      }
    } catch (err) {
      toast.error('সাবস্ক্রিপশন টাইমলাইন লোড করা সম্ভব হয়নি')
    } finally {
      setDrawerLoading(false)
    }
  }

  const handleApprovalAction = async (action) => {
    const txId = selectedSub?.payment_evidence?.transaction_id
    if (!txId) {
      setApprovalError('এই সাবস্ক্রিপশনের জন্য কোনো ম্যানুয়াল পেমেন্ট লেনদেন পাওয়া যায়নি।')
      return
    }

    if (!approvalNote.trim()) {
      setApprovalError(`পেমেন্ট ${action === 'approve' ? 'অনুমোদন' : 'প্রত্যাখ্যান'} করার পূর্বে অডিট নোট দেওয়া বাধ্যতামূলক।`)
      return
    }

    try {
      setApprovalProcessing(true)
      setApprovalError(null)
      setApprovalSuccess(null)

      if (action === 'approve') {
        await approveAdminManualPayment(txId, approvalNote.trim())
        setApprovalSuccess('ম্যানুয়াল পেমেন্ট সফলভাবে অনুমোদিত হয়েছে! সাবস্ক্রিপশন সক্রিয় করা হলো।')
      } else {
        await rejectAdminManualPayment(txId, approvalNote.trim())
        setApprovalSuccess('ম্যানুয়াল পেমেন্ট প্রত্যাখ্যাত হয়েছে এবং ইনভয়েস বাতিল করা হলো।')
      }

      setTimeout(async () => {
        const res = await getAdminSubscriberDetails(selectedSub.id)
        setSelectedSub(res.data?.subscription || selectedSub)
        setTimeline(res.data?.timeline || [])
        setApprovalSuccess(null)
        queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'subscribers'] })
        queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'dashboard'] })
        queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'transactions'] })
        window.dispatchEvent(new Event('unread-count-sync'))
      }, 1200)
    } catch (err) {
      if (err.response?.status === 409) {
        setApprovalError('কনফ্লিক্ট (৪০৯): এই লেনদেনটি ইতিমধ্যে প্রক্রিয়া করা হয়েছে।')
      } else {
        const errorData = err.response?.data
        let errMsg = errorData?.message || `পেমেন্ট সম্পন্ন করতে সমস্যা হয়েছে।`
        if (errorData?.errors && typeof errorData.errors === 'object') {
          const firstKey = Object.keys(errorData.errors)[0]
          const firstErr = errorData.errors[firstKey]
          if (Array.isArray(firstErr) && firstErr.length > 0) {
            errMsg = `${errMsg} (${firstErr[0]})`
          } else if (typeof firstErr === 'string') {
            errMsg = `${errMsg} (${firstErr})`
          }
        }
        setApprovalError(errMsg)
      }
    } finally {
      setApprovalProcessing(false)
    }
  }

  const openLifecycleModal = (mode) => {
    if (!selectedSub) return
    setLifecycleError('')
    setLifecycleReason('')
    setLifecycleDays(mode === 'extend' ? 15 : 30)
    setLifecycleModal(mode)
  }

  const closeLifecycleModal = () => {
    if (lifecycleProcessing) return
    setLifecycleModal(null)
    setLifecycleError('')
    setLifecycleReason('')
  }

  const handleConfirmLifecycleAction = async () => {
    if (!selectedSub || !lifecycleModal || lifecycleProcessing) return
    setLifecycleProcessing(true)
    setLifecycleError('')
    const trimmedReason = lifecycleReason.trim()

    try {
      let successMsg = 'সাবস্ক্রিপশন হালনাগাদ করা হয়েছে।'
      if (lifecycleModal === 'cancel_immediate') {
        await cancelAdminSubscriber(selectedSub.id, true, trimmedReason)
        successMsg = 'সাবস্ক্রিপশনটি অবিলম্বে বাতিল করা হয়েছে।'
      } else if (lifecycleModal === 'cancel_period_end') {
        await cancelAdminSubscriber(selectedSub.id, false, trimmedReason)
        successMsg = 'মেয়াদ শেষে বাতিলের নির্ধারণ সেট করা হয়েছে (বর্তমান মেয়াদ পর্যন্ত সেবা সচল থাকবে)।'
      } else if (lifecycleModal === 'resume') {
        await resumeAdminSubscriber(selectedSub.id, trimmedReason)
        successMsg = 'বাতিলের নির্ধারণ প্রত্যাহার করে অটো-রিনিউ পুনরায় চালু করা হয়েছে।'
      } else if (lifecycleModal === 'reactivate') {
        const days = parseInt(lifecycleDays, 10)
        if (!days || days < 1 || days > 730) {
          setLifecycleError('মেয়াদের দিন সংখ্যা ১ থেকে ৭৩০ দিনের মধ্যে হতে হবে।')
          setLifecycleProcessing(false)
          return
        }
        await reactivateAdminSubscriber(selectedSub.id, {
          duration_days: days,
          ...(trimmedReason ? { reason: trimmedReason } : {}),
        })
        successMsg = `সাবস্ক্রিপশনটি ${days} দিনের জন্য পুনরায় সক্রিয় করা হয়েছে।`
      } else if (lifecycleModal === 'extend') {
        const days = parseInt(lifecycleDays, 10)
        if (!days || days < 1 || days > 365) {
          setLifecycleError('বর্ধিত দিন সংখ্যা ১ থেকে ৩৬৫ দিনের মধ্যে হতে হবে।')
          setLifecycleProcessing(false)
          return
        }
        await updateAdminSubscriber(selectedSub.id, {
          extend_days: days,
          ...(trimmedReason ? { reason: trimmedReason } : {}),
        })
        successMsg = `সাবস্ক্রিপশনের মেয়াদ ${days} দিন বাড়ানো হয়েছে।`
      }

      setLifecycleModal(null)
      setLifecycleReason('')
      await openDrawer(selectedSub)
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'subscribers'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'dashboard'] })
      toast.success(successMsg)
    } catch (err) {
      const msg = err.response?.data?.message || 'সাবস্ক্রিপশন আপডেট করতে সমস্যা হয়েছে।'
      setLifecycleError(msg)
      toast.error(msg)
    } finally {
      setLifecycleProcessing(false)
    }
  }

  // Summary Metrics
  const summaryMetrics = useMemo(() => {
    const total = subscribers.length
    const active = subscribers.filter(s => s.status === 'active').length
    const trialing = subscribers.filter(s => s.status === 'trialing').length
    const pendingReview = subscribers.filter(s => s.payment_evidence?.status === 'pending').length
    const pastDue = subscribers.filter(s => ['past_due', 'grace_period'].includes(s.status)).length
    const canceled = subscribers.filter(s => ['canceled', 'expired'].includes(s.status)).length
    return { total, active, trialing, pendingReview, pastDue, canceled }
  }, [subscribers])

  const getStatusBadge = (status, sub = null) => {
    if (sub?.payment_evidence?.status === 'pending') {
      return <span className="ab-badge ab-badge-amber"><span className="ab-dot ab-dot-pulse" style={{ background: '#f59e0b' }} /> পর্যালোচনাধীন</span>
    }
    const isScheduledCancel = Boolean(
      sub?.is_cancel_scheduled
      || (!sub?.auto_renew && sub?.canceled_at && ['active', 'trialing', 'grace_period'].includes(status))
    )
    if (isScheduledCancel) {
      return <span className="ab-badge ab-badge-amber"><span className="ab-dot" style={{ background: '#f59e0b' }} /> সক্রিয় • মেয়াদ শেষে বাতিল</span>
    }
    switch (status) {
      case 'active':
        return <span className="ab-badge ab-badge-emerald"><span className="ab-dot ab-dot-pulse" style={{ background: '#10b981' }} /> সক্রিয়</span>
      case 'trialing':
        return <span className="ab-badge ab-badge-blue"><span className="ab-dot" style={{ background: '#3b82f6' }} /> ট্রায়ালে</span>
      case 'under_review':
      case 'pending':
        return <span className="ab-badge ab-badge-amber"><span className="ab-dot ab-dot-pulse" style={{ background: '#f59e0b' }} /> পর্যালোচনাধীন</span>
      case 'past_due':
        return <span className="ab-badge ab-badge-amber"><span className="ab-dot" style={{ background: '#f59e0b' }} /> বকেয়া</span>
      case 'grace_period':
        return <span className="ab-badge ab-badge-amber"><span className="ab-dot ab-dot-pulse" style={{ background: '#f59e0b' }} /> গ্রেস পিরিয়ড</span>
      case 'canceled':
        return <span className="ab-badge ab-badge-rose">বাতিলকৃত</span>
      case 'rejected':
      case 'failed':
        return <span className="ab-badge ab-badge-rose">প্রত্যাখ্যাত</span>
      case 'expired':
        return <span className="ab-badge ab-badge-slate">মেয়াদোত্তীর্ণ</span>
      default:
        return <span className="ab-badge ab-badge-slate">{status}</span>
    }
  }

  return (
    <div className="ab-container ab-subs-page">
      {/* ─── 1. PAGE HEADER ─── */}
      <div className="ab-header ab-subs-header">
        <div className="ab-subs-header-text">
          <h1 className="ab-title ab-subs-title">
            <span>গ্রাহক ও সাবস্ক্রাইবার তালিকা</span>
            <span className="ab-title-badge">লাইফসাইকেল ম্যানেজার</span>
          </h1>
          <p className="ab-subtitle ab-subs-subtitle">
            ডাক্তার ও হাসপাতালের সক্রিয় সাবস্ক্রিপশন ব্যবস্থাপনা, কোটা পর্যবেক্ষণ এবং লাইফসাইকেল টাইমলাইন অডিট করুন।
          </p>
        </div>

        <div className="ab-header-actions ab-subs-header-actions">
          <button
            onClick={() => refetch()}
            className="ab-btn-refresh"
            title="তালিকা রিফ্রেশ করুন"
            disabled={loading || isFetching}
          >
            <RefreshCw size={15} className={loading || isFetching ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* ─── 2. QUICK NAVIGATION BAR ─── */}
      <AdminBillingTabs />

      {/* ─── 3. KPI METRICS DECK ─── */}
      <div className="ab-kpi-deck">
        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>মোট নিবন্ধিত প্র্যাকটিস</span>
            <Users size={15} color="#64748b" />
          </div>
          <div className="ab-kpi-value">{summaryMetrics.total}</div>
          <div className="ab-kpi-footnote">সকল কনফিগার করা টিয়ার জুড়ে</div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>সক্রিয় পেইড সাবস্ক্রিপশন</span>
            <CheckCircle2 size={15} color="#00b875" />
          </div>
          <div className="ab-kpi-value">{summaryMetrics.active}</div>
          <div className="ab-kpi-footnote">মাসিক পুনরাবৃত্ত রাজস্ব তৈরি করছে</div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>ট্রায়াল ও পর্যবেক্ষণ</span>
            <Clock size={15} color="#3b82f6" />
          </div>
          <div className="ab-kpi-value">{summaryMetrics.trialing}</div>
          <div className="ab-kpi-footnote">সক্রিয় ট্রায়ালের দিন বাকি</div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>পর্যালোচনাধীন</span>
            <Clock size={15} color="#f59e0b" />
          </div>
          <div className="ab-kpi-value">{summaryMetrics.pendingReview}</div>
          <div className="ab-kpi-footnote">ম্যানুয়াল পেমেন্ট অনুমোদনের অপেক্ষায়</div>
        </div>

        <div className="ab-kpi-card ab-kpi-card-wide">
          <div className="ab-kpi-wide-left">
            <div className="ab-kpi-label">
              <span>বকেয়া / গ্রেস পিরিয়ড</span>
              <AlertTriangle size={15} color="#f59e0b" />
            </div>
            <div className="ab-kpi-footnote">নবায়ন পরিশোধের অপেক্ষায়</div>
          </div>
          <div className="ab-kpi-value">{summaryMetrics.pastDue}</div>
        </div>
      </div>

      {/* ─── 4. TOOLBAR ─── */}
      <div className="ab-toolbar">
        <div className="ab-toolbar-left">
          {/* Target Entity Segmented Control */}
          <div className="ab-segmented-group">
            <button
              onClick={() => setEntityFilter('all')}
              className={`ab-segmented-btn ${entityFilter === 'all' ? 'active' : ''}`}
            >
              সকল ধরন
            </button>
            <button
              onClick={() => setEntityFilter('doctor')}
              className={`ab-segmented-btn ${entityFilter === 'doctor' ? 'active' : ''}`}
            >
              <Stethoscope size={13} /> ডাক্তার প্র্যাকটিস
            </button>
            <button
              onClick={() => setEntityFilter('hospital')}
              className={`ab-segmented-btn ${entityFilter === 'hospital' ? 'active' : ''}`}
            >
              <Building2 size={13} /> হাসপাতাল
            </button>
          </div>

          {/* Status Dropdown */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="ab-select"
          >
            <option value="">সকল অবস্থা</option>
            <option value="pending_review">শুধু পর্যালোচনাধীন</option>
            <option value="active">শুধু সক্রিয়</option>
            <option value="trialing">শুধু ট্রায়াল</option>
            <option value="past_due">শুধু বকেয়া</option>
            <option value="grace_period">শুধু গ্রেস পিরিয়ড</option>
            <option value="canceled">শুধু বাতিলকৃত</option>
            <option value="expired">শুধু মেয়াদোত্তীর্ণ</option>
          </select>
        </div>

        <div className="ab-toolbar-right">
          <div className="ab-search-box">
            <Search size={14} />
            <input
              type="text"
              placeholder="গ্রাহকের নাম, ইমেইল, ফোন খুঁজুন..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="ab-search-input"
            />
          </div>
        </div>
      </div>

      {/* ─── 5. ERROR STATE ─── */}
      {error && (
        <div className="ab-error-state" role="alert" aria-live="polite">
          <AlertTriangle size={20} />
          <span>{error}</span>
          <button onClick={() => refetch()} className="ab-btn-secondary">পুনরায় চেষ্টা</button>
        </div>
      )}

      {/* ─── 6. SUBSCRIBERS TABLE ─── */}
      <div className="ab-card-table ab-fade-in">
        <div className="ab-table-responsive ab-subs-desktop-table">
          <table className="ab-table" aria-busy={loading}>
            <thead>
              <tr>
                <th>গ্রাহক / ক্লায়েন্ট</th>
                <th>প্রতিষ্ঠানের ধরন</th>
                <th>নিবন্ধিত টিয়ার</th>
                <th>অবস্থা</th>
                <th>বিলিং মেয়াদের শেষ</th>
                <th style={{ textAlign: 'right' }}>পদক্ষেপ</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="ab-skeleton-row">
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j}><div className="ab-skeleton ab-skeleton-text" /></td>
                    ))}
                  </tr>
                ))
              ) : subscribers.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="ab-empty-state">
                      <Users size={36} className="ab-empty-icon" />
                      <div className="ab-empty-title">কোনো গ্রাহক পাওয়া যায়নি</div>
                      <div className="ab-empty-sub">ফিল্টার বা সার্চ অনুসন্ধান পরিবর্তন করে চেষ্টা করুন</div>
                    </div>
                  </td>
                </tr>
              ) : (
                subscribers.map((sub) => {
                  const isDoctor = (sub.entity_type || '').toLowerCase() === 'doctor'
                  return (
                    <tr key={sub.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '10px',
                              background: isDoctor ? 'rgba(59, 130, 246, 0.12)' : 'rgba(139, 92, 246, 0.12)',
                              color: isDoctor ? '#2563eb' : '#7c3aed',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 800,
                              fontSize: '13px',
                            }}
                          >
                            {isDoctor ? <Stethoscope size={16} /> : <Building2 size={16} />}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, color: 'var(--ab-text)', fontSize: '13.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              {(sub.payment_evidence?.status === 'pending' || sub.status === 'pending') && (
                                <PulseLight size={8} title="নতুন সাবস্ক্রিপশন / যাচাই অপেক্ষমাণ" />
                              )}
                              <span>{sub.subscriber_name || 'নামবিহীন অ্যাকাউন্ট'}</span>
                            </div>
                            <div style={{ fontSize: '11.5px', color: 'var(--ab-text-dim)' }}>
                              {sub.subscriber_email || sub.subscriber_phone || `আইডি #${sub.id}`}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`ab-badge ${isDoctor ? 'ab-badge-blue' : 'ab-badge-purple'}`}>
                          {isDoctor ? 'ডাক্তার' : 'হাসপাতাল'}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--ab-text)' }}>{sub.plan?.name || 'ডিফল্ট টিয়ার'}</div>
                        <div style={{ fontSize: '11.5px', color: 'var(--ab-text-dim)' }}>
                          ৳{Number(sub.plan?.price || 0).toLocaleString()} • {sub.plan?.tier || 'starter'}
                        </div>
                      </td>
                      <td>{getStatusBadge(sub.status, sub)}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: 'var(--ab-text-muted)' }}>
                          <Calendar size={13} color="var(--ab-text-dim)" />
                          {sub.ends_at ? new Date(sub.ends_at).toLocaleDateString('bn-BD') : 'চলমান'}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          onClick={() => openDrawer(sub)}
                          className="ab-btn-secondary"
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                          aria-label="Open subscriber timeline"
                        >
                          <Eye size={13} /> টাইমলাইন
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Native Mobile Subscriber Cards */}
        <div className="ab-subs-mobile-list">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="ab-sub-mob-card">
                <div className="ab-skeleton ab-skeleton-text" style={{ width: '65%', height: 16 }} />
                <div className="ab-skeleton ab-skeleton-text" style={{ width: '45%', height: 12 }} />
                <div className="ab-skeleton ab-skeleton-text" style={{ width: '100%', height: 42 }} />
              </div>
            ))
          ) : subscribers.length === 0 ? (
            <div className="ab-empty-state" style={{ padding: '36px 16px' }}>
              <Users size={34} className="ab-empty-icon" />
              <div className="ab-empty-title">কোনো গ্রাহক পাওয়া যায়নি</div>
              <div className="ab-empty-sub">ফিল্টার বা সার্চ অনুসন্ধান পরিবর্তন করে চেষ্টা করুন</div>
            </div>
          ) : (
            subscribers.map((sub) => {
              const isDoctor = (sub.entity_type || '').toLowerCase() === 'doctor'
              const isPendingReview = sub.payment_evidence?.status === 'pending' || sub.status === 'pending'
              const accentClass = isPendingReview
                ? 'is-amber'
                : sub.status === 'active'
                  ? 'is-emerald'
                  : sub.status === 'trialing'
                    ? 'is-blue'
                    : ['canceled', 'rejected', 'failed'].includes(sub.status)
                      ? 'is-rose'
                      : 'is-slate'

              return (
                <div key={sub.id} className={`ab-sub-mob-card ${accentClass}`}>
                  {/* Top Row: Avatar + Name + Status */}
                  <div className="ab-sub-mob-top">
                    <div className="ab-sub-mob-identity">
                      <div className={`ab-sub-mob-avatar ${isDoctor ? 'is-doc' : 'is-hosp'}`}>
                        {isDoctor ? <Stethoscope size={16} /> : <Building2 size={16} />}
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div className="ab-sub-mob-name">
                          {isPendingReview && (
                            <PulseLight size={8} title="নতুন সাবস্ক্রিপশন / যাচাই অপেক্ষমাণ" />
                          )}
                          <span>{sub.subscriber_name || 'নামবিহীন অ্যাকাউন্ট'}</span>
                        </div>
                        <div className="ab-sub-mob-contact">
                          {sub.subscriber_email || sub.subscriber_phone || `আইডি #${sub.id}`}
                        </div>
                      </div>
                    </div>
                    <div className="ab-sub-mob-status-wrap">
                      {getStatusBadge(sub.status, sub)}
                    </div>
                  </div>

                  {/* Plan & Billing Info Box */}
                  <div className="ab-sub-mob-plan-box">
                    <div className="ab-sub-mob-plan-row">
                      <div style={{ minWidth: 0 }}>
                        <div className="ab-sub-mob-plan-name">{sub.plan?.name || 'ডিফল্ট টিয়ার'}</div>
                        <div className="ab-sub-mob-plan-price">
                          ৳{Number(sub.plan?.price || 0).toLocaleString()} • {sub.plan?.tier || 'starter'}
                        </div>
                      </div>
                      <span className={`ab-badge ${isDoctor ? 'ab-badge-blue' : 'ab-badge-purple'}`}>
                        {isDoctor ? 'ডাক্তার' : 'হাসপাতাল'}
                      </span>
                    </div>
                    <div className="ab-sub-mob-date-row">
                      <span className="ab-sub-mob-date-label">বিলিং মেয়াদের শেষ</span>
                      <span className="ab-sub-mob-date-val">
                        <Calendar size={12} />
                        {sub.ends_at ? new Date(sub.ends_at).toLocaleDateString('bn-BD') : 'চলমান'}
                      </span>
                    </div>
                  </div>

                  {/* Action Button */}
                  <button
                    type="button"
                    onClick={() => openDrawer(sub)}
                    className="ab-sub-mob-action-btn"
                  >
                    <Eye size={14} />
                    <span>{isPendingReview ? 'পেমেন্ট যাচাই ও টাইমলাইন' : 'টাইমলাইন ও বিস্তারিত দেখুন'}</span>
                  </button>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* ─── 7. PAGINATION ─── */}
      {meta.last_page > 1 && (
        <div className="ab-pagination">
          <button
            className="ab-btn-secondary"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page <= 1}
            aria-label="Previous page"
          >
            ← পূর্ববর্তী
          </button>
          <span className="ab-pagination-info">
            পৃষ্ঠা {meta.current_page || page} / {meta.last_page} &bull; মোট {meta.total}টি
          </span>
          <button
            className="ab-btn-secondary"
            onClick={() => setPage(p => Math.min(meta.last_page, p + 1))}
            disabled={page >= meta.last_page}
            aria-label="Next page"
          >
            পরবর্তী →
          </button>
        </div>
      )}

      {/* ─── 8. LIFECYCLE TIMELINE & DETAIL DRAWER ─── */}
      {selectedSub && (
        <div className="ab-drawer-backdrop" onClick={closeDrawer}>
          <div className="ab-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="ab-drawer-header">
              <div>
                <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--ab-text)' }}>
                  {selectedSub.subscriber_name}
                </h2>
                <div style={{ fontSize: '12px', color: 'var(--ab-text-muted)', marginTop: '2px' }}>
                  {selectedSub.entity_type === 'Doctor' ? 'ডাক্তার' : 'হাসপাতাল'} ক্লায়েন্ট • সাবস্ক্রিপশন #{selectedSub.id}
                </div>
              </div>
              <button
                onClick={closeDrawer}
                style={{ background: 'transparent', border: 'none', color: 'var(--ab-text-muted)', cursor: 'pointer', padding: '4px' }}
                aria-label="Close drawer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="ab-drawer-body">
              {/* Approval Alerts */}
              {approvalError && (
                <div
                  role="alert"
                  style={{
                    padding: '12px 16px',
                    borderRadius: '10px',
                    background: 'rgba(239, 68, 68, 0.12)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#ef4444',
                    fontSize: '13px',
                    fontWeight: 600,
                  }}
                >
                  {approvalError}
                </div>
              )}

              {approvalSuccess && (
                <div
                  role="status"
                  style={{
                    padding: '12px 16px',
                    borderRadius: '10px',
                    background: 'rgba(0, 184, 117, 0.12)',
                    border: '1px solid rgba(0, 184, 117, 0.3)',
                    color: '#00b875',
                    fontSize: '13px',
                    fontWeight: 600,
                  }}
                >
                  {approvalSuccess}
                </div>
              )}

              {/* Account Quick Card */}
              <div style={{ background: 'var(--ab-card-header)', border: '1px solid var(--ab-border)', borderRadius: '12px', padding: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--ab-text-muted)' }}>নিবন্ধিত প্ল্যান</span>
                  <span style={{ fontSize: '12.5px', fontWeight: 800, color: 'var(--ab-text)' }}>{selectedSub.plan?.name}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--ab-text-muted)' }}>বর্তমান অবস্থা</span>
                  <div>{getStatusBadge(selectedSub.status, selectedSub)}</div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--ab-text-muted)' }}>সাইকেল ফি</span>
                  <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--ab-text)' }}>
                    ৳{Number(selectedSub.plan?.price || 0).toLocaleString()} / {selectedSub.billing_cycle === 'annual' ? 'বছর' : 'মাস'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--ab-text-muted)' }}>বিলিং মেয়াদ শেষ</span>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--ab-text)' }}>
                    {selectedSub.ends_at ? new Date(selectedSub.ends_at).toLocaleString('bn-BD') : 'চলমান'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: selectedSub.cancellation_reason ? '8px' : '0' }}>
                  <span style={{ fontSize: '12px', color: 'var(--ab-text-muted)' }}>অটো-রিনিউ</span>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: selectedSub.auto_renew ? '#00b875' : '#d97706' }}>
                    {selectedSub.auto_renew ? 'চালু আছে' : 'বন্ধ'}
                  </span>
                </div>
                {selectedSub.cancellation_reason && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', paddingTop: '8px', borderTop: '1px dashed var(--ab-border)' }}>
                    <span style={{ fontSize: '12px', color: 'var(--ab-text-muted)', flexShrink: 0 }}>সর্বশেষ কারণ</span>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#dc2626', textAlign: 'right' }}>
                      {selectedSub.cancellation_reason}
                    </span>
                  </div>
                )}
              </div>

              {/* ─── Payment Evidence Card ─── */}
              {selectedSub.payment_evidence && (
                <div style={{ background: 'var(--ab-card-header)', border: '1px solid var(--ab-border)', borderRadius: '12px', padding: '16px' }}>
                  <h3 style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ab-text-muted)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <FileText size={13} /> পেমেন্ট প্রমাণপত্র
                    <span style={{
                      marginLeft: 'auto',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      fontSize: '10px',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      background: selectedSub.payment_evidence.status === 'verified' ? 'rgba(16,185,129,0.12)' :
                                  selectedSub.payment_evidence.status === 'failed' ? 'rgba(239,68,68,0.12)' : 'rgba(245,158,11,0.12)',
                      color: selectedSub.payment_evidence.status === 'verified' ? '#059669' :
                             selectedSub.payment_evidence.status === 'failed' ? '#dc2626' : '#d97706',
                    }}>
                      {selectedSub.payment_evidence.status === 'verified' ? 'অনুমোদিত' :
                       selectedSub.payment_evidence.status === 'failed' ? 'ব্যর্থ' : 'পর্যালোচনাধীন'}
                    </span>
                  </h3>

                  {[
                    ['পেমেন্ট গেটওয়ে', selectedSub.payment_evidence.gateway?.replace('_', ' ')?.toUpperCase()],
                    ['লেনদেন রেফারেন্স', selectedSub.payment_evidence.transaction_reference],
                    ['পরিমাণ', selectedSub.payment_evidence.amount ? `৳${Number(selectedSub.payment_evidence.amount).toLocaleString()}` : '—'],
                    ['প্রেরক নম্বর', selectedSub.payment_evidence.sender_number || '—'],
                    ['প্রাপক নম্বর', selectedSub.payment_evidence.receiver_number || '—'],
                    ['জমা দেওয়ার সময়', selectedSub.payment_evidence.submitted_at ? new Date(selectedSub.payment_evidence.submitted_at).toLocaleString('bn-BD') : '—'],
                    ['যাচাইয়ের সময়', selectedSub.payment_evidence.verified_at ? new Date(selectedSub.payment_evidence.verified_at).toLocaleString('bn-BD') : 'পর্যালোচনার অপেক্ষায়'],
                    ['অনুমোদনকারী', selectedSub.payment_evidence.approver || '—'],
                    ['অডিট নোট', selectedSub.payment_evidence.audit_note || '—'],
                  ].map(([label, value]) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '7px', gap: '12px' }}>
                      <span style={{ fontSize: '11.5px', color: 'var(--ab-text-muted)', flexShrink: 0 }}>{label}</span>
                      <span style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--ab-text)', textAlign: 'right', wordBreak: 'break-all' }}>{value}</span>
                    </div>
                  ))}

                  {/* Payment Slip Screenshot */}
                  {(slipBlobUrl || slipBlobLoading || selectedSub.payment_evidence.has_slip) && (
                    <div style={{ marginTop: '14px', borderTop: '1px solid var(--ab-border)', paddingTop: '12px' }}>
                      <label style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--ab-text-muted)', display: 'block', marginBottom: '6px' }}>
                        পেমেন্ট প্রমাণ স্লিপ
                      </label>
                      <div style={{ border: '1px solid var(--ab-border)', borderRadius: '10px', overflow: 'hidden', textAlign: 'center', background: '#0f172a', minHeight: '140px', maxHeight: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '6px' }}>
                        {slipBlobLoading ? (
                          <div style={{ color: '#94a3b8', fontSize: '12px' }}>পেমেন্ট স্লিপ লোড হচ্ছে...</div>
                        ) : slipBlobUrl ? (
                          <img
                            src={slipBlobUrl}
                            alt="Payment Proof"
                            style={{ maxHeight: '210px', maxWidth: '100%', objectFit: 'contain' }}
                          />
                        ) : (
                          <a
                            href={getAdminManualPaymentSlipUrl(selectedSub.payment_evidence.transaction_id)}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '7px 14px',
                              borderRadius: '8px',
                              background: 'rgba(99,102,241,0.1)',
                              color: '#6366f1',
                              fontSize: '12px',
                              fontWeight: 700,
                              textDecoration: 'none',
                              border: '1px solid rgba(99,102,241,0.2)',
                            }}
                          >
                            <ExternalLink size={13} /> নতুন ট্যাবে স্লিপ দেখুন
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Audit Note Input for Pending Manual Payment */}
                  {selectedSub.payment_evidence.status === 'pending' && (
                    <div style={{ marginTop: '14px', borderTop: '1px solid var(--ab-border)', paddingTop: '12px' }}>
                      <label className="ab-form-label" style={{ fontSize: '12px', fontWeight: 700 }}>
                        যাচাইয়ের অডিট নোট *{' '}
                        <span style={{ fontWeight: 400, color: 'var(--ab-text-dim)' }}>
                          (অনুমোদন বা প্রত্যাখ্যানের জন্য আবশ্যক)
                        </span>
                      </label>
                      <textarea
                        rows={2}
                        value={approvalNote}
                        onChange={(e) => setApprovalNote(e.target.value)}
                        placeholder="যেমন: বিকাশ বা ব্যাংক স্টেটমেন্টের সাথে ট্রানজেকশন রেফারেন্স মিলিয়ে পুরো অর্থ পাওয়া গেছে।"
                        className="ab-form-textarea"
                        style={{ fontSize: '12px' }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Lifecycle Events Timeline */}
              <div>
                <h3 style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ab-text-muted)', marginBottom: '14px' }}>
                  সাবস্ক্রিপশন লাইফসাইকেল ইভেন্ট টাইমলাইন
                </h3>

                {drawerLoading ? (
                  <div style={{ padding: '30px', textAlign: 'center', color: 'var(--ab-text-muted)' }}>
                    <RefreshCw size={18} className="animate-spin" style={{ margin: '0 auto 8px auto' }} />
                    অডিট ট্রেইল লোড হচ্ছে...
                  </div>
                ) : timeline.length === 0 ? (
                  <div style={{ padding: '30px', textAlign: 'center', color: 'var(--ab-text-muted)', fontSize: '13px' }}>
                    এই সাবস্ক্রিপশনের জন্য এখনও কোনো অডিট রেকর্ড পাওয়া যায়নি।
                  </div>
                ) : (
                  <div className="ab-timeline">
                    {timeline.map((event, idx) => (
                      <div key={idx} className="ab-timeline-item">
                        <div
                          className="ab-timeline-dot"
                          style={{
                            background:
                              event.type === 'success' ? '#00b875' :
                              event.type === 'danger' ? '#ef4444' :
                              event.type === 'warning' ? '#f59e0b' : '#3b82f6',
                          }}
                        />
                        <div className="ab-timeline-content">
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                            <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--ab-text)' }}>{event.title}</div>
                            {event.actor_name && (
                              <span style={{ fontSize: '10.5px', fontWeight: 700, padding: '2px 7px', borderRadius: '6px', background: 'var(--ab-pill-bg)', color: 'var(--ab-text-muted)', border: '1px solid var(--ab-border)' }}>
                                {event.actor_name}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--ab-text-muted)', marginTop: '3px', lineHeight: 1.45 }}>{event.description}</div>
                          <div style={{ fontSize: '10.5px', color: 'var(--ab-text-dim)', marginTop: '4px' }}>
                            {event.timestamp ? new Date(event.timestamp).toLocaleString('bn-BD') : ''}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Drawer Actions */}
            <div className="ab-drawer-footer" style={{ flexDirection: 'column', gap: '8px' }}>
              {selectedSub.payment_evidence?.status === 'pending' ? (
                <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                  <button
                    onClick={() => handleApprovalAction('approve')}
                    className="ab-btn-primary"
                    style={{
                      flex: 2,
                      justifyContent: 'center',
                      background: '#00b875',
                      borderColor: '#00b875',
                      fontWeight: 700,
                    }}
                    disabled={approvalProcessing || !hasPermission('billing.manual.approve')}
                    title={!hasPermission('billing.manual.approve') ? 'অনুমতি নেই' : 'পেমেন্ট অনুমোদন ও সাবস্ক্রিপশন সক্রিয় করুন'}
                    aria-label="Approve subscription payment"
                  >
                    {approvalProcessing ? (
                      <>
                        <RefreshCw size={14} className="animate-spin" /> প্রক্রিয়াকরণ...
                      </>
                    ) : (
                      <>
                        <Check size={15} /> অনুমোদন ও সক্রিয় করুন
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => handleApprovalAction('reject')}
                    className="ab-btn-secondary"
                    style={{
                      flex: 1,
                      justifyContent: 'center',
                      color: '#ef4444',
                      borderColor: 'rgba(239, 68, 68, 0.3)',
                      fontWeight: 700,
                    }}
                    disabled={approvalProcessing || !hasPermission('billing.manual.approve')}
                    title={!hasPermission('billing.manual.approve') ? 'অনুমতি নেই' : 'পেমেন্ট প্রত্যাখ্যান করুন'}
                    aria-label="Reject subscription payment"
                  >
                    <X size={15} /> প্রত্যাখ্যান করুন
                  </button>
                </div>
              ) : (() => {
                const subStatus = selectedSub.status
                const isEnded = ['canceled', 'expired', 'rejected', 'failed'].includes(subStatus)
                const isScheduledCancel = Boolean(
                  selectedSub.is_cancel_scheduled
                  || (!selectedSub.auto_renew && selectedSub.canceled_at && ['active', 'trialing', 'grace_period'].includes(subStatus))
                )

                if (isEnded) {
                  const statusLabel = subStatus === 'canceled'
                    ? 'এই সাবস্ক্রিপশনটি ইতিমধ্যে বাতিলকৃত'
                    : subStatus === 'expired'
                      ? 'এই সাবস্ক্রিপশনটির মেয়াদোত্তীর্ণ হয়েছে'
                      : 'এই সাবস্ক্রিপশনটি বর্তমানে নিষ্ক্রিয়'
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
                      <div className="ab-drawer-status-banner is-ended">
                        <Ban size={15} style={{ flexShrink: 0 }} />
                        <span>{statusLabel}</span>
                      </div>
                      {['canceled', 'expired'].includes(subStatus) && (
                        <button
                          onClick={() => openLifecycleModal('reactivate')}
                          className="ab-btn-primary"
                          style={{ width: '100%', justifyContent: 'center', background: '#00b875', borderColor: '#00b875', fontWeight: 700 }}
                          disabled={!canManageSubscription}
                          title={!canManageSubscription ? 'অনুমতি নেই' : 'সাবস্ক্রিপশন পুনরায় সক্রিয় করুন'}
                          aria-label="Reactivate subscription"
                        >
                          <RotateCcw size={15} /> পুনরায় সক্রিয় করুন (Reactivate)
                        </button>
                      )}
                    </div>
                  )
                }

                if (isScheduledCancel) {
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
                      <div className="ab-drawer-status-banner is-scheduled">
                        <Clock size={15} style={{ flexShrink: 0 }} />
                        <span>বর্তমান মেয়াদ শেষে স্বয়ংক্রিয়ভাবে বাতিল হবে</span>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                        <button
                          onClick={() => openLifecycleModal('resume')}
                          className="ab-btn-primary"
                          style={{ flex: 1, justifyContent: 'center', background: '#00b875', borderColor: '#00b875', fontWeight: 700 }}
                          disabled={!canManageSubscription}
                          title={!canManageSubscription ? 'অনুমতি নেই' : 'বাতিলের নির্ধারণ প্রত্যাহার করুন'}
                          aria-label="Resume subscription auto-renewal"
                        >
                          <RotateCcw size={14} /> বাতিল প্রত্যাহার
                        </button>
                        <button
                          onClick={() => openLifecycleModal('cancel_immediate')}
                          className="ab-btn-secondary"
                          style={{ flex: 1, justifyContent: 'center', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)', fontWeight: 700 }}
                          disabled={!canManageSubscription}
                          title={!canManageSubscription ? 'অনুমতি নেই' : 'অবিলম্বে বাতিল করুন'}
                          aria-label="Cancel subscription immediately"
                        >
                          <Ban size={14} /> অবিলম্বে বাতিল
                        </button>
                      </div>
                    </div>
                  )
                }

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
                    <button
                      onClick={() => openLifecycleModal('extend')}
                      className="ab-btn-secondary"
                      style={{ width: '100%', justifyContent: 'center', color: '#0284c7', borderColor: 'rgba(2, 132, 199, 0.3)', fontWeight: 700 }}
                      disabled={!canManageSubscription}
                      title={!canManageSubscription ? 'অনুমতি নেই' : 'সাবস্ক্রিপশনের মেয়াদ বাড়ান'}
                      aria-label="Extend subscription period"
                    >
                      <CalendarPlus size={15} /> মেয়াদ বাড়ান (+দিন)
                    </button>
                    <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                      <button
                        onClick={() => openLifecycleModal('cancel_period_end')}
                        className="ab-btn-secondary"
                        style={{ flex: 1, justifyContent: 'center', color: '#d97706', fontWeight: 700 }}
                        disabled={!canManageSubscription}
                        title={!canManageSubscription ? 'অনুমতি নেই' : 'মেয়াদ শেষে বাতিল করুন'}
                        aria-label="Cancel subscription at period end"
                      >
                        <Clock size={14} /> মেয়াদ শেষে বাতিল
                      </button>
                      <button
                        onClick={() => openLifecycleModal('cancel_immediate')}
                        className="ab-btn-secondary"
                        style={{ flex: 1, justifyContent: 'center', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)', fontWeight: 700 }}
                        disabled={!canManageSubscription}
                        title={!canManageSubscription ? 'অনুমতি নেই' : 'অবিলম্বে বাতিল করুন'}
                        aria-label="Cancel subscription immediately"
                      >
                        <Ban size={14} /> অবিলম্বে বাতিল
                      </button>
                    </div>
                  </div>
                )
              })()}
            </div>

          </div>
        </div>
      )}

      {/* ─── 9. ENTERPRISE CENTERED LIFECYCLE ACTION POP-UP ─── */}
      {selectedSub && lifecycleModal && (() => {
        const isDoctorEntity = selectedSub.entity_type === 'Doctor'
        const modalConfig = {
          cancel_immediate: {
            tone: 'is-danger',
            icon: <Ban size={26} strokeWidth={2.2} />,
            title: 'অবিলম্বে সাবস্ক্রিপশন বাতিল?',
            subtitle: 'এই কাজটি নিশ্চিত করলে তাৎক্ষণিকভাবে সকল প্রিমিয়াম অ্যাক্সেস বন্ধ হয়ে যাবে এবং গ্রাহকের কাছে নোটিফিকেশন যাবে।',
            notice: 'অবিলম্বে বাতিল করলে গ্রাহক এই মুহূর্ত থেকেই সাবস্ক্রিপশনের কোনো ফিচার ব্যবহার করতে পারবেন না। প্রয়োজনে পরে পুনরায় সক্রিয় করা যাবে।',
            ctaLabel: 'হ্যাঁ, অবিলম্বে বাতিল করুন',
            ctaIcon: <Ban size={15} />,
            loadingLabel: 'বাতিল হচ্ছে...',
            reasonPlaceholder: 'যেমন: পেমেন্ট রিফান্ড করা হয়েছে / নীতিমালা ভঙ্গ / গ্রাহকের অনুরোধ...',
            showDays: false,
          },
          cancel_period_end: {
            tone: 'is-amber',
            icon: <Clock size={26} strokeWidth={2.2} />,
            title: 'মেয়াদ শেষে সাবস্ক্রিপশন বাতিল?',
            subtitle: 'বর্তমান বিলিং সাইকেল শেষ না হওয়া পর্যন্ত অ্যাক্সেস চালু থাকবে, এরপর অটো-রিনিউ বন্ধ হয়ে বাতিল হবে।',
            notice: 'গ্রাহকের বর্তমান মেয়াদ শেষ হওয়া পর্যন্ত সব ফিচার সচল থাকবে। এর আগে যেকোনো সময় "বাতিল প্রত্যাহার" করা যাবে।',
            ctaLabel: 'মেয়াদ শেষে বাতিল নির্ধারণ করুন',
            ctaIcon: <Clock size={15} />,
            loadingLabel: 'নির্ধারণ হচ্ছে...',
            reasonPlaceholder: 'যেমন: গ্রাহক পরবর্তী মাসে রিনিউ করতে চান না...',
            showDays: false,
          },
          resume: {
            tone: 'is-emerald',
            icon: <RotateCcw size={26} strokeWidth={2.2} />,
            title: 'বাতিল প্রত্যাহার ও অটো-রিনিউ চালু?',
            subtitle: 'মেয়াদ শেষে বাতিলের নির্ধারণ বাতিল করে সাবস্ক্রিপশনটি নিরবচ্ছিন্ন রাখা হবে।',
            notice: 'অটো-রিনিউ পুনরায় চালু হবে এবং গ্রাহক ইন-অ্যাপ নোটিফিকেশন পাবেন।',
            ctaLabel: 'হ্যাঁ, বাতিল প্রত্যাহার করুন',
            ctaIcon: <RotateCcw size={15} />,
            loadingLabel: 'হালনাগাদ হচ্ছে...',
            reasonPlaceholder: 'যেমন: গ্রাহকের সাথে আলোচনার পর পুনরায় চালু...',
            showDays: false,
          },
          reactivate: {
            tone: 'is-emerald',
            icon: <RotateCcw size={26} strokeWidth={2.2} />,
            title: 'সাবস্ক্রিপশন পুনরায় সক্রিয় করুন',
            subtitle: 'বাতিল বা মেয়াদোত্তীর্ণ সাবস্ক্রিপশনটি নতুন মেয়াদসহ পুনরায় সক্রিয় করা হবে।',
            notice: 'সক্রিয় করার সাথে সাথেই গ্রাহকের সকল প্রিমিয়াম ফিচার ও গেট ক্যাশ রিয়েল-টাইমে আনলক হয়ে যাবে।',
            ctaLabel: 'পুনরায় সক্রিয় করুন',
            ctaIcon: <Check size={15} />,
            loadingLabel: 'সক্রিয় হচ্ছে...',
            reasonPlaceholder: 'যেমন: ম্যানুয়াল ভেরিফিকেশন সম্পন্ন / কমপ্লিমেন্টারি অ্যাক্সেস...',
            showDays: true,
            daysLabel: 'নতুন মেয়াদ (দিন)',
            presets: [7, 15, 30, 90, 365],
            maxDays: 730,
          },
          extend: {
            tone: 'is-blue',
            icon: <CalendarPlus size={26} strokeWidth={2.2} />,
            title: 'সাবস্ক্রিপশনের মেয়াদ বাড়ান',
            subtitle: 'বর্তমান মেয়াদ শেষের তারিখের সাথে অতিরিক্ত দিন যোগ করা হবে।',
            notice: 'নতুন মেয়াদ তাৎক্ষণিকভাবে কার্যকর হবে এবং অডিট টাইমলাইনে রেকর্ড থাকবে।',
            ctaLabel: 'মেয়াদ বৃদ্ধি নিশ্চিত করুন',
            ctaIcon: <CalendarPlus size={15} />,
            loadingLabel: 'হালনাগাদ হচ্ছে...',
            reasonPlaceholder: 'যেমন: সাপোর্ট কমপেনসেশন / বোনাস মেয়াদ...',
            showDays: true,
            daysLabel: 'কত দিন বাড়াবেন?',
            presets: [7, 15, 30, 60, 90],
            maxDays: 365,
          },
        }[lifecycleModal]

        if (!modalConfig) return null

        return (
          <div
            className="ab-confirm-backdrop"
            onClick={closeLifecycleModal}
            role="presentation"
          >
            <div
              className="ab-confirm-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ab-lifecycle-modal-title"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={closeLifecycleModal}
                disabled={lifecycleProcessing}
                className="ab-confirm-close-btn"
                aria-label="বন্ধ করুন"
              >
                <X size={18} />
              </button>

              <div className="ab-confirm-hero">
                <div className={`ab-confirm-icon-ring ${modalConfig.tone}`}>
                  {modalConfig.icon}
                </div>
                <h2 id="ab-lifecycle-modal-title" className="ab-confirm-title">
                  {modalConfig.title}
                </h2>
                <p className="ab-confirm-subtitle">
                  {modalConfig.subtitle}
                </p>
              </div>

              {/* Subscriber Summary Box */}
              <div className="ab-confirm-summary">
                <div className="ab-confirm-summary-top">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: 'var(--ab-text-muted)' }}>
                    {isDoctorEntity ? <Stethoscope size={13} color="#00b875" /> : <Building2 size={13} color="#6366f1" />}
                    {isDoctorEntity ? 'ডাক্তার' : 'হাসপাতাল'} • #{selectedSub.id}
                  </span>
                  {getStatusBadge(selectedSub.status, selectedSub)}
                </div>

                <div className="ab-confirm-summary-main">
                  <div>
                    <div className="ab-confirm-sub-name">{selectedSub.subscriber_name}</div>
                    <div className="ab-confirm-plan-name">প্ল্যান: {selectedSub.plan?.name || '—'}</div>
                  </div>
                  <div className="ab-confirm-price-col">
                    <div className="ab-confirm-price">
                      ৳{Number(selectedSub.plan?.price || 0).toLocaleString()}
                      <span> / {selectedSub.billing_cycle === 'annual' ? 'বছর' : 'মাস'}</span>
                    </div>
                    <div className="ab-confirm-end">
                      মেয়াদ: {selectedSub.ends_at ? new Date(selectedSub.ends_at).toLocaleDateString('bn-BD') : 'চলমান'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Duration Days Selector (Extend / Reactivate) */}
              {modalConfig.showDays && (
                <div className="ab-confirm-field">
                  <label className="ab-confirm-label">{modalConfig.daysLabel}</label>
                  <div className="ab-day-presets">
                    {modalConfig.presets.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setLifecycleDays(d)}
                        className={`ab-day-chip ${Number(lifecycleDays) === d ? 'active' : ''}`}
                        disabled={lifecycleProcessing}
                      >
                        +{d} দিন
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={modalConfig.maxDays}
                    value={lifecycleDays}
                    onChange={(e) => setLifecycleDays(e.target.value)}
                    disabled={lifecycleProcessing}
                    className="ab-confirm-input"
                    placeholder="দিনের সংখ্যা লিখুন"
                  />
                </div>
              )}

              {/* Audit Reason Input */}
              <div className="ab-confirm-field">
                <label className="ab-confirm-label">
                  কারণ / অডিট নোট <span>(ঐচ্ছিক — টাইমলাইনে সংরক্ষিত থাকবে)</span>
                </label>
                <input
                  type="text"
                  maxLength={255}
                  value={lifecycleReason}
                  onChange={(e) => setLifecycleReason(e.target.value)}
                  disabled={lifecycleProcessing}
                  className="ab-confirm-input"
                  placeholder={modalConfig.reasonPlaceholder}
                />
              </div>

              {/* Safety Notice */}
              <div className={`ab-confirm-notice ${modalConfig.tone}`}>
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>{modalConfig.notice}</div>
              </div>

              {lifecycleError && (
                <div className="ab-confirm-error">
                  <XCircle size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
                  <span>{lifecycleError}</span>
                </div>
              )}

              <div className="ab-confirm-actions">
                <button
                  type="button"
                  onClick={closeLifecycleModal}
                  disabled={lifecycleProcessing}
                  className="ab-confirm-btn-cancel"
                >
                  ফিরে যান
                </button>
                <button
                  type="button"
                  onClick={handleConfirmLifecycleAction}
                  disabled={lifecycleProcessing}
                  className={`ab-confirm-btn-submit ${modalConfig.tone}`}
                >
                  {lifecycleProcessing ? (
                    <>
                      <RefreshCw size={15} className="animate-spin" /> {modalConfig.loadingLabel}
                    </>
                  ) : (
                    <>
                      {modalConfig.ctaIcon} {modalConfig.ctaLabel}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )
      })()}

      <style>{`
        .ab-subs-mobile-list {
          display: none;
        }
        @media (max-width: 640px) {
          .ab-subs-page {
            padding: 0 0 28px !important;
          }
          .ab-subs-header {
            flex-direction: row !important;
            align-items: flex-start !important;
            justify-content: space-between !important;
            gap: 10px !important;
            margin-bottom: 12px !important;
          }
          .ab-subs-header-text {
            flex: 1 1 auto !important;
            min-width: 0 !important;
          }
          .ab-subs-title {
            font-size: 1.08rem !important;
            line-height: 1.3 !important;
            flex-wrap: wrap !important;
            gap: 6px !important;
          }
          .ab-subs-title .ab-title-badge {
            font-size: 10px !important;
            padding: 2px 7px !important;
          }
          .ab-subs-subtitle {
            font-size: 11.5px !important;
            line-height: 1.4 !important;
            margin-top: 4px !important;
          }
          .ab-subs-header-actions {
            flex-shrink: 0 !important;
          }
          .ab-subs-page .abt-quick-nav {
            margin-bottom: 14px !important;
            padding: 4px 2px 10px 2px !important;
          }
          .ab-subs-page .abt-nav-link {
            padding: 6px 11px !important;
            font-size: 11.5px !important;
          }

          /* 2x2 + Wide 5th KPI Card */
          .ab-subs-page .ab-kpi-deck {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 8px !important;
            margin-bottom: 14px !important;
          }
          .ab-subs-page .ab-kpi-card {
            padding: 10px 11px !important;
            border-radius: 12px !important;
          }
          .ab-subs-page .ab-kpi-label {
            font-size: 10.5px !important;
            gap: 4px !important;
          }
          .ab-subs-page .ab-kpi-value {
            font-size: 1.35rem !important;
            margin: 4px 0 2px !important;
          }
          .ab-subs-page .ab-kpi-footnote {
            font-size: 10px !important;
            line-height: 1.3 !important;
          }
          .ab-subs-page .ab-kpi-card-wide {
            grid-column: 1 / -1 !important;
            display: flex !important;
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
            gap: 10px !important;
            padding: 11px 13px !important;
          }
          .ab-subs-page .ab-kpi-card-wide .ab-kpi-value {
            margin: 0 !important;
            font-size: 1.45rem !important;
          }

          /* Clean Toolbar */
          .ab-subs-page .ab-toolbar {
            gap: 8px !important;
            margin-bottom: 12px !important;
          }
          .ab-subs-page .ab-toolbar-left {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 8px !important;
          }
          .ab-subs-page .ab-segmented-group {
            width: 100% !important;
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
            gap: 3px !important;
            padding: 3px !important;
          }
          .ab-subs-page .ab-segmented-btn {
            width: 100% !important;
            justify-content: center !important;
            padding: 7px 4px !important;
            font-size: 11px !important;
            white-space: nowrap !important;
          }
          .ab-subs-page .ab-select {
            width: 100% !important;
            height: 38px !important;
            font-size: 12.5px !important;
          }
          .ab-subs-page .ab-search-box {
            width: 100% !important;
          }

          /* Swap Desktop Table for Native Mobile Subscriber Cards */
          .ab-subs-desktop-table {
            display: none !important;
          }
          .ab-subs-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
            padding: 10px;
          }
          .ab-sub-mob-card {
            background: var(--ab-card, #ffffff);
            border: 1px solid var(--ab-border, #e2e8f0);
            border-left: 3.5px solid #94a3b8;
            border-radius: 13px;
            padding: 12px;
            display: flex;
            flex-direction: column;
            gap: 10px;
            box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
          }
          .ab-sub-mob-card.is-emerald { border-left-color: #00b875; }
          .ab-sub-mob-card.is-amber { border-left-color: #f59e0b; }
          .ab-sub-mob-card.is-blue { border-left-color: #3b82f6; }
          .ab-sub-mob-card.is-rose { border-left-color: #ef4444; }
          .ab-sub-mob-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
          }
          .ab-sub-mob-identity {
            display: flex;
            align-items: center;
            gap: 9px;
            min-width: 0;
            flex: 1 1 auto;
          }
          .ab-sub-mob-avatar {
            width: 34px;
            height: 34px;
            border-radius: 10px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .ab-sub-mob-avatar.is-doc {
            background: rgba(59, 130, 246, 0.12);
            color: #2563eb;
          }
          .ab-sub-mob-avatar.is-hosp {
            background: rgba(139, 92, 246, 0.12);
            color: #7c3aed;
          }
          .ab-sub-mob-name {
            display: flex;
            align-items: center;
            gap: 5px;
            font-size: 13.5px;
            font-weight: 800;
            color: var(--ab-text, #0f172a);
            line-height: 1.25;
          }
          .ab-sub-mob-name span {
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .ab-sub-mob-contact {
            font-size: 11px;
            color: var(--ab-text-dim, #64748b);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            margin-top: 1px;
          }
          .ab-sub-mob-status-wrap {
            flex-shrink: 0;
          }
          .ab-sub-mob-status-wrap .ab-badge {
            font-size: 10px !important;
            padding: 3px 7px !important;
          }
          .ab-sub-mob-plan-box {
            background: var(--ab-card-header, #f8fafc);
            border: 1px solid var(--ab-border, #e2e8f0);
            border-radius: 10px;
            padding: 9px 10px;
            display: flex;
            flex-direction: column;
            gap: 7px;
          }
          .ab-sub-mob-plan-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }
          .ab-sub-mob-plan-name {
            font-size: 12.5px;
            font-weight: 800;
            color: var(--ab-text, #0f172a);
          }
          .ab-sub-mob-plan-price {
            font-size: 11px;
            font-weight: 600;
            color: var(--ab-text-dim, #64748b);
            margin-top: 1px;
          }
          .ab-sub-mob-date-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding-top: 6px;
            border-top: 1px dashed var(--ab-border, #e2e8f0);
            font-size: 11px;
          }
          .ab-sub-mob-date-label {
            color: var(--ab-text-muted, #64748b);
            font-weight: 600;
          }
          .ab-sub-mob-date-val {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-weight: 700;
            color: var(--ab-text, #1e293b);
          }
          .ab-sub-mob-action-btn {
            width: 100%;
            height: 36px;
            border-radius: 9px;
            border: 1px solid rgba(0, 184, 117, 0.35);
            background: rgba(0, 184, 117, 0.08);
            color: #009661;
            font-size: 12px;
            font-weight: 800;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            cursor: pointer;
          }

          /* 1-Row Compact Pagination */
          .ab-subs-page .ab-pagination {
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
            gap: 6px !important;
          }
          .ab-subs-page .ab-pagination button {
            padding: 6px 10px !important;
            font-size: 11.5px !important;
          }
          .ab-subs-page .ab-pagination-info {
            font-size: 11px !important;
            text-align: center !important;
          }

          /* Drawer & Confirmation Modal Mobile Polish */
          .ab-subs-page .ab-drawer-header {
            padding: 14px 16px !important;
          }
          .ab-subs-page .ab-drawer-body {
            padding: 14px 16px !important;
          }
          .ab-subs-page .ab-drawer-footer {
            padding: 12px 14px calc(12px + env(safe-area-inset-bottom, 0px)) !important;
          }
          .ab-subs-page .ab-drawer-footer button {
            font-size: 12px !important;
            padding: 9px 8px !important;
          }
          .ab-subs-page .ab-confirm-backdrop {
            padding: 0 !important;
            align-items: flex-end !important;
          }
          .ab-subs-page .ab-confirm-modal {
            max-width: 100% !important;
            width: 100% !important;
            max-height: 92vh !important;
            overflow-y: auto !important;
            border-radius: 20px 20px 0 0 !important;
            padding: 20px 16px calc(18px + env(safe-area-inset-bottom, 0px)) !important;
          }
          .ab-subs-page .ab-confirm-actions {
            flex-direction: row !important;
            gap: 8px !important;
          }
          .ab-subs-page .ab-confirm-btn-cancel {
            flex: 0.45 1 0 !important;
          }
          .ab-subs-page .ab-confirm-btn-submit {
            flex: 1 1 0 !important;
            font-size: 12.5px !important;
          }
        }
      `}</style>
    </div>
  )
}
