import React, { useState, useEffect, useMemo, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getAdminInvoices,
  markInvoicePaid,
  voidInvoice,
  regenerateInvoice,
  sendInvoiceEmail,
} from '../../../api/billingAdminApi'
import {
  Search,
  Printer,
  Download,
  Mail,
  RefreshCw,
  Eye,
  CheckCircle2,
  Ban,
  Receipt,
  Grid,
  Layers,
  Sparkles,
  Users,
  CreditCard,
  Tag,
  Settings,
  Calendar,
  DollarSign,
  AlertCircle,
  AlertTriangle,
  X,
  FileText,
} from 'lucide-react'
import useDebounce from '../../../hooks/useDebounce'
import { useAuth } from '../../../context/AuthContext'
import '../../../styles/admin-billing.css'
import AdminBillingTabs from '../../../components/admin/AdminBillingTabs'

export default function AdminInvoicesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { hasPermission } = useAuth()
  const queryClient = useQueryClient()

  const [search, setSearch] = useState(() => searchParams.get('search') || '')
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') || searchParams.get('statusFilter') || '')
  const [selectedInvoice, setSelectedInvoice] = useState(null)
  const [actionProcessing, setActionProcessing] = useState(false)
  const [actionMessage, setActionMessage] = useState(null)
  const [page, setPage] = useState(() => Math.max(1, parseInt(searchParams.get('page') || '1', 10)))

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
    const stat = searchParams.get('status') || searchParams.get('statusFilter') || ''
    const p = Math.max(1, parseInt(searchParams.get('page') || '1', 10))

    setSearch(s)
    setStatusFilter(stat)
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
    if (page > 1) next.set('page', String(page))

    const currentStr = searchParams.toString()
    const nextStr = next.toString()
    if (currentStr !== nextStr) {
      prevParamsRef.current = nextStr
      setSearchParams(next, { replace: true })
    }
  }, [debouncedSearch, statusFilter, page, searchParams, setSearchParams])

  // TanStack Query for Invoices
  const {
    data: invoicesResponse,
    isLoading: loading,
    isFetching,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['admin', 'billing', 'invoices', { search: debouncedSearch.trim() || undefined, status: statusFilter || undefined, page }],
    queryFn: async () => {
      const res = await getAdminInvoices({
        search: debouncedSearch.trim() || undefined,
        status: statusFilter || undefined,
        page,
        per_page: 15,
      })
      return res.data || {}
    },
    staleTime: 60 * 1000,
  })

  const invoices = useMemo(() => {
    const list = invoicesResponse?.data || []
    return Array.isArray(list) ? list : []
  }, [invoicesResponse])

  const meta = invoicesResponse?.meta || {}
  const error = queryError?.response?.data?.message || (queryError ? 'ইনভয়েস তালিকা লোড করতে ব্যর্থ হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।' : null)

  const handleMarkPaid = async (inv) => {
    if (!window.confirm(`ইনভয়েস #${inv.invoice_number} কে 'পরিশোধিত' (PAID) হিসেবে চিহ্নিত করতে চান?`)) return
    try {
      setActionProcessing(true)
      await markInvoicePaid(inv.id)
      setActionMessage({ type: 'success', text: `ইনভয়েস #${inv.invoice_number} সফলভাবে পরিশোধিত হিসেবে চিহ্নিত হয়েছে।` })
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'invoices'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'subscribers'] })
      if (selectedInvoice?.id === inv.id) setSelectedInvoice(null)
    } catch (err) {
      setActionMessage({ type: 'error', text: err.response?.data?.message || 'ইনভয়েস পরিশোধিত হিসেবে চিহ্নিত করতে সমস্যা হয়েছে।' })
    } finally {
      setActionProcessing(false)
      setTimeout(() => setActionMessage(null), 4000)
    }
  }

  const handleRegenerate = async (inv) => {
    try {
      setActionProcessing(true)
      await regenerateInvoice(inv.id)
      setActionMessage({ type: 'success', text: `ইনভয়েস #${inv.invoice_number} পুনরায় হিসাব ও প্রস্তুত করা হয়েছে।` })
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'invoices'] })
    } catch (err) {
      setActionMessage({ type: 'error', text: 'ইনভয়েস পুনর্গণনায় সমস্যা হয়েছে।' })
    } finally {
      setActionProcessing(false)
      setTimeout(() => setActionMessage(null), 4000)
    }
  }

  const handleSendEmail = async (inv) => {
    try {
      setActionProcessing(true)
      await sendInvoiceEmail(inv.id)
      setActionMessage({ type: 'success', text: `ইনভয়েস #${inv.invoice_number} সফলভাবে গ্রাহকের ইমেইলে প্রেরণ করা হয়েছে!` })
    } catch (err) {
      setActionMessage({ type: 'error', text: 'ইনভয়েস ইমেইল প্রেরণে সমস্যা হয়েছে।' })
    } finally {
      setActionProcessing(false)
      setTimeout(() => setActionMessage(null), 4000)
    }
  }

  // Summary Metrics
  const summaryMetrics = useMemo(() => {
    let totalGross = 0
    let totalCollected = 0
    let totalDue = 0
    let voidCount = 0

    invoices.forEach(inv => {
      const tot = Number(inv.total_amount || 0)
      totalGross += tot
      if (inv.status === 'paid') {
        totalCollected += tot
      } else if (inv.status === 'issued') {
        totalDue += Number(inv.balance_due ?? tot)
      } else if (inv.status === 'void') {
        voidCount++
      }
    })

    return { totalGross, totalCollected, totalDue, voidCount }
  }, [invoices])

  const getStatusBadge = (status) => {
    switch (status) {
      case 'paid':
        return <span className="ab-badge ab-badge-emerald"><span className="ab-dot" style={{ background: '#10b981' }} /> পরিশোধিত</span>
      case 'issued':
        return <span className="ab-badge ab-badge-amber"><span className="ab-dot ab-dot-pulse" style={{ background: '#f59e0b' }} /> বকেয়া / জমাকৃত</span>
      case 'draft':
        return <span className="ab-badge ab-badge-blue">খসড়া</span>
      case 'void':
        return <span className="ab-badge ab-badge-slate">বাতিল</span>
      case 'uncollectible':
        return <span className="ab-badge ab-badge-rose">অনাদায়ী</span>
      default:
        return <span className="ab-badge ab-badge-slate">{status}</span>
    }
  }

  return (
    <div className="ab-container ab-inv-page">
      {/* ─── 1. PAGE HEADER ─── */}
      <div className="ab-header ab-inv-header">
        <div className="ab-inv-header-text">
          <h1 className="ab-title ab-inv-title">
            <span>ইনভয়েস ও বিলিং লেজার</span>
            <span className="ab-title-badge">আদায়যোগ্য পাওনা</span>
          </h1>
          <p className="ab-subtitle ab-inv-subtitle">
            সকল গ্রাহক ও প্রতিষ্ঠানের বিলিং ইনভয়েস তৈরি, নিরীক্ষা, ইমেইল প্রেরণ ও সমন্বয় করুন।
          </p>
        </div>

        <div className="ab-header-actions ab-inv-header-actions">
          <button
            onClick={() => refetch()}
            className="ab-btn-refresh"
            title="ইনভয়েস রিফ্রেশ করুন"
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
            <span>মোট ইনভয়েসকৃত অর্থ</span>
            <Receipt size={15} color="#64748b" />
          </div>
          <div className="ab-kpi-value">৳{summaryMetrics.totalGross.toLocaleString()}</div>
          <div className="ab-kpi-footnote">সকল অ্যাকাউন্টে মোট বিলিং ভলিউম</div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>আদায়কৃত নগদ রাজস্ব</span>
            <CheckCircle2 size={15} color="#00b875" />
          </div>
          <div className="ab-kpi-value" style={{ color: '#00b875' }}>৳{summaryMetrics.totalCollected.toLocaleString()}</div>
          <div className="ab-kpi-footnote">সফলভাবে নিষ্পত্তিকৃত লেনদেন</div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>বকেয়া পাওনা</span>
            <AlertCircle size={15} color="#f59e0b" />
          </div>
          <div className="ab-kpi-value" style={{ color: '#f59e0b' }}>৳{summaryMetrics.totalDue.toLocaleString()}</div>
          <div className="ab-kpi-footnote">ইস্যুকৃত ইনভয়েসে বকেয়া ব্যালেন্স</div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>বাতিলকৃত ইনভয়েস</span>
            <Ban size={15} color="#94a3b8" />
          </div>
          <div className="ab-kpi-value">{summaryMetrics.voidCount}</div>
          <div className="ab-kpi-footnote">বাতিল বা অকার্যকর ইনভয়েস সংখ্যা</div>
        </div>
      </div>

      {/* Action Message Banner */}
      {actionMessage && (
        <div
          className="ab-fade-in"
          role="status"
          aria-live="polite"
          style={{
            padding: '12px 18px',
            borderRadius: '12px',
            marginBottom: '20px',
            fontSize: '13px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            background: actionMessage.type === 'success' ? 'rgba(0, 184, 117, 0.12)' : 'rgba(239, 68, 68, 0.12)',
            color: actionMessage.type === 'success' ? '#00b875' : '#ef4444',
            border: `1px solid ${actionMessage.type === 'success' ? 'rgba(0, 184, 117, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
          }}
        >
          {actionMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* ─── 4. TOOLBAR ─── */}
      <div className="ab-toolbar">
        <div className="ab-toolbar-left">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="ab-select"
          >
            <option value="">সকল ইনভয়েস স্ট্যাটাস</option>
            <option value="paid">পরিশোধিত</option>
            <option value="issued">বকেয়া / জমাকৃত</option>
            <option value="draft">খসড়া</option>
            <option value="void">বাতিল</option>
            <option value="uncollectible">অনাদায়ী</option>
          </select>
        </div>

        <div className="ab-toolbar-right">
          <div className="ab-search-box">
            <Search size={14} />
            <input
              type="text"
              placeholder="ইনভয়েস নম্বর, গ্রাহকের নাম দিয়ে খুঁজুন..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="ab-search-input"
              aria-label="Search invoices"
            />
          </div>
        </div>
      </div>

      {/* ─── 5. ERROR STATE ─── */}
      {error && (
        <div className="ab-error-state" role="alert">
          <AlertTriangle size={20} />
          <span>{error}</span>
          <button onClick={() => refetch()} className="ab-btn-secondary">পুনরায় চেষ্টা করুন</button>
        </div>
      )}

      {/* ─── 6. INVOICES TABLE ─── */}
      <div className="ab-card-table ab-fade-in">
        <div className="ab-table-responsive ab-inv-desktop-table">
          <table className="ab-table" aria-busy={loading}>
            <thead>
              <tr>
                <th>ইনভয়েস নম্বর ও আইডি</th>
                <th>বিলিং গ্রাহক</th>
                <th>ইনভয়েসকৃত পরিমাণ</th>
                <th>পরিশোধের স্ট্যাটাস</th>
                <th>ইস্যু ও পরিশোধের শেষ তারিখ</th>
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
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="ab-empty-state">
                      <Receipt size={36} className="ab-empty-icon" />
                      <div className="ab-empty-title">কোনো ইনভয়েস পাওয়া যায়নি</div>
                      <div className="ab-empty-sub">অন্য কোনো স্ট্যাটাস ফিল্টার বা সার্চ কিওয়ার্ড ব্যবহার করে চেষ্টা করুন</div>
                    </div>
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td>
                      <div style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--ab-text)', fontSize: '13.5px' }}>
                        {inv.invoice_number}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--ab-text-dim)' }}>আইডি #{inv.id}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--ab-text)' }}>{inv.subscriber_name || 'গ্রাহক অ্যাকাউন্ট'}</div>
                      <div style={{ fontSize: '11px', color: 'var(--ab-text-dim)' }}>{inv.entity_type === 'hospital' ? 'হাসপাতাল' : 'ডাক্তার'} অ্যাকাউন্ট</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 800, color: 'var(--ab-text)', fontSize: '14px' }}>
                        ৳{Number(inv.total_amount || 0).toLocaleString()}
                      </div>
                      {Number(inv.balance_due || 0) > 0 && (
                        <div style={{ fontSize: '11px', color: '#ef4444', fontWeight: 600 }}>
                          বকেয়া: ৳{Number(inv.balance_due).toLocaleString()}
                        </div>
                      )}
                    </td>
                    <td>{getStatusBadge(inv.status)}</td>
                    <td>
                      <div style={{ fontSize: '12px', color: 'var(--ab-text)' }}>
                        {inv.issue_date ? new Date(inv.issue_date).toLocaleDateString('bn-BD') : '—'}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--ab-text-dim)' }}>
                        মেয়াদ: {inv.due_date ? new Date(inv.due_date).toLocaleDateString('bn-BD') : 'অবিলম্বে'}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          onClick={() => setSelectedInvoice(inv)}
                          className="ab-btn-secondary"
                          style={{ padding: '6px 10px', fontSize: '12px' }}
                          title="ইনভয়েস দেখুন ও প্রিন্ট করুন"
                          aria-label={`View invoice ${inv.invoice_number}`}
                        >
                          <Eye size={13} /> দেখুন
                        </button>
                        {inv.status !== 'paid' && (
                          <button
                            onClick={() => handleMarkPaid(inv)}
                            className="ab-btn-secondary"
                            style={{ padding: '6px 10px', fontSize: '12px', color: '#00b875' }}
                            title={!hasPermission('billing.invoices.view') ? 'পর্যাপ্ত অনুমতি নেই' : 'পরিশোধিত হিসেবে চিহ্নিত করুন'}
                            disabled={actionProcessing || !hasPermission('billing.invoices.view')}
                            aria-label={`Mark invoice ${inv.invoice_number} as paid`}
                          >
                            <CheckCircle2 size={13} /> নিষ্পত্তি
                          </button>
                        )}
                        <button
                          onClick={() => handleSendEmail(inv)}
                          className="ab-btn-secondary"
                          style={{ padding: '6px 8px', fontSize: '12px' }}
                          title={!hasPermission('billing.invoices.view') ? 'পর্যাপ্ত অনুমতি নেই' : 'ইমেইল কপি প্রেরণ করুন'}
                          disabled={actionProcessing || !hasPermission('billing.invoices.view')}
                          aria-label={`Send email for invoice ${inv.invoice_number}`}
                        >
                          <Mail size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Native Mobile Invoice Cards */}
        <div className="ab-inv-mobile-list">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="ab-inv-mob-card">
                <div className="ab-skeleton ab-skeleton-text" style={{ width: '60%', height: 15 }} />
                <div className="ab-skeleton ab-skeleton-text" style={{ width: '45%', height: 12 }} />
                <div className="ab-skeleton ab-skeleton-text" style={{ width: '100%', height: 42 }} />
              </div>
            ))
          ) : invoices.length === 0 ? (
            <div className="ab-empty-state" style={{ padding: '36px 16px' }}>
              <Receipt size={34} className="ab-empty-icon" />
              <div className="ab-empty-title">কোনো ইনভয়েস পাওয়া যায়নি</div>
              <div className="ab-empty-sub">অন্য কোনো স্ট্যাটাস ফিল্টার বা সার্চ কিওয়ার্ড ব্যবহার করে চেষ্টা করুন</div>
            </div>
          ) : (
            invoices.map((inv) => {
              const accentClass = inv.status === 'paid'
                ? 'is-emerald'
                : inv.status === 'issued'
                  ? 'is-amber'
                  : inv.status === 'draft'
                    ? 'is-blue'
                    : inv.status === 'uncollectible'
                      ? 'is-rose'
                      : 'is-slate'
              return (
                <div key={inv.id} className={`ab-inv-mob-card ${accentClass}`}>
                  {/* Top Row: Invoice # + Subscriber | Amount + Status */}
                  <div className="ab-inv-mob-top">
                    <div className="ab-inv-mob-idcol">
                      <div className="ab-inv-mob-num">{inv.invoice_number}</div>
                      <div className="ab-inv-mob-subname">{inv.subscriber_name || 'গ্রাহক অ্যাকাউন্ট'}</div>
                      <div className="ab-inv-mob-meta">
                        আইডি #{inv.id} • {inv.entity_type === 'hospital' ? 'হাসপাতাল' : 'ডাক্তার'}
                      </div>
                    </div>
                    <div className="ab-inv-mob-amtcol">
                      <div className="ab-inv-mob-amt">৳{Number(inv.total_amount || 0).toLocaleString()}</div>
                      {Number(inv.balance_due || 0) > 0 && (
                        <div className="ab-inv-mob-due">বকেয়া: ৳{Number(inv.balance_due).toLocaleString()}</div>
                      )}
                      <div className="ab-inv-mob-status">{getStatusBadge(inv.status)}</div>
                    </div>
                  </div>

                  {/* Date Strip */}
                  <div className="ab-inv-mob-dates">
                    <div>
                      <span>ইস্যু:</span>{' '}
                      <strong>{inv.issue_date ? new Date(inv.issue_date).toLocaleDateString('bn-BD') : '—'}</strong>
                    </div>
                    <div>
                      <span>মেয়াদ:</span>{' '}
                      <strong>{inv.due_date ? new Date(inv.due_date).toLocaleDateString('bn-BD') : 'অবিলম্বে'}</strong>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="ab-inv-mob-actions">
                    <button
                      type="button"
                      onClick={() => setSelectedInvoice(inv)}
                      className="ab-inv-mob-btn is-view"
                    >
                      <Eye size={13} />
                      <span>দেখুন</span>
                    </button>
                    {inv.status !== 'paid' && (
                      <button
                        type="button"
                        onClick={() => handleMarkPaid(inv)}
                        className="ab-inv-mob-btn is-settle"
                        disabled={actionProcessing || !hasPermission('billing.invoices.view')}
                      >
                        <CheckCircle2 size={13} />
                        <span>নিষ্পত্তি</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleSendEmail(inv)}
                      className="ab-inv-mob-btn is-mail"
                      title="ইমেইল কপি প্রেরণ করুন"
                      disabled={actionProcessing || !hasPermission('billing.invoices.view')}
                    >
                      <Mail size={14} />
                    </button>
                  </div>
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
      {/* ─── 6. INVOICE VIEWER MODAL ─── */}
      {selectedInvoice && (
        <div className="ab-modal-backdrop" onClick={() => setSelectedInvoice(null)}>
          <div className="ab-modal ab-inv-viewer-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ab-inv-drag-bar" />
            <div className="ab-modal-header ab-inv-modal-header">
              <div className="ab-inv-modal-head-top">
                <div style={{ minWidth: 0, flex: 1 }}>
                  <h2 className="ab-inv-modal-title" style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--ab-text)' }}>
                    ট্যাক্স ইনভয়েস #{selectedInvoice.invoice_number}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedInvoice(null)}
                  className="ab-inv-modal-close"
                  style={{ background: 'transparent', border: 'none', color: 'var(--ab-text-muted)', cursor: 'pointer', padding: '4px', flexShrink: 0 }}
                  aria-label="Close invoice"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="ab-inv-modal-head-sub">
                <div>{getStatusBadge(selectedInvoice.status)}</div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="ab-btn-secondary ab-inv-modal-print"
                  style={{ padding: '5px 12px', fontSize: '12px' }}
                >
                  <Printer size={13} /> প্রিন্ট
                </button>
              </div>
            </div>

            <div className="ab-modal-body ab-inv-modal-body">
              {/* Invoice Breakdown — Side-by-side Cards */}
              <div className="ab-inv-meta-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px', fontSize: '12.5px' }}>
                <div className="ab-inv-meta-card">
                  <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--ab-text-dim)', marginBottom: '4px' }}>
                    বিলিং গ্রাহক
                  </div>
                  <div style={{ fontWeight: 800, color: 'var(--ab-text)', fontSize: '13.5px', lineHeight: 1.25 }}>
                    {selectedInvoice.subscriber_name}
                  </div>
                  <div style={{ color: 'var(--ab-text-muted)', fontSize: '11px', marginTop: '2px' }}>
                    {selectedInvoice.entity_type === 'hospital' ? 'হাসপাতাল' : 'ডাক্তার'} অ্যাকাউন্ট
                  </div>
                </div>
                <div className="ab-inv-meta-card ab-inv-meta-right" style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--ab-text-dim)', marginBottom: '4px' }}>
                    ইনভয়েস সময়রেখা
                  </div>
                  <div style={{ color: 'var(--ab-text)', fontSize: '11.5px', fontWeight: 600 }}>
                    ইস্যু: <strong>{selectedInvoice.issue_date ? new Date(selectedInvoice.issue_date).toLocaleDateString('bn-BD') : '—'}</strong>
                  </div>
                  <div style={{ color: 'var(--ab-text)', fontSize: '11.5px', fontWeight: 600, marginTop: '2px' }}>
                    শেষ সময়: <strong>{selectedInvoice.due_date ? new Date(selectedInvoice.due_date).toLocaleDateString('bn-BD') : 'অবিলম্বে'}</strong>
                  </div>
                </div>
              </div>

              {/* Line Items Table */}
              <div style={{ border: '1px solid var(--ab-border)', borderRadius: '12px', overflow: 'hidden', marginBottom: '16px' }}>
                <div style={{ background: 'var(--ab-card-header)', padding: '9px 13px', fontWeight: 700, fontSize: '11.5px', display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--ab-border)', color: 'var(--ab-text-muted)' }}>
                  <span>আইটেমের বিবরণ</span>
                  <span>পরিমাণ</span>
                </div>
                <div style={{ padding: '11px 13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', fontSize: '12.5px' }}>
                  <span>সাবস্ক্রিপশন প্ল্যানের সুবিধা ও সেবাসমূহ</span>
                  <span style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>৳{Number(selectedInvoice.subtotal_amount || selectedInvoice.total_amount).toLocaleString()}</span>
                </div>
                {Number(selectedInvoice.discount_amount || 0) > 0 && (
                  <div style={{ padding: '9px 13px', display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#00b875', borderTop: '1px solid var(--ab-border)' }}>
                    <span>কুপন / প্রমোশনাল বিশেষ ডিসকাউন্ট</span>
                    <span style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>-৳{Number(selectedInvoice.discount_amount).toLocaleString()}</span>
                  </div>
                )}
                {Number(selectedInvoice.tax_amount || 0) > 0 && (
                  <div style={{ padding: '9px 13px', display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--ab-text-muted)', borderTop: '1px solid var(--ab-border)' }}>
                    <span>ট্যাক্স ও ভ্যাট</span>
                    <span style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>+৳{Number(selectedInvoice.tax_amount).toLocaleString()}</span>
                  </div>
                )}
                <div style={{ background: 'var(--ab-card-header)', padding: '11px 13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 900, fontSize: '14.5px', borderTop: '1px solid var(--ab-border)', color: 'var(--ab-text)' }}>
                  <span>সর্বমোট প্রদেয় অর্থ</span>
                  <span style={{ color: '#00a88c', whiteSpace: 'nowrap' }}>৳{Number(selectedInvoice.total_amount).toLocaleString()}</span>
                </div>
              </div>

              {/* Linked Payment Evidence */}
              {selectedInvoice.transactions && selectedInvoice.transactions.length > 0 && (
                <div className="ab-inv-evidence-box" style={{ border: '1px solid var(--ab-border)', borderRadius: '12px', padding: '12px 13px', background: 'var(--ab-card-header)' }}>
                  <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--ab-text-dim)', marginBottom: '8px' }}>
                    সংযুক্ত পেমেন্ট লেনদেনের প্রমাণ
                  </div>
                  {selectedInvoice.transactions.map((tx) => {
                    const isVerified = tx.status === 'verified'
                    const isFailed = tx.status === 'failed' || tx.status === 'rejected'
                    return (
                      <div key={tx.id} className="ab-inv-tx-list">
                        <div className="ab-inv-tx-row">
                          <span>পেমেন্ট মাধ্যম</span>
                          <strong style={{ textTransform: 'capitalize' }}>{(tx.gateway || 'N/A').replace(/_/g, ' ')}</strong>
                        </div>
                        <div className="ab-inv-tx-row">
                          <span>লেনদেন আইডি</span>
                          <strong style={{ fontFamily: 'monospace' }}>{tx.gateway_transaction_reference || 'N/A'}</strong>
                        </div>
                        <div className="ab-inv-tx-row">
                          <span>প্রেরক নম্বর</span>
                          <strong>{tx.sender_identifier || 'N/A'}</strong>
                        </div>
                        <div className="ab-inv-tx-row">
                          <span>স্ট্যাটাস</span>
                          <span
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 800,
                              padding: '2px 8px',
                              borderRadius: '999px',
                              background: isVerified ? 'rgba(16,185,129,0.12)' : isFailed ? 'rgba(239,68,68,0.12)' : 'rgba(245,158,11,0.12)',
                              color: isVerified ? '#059669' : isFailed ? '#dc2626' : '#d97706',
                            }}
                          >
                            {isVerified ? 'যাচাইকৃত' : isFailed ? 'ব্যর্থ / বাতিল' : tx.status === 'pending' ? 'অপেক্ষমাণ' : tx.status}
                          </span>
                        </div>
                        {tx.verified_by_name && (
                          <div className="ab-inv-tx-row">
                            <span>যাচাই করেছেন</span>
                            <strong>{tx.verified_by_name}</strong>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Sticky Modal Footer */}
            <div className="ab-inv-modal-footer">
              <button
                type="button"
                onClick={() => handleRegenerate(selectedInvoice)}
                className="ab-btn-secondary"
                style={{ fontSize: '12px' }}
                disabled={actionProcessing}
              >
                <RefreshCw size={13} /> পুনরায় তৈরি
              </button>
              <button
                type="button"
                onClick={() => handleSendEmail(selectedInvoice)}
                className="ab-btn-primary"
                style={{ fontSize: '12px', padding: '8px 14px' }}
                disabled={actionProcessing}
              >
                <Mail size={13} /> ইমেইল কপি পাঠান
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .ab-inv-mobile-list {
          display: none;
        }
        .ab-inv-drag-bar {
          display: none;
        }
        .ab-inv-modal-header {
          flex-direction: column !important;
          align-items: stretch !important;
          gap: 8px !important;
        }
        .ab-inv-modal-head-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }
        .ab-inv-modal-head-sub {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }
        .ab-inv-modal-close {
          width: 32px;
          height: 32px;
          border-radius: 9px !important;
          background: var(--ab-pill-bg, #f1f5f9) !important;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .ab-inv-meta-card {
          background: var(--ab-card-header, #f8fafc);
          border: 1px solid var(--ab-border, #e2e8f0);
          border-radius: 11px;
          padding: 10px 12px;
        }
        .ab-inv-tx-list {
          display: flex;
          flex-direction: column;
        }
        .ab-inv-tx-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 6px 0;
          font-size: 12px;
          border-bottom: 1px dashed var(--ab-border, #e2e8f0);
          color: var(--ab-text-muted);
        }
        .ab-inv-tx-row:last-child {
          border-bottom: none;
          padding-bottom: 0;
        }
        .ab-inv-tx-row strong {
          color: var(--ab-text);
          text-align: right;
          word-break: break-all;
        }
        .ab-inv-modal-footer {
          padding: 12px 16px;
          border-top: 1px solid var(--ab-border, #e2e8f0);
          background: var(--ab-card-header, #f8fafc);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-shrink: 0;
        }
        @media (max-width: 640px) {
          .ab-inv-page {
            padding: 0 0 28px !important;
          }
          .ab-inv-header {
            flex-direction: row !important;
            align-items: flex-start !important;
            justify-content: space-between !important;
            gap: 10px !important;
            margin-bottom: 12px !important;
          }
          .ab-inv-header-text {
            flex: 1 1 auto !important;
            min-width: 0 !important;
          }
          .ab-inv-title {
            font-size: 1.08rem !important;
            line-height: 1.3 !important;
            flex-wrap: wrap !important;
            gap: 6px !important;
          }
          .ab-inv-title .ab-title-badge {
            font-size: 10px !important;
            padding: 2px 7px !important;
          }
          .ab-inv-subtitle {
            font-size: 11.5px !important;
            line-height: 1.4 !important;
            margin-top: 4px !important;
          }
          .ab-inv-header-actions {
            flex-shrink: 0 !important;
          }
          .ab-inv-page .abt-quick-nav {
            margin-bottom: 14px !important;
            padding: 4px 2px 10px 2px !important;
          }
          .ab-inv-page .abt-nav-link {
            padding: 6px 11px !important;
            font-size: 11.5px !important;
          }

          /* 2x2 KPI Deck */
          .ab-inv-page .ab-kpi-deck {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 8px !important;
            margin-bottom: 14px !important;
          }
          .ab-inv-page .ab-kpi-card {
            padding: 10px 11px !important;
            border-radius: 12px !important;
          }
          .ab-inv-page .ab-kpi-label {
            font-size: 10px !important;
            gap: 4px !important;
          }
          .ab-inv-page .ab-kpi-value {
            font-size: 1.25rem !important;
            margin: 4px 0 2px !important;
          }
          .ab-inv-page .ab-kpi-footnote {
            font-size: 10px !important;
            line-height: 1.3 !important;
          }

          /* Toolbar */
          .ab-inv-page .ab-toolbar {
            gap: 8px !important;
            margin-bottom: 12px !important;
          }
          .ab-inv-page .ab-select {
            width: 100% !important;
            height: 38px !important;
            font-size: 12.5px !important;
          }
          .ab-inv-page .ab-search-box {
            width: 100% !important;
          }

          /* Swap Desktop Table for Native Mobile Invoice Cards */
          .ab-inv-desktop-table {
            display: none !important;
          }
          .ab-inv-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
            padding: 10px;
          }
          .ab-inv-mob-card {
            background: var(--ab-card, #ffffff);
            border: 1px solid var(--ab-border, #e2e8f0);
            border-left: 3.5px solid #94a3b8;
            border-radius: 13px;
            padding: 12px;
            display: flex;
            flex-direction: column;
            gap: 9px;
            box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
          }
          .ab-inv-mob-card.is-emerald { border-left-color: #00b875; }
          .ab-inv-mob-card.is-amber { border-left-color: #f59e0b; }
          .ab-inv-mob-card.is-blue { border-left-color: #3b82f6; }
          .ab-inv-mob-card.is-rose { border-left-color: #ef4444; }
          .ab-inv-mob-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 10px;
          }
          .ab-inv-mob-idcol {
            min-width: 0;
            flex: 1 1 auto;
          }
          .ab-inv-mob-num {
            font-family: monospace;
            font-size: 12.5px;
            font-weight: 800;
            color: var(--ab-text, #0f172a);
            word-break: break-all;
          }
          .ab-inv-mob-subname {
            font-size: 13.5px;
            font-weight: 800;
            color: var(--ab-text, #0f172a);
            margin-top: 2px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .ab-inv-mob-meta {
            font-size: 10.5px;
            font-weight: 600;
            color: var(--ab-text-dim, #64748b);
            margin-top: 1px;
          }
          .ab-inv-mob-amtcol {
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            gap: 3px;
            flex-shrink: 0;
          }
          .ab-inv-mob-amt {
            font-size: 15.5px;
            font-weight: 900;
            color: var(--ab-text, #0f172a);
            line-height: 1.1;
          }
          .ab-inv-mob-due {
            font-size: 10px;
            font-weight: 700;
            color: #ef4444;
          }
          .ab-inv-mob-status .ab-badge {
            font-size: 10px !important;
            padding: 2px 7px !important;
          }
          .ab-inv-mob-dates {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            background: var(--ab-card-header, #f8fafc);
            border: 1px solid var(--ab-border, #e2e8f0);
            border-radius: 9px;
            padding: 7px 10px;
            font-size: 11px;
            color: var(--ab-text-muted, #64748b);
          }
          .ab-inv-mob-dates strong {
            color: var(--ab-text, #0f172a);
          }
          .ab-inv-mob-actions {
            display: flex;
            align-items: center;
            gap: 7px;
          }
          .ab-inv-mob-btn {
            height: 34px;
            border-radius: 9px;
            font-size: 12px;
            font-weight: 800;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 5px;
            cursor: pointer;
            white-space: nowrap;
          }
          .ab-inv-mob-btn.is-view {
            flex: 1 1 0;
            background: var(--ab-card-header, #f8fafc);
            color: var(--ab-text, #0f172a);
            border: 1px solid var(--ab-border, #cbd5e1);
          }
          .ab-inv-mob-btn.is-settle {
            flex: 1 1 0;
            background: rgba(0, 184, 117, 0.1);
            color: #009661;
            border: 1px solid rgba(0, 184, 117, 0.35);
          }
          .ab-inv-mob-btn.is-mail {
            width: 38px;
            flex-shrink: 0;
            background: var(--ab-card-header, #f8fafc);
            color: var(--ab-text-muted, #475569);
            border: 1px solid var(--ab-border, #cbd5e1);
          }

          /* 1-Row Pagination */
          .ab-inv-page .ab-pagination {
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
            gap: 6px !important;
          }
          .ab-inv-page .ab-pagination button {
            padding: 6px 10px !important;
            font-size: 11.5px !important;
          }
          .ab-inv-page .ab-pagination-info {
            font-size: 11px !important;
            text-align: center !important;
          }

          /* Invoice Viewer Modal -> Bottom Sheet */
          .ab-inv-page .ab-modal-backdrop {
            padding: 0 !important;
            align-items: flex-end !important;
          }
          .ab-inv-page .ab-inv-viewer-modal {
            max-width: 100% !important;
            width: 100% !important;
            max-height: 90vh !important;
            border-radius: 22px 22px 0 0 !important;
            display: flex !important;
            flex-direction: column !important;
            overflow: hidden !important;
          }
          .ab-inv-drag-bar {
            display: block !important;
            width: 38px;
            height: 4px;
            border-radius: 999px;
            background: #cbd5e1;
            margin: 10px auto 2px;
            flex-shrink: 0;
          }
          .ab-inv-page .ab-inv-modal-header {
            padding: 10px 15px 12px !important;
            gap: 8px !important;
          }
          .ab-inv-page .ab-inv-modal-title {
            font-size: 14.5px !important;
            line-height: 1.3 !important;
          }
          .ab-inv-page .ab-inv-modal-body {
            padding: 14px 15px !important;
            overflow-y: auto !important;
            flex: 1 1 auto !important;
          }
          .admin-content .ab-inv-page .ab-inv-meta-grid,
          .ab-inv-page .ab-inv-meta-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 8px !important;
            margin-bottom: 12px !important;
          }
          .ab-inv-page .ab-inv-meta-card {
            padding: 9px 10px !important;
          }
          .ab-inv-page .ab-inv-meta-right {
            text-align: left !important;
          }
          .ab-inv-page .ab-inv-modal-footer {
            padding: 10px 14px calc(10px + env(safe-area-inset-bottom, 0px)) !important;
            gap: 8px !important;
          }
          .ab-inv-page .ab-inv-modal-footer > button {
            flex: 1 1 0 !important;
            justify-content: center !important;
            height: 40px !important;
            padding: 0 10px !important;
            font-size: 12px !important;
            border-radius: 10px !important;
            white-space: nowrap !important;
          }
        }
      `}</style>
    </div>
  )
}
