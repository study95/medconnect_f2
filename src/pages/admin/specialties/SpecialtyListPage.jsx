// SpecialtyListPage.jsx — Premium Specialty Management & Approval Suite (Admin)
import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Check, X, Clock, CheckCircle2, User, Phone, AlertCircle, Sparkles } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useAdminSpecialties, useAdminSpecialtyMutations } from '../../../hooks/admin/useAdminSpecialties'
import DeleteModal from '../../../components/admin/DeleteModal'
import ListToolbar from '../../../components/admin/ListToolbar'
import useTableUrlFilters from '../../../hooks/useTableUrlFilters'
import { TableSkeleton } from '../../../components/common/Skeletons'
import EmptyState from '../../../components/common/EmptyState'
import CompactUlid from '../../../components/common/CompactUlid'
import TableFooter from '../../../components/admin/TableFooter'
import { getErrorMessage } from '../../../utils/errorHelper'

export default function SpecialtyListPage() {
  const { isAdmin } = useAuth()
  const navigate = useNavigate()
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [statusTab, setStatusTab] = useState('approved') // 'approved', 'pending', 'all'
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [reassignSpecialtyId, setReassignSpecialtyId] = useState('')
  const [approvingId, setApprovingId] = useState(null)

  const {
    search,
    setSearch,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    resetFilters
  } = useTableUrlFilters({
    storageKey: 'admin_specialties_filters'
  })

  // Enterprise TanStack Query Hooks with status: 'all' to load both active & pending requests
  const { specialties: items, isLoading: loading, isFetching: refreshing, refetch: fetchData } = useAdminSpecialties({ status: 'all' })
  const {
    deleteSpecialty,
    isDeleting: deleting,
    approveSpecialty,
    rejectSpecialty,
    isRejecting,
    seedBangladeshSpecialties,
    isSeedingBangladesh
  } = useAdminSpecialtyMutations()

  const handleSeedBangladesh = async () => {
    try {
      const res = await seedBangladeshSpecialties()
      toast.success(res?.data?.message || 'বাংলাদেশের স্ট্যান্ডার্ড স্পেশালিটিগুলো সফলভাবে লোড হয়েছে!')
    } catch (err) {
      console.error('Failed to seed Bangladesh specialties', err)
      toast.error(getErrorMessage(err, 'স্পেশালিটি লোড করতে ব্যর্থ হয়েছে।'))
    }
  }

  const approvedCount = useMemo(() => items.filter(i => (i.status || 'approved') === 'approved').length, [items])
  const pendingCount  = useMemo(() => items.filter(i => i.status === 'pending').length, [items])
  const allCount      = items.length

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      const res = await deleteSpecialty(deleteTarget.id)
      toast.success(res?.data?.message || 'Specialty deleted successfully')
    } catch (err) {
      console.error('Failed to delete specialty', err)
      toast.error(getErrorMessage(err, 'Failed to delete specialty.'))
    } finally {
      setDeleteTarget(null)
    }
  }

  const handleApprove = async (item) => {
    setApprovingId(item.id)
    try {
      const res = await approveSpecialty(item.id)
      toast.success(res?.data?.message || `"${item.name}" স্পেশালটি সফলভাবে অনুমোদন করা হয়েছে!`)
    } catch (err) {
      console.error('Failed to approve specialty', err)
      toast.error(getErrorMessage(err, 'স্পেশালটি অনুমোদন করতে ব্যর্থ হয়েছে।'))
    } finally {
      setApprovingId(null)
    }
  }

  const handleOpenReject = (item) => {
    setRejectTarget(item)
    setRejectReason('')
    setReassignSpecialtyId('')
  }

  const handleConfirmReject = async () => {
    if (!rejectTarget) return
    try {
      const payload = {}
      if (rejectReason.trim()) payload.rejection_reason = rejectReason.trim()
      if (reassignSpecialtyId) payload.reassign_to_specialty_id = Number(reassignSpecialtyId)

      const res = await rejectSpecialty({ id: rejectTarget.id, data: payload })
      toast.success(res?.data?.message || `"${rejectTarget.name}" রিকোয়েস্ট বাতিল করা হয়েছে।`)
      setRejectTarget(null)
    } catch (err) {
      console.error('Failed to reject specialty', err)
      toast.error(getErrorMessage(err, 'রিকোয়েস্ট বাতিল করতে ব্যর্থ হয়েছে।'))
    }
  }

  const filtered = useMemo(() => {
    return items.filter(i => {
      // Tab filter
      const itemStatus = i.status || 'approved'
      if (statusTab === 'approved' && itemStatus !== 'approved') return false
      if (statusTab === 'pending' && itemStatus !== 'pending') return false

      // Search filter
      const q = search.toLowerCase()
      const matchesSearch = !q ||
        i.name?.toLowerCase().includes(q) ||
        i.slug?.toLowerCase().includes(q) ||
        i.requested_by?.name?.toLowerCase().includes(q) ||
        i.requested_by?.phone?.includes(q)

      return matchesSearch
    })
  }, [items, statusTab, search])

  const paginatedData = filtered.slice((currentPage - 1) * perPage, currentPage * perPage)

  useEffect(() => {
    setCurrentPage(1)
  }, [filtered.length, statusTab])

  return (
    <div className="admin-container">
      <div className="admin-page-header">
        <div>
          <h2 className="admin-page-title">🩺 Specialties & Doctor Requests</h2>
          <p className="admin-page-subtitle">
            {approvedCount} active medical domains • {pendingCount} pending doctor request(s)
          </p>
        </div>
      </div>

      {/* ── Status Tabs (Active vs Pending Requests) ── */}
      <div className="spec-status-tabs" style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`admin-btn spec-status-tab ${statusTab === 'approved' ? 'admin-btn-primary' : 'admin-btn-outline'}`}
          onClick={() => setStatusTab('approved')}
          style={{ height: 38, display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, whiteSpace: 'nowrap' }}
        >
          <CheckCircle2 size={15} />
          সক্রিয় ({approvedCount})
        </button>

        <button
          type="button"
          className={`admin-btn spec-status-tab ${statusTab === 'pending' ? 'admin-btn-primary' : 'admin-btn-outline'}`}
          onClick={() => setStatusTab('pending')}
          style={{
            height: 38,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontWeight: 700,
            whiteSpace: 'nowrap',
            ...(statusTab !== 'pending' && pendingCount > 0 ? { borderColor: '#EAB308', color: '#B45309', background: '#FEFCE8' } : {})
          }}
        >
          <Clock size={15} />
          <span>অপেক্ষমাণ</span>
          {pendingCount > 0 && (
            <span
              style={{
                marginLeft: 2,
                background: statusTab === 'pending' ? '#FFFFFF' : '#DC2626',
                color: statusTab === 'pending' ? '#00B875' : '#FFFFFF',
                fontSize: 11,
                padding: '2px 7px',
                borderRadius: 10,
                fontWeight: 800
              }}
            >
              {pendingCount}
            </span>
          )}
        </button>

        <button
          type="button"
          className={`admin-btn spec-status-tab ${statusTab === 'all' ? 'admin-btn-primary' : 'admin-btn-outline'}`}
          onClick={() => setStatusTab('all')}
          style={{ height: 38, display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, whiteSpace: 'nowrap' }}
        >
          সকল ({allCount})
        </button>
      </div>

      <ListToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder={statusTab === 'pending' ? 'Search by specialty or requesting doctor...' : 'Search specialty by name, slug...'}
        onRefresh={fetchData}
        refreshing={refreshing || loading}
        actions={
          isAdmin && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="admin-btn admin-btn-outline"
                onClick={handleSeedBangladesh}
                disabled={isSeedingBangladesh}
                title="বাংলাদেশের ৩৮টি স্ট্যান্ডার্ড স্পেশালিটি (বাংলা নাম + ইংরেজি স্লাগ) এক ক্লিকে লোড করুন"
                style={{
                  height: 38,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  borderColor: '#10B981',
                  color: '#047857',
                  background: '#ECFDF5',
                  fontWeight: 700,
                  whiteSpace: 'nowrap'
                }}
              >
                <Sparkles size={15} />
                <span>{isSeedingBangladesh ? 'লোড হচ্ছে...' : 'Load BD Specialties'}</span>
              </button>
              <Link to="/admin/specialties/create" className="admin-btn admin-btn-primary" style={{ height: 38, display: 'inline-flex', alignItems: 'center' }}>
                + Add Specialty
              </Link>
            </div>
          )
        }
      />

      <div className="admin-card spec-list-card">
        <div className="admin-card-header spec-card-header" style={{ background: 'var(--admin-bg-alt, #F8FAFC)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 className="admin-card-title" style={{ color: 'var(--admin-text)', margin: 0 }}>
            {statusTab === 'pending' ? 'স্পেশালটি রিকোয়েস্ট' : statusTab === 'all' ? 'সকল স্পেশালটি' : 'সক্রিয় স্পেশালটিসমূহ'}
          </h3>
          <span
            className="spec-count-badge"
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: statusTab === 'pending' ? '#B45309' : '#059669',
              background: statusTab === 'pending' ? '#FEF3C7' : 'rgba(16, 185, 129, 0.12)',
              border: statusTab === 'pending' ? '1px solid #FDE68A' : '1px solid rgba(16, 185, 129, 0.25)',
              padding: '4px 12px',
              borderRadius: 999,
              whiteSpace: 'nowrap'
            }}
          >
            {filtered.length} {statusTab === 'pending' ? 'টি অপেক্ষমান' : 'টি'}
          </span>
        </div>

        {(loading && items.length === 0) ? (
          <TableSkeleton rowCount={6} columnWidths={['100px', '35%', '30%', '25%']} headers={['ID', 'Specialty Name', 'Source / Requester', 'Actions']} />
        ) : filtered.length === 0 ? (
          <EmptyState
            searchQuery={search}
            onClearSearch={() => setSearch('')}
            icon={statusTab === 'pending' ? '🕒' : '🩺'}
            title={statusTab === 'pending' ? 'অনুমোদনের জন্য কোনো রিকোয়েস্ট নেই' : 'No specialties found'}
            description={statusTab === 'pending' ? 'কোনো ডাক্তার নতুন স্পেশালটি রিকোয়েস্ট দিলে তা এখানে প্রদর্শিত হবে।' : 'Try a different search term or add a new medical specialty.'}
            primaryAction={isAdmin && statusTab !== 'pending' ? { label: '+ Add Specialty', to: '/admin/specialties/create' } : undefined}
          />
        ) : (
          <>
            {/* Mobile Card List View (<= 640px) */}
            <div className="spec-mobile-list">
              {paginatedData.map((item, idx) => {
                const isPending = item.status === 'pending'
                const isRejected = item.status === 'rejected'
                return (
                  <div
                    key={item.id}
                    className="spec-mobile-item"
                    style={isPending ? { background: 'rgba(254, 243, 199, 0.25)', borderColor: '#FDE68A' } : {}}
                  >
                    <div className="spec-mobile-top">
                      <div className="spec-mobile-title-wrap">
                        <div className="spec-mobile-index">
                          {(currentPage - 1) * perPage + idx + 1}
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div className="spec-mobile-name">{item.name}</div>
                          <code className="spec-mobile-slug">/{item.slug || 'no-slug'}</code>
                        </div>
                      </div>
                      {isPending ? (
                        <span className="spec-status-pill" style={{ color: '#B45309', background: '#FEF3C7', borderColor: '#FDE68A' }}>
                          <Clock size={11} /> Pending
                        </span>
                      ) : isRejected ? (
                        <span className="spec-status-pill" style={{ color: '#DC2626', background: '#FEE2E2', borderColor: '#FCA5A5' }}>
                          <X size={11} /> Rejected
                        </span>
                      ) : (
                        <span className="spec-status-pill" style={{ color: '#047857', background: '#ECFDF5', borderColor: '#A7F3D0' }}>
                          <Check size={11} strokeWidth={3} /> Active
                        </span>
                      )}
                    </div>

                    {item.rejection_reason && (
                      <div style={{ fontSize: 11.5, color: '#DC2626', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, padding: '6px 9px' }}>
                        বাতিলের কারণ: {item.rejection_reason}
                      </div>
                    )}

                    <div className="spec-mobile-footer">
                      <div className="spec-mobile-meta">
                        {item.requested_by ? (
                          <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--admin-text)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <User size={12} color="#059669" /> {item.requested_by.name}
                          </span>
                        ) : (
                          <span style={{ fontSize: 11.5, color: 'var(--admin-text-muted)', fontWeight: 600 }}>
                            সিস্টেম / অ্যাডমিন
                          </span>
                        )}
                        <CompactUlid value={item.public_id || item.id} />
                      </div>

                      <div className="admin-actions spec-mobile-actions">
                        {isPending && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleApprove(item)}
                              disabled={approvingId === item.id}
                              style={{
                                height: 32, padding: '0 10px', borderRadius: 8, border: 'none',
                                background: '#00B875', color: '#FFFFFF', fontSize: 11.5, fontWeight: 700,
                                display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer'
                              }}
                            >
                              <Check size={13} strokeWidth={3} />
                              {approvingId === item.id ? '...' : 'Approve'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenReject(item)}
                              style={{
                                height: 32, padding: '0 9px', borderRadius: 8,
                                background: '#FEE2E2', color: '#DC2626', border: '1px solid #FCA5A5',
                                fontSize: 11.5, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3, cursor: 'pointer'
                              }}
                            >
                              <X size={13} /> Reject
                            </button>
                          </>
                        )}
                        <button
                          className="admin-action-btn admin-action-btn-edit"
                          onClick={() => navigate(`/admin/specialties/edit/${item.id}`)}
                          title="Edit Specialty"
                        >
                          <img src="/icons/edit.png" alt="Edit" />
                        </button>
                        <button
                          className="admin-action-btn admin-action-btn-delete"
                          onClick={() => setDeleteTarget(item)}
                          title="Delete Specialty"
                        >
                          <img src="/icons/delete.png" alt="Delete" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Desktop Table View (> 640px) */}
            <div className="admin-table-wrapper spec-desktop-table">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ width: 90, paddingLeft: 24, color: 'var(--admin-text-muted)' }}>ID</th>
                    <th style={{ color: 'var(--admin-text-muted)' }}>স্পেশালটির নাম (Specialty Name)</th>
                    <th style={{ color: 'var(--admin-text-muted)' }}>ইউআরএল স্লাগ (Slug)</th>
                    <th style={{ color: 'var(--admin-text-muted)' }}>উৎস / রিকোয়েস্টকারী</th>
                    <th style={{ color: 'var(--admin-text-muted)' }}>স্ট্যাটাস</th>
                    <th style={{ textAlign: 'right', paddingRight: 24, color: 'var(--admin-text-muted)' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedData.map(item => {
                    const isPending = item.status === 'pending'
                    const isRejected = item.status === 'rejected'
                    return (
                      <tr key={item.id} style={isPending ? { background: 'rgba(254, 243, 199, 0.25)' } : {}}>
                        <td style={{ paddingLeft: 24 }}>
                          <CompactUlid value={item.public_id || item.id} />
                        </td>
                        <td>
                          <div style={{ fontWeight: 800, color: 'var(--admin-text)', fontSize: 15.5 }}>
                            {item.name}
                          </div>
                          {item.rejection_reason && (
                            <div style={{ fontSize: 12, color: '#DC2626', marginTop: 3 }}>
                              বাতিলের কারণ: {item.rejection_reason}
                            </div>
                          )}
                        </td>
                        <td>
                          <code style={{ fontSize: 12, color: 'var(--admin-text-muted)', background: 'rgba(0,0,0,0.05)', padding: '2px 8px', borderRadius: 4 }}>
                            /{item.slug || 'no-slug'}
                          </code>
                        </td>
                        <td>
                          {item.requested_by ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                              <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--admin-text)', display: 'flex', alignItems: 'center', gap: 5 }}>
                                <User size={13} color="#059669" /> {item.requested_by.name}
                              </div>
                              <div style={{ fontSize: 12, color: 'var(--admin-text-muted)' }}>
                                {item.requested_by.phone || item.requested_by.email}
                              </div>
                            </div>
                          ) : (
                            <span style={{ fontSize: 12.5, color: 'var(--admin-text-muted)' }}>
                              সিস্টেম / অ্যাডমিন
                            </span>
                          )}
                        </td>
                        <td>
                          {isPending ? (
                            <span style={{ fontSize: 12, fontWeight: 700, color: '#B45309', background: '#FEF3C7', padding: '3px 10px', borderRadius: 12, border: '1px solid #FDE68A', display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                              <Clock size={13} /> Pending
                            </span>
                          ) : isRejected ? (
                            <span style={{ fontSize: 12, fontWeight: 700, color: '#DC2626', background: '#FEE2E2', padding: '3px 10px', borderRadius: 12, border: '1px solid #FCA5A5', display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                              <X size={13} /> Rejected
                            </span>
                          ) : (
                            <span style={{ fontSize: 12, fontWeight: 700, color: '#047857', background: '#ECFDF5', padding: '3px 10px', borderRadius: 12, border: '1px solid #A7F3D0', display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                              <Check size={13} strokeWidth={3} /> Active
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right', paddingRight: 24 }}>
                          <div className="admin-actions" style={{ justifyContent: 'flex-end', display: 'flex', alignItems: 'center', gap: 6 }}>
                            {/* Approval Actions for Pending items */}
                            {isPending && (
                              <>
                                <button
                                  type="button"
                                  className="admin-btn admin-btn-sm"
                                  style={{
                                    background: '#00B875',
                                    color: '#FFFFFF',
                                    border: 'none',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                    padding: '5px 12px',
                                    fontSize: 12.5,
                                    fontWeight: 700,
                                    borderRadius: 6
                                  }}
                                  onClick={() => handleApprove(item)}
                                  disabled={approvingId === item.id}
                                  title="Approve Specialty"
                                >
                                  <Check size={14} strokeWidth={3} />
                                  {approvingId === item.id ? 'Approving...' : 'Approve'}
                                </button>

                                <button
                                  type="button"
                                  className="admin-btn admin-btn-sm"
                                  style={{
                                    background: '#FEE2E2',
                                    color: '#DC2626',
                                    border: '1px solid #FCA5A5',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                    padding: '5px 10px',
                                    fontSize: 12.5,
                                    fontWeight: 600,
                                    borderRadius: 6
                                  }}
                                  onClick={() => handleOpenReject(item)}
                                  title="Reject Request"
                                >
                                  <X size={14} />
                                  Reject
                                </button>
                              </>
                            )}

                            <button 
                              className="admin-action-btn admin-action-btn-edit" 
                              onClick={() => navigate(`/admin/specialties/edit/${item.id}`)}
                              title="Edit Specialty"
                            >
                              <img src="/icons/edit.png" alt="Edit" />
                            </button>
                            <button 
                              className="admin-action-btn admin-action-btn-delete" 
                              onClick={() => setDeleteTarget(item)}
                              title="Delete Specialty"
                            >
                              <img src="/icons/delete.png" alt="Delete" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        <TableFooter
          total={filtered.length}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          perPage={perPage}
          setPerPage={setPerPage}
        />
      </div>

      <DeleteModal 
        show={!!deleteTarget} 
        title="Delete Specialty" 
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This might affect doctor listings.`} 
        onConfirm={handleDelete} 
        onCancel={() => setDeleteTarget(null)} 
        loading={deleting} 
      />

      {/* ── Reject Specialty Request Modal ── */}
      {rejectTarget && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div style={{
            background: '#FFFFFF',
            borderRadius: 16,
            width: '100%',
            maxWidth: 480,
            boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            overflow: 'hidden'
          }}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h4 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0F172A' }}>
                স্পেশালটি রিকোয়েস্ট বাতিল করুন
              </h4>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', fontSize: 20 }}
              >
                ✕
              </button>
            </div>
            <div style={{ padding: '20px 24px' }}>
              <p style={{ fontSize: 13.5, color: '#475569', marginBottom: 16 }}>
                আপনি <strong>"{rejectTarget.name}"</strong> স্পেশালটির রিকোয়েস্ট বাতিল করতে যাচ্ছেন।
                {rejectTarget.requested_by && (
                  <span style={{ display: 'block', marginTop: 4, color: '#059669', fontWeight: 600 }}>
                    রিকোয়েস্টকারী ডাক্তার: {rejectTarget.requested_by.name}
                  </span>
                )}
              </p>

              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>
                  বাতিলের কারণ (ঐচ্ছিক):
                </label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="যেমন: এই স্পেশালটিটি ইতিমধ্যে বিদ্যমান বা মেডিকেল স্বীকৃতির সাথে মেলে না..."
                  rows={3}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>
                  ডাক্তারকে অন্য স্পেশালটিতে স্থানান্তর করুন (ঐচ্ছিক):
                </label>
                <select
                  value={reassignSpecialtyId}
                  onChange={(e) => setReassignSpecialtyId(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 13, background: '#FFFFFF' }}
                >
                  <option value="">কোনো স্থানান্তর নয় (পূর্বের অবস্থাতেই থাকবে)</option>
                  {items.filter(i => (i.status || 'approved') === 'approved' && i.id !== rejectTarget.id).map(spec => (
                    <option key={spec.id} value={spec.id}>{spec.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div style={{ padding: '14px 24px', background: '#F8FAFC', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="admin-btn admin-btn-outline"
                onClick={() => setRejectTarget(null)}
                disabled={isRejecting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-btn"
                style={{ background: '#DC2626', color: '#FFFFFF', border: 'none', fontWeight: 700 }}
                onClick={handleConfirmReject}
                disabled={isRejecting}
              >
                {isRejecting ? 'Rejecting...' : 'Reject Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        .admin-container { animation: fadeIn 0.4s ease-out; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

        .spec-mobile-list {
          display: none;
        }
        .spec-status-tabs::-webkit-scrollbar {
          display: none;
        }

        @media (max-width: 640px) {
          .spec-status-tabs {
            flex-wrap: nowrap !important;
            overflow-x: auto !important;
            scrollbar-width: none;
            -webkit-overflow-scrolling: touch;
            gap: 8px !important;
            margin-bottom: 12px !important;
            padding-bottom: 2px;
          }
          .spec-status-tab {
            flex: 0 0 auto !important;
            height: 36px !important;
            padding: 0 12px !important;
            font-size: 12.5px !important;
          }
          .spec-list-card {
            border-radius: 14px !important;
            overflow: hidden;
          }
          .spec-card-header {
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
            gap: 8px !important;
            padding: 12px 14px !important;
          }
          .spec-card-header .admin-card-title {
            font-size: 14px !important;
          }
          .spec-count-badge {
            font-size: 11px !important;
            padding: 3px 10px !important;
          }
          .spec-desktop-table {
            display: none !important;
          }
          .spec-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
            background: var(--admin-card-bg, #ffffff);
          }
          .spec-mobile-item {
            display: flex;
            flex-direction: column;
            gap: 9px;
            padding: 12px;
            border-radius: 12px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
          }
          .spec-mobile-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
          }
          .spec-mobile-title-wrap {
            display: flex;
            align-items: flex-start;
            gap: 10px;
            min-width: 0;
            flex: 1;
          }
          .spec-mobile-index {
            width: 30px;
            height: 30px;
            border-radius: 9px;
            background: rgba(0, 184, 117, 0.12);
            color: #059669;
            font-size: 12.5px;
            font-weight: 800;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            margin-top: 1px;
          }
          .spec-mobile-name {
            font-size: 14.5px;
            font-weight: 800;
            color: var(--admin-text, #0f172a);
            line-height: 1.25;
            word-break: break-word;
          }
          .spec-mobile-slug {
            display: inline-block;
            margin-top: 3px;
            font-size: 11px;
            color: var(--admin-text-muted, #64748b);
            background: rgba(15, 23, 42, 0.05);
            padding: 1px 7px;
            border-radius: 5px;
          }
          .spec-status-pill {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 11px;
            font-weight: 700;
            padding: 3px 9px;
            border-radius: 999px;
            border: 1px solid transparent;
            white-space: nowrap;
            flex-shrink: 0;
          }
          .spec-mobile-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            flex-wrap: wrap;
            padding-top: 8px;
            border-top: 1px dashed var(--admin-border, #e2e8f0);
          }
          .spec-mobile-meta {
            display: flex;
            flex-direction: column;
            gap: 3px;
            min-width: 0;
          }
          .spec-mobile-actions {
            display: flex;
            align-items: center;
            gap: 6px;
            flex-shrink: 0;
          }
          .spec-mobile-actions .admin-action-btn {
            width: 34px !important;
            height: 34px !important;
            border-radius: 9px !important;
          }
        }
      `}} />
    </div>
  )
}
