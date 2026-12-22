import React, { useState, useMemo } from 'react'
import {
  Truck, Search, Phone, MapPin, 
  CheckCircle2, AlertTriangle, Trash2, 
  RefreshCw, ShieldCheck, X, Check, XCircle,
  SlidersHorizontal, Layers, CheckSquare, Shield,
  Eye, Calendar, Clock, User, FileText, Globe, Mail
} from 'lucide-react'
import {
  useAdminAmbulances,
  useAllDistrictsFilterOptions,
  useApproveAdminAmbulance,
  useRejectAdminAmbulance,
  useDeleteAdminAmbulance,
  useBulkApproveAdminAmbulances,
  useBulkDeleteAdminAmbulances,
} from '../../features/directories/useAdminDirectoryQueries'
import useDebounce from '../../hooks/useDebounce'
import { Modal, Spinner, Form } from 'react-bootstrap'
import ListToolbar from '../../components/admin/ListToolbar'
import TableFooter from '../../components/admin/TableFooter'
import EmptyState from '../../components/common/EmptyState'
import { TableSkeleton } from '../../components/common/Skeletons'

const enToBn = { '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪', '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯' }
const toBn = (str) => str !== null && str !== undefined && str !== '' ? String(str).replace(/\d/g, d => enToBn[d] || d) : ''

const AMBULANCE_TYPES = {
  basic: { label: 'সাধারণ (BLS)', color: '#0284c7', bg: '#E0F2FE' },
  icu: { label: 'আইসিইউ (ALS)', color: '#DC2626', bg: '#FEE2E2' },
  ac: { label: 'এসি অ্যাম্বুলেন্স', color: '#059669', bg: '#ECFDF5' },
  freezer: { label: 'ফ্রিজার ভ্যান', color: '#7C3AED', bg: '#EDE9FE' },
  hospital: { label: 'হাসপাতাল ফ্লিট', color: '#D97706', bg: '#FEF3C7' }
}

const FEATURE_LABELS = {
  '24_7': '২৪/৭ জরুরি সার্ভিস',
  oxygen: 'সার্বক্ষণিক অক্সিজেন',
  icu: 'আইসিইউ সাপোর্ট',
  ac: 'এসি কেবিন',
  freezer: 'ফ্রিজার সুবিধা'
}

const BN_MONTHS = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে']

const formatDateTimeBn = (isoStr) => {
  if (!isoStr) return '—'
  const d = new Date(isoStr)
  if (Number.isNaN(d.getTime())) return '—'
  const day = toBn(String(d.getDate()).padStart(2, '0'))
  const month = BN_MONTHS[d.getMonth()] || ''
  const year = toBn(d.getFullYear())
  const rawHour = d.getHours()
  const mins = toBn(String(d.getMinutes()).padStart(2, '0'))
  let period = 'সকাল'
  if (rawHour >= 12 && rawHour < 15) period = 'দুপুর'
  else if (rawHour >= 15 && rawHour < 18) period = 'বিকাল'
  else if (rawHour >= 18 && rawHour < 20) period = 'সন্ধ্যা'
  else if (rawHour >= 20 || rawHour < 4) period = 'রাত'
  else if (rawHour >= 4 && rawHour < 6) period = 'ভোর'
  const h12 = toBn(rawHour % 12 === 0 ? 12 : rawHour % 12)
  return `${day} ${month} ${year}, ${period} ${h12}:${mins}`
}

const formatRelativeTimeBn = (isoStr) => {
  if (!isoStr) return ''
  const d = new Date(isoStr)
  if (Number.isNaN(d.getTime())) return ''
  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000))
  if (diffSec < 60) return 'এইমাত্র'
  const mins = Math.floor(diffSec / 60)
  if (mins < 60) return `${toBn(mins)} মিনিট আগে`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${toBn(hours)} ঘণ্টা আগে`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${toBn(days)} দিন আগে`
  const months = Math.floor(days / 30)
  return `${toBn(months)} মাস আগে`
}

function TableCheckbox({ checked, indeterminate, onChange, title }) {
  return (
    <label
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        margin: 0,
        position: 'relative',
        userSelect: 'none',
        verticalAlign: 'middle',
      }}
      title={title}
      onClick={(e) => e.stopPropagation()}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        style={{
          position: 'absolute',
          opacity: 0,
          width: 0,
          height: 0,
          margin: 0,
          pointerEvents: 'none',
        }}
      />
      <span
        style={{
          width: 18,
          height: 18,
          borderRadius: 5,
          border: checked || indeterminate ? '1.5px solid #10B981' : '1.5px solid #CBD5E1',
          background: checked || indeterminate ? '#10B981' : '#FFFFFF',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.15s ease-in-out',
          boxShadow: checked || indeterminate ? '0 1px 3px rgba(16, 185, 129, 0.3)' : '0 1px 2px rgba(0,0,0,0.04)',
        }}
      >
        {checked && (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
        {!checked && indeterminate && (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        )}
      </span>
    </label>
  )
}

export default function AdminAmbulancesPage() {
  // Filters & Pagination
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 250)
  const [statusFilter, setStatusFilter] = useState('')
  const [districtFilter, setDistrictFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(15)

  // Action & View Modals State
  const [viewTarget, setViewTarget] = useState(null)
  const [approveTarget, setApproveTarget] = useState(null)

  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [rejectError, setRejectError] = useState('')

  const [deleteTarget, setDeleteTarget] = useState(null)

  // Row Selection & Bulk Actions (Matching AppointmentListPage pattern)
  const [selectedIds, setSelectedIds] = useState([])
  const [showBulkApproveModal, setShowBulkApproveModal] = useState(false)
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false)

  // Cached districts filter options
  const { districts } = useAllDistrictsFilterOptions()

  const queryParams = useMemo(() => ({
    page,
    per_page: perPage,
    search: debouncedSearch.trim() || undefined,
    district_id: districtFilter || undefined,
    ambulance_type: typeFilter || undefined,
    status: statusFilter && statusFilter !== 'all' ? statusFilter : undefined,
  }), [page, perPage, debouncedSearch, districtFilter, typeFilter, statusFilter])

  const {
    ambulances,
    stats,
    totalCount,
    isLoading: loading,
    isFetching,
    refetch: fetchAmbulances,
  } = useAdminAmbulances(queryParams)

  const approveMutation = useApproveAdminAmbulance()
  const rejectMutation = useRejectAdminAmbulance()
  const deleteMutation = useDeleteAdminAmbulance()
  const bulkApproveMutation = useBulkApproveAdminAmbulances()
  const bulkDeleteMutation = useBulkDeleteAdminAmbulances()

  const approving = approveMutation.isPending
  const rejecting = rejectMutation.isPending
  const deleting = deleteMutation.isPending
  const bulkApproving = bulkApproveMutation.isPending
  const bulkDeleting = bulkDeleteMutation.isPending

  // Reset to page 1 whenever filters change
  const handleSearchChange = (val) => {
    setSearch(val)
    setPage(1)
  }

  const handleDistrictChange = (val) => {
    setDistrictFilter(val)
    setPage(1)
  }

  const handleTypeChange = (val) => {
    setTypeFilter(val)
    setPage(1)
  }

  const handleToggleStatus = (targetStatus) => {
    setStatusFilter(prev => prev === targetStatus ? '' : targetStatus)
    setPage(1)
  }

  const handleClearFilters = () => {
    setSearch('')
    setStatusFilter('')
    setDistrictFilter('')
    setTypeFilter('')
    setPage(1)
  }

  const handleApprove = async () => {
    if (!approveTarget) return
    try {
      const res = await approveMutation.mutateAsync(approveTarget.id)
      if (res.data?.success) {
        setApproveTarget(null)
      }
    } catch (err) {
      console.error('Failed to approve ambulance:', err)
    }
  }

  const handleReject = async () => {
    if (!rejectTarget) return
    if (!rejectionReason.trim()) {
      setRejectError('অনুগ্রহ করে বাতিলের সুনির্দিষ্ট কারণ উল্লেখ করুন।')
      return
    }
    setRejectError('')
    try {
      const res = await rejectMutation.mutateAsync({
        id: rejectTarget.id,
        reason: rejectionReason.trim(),
      })
      if (res.data?.success) {
        setRejectTarget(null)
        setRejectionReason('')
      }
    } catch (err) {
      setRejectError(err.response?.data?.message || 'বাতিল করতে সমস্যা হয়েছে।')
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      const res = await deleteMutation.mutateAsync(deleteTarget.id)
      if (res.data?.success) {
        setSelectedIds(prev => prev.filter(id => id !== deleteTarget.id))
        setDeleteTarget(null)
      }
    } catch (err) {
      console.error('Failed to delete ambulance:', err)
    }
  }

  // Selection Helpers
  const isAllSelected = ambulances.length > 0 && ambulances.every(a => selectedIds.includes(a.id))
  const isSomeSelected = ambulances.some(a => selectedIds.includes(a.id))

  const toggleSelectAll = () => {
    const pageIds = ambulances.map(a => a.id)
    if (isAllSelected) {
      setSelectedIds(prev => prev.filter(id => !pageIds.includes(id)))
    } else {
      const newIds = pageIds.filter(id => !selectedIds.includes(id))
      setSelectedIds(prev => [...prev, ...newIds])
    }
  }

  const toggleSelectOne = (id) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))
  }

  const handleBulkApprove = async () => {
    if (selectedIds.length === 0) return
    try {
      const res = await bulkApproveMutation.mutateAsync(selectedIds)
      if (res.data?.success) {
        setSelectedIds([])
        setShowBulkApproveModal(false)
      }
    } catch (err) {
      console.error('Failed to bulk approve ambulances:', err)
    }
  }

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return
    try {
      const res = await bulkDeleteMutation.mutateAsync(selectedIds)
      if (res.data?.success) {
        setSelectedIds([])
        setShowBulkDeleteModal(false)
      }
    } catch (err) {
      console.error('Failed to bulk delete ambulances:', err)
    }
  }

  // Interactive KPI Cards Definition
  const kpiCards = [
    {
      id: 'all',
      title: 'মোট অ্যাম্বুলেন্স',
      count: stats.total,
      icon: <Truck size={17} />,
      color: '#0F172A',
      bgLight: '#F1F5F9',
      isActive: !statusFilter || statusFilter === 'all',
      onClick: () => handleToggleStatus(''),
    },
    {
      id: 'pending',
      title: 'অপেক্ষমাণ (Pending)',
      count: stats.pending,
      icon: <AlertTriangle size={17} />,
      color: '#D97706',
      bgLight: '#FEF3C7',
      isActive: statusFilter === 'pending',
      onClick: () => handleToggleStatus('pending'),
    },
    {
      id: 'approved',
      title: 'অনুমোদিত (Approved)',
      count: stats.approved,
      icon: <CheckCircle2 size={17} />,
      color: '#059669',
      bgLight: '#ECFDF5',
      isActive: statusFilter === 'approved',
      onClick: () => handleToggleStatus('approved'),
    },
    {
      id: 'rejected',
      title: 'বাতিলকৃত (Rejected)',
      count: stats.rejected,
      icon: <XCircle size={17} />,
      color: '#DC2626',
      bgLight: '#FEE2E2',
      isActive: statusFilter === 'rejected',
      onClick: () => handleToggleStatus('rejected'),
    },
  ]

  const hasActiveFilters = Boolean(
    search ||
    districtFilter ||
    typeFilter ||
    (statusFilter && statusFilter !== 'all')
  )

  const activeFiltersChips = [
    search ? { key: 'search', label: `অনুসন্ধান: ${search}`, onRemove: () => handleSearchChange('') } : null,
    (statusFilter && statusFilter !== 'all') ? {
      key: 'status',
      label: `স্ট্যাটাস: ${statusFilter === 'pending' ? 'অপেক্ষমাণ' : statusFilter === 'approved' ? 'অনুমোদিত' : 'বাতিলকৃত'}`,
      onRemove: () => handleToggleStatus('')
    } : null,
    districtFilter ? {
      key: 'district',
      label: `জেলা: ${districts.find(d => String(d.id) === String(districtFilter))?.bangla_name || districts.find(d => String(d.id) === String(districtFilter))?.name || districtFilter}`,
      onRemove: () => handleDistrictChange('')
    } : null,
    typeFilter ? {
      key: 'type',
      label: `ধরন: ${AMBULANCE_TYPES[typeFilter]?.label || typeFilter}`,
      onRemove: () => handleTypeChange('')
    } : null,
  ].filter(Boolean)

  return (
    <div className="admin-page-container p-3 p-md-4 amb-page-container">
      {/* ── Page Header ── */}
      <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-3 amb-page-header">
        <div style={{ minWidth: 0, flex: '1 1 200px' }}>
          <h2 className="fw-bold mb-1 amb-page-title" style={{ fontSize: 22, color: 'var(--admin-text, #0F172A)' }}>
            অ্যাম্বুলেন্স তালিকাভুক্তি ও অনুমোদন
          </h2>
          <p className="text-muted mb-0 amb-page-sub" style={{ fontSize: 13 }}>
            পাবলিক ডিরেক্টরিতে আসা নতুন অ্যাম্বুলেন্স আবেদন যাচাই, অনুমোদন ও নিয়ন্ত্রণ করুন
          </p>
        </div>
        <button
          type="button"
          className="admin-btn admin-btn-sm admin-btn-outline d-inline-flex align-items-center gap-2 amb-header-refresh"
          onClick={() => fetchAmbulances()}
          disabled={isFetching}
          style={{
            padding: '8px 16px',
            borderRadius: 10,
            border: '1.5px solid var(--admin-border, #E2E8F0)',
            background: 'var(--admin-card-bg, #FFFFFF)',
            color: 'var(--admin-text, #0F172A)',
            fontWeight: 700,
            fontSize: 13
          }}
        >
          <RefreshCw size={14} className={isFetching ? 'spin' : ''} />
          <span>রিফ্রেশ</span>
        </button>
      </div>

      {/* ── Interactive KPI Stat Cards (Single-Row Grid) ── */}
      <div className="appointment-kpi-grid">
        {kpiCards.map((card) => (
          <div
            key={card.id}
            onClick={card.onClick}
            className={`appointment-kpi-card ${card.isActive ? 'active' : ''}`}
            style={{
              '--kpi-color': card.color,
              '--kpi-bg': card.bgLight,
            }}
            title={`${card.title}: ${toBn(card.count)} (ফিল্টার করতে ক্লিক করুন)`}
          >
            <div className="appointment-kpi-icon" style={{ background: card.bgLight, color: card.color }}>
              {card.icon}
            </div>
            <div className="appointment-kpi-content">
              <span className="appointment-kpi-title">{card.title}</span>
              <div className="appointment-kpi-value">
                {toBn(card.count)}
              </div>
            </div>
            {card.isActive && (
              <span className="appointment-kpi-active-badge">✓</span>
            )}
          </div>
        ))}
      </div>

      {/* ── ListToolbar (Enterprise Search + Collapsible Filter Drawer + Active Chips) ── */}
      <div className="amb-list-toolbar">
      <ListToolbar
        search={search}
        onSearchChange={handleSearchChange}
        searchPlaceholder="অ্যাম্বুলেন্সের নাম, ফোন, চালক বা লোকেশন খুঁজুন..."
        onRefresh={() => fetchAmbulances()}
        refreshing={isFetching}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters(prev => !prev)}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={handleClearFilters}
        activeFilters={activeFiltersChips}
      >
        <div className="row g-3 amb-filter-grid">
          <div className="col-12 col-md-4 amb-filter-col">
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 700, color: 'var(--admin-text-muted, #64748B)' }}>
              জেলা ফিল্টার
            </label>
            <select
              className="form-select form-select-sm"
              value={districtFilter}
              onChange={(e) => handleDistrictChange(e.target.value)}
              style={{ borderRadius: 8, height: 38 }}
            >
              <option value="">সকল জেলা ({districts.length})</option>
              {districts.map(d => (
                <option key={d.id} value={d.id}>{d.bangla_name || d.name}</option>
              ))}
            </select>
          </div>

          <div className="col-12 col-md-4 amb-filter-col">
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 700, color: 'var(--admin-text-muted, #64748B)' }}>
              স্ট্যাটাস ফিল্টার
            </label>
            <select
              className="form-select form-select-sm"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              style={{ borderRadius: 8, height: 38 }}
            >
              <option value="">সকল স্ট্যাটাস</option>
              <option value="pending">⌛ অপেক্ষমাণ (Pending)</option>
              <option value="approved">✓ অনুমোদিত (Approved)</option>
              <option value="rejected">✕ বাতিলকৃত (Rejected)</option>
            </select>
          </div>

          <div className="col-12 col-md-4 amb-filter-col amb-filter-full">
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 700, color: 'var(--admin-text-muted, #64748B)' }}>
              অ্যাম্বুলেন্সের ধরন
            </label>
            <select
              className="form-select form-select-sm"
              value={typeFilter}
              onChange={(e) => handleTypeChange(e.target.value)}
              style={{ borderRadius: 8, height: 38 }}
            >
              <option value="">সকল ধরন</option>
              {Object.entries(AMBULANCE_TYPES).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
        </div>
      </ListToolbar>
      </div>

      {/* ── Main Data Card & Table ── */}
      <div className="admin-card amb-data-card" style={{ marginBottom: 16 }}>
        <div
          className="admin-card-header amb-card-header"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 18px',
            borderBottom: '1px solid var(--admin-border, #E2E8F0)'
          }}
        >
          <div className="d-flex align-items-center gap-2 amb-card-header-title">
            <Truck size={17} color="var(--admin-primary, #00B875)" style={{ flexShrink: 0 }} />
            <h3 className="mb-0 fw-bold" style={{ fontSize: 15, color: 'var(--admin-text, #0F172A)' }}>
              নিবন্ধিত অ্যাম্বুলেন্স তালিকা
            </h3>
          </div>
          <div className="amb-card-header-right" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            {selectedIds.length > 0 && (
              <div
                className="amb-bulk-bar"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                  background: 'linear-gradient(135deg, #FEF2F2 0%, #FFF1F2 100%)',
                  border: '1px solid #FECDD3',
                  borderRadius: 20,
                  padding: '4px 6px 4px 12px',
                  boxShadow: '0 2px 6px rgba(225, 29, 72, 0.08)'
                }}
              >
                <div className="amb-bulk-info" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: '50%',
                      background: '#E11D48',
                      color: '#FFFFFF',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 10,
                      fontWeight: 800
                    }}
                  >
                    ✓
                  </span>
                  <span style={{ fontWeight: 700, fontSize: 12.5, color: '#9F1239' }}>
                    {toBn(selectedIds.length)} টি নির্বাচিত
                  </span>
                </div>

                <div className="amb-bulk-sep" style={{ width: 1, height: 16, background: '#FDA4AF', opacity: 0.6 }} />

                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="amb-bulk-cancel"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#9F1239',
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: 700,
                    padding: '3px 7px',
                    borderRadius: 12
                  }}
                >
                  বাতিল
                </button>

                <button
                  type="button"
                  onClick={() => setShowBulkApproveModal(true)}
                  className="amb-bulk-act-btn"
                  style={{
                    background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '4px 12px',
                    borderRadius: 16,
                    fontSize: 12,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    cursor: 'pointer',
                    boxShadow: '0 2px 4px rgba(5, 150, 105, 0.25)'
                  }}
                >
                  <Check size={13} strokeWidth={2.8} />
                  <span>অনুমোদন ({toBn(selectedIds.length)})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowBulkDeleteModal(true)}
                  className="amb-bulk-act-btn"
                  style={{
                    background: 'linear-gradient(135deg, #E11D48 0%, #BE123C 100%)',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '4px 12px',
                    borderRadius: 16,
                    fontSize: 12,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    cursor: 'pointer',
                    boxShadow: '0 2px 4px rgba(225, 29, 72, 0.25)'
                  }}
                >
                  <Trash2 size={12} />
                  <span>মুছুন ({toBn(selectedIds.length)})</span>
                </button>
              </div>
            )}

            <div
              className="amb-total-pill"
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                color: 'var(--admin-text-muted, #64748B)',
                background: 'var(--admin-bg, #F8FAFC)',
                padding: '4px 12px',
                borderRadius: 8,
                border: '1px solid var(--admin-border, #E2E8F0)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5
              }}
            >
              <span>মোট</span>
              <strong style={{ color: 'var(--admin-text, #0F172A)' }}>{toBn(totalCount)}</strong>
              <span>টি রেকর্ড</span>
            </div>
          </div>
        </div>

        <div className="admin-card-body" style={{ padding: 0 }}>
          {loading ? (
            <TableSkeleton
              rowCount={7}
              headers={['#', 'অ্যাম্বুলেন্স / প্রতিষ্ঠান', 'ধরন', 'জরুরি হটলাইন', 'প্রতিনিধি / চালক', 'অবস্থান', 'স্ট্যাটাস', 'অ্যাকশন']}
              columnWidths={['45px', '25%', '14%', '15%', '13%', '13%', '10%', '100px']}
            />
          ) : ambulances.length === 0 ? (
            <EmptyState
              hasFilters={hasActiveFilters}
              searchQuery={search}
              onClearFilters={handleClearFilters}
              onClearSearch={() => handleSearchChange('')}
              icon="🚑"
              title="কোনো অ্যাম্বুলেন্স রেকর্ড পাওয়া যায়নি"
              description="অনুসন্ধানের কি-ওয়ার্ড পরিবর্তন করুন অথবা ফিল্টার রিসেট করুন।"
            />
          ) : (
            <>
            <div className="admin-table-wrapper amb-table-wrap" style={{ overflowX: 'auto' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ width: 42, textAlign: 'center', paddingLeft: 14 }}>
                      <TableCheckbox
                        checked={isAllSelected}
                        indeterminate={!isAllSelected && isSomeSelected}
                        onChange={toggleSelectAll}
                        title="এই পৃষ্ঠার সব নির্বাচন করুন"
                      />
                    </th>
                    <th style={{ width: 40, textAlign: 'center' }}>#</th>
                    <th>অ্যাম্বুলেন্স / প্রতিষ্ঠান</th>
                    <th style={{ width: 120 }}>ধরন</th>
                    <th style={{ width: 135 }}>জরুরি হটলাইন</th>
                    <th style={{ width: 130 }}>প্রতিনিধি / চালক</th>
                    <th style={{ width: 120 }}>অবস্থান</th>
                    <th style={{ width: 110 }}>স্ট্যাটাস</th>
                    <th style={{ width: 148, textAlign: 'right', paddingRight: 20 }}>অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody>
                  {ambulances.map((amb, idx) => {
                    const typeInfo = AMBULANCE_TYPES[amb.ambulance_type] || AMBULANCE_TYPES.basic
                    const isSelected = selectedIds.includes(amb.id)
                    return (
                      <tr key={amb.id} style={isSelected ? { backgroundColor: 'rgba(16, 185, 129, 0.06)' } : undefined}>
                        <td style={{ textAlign: 'center', paddingLeft: 14 }}>
                          <TableCheckbox
                            checked={isSelected}
                            onChange={() => toggleSelectOne(amb.id)}
                            title={`${amb.service_name} নির্বাচন করুন`}
                          />
                        </td>
                        <td style={{ textAlign: 'center', fontWeight: 600, color: 'var(--admin-text-muted, #64748B)' }}>
                          {toBn((page - 1) * perPage + idx + 1)}
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => setViewTarget(amb)}
                            className="fw-bold p-0 border-0 bg-transparent text-start"
                            style={{ color: 'var(--admin-text, #0F172A)', fontSize: 13.5, cursor: 'pointer' }}
                            title="বিস্তারিত আবেদন দেখুন"
                          >
                            {amb.service_name}
                          </button>
                          {amb.stand_address && (
                            <div className="text-muted d-flex align-items-center gap-1 mt-0.5" style={{ fontSize: 11.5 }}>
                              <MapPin size={11} className="flex-shrink-0" />
                              <span className="text-truncate" style={{ maxWidth: 220 }} title={amb.stand_address}>
                                {amb.stand_address}
                              </span>
                            </div>
                          )}
                          {amb.created_at && (
                            <div className="d-flex align-items-center gap-1 mt-0.5" style={{ fontSize: 10.5, color: '#64748B' }}>
                              <Clock size={10} className="flex-shrink-0" />
                              <span>{formatDateTimeBn(amb.created_at)}</span>
                            </div>
                          )}
                        </td>
                        <td>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              color: typeInfo.color,
                              backgroundColor: typeInfo.bg,
                              fontWeight: 700,
                              fontSize: 11.5,
                              padding: '3px 8px',
                              borderRadius: 6,
                              lineHeight: 1.3
                            }}
                          >
                            {typeInfo.label}
                          </span>
                        </td>
                        <td>
                          <a
                            href={`tel:${amb.phone}`}
                            className="text-decoration-none fw-bold d-inline-flex align-items-center gap-1.5"
                            style={{ color: 'var(--admin-text, #0F172A)', fontSize: 13 }}
                          >
                            <Phone size={12} color="#059669" />
                            <span>{amb.phone}</span>
                          </a>
                          {amb.alt_phone && (
                            <div className="text-muted" style={{ fontSize: 11 }}>
                              বিকল্প: {amb.alt_phone}
                            </div>
                          )}
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--admin-text, #0F172A)', fontSize: 13 }}>
                            {amb.contact_person || '—'}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--admin-text, #0F172A)', fontSize: 12.5 }}>
                            {amb.district?.bangla_name || amb.district?.name || '—'}
                          </div>
                          {amb.upazila && (
                            <div className="text-muted" style={{ fontSize: 11 }}>
                              {amb.upazila.bangla_name || amb.upazila.name}
                            </div>
                          )}
                        </td>
                        <td>
                          {amb.status === 'approved' && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                padding: '3px 8px',
                                borderRadius: 6,
                                fontSize: 11.5,
                                fontWeight: 700,
                                background: '#ECFDF5',
                                color: '#059669',
                                border: '1px solid #A7F3D0'
                              }}
                            >
                              <CheckCircle2 size={12} />
                              অনুমোদিত
                            </span>
                          )}
                          {amb.status === 'pending' && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                padding: '3px 8px',
                                borderRadius: 6,
                                fontSize: 11.5,
                                fontWeight: 700,
                                background: '#FEF3C7',
                                color: '#D97706',
                                border: '1px solid #FDE68A'
                              }}
                            >
                              <AlertTriangle size={12} />
                              অপেক্ষমাণ
                            </span>
                          )}
                          {amb.status === 'rejected' && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                padding: '3px 8px',
                                borderRadius: 6,
                                fontSize: 11.5,
                                fontWeight: 700,
                                background: '#FEE2E2',
                                color: '#DC2626',
                                border: '1px solid #FECACA'
                              }}
                              title={amb.rejection_reason || ''}
                            >
                              <XCircle size={12} />
                              বাতিল
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right', paddingRight: 20 }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => setViewTarget(amb)}
                              title="পূর্ণাঙ্গ আবেদন ও তথ্য দেখুন"
                              aria-label="পূর্ণাঙ্গ আবেদন ও তথ্য দেখুন"
                              style={{
                                width: 30,
                                height: 30,
                                padding: 0,
                                borderRadius: 8,
                                background: '#EFF6FF',
                                color: '#2563EB',
                                border: '1px solid #BFDBFE',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              <Eye size={14} />
                            </button>
                            {amb.status !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => setApproveTarget(amb)}
                                title="অনুমোদন করুন"
                                aria-label="অনুমোদন করুন"
                                style={{
                                  width: 30,
                                  height: 30,
                                  padding: 0,
                                  borderRadius: 8,
                                  background: '#ECFDF5',
                                  color: '#059669',
                                  border: '1px solid #A7F3D0',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer',
                                  transition: 'all 0.15s ease'
                                }}
                              >
                                <Check size={15} strokeWidth={2.6} />
                              </button>
                            )}
                            {amb.status !== 'rejected' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectTarget(amb)
                                  setRejectionReason('')
                                  setRejectError('')
                                }}
                                title="বাতিল করুন"
                                aria-label="বাতিল করুন"
                                style={{
                                  width: 30,
                                  height: 30,
                                  padding: 0,
                                  borderRadius: 8,
                                  background: '#FEF2F2',
                                  color: '#DC2626',
                                  border: '1px solid #FECACA',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer',
                                  transition: 'all 0.15s ease'
                                }}
                              >
                                <X size={15} strokeWidth={2.6} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(amb)}
                              title="মুছে ফেলুন"
                              aria-label="মুছে ফেলুন"
                              style={{
                                width: 30,
                                height: 30,
                                padding: 0,
                                borderRadius: 8,
                                background: '#F8FAFC',
                                color: '#DC2626',
                                border: '1px solid #E2E8F0',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* ── NATIVE MOBILE AMBULANCE CARDS (≤ 640px) ── */}
            <div className="amb-mobile-list">
              <div className="amb-mobile-selectbar">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} onClick={toggleSelectAll}>
                  <TableCheckbox
                    checked={isAllSelected}
                    indeterminate={!isAllSelected && isSomeSelected}
                    onChange={toggleSelectAll}
                    title="এই পৃষ্ঠার সব নির্বাচন করুন"
                  />
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>
                    এই পৃষ্ঠার সব নির্বাচন করুন
                  </span>
                </div>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#64748B' }}>
                  পৃষ্ঠা {toBn(page)}
                </span>
              </div>

              {ambulances.map((amb, idx) => {
                const typeInfo = AMBULANCE_TYPES[amb.ambulance_type] || AMBULANCE_TYPES.basic
                const isSelected = selectedIds.includes(amb.id)
                const borderColor = amb.status === 'approved'
                  ? '#059669'
                  : amb.status === 'rejected'
                  ? '#DC2626'
                  : '#D97706'
                const locLabel = [
                  amb.upazila?.bangla_name || amb.upazila?.name,
                  amb.district?.bangla_name || amb.district?.name,
                ].filter(Boolean).join(', ')

                return (
                  <div
                    key={amb.id}
                    className={`amb-mobile-card ${isSelected ? 'selected' : ''}`}
                    style={{ borderLeftColor: borderColor }}
                  >
                    {/* Header: Checkbox + Name + Status Pill */}
                    <div className="amb-mcard-head">
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, minWidth: 0, flex: 1 }}>
                        <div style={{ paddingTop: 2 }}>
                          <TableCheckbox
                            checked={isSelected}
                            onChange={() => toggleSelectOne(amb.id)}
                            title={`${amb.service_name} নির্বাচন করুন`}
                          />
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <button
                            type="button"
                            onClick={() => setViewTarget(amb)}
                            className="amb-mcard-name"
                          >
                            {amb.service_name}
                          </button>
                          {amb.created_at && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10.5, color: '#64748B', marginTop: 2 }}>
                              <Clock size={10} style={{ flexShrink: 0 }} />
                              <span>{formatDateTimeBn(amb.created_at)}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div style={{ flexShrink: 0 }}>
                        {amb.status === 'approved' && (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 3,
                            padding: '2.5px 7px', borderRadius: 99, fontSize: 10.5, fontWeight: 800,
                            background: '#ECFDF5', color: '#059669', border: '1px solid #A7F3D0', whiteSpace: 'nowrap'
                          }}>
                            <CheckCircle2 size={11} /> অনুমোদিত
                          </span>
                        )}
                        {amb.status === 'pending' && (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 3,
                            padding: '2.5px 7px', borderRadius: 99, fontSize: 10.5, fontWeight: 800,
                            background: '#FEF3C7', color: '#D97706', border: '1px solid #FDE68A', whiteSpace: 'nowrap'
                          }}>
                            <AlertTriangle size={11} /> অপেক্ষমাণ
                          </span>
                        )}
                        {amb.status === 'rejected' && (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 3,
                            padding: '2.5px 7px', borderRadius: 99, fontSize: 10.5, fontWeight: 800,
                            background: '#FEE2E2', color: '#DC2626', border: '1px solid #FECACA', whiteSpace: 'nowrap'
                          }}>
                            <XCircle size={11} /> বাতিল
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Meta Chips */}
                    <div className="amb-mcard-chips">
                      <span
                        className="amb-mchip"
                        style={{ color: typeInfo.color, background: typeInfo.bg, borderColor: 'transparent', fontWeight: 700 }}
                      >
                        {typeInfo.label}
                      </span>

                      {amb.phone && (
                        <a href={`tel:${amb.phone}`} className="amb-mchip" style={{ color: '#0F172A', fontWeight: 700 }}>
                          <Phone size={11} color="#059669" />
                          {amb.phone}
                        </a>
                      )}

                      {amb.alt_phone && (
                        <a href={`tel:${amb.alt_phone}`} className="amb-mchip">
                          বিকল্প: {amb.alt_phone}
                        </a>
                      )}

                      {amb.contact_person && (
                        <span className="amb-mchip">
                          <User size={11} color="#64748B" />
                          {amb.contact_person}
                        </span>
                      )}

                      {locLabel && (
                        <span className="amb-mchip">
                          <MapPin size={11} color="#DC2626" />
                          {locLabel}
                        </span>
                      )}
                    </div>

                    {amb.stand_address && (
                      <div className="amb-mcard-stand">
                        <MapPin size={11} color="#64748B" style={{ flexShrink: 0, marginTop: 2 }} />
                        <span>{amb.stand_address}</span>
                      </div>
                    )}

                    {/* Action Footer */}
                    <div className="amb-mcard-footer">
                      <button
                        type="button"
                        onClick={() => setViewTarget(amb)}
                        className="amb-mact-btn amb-mact-view"
                      >
                        <Eye size={13} /> বিস্তারিত
                      </button>

                      {amb.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => setApproveTarget(amb)}
                          className="amb-mact-btn amb-mact-approve"
                        >
                          <Check size={13} strokeWidth={2.6} /> অনুমোদন
                        </button>
                      )}

                      {amb.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => {
                            setRejectTarget(amb)
                            setRejectionReason('')
                            setRejectError('')
                          }}
                          className="amb-mact-btn amb-mact-reject"
                        >
                          <X size={13} strokeWidth={2.6} /> বাতিল
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(amb)}
                        className="amb-mact-del"
                        title="মুছে ফেলুন"
                        aria-label="মুছে ফেলুন"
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
        </div>

        {/* ── Unified Modern Table Footer (Inside Card to eliminate gap) ── */}
        <TableFooter
          total={totalCount}
          currentPage={page}
          setCurrentPage={setPage}
          perPage={perPage}
          setPerPage={(val) => {
            setPerPage(val)
            setPage(1)
          }}
          perPageOptions={[10, 15, 25, 50, 100]}
        />
      </div>

      {/* ── View & Moderation Detail Modal ── */}
      <Modal show={Boolean(viewTarget)} onHide={() => setViewTarget(null)} centered size="lg" className="amb-view-modal">
        {viewTarget && (() => {
          const v = viewTarget
          const typeInfo = AMBULANCE_TYPES[v.ambulance_type] || AMBULANCE_TYPES.basic
          const wasUpdated = v.updated_at && v.created_at && (new Date(v.updated_at).getTime() - new Date(v.created_at).getTime() > 5000)
          const locationHierarchy = [
            v.division?.bangla_name || v.division?.name,
            v.district?.bangla_name || v.district?.name,
            v.upazila?.bangla_name || v.upazila?.name,
          ].filter(Boolean).join(' › ')

          return (
            <>
              <Modal.Header closeButton style={{ borderBottom: '1px solid var(--admin-border, #E2E8F0)', padding: '16px 20px' }}>
                <div className="d-flex align-items-center gap-3" style={{ minWidth: 0 }}>
                  <div className="amb-vmodal-icon" style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: typeInfo.bg,
                    color: typeInfo.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Truck size={22} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="d-flex align-items-center flex-wrap gap-2">
                      <Modal.Title className="amb-vmodal-title" style={{ fontSize: 17, fontWeight: 800, color: 'var(--admin-text, #0F172A)', margin: 0 }}>
                        {v.service_name}
                      </Modal.Title>
                      <span style={{
                        color: typeInfo.color,
                        backgroundColor: typeInfo.bg,
                        fontWeight: 700,
                        fontSize: 11,
                        padding: '2px 8px',
                        borderRadius: 6
                      }}>
                        {typeInfo.label}
                      </span>
                      {v.status === 'approved' && (
                        <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#ECFDF5', color: '#059669', border: '1px solid #A7F3D0' }}>
                          ✓ অনুমোদিত
                        </span>
                      )}
                      {v.status === 'pending' && (
                        <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#FEF3C7', color: '#D97706', border: '1px solid #FDE68A' }}>
                          ⌛ অপেক্ষমাণ
                        </span>
                      )}
                      {v.status === 'rejected' && (
                        <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#FEE2E2', color: '#DC2626', border: '1px solid #FECACA' }}>
                          ✕ বাতিলকৃত
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--admin-text-muted, #64748B)', marginTop: 2 }}>
                      ID: <strong>#{toBn(v.id)}</strong>
                      {v.public_id ? ` • Ref: ${v.public_id}` : ''}
                    </div>
                  </div>
                </div>
              </Modal.Header>

              <Modal.Body style={{ padding: '18px 20px', background: 'var(--admin-bg, #F8FAFC)' }}>
                {/* Registration & Audit Timeline Strip */}
                <div style={{
                  background: 'var(--admin-card-bg, #FFFFFF)',
                  border: '1px solid var(--admin-border, #E2E8F0)',
                  borderRadius: 12,
                  padding: '12px 14px',
                  marginBottom: 14,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                  gap: 12
                }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Calendar size={13} color="#0284C7" />
                      <span>নিবন্ধনের তারিখ ও সময়</span>
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--admin-text, #0F172A)', marginTop: 3 }}>
                      {formatDateTimeBn(v.created_at)}
                    </div>
                    {v.created_at && (
                      <div style={{ fontSize: 11, color: '#0284C7', fontWeight: 600 }}>
                        ({formatRelativeTimeBn(v.created_at)})
                      </div>
                    )}
                  </div>

                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Clock size={13} color="#D97706" />
                      <span>সর্বশেষ আপডেট</span>
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--admin-text, #0F172A)', marginTop: 3 }}>
                      {wasUpdated ? formatDateTimeBn(v.updated_at) : 'কোনো পরিবর্তন হয়নি'}
                    </div>
                    {wasUpdated && (
                      <div style={{ fontSize: 11, color: '#B45309', fontWeight: 600 }}>
                        ({formatRelativeTimeBn(v.updated_at)})
                      </div>
                    )}
                  </div>

                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <ShieldCheck size={13} color="#059669" />
                      <span>মডারেশন / যাচাই</span>
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--admin-text, #0F172A)', marginTop: 3 }}>
                      {v.approver?.name ? `${v.approver.name}` : 'এখনো যাচাই হয়নি'}
                    </div>
                    {v.approved_at && (
                      <div style={{ fontSize: 11, color: '#64748B' }}>
                        {formatDateTimeBn(v.approved_at)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Rejection Reason Alert (if rejected) */}
                {v.status === 'rejected' && v.rejection_reason && (
                  <div style={{
                    background: '#FEF2F2',
                    border: '1px solid #FECACA',
                    borderRadius: 10,
                    padding: '10px 14px',
                    marginBottom: 14,
                    fontSize: 12.5,
                    color: '#991B1B'
                  }}>
                    <strong>বাতিলের কারণ:</strong> {v.rejection_reason}
                  </div>
                )}

                {/* 2-Column Core Details */}
                <div className="row g-3 mb-3">
                  <div className="col-12 col-md-6">
                    <div style={{
                      background: 'var(--admin-card-bg, #FFFFFF)',
                      border: '1px solid var(--admin-border, #E2E8F0)',
                      borderRadius: 12,
                      padding: '14px 16px',
                      height: '100%'
                    }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: '#059669', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Phone size={14} />
                        <span>যোগাযোগ ও আবেদনকারী তথ্য</span>
                      </div>

                      <div style={{ fontSize: 12.5, marginBottom: 8 }}>
                        <div style={{ color: '#64748B', fontSize: 11 }}>জরুরি হটলাইন (যাচাইকৃত)</div>
                        <a href={`tel:${v.phone}`} className="fw-bold text-decoration-none d-inline-flex align-items-center gap-1" style={{ color: '#059669', fontSize: 14 }}>
                          <Phone size={13} /> {v.phone}
                        </a>
                      </div>

                      {v.alt_phone && (
                        <div style={{ fontSize: 12.5, marginBottom: 8 }}>
                          <div style={{ color: '#64748B', fontSize: 11 }}>বিকল্প মোবাইল (চালক/সহকারী)</div>
                          <a href={`tel:${v.alt_phone}`} className="fw-bold text-decoration-none" style={{ color: 'var(--admin-text, #0F172A)' }}>
                            {v.alt_phone}
                          </a>
                        </div>
                      )}

                      <div style={{ fontSize: 12.5, marginBottom: 8 }}>
                        <div style={{ color: '#64748B', fontSize: 11 }}>দায়িত্বপ্রাপ্ত প্রতিনিধি / চালক</div>
                        <div style={{ fontWeight: 700, color: 'var(--admin-text, #0F172A)' }}>{v.contact_person || '—'}</div>
                      </div>

                      {v.user && (
                        <div style={{
                          marginTop: 10,
                          paddingTop: 10,
                          borderTop: '1px dashed var(--admin-border, #CBD5E1)',
                          fontSize: 12
                        }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                            <User size={12} /> নিবন্ধিত ইউজার অ্যাকাউন্ট
                          </div>
                          <div style={{ fontWeight: 700, color: 'var(--admin-text, #0F172A)' }}>
                            {v.user.name} <span style={{ color: '#64748B', fontWeight: 500 }}>(ID: #{v.user.id})</span>
                          </div>
                          {v.user.phone && <div style={{ color: '#475569' }}>মোবাইল: {v.user.phone}</div>}
                          {v.user.email && (
                            <div style={{ color: '#475569', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Mail size={11} /> {v.user.email}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="col-12 col-md-6">
                    <div style={{
                      background: 'var(--admin-card-bg, #FFFFFF)',
                      border: '1px solid var(--admin-border, #E2E8F0)',
                      borderRadius: 12,
                      padding: '14px 16px',
                      height: '100%'
                    }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: '#DC2626', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <MapPin size={14} />
                        <span>অবস্থান, স্ট্যান্ড ও সিকিউরিটি</span>
                      </div>

                      <div style={{ fontSize: 12.5, marginBottom: 8 }}>
                        <div style={{ color: '#64748B', fontSize: 11 }}>এলাকা (বিভাগ › জেলা › উপজেলা)</div>
                        <div style={{ fontWeight: 700, color: 'var(--admin-text, #0F172A)' }}>{locationHierarchy || '—'}</div>
                      </div>

                      <div style={{ fontSize: 12.5, marginBottom: 10 }}>
                        <div style={{ color: '#64748B', fontSize: 11 }}>পূর্ণ স্ট্যান্ডের ঠিকানা</div>
                        <div style={{ fontWeight: 600, color: 'var(--admin-text, #0F172A)', lineHeight: 1.5 }}>
                          {v.stand_address || 'উল্লেখ করা হয়নি'}
                        </div>
                      </div>

                      <div style={{
                        marginTop: 10,
                        paddingTop: 10,
                        borderTop: '1px dashed var(--admin-border, #CBD5E1)',
                        fontSize: 11.5,
                        color: '#64748B'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <Globe size={12} />
                          <span>সাবমিশন IP: <strong style={{ color: 'var(--admin-text, #0F172A)' }}>{v.ip_address || '—'}</strong></span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Features & Notes Card */}
                <div style={{
                  background: 'var(--admin-card-bg, #FFFFFF)',
                  border: '1px solid var(--admin-border, #E2E8F0)',
                  borderRadius: 12,
                  padding: '14px 16px'
                }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#0F172A', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <FileText size={14} color="#0284C7" />
                    <span>উপলব্ধ সুবিধাসমূহ ও নোট</span>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: v.notes ? 10 : 0 }}>
                    {Array.isArray(v.features) && v.features.length > 0 ? (
                      v.features.map(f => (
                        <span key={f} style={{
                          background: '#FEF2F2',
                          color: '#991B1B',
                          border: '1px solid #FECACA',
                          padding: '3px 10px',
                          borderRadius: 99,
                          fontSize: 11.5,
                          fontWeight: 700
                        }}>
                          ✓ {FEATURE_LABELS[f] || f}
                        </span>
                      ))
                    ) : (
                      <span style={{ fontSize: 12, color: '#64748B' }}>কোনো বিশেষ সুবিধা নির্বাচন করা হয়নি</span>
                    )}
                  </div>

                  {v.notes && (
                    <div style={{
                      marginTop: 8,
                      paddingTop: 8,
                      borderTop: '1px dashed var(--admin-border, #CBD5E1)',
                      fontSize: 12.5,
                      color: 'var(--admin-text, #334155)',
                      lineHeight: 1.55
                    }}>
                      <strong>অতিরিক্ত নোট:</strong> {v.notes}
                    </div>
                  )}
                </div>
              </Modal.Body>

              <Modal.Footer className="amb-vmodal-footer" style={{ borderTop: '1px solid var(--admin-border, #E2E8F0)', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger d-inline-flex align-items-center justify-content-center gap-1 fw-bold amb-vmodal-del"
                  onClick={() => {
                    const target = v
                    setViewTarget(null)
                    setDeleteTarget(target)
                  }}
                >
                  <Trash2 size={13} />
                  <span>মুছে ফেলুন</span>
                </button>

                <div className="d-flex align-items-center gap-2 amb-vmodal-actions">
                  <button type="button" className="btn btn-sm btn-light fw-bold" onClick={() => setViewTarget(null)}>
                    বন্ধ করুন
                  </button>
                  {v.status !== 'rejected' && (
                    <button
                      type="button"
                      className="btn btn-sm btn-danger d-inline-flex align-items-center gap-1 fw-bold"
                      onClick={() => {
                        const target = v
                        setViewTarget(null)
                        setRejectTarget(target)
                        setRejectionReason(target.rejection_reason || '')
                        setRejectError('')
                      }}
                    >
                      <X size={14} />
                      <span>বাতিল করুন</span>
                    </button>
                  )}
                  {v.status !== 'approved' && (
                    <button
                      type="button"
                      className="btn btn-sm btn-success d-inline-flex align-items-center gap-1 fw-bold"
                      onClick={() => {
                        const target = v
                        setViewTarget(null)
                        setApproveTarget(target)
                      }}
                    >
                      <Check size={14} />
                      <span>অনুমোদন করুন</span>
                    </button>
                  )}
                </div>
              </Modal.Footer>
            </>
          )
        })()}
      </Modal>

      {/* ── Approve Modal ── */}
      <Modal show={Boolean(approveTarget)} onHide={() => setApproveTarget(null)} centered size="sm" className="amb-action-modal">
        <Modal.Header closeButton style={{ borderBottom: '1px solid var(--admin-border, #E2E8F0)' }}>
          <Modal.Title style={{ fontSize: 16, fontWeight: 800, color: '#059669' }}>
            অ্যাম্বুলেন্স অনুমোদন
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ fontSize: 13.5, color: 'var(--admin-text, #0F172A)' }}>
          আপনি কি নিশ্চিতভাবে <strong>{approveTarget?.service_name}</strong> অনুমোদন করতে চান? অনুমোদনের সাথে সাথে এটি পাবলিক অ্যাম্বুলেন্স ডিরেক্টরিতে সক্রিয় হয়ে যাবে।
        </Modal.Body>
        <Modal.Footer style={{ borderTop: '1px solid var(--admin-border, #E2E8F0)' }}>
          <button className="btn btn-sm btn-light" onClick={() => setApproveTarget(null)}>বাতিল</button>
          <button className="btn btn-sm btn-success fw-bold" onClick={handleApprove} disabled={approving}>
            {approving ? <Spinner size="sm" animation="border" /> : 'হ্যাঁ, অনুমোদন করুন'}
          </button>
        </Modal.Footer>
      </Modal>

      {/* ── Reject Modal ── */}
      <Modal show={Boolean(rejectTarget)} onHide={() => setRejectTarget(null)} centered className="amb-action-modal">
        <Modal.Header closeButton style={{ borderBottom: '1px solid var(--admin-border, #E2E8F0)' }}>
          <Modal.Title style={{ fontSize: 16, fontWeight: 800, color: '#DC2626' }}>
            আবেদন বাতিলের কারণ
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p style={{ fontSize: 13, color: 'var(--admin-text-muted, #475569)', marginBottom: 12 }}>
            <strong>{rejectTarget?.service_name}</strong>-এর আবেদনটি বাতিলের সুনির্দিষ্ট কারণ লিখুন:
          </p>
          {rejectError && (
            <div className="alert alert-danger py-2 px-3" style={{ fontSize: 12 }}>{rejectError}</div>
          )}
          <Form.Control
            as="textarea"
            rows={3}
            placeholder="যেমন: মোবাইল নম্বরে সংযোগ পাওয়া যায়নি বা তথ্যের ঘাটতি রয়েছে..."
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            style={{ fontSize: 13, borderRadius: 8 }}
          />
        </Modal.Body>
        <Modal.Footer style={{ borderTop: '1px solid var(--admin-border, #E2E8F0)' }}>
          <button className="btn btn-sm btn-light" onClick={() => setRejectTarget(null)}>বাতিল</button>
          <button className="btn btn-sm btn-danger fw-bold" onClick={handleReject} disabled={rejecting}>
            {rejecting ? <Spinner size="sm" animation="border" /> : 'বাতিল নিশ্চিত করুন'}
          </button>
        </Modal.Footer>
      </Modal>

      {/* ── Delete Modal ── */}
      <Modal show={Boolean(deleteTarget)} onHide={() => setDeleteTarget(null)} centered size="sm" className="amb-action-modal">
        <Modal.Header closeButton style={{ borderBottom: '1px solid var(--admin-border, #E2E8F0)' }}>
          <Modal.Title style={{ fontSize: 16, fontWeight: 800, color: '#DC2626' }}>
            রেকর্ড মুছে ফেলুন
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ fontSize: 13.5, color: 'var(--admin-text, #0F172A)' }}>
          আপনি কি নিশ্চিতভাবে <strong>{deleteTarget?.service_name}</strong> মুছে ফেলতে চান?
        </Modal.Body>
        <Modal.Footer style={{ borderTop: '1px solid var(--admin-border, #E2E8F0)' }}>
          <button className="btn btn-sm btn-light" onClick={() => setDeleteTarget(null)}>না</button>
          <button className="btn btn-sm btn-danger fw-bold" onClick={handleDelete} disabled={deleting}>
            {deleting ? <Spinner size="sm" animation="border" /> : 'মুছে ফেলুন'}
          </button>
        </Modal.Footer>
      </Modal>

      {/* ── Bulk Approve Modal ── */}
      <Modal show={showBulkApproveModal} onHide={() => setShowBulkApproveModal(false)} centered size="sm" className="amb-action-modal">
        <Modal.Header closeButton style={{ borderBottom: '1px solid var(--admin-border, #E2E8F0)' }}>
          <Modal.Title style={{ fontSize: 16, fontWeight: 800, color: '#059669' }}>
            একসাথে অনুমোদন
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ fontSize: 13.5, color: 'var(--admin-text, #0F172A)' }}>
          আপনি কি নিশ্চিতভাবে নির্বাচিত <strong>{toBn(selectedIds.length)}টি</strong> অ্যাম্বুলেন্স একসাথে অনুমোদন করতে চান?
        </Modal.Body>
        <Modal.Footer style={{ borderTop: '1px solid var(--admin-border, #E2E8F0)' }}>
          <button className="btn btn-sm btn-light" onClick={() => setShowBulkApproveModal(false)}>বাতিল</button>
          <button className="btn btn-sm btn-success fw-bold" onClick={handleBulkApprove} disabled={bulkApproving}>
            {bulkApproving ? <Spinner size="sm" animation="border" /> : `হ্যাঁ, অনুমোদন করুন (${toBn(selectedIds.length)})`}
          </button>
        </Modal.Footer>
      </Modal>

      {/* ── Bulk Delete Modal ── */}
      <Modal show={showBulkDeleteModal} onHide={() => setShowBulkDeleteModal(false)} centered size="sm" className="amb-action-modal">
        <Modal.Header closeButton style={{ borderBottom: '1px solid var(--admin-border, #E2E8F0)' }}>
          <Modal.Title style={{ fontSize: 16, fontWeight: 800, color: '#DC2626' }}>
            একসাথে মুছে ফেলুন
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ fontSize: 13.5, color: 'var(--admin-text, #0F172A)' }}>
          আপনি কি নিশ্চিতভাবে নির্বাচিত <strong>{toBn(selectedIds.length)}টি</strong> অ্যাম্বুলেন্স রেকর্ড মুছে ফেলতে চান?
        </Modal.Body>
        <Modal.Footer style={{ borderTop: '1px solid var(--admin-border, #E2E8F0)' }}>
          <button className="btn btn-sm btn-light" onClick={() => setShowBulkDeleteModal(false)}>না</button>
          <button className="btn btn-sm btn-danger fw-bold" onClick={handleBulkDelete} disabled={bulkDeleting}>
            {bulkDeleting ? <Spinner size="sm" animation="border" /> : `মুছে ফেলুন (${toBn(selectedIds.length)})`}
          </button>
        </Modal.Footer>
      </Modal>

      {/* ── Single-Row Interactive KPI Cards Responsive Styles ── */}
      <style>{`
        .appointment-kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
          margin-bottom: 16px;
        }

        @media (max-width: 991px) {
          .appointment-kpi-grid {
            display: flex;
            overflow-x: auto;
            flex-wrap: nowrap;
            scroll-snap-type: x mandatory;
            -webkit-overflow-scrolling: touch;
            padding-bottom: 6px;
            gap: 10px;
            scrollbar-width: thin;
          }
          .appointment-kpi-grid::-webkit-scrollbar {
            height: 4px;
          }
          .appointment-kpi-grid::-webkit-scrollbar-thumb {
            background: var(--admin-border, #CBD5E1);
            border-radius: 4px;
          }
        }

        .appointment-kpi-card {
          background: var(--admin-card-bg, #FFFFFF);
          border: 1.5px solid var(--admin-border, #E2E8F0);
          border-radius: 12px;
          padding: 10px 14px;
          cursor: pointer;
          transition: all 0.15s cubic-bezier(0.4, 0, 0.2, 1);
          display: flex;
          align-items: center;
          gap: 12px;
          position: relative;
          user-select: none;
          box-shadow: 0 1px 2px rgba(0,0,0,0.03);
          min-height: 58px;
          min-width: 0;
        }

        @media (max-width: 991px) {
          .appointment-kpi-card {
            flex: 0 0 170px;
            scroll-snap-align: start;
          }
        }

        .appointment-kpi-card:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.06);
          border-color: var(--kpi-color);
        }

        .appointment-kpi-card.active {
          border-color: var(--kpi-color);
          background: var(--kpi-bg);
          box-shadow: 0 2px 8px rgba(0,0,0,0.05);
        }

        .appointment-kpi-icon {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .appointment-kpi-content {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }

        .appointment-kpi-title {
          font-size: 11.5px;
          font-weight: 700;
          color: var(--admin-text-muted, #64748B);
          line-height: 1.2;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .appointment-kpi-card.active .appointment-kpi-title {
          color: var(--admin-text, #0F172A);
        }

        .appointment-kpi-value {
          font-size: 19px;
          font-weight: 800;
          line-height: 1.15;
          color: var(--admin-text, #0F172A);
          letter-spacing: -0.01em;
        }

        .appointment-kpi-card.active .appointment-kpi-value {
          color: var(--kpi-color);
        }

        .appointment-kpi-active-badge {
          position: absolute;
          top: 6px;
          right: 8px;
          font-size: 11px;
          font-weight: 900;
          color: var(--kpi-color);
        }

        .amb-mobile-list {
          display: none;
        }

        @media (max-width: 640px) {
          .amb-page-container {
            padding: 0 !important;
          }
          .amb-page-header {
            margin-bottom: 14px !important;
            gap: 10px !important;
            align-items: flex-start !important;
            flex-wrap: nowrap !important;
          }
          .amb-page-title {
            font-size: 18px !important;
            line-height: 1.25 !important;
          }
          .amb-page-sub {
            font-size: 12px !important;
            line-height: 1.4 !important;
          }
          .amb-header-refresh {
            padding: 6px 10px !important;
            font-size: 12px !important;
            flex-shrink: 0 !important;
            white-space: nowrap !important;
          }

          /* 2x2 Interactive KPI Grid (replaces horizontal scroll) */
          .admin-content .amb-page-container .appointment-kpi-grid {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            overflow-x: visible !important;
            padding-bottom: 0 !important;
            gap: 8px !important;
            margin-bottom: 12px !important;
          }
          .amb-page-container .appointment-kpi-card {
            flex: unset !important;
            width: 100% !important;
            padding: 9px 10px !important;
            gap: 9px !important;
            min-height: 54px !important;
            border-radius: 11px !important;
          }
          .amb-page-container .appointment-kpi-icon {
            width: 32px !important;
            height: 32px !important;
            border-radius: 9px !important;
          }
          .amb-page-container .appointment-kpi-title {
            font-size: 10.5px !important;
          }
          .amb-page-container .appointment-kpi-value {
            font-size: 17px !important;
          }

          /* ListToolbar single-row actions & 2-col filter drawer */
          .amb-list-toolbar .list-toolbar-primary {
            gap: 8px !important;
          }
          .amb-list-toolbar .list-toolbar-actions {
            width: 100% !important;
            display: flex !important;
            align-items: center !important;
            gap: 8px !important;
          }
          .amb-list-toolbar .list-toolbar-filter-btn {
            flex: 1 1 auto !important;
            justify-content: center !important;
          }
          .amb-list-toolbar .amb-filter-grid {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 8px !important;
            margin: 0 !important;
          }
          .amb-list-toolbar .amb-filter-col {
            width: 100% !important;
            max-width: 100% !important;
            padding: 0 !important;
          }
          .amb-list-toolbar .amb-filter-full {
            grid-column: 1 / -1 !important;
          }

          /* Data Card Header & Bulk Selection Bar */
          .amb-card-header {
            padding: 12px !important;
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 8px !important;
          }
          .amb-card-header-title h3 {
            font-size: 14px !important;
          }
          .amb-card-header-right {
            justify-content: space-between !important;
            gap: 8px !important;
          }
          .amb-bulk-bar {
            width: 100% !important;
            border-radius: 12px !important;
            padding: 8px 10px !important;
            justify-content: space-between !important;
            gap: 6px !important;
          }
          .amb-bulk-sep {
            display: none !important;
          }
          .amb-bulk-act-btn {
            flex: 1 1 auto !important;
            justify-content: center !important;
            padding: 6px 10px !important;
            font-size: 11.5px !important;
          }
          .amb-total-pill {
            font-size: 11.5px !important;
            padding: 3px 10px !important;
          }

          /* Swap desktop table for native mobile cards */
          .amb-table-wrap {
            display: none !important;
          }
          .amb-mobile-list {
            display: flex;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
          }
          .amb-mobile-selectbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 8px 10px;
            border-radius: 10px;
            background: #F8FAFC;
            border: 1px solid #E2E8F0;
            cursor: pointer;
          }
          .amb-mobile-card {
            background: #FFFFFF;
            border: 1px solid #E2E8F0;
            border-left-width: 4px;
            border-radius: 12px;
            padding: 11px 12px;
            box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          }
          .amb-mobile-card.selected {
            background: rgba(16, 185, 129, 0.05);
            border-color: #6EE7B7;
          }
          .amb-mcard-head {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
          }
          .amb-mcard-name {
            background: transparent;
            border: none;
            padding: 0;
            text-align: left;
            font-size: 13.5px;
            font-weight: 800;
            color: #0F172A;
            line-height: 1.3;
            cursor: pointer;
            word-break: break-word;
          }
          .amb-mcard-chips {
            display: flex;
            flex-wrap: wrap;
            gap: 5px;
            margin-top: 9px;
          }
          .amb-mchip {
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
          .amb-mcard-stand {
            margin-top: 7px;
            padding: 6px 8px;
            border-radius: 8px;
            background: #F8FAFC;
            border: 1px solid #F1F5F9;
            display: flex;
            align-items: flex-start;
            gap: 5px;
            font-size: 11px;
            color: #475569;
            line-height: 1.4;
          }
          .amb-mcard-footer {
            display: flex;
            align-items: center;
            gap: 6px;
            margin-top: 10px;
            padding-top: 9px;
            border-top: 1px solid #F1F5F9;
          }
          .amb-mact-btn {
            flex: 1 1 0;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            padding: 6px 8px;
            border-radius: 8px;
            font-size: 11.5px;
            font-weight: 700;
            cursor: pointer;
            white-space: nowrap;
          }
          .amb-mact-view {
            background: #EFF6FF;
            color: #2563EB;
            border: 1px solid #BFDBFE;
          }
          .amb-mact-approve {
            background: #059669;
            color: #FFFFFF;
            border: 1px solid #059669;
          }
          .amb-mact-reject {
            background: #FEF2F2;
            color: #DC2626;
            border: 1px solid #FECACA;
          }
          .amb-mact-del {
            width: 32px;
            height: 32px;
            padding: 0;
            border-radius: 8px;
            background: #F8FAFC;
            color: #DC2626;
            border: 1px solid #E2E8F0;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            flex-shrink: 0;
          }

          /* Modals mobile polish */
          .amb-view-modal .modal-header {
            padding: 12px 14px !important;
          }
          .amb-view-modal .amb-vmodal-icon {
            width: 36px !important;
            height: 36px !important;
            border-radius: 10px !important;
          }
          .amb-view-modal .amb-vmodal-title {
            font-size: 15px !important;
          }
          .amb-view-modal .modal-body {
            padding: 12px !important;
          }
          .amb-view-modal .amb-vmodal-footer {
            padding: 10px 12px !important;
            flex-direction: column-reverse !important;
            align-items: stretch !important;
            gap: 8px !important;
          }
          .amb-view-modal .amb-vmodal-actions {
            width: 100% !important;
            display: flex !important;
            flex-wrap: wrap !important;
            gap: 6px !important;
          }
          .amb-view-modal .amb-vmodal-actions button {
            flex: 1 1 auto !important;
            justify-content: center !important;
            white-space: nowrap !important;
          }
          .amb-view-modal .amb-vmodal-del {
            width: 100% !important;
          }

          .amb-action-modal .modal-header {
            padding: 12px 14px !important;
          }
          .amb-action-modal .modal-body {
            padding: 14px !important;
          }
          .amb-action-modal .modal-footer {
            padding: 10px 14px !important;
            display: flex !important;
            flex-wrap: nowrap !important;
            gap: 8px !important;
          }
          .amb-action-modal .modal-footer button {
            flex: 1 1 0 !important;
            margin: 0 !important;
            white-space: nowrap !important;
          }
        }
      `}</style>
    </div>
  )
}
