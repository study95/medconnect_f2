import { useState, useEffect, useMemo } from 'react'
import {
  Building2, Search, Filter, Phone, MapPin, 
  Clock, ShieldAlert, CheckCircle2, AlertTriangle, Trash2, 
  RefreshCw, ChevronLeft, ChevronRight, ExternalLink,
  Store, ShieldCheck, X, FileText, Eye, CheckCircle, AlertCircle
} from 'lucide-react'
import { getAdminPharmacyDocumentBlob } from '../../api/pharmacyApi'
import {
  useAdminPharmacies,
  useAdminPharmacyStats,
  useAllDistrictsFilterOptions,
  useVerifyAdminPharmacy,
  useRejectAdminPharmacy,
  useDeleteAdminPharmacy,
} from '../../features/directories/useAdminDirectoryQueries'
import useDebounce from '../../hooks/useDebounce'
import { useAuth } from '../../context/AuthContext'
import ListToolbar from '../../components/admin/ListToolbar'
import TableFooter from '../../components/admin/TableFooter'
import EmptyState from '../../components/common/EmptyState'
import { TableSkeleton } from '../../components/common/Skeletons'
import DeleteModal from '../../components/admin/DeleteModal'
import { Modal, Spinner } from 'react-bootstrap'

const enToBn = { '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪', '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯' }
const toBn = (str) => str !== null && str !== undefined && str !== '' ? String(str).replace(/\d/g, d => enToBn[d] || d) : ''

export default function AdminPharmaciesPage() {
  const { user } = useAuth()

  // Filters & Pagination
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 250)
  const [statusFilter, setStatusFilter] = useState('all') // 'all', 'pending', 'active', 'rejected'
  const [districtFilter, setDistrictFilter] = useState('')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(15)

  // Action Modals State
  const [verifyTarget, setVerifyTarget] = useState(null)

  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [rejectError, setRejectError] = useState('')

  const [deleteTarget, setDeleteTarget] = useState(null)

  // Document Inspection Viewer Modal
  const [docViewer, setDocViewer] = useState(null) // { pharmacyId, pharmacyName, docType, title }
  const [docBlob, setDocBlob] = useState(null) // { url, type }
  const [docLoading, setDocLoading] = useState(false)
  const [docError, setDocError] = useState(null)

  // Cached Districts filter options
  const { districts } = useAllDistrictsFilterOptions()

  const queryParams = useMemo(() => ({
    page,
    per_page: perPage,
    search: debouncedSearch.trim() || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    district_id: districtFilter || undefined,
  }), [page, perPage, debouncedSearch, statusFilter, districtFilter])

  const {
    pharmacies,
    pagination,
    isLoading: loading,
    isFetching,
    refetch: fetchPharmacies,
  } = useAdminPharmacies(queryParams)

  const {
    stats,
    isLoading: statsLoading,
    refetch: fetchStats,
  } = useAdminPharmacyStats()

  const verifyMutation = useVerifyAdminPharmacy()
  const rejectMutation = useRejectAdminPharmacy()
  const deleteMutation = useDeleteAdminPharmacy()

  const verifying = verifyMutation.isPending
  const rejecting = rejectMutation.isPending
  const deleting = deleteMutation.isPending

  // Fetch private document safely as authenticated Blob
  useEffect(() => {
    let activeUrl = null
    let cancelled = false

    if (docViewer) {
      setDocLoading(true)
      setDocError(null)
      setDocBlob(null)

      getAdminPharmacyDocumentBlob(docViewer.pharmacyId, docViewer.docType)
        .then(res => {
          if (cancelled) return
          const type = res.data?.type || res.headers['content-type'] || 'image/webp'
          activeUrl = URL.createObjectURL(res.data)
          setDocBlob({ url: activeUrl, type })
        })
        .catch(err => {
          if (cancelled) return
          console.error('Failed to load pharmacy document', err)
          setDocError('ডকুমেন্ট ফাইলটি লোড করা সম্ভব হয়নি বা সার্ভারে ফাইলটি পাওয়া যায়নি।')
        })
        .finally(() => {
          if (!cancelled) setDocLoading(false)
        })
    } else {
      setDocBlob(null)
      setDocLoading(false)
      setDocError(null)
    }

    return () => {
      cancelled = true
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl)
      }
    }
  }, [docViewer])

  const handleCloseDocViewer = () => {
    if (docBlob?.url) {
      URL.revokeObjectURL(docBlob.url)
    }
    setDocBlob(null)
    setDocViewer(null)
    setDocError(null)
  }

  // Handle Verify Pharmacy
  const confirmVerify = async () => {
    if (!verifyTarget) return
    try {
      const res = await verifyMutation.mutateAsync(verifyTarget.id)
      if (res.data?.success) {
        setVerifyTarget(null)
      }
    } catch {}
  }

  // Handle Reject Pharmacy
  const confirmReject = async () => {
    if (!rejectTarget) return
    if (!rejectionReason.trim()) {
      setRejectError('বাতিল বা সংশোধনের কারণ উল্লেখ করুন।')
      return
    }
    setRejectError('')
    try {
      const res = await rejectMutation.mutateAsync({
        id: rejectTarget.id,
        data: { reason: rejectionReason.trim() },
      })
      if (res.data?.success) {
        setRejectTarget(null)
        setRejectionReason('')
      }
    } catch (err) {
      setRejectError(err.response?.data?.message || 'বাতিলকরণ ব্যর্থ হয়েছে।')
    }
  }

  // Handle Delete Pharmacy
  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      const res = await deleteMutation.mutateAsync(deleteTarget.id)
      if (res.data?.success) {
        setDeleteTarget(null)
      }
    } catch {}
  }

  return (
    <div className="admin-page-container ph-page-container">
      <style>{`
        .ph-mobile-list { display: none; }

        @media (max-width: 640px) {
          .ph-page-container { padding: 0 !important; }

          /* 2-col KPI grid + full-width compact 5th card */
          .admin-content .ph-page-container .ph-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 10px !important;
            margin-bottom: 14px !important;
          }
          .ph-kpi-grid .admin-stat-card {
            padding: 12px 13px !important;
            border-radius: 12px !important;
          }
          .ph-kpi-grid .ph-kpi-label {
            font-size: 10.5px !important;
            letter-spacing: 0.02em !important;
            line-height: 1.3 !important;
          }
          .ph-kpi-grid .ph-kpi-val {
            font-size: 20px !important;
            margin-top: 4px !important;
          }
          .ph-kpi-grid .ph-kpi-card-wide {
            grid-column: 1 / -1 !important;
            display: flex !important;
            align-items: center !important;
            justify-content: space-between !important;
            padding: 11px 14px !important;
          }
          .ph-kpi-grid .ph-kpi-card-wide .ph-kpi-val {
            margin-top: 0 !important;
            font-size: 19px !important;
          }

          /* Toolbar & 2x2 Status Tabs */
          .ph-toolbar-card {
            padding: 12px !important;
            border-radius: 14px !important;
            margin-bottom: 14px !important;
          }
          .ph-toolbar-inner {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 10px !important;
          }
          .admin-content .ph-page-container .ph-status-tabs {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 5px !important;
            width: 100% !important;
            padding: 4px !important;
            border-radius: 11px !important;
          }
          .ph-status-tabs button {
            padding: 7px 8px !important;
            font-size: 11.5px !important;
            text-align: center !important;
            white-space: nowrap !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
          }
          .ph-filter-controls {
            display: flex !important;
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 8px !important;
            width: 100% !important;
          }
          .ph-search-wrap {
            width: 100% !important;
          }
          .ph-search-wrap input {
            height: 38px !important;
            font-size: 12.5px !important;
          }
          .ph-district-row {
            display: flex !important;
            align-items: center !important;
            gap: 8px !important;
            width: 100% !important;
          }
          .ph-district-select {
            flex: 1 1 auto !important;
            width: auto !important;
            min-width: 0 !important;
            height: 38px !important;
            font-size: 12.5px !important;
          }
          .ph-refresh-btn {
            height: 38px !important;
            width: 38px !important;
            padding: 0 !important;
            flex-shrink: 0 !important;
          }

          /* Swap desktop table for native mobile cards */
          .ph-table-card {
            border-radius: 14px !important;
          }
          .ph-table-wrap { display: none !important; }
          .ph-mobile-list {
            display: flex;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
          }
          .ph-mobile-card {
            background: #FFFFFF;
            border: 1px solid #E2E8F0;
            border-left-width: 4px;
            border-radius: 12px;
            padding: 12px;
            box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          }
          .ph-card-head {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
          }
          .ph-card-identity {
            display: flex;
            align-items: flex-start;
            gap: 10px;
            min-width: 0;
            flex: 1;
          }
          .ph-card-avatar {
            width: 38px;
            height: 38px;
            border-radius: 10px;
            background: #ECFDF5;
            color: #059669;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 800;
            font-size: 15px;
            flex-shrink: 0;
          }
          .ph-card-title {
            font-size: 13.5px;
            font-weight: 800;
            color: #0F172A;
            line-height: 1.3;
            display: flex;
            align-items: center;
            gap: 5px;
            flex-wrap: wrap;
            word-break: break-word;
          }
          .ph-card-owner {
            font-size: 11.5px;
            color: #64748B;
            margin-top: 2px;
            line-height: 1.35;
          }
          .ph-card-chips {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
            margin-top: 10px;
          }
          .ph-chip {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 11px;
            font-weight: 600;
            padding: 3px 8px;
            border-radius: 7px;
            background: #F8FAFC;
            border: 1px solid #E2E8F0;
            color: #334155;
            text-decoration: none;
            max-width: 100%;
          }
          .ph-card-addr {
            margin-top: 8px;
            padding: 7px 9px;
            border-radius: 8px;
            background: #F8FAFC;
            border: 1px solid #F1F5F9;
            display: flex;
            align-items: flex-start;
            gap: 6px;
            font-size: 11.5px;
            color: #334155;
            line-height: 1.4;
          }
          .ph-docs-box {
            margin-top: 9px;
            padding: 8px 9px;
            border-radius: 9px;
            background: #F8FAFC;
            border: 1px solid #E2E8F0;
          }
          .ph-docs-title {
            font-size: 10.5px;
            font-weight: 800;
            color: #64748B;
            text-transform: uppercase;
            letter-spacing: 0.03em;
            margin-bottom: 6px;
            display: flex;
            align-items: center;
            gap: 5px;
          }
          .admin-content .ph-page-container .ph-docs-grid {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 6px !important;
          }
          .ph-doc-pill {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 4px;
            padding: 5px 8px;
            border-radius: 7px;
            font-size: 11px;
            font-weight: 700;
            border: 1px solid #CBD5E1;
            background: #FFFFFF;
            color: #0F172A;
            cursor: pointer;
            width: 100%;
            min-width: 0;
          }
          .ph-doc-pill-primary {
            border-color: #BFDBFE;
            background: #EFF6FF;
            color: #1D4ED8;
          }
          .ph-doc-pill-info {
            border-color: #BAE6FD;
            background: #F0F9FF;
            color: #0369A1;
          }
          .ph-doc-pill-missing {
            border-color: #FECACA;
            background: #FEF2F2;
            color: #B91C1C;
            cursor: default;
          }
          .ph-card-footer {
            display: flex;
            align-items: center;
            gap: 6px;
            margin-top: 10px;
            padding-top: 9px;
            border-top: 1px solid #F1F5F9;
          }
          .ph-card-footer .ph-act-main {
            flex: 1 1 auto;
            justify-content: center;
            white-space: nowrap;
            padding: 7px 10px !important;
            font-size: 12px !important;
          }
          .ph-card-footer .ph-act-del {
            width: 34px;
            height: 34px;
            padding: 0 !important;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }

          /* Modals mobile polish */
          .ph-doc-modal .modal-header {
            padding: 12px 14px !important;
            flex-wrap: wrap !important;
            gap: 8px !important;
            align-items: flex-start !important;
          }
          .ph-doc-modal .ph-doc-modal-title {
            font-size: 14.5px !important;
            line-height: 1.3 !important;
          }
          .ph-doc-modal .ph-doc-modal-sub {
            font-size: 11.5px !important;
          }
          .ph-doc-modal .ph-doc-open-btn {
            margin-right: 0 !important;
            font-size: 11.5px !important;
            padding: 5px 10px !important;
            width: 100%;
            justify-content: center;
            order: 3;
          }
          .ph-doc-modal .modal-body {
            min-height: 280px !important;
          }
          .ph-doc-modal iframe {
            height: 58vh !important;
          }
          .ph-doc-modal .modal-footer {
            padding: 10px 14px !important;
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 8px !important;
          }
          .ph-doc-modal .modal-footer button {
            width: 100%;
          }
          .ph-verify-modal .modal-body {
            padding: 20px 16px !important;
          }
          .ph-verify-modal .ph-verify-actions button {
            padding: 9px 10px !important;
            font-size: 12.5px !important;
            white-space: nowrap !important;
          }
          .ph-reject-modal .modal-header {
            padding: 12px 14px !important;
          }
          .ph-reject-modal .modal-header h5 {
            font-size: 14.5px !important;
          }
          .ph-reject-modal .modal-body {
            padding: 14px !important;
          }
          .ph-reject-modal .modal-footer {
            padding: 10px 14px !important;
            display: flex !important;
            flex-wrap: nowrap !important;
            gap: 8px !important;
          }
          .ph-reject-modal .modal-footer button {
            flex: 1 1 0 !important;
            margin: 0 !important;
            font-size: 12.5px !important;
            white-space: nowrap !important;
          }
        }
      `}</style>

      {/* ── TOP STATS BAR ── */}
      <div className="ph-kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, marginBottom: 24 }}>
        <div className="admin-stat-card" style={{ background: '#FFFFFF', padding: '16px 20px', borderRadius: 16, border: '1.5px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div className="ph-kpi-label" style={{ fontSize: 12, color: '#64748B', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>সর্বমোট ফার্মেসি</div>
          <div className="ph-kpi-val" style={{ fontSize: 24, fontWeight: 900, color: '#0F172A', marginTop: 4 }}>
            {statsLoading ? <Spinner animation="border" size="sm" /> : toBn(stats.total)}
          </div>
        </div>

        <div className="admin-stat-card" style={{ background: '#FFFBEB', padding: '16px 20px', borderRadius: 16, border: '1.5px solid #FDE68A', boxShadow: '0 2px 6px rgba(217, 119, 6, 0.05)' }}>
          <div className="ph-kpi-label" style={{ fontSize: 12, color: '#B45309', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>অপেক্ষমাণ (Pending)</div>
          <div className="ph-kpi-val" style={{ fontSize: 24, fontWeight: 900, color: '#D97706', marginTop: 4 }}>
            {statsLoading ? <Spinner animation="border" size="sm" /> : toBn(stats.pending)}
          </div>
        </div>

        <div className="admin-stat-card" style={{ background: '#ECFDF5', padding: '16px 20px', borderRadius: 16, border: '1.5px solid #A7F3D0', boxShadow: '0 2px 6px rgba(5, 150, 105, 0.05)' }}>
          <div className="ph-kpi-label" style={{ fontSize: 12, color: '#065F46', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>যাচাইকৃত (Verified)</div>
          <div className="ph-kpi-val" style={{ fontSize: 24, fontWeight: 900, color: '#059669', marginTop: 4 }}>
            {statsLoading ? <Spinner animation="border" size="sm" /> : toBn(stats.verified)}
          </div>
        </div>

        <div className="admin-stat-card" style={{ background: '#FEF2F2', padding: '16px 20px', borderRadius: 16, border: '1.5px solid #FECACA', boxShadow: '0 2px 6px rgba(220, 38, 38, 0.05)' }}>
          <div className="ph-kpi-label" style={{ fontSize: 12, color: '#991B1B', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>বাতিলকৃত (Rejected)</div>
          <div className="ph-kpi-val" style={{ fontSize: 24, fontWeight: 900, color: '#DC2626', marginTop: 4 }}>
            {statsLoading ? <Spinner animation="border" size="sm" /> : toBn(stats.rejected)}
          </div>
        </div>

        <div className="admin-stat-card ph-kpi-card-wide" style={{ background: '#EFF6FF', padding: '16px 20px', borderRadius: 16, border: '1.5px solid #BFDBFE', boxShadow: '0 2px 6px rgba(37, 99, 235, 0.05)' }}>
          <div className="ph-kpi-label" style={{ fontSize: 12, color: '#1E40AF', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>২৪ ঘণ্টা জরুরি</div>
          <div className="ph-kpi-val" style={{ fontSize: 24, fontWeight: 900, color: '#2563EB', marginTop: 4 }}>
            {statsLoading ? <Spinner animation="border" size="sm" /> : toBn(stats.open_24h)}
          </div>
        </div>
      </div>

      {/* ── TOOLBAR & FILTERS ── */}
      <div className="ph-toolbar-card" style={{ background: '#FFFFFF', padding: '18px 20px', borderRadius: 16, border: '1.5px solid #E2E8F0', marginBottom: 20 }}>
        <div className="ph-toolbar-inner" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 }}>
          {/* Status Tabs */}
          <div className="ph-status-tabs" style={{ display: 'flex', gap: 6, background: '#F1F5F9', padding: 4, borderRadius: 12 }}>
            {[
              { id: 'all', label: 'সবগুলো' },
              { id: 'pending', label: 'অপেক্ষমাণ' },
              { id: 'active', label: 'সক্রিয় ও ভেরিফাইড' },
              { id: 'rejected', label: 'বাতিলকৃত' },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => { setStatusFilter(tab.id); setPage(1) }}
                style={{
                  padding: '7px 16px',
                  borderRadius: 9,
                  border: 'none',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: statusFilter === tab.id ? '#FFFFFF' : 'transparent',
                  color: statusFilter === tab.id ? '#0F172A' : '#64748B',
                  boxShadow: statusFilter === tab.id ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
                  transition: 'all 0.15s'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & District Filter */}
          <div className="ph-filter-controls" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div className="ph-search-wrap" style={{ position: 'relative', width: 240 }}>
              <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
              <input
                type="text"
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1) }}
                placeholder="ফার্মেসি বা লাইসেন্স খুঁজুন..."
                className="form-control"
                style={{ paddingLeft: 36, height: 40, borderRadius: 10, fontSize: 13 }}
              />
            </div>

            <div className="ph-district-row" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <select
                value={districtFilter}
                onChange={e => { setDistrictFilter(e.target.value); setPage(1) }}
                className="form-select ph-district-select"
                style={{ width: 170, height: 40, borderRadius: 10, fontSize: 13 }}
              >
                <option value="">সকল জেলা</option>
                {districts.map(d => (
                  <option key={d.id} value={d.id}>{d.bangla_name || d.name}</option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => { fetchPharmacies(); fetchStats() }}
                disabled={isFetching}
                className="btn btn-outline-secondary ph-refresh-btn"
                title="রিফ্রেশ করুন"
                style={{ height: 40, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── DATA TABLE ── */}
      <div className="ph-table-card" style={{ background: '#FFFFFF', borderRadius: 16, border: '1.5px solid #E2E8F0', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 24 }}>
            <TableSkeleton rows={6} />
          </div>
        ) : pharmacies.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center' }}>
            <EmptyState
              icon={Store}
              title="কোনো ফার্মেসির তথ্য পাওয়া যায়নি"
              description="আপনার অনুসন্ধানের সাথে মিলে এমন কোনো ফার্মেসি এই তালিকায় নেই।"
            />
          </div>
        ) : (
          <>
          <div className="table-responsive ph-table-wrap">
            <table className="table align-middle" style={{ marginBottom: 0 }}>
              <thead style={{ background: '#F8FAFC', borderBottom: '1.5px solid #E2E8F0' }}>
                <tr>
                  <th style={{ padding: '14px 18px', fontSize: 12, fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>ফার্মেসির নাম ও মালিক</th>
                  <th style={{ padding: '14px 16px', fontSize: 12, fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>যোগাযোগ</th>
                  <th style={{ padding: '14px 16px', fontSize: 12, fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>অবস্থান ও ঠিকানা</th>
                  <th style={{ padding: '14px 16px', fontSize: 12, fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>কাগজপত্র ও লাইসেন্স</th>
                  <th style={{ padding: '14px 16px', fontSize: 12, fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>স্ট্যাটাস</th>
                  <th style={{ padding: '14px 18px', fontSize: 12, fontWeight: 800, color: '#475569', textTransform: 'uppercase', textAlign: 'right' }}>অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {pharmacies.map(p => (
                  <tr key={p.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    {/* Name & Owner */}
                    <td style={{ padding: '16px 18px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{
                          width: 44, height: 44, borderRadius: 10,
                          background: '#ECFDF5', color: '#059669',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontWeight: 800, fontSize: 16, flexShrink: 0
                        }}>
                          {p.name.charAt(0)}
                        </div>
                        <div>
                          <div style={{ fontSize: 14.5, fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span>{p.name}</span>
                            {p.is_verified && <ShieldCheck size={16} color="#059669" />}
                          </div>
                          <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
                            মালিক: <strong>{p.proprietor_name}</strong>
                          </div>
                          <div style={{ fontSize: 11, color: '#0284C7', background: '#F0F9FF', padding: '2px 6px', borderRadius: 4, display: 'inline-block', marginTop: 4 }}>
                            {p.pharmacy_type === 'model_pharmacy' ? 'মডেল ফার্মেসি' : p.pharmacy_type === 'hospital_attached' ? 'হাসপাতাল সংলগ্ন' : 'খুচরা ফার্মেসি'}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Contact */}
                    <td style={{ padding: '16px' }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Phone size={13} color="#64748B" />
                        <span>{p.contact_number}</span>
                      </div>
                      {p.whatsapp_number && (
                        <div style={{ fontSize: 12, color: '#059669', marginTop: 3 }}>
                          WhatsApp: {p.whatsapp_number}
                        </div>
                      )}
                      {p.website_url && /^https?:\/\//i.test(String(p.website_url).trim()) && (
                        <div style={{ fontSize: 11.5, marginTop: 3 }}>
                          <a
                            href={String(p.website_url).trim()}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#0284C7', fontWeight: 600, textDecoration: 'none' }}
                          >
                            🌐 ওয়েবসাইট দেখুন ↗
                          </a>
                        </div>
                      )}
                      {p.is_24_hours ? (
                        <span style={{ fontSize: 11, color: '#2563EB', background: '#EFF6FF', padding: '2px 6px', borderRadius: 4, display: 'inline-block', marginTop: 4, fontWeight: 700 }}>
                          🌙 ২৪ ঘণ্টা খোলা
                        </span>
                      ) : (
                        <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 4 }}>
                          সময়: {toBn(p.opening_time?.substring(0, 5))} - {toBn(p.closing_time?.substring(0, 5))}
                        </div>
                      )}
                    </td>

                    {/* Address */}
                    <td style={{ padding: '16px' }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
                        {[p.upazila?.bangla_name, p.district?.bangla_name].filter(Boolean).join(', ')}
                      </div>
                      <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                        {p.village_or_area || p.address_line || 'ঠিকানা দেওয়া নেই'}
                      </div>
                    </td>

                    {/* Legal Documents View Buttons */}
                    <td style={{ padding: '16px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {/* Drug License */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                          <span style={{ fontSize: 11.5, color: '#334155', fontWeight: 600 }}>ড্রাগ লাইসেন্স:</span>
                          {p.drug_license_path ? (
                            <button
                              type="button"
                              onClick={() => setDocViewer({
                                pharmacyId: p.id,
                                pharmacyName: p.name,
                                docType: 'drug_license',
                                title: `ড্রাগ লাইসেন্স (${p.drug_license_number || 'ডকুমেন্ট'})`
                              })}
                              className="btn btn-sm btn-outline-primary"
                              style={{ padding: '2px 8px', fontSize: 11, borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              <Eye size={12} /> দেখুন
                            </button>
                          ) : (
                            <span style={{ fontSize: 11, color: '#DC2626' }}>নেই</span>
                          )}
                        </div>

                        {/* NID */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                          <span style={{ fontSize: 11.5, color: '#334155', fontWeight: 600 }}>NID:</span>
                          {p.nid_document_path ? (
                            <button
                              type="button"
                              onClick={() => setDocViewer({
                                pharmacyId: p.id,
                                pharmacyName: p.name,
                                docType: 'nid',
                                title: `জাতীয় পরিচয়পত্র (${p.nid_number || 'ডকুমেন্ট'})`
                              })}
                              className="btn btn-sm btn-outline-secondary"
                              style={{ padding: '2px 8px', fontSize: 11, borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              <Eye size={12} /> দেখুন
                            </button>
                          ) : (
                            <span style={{ fontSize: 11, color: '#DC2626' }}>নেই</span>
                          )}
                        </div>

                        {/* Trade License */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                          <span style={{ fontSize: 11.5, color: '#334155', fontWeight: 600 }}>ট্রেড লাইসেন্স:</span>
                          {p.trade_license_path ? (
                            <button
                              type="button"
                              onClick={() => setDocViewer({
                                pharmacyId: p.id,
                                pharmacyName: p.name,
                                docType: 'trade_license',
                                title: `ট্রেড লাইসেন্স (${p.trade_license_number || 'ডকুমেন্ট'})`
                              })}
                              className="btn btn-sm btn-outline-secondary"
                              style={{ padding: '2px 8px', fontSize: 11, borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              <Eye size={12} /> দেখুন
                            </button>
                          ) : (
                            <span style={{ fontSize: 11, color: '#DC2626' }}>নেই</span>
                          )}
                        </div>

                        {/* Pharmacist Cert */}
                        {p.pharmacist_certificate_path && (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                            <span style={{ fontSize: 11.5, color: '#334155', fontWeight: 600 }}>ফার্মাসিস্ট:</span>
                            <button
                              type="button"
                              onClick={() => setDocViewer({
                                pharmacyId: p.id,
                                pharmacyName: p.name,
                                docType: 'pharmacist_cert',
                                title: `ফার্মাসিস্ট সার্টিফিকেট (${p.pharmacist_registration_no || 'সনদ'})`
                              })}
                              className="btn btn-sm btn-outline-info"
                              style={{ padding: '2px 8px', fontSize: 11, borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              <Eye size={12} /> দেখুন
                            </button>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td style={{ padding: '16px' }}>
                      {p.status === 'pending' && (
                        <span style={{
                          background: '#FEF3C7', color: '#B45309',
                          padding: '4px 10px', borderRadius: 99,
                          fontSize: 12, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 4
                        }}>
                          <Clock size={13} /> অপেক্ষমাণ
                        </span>
                      )}
                      {p.status === 'active' && (
                        <span style={{
                          background: '#ECFDF5', color: '#047857',
                          padding: '4px 10px', borderRadius: 99,
                          fontSize: 12, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 4
                        }}>
                          <CheckCircle size={13} /> {p.is_verified ? 'যাচাইকৃত' : 'সক্রিয়'}
                        </span>
                      )}
                      {p.status === 'rejected' && (
                        <span style={{
                          background: '#FEF2F2', color: '#B91C1C',
                          padding: '4px 10px', borderRadius: 99,
                          fontSize: 12, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 4
                        }}>
                          <AlertCircle size={13} /> বাতিলকৃত
                        </span>
                      )}
                    </td>

                    {/* Action Buttons */}
                    <td style={{ padding: '16px 18px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        {p.status !== 'active' && (
                          <button
                            type="button"
                            onClick={() => setVerifyTarget(p)}
                            className="btn btn-sm"
                            title="যাচাই ও অনুমোদন করুন"
                            style={{
                              background: '#059669', color: '#FFFFFF',
                              fontWeight: 700, fontSize: 12, borderRadius: 8, padding: '6px 12px',
                              display: 'inline-flex', alignItems: 'center', gap: 4
                            }}
                          >
                            <ShieldCheck size={14} /> অনুমোদন
                          </button>
                        )}

                        {p.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => { setRejectTarget(p); setRejectionReason(''); setRejectError('') }}
                            className="btn btn-sm btn-outline-warning"
                            title="বাতিল বা সংশোধন অনুরোধ"
                            style={{ fontWeight: 700, fontSize: 12, borderRadius: 8, padding: '6px 10px' }}
                          >
                            বাতিল
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="btn btn-sm btn-outline-danger"
                          title="মুছে ফেলুন"
                          style={{ borderRadius: 8, padding: '6px 10px' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── NATIVE MOBILE PHARMACY CARDS (≤ 640px) ── */}
          <div className="ph-mobile-list">
            {pharmacies.map(p => {
              const borderColor = p.status === 'active'
                ? '#059669'
                : p.status === 'rejected'
                ? '#DC2626'
                : '#D97706'
              const typeLabel = p.pharmacy_type === 'model_pharmacy'
                ? 'মডেল ফার্মেসি'
                : p.pharmacy_type === 'hospital_attached'
                ? 'হাসপাতাল সংলগ্ন'
                : 'খুচরা ফার্মেসি'
              const locationTitle = [p.upazila?.bangla_name, p.district?.bangla_name].filter(Boolean).join(', ')
              const locationSub = p.village_or_area || p.address_line

              return (
                <div key={p.id} className="ph-mobile-card" style={{ borderLeftColor: borderColor }}>
                  {/* Header: Avatar + Name/Owner + Status Pill */}
                  <div className="ph-card-head">
                    <div className="ph-card-identity">
                      <div className="ph-card-avatar">
                        {p.name?.charAt(0) || 'ফ'}
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div className="ph-card-title">
                          <span>{p.name}</span>
                          {p.is_verified && <ShieldCheck size={14} color="#059669" style={{ flexShrink: 0 }} />}
                        </div>
                        <div className="ph-card-owner">
                          মালিক: <strong style={{ color: '#334155' }}>{p.proprietor_name}</strong>
                        </div>
                      </div>
                    </div>

                    <div style={{ flexShrink: 0 }}>
                      {p.status === 'pending' && (
                        <span style={{
                          background: '#FEF3C7', color: '#B45309',
                          padding: '3px 8px', borderRadius: 99,
                          fontSize: 10.5, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap'
                        }}>
                          <Clock size={11} /> অপেক্ষমাণ
                        </span>
                      )}
                      {p.status === 'active' && (
                        <span style={{
                          background: '#ECFDF5', color: '#047857',
                          padding: '3px 8px', borderRadius: 99,
                          fontSize: 10.5, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap'
                        }}>
                          <CheckCircle size={11} /> {p.is_verified ? 'যাচাইকৃত' : 'সক্রিয়'}
                        </span>
                      )}
                      {p.status === 'rejected' && (
                        <span style={{
                          background: '#FEF2F2', color: '#B91C1C',
                          padding: '3px 8px', borderRadius: 99,
                          fontSize: 10.5, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap'
                        }}>
                          <AlertCircle size={11} /> বাতিলকৃত
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Meta & Contact Chips */}
                  <div className="ph-card-chips">
                    <span className="ph-chip" style={{ background: '#F0F9FF', borderColor: '#BAE6FD', color: '#0284C7', fontWeight: 700 }}>
                      {typeLabel}
                    </span>

                    {p.is_24_hours ? (
                      <span className="ph-chip" style={{ background: '#EFF6FF', borderColor: '#BFDBFE', color: '#2563EB', fontWeight: 700 }}>
                        🌙 ২৪ ঘণ্টা খোলা
                      </span>
                    ) : (p.opening_time || p.closing_time) ? (
                      <span className="ph-chip">
                        <Clock size={11} color="#64748B" />
                        {toBn(p.opening_time?.substring(0, 5))} - {toBn(p.closing_time?.substring(0, 5))}
                      </span>
                    ) : null}

                    {p.contact_number && (
                      <a href={`tel:${p.contact_number}`} className="ph-chip" style={{ color: '#0F172A', fontWeight: 700 }}>
                        <Phone size={11} color="#059669" />
                        {p.contact_number}
                      </a>
                    )}

                    {p.whatsapp_number && (
                      <span className="ph-chip" style={{ background: '#ECFDF5', borderColor: '#A7F3D0', color: '#059669' }}>
                        WA: {p.whatsapp_number}
                      </span>
                    )}

                    {p.website_url && /^https?:\/\//i.test(String(p.website_url).trim()) && (
                      <a
                        href={String(p.website_url).trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ph-chip"
                        style={{ background: '#F0F9FF', borderColor: '#BAE6FD', color: '#0284C7' }}
                      >
                        🌐 ওয়েবসাইট ↗
                      </a>
                    )}
                  </div>

                  {/* Location Block */}
                  <div className="ph-card-addr">
                    <MapPin size={13} color="#64748B" style={{ flexShrink: 0, marginTop: 2 }} />
                    <div style={{ minWidth: 0 }}>
                      {locationTitle && <div style={{ fontWeight: 700, color: '#0F172A' }}>{locationTitle}</div>}
                      <div style={{ color: '#64748B', fontSize: 11 }}>{locationSub || 'ঠিকানা দেওয়া নেই'}</div>
                    </div>
                  </div>

                  {/* Legal Documents Compact 2-Col Grid */}
                  <div className="ph-docs-box">
                    <div className="ph-docs-title">
                      <FileText size={11} /> কাগজপত্র ও লাইসেন্স
                    </div>
                    <div className="ph-docs-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6 }}>
                      {p.drug_license_path ? (
                        <button
                          type="button"
                          className="ph-doc-pill ph-doc-pill-primary"
                          onClick={() => setDocViewer({
                            pharmacyId: p.id,
                            pharmacyName: p.name,
                            docType: 'drug_license',
                            title: `ড্রাগ লাইসেন্স (${p.drug_license_number || 'ডকুমেন্ট'})`
                          })}
                        >
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>ড্রাগ লাইসেন্স</span>
                          <Eye size={12} style={{ flexShrink: 0 }} />
                        </button>
                      ) : (
                        <div className="ph-doc-pill ph-doc-pill-missing">
                          <span>ড্রাগ লাইসেন্স</span>
                          <span>নেই</span>
                        </div>
                      )}

                      {p.nid_document_path ? (
                        <button
                          type="button"
                          className="ph-doc-pill"
                          onClick={() => setDocViewer({
                            pharmacyId: p.id,
                            pharmacyName: p.name,
                            docType: 'nid',
                            title: `জাতীয় পরিচয়পত্র (${p.nid_number || 'ডকুমেন্ট'})`
                          })}
                        >
                          <span>NID</span>
                          <Eye size={12} style={{ flexShrink: 0 }} />
                        </button>
                      ) : (
                        <div className="ph-doc-pill ph-doc-pill-missing">
                          <span>NID</span>
                          <span>নেই</span>
                        </div>
                      )}

                      {p.trade_license_path ? (
                        <button
                          type="button"
                          className="ph-doc-pill"
                          onClick={() => setDocViewer({
                            pharmacyId: p.id,
                            pharmacyName: p.name,
                            docType: 'trade_license',
                            title: `ট্রেড লাইসেন্স (${p.trade_license_number || 'ডকুমেন্ট'})`
                          })}
                        >
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>ট্রেড লাইসেন্স</span>
                          <Eye size={12} style={{ flexShrink: 0 }} />
                        </button>
                      ) : (
                        <div className="ph-doc-pill ph-doc-pill-missing">
                          <span>ট্রেড লাইসেন্স</span>
                          <span>নেই</span>
                        </div>
                      )}

                      {p.pharmacist_certificate_path && (
                        <button
                          type="button"
                          className="ph-doc-pill ph-doc-pill-info"
                          onClick={() => setDocViewer({
                            pharmacyId: p.id,
                            pharmacyName: p.name,
                            docType: 'pharmacist_cert',
                            title: `ফার্মাসিস্ট সার্টিফিকেট (${p.pharmacist_registration_no || 'সনদ'})`
                          })}
                        >
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>ফার্মাসিস্ট</span>
                          <Eye size={12} style={{ flexShrink: 0 }} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="ph-card-footer">
                    {p.status !== 'active' && (
                      <button
                        type="button"
                        onClick={() => setVerifyTarget(p)}
                        className="btn btn-sm ph-act-main"
                        style={{
                          background: '#059669', color: '#FFFFFF',
                          fontWeight: 700, borderRadius: 8,
                          display: 'inline-flex', alignItems: 'center', gap: 5
                        }}
                      >
                        <ShieldCheck size={14} /> অনুমোদন
                      </button>
                    )}

                    {p.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => { setRejectTarget(p); setRejectionReason(''); setRejectError('') }}
                        className="btn btn-sm btn-outline-warning ph-act-main"
                        style={{ fontWeight: 700, borderRadius: 8, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                      >
                        বাতিল
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      className="btn btn-sm btn-outline-danger ph-act-del"
                      title="মুছে ফেলুন"
                      style={{ borderRadius: 8 }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
          </>
        )}

        {/* ── TABLE FOOTER ── */}
        {!loading && pagination.total > 0 && (
          <TableFooter
            page={page}
            perPage={perPage}
            total={pagination.total}
            from={pagination.from}
            to={pagination.to}
            lastPage={pagination.lastPage}
            onPageChange={p => setPage(p)}
            onPerPageChange={pp => { setPerPage(pp); setPage(1) }}
          />
        )}
      </div>

      {/* ── 1. SECURE DOCUMENT INSPECTION VIEWER MODAL ── */}
      <Modal
        show={!!docViewer}
        onHide={handleCloseDocViewer}
        size="lg"
        centered
        backdrop="static"
        className="ph-doc-modal"
      >
        <Modal.Header closeButton style={{ padding: '16px 20px', borderBottom: '1.5px solid #E2E8F0' }}>
          <div style={{ flex: 1, paddingRight: 12, minWidth: 0 }}>
            <h5 className="ph-doc-modal-title" style={{ fontWeight: 800, color: '#0F172A', margin: 0 }}>
              {docViewer?.title}
            </h5>
            <div className="ph-doc-modal-sub" style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
              ফার্মেসি: <strong>{docViewer?.pharmacyName}</strong> (সুরক্ষিত প্রাইভেট ভল্ট স্ট্রিমিং)
            </div>
          </div>
          {docBlob?.url && (
            <a
              href={docBlob.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm btn-outline-success ph-doc-open-btn"
              style={{ fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6, marginRight: 12 }}
            >
              <ExternalLink size={14} /> নতুন ট্যাবে বড় করে দেখুন
            </a>
          )}
        </Modal.Header>
        <Modal.Body style={{ padding: 0, background: '#0F172A', minHeight: 450, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {docLoading && (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94A3B8' }}>
              <Spinner animation="border" variant="success" style={{ width: 40, height: 40 }} />
              <div style={{ marginTop: 14, fontSize: 13.5, fontWeight: 600 }}>সুরক্ষিত ফাইল ভল্ট থেকে লোড হচ্ছে...</div>
            </div>
          )}

          {docError && !docLoading && (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#FCA5A5' }}>
              <AlertTriangle size={36} color="#EF4444" style={{ marginBottom: 10 }} />
              <div style={{ fontSize: 14, fontWeight: 700 }}>{docError}</div>
            </div>
          )}

          {docBlob && !docLoading && (
            docBlob.type?.includes('pdf') ? (
              <iframe
                src={docBlob.url}
                title={docViewer?.title}
                style={{ width: '100%', height: 600, border: 'none', background: '#FFFFFF' }}
              />
            ) : (
              <div style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
                <img
                  src={docBlob.url}
                  alt={docViewer?.title}
                  style={{ maxWidth: '100%', maxHeight: '72vh', objectFit: 'contain', borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.45)' }}
                />
              </div>
            )
          )}
        </Modal.Body>
        <Modal.Footer style={{ padding: '12px 20px', borderTop: '1px solid #E2E8F0', justifyContent: 'space-between', background: '#FFFFFF' }}>
          <div style={{ fontSize: 12, color: '#64748B', display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={16} color="#059669" />
            <span>এই ডকুমেন্টটি শুধুমাত্র অনুমোদিত অ্যাডমিন হিসেবে আপনি দেখতে পাচ্ছেন।</span>
          </div>
          <button
            type="button"
            onClick={handleCloseDocViewer}
            className="btn btn-secondary"
            style={{ borderRadius: 8, fontSize: 13, fontWeight: 700 }}
          >
            বন্ধ করুন
          </button>
        </Modal.Footer>
      </Modal>

      {/* ── 2. APPROVE & VERIFY CONFIRMATION MODAL ── */}
      <Modal
        show={!!verifyTarget}
        onHide={() => !verifying && setVerifyTarget(null)}
        centered
        className="ph-verify-modal"
      >
        <Modal.Body style={{ padding: '28px 24px', textAlign: 'center' }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%',
            background: '#ECFDF5', color: '#059669',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            marginBottom: 16
          }}>
            <ShieldCheck size={36} />
          </div>

          <h4 style={{ fontWeight: 900, color: '#0F172A', fontSize: 19, marginBottom: 8 }}>
            ফার্মেসি অনুমোদন ও যাচাই করবেন?
          </h4>
          <p style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.5, marginBottom: 20 }}>
            আপনি কি নিশ্চিত যে <strong>{verifyTarget?.name}</strong>-এর ড্রাগ লাইসেন্স ও অন্যান্য কাগজপত্র যথাযথভাবে পরীক্ষা করেছেন? অনুমোদনের পর এটি সরাসরি পাবলিক তালিকায় <strong>ভেরিফাইড ব্যাজ</strong> সহ প্রকাশিত হবে।
          </p>

          <div className="ph-verify-actions" style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              disabled={verifying}
              onClick={() => setVerifyTarget(null)}
              className="btn btn-light"
              style={{ flex: 1, padding: '11px', borderRadius: 10, fontWeight: 700 }}
            >
              বাতিল
            </button>
            <button
              type="button"
              disabled={verifying}
              onClick={confirmVerify}
              style={{
                flex: 1.3, padding: '11px', borderRadius: 10,
                background: '#059669', color: '#FFFFFF',
                fontWeight: 800, border: 'none',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6
              }}
            >
              {verifying ? <Spinner animation="border" size="sm" /> : 'হ্যাঁ, অনুমোদন করুন'}
            </button>
          </div>
        </Modal.Body>
      </Modal>

      {/* ── 3. REJECT WITH REASON MODAL ── */}
      <Modal
        show={!!rejectTarget}
        onHide={() => !rejecting && setRejectTarget(null)}
        centered
        className="ph-reject-modal"
      >
        <Modal.Header closeButton style={{ padding: '16px 20px', borderBottom: '1px solid #E2E8F0' }}>
          <h5 style={{ fontWeight: 800, color: '#991B1B', margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertTriangle size={18} />
            <span>আবেদন বাতিল বা সংশোধনের কারণ</span>
          </h5>
        </Modal.Header>
        <Modal.Body style={{ padding: '20px' }}>
          <p style={{ fontSize: 13, color: '#475569', marginBottom: 14 }}>
            <strong>{rejectTarget?.name}</strong>-এর আবেদনে কী সমস্যা পাওয়া গেছে তা বিস্তারিত লিখুন। আবেদনকারী তার ড্যাশবোর্ডে এই বার্তাটি দেখতে পাবেন।
          </p>

          <textarea
            rows={4}
            value={rejectionReason}
            onChange={e => { setRejectionReason(e.target.value); setRejectError('') }}
            placeholder="যেমন: ড্রাগ লাইসেন্সটি অস্পষ্ট বা মেয়াদোত্তীর্ণ। অনুগ্রহ করে স্পষ্ট কপি পুনরায় আপলোড করুন।"
            className={`form-control ${rejectError ? 'is-invalid' : ''}`}
            style={{ fontSize: 13, borderRadius: 10 }}
          />
          {rejectError && (
            <div style={{ color: '#DC2626', fontSize: 12, marginTop: 4, fontWeight: 600 }}>
              {rejectError}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer style={{ padding: '12px 20px', borderTop: '1px solid #E2E8F0' }}>
          <button
            type="button"
            disabled={rejecting}
            onClick={() => setRejectTarget(null)}
            className="btn btn-light"
            style={{ borderRadius: 8, fontSize: 13, fontWeight: 700 }}
          >
            বাতিল
          </button>
          <button
            type="button"
            disabled={rejecting}
            onClick={confirmReject}
            className="btn btn-danger"
            style={{ borderRadius: 8, fontSize: 13, fontWeight: 800 }}
          >
            {rejecting ? <Spinner animation="border" size="sm" /> : 'কারণ সহ বাতিল করুন'}
          </button>
        </Modal.Footer>
      </Modal>

      {/* ── 4. DELETE MODAL ── */}
      <DeleteModal
        isOpen={!!deleteTarget}
        title="ফার্মেসি মুছে ফেলতে চান?"
        message={`আপনি কি নিশ্চিতভাবে "${deleteTarget?.name}" ফার্মেসি ও এর সমস্ত নথিপত্র স্থায়ীভাবে মুছে ফেলতে চান?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        isLoading={deleting}
      />
    </div>
  )
}
