import React, { useState, useEffect } from 'react'
import {
  Briefcase,
  Search,
  RefreshCw,
  Eye,
  X,
  CheckCircle2,
  XCircle,
  Clock,
  Star,
  FileText,
  ExternalLink,
  Copy,
  Check,
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  UserCheck,
  Trash2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import agentRecruitmentApi from '../../../api/agentRecruitmentApi'
import {
  useAdminAgentApplications,
  useUpdateAgentApplicationStatus,
  useApproveAgentApplication,
  useBulkAgentApplicationsAction,
} from '../../../features/adminAgent/useAdminAgentQueries'
import useDebounce from '../../../hooks/useDebounce'
import TableFooter from '../../../components/admin/TableFooter'

const STATUS_BADGE = {
  submitted: { label: 'New / Submitted', bg: '#E0F2FE', color: '#0369A1' },
  under_review: { label: 'Under Review', bg: '#FEF3C7', color: '#B45309' },
  shortlisted: { label: 'Shortlisted', bg: '#EDE9FE', color: '#6D28D9' },
  approved: { label: 'Approved', bg: '#D1FAE5', color: '#047857' },
  rejected: { label: 'Rejected', bg: '#FEE2E2', color: '#B91C1C' },
}

export default function AgentApplicationsPage() {
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 250)
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [selectedIds, setSelectedIds] = useState([])

  // Detail modal
  const [selected, setSelected] = useState(null)
  const [adminNotes, setAdminNotes] = useState('')
  const [rejectionReason, setRejectionReason] = useState('')
  const [showRejectBox, setShowRejectBox] = useState(false)
  const [approvedCreds, setApprovedCreds] = useState(null)
  const [copiedPwd, setCopiedPwd] = useState(false)

  // Private document blob previews
  const [docUrls, setDocUrls] = useState({})
  const [docsLoading, setDocsLoading] = useState(false)

  const {
    items,
    total,
    counts,
    isLoading: loading,
    isFetching,
    isError,
    error,
    refetch: loadList,
  } = useAdminAgentApplications({
    status: statusFilter,
    search: debouncedSearch.trim() || undefined,
    page: currentPage,
    per_page: perPage,
  })

  const statusMutation = useUpdateAgentApplicationStatus()
  const approveMutation = useApproveAgentApplication()
  const bulkMutation = useBulkAgentApplicationsAction()
  const busy = statusMutation.isPending || approveMutation.isPending
  const bulkBusy = bulkMutation.isPending

  useEffect(() => {
    if (isError) {
      toast.error(error?.response?.data?.message || 'Failed to load agent applications', {
        id: 'agent-apps-load-error',
      })
    }
  }, [isError, error])

  useEffect(() => {
    setCurrentPage(1)
  }, [statusFilter, debouncedSearch, perPage])

  useEffect(() => {
    setSelectedIds([])
  }, [statusFilter, debouncedSearch, currentPage, perPage])

  const allOnPageSelected = items.length > 0 && items.every((it) => selectedIds.includes(it.id))

  const toggleSelectAll = () => {
    if (allOnPageSelected) {
      setSelectedIds([])
    } else {
      setSelectedIds(items.map((it) => it.id))
    }
  }

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const handleBulkAction = async (action) => {
    if (selectedIds.length === 0) return
    if (action === 'delete' && !window.confirm(`Delete ${selectedIds.length} selected application(s)? (Approved applications will be kept safe.)`)) {
      return
    }
    try {
      const res = await bulkMutation.mutateAsync({ ids: selectedIds, action })
      toast.success(res?.message || 'Bulk action completed')
      setSelectedIds([])
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Bulk action failed')
    }
  }

  // Load private KYC & CV blobs when modal opens
  useEffect(() => {
    let cancelled = false
    const createdUrls = []

    Object.values(docUrls).forEach((u) => URL.revokeObjectURL(u))
    setDocUrls({})
    setApprovedCreds(null)
    setShowRejectBox(false)
    setRejectionReason('')
    setCopiedPwd(false)

    if (!selected) return
    setAdminNotes(selected.admin_notes || '')

    const types = [
      selected.nid_front_path ? 'nid_front' : null,
      selected.nid_back_path ? 'nid_back' : null,
      selected.photo_path ? 'photo' : null,
      selected.cv_path ? 'cv' : null,
    ].filter(Boolean)

    if (types.length === 0) return

    setDocsLoading(true)
    Promise.all(
      types.map(async (docType) => {
        try {
          const blob = await agentRecruitmentApi.fetchDocumentBlob(selected.id, docType)
          const url = URL.createObjectURL(blob)
          createdUrls.push(url)
          return [docType, url]
        } catch {
          return [docType, null]
        }
      })
    ).then((pairs) => {
      if (cancelled) return
      const map = {}
      pairs.forEach(([k, v]) => {
        if (v) map[k] = v
      })
      setDocUrls(map)
      setDocsLoading(false)
    })

    return () => {
      cancelled = true
      createdUrls.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [selected?.id])

  const handleStatusChange = async (targetStatus) => {
    if (!selected) return
    if (targetStatus === 'rejected' && !rejectionReason.trim()) {
      toast.error('Please enter a rejection reason.')
      return
    }
    try {
      const res = await statusMutation.mutateAsync({
        id: selected.id,
        payload: {
          status: targetStatus,
          admin_notes: adminNotes,
          rejection_reason: targetStatus === 'rejected' ? rejectionReason.trim() : undefined,
        },
      })
      toast.success(res.message || 'Status updated')
      setSelected(res.data)
      setShowRejectBox(false)
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Status update failed')
    }
  }

  const handleApprove = async () => {
    if (!selected) return
    if (!window.confirm(`Approve ${selected.full_name} and automatically create an active Field Agent account + Wallet?`)) {
      return
    }
    try {
      const res = await approveMutation.mutateAsync({
        id: selected.id,
        payload: {
          admin_notes: adminNotes,
        },
      })
      toast.success('Agent account created successfully!')
      setSelected(res.data.application)
      setApprovedCreds({
        agent_code: res.data.agent?.public_id || res.data.agent?.agent_code,
        phone: res.data.agent?.user?.phone || selected.phone,
        email: res.data.agent?.user?.email || selected.email,
        temporary_password: res.data.temporary_password,
        existing_user_reused: res.data.existing_user_reused,
      })
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Approval failed')
    }
  }

  const copyCredentials = () => {
    if (!approvedCreds) return
    const text = `Agent Code: ${approvedCreds.agent_code}\nPhone: ${approvedCreds.phone}\nEmail: ${approvedCreds.email}${approvedCreds.temporary_password ? `\nPassword: ${approvedCreds.temporary_password}` : '\n(Uses existing account password)'}`
    navigator.clipboard?.writeText(text)
    setCopiedPwd(true)
    setTimeout(() => setCopiedPwd(false), 2000)
  }

  return (
    <div className="aa-page-container" style={{ padding: '20px 24px 48px', maxWidth: 1220, margin: '0 auto' }}>
      {/* Header */}
      <div className="aa-page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 20 }}>
        <div className="aa-header-left" style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: '1 1 240px' }}>
          <div className="aa-header-icon" style={{ width: 44, height: 44, borderRadius: 12, flexShrink: 0, background: 'linear-gradient(135deg, #0284C7, #059669)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Briefcase size={22} />
          </div>
          <div style={{ minWidth: 0 }}>
            <h1 className="aa-header-title" style={{ margin: 0, fontSize: 22, fontWeight: 900, color: 'var(--admin-text, #0F172A)', lineHeight: 1.25 }}>
              Agent Applications (Recruitment Desk)
            </h1>
            <p className="aa-header-sub" style={{ margin: '2px 0 0', fontSize: 13, color: '#64748B' }}>
              Review public career applications, verify private NID/CV documents, shortlist, and provision Field Agents
            </p>
          </div>
        </div>

        <button
          type="button"
          className="aa-refresh-desktop"
          onClick={() => loadList()}
          disabled={isFetching}
          style={{ height: 38, padding: '0 14px', borderRadius: 10, border: '1px solid var(--admin-border, #CBD5E1)', background: 'var(--admin-card-bg, #FFFFFF)', color: 'var(--admin-text, #0F172A)', fontWeight: 700, fontSize: 13, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}
        >
          <RefreshCw size={15} className={isFetching ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* ATS Pipeline Status Tabs + Search */}
      <div className="aa-controls-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div className="aa-status-tabs" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            { key: 'all', label: 'All' },
            { key: 'submitted', label: 'New' },
            { key: 'under_review', label: 'Under Review' },
            { key: 'shortlisted', label: 'Shortlisted' },
            { key: 'approved', label: 'Approved' },
            { key: 'rejected', label: 'Rejected' },
          ].map((t) => {
            const active = statusFilter === t.key
            return (
              <button
                key={t.key}
                type="button"
                className="aa-status-tab"
                onClick={() => setStatusFilter(t.key)}
                style={{
                  padding: '7px 13px',
                  borderRadius: 9,
                  border: active ? '1px solid #0284C7' : '1px solid var(--admin-border, #E2E8F0)',
                  background: active ? '#0284C7' : 'var(--admin-card-bg, #FFFFFF)',
                  color: active ? '#FFFFFF' : 'var(--admin-text, #334155)',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {t.label}
                <span style={{ padding: '1px 6px', borderRadius: 999, fontSize: 11, background: active ? 'rgba(255,255,255,0.22)' : '#F1F5F9', color: active ? '#FFFFFF' : '#475569' }}>
                  {counts[t.key] ?? 0}
                </span>
              </button>
            )
          })}
        </div>

        <div className="aa-search-row" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="aa-search-wrap" style={{ position: 'relative', minWidth: 260, flex: 1 }}>
            <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code, name, phone, NID..."
              style={{ width: '100%', height: 38, padding: '0 12px 0 34px', borderRadius: 10, border: '1px solid var(--admin-border, #CBD5E1)', background: 'var(--admin-card-bg, #FFFFFF)', color: 'var(--admin-text, #0F172A)', fontSize: 13, boxSizing: 'border-box' }}
            />
          </div>
          <button
            type="button"
            className="aa-refresh-mobile"
            onClick={() => loadList()}
            disabled={isFetching}
            title="Refresh"
            style={{ display: 'none', width: 38, height: 38, borderRadius: 10, border: '1px solid var(--admin-border, #CBD5E1)', background: 'var(--admin-card-bg, #FFFFFF)', color: 'var(--admin-text, #0F172A)', cursor: 'pointer', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
          >
            <RefreshCw size={15} className={isFetching ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Bulk Selection Action Bar */}
      {selectedIds.length > 0 && (
        <div className="aa-bulk-bar" style={{ marginBottom: 14, padding: '10px 16px', borderRadius: 12, background: '#ECFDF5', border: '1px solid #A7F3D0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: '#065F46' }}>
            {selectedIds.length} টি আবেদন সিলেক্ট করা হয়েছে
          </div>
          <div className="aa-bulk-actions" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" disabled={bulkBusy} onClick={() => handleBulkAction('under_review')} style={{ height: 32, padding: '0 11px', borderRadius: 8, border: '1px solid #F59E0B', background: '#FFFBEB', color: '#B45309', fontWeight: 700, fontSize: 12, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
              <Clock size={13} /> Under Review
            </button>
            <button type="button" disabled={bulkBusy} onClick={() => handleBulkAction('shortlisted')} style={{ height: 32, padding: '0 11px', borderRadius: 8, border: '1px solid #7C3AED', background: '#F5F3FF', color: '#6D28D9', fontWeight: 700, fontSize: 12, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
              <Star size={13} /> Shortlist
            </button>
            <button type="button" disabled={bulkBusy} onClick={() => handleBulkAction('delete')} style={{ height: 32, padding: '0 11px', borderRadius: 8, border: '1px solid #EF4444', background: '#FEF2F2', color: '#DC2626', fontWeight: 700, fontSize: 12, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
              <Trash2 size={13} /> Delete
            </button>
            <button type="button" onClick={() => setSelectedIds([])} style={{ height: 32, padding: '0 10px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#475569', fontWeight: 600, fontSize: 12, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="aa-list-card" style={{ background: 'var(--admin-card-bg, #FFFFFF)', borderRadius: 14, border: '1px solid var(--admin-border, #E2E8F0)', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#64748B' }}>Loading applications...</div>
        ) : items.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#64748B' }}>No agent applications found.</div>
        ) : (
          <>
          {/* Mobile Application Cards (≤ 640px) */}
          <div className="aa-mobile-list">
            <div className="aa-mobile-selectbar">
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', margin: 0 }}>
                <input
                  type="checkbox"
                  checked={allOnPageSelected}
                  onChange={toggleSelectAll}
                  style={{ width: 16, height: 16, accentColor: '#059669', cursor: 'pointer' }}
                />
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--admin-text-muted, #64748B)' }}>
                  Select all on page
                </span>
              </label>
              <span className="aa-count-pill">{total} Applications</span>
            </div>

            {items.map((app) => {
              const badge = STATUS_BADGE[app.status] || STATUS_BADGE.submitted
              const isChecked = selectedIds.includes(app.id)
              const territory = [app.upazila?.name, app.district?.name].filter(Boolean).join(', ')

              return (
                <div
                  key={app.id}
                  className="aa-mobile-item"
                  style={{
                    borderLeft: `3.5px solid ${badge.color}`,
                    background: isChecked ? 'rgba(16, 185, 129, 0.06)' : undefined,
                  }}
                >
                  <div className="aa-mobile-top">
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, minWidth: 0, flex: 1 }}>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelectOne(app.id)}
                        aria-label={`Select ${app.application_code}`}
                        style={{ width: 16, height: 16, accentColor: '#059669', cursor: 'pointer', marginTop: 3, flexShrink: 0 }}
                      />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div className="aa-mobile-name" onClick={() => setSelected(app)}>
                          {app.full_name}
                        </div>
                        <div className="aa-mobile-code">{app.application_code}</div>
                      </div>
                    </div>

                    <span className="aa-status-pill" style={{ background: badge.bg, color: badge.color }}>
                      {badge.label}
                    </span>
                  </div>

                  <div className="aa-mobile-chips">
                    {app.phone && (
                      <a href={`tel:${app.phone}`} className="aa-chip">
                        <Phone size={11} color="#059669" /> {app.phone}
                      </a>
                    )}
                    {territory && (
                      <span className="aa-chip">
                        <MapPin size={11} color="#0284C7" /> {territory}
                      </span>
                    )}
                    <span className="aa-chip">
                      💼 {app.experience_years} yrs exp
                    </span>
                    {app.email && (
                      <span className="aa-chip">
                        <Mail size={11} /> {app.email}
                      </span>
                    )}
                  </div>

                  <div className="aa-mobile-footer">
                    <span style={{ fontSize: 11.5, color: 'var(--admin-text-muted, #64748B)', fontWeight: 600 }}>
                      Applied: {app.created_at ? new Date(app.created_at).toLocaleDateString() : '—'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelected(app)}
                      className="aa-review-btn"
                    >
                      <Eye size={13} /> Review
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="aa-desktop-table" style={{ overflowX: 'auto' }}>
            <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--admin-bg, #F8FAFC)', fontSize: 11.5, textTransform: 'uppercase', color: '#64748B' }}>
                  <th style={{ width: 42, textAlign: 'center', padding: '12px 10px' }}>
                    <input
                      type="checkbox"
                      checked={allOnPageSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all applications"
                      style={{ width: 16, height: 16, accentColor: '#059669', cursor: 'pointer' }}
                    />
                  </th>
                  <th style={{ textAlign: 'left', padding: '12px 14px' }}>Tracking Code</th>
                  <th style={{ textAlign: 'left', padding: '12px 14px' }}>Applicant</th>
                  <th style={{ textAlign: 'left', padding: '12px 14px' }}>Territory</th>
                  <th style={{ textAlign: 'center', padding: '12px 12px' }}>Experience</th>
                  <th style={{ textAlign: 'center', padding: '12px 12px' }}>Status</th>
                  <th style={{ textAlign: 'left', padding: '12px 14px' }}>Applied</th>
                  <th style={{ textAlign: 'right', padding: '12px 16px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((app) => {
                  const badge = STATUS_BADGE[app.status] || STATUS_BADGE.submitted
                  const isChecked = selectedIds.includes(app.id)
                  return (
                    <tr key={app.id} style={{ borderTop: '1px solid var(--admin-border, #E2E8F0)', background: isChecked ? 'rgba(16, 185, 129, 0.05)' : undefined }}>
                      <td style={{ textAlign: 'center', padding: '13px 10px' }}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOne(app.id)}
                          aria-label={`Select ${app.application_code}`}
                          style={{ width: 16, height: 16, accentColor: '#059669', cursor: 'pointer' }}
                        />
                      </td>
                      <td style={{ padding: '13px 14px', fontFamily: 'monospace', fontWeight: 800, fontSize: 12.5, color: '#0284C7' }}>
                        {app.application_code}
                      </td>
                      <td style={{ padding: '13px 14px' }}>
                        <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--admin-text, #0F172A)' }}>{app.full_name}</div>
                        <div style={{ fontSize: 12, color: '#64748B' }}>{app.phone} • {app.email}</div>
                      </td>
                      <td style={{ padding: '13px 14px', fontSize: 12.5, color: '#475569' }}>
                        {[app.upazila?.name, app.district?.name].filter(Boolean).join(', ') || '—'}
                      </td>
                      <td style={{ padding: '13px 12px', textAlign: 'center', fontSize: 12.5, fontWeight: 700 }}>
                        {app.experience_years} yrs
                      </td>
                      <td style={{ padding: '13px 12px', textAlign: 'center' }}>
                        <span style={{ padding: '4px 10px', borderRadius: 999, fontSize: 11.5, fontWeight: 700, background: badge.bg, color: badge.color }}>
                          {badge.label}
                        </span>
                      </td>
                      <td style={{ padding: '13px 14px', fontSize: 12, color: '#64748B' }}>
                        {app.created_at ? new Date(app.created_at).toLocaleDateString() : '—'}
                      </td>
                      <td style={{ padding: '13px 16px', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => setSelected(app)}
                          style={{ height: 32, padding: '0 12px', borderRadius: 8, border: '1px solid rgba(2,132,199,0.3)', background: 'rgba(2,132,199,0.08)', color: '#0284C7', fontWeight: 700, fontSize: 12, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                        >
                          <Eye size={13} /> Review
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          </>
        )}

        {/* Unified Enterprise Pagination Footer (same as Appointment page) */}
        {!loading && total > 0 && (
          <TableFooter
            total={total}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            perPage={perPage}
            setPerPage={setPerPage}
          />
        )}
      </div>

      {/* Applicant Review Modal */}
      {selected && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1050, background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onClick={() => setSelected(null)}
        >
          <div
            className="aa-modal-box"
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 820, maxHeight: '90vh', display: 'flex', flexDirection: 'column', borderRadius: 16, background: 'var(--admin-card-bg, #FFFFFF)', border: '1px solid var(--admin-border, #E2E8F0)', overflow: 'hidden' }}
          >
            {/* Modal Header */}
            <div className="aa-modal-header" style={{ padding: '16px 22px', borderBottom: '1px solid var(--admin-border, #E2E8F0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexShrink: 0 }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <h3 className="aa-modal-title" style={{ margin: 0, fontSize: 17, fontWeight: 800, color: 'var(--admin-text, #0F172A)', lineHeight: 1.3 }}>
                  {selected.full_name} — <span style={{ fontFamily: 'monospace', color: '#0284C7' }}>{selected.application_code}</span>
                </h3>
                <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                  NID: <strong>{selected.nid_number}</strong> • Payout: <strong style={{ textTransform: 'uppercase' }}>{selected.payout_method || 'N/A'}</strong> ({selected.payout_account_number || '—'})
                </div>
              </div>
              <button type="button" onClick={() => setSelected(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748B', flexShrink: 0, padding: 4 }}>
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="aa-modal-body" style={{ padding: 20, overflowY: 'auto', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* One-Time Approved Credentials Banner */}
              {approvedCreds && (
                <div style={{ padding: 16, borderRadius: 12, background: '#ECFDF5', border: '1.5px solid #10B981', flexShrink: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <strong style={{ color: '#065F46', fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <UserCheck size={17} /> Agent Account Provisioned (One-Time Credentials)
                    </strong>
                    <button type="button" onClick={copyCredentials} style={{ padding: '5px 10px', borderRadius: 7, border: '1px solid #059669', background: '#FFFFFF', color: '#059669', fontWeight: 700, fontSize: 12, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      {copiedPwd ? <Check size={13} /> : <Copy size={13} />} {copiedPwd ? 'Copied' : 'Copy Credentials'}
                    </button>
                  </div>
                  <div style={{ fontSize: 13, color: '#064E3B', fontFamily: 'monospace', lineHeight: 1.7 }}>
                    Agent Code: <strong>{approvedCreds.agent_code}</strong><br />
                    Phone: <strong>{approvedCreds.phone}</strong> | Email: <strong>{approvedCreds.email}</strong><br />
                    {approvedCreds.temporary_password
                      ? <>Temporary Password: <strong>{approvedCreds.temporary_password}</strong> (Save now — shown once)</>
                      : <>Existing user account reused (keeps existing password)</>}
                  </div>
                </div>
              )}

              {/* Info Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 13, flexShrink: 0 }}>
                <div style={{ padding: 14, borderRadius: 10, background: 'var(--admin-bg, #F8FAFC)', border: '1px solid var(--admin-border, #E2E8F0)' }}>
                  <div style={{ fontWeight: 800, marginBottom: 8 }}>Contact &amp; Education</div>
                  <div><Phone size={12} /> {selected.phone}</div>
                  <div><Mail size={12} /> {selected.email}</div>
                  <div>Education: {selected.education || '—'}</div>
                  <div>Address: {selected.address || '—'}</div>
                </div>
                <div style={{ padding: 14, borderRadius: 10, background: 'var(--admin-bg, #F8FAFC)', border: '1px solid var(--admin-border, #E2E8F0)' }}>
                  <div style={{ fontWeight: 800, marginBottom: 8 }}>Territory &amp; Experience</div>
                  <div><MapPin size={12} /> {[selected.upazila?.name, selected.district?.name, selected.division?.name].filter(Boolean).join(', ') || '—'}</div>
                  <div>Experience: {selected.experience_years} years ({selected.current_occupation || '—'})</div>
                  <div>Referral: {selected.referral_agent_code || 'None'}</div>
                </div>
              </div>

              {selected.cover_note && (
                <div style={{ padding: 12, borderRadius: 10, background: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: 13, flexShrink: 0 }}>
                  <strong>Cover Note:</strong> {selected.cover_note}
                </div>
              )}

              {/* Private KYC & CV Previews */}
              <div style={{ flexShrink: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ShieldCheck size={15} color="#059669" /> Private KYC &amp; CV Documents
                </div>
                {docsLoading ? (
                  <div style={{ padding: 18, textAlign: 'center', fontSize: 12.5, color: '#64748B' }}>Loading private documents...</div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
                    {[
                      { key: 'nid_front', label: 'NID Front' },
                      { key: 'nid_back', label: 'NID Back' },
                      { key: 'photo', label: 'Applicant Photo' },
                      { key: 'cv', label: 'CV / Resume (PDF)' },
                    ].filter((d) => docUrls[d.key]).map((d) => (
                      <div key={d.key} style={{ border: '1px solid #E2E8F0', borderRadius: 10, overflow: 'hidden', background: '#0F172A' }}>
                        <div style={{ padding: '6px 10px', background: '#F8FAFC', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, fontWeight: 700 }}>
                          <span>{d.label}</span>
                          <a href={docUrls[d.key]} target="_blank" rel="noopener noreferrer" style={{ color: '#0284C7', display: 'inline-flex', alignItems: 'center', gap: 3, textDecoration: 'none' }}>
                            <ExternalLink size={11} /> Open
                          </a>
                        </div>
                        {d.key === 'cv' ? (
                          <div style={{ padding: 20, textAlign: 'center', color: '#E2E8F0', fontSize: 12 }}>
                            <FileText size={24} style={{ margin: '0 auto 6px' }} />
                            PDF Attached
                          </div>
                        ) : (
                          <img src={docUrls[d.key]} alt={d.label} style={{ width: '100%', height: 130, objectFit: 'cover', display: 'block' }} />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Admin Notes */}
              {selected.status !== 'approved' && (
                <div style={{ flexShrink: 0 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 5 }}>Admin Interview / Review Notes</label>
                  <textarea
                    rows={2}
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Internal review or phone interview notes..."
                    style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 13 }}
                  />
                </div>
              )}

              {showRejectBox && (
                <div style={{ padding: 12, borderRadius: 10, background: '#FEF2F2', border: '1px solid #FECACA', flexShrink: 0 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#991B1B', marginBottom: 5 }}>Rejection Reason (shown on public tracker) *</label>
                  <input
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="e.g., NID image unclear / Territory currently full"
                    style={{ width: '100%', height: 36, padding: '0 10px', borderRadius: 8, border: '1px solid #FCA5A5', fontSize: 13 }}
                  />
                  <div style={{ marginTop: 8, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button type="button" onClick={() => setShowRejectBox(false)} style={{ padding: '6px 12px', borderRadius: 7, border: '1px solid #CBD5E1', background: '#fff', fontSize: 12, cursor: 'pointer' }}>Cancel</button>
                    <button type="button" disabled={busy} onClick={() => handleStatusChange('rejected')} style={{ padding: '6px 14px', borderRadius: 7, border: 'none', background: '#DC2626', color: '#fff', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                      Confirm Rejection
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer ATS Actions */}
            {selected.status !== 'approved' && (
              <div className="aa-modal-footer" style={{ padding: '14px 22px', borderTop: '1px solid var(--admin-border, #E2E8F0)', background: 'var(--admin-bg, #F8FAFC)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, flexShrink: 0 }}>
                <div className="aa-modal-status-btns" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" disabled={busy} onClick={() => handleStatusChange('under_review')} style={{ height: 36, padding: '0 12px', borderRadius: 8, border: '1px solid #F59E0B', background: '#FFFBEB', color: '#B45309', fontWeight: 700, fontSize: 12.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5, whiteSpace: 'nowrap' }}>
                    <Clock size={14} /> Under Review
                  </button>
                  <button type="button" disabled={busy} onClick={() => handleStatusChange('shortlisted')} style={{ height: 36, padding: '0 12px', borderRadius: 8, border: '1px solid #7C3AED', background: '#F5F3FF', color: '#6D28D9', fontWeight: 700, fontSize: 12.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5, whiteSpace: 'nowrap' }}>
                    <Star size={14} /> Shortlist
                  </button>
                  <button type="button" disabled={busy} onClick={() => setShowRejectBox(true)} style={{ height: 36, padding: '0 12px', borderRadius: 8, border: '1px solid #EF4444', background: '#FEF2F2', color: '#DC2626', fontWeight: 700, fontSize: 12.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5, whiteSpace: 'nowrap' }}>
                    <XCircle size={14} /> Reject
                  </button>
                </div>

                <button
                  type="button"
                  className="aa-modal-approve-btn"
                  disabled={busy || selected.status === 'rejected'}
                  onClick={handleApprove}
                  style={{ height: 38, padding: '0 18px', borderRadius: 9, border: 'none', background: selected.status === 'rejected' ? '#94A3B8' : '#059669', color: '#FFFFFF', fontWeight: 800, fontSize: 13, cursor: busy || selected.status === 'rejected' ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, whiteSpace: 'nowrap' }}
                >
                  <CheckCircle2 size={15} /> Approve &amp; Create Agent
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        .aa-mobile-list {
          display: none !important;
        }
        .aa-status-tabs::-webkit-scrollbar {
          display: none;
        }

        @media (max-width: 768px) {
          .aa-page-container {
            padding: 0 0 28px !important;
          }
        }

        @media (max-width: 640px) {
          .aa-page-header {
            margin-bottom: 14px !important;
            gap: 10px !important;
          }
          .aa-header-left {
            align-items: flex-start !important;
          }
          .aa-header-icon {
            width: 38px !important;
            height: 38px !important;
            border-radius: 10px !important;
            margin-top: 2px;
          }
          .aa-header-title {
            font-size: 17.5px !important;
          }
          .aa-header-sub {
            font-size: 12px !important;
          }
          .aa-refresh-desktop {
            display: none !important;
          }
          .aa-refresh-mobile {
            display: inline-flex !important;
          }
          .aa-controls-bar {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 10px !important;
            margin-bottom: 14px !important;
          }
          .aa-status-tabs {
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
            gap: 6px !important;
            padding: 6px;
            border-radius: 12px;
            background: var(--admin-card-bg, #ffffff);
            border: 1px solid var(--admin-border, #e2e8f0);
          }
          .aa-status-tab {
            width: 100%;
            justify-content: center !important;
            padding: 7px 4px !important;
            font-size: 11px !important;
            gap: 4px !important;
            border-radius: 8px !important;
            overflow: hidden;
          }
          .aa-status-tab > span {
            font-size: 10px !important;
            padding: 1px 5px !important;
            flex-shrink: 0;
          }
          .aa-search-row {
            width: 100%;
          }
          .aa-search-wrap {
            min-width: 0 !important;
          }
          .aa-bulk-bar {
            padding: 10px 12px !important;
            flex-direction: column !important;
            align-items: stretch !important;
          }
          .aa-bulk-actions {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 6px !important;
          }
          .aa-bulk-actions > button {
            width: 100%;
          }
          .aa-desktop-table {
            display: none !important;
          }
          .aa-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
            background: var(--admin-card-bg, #ffffff);
          }
          .aa-mobile-selectbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 7px 10px;
            border-radius: 10px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
          }
          .aa-count-pill {
            font-size: 11px;
            font-weight: 700;
            color: #059669;
            background: rgba(16, 185, 129, 0.12);
            border: 1px solid rgba(16, 185, 129, 0.25);
            padding: 2px 9px;
            border-radius: 999px;
            white-space: nowrap;
          }
          .aa-mobile-item {
            display: flex;
            flex-direction: column;
            gap: 9px;
            padding: 12px;
            border-radius: 12px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
          }
          .aa-mobile-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
          }
          .aa-mobile-name {
            font-size: 14px;
            font-weight: 800;
            color: var(--admin-text, #0f172a);
            line-height: 1.25;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            cursor: pointer;
          }
          .aa-mobile-code {
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 11.5px;
            font-weight: 800;
            color: #0284C7;
            margin-top: 2px;
          }
          .aa-status-pill {
            display: inline-flex;
            align-items: center;
            padding: 3px 8px;
            border-radius: 999px;
            font-size: 10.5px;
            font-weight: 700;
            white-space: nowrap;
            flex-shrink: 0;
          }
          .aa-mobile-chips {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 5px;
          }
          .aa-chip {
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
            text-decoration: none;
          }
          .aa-mobile-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding-top: 8px;
            border-top: 1px dashed var(--admin-border, #e2e8f0);
          }
          .aa-review-btn {
            height: 32px;
            padding: 0 12px;
            border-radius: 8px;
            border: 1px solid rgba(2, 132, 199, 0.3);
            background: rgba(2, 132, 199, 0.08);
            color: #0284C7;
            font-weight: 700;
            font-size: 12px;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 5px;
          }
          /* Review Modal Mobile Polish */
          .aa-modal-header {
            padding: 14px 16px !important;
            align-items: flex-start !important;
          }
          .aa-modal-title {
            font-size: 15px !important;
          }
          .aa-modal-body {
            padding: 14px 16px !important;
            gap: 12px !important;
          }
          .aa-modal-footer {
            padding: 12px 14px !important;
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 8px !important;
          }
          .aa-modal-status-btns {
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
            gap: 6px !important;
          }
          .aa-modal-status-btns > button {
            padding: 0 6px !important;
            font-size: 11px !important;
            gap: 3px !important;
            width: 100%;
          }
          .aa-modal-approve-btn {
            width: 100% !important;
            height: 40px !important;
          }
        }
      `}} />
    </div>
  )
}
