import React, { useState, useEffect, useCallback } from 'react'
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
import TableFooter from '../../../components/admin/TableFooter'

const STATUS_BADGE = {
  submitted: { label: 'New / Submitted', bg: '#E0F2FE', color: '#0369A1' },
  under_review: { label: 'Under Review', bg: '#FEF3C7', color: '#B45309' },
  shortlisted: { label: 'Shortlisted', bg: '#EDE9FE', color: '#6D28D9' },
  approved: { label: 'Approved', bg: '#D1FAE5', color: '#047857' },
  rejected: { label: 'Rejected', bg: '#FEE2E2', color: '#B91C1C' },
}

export default function AgentApplicationsPage() {
  const [items, setItems] = useState([])
  const [counts, setCounts] = useState({ all: 0, submitted: 0, under_review: 0, shortlisted: 0, approved: 0, rejected: 0 })
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [total, setTotal] = useState(0)
  const [selectedIds, setSelectedIds] = useState([])
  const [bulkBusy, setBulkBusy] = useState(false)
  const [loading, setLoading] = useState(true)

  // Detail modal
  const [selected, setSelected] = useState(null)
  const [adminNotes, setAdminNotes] = useState('')
  const [rejectionReason, setRejectionReason] = useState('')
  const [showRejectBox, setShowRejectBox] = useState(false)
  const [busy, setBusy] = useState(false)
  const [approvedCreds, setApprovedCreds] = useState(null)
  const [copiedPwd, setCopiedPwd] = useState(false)

  // Private document blob previews
  const [docUrls, setDocUrls] = useState({})
  const [docsLoading, setDocsLoading] = useState(false)

  const loadList = useCallback(async () => {
    setLoading(true)
    try {
      const res = await agentRecruitmentApi.getApplications({
        status: statusFilter,
        search: search.trim() || undefined,
        page: currentPage,
        per_page: perPage,
      })
      setItems(res?.data || [])
      setTotal(res?.pagination?.total ?? (res?.data?.length || 0))
      if (res?.counts) setCounts(res.counts)
      setSelectedIds([])
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load agent applications')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, search, currentPage, perPage])

  useEffect(() => {
    setCurrentPage(1)
  }, [statusFilter, search, perPage])

  useEffect(() => {
    const t = setTimeout(() => loadList(), 200)
    return () => clearTimeout(t)
  }, [loadList])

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
    setBulkBusy(true)
    try {
      const res = await agentRecruitmentApi.bulkAction(selectedIds, action)
      toast.success(res?.message || 'Bulk action completed')
      setSelectedIds([])
      loadList()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Bulk action failed')
    } finally {
      setBulkBusy(false)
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
    setBusy(true)
    try {
      const res = await agentRecruitmentApi.updateApplicationStatus(selected.id, {
        status: targetStatus,
        admin_notes: adminNotes,
        rejection_reason: targetStatus === 'rejected' ? rejectionReason.trim() : undefined,
      })
      toast.success(res.message || 'Status updated')
      setSelected(res.data)
      setShowRejectBox(false)
      loadList()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Status update failed')
    } finally {
      setBusy(false)
    }
  }

  const handleApprove = async () => {
    if (!selected) return
    if (!window.confirm(`Approve ${selected.full_name} and automatically create an active Field Agent account + Wallet?`)) {
      return
    }
    setBusy(true)
    try {
      const res = await agentRecruitmentApi.approveApplication(selected.id, {
        admin_notes: adminNotes,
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
      loadList()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Approval failed')
    } finally {
      setBusy(false)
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
    <div style={{ padding: '20px 24px 48px', maxWidth: 1220, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg, #0284C7, #059669)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Briefcase size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: 'var(--admin-text, #0F172A)' }}>
              Agent Applications (Recruitment Desk)
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#64748B' }}>
              Review public career applications, verify private NID/CV documents, shortlist, and provision Field Agents
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadList}
          disabled={loading}
          style={{ height: 38, padding: '0 14px', borderRadius: 10, border: '1px solid var(--admin-border, #CBD5E1)', background: 'var(--admin-card-bg, #FFFFFF)', color: 'var(--admin-text, #0F172A)', fontWeight: 700, fontSize: 13, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* ATS Pipeline Status Tabs + Search */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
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

        <div style={{ position: 'relative', minWidth: 260 }}>
          <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search code, name, phone, NID..."
            style={{ width: '100%', height: 38, padding: '0 12px 0 34px', borderRadius: 10, border: '1px solid var(--admin-border, #CBD5E1)', background: 'var(--admin-card-bg, #FFFFFF)', color: 'var(--admin-text, #0F172A)', fontSize: 13 }}
          />
        </div>
      </div>

      {/* Bulk Selection Action Bar */}
      {selectedIds.length > 0 && (
        <div style={{ marginBottom: 14, padding: '10px 16px', borderRadius: 12, background: '#ECFDF5', border: '1px solid #A7F3D0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: '#065F46' }}>
            {selectedIds.length} টি আবেদন সিলেক্ট করা হয়েছে
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" disabled={bulkBusy} onClick={() => handleBulkAction('under_review')} style={{ height: 32, padding: '0 11px', borderRadius: 8, border: '1px solid #F59E0B', background: '#FFFBEB', color: '#B45309', fontWeight: 700, fontSize: 12, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Clock size={13} /> Under Review
            </button>
            <button type="button" disabled={bulkBusy} onClick={() => handleBulkAction('shortlisted')} style={{ height: 32, padding: '0 11px', borderRadius: 8, border: '1px solid #7C3AED', background: '#F5F3FF', color: '#6D28D9', fontWeight: 700, fontSize: 12, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Star size={13} /> Shortlist
            </button>
            <button type="button" disabled={bulkBusy} onClick={() => handleBulkAction('delete')} style={{ height: 32, padding: '0 11px', borderRadius: 8, border: '1px solid #EF4444', background: '#FEF2F2', color: '#DC2626', fontWeight: 700, fontSize: 12, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Trash2 size={13} /> Delete
            </button>
            <button type="button" onClick={() => setSelectedIds([])} style={{ height: 32, padding: '0 10px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#475569', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}>
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div style={{ background: 'var(--admin-card-bg, #FFFFFF)', borderRadius: 14, border: '1px solid var(--admin-border, #E2E8F0)', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#64748B' }}>Loading applications...</div>
        ) : items.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#64748B' }}>No agent applications found.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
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
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 820, maxHeight: '90vh', display: 'flex', flexDirection: 'column', borderRadius: 16, background: 'var(--admin-card-bg, #FFFFFF)', border: '1px solid var(--admin-border, #E2E8F0)', overflow: 'hidden' }}
          >
            {/* Modal Header */}
            <div style={{ padding: '16px 22px', borderBottom: '1px solid var(--admin-border, #E2E8F0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: 'var(--admin-text, #0F172A)' }}>
                  {selected.full_name} — <span style={{ fontFamily: 'monospace', color: '#0284C7' }}>{selected.application_code}</span>
                </h3>
                <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                  NID: <strong>{selected.nid_number}</strong> • Payout: <strong style={{ textTransform: 'uppercase' }}>{selected.payout_method || 'N/A'}</strong> ({selected.payout_account_number || '—'})
                </div>
              </div>
              <button type="button" onClick={() => setSelected(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: 20, overflowY: 'auto', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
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
              <div style={{ padding: '14px 22px', borderTop: '1px solid var(--admin-border, #E2E8F0)', background: 'var(--admin-bg, #F8FAFC)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, flexShrink: 0 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" disabled={busy} onClick={() => handleStatusChange('under_review')} style={{ height: 36, padding: '0 12px', borderRadius: 8, border: '1px solid #F59E0B', background: '#FFFBEB', color: '#B45309', fontWeight: 700, fontSize: 12.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Clock size={14} /> Under Review
                  </button>
                  <button type="button" disabled={busy} onClick={() => handleStatusChange('shortlisted')} style={{ height: 36, padding: '0 12px', borderRadius: 8, border: '1px solid #7C3AED', background: '#F5F3FF', color: '#6D28D9', fontWeight: 700, fontSize: 12.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Star size={14} /> Shortlist
                  </button>
                  <button type="button" disabled={busy} onClick={() => setShowRejectBox(true)} style={{ height: 36, padding: '0 12px', borderRadius: 8, border: '1px solid #EF4444', background: '#FEF2F2', color: '#DC2626', fontWeight: 700, fontSize: 12.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <XCircle size={14} /> Reject
                  </button>
                </div>

                <button
                  type="button"
                  disabled={busy || selected.status === 'rejected'}
                  onClick={handleApprove}
                  style={{ height: 38, padding: '0 18px', borderRadius: 9, border: 'none', background: selected.status === 'rejected' ? '#94A3B8' : '#059669', color: '#FFFFFF', fontWeight: 800, fontSize: 13, cursor: busy || selected.status === 'rejected' ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <CheckCircle2 size={15} /> Approve &amp; Create Agent
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
