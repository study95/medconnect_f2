import React, { useState, useEffect, useMemo } from 'react'
import { 
  ClipboardCheck, 
  Search, 
  Filter, 
  Eye, 
  CheckCircle2, 
  Clock, 
  XCircle,
  AlertTriangle,
  Stethoscope,
  Building2,
  Users,
  ShieldCheck,
  RefreshCw,
  Phone,
  Mail,
  Calendar,
  Layers,
  ArrowRight
} from 'lucide-react'
import { toast } from 'react-hot-toast'
import { useAdminOnboardingQueue } from '../../../features/adminAgent/useAdminAgentQueries'
import OnboardingSplitViewer from '../../../features/adminAgent/components/OnboardingSplitViewer'
import ListToolbar from '../../../components/admin/ListToolbar'
import TableFooter from '../../../components/admin/TableFooter'
import EmptyState from '../../../components/common/EmptyState'
import { TableSkeleton } from '../../../components/common/Skeletons'
import CompactUlid from '../../../components/common/CompactUlid'
import useTableUrlFilters from '../../../hooks/useTableUrlFilters'
import { PulseLight } from '../../../components/common/NewItemPulseLight'

export default function OnboardingVerificationDeskPage() {
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [showFilters, setShowFilters] = useState(false)

  // Enterprise URL & session-synchronized filters
  const {
    filters,
    setFilter,
    resetFilters,
    search,
    setSearch,
    debouncedSearch,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    hasActiveFilters,
  } = useTableUrlFilters({
    initialFilters: {
      statusFilter: '',
      entityFilter: '',
    },
    aliases: {
      statusFilter: ['status'],
      entityFilter: ['entity_type', 'type'],
    },
    storageKey: 'admin_onboarding_desk_filters',
    defaultPerPage: 15,
  })

  const { statusFilter, entityFilter } = filters
  const setStatusFilter = (val) => setFilter('statusFilter', val)
  const setEntityFilter = (val) => setFilter('entityFilter', val)

  const queryParams = useMemo(() => {
    const params = { page: currentPage, per_page: perPage }
    if (statusFilter) params.status = statusFilter
    if (entityFilter) params.entity_type = entityFilter
    if (debouncedSearch && debouncedSearch.trim()) params.search = debouncedSearch.trim()
    return params
  }, [currentPage, perPage, statusFilter, entityFilter, debouncedSearch])

  const {
    queue,
    total,
    isLoading: loading,
    isFetching: refreshing,
    isError,
    error,
    refetch: fetchQueue,
  } = useAdminOnboardingQueue(queryParams)

  useEffect(() => {
    if (isError) {
      console.error('Failed to load onboarding queue:', error)
      toast.error(error?.response?.data?.message || 'Failed to fetch verification queue.', {
        id: 'onboarding-queue-error',
      })
    }
  }, [isError, error])

  // Keep open inspector modal synced if queue updates
  useEffect(() => {
    if (!selectedRequest) return
    const refreshed = queue.find((r) => r.id === selectedRequest.id)
    if (refreshed && refreshed !== selectedRequest) {
      setSelectedRequest(refreshed)
    }
  }, [queue])

  const clearFilters = () => {
    resetFilters()
  }

  // Live KPI Summary
  const stats = useMemo(() => {
    const totalCount = total || queue.length
    const pendingCount = queue.filter(r => r.status === 'submitted').length
    const underReviewCount = queue.filter(r => r.status === 'under_review').length
    const approvedCount = queue.filter(r => r.status === 'approved').length
    const flaggedCount = queue.filter(r => ['revision_requested', 'rejected'].includes(r.status)).length

    return { totalCount, pendingCount, underReviewCount, approvedCount, flaggedCount }
  }, [total, queue])

  const getInitials = (name) => {
    if (!name) return 'DR'
    const parts = name.trim().split(' ')
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
    return name.slice(0, 2).toUpperCase()
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'approved':
        return {
          label: 'Approved',
          bg: 'rgba(16, 185, 129, 0.1)',
          color: '#059669',
          border: '1px solid rgba(16, 185, 129, 0.3)',
          dot: '#10B981'
        }
      case 'rejected':
        return {
          label: 'Rejected',
          bg: 'rgba(239, 68, 68, 0.1)',
          color: '#DC2626',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          dot: '#EF4444'
        }
      case 'revision_requested':
        return {
          label: 'Revision Needed',
          bg: 'rgba(245, 158, 11, 0.1)',
          color: '#D97706',
          border: '1px solid rgba(245, 158, 11, 0.3)',
          dot: '#F59E0B'
        }
      case 'under_review':
        return {
          label: 'Under Review',
          bg: 'rgba(59, 130, 246, 0.1)',
          color: '#2563EB',
          border: '1px solid rgba(59, 130, 246, 0.3)',
          dot: '#3B82F6'
        }
      case 'revoked':
        return {
          label: 'Revoked',
          bg: 'rgba(168, 85, 247, 0.1)',
          color: '#7E22CE',
          border: '1px solid rgba(168, 85, 247, 0.3)',
          dot: '#A855F7'
        }
      case 'submitted':
      default:
        return {
          label: 'Pending Verification',
          bg: 'rgba(245, 158, 11, 0.12)',
          color: '#B45309',
          border: '1px solid rgba(245, 158, 11, 0.35)',
          dot: '#F59E0B'
        }
    }
  }

  return (
    <div className="admin-container ovd-page-container" style={{ animation: 'fadeIn 0.3s ease-out' }}>
      {/* ── Page Header ── */}
      <div className="admin-page-header ovd-page-header">
        <div>
          <div className="ovd-header-left" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="ovd-header-icon" style={{ 
              fontSize: 22, 
              width: 44, 
              height: 44, 
              borderRadius: 12, 
              background: 'linear-gradient(135deg, rgba(0, 184, 117, 0.15) 0%, rgba(2, 132, 199, 0.15) 100%)',
              border: '1px solid rgba(0, 184, 117, 0.3)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              📋
            </span>
            <div style={{ minWidth: 0 }}>
              <h2 className="admin-page-title ovd-header-title" style={{ color: 'var(--admin-text)', margin: 0, fontSize: 24, fontWeight: 800 }}>
                Onboarding Verification Desk
              </h2>
              <p className="admin-page-subtitle ovd-header-sub" style={{ color: 'var(--admin-text-muted)', margin: '4px 0 0', fontSize: 13 }}>
                Inspect doctor credentials, verify BMDC certificates, and provision live provider accounts
              </p>
            </div>
          </div>
        </div>

        <div className="admin-page-actions ovd-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            onClick={() => fetchQueue(true)}
            className="admin-btn admin-btn-outline"
            style={{
              height: 40,
              padding: '0 16px',
              borderRadius: 10,
              fontWeight: 700,
              fontSize: 13,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>Refresh Queue</span>
          </button>
        </div>
      </div>

      {/* ── KPI Stat Cards ── */}
      <div className="ovd-kpi-grid" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 16,
        marginBottom: 20,
      }}>
        {/* Pending Verification */}
        <div 
          onClick={() => setStatusFilter(statusFilter === 'submitted' ? '' : 'submitted')}
          className="admin-card ovd-kpi-card" 
          style={{ 
            padding: '18px 20px', 
            borderRadius: 14, 
            margin: 0,
            cursor: 'pointer',
            border: statusFilter === 'submitted' ? '2px solid #F59E0B' : '1px solid var(--admin-border)',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <span className="ovd-kpi-label" style={{ fontSize: 12, fontWeight: 700, color: 'var(--admin-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Pending Review
            </span>
            <div className="ovd-kpi-icon" style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(245, 158, 11, 0.12)', color: '#D97706', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Clock size={18} />
            </div>
          </div>
          <div className="ovd-kpi-val" style={{ fontSize: 28, fontWeight: 900, color: '#D97706', marginTop: 8, letterSpacing: '-0.02em' }}>
            {stats.pendingCount}
          </div>
          <div className="ovd-kpi-sub" style={{ fontSize: 12, color: 'var(--admin-text-muted)', marginTop: 4 }}>
            <span>Awaiting BMDC verification</span>
          </div>
        </div>

        {/* Under Review */}
        <div 
          onClick={() => setStatusFilter(statusFilter === 'under_review' ? '' : 'under_review')}
          className="admin-card ovd-kpi-card" 
          style={{ 
            padding: '18px 20px', 
            borderRadius: 14, 
            margin: 0,
            cursor: 'pointer',
            border: statusFilter === 'under_review' ? '2px solid #3B82F6' : '1px solid var(--admin-border)',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <span className="ovd-kpi-label" style={{ fontSize: 12, fontWeight: 700, color: 'var(--admin-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Under Review
            </span>
            <div className="ovd-kpi-icon" style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(59, 130, 246, 0.1)', color: '#3B82F6', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Eye size={18} />
            </div>
          </div>
          <div className="ovd-kpi-val" style={{ fontSize: 28, fontWeight: 900, color: '#3B82F6', marginTop: 8, letterSpacing: '-0.02em' }}>
            {stats.underReviewCount}
          </div>
          <div className="ovd-kpi-sub" style={{ fontSize: 12, color: 'var(--admin-text-muted)', marginTop: 4 }}>
            <span>Currently being audited</span>
          </div>
        </div>

        {/* Approved & Provisioned */}
        <div 
          onClick={() => setStatusFilter(statusFilter === 'approved' ? '' : 'approved')}
          className="admin-card ovd-kpi-card" 
          style={{ 
            padding: '18px 20px', 
            borderRadius: 14, 
            margin: 0,
            cursor: 'pointer',
            border: statusFilter === 'approved' ? '2px solid #10B981' : '1px solid var(--admin-border)',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <span className="ovd-kpi-label" style={{ fontSize: 12, fontWeight: 700, color: 'var(--admin-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Approved
            </span>
            <div className="ovd-kpi-icon" style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(16, 185, 129, 0.1)', color: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="ovd-kpi-val" style={{ fontSize: 28, fontWeight: 900, color: '#10B981', marginTop: 8, letterSpacing: '-0.02em' }}>
            {stats.approvedCount}
          </div>
          <div className="ovd-kpi-sub" style={{ fontSize: 12, color: 'var(--admin-text-muted)', marginTop: 4 }}>
            <span>Active licensed doctors</span>
          </div>
        </div>

        {/* Revisions & Flagged */}
        <div 
          onClick={() => setStatusFilter(statusFilter === 'revision_requested' ? '' : 'revision_requested')}
          className="admin-card ovd-kpi-card" 
          style={{ 
            padding: '18px 20px', 
            borderRadius: 14, 
            margin: 0,
            cursor: 'pointer',
            border: statusFilter === 'revision_requested' ? '2px solid #EF4444' : '1px solid var(--admin-border)',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <span className="ovd-kpi-label" style={{ fontSize: 12, fontWeight: 700, color: 'var(--admin-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Flagged / Revision
            </span>
            <div className="ovd-kpi-icon" style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <AlertTriangle size={18} />
            </div>
          </div>
          <div className="ovd-kpi-val" style={{ fontSize: 28, fontWeight: 900, color: stats.flaggedCount > 0 ? '#EF4444' : 'var(--admin-text)', marginTop: 8, letterSpacing: '-0.02em' }}>
            {stats.flaggedCount}
          </div>
          <div className="ovd-kpi-sub" style={{ fontSize: 12, color: 'var(--admin-text-muted)', marginTop: 4 }}>
            <span>Returned for correction</span>
          </div>
        </div>
      </div>

      {/* ── Enterprise Toolbar ── */}
      <ListToolbar
        className="ovd-list-toolbar"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search candidate by name, BMDC, phone, or request code..."
        onRefresh={() => fetchQueue(true)}
        refreshing={refreshing || loading}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters(p => !p)}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        activeFilters={[
          statusFilter && { 
            key: 'status', 
            label: `Status: ${statusFilter.replace(/_/g, ' ').toUpperCase()}`, 
            onRemove: () => setStatusFilter('') 
          },
          entityFilter && {
            key: 'entity',
            label: `Type: ${entityFilter.toUpperCase()}`,
            onRemove: () => setEntityFilter('')
          }
        ].filter(Boolean)}
      >
        <div className="ovd-filter-field" style={{ minWidth: 160 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Status Filter
          </label>
          <select
            className="status-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              width: '100%',
              height: 40,
              background: 'var(--admin-card-bg)',
              border: '1px solid var(--admin-border)',
              color: 'var(--admin-text)',
              borderRadius: 8,
              padding: '0 12px',
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            <option value="">All Statuses</option>
            <option value="submitted">Pending Verification</option>
            <option value="under_review">Under Review</option>
            <option value="approved">Approved & Provisioned</option>
            <option value="revision_requested">Revision Requested</option>
            <option value="rejected">Rejected</option>
            <option value="revoked">Revoked / Clawbacked</option>
          </select>
        </div>

        <div className="ovd-filter-field" style={{ minWidth: 140 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Entity Type
          </label>
          <select
            className="status-select"
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            style={{
              width: '100%',
              height: 40,
              background: 'var(--admin-card-bg)',
              border: '1px solid var(--admin-border)',
              color: 'var(--admin-text)',
              borderRadius: 8,
              padding: '0 12px',
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            <option value="">All Provider Types</option>
            <option value="doctor">Doctors</option>
            <option value="hospital">Hospitals</option>
          </select>
        </div>
      </ListToolbar>

      {/* ── Main Queue Table Card ── */}
      <div className="admin-card ovd-list-card" style={{ overflow: 'hidden', marginTop: 16 }}>
        <div
          className="admin-card-header ovd-card-header"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid var(--admin-border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h3 className="admin-card-title" style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--admin-text)' }}>
              Provider Applications Queue
            </h3>
            <span style={{
              fontSize: 11,
              fontWeight: 800,
              background: 'rgba(0, 184, 117, 0.1)',
              color: '#00B875',
              padding: '3px 8px',
              borderRadius: 6,
            }}>
              {total} Applications
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 12, color: 'var(--admin-text-muted)' }}>
              Showing Page {currentPage}
            </span>
          </div>
        </div>

        <div className="admin-card-body" style={{ padding: 0 }}>
          {loading && queue.length === 0 ? (
            <TableSkeleton
              rowCount={6}
              columnWidths={['160px', '240px', '140px', '180px', '160px', '130px', '120px']}
              headers={['Request Code', 'Provider Candidate', 'Registration', 'Submitting Agent', 'Submission Date', 'Status', 'Actions']}
            />
          ) : queue.length === 0 ? (
            <EmptyState
              hasFilters={Boolean(statusFilter || entityFilter || search)}
              searchQuery={search}
              onClearFilters={clearFilters}
              onClearSearch={() => setSearch('')}
              icon="📋"
              title="No verification requests found"
              description={search || statusFilter ? 'Try adjusting your search criteria or resetting filters.' : 'All provider applications have been processed and settled.'}
            />
          ) : (
            <>
            {/* Mobile Verification Queue Cards (≤ 640px) */}
            <div className="ovd-mobile-list">
              {queue.map((req) => {
                const badge = getStatusBadge(req.status)
                const payload = req.payload || {}
                const isAudited = ['approved', 'rejected', 'revoked'].includes(req.status)

                return (
                  <div
                    key={req.id}
                    className="ovd-mobile-item"
                    style={{ borderLeft: `3.5px solid ${badge.dot}` }}
                  >
                    <div className="ovd-mobile-top">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                        <div className="ovd-mobile-avatar">
                          {getInitials(payload.name)}
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            {(req.status === 'submitted' || req.status === 'under_review') && (
                              <PulseLight size={7} title="নতুন / ভেরিফিকেশন অপেক্ষমাণ" />
                            )}
                            <div className="ovd-mobile-name" onClick={() => setSelectedRequest(req)}>
                              {payload.name || 'Unnamed Candidate'}
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 5, marginTop: 3 }}>
                            <span className="ovd-code-pill">{req.request_code}</span>
                            <span className="ovd-entity-pill">{req.entity_type || 'doctor'}</span>
                          </div>
                        </div>
                      </div>

                      <span
                        className="ovd-status-pill"
                        style={{ background: badge.bg, color: badge.color, border: badge.border }}
                      >
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: badge.dot }} />
                        {badge.label}
                      </span>
                    </div>

                    <div className="ovd-mobile-chips">
                      <span className="ovd-chip ovd-chip-blue">
                        <Stethoscope size={11} />
                        {payload.bmdc || payload.license_number || 'N/A'}
                      </span>
                      {(payload.degree || payload.fee) && (
                        <span className="ovd-chip">
                          {payload.degree || 'MBBS'}{payload.fee ? ` • ৳${payload.fee}` : ''}
                        </span>
                      )}
                      <span className="ovd-chip">
                        💼 {req.agent?.user?.name || `Agent #${req.agent_id}`} ({req.agent?.agent_code || 'N/A'})
                      </span>
                    </div>

                    <div className="ovd-mobile-footer">
                      <span style={{ fontSize: 11.5, color: 'var(--admin-text-muted)', fontWeight: 600 }}>
                        {req.created_at ? new Date(req.created_at).toLocaleDateString() : 'Recent'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedRequest(req)}
                        className={isAudited ? 'ovd-action-btn ovd-action-outline' : 'ovd-action-btn ovd-action-primary'}
                      >
                        <Eye size={13} />
                        <span>{isAudited ? 'View Details' : 'Verify & Review'}</span>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="admin-table-wrapper ovd-desktop-table">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ paddingLeft: 20 }}>Request Code</th>
                    <th>Provider Candidate</th>
                    <th>Registration No.</th>
                    <th>Submitting Agent</th>
                    <th>Submission Date</th>
                    <th style={{ textAlign: 'center' }}>Status</th>
                    <th style={{ textAlign: 'right', paddingRight: 20 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {queue.map((req) => {
                    const badge = getStatusBadge(req.status)
                    const payload = req.payload || {}
                    const isSelected = selectedRequest?.id === req.id

                    return (
                      <tr 
                        key={req.id} 
                        style={{ 
                          background: isSelected ? 'rgba(0, 184, 117, 0.05)' : undefined,
                          transition: 'background 0.15s' 
                        }}
                      >
                        {/* Request Code */}
                        <td style={{ paddingLeft: 20 }}>
                          <span style={{
                            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                            fontSize: 13,
                            fontWeight: 800,
                            color: '#00B875',
                            background: 'rgba(0, 184, 117, 0.08)',
                            border: '1px solid rgba(0, 184, 117, 0.2)',
                            padding: '3px 8px',
                            borderRadius: 6,
                            display: 'inline-block'
                          }}>
                            {req.request_code}
                          </span>
                          <div style={{ fontSize: 11, color: 'var(--admin-text-muted)', marginTop: 4, textTransform: 'uppercase' }}>
                            {req.entity_type}
                          </div>
                        </td>

                        {/* Provider Candidate */}
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div style={{
                              width: 38,
                              height: 38,
                              borderRadius: 10,
                              background: 'linear-gradient(135deg, #00B875 0%, #0284c7 100%)',
                              color: '#ffffff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 800,
                              fontSize: 13,
                              flexShrink: 0,
                              boxShadow: '0 2px 6px rgba(0, 184, 117, 0.25)',
                            }}>
                              {getInitials(payload.name)}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, color: 'var(--admin-text)', fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                                {(req.status === 'submitted' || req.status === 'under_review') && (
                                  <PulseLight size={8} title="নতুন / ভেরিফিকেশন অপেক্ষমাণ" />
                                )}
                                <span>{payload.name || 'Unnamed Candidate'}</span>
                              </div>
                              <div style={{ fontSize: 11.5, color: 'var(--admin-text-muted)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span>{payload.degree || 'MBBS'}</span>
                                {payload.fee && <span>• ৳{payload.fee}</span>}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* BMDC Registration */}
                        <td>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(2, 132, 199, 0.08)', border: '1px solid rgba(2, 132, 199, 0.2)', padding: '4px 10px', borderRadius: 8 }}>
                            <Stethoscope size={13} color="#0284C7" />
                            <span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 800, color: '#0284C7' }}>
                              {payload.bmdc || payload.license_number || 'N/A'}
                            </span>
                          </div>
                        </td>

                        {/* Submitting Agent */}
                        <td>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--admin-text)' }}>
                              {req.agent?.user?.name || `Agent #${req.agent_id}`}
                            </div>
                            <div style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--admin-text-muted)', marginTop: 2 }}>
                              {req.agent?.agent_code || 'AGT-N/A'}
                            </div>
                          </div>
                        </td>

                        {/* Submission Date */}
                        <td>
                          <div style={{ fontSize: 12.5, color: 'var(--admin-text)' }}>
                            {req.created_at ? new Date(req.created_at).toLocaleDateString() : 'Recent'}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--admin-text-muted)', marginTop: 2 }}>
                            {req.created_at ? new Date(req.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </div>
                        </td>

                        {/* Status */}
                        <td style={{ textAlign: 'center' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '4px 12px',
                              borderRadius: 20,
                              fontSize: 11.5,
                              fontWeight: 700,
                              background: badge.bg,
                              color: badge.color,
                              border: badge.border,
                            }}
                          >
                            <span style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: badge.dot,
                              boxShadow: `0 0 6px ${badge.dot}`
                            }} />
                            {badge.label}
                          </span>
                        </td>

                        {/* Actions */}
                        <td style={{ textAlign: 'right', paddingRight: 20 }}>
                          {['approved', 'rejected', 'revoked'].includes(req.status) ? (
                            <button
                              onClick={() => setSelectedRequest(req)}
                              className="admin-btn admin-btn-sm"
                              style={{
                                height: 32,
                                padding: '0 14px',
                                fontSize: 12,
                                fontWeight: 600,
                                borderRadius: 8,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                background: 'var(--admin-bg, #F1F5F9)',
                                border: '1px solid var(--admin-border, #CBD5E1)',
                                color: 'var(--admin-text, #334155)',
                                cursor: 'pointer'
                              }}
                            >
                              <Eye size={13} />
                              <span>View Details</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => setSelectedRequest(req)}
                              className="admin-btn admin-btn-sm admin-btn-primary"
                              style={{
                                height: 32,
                                padding: '0 14px',
                                fontSize: 12,
                                fontWeight: 700,
                                borderRadius: 8,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                boxShadow: '0 2px 8px rgba(0, 184, 117, 0.25)',
                                cursor: 'pointer'
                              }}
                            >
                              <Eye size={13} />
                              <span>Verify &amp; Review</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>

        {/* ── Table Footer & Pagination ── */}
        {!loading && queue.length > 0 && (
          <TableFooter
            total={total}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            perPage={perPage}
            setPerPage={setPerPage}
          />
        )}
      </div>

      {/* ── Split-Screen Inspector Modal ── */}
      {selectedRequest && (
        <OnboardingSplitViewer
          request={selectedRequest}
          onClose={() => setSelectedRequest(null)}
          onDecisionComplete={() => {
            setSelectedRequest(null)
            fetchQueue(true)
            window.dispatchEvent(new Event('unread-count-sync'))
          }}
        />
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        .ovd-mobile-list {
          display: none !important;
        }

        @media (max-width: 640px) {
          .ovd-page-header {
            gap: 10px !important;
            margin-bottom: 14px !important;
          }
          .ovd-header-left {
            align-items: flex-start !important;
          }
          .ovd-header-icon {
            width: 38px !important;
            height: 38px !important;
            font-size: 18px !important;
            border-radius: 10px !important;
            margin-top: 2px;
          }
          .ovd-header-title {
            font-size: 18px !important;
          }
          .ovd-header-sub {
            font-size: 12px !important;
          }
          .ovd-header-actions {
            display: none !important;
          }
          .admin-content .ovd-page-container .ovd-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 10px !important;
            margin-bottom: 14px !important;
          }
          .ovd-kpi-card {
            padding: 12px !important;
            border-radius: 12px !important;
          }
          .ovd-kpi-label {
            font-size: 10.5px !important;
          }
          .ovd-kpi-icon {
            width: 28px !important;
            height: 28px !important;
            border-radius: 8px !important;
          }
          .ovd-kpi-val {
            font-size: 22px !important;
            margin-top: 6px !important;
          }
          .ovd-kpi-sub {
            font-size: 10.5px !important;
            line-height: 1.3;
          }
          .ovd-list-toolbar .list-toolbar-primary {
            gap: 8px !important;
          }
          .ovd-list-toolbar .list-toolbar-actions {
            width: 100% !important;
            margin-left: 0 !important;
            flex-wrap: nowrap !important;
            gap: 8px !important;
          }
          .ovd-list-toolbar .list-toolbar-filter-btn {
            flex: 1 1 auto !important;
            justify-content: center !important;
            height: 36px !important;
            padding: 0 12px !important;
            font-size: 12.5px !important;
          }
          .ovd-list-toolbar .list-toolbar-refresh-btn {
            width: 36px !important;
            height: 36px !important;
            padding: 0 !important;
            justify-content: center !important;
            flex-shrink: 0 !important;
          }
          .ovd-list-toolbar .list-toolbar-filters-panel {
            margin-top: 10px !important;
            padding: 10px !important;
            border-top: none !important;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
            border-radius: 10px;
          }
          .ovd-list-toolbar .list-toolbar-filters-grid {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 8px !important;
          }
          .ovd-list-toolbar .ovd-filter-field {
            min-width: 0 !important;
            width: 100% !important;
          }
          .ovd-list-toolbar .ovd-filter-field label {
            font-size: 10px !important;
            margin-bottom: 4px !important;
          }
          .ovd-list-toolbar .ovd-filter-field select {
            height: 36px !important;
            padding: 0 8px !important;
            font-size: 12px !important;
          }
          .ovd-list-card {
            margin-top: 12px !important;
            border-radius: 14px !important;
          }
          .ovd-card-header {
            padding: 12px 14px !important;
            flex-direction: row !important;
            align-items: center !important;
          }
          .ovd-desktop-table {
            display: none !important;
          }
          .ovd-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
            background: var(--admin-card-bg, #ffffff);
          }
          .ovd-mobile-item {
            display: flex;
            flex-direction: column;
            gap: 9px;
            padding: 12px;
            border-radius: 12px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
          }
          .ovd-mobile-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
          }
          .ovd-mobile-avatar {
            width: 38px;
            height: 38px;
            border-radius: 10px;
            background: linear-gradient(135deg, #00B875 0%, #0284c7 100%);
            color: #ffffff;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 800;
            font-size: 13px;
            flex-shrink: 0;
          }
          .ovd-mobile-name {
            font-size: 14px;
            font-weight: 800;
            color: var(--admin-text, #0f172a);
            line-height: 1.25;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            cursor: pointer;
          }
          .ovd-code-pill {
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 10.5px;
            font-weight: 800;
            color: #00B875;
            background: rgba(0, 184, 117, 0.1);
            border: 1px solid rgba(0, 184, 117, 0.22);
            padding: 1px 6px;
            border-radius: 5px;
          }
          .ovd-entity-pill {
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            color: var(--admin-text-muted, #64748b);
            background: var(--admin-card-bg, #ffffff);
            border: 1px solid var(--admin-border, #e2e8f0);
            padding: 1px 6px;
            border-radius: 5px;
          }
          .ovd-status-pill {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            padding: 3px 8px;
            border-radius: 999px;
            font-size: 10.5px;
            font-weight: 700;
            white-space: nowrap;
            flex-shrink: 0;
          }
          .ovd-mobile-chips {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 5px;
          }
          .ovd-chip {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 11px;
            font-weight: 600;
            color: var(--admin-text, #334155);
            background: var(--admin-card-bg, #ffffff);
            border: 1px solid var(--admin-border, #e2e8f0);
            padding: 2px 8px;
            border-radius: 999px;
            max-width: 100%;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .ovd-chip-blue {
            background: rgba(2, 132, 199, 0.08);
            color: #0284C7;
            border-color: rgba(2, 132, 199, 0.22);
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-weight: 700;
          }
          .ovd-mobile-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding-top: 8px;
            border-top: 1px dashed var(--admin-border, #e2e8f0);
          }
          .ovd-action-btn {
            height: 32px;
            padding: 0 12px;
            border-radius: 8px;
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 5px;
            white-space: nowrap;
          }
          .ovd-action-primary {
            border: none;
            background: #00B875;
            color: #ffffff;
            box-shadow: 0 2px 6px rgba(0, 184, 117, 0.25);
          }
          .ovd-action-outline {
            border: 1px solid var(--admin-border, #cbd5e1);
            background: var(--admin-card-bg, #ffffff);
            color: var(--admin-text, #334155);
          }
        }
      `}} />
    </div>
  )
}
