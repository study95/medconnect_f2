import React, { useState, useEffect, useMemo, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getAdminTransactions,
  verifyPaymentTransaction,
  approveAdminManualPayment,
  rejectAdminManualPayment,
  getAdminManualPaymentSlipUrl,
} from '../../../api/billingAdminApi'
import axiosInstance from '../../../api/axiosInstance'
import {
  Search,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  RefreshCw,
  AlertTriangle,
  FileText,
  Check,
  Eye,
  Clock,
  Image as ImageIcon,
  CreditCard,
  Grid,
  Layers,
  Sparkles,
  Users,
  Receipt,
  Tag,
  Settings,
  ShieldCheck,
  X,
  ExternalLink,
  DollarSign,
  Smartphone,
  Building,
} from 'lucide-react'
import useDebounce from '../../../hooks/useDebounce'
import { useAuth } from '../../../context/AuthContext'
import '../../../styles/admin-billing.css'
import AdminBillingTabs from '../../../components/admin/AdminBillingTabs'

export default function AdminTransactionsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { hasPermission } = useAuth()
  const queryClient = useQueryClient()

  const [search, setSearch] = useState(() => searchParams.get('search') || '')
  const [gatewayFilter, setGatewayFilter] = useState(() => searchParams.get('gateway') || '')
  const [fraudFilter, setFraudFilter] = useState(() => searchParams.get('fraud') === '1' || searchParams.get('fraud') === 'true')
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'all') // 'all' | 'manual_pending'
  const [page, setPage] = useState(() => Math.max(1, parseInt(searchParams.get('page') || '1', 10)))

  // Verification & Audit Modal
  const [selectedTx, setSelectedTx] = useState(null)
  const [verificationNote, setVerificationNote] = useState('')
  const [actionType, setActionType] = useState(null) // 'approve' | 'reject' | 'details'
  const [slipModalUrl, setSlipModalUrl] = useState(null)
  const [slipLoading, setSlipLoading] = useState(false)
  const [actionProcessing, setActionProcessing] = useState(false)
  const [actionError, setActionError] = useState(null)
  const [actionSuccess, setActionSuccess] = useState(null)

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
    const gw = searchParams.get('gateway') || ''
    const fr = searchParams.get('fraud') === '1' || searchParams.get('fraud') === 'true'
    const tab = searchParams.get('tab') || 'all'
    const p = Math.max(1, parseInt(searchParams.get('page') || '1', 10))

    setSearch(s)
    setGatewayFilter(gw)
    setFraudFilter(fr)
    setActiveTab(tab)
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
    if (gatewayFilter) next.set('gateway', gatewayFilter)
    if (fraudFilter) next.set('fraud', '1')
    if (activeTab && activeTab !== 'all') next.set('tab', activeTab)
    if (page > 1) next.set('page', String(page))

    const currentStr = searchParams.toString()
    const nextStr = next.toString()
    if (currentStr !== nextStr) {
      prevParamsRef.current = nextStr
      setSearchParams(next, { replace: true })
    }
  }, [debouncedSearch, gatewayFilter, fraudFilter, activeTab, page, searchParams, setSearchParams])

  // TanStack Query for Transactions
  const {
    data: txResponse,
    isLoading: loading,
    isFetching,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['admin', 'billing', 'transactions', {
      search: debouncedSearch.trim() || undefined,
      gateway: activeTab === 'manual_pending' ? 'manual_offline' : gatewayFilter || undefined,
      has_fraud_alert: fraudFilter || undefined,
      status: activeTab === 'manual_pending' ? 'pending' : undefined,
      page,
    }],
    queryFn: async () => {
      const params = {
        search: debouncedSearch.trim() || undefined,
        gateway: activeTab === 'manual_pending' ? 'manual_offline' : gatewayFilter || undefined,
        has_fraud_alert: fraudFilter || undefined,
        page,
        per_page: 15,
      }
      if (activeTab === 'manual_pending') {
        params.status = 'pending'
      }
      const res = await getAdminTransactions(params)
      return res.data || {}
    },
    staleTime: 60 * 1000,
  })

  const transactions = useMemo(() => {
    const list = txResponse?.data || []
    return Array.isArray(list) ? list : []
  }, [txResponse])

  const meta = txResponse?.meta || {}
  const error = queryError?.response?.data?.message || (queryError ? 'লেনদেন তালিকা লোড করতে ব্যর্থ হয়েছে।' : null)

  const fetchSlipBlob = async (txId) => {
    setSlipLoading(true)
    try {
      const res = await axiosInstance.get(`/admin/billing/manual-payments/${txId}/slip`, {
        responseType: 'blob'
      })
      const url = URL.createObjectURL(res.data)
      setSlipModalUrl(url)
    } catch (err) {
      console.error('Failed to load slip', err)
      setSlipModalUrl(null)
    } finally {
      setSlipLoading(false)
    }
  }

  // Open slip viewer
  const handleOpenSlip = (tx) => {
    setSelectedTx(tx)
    setActionType('details')
    fetchSlipBlob(tx.id)
  }

  const handleCloseModal = () => {
    if (slipModalUrl) {
      URL.revokeObjectURL(slipModalUrl)
      setSlipModalUrl(null)
    }
    setSelectedTx(null)
    setActionType(null)
    setVerificationNote('')
    setActionError(null)
    setActionSuccess(null)
  }

  // Handle Approve or Reject
  const handleManualAction = async () => {
    if (!selectedTx || !actionType) return
    if (!verificationNote.trim()) {
      alert(`পেমেন্টটি ${actionType === 'approve' ? 'অনুমোদন' : 'প্রত্যাখ্যান'} করার পূর্বে একটি অডিট নোট প্রদান করা বাধ্যতামূলক।`)
      return
    }

    setActionProcessing(true)
    setActionError(null)

    try {
      if (actionType === 'approve') {
        await approveAdminManualPayment(selectedTx.id, verificationNote.trim())
        setActionSuccess('ম্যানুয়াল পেমেন্ট সফলভাবে অনুমোদিত হয়েছে! সাবস্ক্রিপশন সক্রিয় করা হয়েছে।')
      } else if (actionType === 'reject') {
        await rejectAdminManualPayment(selectedTx.id, verificationNote.trim())
        setActionSuccess('ম্যানুয়াল পেমেন্ট প্রত্যাখ্যান করা হয়েছে এবং সংশ্লিষ্ট ইনভয়েস বাতিল করা হয়েছে।')
      }
      setTimeout(() => {
        handleCloseModal()
        queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'transactions'] })
        queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'subscribers'] })
        queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'dashboard'] })
        queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'invoices'] })
      }, 1500)
    } catch (err) {
      if (err.response?.status === 409) {
        setActionError('কনফ্লিক্ট (৪০৯): এই লেনদেনটি ইতিমধ্যে অন্য কোনো অ্যাডমিনিস্ট্রেটর সেশনে প্রক্রিয়া সম্পন্ন করা হয়েছে।')
      } else {
        const errorData = err.response?.data
        let errMsg = errorData?.message || `লেনদেন ${actionType === 'approve' ? 'অনুমোদন' : 'প্রত্যাখ্যান'} করতে ব্যর্থ হয়েছে।`
        if (errorData?.errors && typeof errorData.errors === 'object') {
          const firstKey = Object.keys(errorData.errors)[0]
          const firstErr = errorData.errors[firstKey]
          if (Array.isArray(firstErr) && firstErr.length > 0) {
            errMsg = `${errMsg} (${firstErr[0]})`
          } else if (typeof firstErr === 'string') {
            errMsg = `${errMsg} (${firstErr})`
          }
        }
        setActionError(errMsg)
      }
    } finally {
      setActionProcessing(false)
    }
  }

  // Summary Metrics
  const summaryMetrics = useMemo(() => {
    const totalCount = transactions.length
    const pendingManual = transactions.filter(t => t.status === 'pending' && (t.gateway === 'manual_offline' || t.payment_method === 'manual_offline')).length
    const fraudAlerts = transactions.filter(t => t.has_fraud_alert || t.fraud_score > 50).length
    const totalVolume = transactions
      .filter(t => t.status === 'verified' || t.status === 'completed' || t.status === 'paid')
      .reduce((acc, t) => acc + Number(t.amount || 0), 0)

    return { totalCount, pendingManual, fraudAlerts, totalVolume }
  }, [transactions])

  const getStatusBadge = (tx) => {
    if (tx.status === 'verified' || tx.status === 'completed' || tx.status === 'paid') {
      return <span className="ab-badge ab-badge-emerald"><CheckCircle2 size={11} /> যাচাইকৃত</span>
    }
    if (tx.status === 'pending') {
      return <span className="ab-badge ab-badge-amber"><span className="ab-dot ab-dot-pulse" style={{ background: '#f59e0b' }} /> পর্যালোচনাধীন</span>
    }
    if (tx.status === 'rejected' || tx.status === 'failed') {
      return <span className="ab-badge ab-badge-rose"><XCircle size={11} /> প্রত্যাখ্যাত</span>
    }
    return <span className="ab-badge ab-badge-slate">{tx.status}</span>
  }

  return (
    <div className="ab-container ab-tx-page">
      {/* ─── 1. PAGE HEADER ─── */}
      <div className="ab-header ab-tx-header">
        <div className="ab-tx-header-text">
          <h1 className="ab-title ab-tx-title">
            লেনদেন ও নিরাপত্তা পর্যবেক্ষণ
            <span className="ab-title-badge">নিরাপত্তা গার্ড</span>
          </h1>
          <p className="ab-subtitle ab-tx-subtitle">
            ডিজিটাল গেটওয়ে লেনদেন অডিট করুন, ম্যানুয়াল ব্যাংক স্লিপ যাচাই করুন এবং সন্দেহজনক লেনদেন পর্যবেক্ষণ করুন।
          </p>
        </div>

        <div className="ab-header-actions ab-tx-header-actions">
          <button
            onClick={() => refetch()}
            className="ab-btn-refresh"
            title="লেনদেন রিফ্রেশ করুন"
            aria-label="Refresh transactions"
            disabled={loading || isFetching}
          >
            <RefreshCw size={15} className={loading || isFetching ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* ─── 2. QUICK NAVIGATION BAR ─── */}
      <AdminBillingTabs pendingCount={summaryMetrics.pendingManual} />

      {/* ─── 3. KPI METRICS DECK ─── */}
      <div className="ab-kpi-deck">
        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>সর্বমোট লেনদেন</span>
            <CreditCard size={15} color="#64748b" />
          </div>
          <div className="ab-kpi-value">{summaryMetrics.totalCount}</div>
          <div className="ab-kpi-footnote">সিস্টেমে সংরক্ষিত মোট অডিট রেকর্ড</div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>অপেক্ষমান অফলাইন স্লিপ</span>
            <Clock size={15} color="#f59e0b" />
          </div>
          <div className="ab-kpi-value" style={{ color: summaryMetrics.pendingManual > 0 ? '#f59e0b' : 'var(--ab-text)' }}>
            {summaryMetrics.pendingManual}
          </div>
          <div className="ab-kpi-footnote">অ্যাডমিন অনুমোদনের অপেক্ষায় রয়েছে</div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>নিষ্পত্তিকৃত নগদ আয়</span>
            <CheckCircle2 size={15} color="#00b875" />
          </div>
          <div className="ab-kpi-value" style={{ color: '#00b875' }}>
            ৳{summaryMetrics.totalVolume.toLocaleString()}
          </div>
          <div className="ab-kpi-footnote">গ্রাহক থেকে সফলভাবে প্রাপ্ত মোট রাজস্ব</div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>জালিয়াতি সতর্কতা / অসঙ্গতি</span>
            <ShieldAlert size={15} color="#ef4444" />
          </div>
          <div className="ab-kpi-value" style={{ color: summaryMetrics.fraudAlerts > 0 ? '#ef4444' : 'var(--ab-text)' }}>
            {summaryMetrics.fraudAlerts}
          </div>
          <div className="ab-kpi-footnote">সন্দেহজনক বৈশিষ্ট্যের কারণে চিহ্নিত</div>
        </div>
      </div>

      {/* ─── 4. TABS & TOOLBAR ─── */}
      <div className="ab-toolbar">
        <div className="ab-toolbar-left">
          <div className="ab-segmented-group">
            <button
              onClick={() => setActiveTab('all')}
              className={`ab-segmented-btn ${activeTab === 'all' ? 'active' : ''}`}
            >
              সকল পেমেন্ট লগ
            </button>
            <button
              onClick={() => setActiveTab('manual_pending')}
              className={`ab-segmented-btn ${activeTab === 'manual_pending' ? 'active' : ''}`}
            >
              <Clock size={13} />
              অপেক্ষমান ম্যানুয়াল যাচাই
              {summaryMetrics.pendingManual > 0 && (
                <span className="ab-counter-chip" style={{ background: '#f59e0b', color: '#fff' }}>
                  {summaryMetrics.pendingManual}
                </span>
              )}
            </button>
          </div>

          <select
            value={gatewayFilter}
            onChange={(e) => setGatewayFilter(e.target.value)}
            className="ab-select"
            disabled={activeTab === 'manual_pending'}
          >
            <option value="">সকল পেমেন্ট চ্যানেল</option>
            <option value="bkash_checkout">বিকাশ চেকআউট (bKash)</option>
            <option value="nagad_direct">নগদ ডিরেক্ট (Nagad)</option>
            <option value="rocket">রকেট (Rocket)</option>
            <option value="bank_transfer">ব্যাংক ট্রান্সফার (Bank Transfer)</option>
            <option value="manual_offline">ম্যানুয়াল স্লিপ জমা (Manual)</option>
          </select>
        </div>

        <div className="ab-toolbar-right">
          <div className="ab-search-box">
            <Search size={14} />
            <input
              type="text"
              placeholder="রেফারেন্স নম্বর, মোবাইল বা ট্রানজেকশন আইডি দিয়ে খুঁজুন..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="ab-search-input"
              aria-label="Search transactions"
            />
          </div>
        </div>
      </div>

      {/* ─── 5. ERROR STATE (page-level, outside modal) ─── */}
      {(actionError || error) && !selectedTx && (
        <div className="ab-error-state" role="alert" aria-live="polite">
          <AlertTriangle size={20} />
          <span>{actionError || error}</span>
          <button onClick={() => refetch()} className="ab-btn-secondary">পুনরায় চেষ্টা করুন</button>
        </div>
      )}

      {/* ─── 6. TRANSACTIONS TABLE (Desktop) & CARDS (Mobile) ─── */}
      <div className="ab-card-table ab-fade-in ab-tx-desktop-table">
        <div className="ab-table-responsive">
          <table className="ab-table" aria-busy={loading}>
            <thead>
              <tr>
                <th>লেনদেন রেফারেন্স / আইডি</th>
                <th>চ্যানেল / গেটওয়ে</th>
                <th>পরিশোধিত অর্থ</th>
                <th>স্ট্যাটাস</th>
                <th>নিরাপত্তা ও ঝুঁকির মাত্রা</th>
                <th>তারিখ ও সময়</th>
                <th style={{ textAlign: 'right' }}>পদক্ষেপ</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="ab-skeleton-row">
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j}><div className="ab-skeleton ab-skeleton-text" /></td>
                    ))}
                  </tr>
                ))
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="ab-empty-state">
                      <CreditCard size={36} className="ab-empty-icon" />
                      <div className="ab-empty-title">কোনো লেনদেন পাওয়া যায়নি</div>
                      <div className="ab-empty-sub">ফিল্টার পরিবর্তন করে অথবা অন্য ট্যাবে চেষ্টা করুন</div>
                    </div>
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => {
                  const isManual = tx.gateway === 'manual_offline' || tx.payment_method === 'manual_offline'
                  const hasFraud = tx.has_fraud_alert || (tx.fraud_score && tx.fraud_score > 50)
                  const canApprove = hasPermission('billing.manual.approve')
                  const refCode = tx.gateway_transaction_reference || tx.transaction_reference || tx.gateway_transaction_id || `TXN-${tx.id}`
                  const senderId = tx.sender_identifier || tx.sender_number

                  return (
                    <tr key={tx.id}>
                      <td>
                        <div style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--ab-text)', fontSize: '13px' }}>
                          {refCode}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--ab-text-dim)' }}>
                          {senderId ? `প্রেরক: ${senderId}` : `আইডি #${tx.id}`}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {isManual ? <Smartphone size={14} color="#f59e0b" /> : <CreditCard size={14} color="#3b82f6" />}
                          <span style={{ fontWeight: 600, fontSize: '12.5px' }}>
                            {tx.gateway_payload?.payment_method?.replace('_', ' ') || tx.gateway_title || tx.payment_method || tx.gateway || 'ম্যানুয়াল'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--ab-text)' }}>
                          ৳{Number(tx.amount || 0).toLocaleString()}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--ab-text-dim)' }}>{tx.currency || 'BDT'}</div>
                      </td>
                      <td>{getStatusBadge(tx)}</td>
                      <td>
                        {hasFraud ? (
                          <span className="ab-badge ab-badge-rose">
                            <ShieldAlert size={12} /> উচ্চ ঝুঁকি ({tx.fraud_score || 'সতর্কতা'})
                          </span>
                        ) : (
                          <span className="ab-badge ab-badge-emerald" style={{ opacity: 0.85 }}>
                            <ShieldCheck size={12} /> সুরক্ষিত
                          </span>
                        )}
                      </td>
                      <td style={{ fontSize: '12px', color: 'var(--ab-text-muted)' }}>
                        {tx.created_at ? new Date(tx.created_at).toLocaleString('bn-BD') : '—'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {isManual && tx.status === 'pending' ? (
                          <div style={{ display: 'inline-flex', gap: '6px' }}>
                            <button
                              onClick={() => {
                                setSelectedTx(tx)
                                setActionType('approve')
                                setVerificationNote('')
                                fetchSlipBlob(tx.id)
                              }}
                              className="ab-btn-primary"
                              style={{ padding: '6px 12px', fontSize: '12px' }}
                              disabled={actionProcessing || !canApprove}
                              title={!canApprove ? 'পর্যাপ্ত অনুমতি নেই' : undefined}
                              aria-label="Approve transaction"
                            >
                              <Check size={13} /> যাচাই
                            </button>
                            <button
                              onClick={() => {
                                setSelectedTx(tx)
                                setActionType('reject')
                                setVerificationNote('')
                                fetchSlipBlob(tx.id)
                              }}
                              className="ab-btn-secondary"
                              style={{ padding: '6px 10px', fontSize: '12px', color: '#ef4444' }}
                              disabled={actionProcessing || !canApprove}
                              title={!canApprove ? 'পর্যাপ্ত অনুমতি নেই' : undefined}
                              aria-label="Reject transaction"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleOpenSlip(tx)}
                            className="ab-btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '12px' }}
                            aria-label="View payment slip"
                          >
                            <Eye size={13} /> পরিদর্শন
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── 6B. MOBILE NATIVE TRANSACTION CARDS (≤640px) ─── */}
      <div className="ab-tx-mobile-list" aria-busy={loading}>
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="ab-tx-mcard ab-tx-mcard-skeleton">
              <div className="ab-tx-mcard-top">
                <div style={{ flex: 1 }}>
                  <div className="ab-skeleton" style={{ height: '14px', width: '58%', marginBottom: '6px' }} />
                  <div className="ab-skeleton" style={{ height: '11px', width: '40%' }} />
                </div>
                <div className="ab-skeleton" style={{ height: '22px', width: '74px', borderRadius: '999px' }} />
              </div>
              <div className="ab-skeleton" style={{ height: '48px', width: '100%', borderRadius: '10px', margin: '10px 0' }} />
              <div className="ab-skeleton" style={{ height: '36px', width: '100%', borderRadius: '9px' }} />
            </div>
          ))
        ) : transactions.length === 0 ? (
          <div className="ab-tx-mempty">
            <CreditCard size={34} className="ab-empty-icon" />
            <div className="ab-empty-title">কোনো লেনদেন পাওয়া যায়নি</div>
            <div className="ab-empty-sub">ফিল্টার পরিবর্তন করে অথবা অন্য ট্যাবে চেষ্টা করুন</div>
          </div>
        ) : (
          transactions.map((tx) => {
            const isManual = tx.gateway === 'manual_offline' || tx.payment_method === 'manual_offline'
            const hasFraud = tx.has_fraud_alert || (tx.fraud_score && tx.fraud_score > 50)
            const canApprove = hasPermission('billing.manual.approve')
            const refCode = tx.gateway_transaction_reference || tx.transaction_reference || tx.gateway_transaction_id || `TXN-${tx.id}`
            const senderId = tx.sender_identifier || tx.sender_number
            const channelName = tx.gateway_payload?.payment_method?.replace('_', ' ') || tx.gateway_title || tx.payment_method || tx.gateway || 'ম্যানুয়াল'

            let accentClass = 'is-slate'
            if (hasFraud || tx.status === 'rejected' || tx.status === 'failed') {
              accentClass = 'is-rose'
            } else if (tx.status === 'verified' || tx.status === 'completed' || tx.status === 'paid') {
              accentClass = 'is-emerald'
            } else if (tx.status === 'pending') {
              accentClass = 'is-amber'
            }

            return (
              <div key={tx.id} className={`ab-tx-mcard ${accentClass}`}>
                <div className="ab-tx-mcard-top">
                  <div className="ab-tx-mcard-idblock">
                    <div className="ab-tx-mcard-ref">{refCode}</div>
                    <div className="ab-tx-mcard-sender">
                      {senderId ? `প্রেরক: ${senderId}` : `আইডি #${tx.id}`}
                    </div>
                  </div>
                  <div className="ab-tx-mcard-amountblock">
                    <div className="ab-tx-mcard-amount">
                      ৳{Number(tx.amount || 0).toLocaleString()}
                      <span className="ab-tx-mcard-curr">{tx.currency || 'BDT'}</span>
                    </div>
                    <div className="ab-tx-mcard-status">{getStatusBadge(tx)}</div>
                  </div>
                </div>

                <div className="ab-tx-mcard-meta">
                  <div className="ab-tx-mcard-metarow">
                    <span className="ab-tx-mcard-channel">
                      {isManual ? <Smartphone size={13} color="#f59e0b" /> : <CreditCard size={13} color="#3b82f6" />}
                      <span>{channelName}</span>
                    </span>
                    {hasFraud ? (
                      <span className="ab-badge ab-badge-rose ab-tx-mcard-risk">
                        <ShieldAlert size={11} /> উচ্চ ঝুঁকি ({tx.fraud_score || 'সতর্কতা'})
                      </span>
                    ) : (
                      <span className="ab-badge ab-badge-emerald ab-tx-mcard-risk">
                        <ShieldCheck size={11} /> সুরক্ষিত
                      </span>
                    )}
                  </div>
                  <div className="ab-tx-mcard-time">
                    <Clock size={12} />
                    <span>{tx.created_at ? new Date(tx.created_at).toLocaleString('bn-BD') : '—'}</span>
                  </div>
                </div>

                <div className="ab-tx-mcard-actions">
                  {isManual && tx.status === 'pending' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTx(tx)
                          setActionType('approve')
                          setVerificationNote('')
                          fetchSlipBlob(tx.id)
                        }}
                        className="ab-btn-primary ab-tx-mcard-btn"
                        disabled={actionProcessing || !canApprove}
                        title={!canApprove ? 'পর্যাপ্ত অনুমতি নেই' : undefined}
                        aria-label="Approve transaction"
                      >
                        <Check size={14} /> যাচাই
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTx(tx)
                          setActionType('reject')
                          setVerificationNote('')
                          fetchSlipBlob(tx.id)
                        }}
                        className="ab-btn-secondary ab-tx-mcard-btn ab-tx-mcard-btn-reject"
                        disabled={actionProcessing || !canApprove}
                        title={!canApprove ? 'পর্যাপ্ত অনুমতি নেই' : undefined}
                        aria-label="Reject transaction"
                      >
                        <X size={14} /> প্রত্যাখ্যান
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleOpenSlip(tx)}
                      className="ab-btn-secondary ab-tx-mcard-btn ab-tx-mcard-btn-full"
                      aria-label="View payment slip"
                    >
                      <Eye size={14} /> লেনদেন পরিদর্শন করুন
                    </button>
                  )}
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

      {/* ─── 8. AUDIT / SLIP INSPECTION MODAL ─── */}
      {selectedTx && (
        <div className="ab-modal-backdrop ab-tx-modal-backdrop" onClick={handleCloseModal}>
          <div className="ab-modal ab-tx-viewer-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ab-tx-drag-bar" aria-hidden="true">
              <span />
            </div>

            <div className="ab-modal-header ab-tx-modal-header">
              <div className="ab-tx-modal-titleblock">
                <h2 className="ab-tx-modal-title">
                  {actionType === 'approve'
                    ? 'ম্যানুয়াল অফলাইন পেমেন্ট অনুমোদন'
                    : actionType === 'reject'
                    ? 'ম্যানুয়াল পেমেন্টের অনুরোধ প্রত্যাখ্যান'
                    : 'লেনদেন নিরীক্ষা ও বিস্তারিত তথ্য'}
                </h2>
                <div className="ab-tx-modal-sub">
                  <span>রেফারেন্স: <strong>{selectedTx.gateway_transaction_reference || selectedTx.transaction_reference || `TXN-${selectedTx.id}`}</strong></span>
                  <span className="ab-tx-modal-dot">•</span>
                  <span>পরিমাণ: <strong>৳{Number(selectedTx.amount).toLocaleString()}</strong></span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                className="ab-tx-modal-close"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="ab-modal-body ab-tx-modal-body">
              {/* Alert Feedback */}
              {actionError && (
                <div
                  role="alert"
                  aria-live="polite"
                  style={{ padding: '12px 16px', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#ef4444', fontSize: '13px', fontWeight: 600, marginBottom: '16px' }}
                >
                  {actionError}
                </div>
              )}
              {actionSuccess && (
                <div
                  role="status"
                  aria-live="polite"
                  style={{ padding: '12px 16px', borderRadius: '10px', background: 'rgba(0, 184, 117, 0.12)', border: '1px solid rgba(0, 184, 117, 0.3)', color: '#00b875', fontSize: '13px', fontWeight: 600, marginBottom: '16px' }}
                >
                  {actionSuccess}
                </div>
              )}

              {/* Payment Details Grid */}
              <div className="ab-tx-detail-box">
                <div className="ab-tx-detail-grid">
                  <div className="ab-tx-detail-row">
                    <span className="ab-tx-detail-label">পেমেন্ট চ্যানেল</span>
                    <strong className="ab-tx-detail-val" style={{ textTransform: 'uppercase' }}>
                      {selectedTx.gateway_payload?.payment_method?.replace('_', ' ') || selectedTx.gateway_title || selectedTx.payment_method || selectedTx.gateway}
                    </strong>
                  </div>
                  <div className="ab-tx-detail-row">
                    <span className="ab-tx-detail-label">প্রেরকের নম্বর</span>
                    <strong className="ab-tx-detail-val">{selectedTx.sender_identifier || selectedTx.sender_number || 'N/A'}</strong>
                  </div>
                  <div className="ab-tx-detail-row">
                    <span className="ab-tx-detail-label">তারিখ ও সময়</span>
                    <strong className="ab-tx-detail-val">{selectedTx.created_at ? new Date(selectedTx.created_at).toLocaleString('bn-BD') : '—'}</strong>
                  </div>
                  <div className="ab-tx-detail-row">
                    <span className="ab-tx-detail-label">নিরাপত্তা নিরীক্ষা</span>
                    <strong className={`ab-tx-detail-val ${selectedTx.has_fraud_alert ? 'is-alert' : 'is-safe'}`}>
                      {selectedTx.has_fraud_alert ? 'সতর্কতা চিহ্নিত' : 'স্বাভাবিক / সুরক্ষিত'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Slip Preview if available */}
              {(slipModalUrl || slipLoading || selectedTx.manual_payment_slip_path) && (
                <div style={{ marginBottom: '16px' }}>
                  <label className="ab-form-label">সংযুক্ত পেমেন্ট স্লিপের ছবি</label>
                  <div className="ab-tx-slip-frame">
                    {slipLoading ? (
                      <div style={{ color: '#94a3b8', fontSize: '12px' }}>পেমেন্ট স্লিপ লোড হচ্ছে...</div>
                    ) : slipModalUrl ? (
                      <img
                        src={slipModalUrl}
                        alt="Deposit Slip"
                        style={{ maxHeight: '230px', maxWidth: '100%', objectFit: 'contain' }}
                      />
                    ) : (
                      <div style={{ color: '#94a3b8', fontSize: '12px' }}>কোনো স্লিপের স্ক্রিনশট আপলোড করা হয়নি</div>
                    )}
                  </div>
                </div>
              )}

              {/* Mandatory Audit Note when approving or rejecting */}
              {(actionType === 'approve' || actionType === 'reject') && (
                <div>
                  <label className="ab-form-label">
                    বাধ্যতামূলক অডিট নোট *{' '}
                    <span style={{ fontWeight: 400, color: 'var(--ab-text-dim)' }}>
                      (কমপ্লায়েন্স ও রেকর্ডের জন্য অনুমোদনকারীর তথ্যসহ স্থায়ীভাবে সংরক্ষিত থাকবে)
                    </span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={verificationNote}
                    onChange={(e) => setVerificationNote(e.target.value)}
                    placeholder={actionType === 'approve' ? 'যেমন: ব্যাংক স্লিপটি কর্পোরেট অ্যাকাউন্টে যাচাই করা হয়েছে; ব্যালেন্সের সাথে মিলেছে।' : 'যেমন: ভুল ট্রানজেকশন আইডি; ব্যাংক স্টেটমেন্টে টাকা জমা পাওয়া যায়নি।'}
                    className="ab-form-textarea"
                  />
                </div>
              )}
            </div>

            <div className={`ab-modal-footer ab-tx-modal-footer ${actionType === 'approve' || actionType === 'reject' ? 'has-action' : 'only-close'}`}>
              <button
                type="button"
                onClick={handleCloseModal}
                className="ab-btn-secondary ab-tx-footer-close"
                disabled={actionProcessing}
                aria-label="Close modal"
              >
                বন্ধ করুন
              </button>

              {(actionType === 'approve' || actionType === 'reject') && (
                <button
                  type="button"
                  onClick={handleManualAction}
                  className="ab-btn-primary ab-tx-footer-submit"
                  style={{
                    background: actionType === 'approve' ? '#00b875' : '#ef4444',
                    borderColor: actionType === 'approve' ? '#00b875' : '#ef4444',
                  }}
                  disabled={actionProcessing || !verificationNote.trim()}
                >
                  {actionProcessing ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" /> প্রক্রিয়াধীন...
                    </>
                  ) : actionType === 'approve' ? (
                    <>
                      <Check size={15} />
                      <span className="ab-tx-desktop-label">অনুমোদন ও সাবস্ক্রিপশন সক্রিয় করুন</span>
                      <span className="ab-tx-mobile-label">অনুমোদন করুন</span>
                    </>
                  ) : (
                    <>
                      <X size={15} />
                      <span className="ab-tx-desktop-label">প্রত্যাখ্যান নিশ্চিত করুন</span>
                      <span className="ab-tx-mobile-label">প্রত্যাখ্যান করুন</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── SCOPED STYLES (Desktop Defaults + Mobile ≤640px App Upgrade) ─── */}
      <style>{`
        .ab-tx-mobile-list,
        .ab-tx-drag-bar,
        .ab-tx-mobile-label {
          display: none;
        }
        .ab-tx-modal-title {
          margin: 0;
          font-size: 18px;
          font-weight: 800;
          color: var(--ab-text);
          line-height: 1.3;
        }
        .ab-tx-modal-sub {
          font-size: 12px;
          color: var(--ab-text-muted);
          margin-top: 3px;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
        }
        .ab-tx-modal-close {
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
        .ab-tx-detail-box {
          background: var(--ab-card-header);
          border: 1px solid var(--ab-border);
          border-radius: 12px;
          padding: 14px;
          margin-bottom: 16px;
        }
        .ab-tx-detail-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px 14px;
          font-size: 12.5px;
        }
        .ab-tx-detail-row {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          align-items: baseline;
        }
        .ab-tx-detail-label {
          color: var(--ab-text-muted);
        }
        .ab-tx-detail-label::after {
          content: ':';
        }
        .ab-tx-detail-val {
          color: var(--ab-text);
          font-weight: 700;
        }
        .ab-tx-detail-val.is-alert {
          color: #ef4444;
        }
        .ab-tx-detail-val.is-safe {
          color: #059669;
        }
        .ab-tx-slip-frame {
          border: 1px solid var(--ab-border);
          border-radius: 10px;
          overflow: hidden;
          text-align: center;
          background: #0f172a;
          min-height: 160px;
          max-height: 240px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 6px;
        }

        @media (max-width: 640px) {
          /* Remove double container padding inside .admin-content */
          .ab-container.ab-tx-page {
            padding: 0 0 28px !important;
            max-width: 100%;
            overflow-x: hidden;
          }

          /* 1. Compact 1-Row Header */
          .ab-tx-page .ab-tx-header {
            flex-direction: row !important;
            align-items: flex-start !important;
            justify-content: space-between !important;
            gap: 10px !important;
            margin-bottom: 12px !important;
          }
          .ab-tx-page .ab-tx-header-text {
            flex: 1;
            min-width: 0;
          }
          .ab-tx-page .ab-tx-title {
            font-size: 17px !important;
            line-height: 1.3 !important;
            gap: 6px !important;
            flex-wrap: wrap;
          }
          .ab-tx-page .ab-title-badge {
            font-size: 9.5px !important;
            padding: 2px 7px !important;
          }
          .ab-tx-page .ab-tx-subtitle {
            font-size: 11.5px !important;
            line-height: 1.45 !important;
            margin-top: 4px !important;
          }
          .ab-tx-page .ab-tx-header-actions {
            flex-shrink: 0;
            width: auto !important;
            margin-top: 1px;
          }
          .ab-tx-page .ab-btn-refresh {
            width: 36px !important;
            height: 36px !important;
            border-radius: 10px !important;
          }

          /* 2. Quick Nav Tabs */
          .ab-tx-page .ab-quick-nav {
            margin-bottom: 12px !important;
            gap: 6px !important;
          }
          .ab-tx-page .ab-quick-link {
            padding: 6px 11px !important;
            font-size: 11.5px !important;
            border-radius: 9px !important;
          }

          /* 3. Crisp 2x2 KPI Deck */
          .ab-tx-page .ab-kpi-deck {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 8px !important;
            margin-bottom: 12px !important;
          }
          .ab-tx-page .ab-kpi-card {
            padding: 10px 11px !important;
            border-radius: 12px !important;
          }
          .ab-tx-page .ab-kpi-label {
            font-size: 10.5px !important;
            gap: 4px !important;
            margin-bottom: 6px !important;
            line-height: 1.25;
          }
          .ab-tx-page .ab-kpi-label svg {
            flex-shrink: 0;
          }
          .ab-tx-page .ab-kpi-value {
            font-size: 19px !important;
            line-height: 1.2 !important;
          }
          .ab-tx-page .ab-kpi-footnote {
            font-size: 10px !important;
            margin-top: 4px !important;
            line-height: 1.3 !important;
          }

          /* 4. Compact Toolbar: 2-col Segmented Tabs + Full-width Filters */
          .ab-tx-page .ab-toolbar {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 8px !important;
            padding: 10px !important;
            border-radius: 12px !important;
            margin-bottom: 12px !important;
          }
          .ab-tx-page .ab-toolbar-left,
          .ab-tx-page .ab-toolbar-right {
            width: 100% !important;
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 8px !important;
          }
          .ab-tx-page .ab-segmented-group {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            width: 100% !important;
            gap: 4px !important;
            padding: 3px !important;
          }
          .ab-tx-page .ab-segmented-btn {
            justify-content: center !important;
            padding: 8px 6px !important;
            font-size: 11px !important;
            gap: 4px !important;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .ab-tx-page .ab-select {
            width: 100% !important;
            min-width: 0 !important;
            font-size: 12.5px !important;
            padding: 9px 12px !important;
            border-radius: 9px !important;
          }
          .ab-tx-page .ab-search-box {
            width: 100% !important;
            min-width: 0 !important;
          }
          .ab-tx-page .ab-search-input {
            width: 100% !important;
            font-size: 13px !important;
            padding-top: 9px !important;
            padding-bottom: 9px !important;
          }

          /* 5. Hide Desktop Table, Show Native Mobile Cards */
          .ab-tx-page .ab-tx-desktop-table {
            display: none !important;
          }
          .ab-tx-page .ab-tx-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
          }
          .ab-tx-mcard {
            background: var(--ab-surface, #ffffff);
            border: 1px solid var(--ab-border, #e2e8f0);
            border-left-width: 3.5px;
            border-radius: 13px;
            padding: 12px;
            box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          }
          .ab-tx-mcard.is-emerald { border-left-color: #10b981; }
          .ab-tx-mcard.is-amber   { border-left-color: #f59e0b; }
          .ab-tx-mcard.is-rose    { border-left-color: #ef4444; }
          .ab-tx-mcard.is-slate   { border-left-color: #94a3b8; }

          .ab-tx-mcard-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 10px;
            margin-bottom: 10px;
          }
          .ab-tx-mcard-idblock {
            flex: 1;
            min-width: 0;
          }
          .ab-tx-mcard-ref {
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 13px;
            font-weight: 800;
            color: var(--ab-text);
            word-break: break-all;
            line-height: 1.3;
          }
          .ab-tx-mcard-sender {
            font-size: 11px;
            color: var(--ab-text-dim);
            margin-top: 2px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .ab-tx-mcard-amountblock {
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            gap: 4px;
            flex-shrink: 0;
          }
          .ab-tx-mcard-amount {
            font-size: 15px;
            font-weight: 800;
            color: var(--ab-text);
            line-height: 1.15;
            display: inline-flex;
            align-items: baseline;
            gap: 4px;
          }
          .ab-tx-mcard-curr {
            font-size: 10px;
            font-weight: 700;
            color: var(--ab-text-dim);
          }
          .ab-tx-mcard-status .ab-badge {
            font-size: 10.5px !important;
            padding: 2px 8px !important;
          }

          .ab-tx-mcard-meta {
            background: var(--ab-card-header, #f8fafc);
            border: 1px solid var(--ab-border, #e2e8f0);
            border-radius: 10px;
            padding: 8px 10px;
            display: flex;
            flex-direction: column;
            gap: 6px;
            margin-bottom: 10px;
          }
          .ab-tx-mcard-metarow {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            flex-wrap: wrap;
          }
          .ab-tx-mcard-channel {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            font-size: 12px;
            font-weight: 700;
            color: var(--ab-text);
            text-transform: capitalize;
          }
          .ab-tx-mcard-risk {
            font-size: 10.5px !important;
            padding: 2px 7px !important;
          }
          .ab-tx-mcard-time {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            font-size: 11px;
            color: var(--ab-text-muted);
          }

          .ab-tx-mcard-actions {
            display: flex;
            align-items: center;
            gap: 8px;
          }
          .ab-tx-mcard-btn {
            flex: 1;
            justify-content: center !important;
            padding: 8px 10px !important;
            font-size: 12px !important;
            font-weight: 700 !important;
            border-radius: 9px !important;
            min-height: 36px;
          }
          .ab-tx-mcard-btn-reject {
            color: #ef4444 !important;
            border-color: rgba(239, 68, 68, 0.35) !important;
            background: rgba(239, 68, 68, 0.06) !important;
          }
          .ab-tx-mcard-btn-full {
            width: 100%;
          }

          .ab-tx-mempty {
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
          .ab-tx-page .ab-pagination {
            flex-direction: row !important;
            justify-content: space-between !important;
            align-items: center !important;
            gap: 8px !important;
            margin-top: 14px !important;
          }
          .ab-tx-page .ab-pagination .ab-btn-secondary {
            padding: 7px 11px !important;
            font-size: 11.5px !important;
          }
          .ab-tx-page .ab-pagination-info {
            font-size: 11.5px !important;
            text-align: center;
          }

          /* 7. Bottom-Sheet Audit / Slip Inspection Modal */
          .ab-tx-modal-backdrop {
            padding: 0 !important;
            align-items: flex-end !important;
          }
          .ab-tx-viewer-modal {
            width: 100% !important;
            max-width: 100% !important;
            max-height: 92vh !important;
            border-radius: 20px 20px 0 0 !important;
            display: flex !important;
            flex-direction: column !important;
            overflow: hidden !important;
            margin: 0 !important;
          }
          .ab-tx-drag-bar {
            display: flex !important;
            justify-content: center;
            padding: 8px 0 4px;
            flex-shrink: 0;
          }
          .ab-tx-drag-bar span {
            width: 38px;
            height: 4px;
            border-radius: 999px;
            background: var(--ab-border, #cbd5e1);
          }
          .ab-tx-modal-header {
            padding: 8px 14px 12px !important;
            display: flex !important;
            flex-direction: row !important;
            align-items: flex-start !important;
            justify-content: space-between !important;
            gap: 10px !important;
            flex-shrink: 0;
          }
          .ab-tx-modal-titleblock {
            flex: 1;
            min-width: 0;
          }
          .ab-tx-modal-title {
            font-size: 15.5px !important;
            line-height: 1.3 !important;
          }
          .ab-tx-modal-sub {
            font-size: 11.5px !important;
            gap: 4px !important;
            margin-top: 4px !important;
            word-break: break-word;
          }
          .ab-tx-modal-close {
            width: 32px !important;
            height: 32px !important;
            border-radius: 9px !important;
            background: var(--ab-card-header, #f1f5f9) !important;
            border: 1px solid var(--ab-border, #e2e8f0) !important;
            color: var(--ab-text-muted) !important;
          }
          .ab-tx-modal-body {
            padding: 12px 14px 16px !important;
            overflow-y: auto !important;
            flex: 1 !important;
            -webkit-overflow-scrolling: touch;
          }
          .ab-tx-detail-box {
            padding: 10px 12px !important;
            border-radius: 12px !important;
            margin-bottom: 12px !important;
          }
          .ab-tx-detail-grid {
            display: flex !important;
            flex-direction: column !important;
            gap: 0 !important;
          }
          .ab-tx-detail-row {
            display: flex !important;
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
            gap: 10px !important;
            padding: 7px 0 !important;
            border-bottom: 1px dashed var(--ab-border, #e2e8f0);
            font-size: 12px !important;
          }
          .ab-tx-detail-row:last-child {
            border-bottom: none;
            padding-bottom: 2px !important;
          }
          .ab-tx-detail-row:first-child {
            padding-top: 2px !important;
          }
          .ab-tx-detail-label::after {
            content: '';
          }
          .ab-tx-detail-label {
            flex-shrink: 0;
            font-size: 11.5px;
          }
          .ab-tx-detail-val {
            text-align: right;
            word-break: break-word;
            font-size: 12px;
          }
          .ab-tx-slip-frame {
            min-height: 140px !important;
            max-height: 210px !important;
          }
          .ab-tx-modal-body .ab-form-label {
            font-size: 12px !important;
            line-height: 1.4 !important;
          }
          .ab-tx-modal-body .ab-form-textarea {
            font-size: 13.5px !important;
            padding: 10px 11px !important;
          }
          .ab-tx-modal-footer {
            padding: 10px 14px max(12px, env(safe-area-inset-bottom)) !important;
            display: flex !important;
            flex-direction: row !important;
            gap: 8px !important;
            flex-shrink: 0;
            background: var(--ab-surface, #ffffff);
            border-top: 1px solid var(--ab-border, #e2e8f0);
          }
          .ab-tx-modal-footer.only-close .ab-tx-footer-close {
            width: 100% !important;
            justify-content: center !important;
            min-height: 40px;
          }
          .ab-tx-modal-footer.has-action .ab-tx-footer-close {
            flex: 0 0 auto !important;
            padding: 9px 14px !important;
            min-height: 40px;
            justify-content: center !important;
          }
          .ab-tx-modal-footer.has-action .ab-tx-footer-submit {
            flex: 1 !important;
            padding: 9px 12px !important;
            min-height: 40px;
            justify-content: center !important;
            font-size: 13px !important;
          }
          .ab-tx-desktop-label {
            display: none !important;
          }
          .ab-tx-mobile-label {
            display: inline !important;
          }
        }
      `}</style>
    </div>
  )
}
