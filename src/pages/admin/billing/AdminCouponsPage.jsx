import React, { useState, useEffect, useMemo, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getAdminCoupons,
  createAdminCoupon,
  updateAdminCoupon,
  deleteAdminCoupon,
} from '../../../api/billingAdminApi'
import {
  Plus,
  Tag,
  Trash2,
  Edit2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Search,
  Grid,
  Layers,
  Sparkles,
  Users,
  Receipt,
  CreditCard,
  Settings,
  Calendar,
  DollarSign,
  Percent,
  X,
  Check,
  Building2,
  Stethoscope,
  AlertTriangle,
} from 'lucide-react'
import useDebounce from '../../../hooks/useDebounce'
import { useAuth } from '../../../context/AuthContext'
import '../../../styles/admin-billing.css'
import AdminBillingTabs from '../../../components/admin/AdminBillingTabs'

export default function AdminCouponsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { hasPermission } = useAuth()
  const queryClient = useQueryClient()

  const [showModal, setShowModal] = useState(false)
  const [editingCoupon, setEditingCoupon] = useState(null)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState(() => searchParams.get('search') || '')
  const [entityFilter, setEntityFilter] = useState(() => searchParams.get('entity') || 'all')
  const [page, setPage] = useState(() => Math.max(1, parseInt(searchParams.get('page') || '1', 10)))

  const [form, setForm] = useState({
    code: '',
    discount_type: 'percentage',
    discount_value: 10,
    applies_to_entity: 'Doctor',
    max_redemptions: 100,
    valid_from: new Date().toISOString().slice(0, 10),
    valid_until: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    is_active: true,
  })

  const debouncedSearch = useDebounce(search, 400)
  const isSyncingFromUrlRef = useRef(false)
  const prevParamsRef = useRef(searchParams.toString())

  // Sync state when URL changes externally (Back / Forward)
  useEffect(() => {
    const currentStr = searchParams.toString()
    if (prevParamsRef.current === currentStr) return
    prevParamsRef.current = currentStr
    isSyncingFromUrlRef.current = true

    const s = searchParams.get('search') || ''
    const ent = searchParams.get('entity') || 'all'
    const p = Math.max(1, parseInt(searchParams.get('page') || '1', 10))

    setSearch(s)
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
    if (entityFilter && entityFilter !== 'all') next.set('entity', entityFilter)
    if (page > 1) next.set('page', String(page))

    const currentStr = searchParams.toString()
    const nextStr = next.toString()
    if (currentStr !== nextStr) {
      prevParamsRef.current = nextStr
      setSearchParams(next, { replace: true })
    }
  }, [debouncedSearch, entityFilter, page, searchParams, setSearchParams])

  // TanStack Query for Coupons
  const {
    data: couponResponse,
    isLoading: loading,
    isFetching,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['admin', 'billing', 'coupons', { search: debouncedSearch.trim() || undefined, page }],
    queryFn: async () => {
      const res = await getAdminCoupons({
        search: debouncedSearch.trim() || undefined,
        page,
        per_page: 15,
      })
      return res.data || {}
    },
    staleTime: 60 * 1000,
  })

  const coupons = useMemo(() => {
    const list = couponResponse?.data || couponResponse || []
    return Array.isArray(list) ? list : []
  }, [couponResponse])

  const meta = couponResponse?.meta || {}
  const error = queryError?.response?.data?.message || (queryError ? 'কুপন তালিকা লোড করতে ব্যর্থ হয়েছে।' : null)

  const openCreate = () => {
    setEditingCoupon(null)
    setForm({
      code: '',
      discount_type: 'percentage',
      discount_value: 15,
      applies_to_entity: 'doctor',
      max_redemptions: 50,
      valid_from: new Date().toISOString().slice(0, 10),
      valid_until: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      is_active: true,
    })
    setShowModal(true)
  }

  const openEdit = (cpn) => {
    setEditingCoupon(cpn)
    setForm({
      code: cpn.code,
      discount_type: cpn.discount_type,
      discount_value: cpn.discount_value,
      applies_to_entity: (cpn.applies_to_entity || 'doctor').toLowerCase(),
      max_redemptions: cpn.max_redemptions || 100,
      valid_from: cpn.valid_from ? cpn.valid_from.slice(0, 10) : new Date().toISOString().slice(0, 10),
      valid_until: cpn.valid_until ? cpn.valid_until.slice(0, 10) : new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      is_active: Boolean(cpn.is_active),
    })
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        code: form.code.trim().toUpperCase(),
        applies_to_entity: (form.applies_to_entity || 'doctor').toLowerCase(),
        discount_value: parseFloat(form.discount_value) || 0,
        max_redemptions: parseInt(form.max_redemptions) || 0,
      }

      if (editingCoupon) {
        await updateAdminCoupon(editingCoupon.id, payload)
        toast.success(`কুপন "${payload.code}" সফলভাবে আপডেট হয়েছে!`)
      } else {
        await createAdminCoupon(payload)
        toast.success(`নতুন কুপন "${payload.code}" সফলভাবে তৈরি হয়েছে!`)
      }
      setShowModal(false)
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'coupons'] })
    } catch (err) {
      const fieldErrors = err.response?.data?.errors
      let errorText = err.response?.data?.message || 'প্রমোশনাল কুপন সংরক্ষণে সমস্যা হয়েছে।'
      if (fieldErrors && typeof fieldErrors === 'object') {
        const firstField = Object.values(fieldErrors).flat()[0]
        if (firstField) errorText = firstField
      }
      toast.error(errorText)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (coupon) => {
    if (!window.confirm(`কুপন "${coupon.code}" নিষ্ক্রিয় বা মুছে ফেলতে চান?`)) return
    try {
      await deleteAdminCoupon(coupon.id)
      toast.success(`কুপন "${coupon.code}" সফলভাবে মুছে ফেলা হয়েছে!`)
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'coupons'] })
    } catch (err) {
      toast.error(err.response?.data?.message || 'কুপন মুছতে সমস্যা হয়েছে।')
    }
  }

  // Summary Metrics
  const summaryMetrics = useMemo(() => {
    const total = coupons.length
    const active = coupons.filter(c => c.is_active).length
    const totalRedeemed = coupons.reduce((acc, c) => acc + (c.times_redeemed || 0), 0)
    const totalRevenue = coupons.reduce((acc, c) => acc + Number(c.revenue_generated || 0), 0)
    return { total, active, totalRedeemed, totalRevenue }
  }, [coupons])

  // Filtered coupons (client-side entity filter; search is server-side via debouncedSearch)
  const filteredCoupons = useMemo(() => {
    return coupons.filter(cpn => {
      if (entityFilter !== 'all' && (cpn.applies_to_entity || '').toLowerCase() !== entityFilter) {
        return false
      }
      return true
    })
  }, [coupons, entityFilter])

  const getEntityLabel = (entity) => {
    const val = (entity || '').toLowerCase()
    if (val === 'doctor') return 'ডাক্তার'
    if (val === 'hospital') return 'হাসপাতাল'
    return 'সকল গ্রাহক'
  }

  return (
    <div className="ab-container ab-cpn-page">
      {/* ─── 1. PAGE HEADER ─── */}
      <div className="ab-header ab-cpn-header">
        <div className="ab-cpn-header-text">
          <h1 className="ab-title ab-cpn-title">
            প্রমোশনাল কুপন ও ক্যাম্পেইন
            <span className="ab-title-badge">ডিসকাউন্ট ইঞ্জিন</span>
          </h1>
          <p className="ab-subtitle ab-cpn-subtitle">
            প্রমোশনাল ভাউচার তৈরি করুন, ব্যবহারের সীমা ও ক্যাম্পেইনের মাধ্যমে অর্জিত রাজস্ব ট্র্যাক করুন।
          </p>
        </div>

        <div className="ab-header-actions ab-cpn-header-actions">
          <button
            onClick={() => refetch()}
            className="ab-btn-refresh"
            title="কুপন রিফ্রেশ করুন"
            disabled={loading || isFetching}
            aria-label="Refresh coupons list"
          >
            <RefreshCw size={15} className={loading || isFetching ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={openCreate}
            className="ab-btn-primary ab-cpn-create-btn"
            disabled={!hasPermission('billing.plans.manage')}
            title={!hasPermission('billing.plans.manage') ? 'পর্যাপ্ত অনুমতি নেই' : undefined}
          >
            <Plus size={16} /> নতুন কুপন তৈরি
          </button>
        </div>
      </div>

      {/* ─── 2. QUICK NAVIGATION BAR ─── */}
      <AdminBillingTabs />

      {/* ─── 3. KPI METRICS DECK ─── */}
      <div className="ab-kpi-deck">
        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>কনফিগারকৃত ভাউচার</span>
            <Tag size={15} color="#8b5cf6" />
          </div>
          <div className="ab-kpi-value">{summaryMetrics.total}</div>
          <div className="ab-kpi-footnote">
            <span style={{ color: '#00b875', fontWeight: 700 }}>{summaryMetrics.active}টি সক্রিয়</span> • {summaryMetrics.total - summaryMetrics.active}টি নিষ্ক্রিয়
          </div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>সর্বমোট রিডিম / ব্যবহার</span>
            <Users size={15} color="#3b82f6" />
          </div>
          <div className="ab-kpi-value">{summaryMetrics.totalRedeemed}</div>
          <div className="ab-kpi-footnote">চেকআউটে গ্রাহকদের দ্বারা ব্যবহারের সংখ্যা</div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>কুপন সংশ্লিষ্ট রাজস্ব</span>
            <DollarSign size={15} color="#00b875" />
          </div>
          <div className="ab-kpi-value" style={{ color: '#00b875' }}>
            ৳{summaryMetrics.totalRevenue.toLocaleString()}
          </div>
          <div className="ab-kpi-footnote">কুপন ব্যবহারে সফলভাবে সংগৃহীত মোট লেনদেন</div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>সক্রিয় ক্যাম্পেইনের হার</span>
            <CheckCircle2 size={15} color="#f59e0b" />
          </div>
          <div className="ab-kpi-value">
            {summaryMetrics.total > 0 ? Math.round((summaryMetrics.active / summaryMetrics.total) * 100) : 0}%
          </div>
          <div className="ab-kpi-footnote">মোট কুপনের মধ্যে সক্রিয় অনুপাত</div>
        </div>
      </div>

      {/* ─── 4. TOOLBAR ─── */}
      <div className="ab-toolbar">
        <div className="ab-toolbar-left">
          <div className="ab-segmented-group">
            <button
              onClick={() => setEntityFilter('all')}
              className={`ab-segmented-btn ${entityFilter === 'all' ? 'active' : ''}`}
            >
              <span className="ab-cpn-desktop-label">সকল গ্রাহক</span>
              <span className="ab-cpn-mobile-label">সকল</span>
            </button>
            <button
              onClick={() => setEntityFilter('doctor')}
              className={`ab-segmented-btn ${entityFilter === 'doctor' ? 'active' : ''}`}
            >
              <Stethoscope size={13} />
              <span className="ab-cpn-desktop-label">ডাক্তারদের জন্য</span>
              <span className="ab-cpn-mobile-label">ডাক্তার</span>
            </button>
            <button
              onClick={() => setEntityFilter('hospital')}
              className={`ab-segmented-btn ${entityFilter === 'hospital' ? 'active' : ''}`}
            >
              <Building2 size={13} />
              <span className="ab-cpn-desktop-label">হাসপাতালের জন্য</span>
              <span className="ab-cpn-mobile-label">হাসপাতাল</span>
            </button>
          </div>
        </div>

        <div className="ab-toolbar-right">
          <div className="ab-search-box">
            <Search size={14} />
            <input
              type="text"
              placeholder="কুপন কোড দিয়ে খুঁজুন..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="ab-search-input"
              aria-label="Search coupons by code"
            />
          </div>
        </div>
      </div>

      {/* ─── 5. ERROR STATE ─── */}
      {error && (
        <div className="ab-error-state" role="status" aria-live="polite">
          <AlertTriangle size={20} />
          <span>{error}</span>
          <button onClick={() => refetch()} className="ab-btn-secondary">পুনরায় চেষ্টা করুন</button>
        </div>
      )}

      {/* ─── 6. COUPONS TABLE (Desktop) & CARDS (Mobile) ─── */}
      <div className="ab-card-table ab-fade-in ab-cpn-desktop-table">
        <div className="ab-table-responsive">
          <table className="ab-table" aria-busy={loading}>
            <thead>
              <tr>
                <th>ভাউচার কোড</th>
                <th>ডিসকাউন্টের পরিমাণ</th>
                <th>উদ্দিষ্ট গ্রাহক</th>
                <th>ব্যবহার ও সর্বোচ্চ সীমা</th>
                <th>অর্জিত রাজস্ব</th>
                <th>মেয়াদকাল</th>
                <th>স্ট্যাটাস</th>
                <th style={{ textAlign: 'right' }}>পদক্ষেপ</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="ab-skeleton-row">
                    {Array.from({ length: 8 }).map((_, j) => (
                      <td key={j}><div className="ab-skeleton ab-skeleton-text" /></td>
                    ))}
                  </tr>
                ))
              ) : filteredCoupons.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <div className="ab-empty-state">
                      <Tag size={36} className="ab-empty-icon" />
                      <div className="ab-empty-title">কোনো কুপন পাওয়া যায়নি</div>
                      <div className="ab-empty-sub">ডিসকাউন্ট সুবিধা দিতে আপনার প্রথম কুপন ক্যাম্পেইন তৈরি করুন</div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCoupons.map((cpn) => {
                  const isPercent = cpn.discount_type === 'percentage'
                  const pctUsed = cpn.max_redemptions
                    ? Math.min(100, Math.round(((cpn.times_redeemed || 0) / cpn.max_redemptions) * 100))
                    : 0
                  return (
                    <tr key={cpn.id}>
                      <td>
                        <div style={{ fontFamily: 'monospace', fontWeight: 900, color: '#8b5cf6', fontSize: '14px', letterSpacing: '0.05em' }}>
                          {cpn.code}
                        </div>
                      </td>
                      <td>
                        <span className="ab-badge ab-badge-purple" style={{ fontSize: '12px' }}>
                          {isPercent ? `${cpn.discount_value}% ছাড়` : `৳${cpn.discount_value} ফিক্সড`}
                        </span>
                      </td>
                      <td>
                        <span className="ab-badge ab-badge-blue">
                          {getEntityLabel(cpn.applies_to_entity)}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--ab-text)' }}>
                          {cpn.times_redeemed || 0} / {cpn.max_redemptions ?? '∞'} ({pctUsed}%)
                        </div>
                        <div style={{ width: '110px', height: '5px', borderRadius: '999px', background: 'var(--ab-pill-bg)', marginTop: '4px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${pctUsed}%`, background: '#8b5cf6', borderRadius: '999px' }} />
                        </div>
                      </td>
                      <td>
                        <span style={{ fontWeight: 800, color: '#00b875', fontSize: '13.5px' }}>
                          ৳{Number(cpn.revenue_generated || 0).toLocaleString()}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontSize: '12px', color: 'var(--ab-text-muted)' }}>
                          {cpn.valid_until ? `মেয়াদ: ${new Date(cpn.valid_until).toLocaleDateString('bn-BD')} পর্যন্ত` : 'মেয়াদহীন'}
                        </div>
                      </td>
                      <td>
                        {cpn.is_active ? (
                          <span className="ab-badge ab-badge-emerald">সক্রিয়</span>
                        ) : (
                          <span className="ab-badge ab-badge-slate">নিষ্ক্রিয়</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button
                            onClick={() => openEdit(cpn)}
                            className="ab-btn-secondary"
                            style={{ padding: '6px 10px', fontSize: '12px' }}
                            disabled={!hasPermission('billing.plans.manage')}
                            title={!hasPermission('billing.plans.manage') ? 'পর্যাপ্ত অনুমতি নেই' : 'কুপন সম্পাদনা করুন'}
                            aria-label={`Edit coupon ${cpn.code}`}
                          >
                            <Edit2 size={13} /> সম্পাদনা
                          </button>
                          <button
                            onClick={() => handleDelete(cpn)}
                            className="ab-btn-secondary"
                            style={{ padding: '6px 8px', fontSize: '12px', color: '#ef4444' }}
                            disabled={!hasPermission('billing.plans.manage')}
                            title={!hasPermission('billing.plans.manage') ? 'পর্যাপ্ত অনুমতি নেই' : 'কুপন মুছুন'}
                            aria-label={`Delete coupon ${cpn.code}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── 6B. MOBILE NATIVE VOUCHER CARDS (≤640px) ─── */}
      <div className="ab-cpn-mobile-list" aria-busy={loading}>
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="ab-cpn-mcard">
              <div className="ab-cpn-mcard-top">
                <div style={{ flex: 1 }}>
                  <div className="ab-skeleton" style={{ height: '16px', width: '48%', marginBottom: '6px' }} />
                  <div className="ab-skeleton" style={{ height: '20px', width: '34%', borderRadius: '999px' }} />
                </div>
                <div className="ab-skeleton" style={{ height: '22px', width: '64px', borderRadius: '999px' }} />
              </div>
              <div className="ab-skeleton" style={{ height: '58px', width: '100%', borderRadius: '10px', margin: '10px 0' }} />
              <div className="ab-skeleton" style={{ height: '36px', width: '100%', borderRadius: '9px' }} />
            </div>
          ))
        ) : filteredCoupons.length === 0 ? (
          <div className="ab-cpn-mempty">
            <Tag size={34} className="ab-empty-icon" />
            <div className="ab-empty-title">কোনো কুপন পাওয়া যায়নি</div>
            <div className="ab-empty-sub">ডিসকাউন্ট সুবিধা দিতে আপনার প্রথম কুপন ক্যাম্পেইন তৈরি করুন</div>
          </div>
        ) : (
          filteredCoupons.map((cpn) => {
            const isPercent = cpn.discount_type === 'percentage'
            const pctUsed = cpn.max_redemptions
              ? Math.min(100, Math.round(((cpn.times_redeemed || 0) / cpn.max_redemptions) * 100))
              : 0
            const canManage = hasPermission('billing.plans.manage')

            return (
              <div key={cpn.id} className={`ab-cpn-mcard ${cpn.is_active ? 'is-active' : 'is-inactive'}`}>
                <div className="ab-cpn-mcard-top">
                  <div className="ab-cpn-mcard-codeblock">
                    <div className="ab-cpn-mcard-code">{cpn.code}</div>
                    <div className="ab-cpn-mcard-badges">
                      <span className="ab-badge ab-badge-purple ab-cpn-mcard-chip">
                        {isPercent ? `${cpn.discount_value}% ছাড়` : `৳${cpn.discount_value} ফিক্সড`}
                      </span>
                      <span className="ab-badge ab-badge-blue ab-cpn-mcard-chip">
                        {getEntityLabel(cpn.applies_to_entity)}
                      </span>
                    </div>
                  </div>
                  <div className="ab-cpn-mcard-status">
                    {cpn.is_active ? (
                      <span className="ab-badge ab-badge-emerald">সক্রিয়</span>
                    ) : (
                      <span className="ab-badge ab-badge-slate">নিষ্ক্রিয়</span>
                    )}
                  </div>
                </div>

                <div className="ab-cpn-mcard-meta">
                  <div className="ab-cpn-mcard-statrow">
                    <div>
                      <div className="ab-cpn-mcard-statlabel">ব্যবহার ও সীমা</div>
                      <div className="ab-cpn-mcard-statval">
                        {cpn.times_redeemed || 0} / {cpn.max_redemptions ?? '∞'}{' '}
                        <span className="ab-cpn-mcard-pct">({pctUsed}%)</span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="ab-cpn-mcard-statlabel">অর্জিত রাজস্ব</div>
                      <div className="ab-cpn-mcard-rev">
                        ৳{Number(cpn.revenue_generated || 0).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="ab-cpn-mcard-bar">
                    <div style={{ width: `${pctUsed}%` }} />
                  </div>

                  <div className="ab-cpn-mcard-expiry">
                    <Calendar size={12} />
                    <span>
                      {cpn.valid_until
                        ? `মেয়াদ: ${new Date(cpn.valid_until).toLocaleDateString('bn-BD')} পর্যন্ত`
                        : 'মেয়াদহীন'}
                    </span>
                  </div>
                </div>

                <div className="ab-cpn-mcard-actions">
                  <button
                    type="button"
                    onClick={() => openEdit(cpn)}
                    className="ab-btn-secondary ab-cpn-mcard-btn"
                    disabled={!canManage}
                    title={!canManage ? 'পর্যাপ্ত অনুমতি নেই' : 'কুপন সম্পাদনা করুন'}
                    aria-label={`Edit coupon ${cpn.code}`}
                  >
                    <Edit2 size={13} /> সম্পাদনা করুন
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cpn)}
                    className="ab-btn-secondary ab-cpn-mcard-btn ab-cpn-mcard-btn-del"
                    disabled={!canManage}
                    title={!canManage ? 'পর্যাপ্ত অনুমতি নেই' : 'কুপন মুছুন'}
                    aria-label={`Delete coupon ${cpn.code}`}
                  >
                    <Trash2 size={13} /> মুছুন
                  </button>
                </div>
              </div>
            )
          })
        )}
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

      {/* ─── 8. CREATE / EDIT COUPON MODAL ─── */}
      {showModal && (
        <div className="ab-modal-backdrop ab-cpn-modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="ab-modal ab-cpn-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ab-cpn-drag-bar" aria-hidden="true">
              <span />
            </div>

            <div className="ab-modal-header ab-cpn-modal-header">
              <h2 className="ab-cpn-modal-title">
                {editingCoupon ? `কুপন সম্পাদনা: ${editingCoupon.code}` : 'নতুন প্রমোশনাল ক্যাম্পেইন তৈরি'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="ab-cpn-modal-close"
                aria-label="Close coupon form"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="ab-cpn-modal-form">
              <div className="ab-modal-body ab-cpn-modal-body">
                <div className="ab-form-group">
                  <label className="ab-form-label">প্রমোশনাল ভাউচার কোড *</label>
                  <input
                    type="text"
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="যেমন: SUMMER2026 বা DOCTORPROMO"
                    className="ab-form-input"
                    style={{ fontFamily: 'monospace', fontWeight: 700 }}
                  />
                </div>

                <div className="ab-form-row">
                  <div className="ab-form-group">
                    <label className="ab-form-label">ডিসকাউন্টের ধরন *</label>
                    <select
                      value={form.discount_type}
                      onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
                      className="ab-form-select"
                    >
                      <option value="percentage">শতকরা ছাড় (%)</option>
                      <option value="fixed">নির্দিষ্ট অংকের ছাড় (৳ BDT)</option>
                    </select>
                  </div>

                  <div className="ab-form-group">
                    <label className="ab-form-label">ছাড়ের পরিমাণ *</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={form.discount_value}
                      onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
                      className="ab-form-input"
                    />
                  </div>
                </div>

                <div className="ab-form-row">
                  <div className="ab-form-group">
                    <label className="ab-form-label">উদ্দিষ্ট গ্রাহক প্রতিষ্ঠান</label>
                    <select
                      value={form.applies_to_entity}
                      onChange={(e) => setForm({ ...form, applies_to_entity: e.target.value })}
                      className="ab-form-select"
                    >
                      <option value="doctor">শুধুমাত্র ডাক্তারদের জন্য</option>
                      <option value="hospital">শুধুমাত্র হাসপাতালের জন্য</option>
                      <option value="all">সকল গ্রাহক (ডাক্তার ও হাসপাতাল)</option>
                    </select>
                  </div>

                  <div className="ab-form-group">
                    <label className="ab-form-label">সর্বোচ্চ ব্যবহার সীমা (Max Redemptions)</label>
                    <input
                      type="number"
                      value={form.max_redemptions}
                      onChange={(e) => setForm({ ...form, max_redemptions: e.target.value })}
                      className="ab-form-input"
                    />
                  </div>
                </div>

                <div className="ab-form-row">
                  <div className="ab-form-group">
                    <label className="ab-form-label">শুরুর তারিখ (Valid From)</label>
                    <input
                      type="date"
                      value={form.valid_from}
                      onChange={(e) => setForm({ ...form, valid_from: e.target.value })}
                      className="ab-form-input"
                    />
                  </div>

                  <div className="ab-form-group">
                    <label className="ab-form-label">মেয়াদ শেষের তারিখ (Valid Until)</label>
                    <input
                      type="date"
                      value={form.valid_until}
                      onChange={(e) => setForm({ ...form, valid_until: e.target.value })}
                      className="ab-form-input"
                    />
                  </div>
                </div>

                <label htmlFor="coupon_is_active" className="ab-cpn-toggle-card">
                  <input
                    type="checkbox"
                    id="coupon_is_active"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    style={{ width: '16px', height: '16px', accentColor: '#00b875', flexShrink: 0 }}
                  />
                  <span>সক্রিয় ক্যাম্পেইন (গ্রাহকরা চেকআউটে ব্যবহার করতে পারবেন)</span>
                </label>
              </div>

              <div className="ab-modal-footer ab-cpn-modal-footer">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="ab-btn-secondary ab-cpn-footer-cancel"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={saving || !hasPermission('billing.plans.manage')}
                  title={!hasPermission('billing.plans.manage') ? 'পর্যাপ্ত অনুমতি নেই' : undefined}
                  className="ab-btn-primary ab-cpn-footer-save"
                >
                  {saving ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" /> সংরক্ষণ হচ্ছে...
                    </>
                  ) : (
                    <>
                      <Check size={15} />
                      <span className="ab-cpn-desktop-label">ক্যাম্পেইন সংরক্ষণ করুন</span>
                      <span className="ab-cpn-mobile-label">সংরক্ষণ করুন</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── SCOPED STYLES (Desktop Defaults + Mobile ≤640px App Upgrade) ─── */}
      <style>{`
        .ab-cpn-mobile-list,
        .ab-cpn-drag-bar,
        .ab-cpn-mobile-label {
          display: none;
        }
        .ab-cpn-modal-title {
          margin: 0;
          font-size: 18px;
          font-weight: 800;
          color: var(--ab-text);
          line-height: 1.3;
        }
        .ab-cpn-modal-close {
          background: transparent;
          border: none;
          color: var(--ab-text-muted);
          cursor: pointer;
          padding: 4px;
          border-radius: 8px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .ab-cpn-toggle-card {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 10px;
          font-size: 13.5px;
          font-weight: 600;
          color: var(--ab-text);
          cursor: pointer;
        }

        @media (max-width: 640px) {
          /* Remove double container padding inside .admin-content */
          .ab-container.ab-cpn-page {
            padding: 0 0 28px !important;
            max-width: 100%;
            overflow-x: hidden;
          }

          /* 1. Compact Header + 1-Row Action Bar */
          .ab-cpn-page .ab-cpn-header {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 10px !important;
            margin-bottom: 12px !important;
          }
          .ab-cpn-page .ab-cpn-title {
            font-size: 17px !important;
            line-height: 1.3 !important;
            gap: 6px !important;
            flex-wrap: wrap;
          }
          .ab-cpn-page .ab-title-badge {
            font-size: 9.5px !important;
            padding: 2px 7px !important;
          }
          .ab-cpn-page .ab-cpn-subtitle {
            font-size: 11.5px !important;
            line-height: 1.45 !important;
            margin-top: 4px !important;
          }
          .ab-cpn-page .ab-cpn-header-actions {
            display: flex !important;
            flex-direction: row !important;
            align-items: center !important;
            gap: 8px !important;
            width: 100% !important;
          }
          .ab-cpn-page .ab-btn-refresh {
            width: 38px !important;
            height: 38px !important;
            border-radius: 10px !important;
            flex-shrink: 0;
          }
          .ab-cpn-page .ab-cpn-create-btn {
            flex: 1 !important;
            justify-content: center !important;
            min-height: 38px;
            font-size: 13px !important;
            border-radius: 10px !important;
          }

          /* 2. Quick Nav Tabs */
          .ab-cpn-page .ab-quick-nav {
            margin-bottom: 12px !important;
            gap: 6px !important;
          }
          .ab-cpn-page .ab-quick-link {
            padding: 6px 11px !important;
            font-size: 11.5px !important;
            border-radius: 9px !important;
          }

          /* 3. Crisp 2x2 KPI Deck */
          .ab-cpn-page .ab-kpi-deck {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 8px !important;
            margin-bottom: 12px !important;
          }
          .ab-cpn-page .ab-kpi-card {
            padding: 10px 11px !important;
            border-radius: 12px !important;
          }
          .ab-cpn-page .ab-kpi-label {
            font-size: 10.5px !important;
            gap: 4px !important;
            margin-bottom: 6px !important;
            line-height: 1.25;
          }
          .ab-cpn-page .ab-kpi-label svg {
            flex-shrink: 0;
          }
          .ab-cpn-page .ab-kpi-value {
            font-size: 19px !important;
            line-height: 1.2 !important;
          }
          .ab-cpn-page .ab-kpi-footnote {
            font-size: 10px !important;
            margin-top: 4px !important;
            line-height: 1.3 !important;
          }

          /* 4. Toolbar: 3-Col Segmented Entity Filter + Full-Width Search */
          .ab-cpn-page .ab-toolbar {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 8px !important;
            padding: 10px !important;
            border-radius: 12px !important;
            margin-bottom: 12px !important;
          }
          .ab-cpn-page .ab-toolbar-left,
          .ab-cpn-page .ab-toolbar-right {
            width: 100% !important;
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 8px !important;
          }
          .ab-cpn-page .ab-segmented-group {
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
            width: 100% !important;
            gap: 4px !important;
            padding: 3px !important;
          }
          .ab-cpn-page .ab-segmented-btn {
            justify-content: center !important;
            padding: 8px 4px !important;
            font-size: 11.5px !important;
            gap: 4px !important;
            white-space: nowrap;
          }
          .ab-cpn-page .ab-search-box {
            width: 100% !important;
            min-width: 0 !important;
          }
          .ab-cpn-page .ab-search-input {
            width: 100% !important;
            font-size: 13px !important;
            padding-top: 9px !important;
            padding-bottom: 9px !important;
          }

          .ab-cpn-desktop-label {
            display: none !important;
          }
          .ab-cpn-mobile-label {
            display: inline !important;
          }

          /* 5. Hide Desktop Table, Show Native Mobile Voucher Cards */
          .ab-cpn-page .ab-cpn-desktop-table {
            display: none !important;
          }
          .ab-cpn-page .ab-cpn-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
          }
          .ab-cpn-mcard {
            background: var(--ab-surface, #ffffff);
            border: 1px solid var(--ab-border, #e2e8f0);
            border-left-width: 3.5px;
            border-radius: 13px;
            padding: 12px;
            box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          }
          .ab-cpn-mcard.is-active   { border-left-color: #8b5cf6; }
          .ab-cpn-mcard.is-inactive { border-left-color: #94a3b8; }

          .ab-cpn-mcard-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 10px;
            margin-bottom: 10px;
          }
          .ab-cpn-mcard-codeblock {
            flex: 1;
            min-width: 0;
          }
          .ab-cpn-mcard-code {
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 15px;
            font-weight: 900;
            color: #8b5cf6;
            letter-spacing: 0.05em;
            word-break: break-all;
            line-height: 1.25;
            margin-bottom: 5px;
          }
          .ab-cpn-mcard-badges {
            display: flex;
            flex-wrap: wrap;
            gap: 5px;
          }
          .ab-cpn-mcard-chip {
            font-size: 10.5px !important;
            padding: 2px 7px !important;
          }
          .ab-cpn-mcard-status {
            flex-shrink: 0;
          }
          .ab-cpn-mcard-status .ab-badge {
            font-size: 10.5px !important;
            padding: 2px 8px !important;
          }

          .ab-cpn-mcard-meta {
            background: var(--ab-card-header, #f8fafc);
            border: 1px solid var(--ab-border, #e2e8f0);
            border-radius: 10px;
            padding: 9px 10px;
            display: flex;
            flex-direction: column;
            gap: 7px;
            margin-bottom: 10px;
          }
          .ab-cpn-mcard-statrow {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
          }
          .ab-cpn-mcard-statlabel {
            font-size: 10px;
            font-weight: 600;
            color: var(--ab-text-dim);
            margin-bottom: 1px;
          }
          .ab-cpn-mcard-statval {
            font-size: 12.5px;
            font-weight: 700;
            color: var(--ab-text);
          }
          .ab-cpn-mcard-pct {
            font-size: 11px;
            font-weight: 600;
            color: var(--ab-text-muted);
          }
          .ab-cpn-mcard-rev {
            font-size: 14px;
            font-weight: 800;
            color: #00b875;
          }
          .ab-cpn-mcard-bar {
            width: 100%;
            height: 5px;
            border-radius: 999px;
            background: var(--ab-pill-bg, #e2e8f0);
            overflow: hidden;
          }
          .ab-cpn-mcard-bar > div {
            height: 100%;
            background: #8b5cf6;
            border-radius: 999px;
            transition: width 0.25s ease;
          }
          .ab-cpn-mcard-expiry {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            font-size: 11px;
            color: var(--ab-text-muted);
          }

          .ab-cpn-mcard-actions {
            display: flex;
            align-items: center;
            gap: 8px;
          }
          .ab-cpn-mcard-btn {
            flex: 1;
            justify-content: center !important;
            padding: 8px 10px !important;
            font-size: 12px !important;
            font-weight: 700 !important;
            border-radius: 9px !important;
            min-height: 36px;
          }
          .ab-cpn-mcard-btn-del {
            flex: 0 0 auto;
            padding: 8px 12px !important;
            color: #ef4444 !important;
            border-color: rgba(239, 68, 68, 0.32) !important;
            background: rgba(239, 68, 68, 0.06) !important;
          }

          .ab-cpn-mempty {
            background: var(--ab-surface, #ffffff);
            border: 1px solid var(--ab-border, #e2e8f0);
            border-radius: 14px;
            padding: 36px 16px;
            text-align: center;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 6px;
          }

          /* 6. Compact 1-Row Pagination */
          .ab-cpn-page .ab-pagination {
            flex-direction: row !important;
            justify-content: space-between !important;
            align-items: center !important;
            gap: 8px !important;
            margin-top: 14px !important;
          }
          .ab-cpn-page .ab-pagination .ab-btn-secondary {
            padding: 7px 11px !important;
            font-size: 11.5px !important;
          }
          .ab-cpn-page .ab-pagination-info {
            font-size: 11.5px !important;
            text-align: center;
          }

          /* 7. Bottom-Sheet Create / Edit Coupon Modal */
          .ab-cpn-modal-backdrop {
            padding: 0 !important;
            align-items: flex-end !important;
          }
          .ab-cpn-modal {
            width: 100% !important;
            max-width: 100% !important;
            max-height: 92vh !important;
            border-radius: 20px 20px 0 0 !important;
            display: flex !important;
            flex-direction: column !important;
            overflow: hidden !important;
            margin: 0 !important;
          }
          .ab-cpn-drag-bar {
            display: flex !important;
            justify-content: center;
            padding: 8px 0 4px;
            flex-shrink: 0;
          }
          .ab-cpn-drag-bar span {
            width: 38px;
            height: 4px;
            border-radius: 999px;
            background: var(--ab-border, #cbd5e1);
          }
          .ab-cpn-modal-header {
            padding: 8px 14px 12px !important;
            display: flex !important;
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
            gap: 10px !important;
            flex-shrink: 0;
          }
          .ab-cpn-modal-title {
            font-size: 15.5px !important;
            line-height: 1.3 !important;
            flex: 1;
            min-width: 0;
          }
          .ab-cpn-modal-close {
            width: 32px !important;
            height: 32px !important;
            border-radius: 9px !important;
            background: var(--ab-card-header, #f1f5f9) !important;
            border: 1px solid var(--ab-border, #e2e8f0) !important;
            color: var(--ab-text-muted) !important;
          }
          .ab-cpn-modal-form {
            display: flex;
            flex-direction: column;
            flex: 1;
            min-height: 0;
            overflow: hidden;
          }
          .ab-cpn-modal-body {
            padding: 12px 14px 16px !important;
            overflow-y: auto !important;
            flex: 1 !important;
            -webkit-overflow-scrolling: touch;
          }
          .ab-cpn-modal-body .ab-form-row {
            grid-template-columns: 1fr !important;
            gap: 0 !important;
          }
          .ab-cpn-modal-body .ab-form-group {
            margin-bottom: 12px !important;
          }
          .ab-cpn-modal-body .ab-form-label {
            font-size: 12px !important;
            margin-bottom: 5px !important;
          }
          .ab-cpn-modal-body .ab-form-input,
          .ab-cpn-modal-body .ab-form-select {
            font-size: 14px !important;
            padding: 9px 11px !important;
            border-radius: 9px !important;
          }
          .ab-cpn-toggle-card {
            background: var(--ab-card-header, #f8fafc);
            border: 1px solid var(--ab-border, #e2e8f0);
            border-radius: 10px;
            padding: 10px 12px;
            font-size: 12.5px;
            line-height: 1.35;
            margin-top: 4px;
          }
          .ab-cpn-modal-footer {
            padding: 10px 14px max(12px, env(safe-area-inset-bottom)) !important;
            display: flex !important;
            flex-direction: row !important;
            gap: 8px !important;
            flex-shrink: 0;
            background: var(--ab-surface, #ffffff);
            border-top: 1px solid var(--ab-border, #e2e8f0);
          }
          .ab-cpn-footer-cancel {
            flex: 0 0 auto !important;
            padding: 9px 16px !important;
            min-height: 40px;
            justify-content: center !important;
          }
          .ab-cpn-footer-save {
            flex: 1 !important;
            padding: 9px 12px !important;
            min-height: 40px;
            justify-content: center !important;
            font-size: 13px !important;
          }
        }
      `}</style>
    </div>
  )
}
