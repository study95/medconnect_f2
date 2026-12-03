import { TableSkeleton } from '../../../components/common/Skeletons'
import { useState, useEffect, useCallback } from 'react'
import { getSubscriptionHistory } from '../../../api/subscriptionApi'
import axiosInstance from '../../../api/axiosInstance'
import { useSubscription } from '../../../context/SubscriptionContext'
import {
  ExternalLink,
  FileText,
  X,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Eye,
  Image as ImageIcon,
  Copy,
  Check,
  Calendar,
  CreditCard,
  ShieldCheck,
  Receipt,
  UserCheck,
  Smartphone,
  Building2,
  RefreshCw,
} from 'lucide-react'

const statusColors = {
  active: { bg: '#D1FAE5', color: '#065F46', border: '#A7F3D0' },
  under_review: { bg: '#FEF3C7', color: '#92400E', border: '#FDE68A' },
  pending: { bg: '#FEF3C7', color: '#92400E', border: '#FDE68A' },
  trialing: { bg: '#DBEAFE', color: '#1E40AF', border: '#BFDBFE' },
  rejected: { bg: '#FEE2E2', color: '#991B1B', border: '#FECACA' },
  failed: { bg: '#FEE2E2', color: '#991B1B', border: '#FECACA' },
  expired: { bg: '#FEE2E2', color: '#991B1B', border: '#FECACA' },
  cancelled: { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' },
  canceled: { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' },
}

const paymentStatusColors = {
  verified: { bg: '#D1FAE5', color: '#065F46', border: '#A7F3D0' },
  pending: { bg: '#FEF3C7', color: '#92400E', border: '#FDE68A' },
  rejected: { bg: '#FEE2E2', color: '#991B1B', border: '#FECACA' },
  failed: { bg: '#FEE2E2', color: '#991B1B', border: '#FECACA' },
}

const getStatusLabel = (status) => {
  const map = {
    active: 'সক্রিয়',
    under_review: 'পর্যালোচনায়',
    pending: 'অপেক্ষমাণ',
    trialing: 'ট্রায়ালে',
    rejected: 'প্রত্যাখ্যাত',
    failed: 'ব্যর্থ',
    expired: 'মেয়াদোত্তীর্ণ',
    cancelled: 'বাতিল',
    canceled: 'বাতিল',
  }
  return map[status] || status
}

const getPaymentStatusLabel = (status) => {
  const map = {
    verified: 'অনুমোদিত',
    pending: 'অপেক্ষমাণ',
    rejected: 'প্রত্যাখ্যাত',
    failed: 'ব্যর্থ',
  }
  return map[status] || status
}

export default function SubscriptionHistoryPage() {
  const { refreshSubscription } = useSubscription()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [slipBlobUrl, setSlipBlobUrl] = useState(null)
  const [slipLoading, setSlipLoading] = useState(false)
  const [copiedRef, setCopiedRef] = useState(false)

  const loadHistory = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true)
    try {
      const res = await getSubscriptionHistory()
      const raw = res.data?.data
      const list = Array.isArray(raw) ? raw : (raw?.data || [])
      setItems(list)
      if (isManualRefresh && typeof refreshSubscription === 'function') {
        refreshSubscription()
      }
    } catch { }
    finally {
      setLoading(false)
      if (isManualRefresh) setRefreshing(false)
    }
  }, [refreshSubscription])

  useEffect(() => { loadHistory(false) }, [loadHistory])

  useEffect(() => {
    let activeBlobUrl = null
    let cancelled = false

    if (slipBlobUrl) {
      URL.revokeObjectURL(slipBlobUrl)
      setSlipBlobUrl(null)
    }
    setCopiedRef(false)

    if (selectedRecord?.has_slip && (selectedRecord.transaction_id || selectedRecord.slip_url)) {
      setSlipLoading(true)
      const targetUrl = selectedRecord.transaction_id
        ? `/billing/manual-payment/${selectedRecord.transaction_id}/slip`
        : selectedRecord.slip_url
      axiosInstance.get(targetUrl, { responseType: 'blob' })
        .then(res => {
          if (cancelled) return
          activeBlobUrl = URL.createObjectURL(res.data)
          setSlipBlobUrl(activeBlobUrl)
        })
        .catch(() => {
          if (!cancelled) setSlipBlobUrl(null)
        })
        .finally(() => {
          if (!cancelled) setSlipLoading(false)
        })
    } else {
      setSlipLoading(false)
    }

    return () => {
      cancelled = true
      if (activeBlobUrl) {
        URL.revokeObjectURL(activeBlobUrl)
      }
    }
  }, [selectedRecord])

  const handleCopyReference = (refText) => {
    if (!refText || refText === 'N/A') return
    navigator.clipboard?.writeText(refText).then(() => {
      setCopiedRef(true)
      setTimeout(() => setCopiedRef(false), 1800)
    })
  }

  const pendingItem = items.find(
    i => i.status === 'under_review' || i.status === 'pending' || i.payment_status === 'pending'
  )

  // Auto-refresh quietly when returning to this tab while a payment is pending review
  useEffect(() => {
    if (!pendingItem) return
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadHistory(true)
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [pendingItem, loadHistory])

  const selectedSc = selectedRecord ? (statusColors[selectedRecord.status] || statusColors.cancelled) : null
  const selectedPc = selectedRecord ? (paymentStatusColors[selectedRecord.payment_status] || paymentStatusColors.pending) : null

  return (
    <div>
      <style>{`
        .sub-view-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 14px;
          border-radius: 9px;
          font-size: 12px;
          font-weight: 700;
          color: #047857;
          background: linear-gradient(180deg, #ECFDF5 0%, #D1FAE5 100%);
          border: 1px solid #A7F3D0;
          cursor: pointer;
          transition: all 0.18s ease;
          box-shadow: 0 1px 2px rgba(4, 120, 87, 0.08);
          white-space: nowrap;
        }
        .sub-view-btn:hover {
          background: linear-gradient(135deg, #059669 0%, #047857 100%);
          color: #ffffff;
          border-color: #059669;
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(5, 150, 105, 0.28);
        }
        .sub-view-btn:active {
          transform: translateY(0);
        }
        .sub-refresh-btn {
          width: 38px;
          height: 38px;
          border-radius: 10px;
          border: 1px solid #E2E8F0;
          background: #FFFFFF;
          color: #475569;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.18s ease;
          box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
        }
        .sub-refresh-btn:hover:not(:disabled) {
          background: #ECFDF5;
          border-color: #A7F3D0;
          color: #059669;
          transform: translateY(-1px);
          box-shadow: 0 4px 10px rgba(5, 150, 105, 0.14);
        }
        .sub-refresh-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }
        @keyframes subSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .sub-spin {
          animation: subSpin 0.8s linear infinite;
        }
        .sub-modal-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 14px;
        }
        @media (max-width: 600px) {
          .sub-modal-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="admin-page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
        <div>
          <h2 className="admin-page-title">📋 সাবস্ক্রিপশন ও লেনদেনের ইতিহাস</h2>
          <p className="admin-page-subtitle">{items.length}টি সাবস্ক্রিপশন ও লেনদেনের রেকর্ড</p>
        </div>
        <button
          type="button"
          onClick={() => loadHistory(true)}
          disabled={refreshing || loading}
          className="sub-refresh-btn"
          title="তথ্য রিফ্রেশ করুন"
          aria-label="তথ্য রিফ্রেশ করুন"
        >
          <RefreshCw size={17} className={refreshing ? 'sub-spin' : ''} />
        </button>
      </div>

      {pendingItem && (
        <div
          style={{
            background: '#fffbeb',
            border: '1px solid #fef3c7',
            borderLeft: '4px solid #f59e0b',
            borderRadius: '12px',
            padding: '16px 20px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: '#fef3c7',
                color: '#d97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Clock size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 800, color: '#92400e', fontSize: '14.5px' }}>
                পেমেন্ট ভেরিফিকেশন অ্যাডমিন পর্যালোচনায় রয়েছে
              </div>
              <div style={{ fontSize: '13px', color: '#b45309', marginTop: '2px' }}>
                <strong>{pendingItem.package?.name || pendingItem.plan_name}</strong>-এর জন্য আপনার প্যাকেজ অনুরোধ (রেফারেন্স: {pendingItem.payment_reference}, পরিমাণ: ৳{Math.round(pendingItem.final_price || pendingItem.amount || 0)}) যাচাই করা হচ্ছে। অ্যাডমিন অনুমোদন সম্পন্ন হলে সকল ফিচার উন্মুক্ত হবে।
              </div>
            </div>
          </div>
          <span
            style={{
              padding: '6px 14px',
              borderRadius: '9999px',
              background: '#fde68a',
              color: '#854d0e',
              fontSize: '11px',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            অ্যাডমিন অনুমোদনের অপেক্ষায়
          </span>
        </div>
      )}

      <div className="admin-card">
        {loading ? (
          <div style={{ padding: '16px' }}><TableSkeleton rows={5} columns={5} /></div>
        ) : items.length === 0 ? (
          <div className="admin-empty">
            <div className="admin-empty-icon">📋</div>
            <h4>কোনো সাবস্ক্রিপশন রেকর্ড নেই</h4>
            <p>আপনি এখনও কোনো সাবস্ক্রিপশন গ্রহণ করেননি।</p>
          </div>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>প্ল্যান / প্যাকেজ</th>
                  <th>মেয়াদকাল</th>
                  <th>পরিমাণ</th>
                  <th>পেমেন্ট রেফারেন্স</th>
                  <th>মাধ্যম</th>
                  <th>অবস্থা</th>
                  <th>পেমেন্ট স্ট্যাটাস</th>
                  <th style={{ textAlign: 'right' }}>প্রমাণপত্র</th>
                </tr>
              </thead>
              <tbody>
                {items.map((sub, idx) => {
                  const sc = statusColors[sub.status] || statusColors.cancelled
                  const pc = paymentStatusColors[sub.payment_status] || paymentStatusColors.pending
                  return (
                    <tr key={sub.id || idx}>
                      <td style={{ color: '#94A3B8', fontWeight: 600 }}>#{idx + 1}</td>
                      <td style={{ fontWeight: 700 }}>
                        {sub.package?.name || sub.plan_name || 'প্র্যাকটিস প্ল্যান'}
                        {sub.is_trial && <span style={{ color: '#D97706', fontSize: 11, marginLeft: 6 }}>(ট্রায়াল)</span>}
                      </td>
                      <td style={{ fontSize: 13, color: '#64748B' }}>
                        {sub.start_date
                          ? `${sub.start_date.slice(0, 10)} → ${sub.end_date?.slice(0, 10) || 'সক্রিয়'}`
                          : (sub.status === 'under_review' ? 'অনুমোদনের অপেক্ষায়' : '—')}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--admin-text)' }}>৳{Math.round(sub.final_price || sub.amount || 0)}</div>
                        {sub.discount_applied > 0 && (
                          <div style={{ fontSize: 11, color: '#10B981' }}>-৳{Math.round(sub.discount_applied)} ছাড়</div>
                        )}
                      </td>
                      <td style={{ fontSize: 13, fontFamily: 'monospace', fontWeight: 600, color: '#64748B' }}>
                        {sub.payment_reference || '—'}
                      </td>
                      <td style={{ fontSize: 12, textTransform: 'uppercase', fontWeight: 600 }}>
                        {sub.payment_method?.replace('_', ' ')}
                      </td>
                      <td>
                        <span style={{
                          background: sc.bg, color: sc.color,
                          padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700, textTransform: 'uppercase'
                        }}>{getStatusLabel(sub.status)}</span>
                      </td>
                      <td>
                        <span style={{
                          background: pc.bg, color: pc.color,
                          padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700, textTransform: 'uppercase'
                        }}>{getPaymentStatusLabel(sub.payment_status)}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedRecord(sub)}
                          className="sub-view-btn"
                          title="পেমেন্টের প্রমাণ ও সম্পূর্ণ বিবরণ দেখুন"
                        >
                          <Eye size={14} />
                          <span>বিবরণ দেখুন</span>
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ─── PREMIUM PAYMENT & LIFECYCLE EVIDENCE MODAL ─── */}
      {selectedRecord && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.62)',
            backdropFilter: 'blur(4px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={() => setSelectedRecord(null)}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '18px',
              maxWidth: '640px',
              width: '100%',
              boxShadow: '0 25px 60px -12px rgba(15, 23, 42, 0.32)',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              border: '1px solid #E2E8F0',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '18px 22px',
                background: 'linear-gradient(135deg, #F0FDF4 0%, #ECFEFF 100%)',
                borderBottom: '1px solid #D1FAE5',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '12px',
                    background: 'linear-gradient(135deg, #059669 0%, #0284C7 100%)',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                    flexShrink: 0,
                  }}
                >
                  <Receipt size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: '#0F172A' }}>
                    পেমেন্ট ও লাইফসাইকেল প্রমাণপত্র
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '3px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '12px', color: '#475569' }}>
                      রেফারেন্স:{' '}
                      <strong style={{ fontFamily: 'monospace', color: '#0F172A' }}>
                        {selectedRecord.payment_reference || 'প্রযোজ্য নয়'}
                      </strong>
                    </span>
                    {selectedRecord.payment_reference && selectedRecord.payment_reference !== 'N/A' && (
                      <button
                        type="button"
                        onClick={() => handleCopyReference(selectedRecord.payment_reference)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '2px 7px',
                          borderRadius: '6px',
                          border: '1px solid #CBD5E1',
                          background: '#ffffff',
                          color: copiedRef ? '#059669' : '#475569',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {copiedRef ? <Check size={11} /> : <Copy size={11} />}
                        {copiedRef ? 'কপি হয়েছে' : 'কপি'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '10px',
                  background: '#ffffff',
                  border: '1px solid #E2E8F0',
                  cursor: 'pointer',
                  color: '#64748B',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
                title="বন্ধ করুন"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Modal Body */}
            <div style={{ padding: '20px 22px', overflowY: 'auto', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Hero Summary Banner */}
              <div
                style={{
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: '14px',
                  padding: '16px 18px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px',
                  flexShrink: 0,
                }}
              >
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    নির্বাচিত প্যাকেজ
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '3px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '18px', fontWeight: 900, color: '#0F172A' }}>
                      {selectedRecord.package?.name || selectedRecord.plan_name || 'প্র্যাকটিস প্ল্যান'}
                    </span>
                    {selectedRecord.is_trial && (
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '999px',
                          background: '#FEF3C7',
                          color: '#B45309',
                          fontSize: '11px',
                          fontWeight: 700,
                        }}
                      >
                        ট্রায়াল পিরিয়ড
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', fontSize: '12px', color: '#475569' }}>
                    <Calendar size={13} color="#0284C7" />
                    <span>
                      মেয়াদ:{' '}
                      <strong>
                        {selectedRecord.start_date
                          ? `${selectedRecord.start_date.slice(0, 10)} → ${selectedRecord.end_date?.slice(0, 10) || 'সক্রিয়'}`
                          : (selectedRecord.status === 'under_review' ? 'অনুমোদনের পর থেকে শুরু হবে' : 'প্রযোজ্য নয়')}
                      </strong>
                    </span>
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '24px', fontWeight: 900, color: '#059669', lineHeight: 1.1 }}>
                    ৳{Number(selectedRecord.final_price || selectedRecord.amount || 0).toLocaleString()}
                  </div>
                  {Number(selectedRecord.discount_applied || 0) > 0 && (
                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#0284C7', marginTop: '2px' }}>
                      ডিসকাউন্ট ছাড়: -৳{Number(selectedRecord.discount_applied).toLocaleString()}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', marginTop: '8px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        background: selectedSc.bg,
                        color: selectedSc.color,
                        border: `1px solid ${selectedSc.border}`,
                        padding: '3px 9px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 700,
                      }}
                    >
                      অবস্থা: {getStatusLabel(selectedRecord.status)}
                    </span>
                    <span
                      style={{
                        background: selectedPc.bg,
                        color: selectedPc.color,
                        border: `1px solid ${selectedPc.border}`,
                        padding: '3px 9px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 700,
                      }}
                    >
                      পেমেন্ট: {getPaymentStatusLabel(selectedRecord.payment_status || 'pending')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Two-Column Structured Information Cards */}
              <div className="sub-modal-grid" style={{ flexShrink: 0 }}>
                {/* Payment Info Card */}
                <div
                  style={{
                    border: '1px solid #E2E8F0',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    background: '#FFFFFF',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px', fontWeight: 800, color: '#0F172A', marginBottom: '12px', paddingBottom: '8px', borderBottom: '1px solid #F1F5F9' }}>
                    <CreditCard size={15} color="#0284C7" />
                    পেমেন্টের তথ্য
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', fontSize: '12.5px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ color: '#64748B' }}>পেমেন্ট মাধ্যম</span>
                      <strong style={{ color: '#0F172A', textTransform: 'uppercase', textAlign: 'right' }}>
                        {selectedRecord.payment_method?.replace('_', ' ') || 'প্রযোজ্য নয়'}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ color: '#64748B' }}>ইনভয়েস নম্বর</span>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#334155', textAlign: 'right' }}>
                        {selectedRecord.invoice_number || '—'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ color: '#64748B', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Smartphone size={12} /> প্রেরকের একাউন্ট
                      </span>
                      <span style={{ fontWeight: 600, color: '#0F172A', textAlign: 'right' }}>
                        {selectedRecord.sender_number || 'প্রযোজ্য নয়'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ color: '#64748B', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Building2 size={12} /> প্রাপক একাউন্ট
                      </span>
                      <span style={{ fontWeight: 600, color: '#0F172A', textAlign: 'right' }}>
                        {selectedRecord.receiver_number || 'কর্পোরেট মার্চেন্ট'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Verification & Lifecycle Card */}
                <div
                  style={{
                    border: '1px solid #E2E8F0',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    background: '#FFFFFF',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px', fontWeight: 800, color: '#0F172A', marginBottom: '12px', paddingBottom: '8px', borderBottom: '1px solid #F1F5F9' }}>
                    <ShieldCheck size={15} color="#059669" />
                    ভেরিফিকেশন ও অডিট
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', fontSize: '12.5px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ color: '#64748B' }}>জমা দেওয়ার সময়</span>
                      <span style={{ fontWeight: 600, color: '#0F172A', textAlign: 'right' }}>
                        {selectedRecord.created_at ? new Date(selectedRecord.created_at).toLocaleString('bn-BD') : 'প্রযোজ্য নয়'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ color: '#64748B', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <UserCheck size={12} /> যাচাইকারী
                      </span>
                      <span style={{ fontWeight: 600, color: '#0F172A', textAlign: 'right' }}>
                        {selectedRecord.approved_by || 'পর্যালোচনার অপেক্ষায়'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ color: '#64748B' }}>যাচাইয়ের সময়</span>
                      <span style={{ fontWeight: 600, color: '#0F172A', textAlign: 'right' }}>
                        {selectedRecord.approved_at ? new Date(selectedRecord.approved_at).toLocaleString('bn-BD') : '—'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ color: '#64748B' }}>ট্রানজ্যাকশন আইডি</span>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#475569', textAlign: 'right' }}>
                        {selectedRecord.transaction_id ? `#TX-${selectedRecord.transaction_id}` : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Admin Audit Note */}
              {selectedRecord.audit_note && (
                <div
                  style={{
                    padding: '12px 14px',
                    background: '#FFFBEB',
                    borderRadius: '10px',
                    border: '1px solid #FDE68A',
                    display: 'flex',
                    gap: '10px',
                    alignItems: 'flex-start',
                  }}
                >
                  <AlertTriangle size={16} color="#D97706" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#92400E', marginBottom: '2px' }}>
                      অ্যাডমিন অডিট নোট
                    </div>
                    <div style={{ fontSize: '12.5px', color: '#78350F', lineHeight: 1.5 }}>{selectedRecord.audit_note}</div>
                  </div>
                </div>
              )}

              {/* Payment Slip Preview */}
              {(selectedRecord.has_slip || slipBlobUrl || slipLoading) && (
                <div
                  style={{
                    border: '1px solid #E2E8F0',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    background: '#F8FAFC',
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      padding: '10px 14px',
                      borderBottom: '1px solid #E2E8F0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 800, color: '#334155' }}>
                      <ImageIcon size={14} color="#059669" />
                      আপলোডকৃত পেমেন্ট স্লিপ
                    </span>
                    {slipBlobUrl && (
                      <a
                        href={slipBlobUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          color: '#0284C7',
                          textDecoration: 'none',
                        }}
                      >
                        <ExternalLink size={12} /> বড় করে দেখুন
                      </a>
                    )}
                  </div>
                  {slipLoading ? (
                    <div style={{ padding: '24px', textAlign: 'center', fontSize: '12.5px', color: '#64748B' }}>
                      পেমেন্ট স্লিপ লোড হচ্ছে...
                    </div>
                  ) : slipBlobUrl ? (
                    <div style={{ padding: '12px', background: '#0F172A', textAlign: 'center' }}>
                      <img
                        src={slipBlobUrl}
                        alt="Payment Proof Slip"
                        style={{
                          width: '100%',
                          height: 'auto',
                          objectFit: 'contain',
                          margin: '0 auto',
                          display: 'block',
                          borderRadius: '8px',
                        }}
                      />
                    </div>
                  ) : (
                    <div style={{ padding: '18px', textAlign: 'center', fontSize: '12px', color: '#94A3B8' }}>
                      পেমেন্ট স্লিপটি প্রদর্শন করা সম্ভব হয়নি।
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Sticky Footer */}
            <div
              style={{
                padding: '14px 22px',
                borderTop: '1px solid #F1F5F9',
                background: '#F8FAFC',
                display: 'flex',
                justifyContent: 'flex-end',
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                style={{
                  padding: '9px 20px',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  color: '#0F172A',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
