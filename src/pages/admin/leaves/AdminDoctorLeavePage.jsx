import { useState, useMemo } from 'react'
import { toast } from 'react-hot-toast'
import { 
  CalendarOff, Trash2, Calendar, Building2, Clock, 
  User, Stethoscope, Filter, X 
} from 'lucide-react'
import { useAdminDoctorLeaves, useAdminDoctorLeaveLookups, useAdminDoctorLeaveMutations } from '../../../hooks/admin/useAdminDoctorLeaves'
import DeleteModal from '../../../components/admin/DeleteModal'
import ListToolbar from '../../../components/admin/ListToolbar'
import useTableUrlFilters from '../../../hooks/useTableUrlFilters'
import TableFooter from '../../../components/admin/TableFooter'
import { TableSkeleton } from '../../../components/common/Skeletons'
import EmptyState from '../../../components/common/EmptyState'
import { getErrorMessage } from '../../../utils/errorHelper'
import { PulseLight } from '../../../components/common/NewItemPulseLight'
import '../../../styles/admin.css'
import '../../../styles/dialog.css'

export default function AdminDoctorLeavePage() {
  // Filters State synchronized with URL Query Parameters & SessionStorage
  const {
    filters,
    setFilter,
    resetFilters,
    search,
    setSearch,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    hasActiveFilters
  } = useTableUrlFilters({
    initialFilters: {
      selectedDoctorId: '',
    },
    aliases: {
      selectedDoctorId: ['doctor_id', 'doctor']
    },
    storageKey: 'admin_doctor_leaves_filters'
  })

  const { selectedDoctorId } = filters
  const setSelectedDoctorId = (val) => setFilter('selectedDoctorId', val)
  const [showFilters, setShowFilters] = useState(Boolean(selectedDoctorId))

  // Modal State
  const [deleteTarget, setDeleteTarget] = useState(null)

  // Server filters memo for TanStack Query
  const serverFilters = useMemo(() => {
    const params = { page: currentPage, per_page: perPage }
    if (selectedDoctorId) {
      params.doctor_id = selectedDoctorId
    }
    return params
  }, [selectedDoctorId, currentPage, perPage])

  // Enterprise TanStack Query Hooks
  const { leaves, totalEntries, isLoading: loading, isFetching: refreshing, refetch: fetchLeaves } = useAdminDoctorLeaves(serverFilters)
  const { doctors } = useAdminDoctorLeaveLookups()
  const { deleteLeave, isDeleting: deleting } = useAdminDoctorLeaveMutations()

  const handleRefresh = () => fetchLeaves()

  // Handle Delete
  const handleDeleteLeave = async () => {
    if (!deleteTarget) return
    try {
      const res = await deleteLeave(deleteTarget.id, deleteTarget.doctor_id || deleteTarget.doctor?.id)
      window.dispatchEvent(new Event('unread-count-sync'))
      toast.success(res?.data?.message || 'ছুটি সফলভাবে মুছে ফেলা হয়েছে')
      setDeleteTarget(null)
    } catch (err) {
      console.error('Failed to delete leave', err)
      toast.error(getErrorMessage(err, 'ছুটি মুছতে ব্যর্থ হয়েছে'))
    }
  }

  // Determine status (Upcoming, Active, Past)
  const getLeaveStatus = (startDate, endDate) => {
    const today = new Date().toISOString().split('T')[0]
    if (endDate < today) {
      return { label: 'অতীত', bg: 'rgba(100, 116, 139, 0.1)', color: '#64748b', isPast: true }
    }
    if (startDate <= today && endDate >= today) {
      return { label: 'চলমান', bg: 'rgba(245, 158, 11, 0.15)', color: '#d97706', isActive: true }
    }
    return { label: 'আসন্ন', bg: 'rgba(0, 184, 117, 0.12)', color: '#00B875', isUpcoming: true }
  }

  // Calculate day difference
  const getDurationDays = (sDate, eDate) => {
    if (!sDate || !eDate) return 1
    const d1 = new Date(sDate)
    const d2 = new Date(eDate)
    const diffTime = Math.abs(d2 - d1)
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
    return diffDays
  }

  // Filter leaves based on client-side search query
  const filteredLeaves = leaves.filter((leave) => {
    if (!search || !search.trim()) return true
    const q = search.trim().toLowerCase()
    const docName = (leave.doctor?.name || '').toLowerCase()
    const docNameBn = (leave.doctor?.name_bn || '').toLowerCase()
    const docSpecialty = (leave.doctor?.specialty?.name || leave.doctor?.specialty || '').toLowerCase()
    const chamberName = (leave.chamber?.hospital?.name || leave.chamber?.hospital_name || '').toLowerCase()
    const reason = (leave.reason || '').toLowerCase()
    const sDate = (leave.start_date || '').toLowerCase()
    const eDate = (leave.end_date || '').toLowerCase()

    return (
      docName.includes(q) ||
      docNameBn.includes(q) ||
      docSpecialty.includes(q) ||
      chamberName.includes(q) ||
      reason.includes(q) ||
      sDate.includes(q) ||
      eDate.includes(q)
    )
  })

  const selectedDoctorObj = doctors.find((d) => String(d.id) === String(selectedDoctorId))
  const activeFilters = selectedDoctorId
    ? [{ key: 'doctor', label: `ডাক্তার: ${selectedDoctorObj?.name || selectedDoctorId}`, onRemove: () => setSelectedDoctorId('') }]
    : []

  return (
    <div className="admin-container dl-page-container" style={{ padding: '24px 28px' }}>
      {/* ── Page Header ── */}
      <div
        className="dl-page-header"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div>
          <h1
            className="dl-page-title"
            style={{
              fontSize: 22,
              fontWeight: 800,
              color: 'var(--admin-text, #0f172a)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              margin: 0,
            }}
          >
            <CalendarOff size={24} style={{ color: 'var(--admin-primary, #00B875)', flexShrink: 0 }} />
            ডাক্তার ছুটি ব্যবস্থাপনা
          </h1>
          <p className="dl-page-subtitle" style={{ margin: '4px 0 0', color: 'var(--admin-text-muted, #64748b)', fontSize: 13.5 }}>
            সকল নিবন্ধিত ডাক্তারের ছুটির তালিকা ও তথ্যাদি পর্যবেক্ষণ করুন
          </p>
        </div>
      </div>

      {/* ── List Toolbar with Doctor Filter ── */}
      <ListToolbar
        className="dl-list-toolbar"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="ডাক্তার, চেম্বার বা কারণ খুঁজুন..."
        onRefresh={handleRefresh}
        refreshing={refreshing}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters((prev) => !prev)}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={resetFilters}
        filterCount={selectedDoctorId ? 1 : 0}
        activeFilters={activeFilters}
      >
        {/* Advanced Filter Subpanel */}
        <div className="dl-filter-field" style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'flex-end', paddingTop: 4, width: '100%' }}>
          <div style={{ flex: '1 1 260px', width: '100%' }}>
            <label
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: 'var(--admin-text-muted, #64748b)',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                marginBottom: 6,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              <User size={13} /> ডাক্তার অনুযায়ী ফিল্টার
            </label>
            <select
              className="status-select"
              value={selectedDoctorId}
              onChange={(e) => {
                setSelectedDoctorId(e.target.value)
                setCurrentPage(1)
              }}
              style={{
                width: '100%',
                height: 40,
                padding: '0 12px',
                borderRadius: 'var(--admin-radius-sm, 6px)',
                border: '1px solid var(--admin-border, #e2e8f0)',
                background: 'var(--admin-card-bg, #ffffff)',
                color: 'var(--admin-text, #0f172a)',
                fontSize: 13,
                fontWeight: 500,
              }}
            >
              <option value="">সকল ডাক্তার</option>
              {doctors.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.name} {doc.specialty ? `(${doc.specialty})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
      </ListToolbar>

      {/* ── Table Card ── */}
      <div
        className="admin-card dl-list-card"
        style={{
          background: 'var(--admin-card-bg, #ffffff)',
          border: '1px solid var(--admin-border, #e2e8f0)',
          borderRadius: 14,
          overflow: 'hidden',
          boxShadow: 'var(--admin-shadow-sm, 0 1px 2px rgba(0,0,0,0.05))',
        }}
      >
        <div className="dl-mobile-card-header">
          <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--admin-text, #0f172a)' }}>ছুটির তালিকা</span>
          <span className="dl-count-pill">{filteredLeaves.length} টি রেকর্ড</span>
        </div>

        {loading ? (
          <div style={{ padding: 20 }}>
            <TableSkeleton rows={5} cols={6} />
          </div>
        ) : filteredLeaves.length === 0 ? (
          <div style={{ padding: '48px 20px' }}>
            <EmptyState
              icon={<CalendarOff size={48} style={{ color: 'var(--admin-text-muted, #94a3b8)' }} />}
              title="কোনো ছুটির রেকর্ড পাওয়া যায়নি"
              message={
                search || selectedDoctorId
                  ? 'ফিল্টারের সাথে মেলে এমন কোনো ছুটির রেকর্ড পাওয়া যায়নি।'
                  : 'বর্তমানে কোনো ডাক্তারের ছুটির তথ্য ডাটাবেজে নেই।'
              }
              actionLabel={selectedDoctorId ? 'ফিল্টার পরিষ্কার করুন' : undefined}
              onAction={selectedDoctorId ? () => setSelectedDoctorId('') : undefined}
            />
          </div>
        ) : (
          <>
          {/* Mobile Leave Cards (≤ 640px) */}
          <div className="dl-mobile-list">
            {filteredLeaves.map((item) => {
              const status = getLeaveStatus(item.start_date, item.end_date)
              const duration = getDurationDays(item.start_date, item.end_date)
              const accentColor = status.isActive ? '#d97706' : status.isUpcoming ? '#00B875' : '#94a3b8'

              return (
                <div
                  key={item.id}
                  className="dl-mobile-item"
                  style={{ borderLeft: `3.5px solid ${accentColor}` }}
                >
                  <div className="dl-mobile-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                      <div className="dl-mobile-avatar">
                        <Stethoscope size={17} />
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          {(status.isActive || status.isUpcoming) && (
                            <PulseLight size={7} title="সক্রিয় বা আসন্ন ছুটি" />
                          )}
                          <div className="dl-mobile-doc-name">
                            {item.doctor?.name || 'ডাক্তার'}
                          </div>
                        </div>
                        <div className="dl-mobile-doc-spec">
                          {item.doctor?.specialty?.name || item.doctor?.specialty || item.doctor?.degree || 'বিশেষজ্ঞ'}
                        </div>
                      </div>
                    </div>

                    <span
                      className="dl-status-pill"
                      style={{ background: status.bg, color: status.color }}
                    >
                      {status.label}
                    </span>
                  </div>

                  <div className="dl-mobile-chips">
                    <span className="dl-chip dl-chip-date">
                      <Calendar size={11} />
                      {item.start_date === item.end_date
                        ? item.start_date
                        : `${item.start_date} – ${item.end_date}`}
                    </span>
                    <span className="dl-chip">
                      <Clock size={11} /> {duration} দিন
                    </span>
                    {item.chamber ? (
                      <span className="dl-chip">
                        <Building2 size={11} />
                        {item.chamber.hospital?.name || item.chamber.hospital_name || 'নির্দিষ্ট চেম্বার'}
                        {item.chamber.day ? ` (${item.chamber.day})` : ''}
                      </span>
                    ) : (
                      <span className="dl-chip dl-chip-blue">
                        সকল চেম্বার
                      </span>
                    )}
                  </div>

                  <div className="dl-mobile-footer">
                    <div className="dl-mobile-reason">
                      {item.reason ? (
                        <span>📝 {item.reason}</span>
                      ) : (
                        <span style={{ color: 'var(--admin-text-muted, #94a3b8)', fontStyle: 'italic' }}>
                          কারণ উল্লেখ নেই
                        </span>
                      )}
                    </div>

                    {status.isPast ? (
                      <button
                        type="button"
                        disabled
                        title="অতীতের ছুটির রেকর্ড মুছে ফেলা সম্ভব নয়"
                        className="dl-mobile-del-btn"
                        style={{ opacity: 0.4, cursor: 'not-allowed', color: 'var(--admin-text-muted, #94a3b8)' }}
                      >
                        <Trash2 size={15} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        title="ছুটি মুছে ফেলুন"
                        className="dl-mobile-del-btn dl-mobile-del-active"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="table-responsive dl-desktop-table" style={{ overflowX: 'auto' }}>
            <table
              className="admin-table"
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: 13.5,
                textAlign: 'left',
              }}
            >
              <thead>
                <tr
                  style={{
                    background: 'var(--admin-bg, #f8fafc)',
                    borderBottom: '1px solid var(--admin-border, #e2e8f0)',
                    color: 'var(--admin-text-muted, #64748b)',
                    fontSize: 12,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                  }}
                >
                  <th style={{ padding: '14px 18px' }}>ডাক্তার</th>
                  <th style={{ padding: '14px 18px' }}>ছুটির তারিখ ও মেয়াদ</th>
                  <th style={{ padding: '14px 18px' }}>চেম্বার</th>
                  <th style={{ padding: '14px 18px' }}>অবস্থা</th>
                  <th style={{ padding: '14px 18px' }}>ছুটির কারণ</th>
                  <th style={{ padding: '14px 18px', textAlign: 'right' }}>অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeaves.map((item) => {
                  const status = getLeaveStatus(item.start_date, item.end_date)
                  const duration = getDurationDays(item.start_date, item.end_date)

                  return (
                    <tr
                      key={item.id}
                      style={{
                        borderBottom: '1px solid var(--admin-border, #f1f5f9)',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--admin-hover, rgba(0,0,0,0.015))')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      {/* Doctor Info */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: '50%',
                              background: 'rgba(0, 184, 117, 0.1)',
                              color: 'var(--admin-primary, #00B875)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: 14,
                              flexShrink: 0,
                            }}
                          >
                            <Stethoscope size={18} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, color: 'var(--admin-text, #0f172a)', display: 'flex', alignItems: 'center', gap: 6 }}>
                              {(status.isActive || status.isUpcoming) && (
                                <PulseLight size={8} title="সক্রিয় বা আসন্ন ছুটি" />
                              )}
                              <span>{item.doctor?.name || 'ডাক্তার'}</span>
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--admin-text-muted, #64748b)' }}>
                              {item.doctor?.specialty?.name || item.doctor?.specialty || item.doctor?.degree || 'বিশেষজ্ঞ'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Date & Duration */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--admin-text, #0f172a)' }}>
                          {item.start_date === item.end_date
                            ? item.start_date
                            : `${item.start_date} হতে ${item.end_date}`}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--admin-text-muted, #64748b)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                            marginTop: 2,
                          }}
                        >
                          <Clock size={13} /> {duration} দিন ছুটি
                        </div>
                      </td>

                      {/* Chamber */}
                      <td style={{ padding: '14px 18px' }}>
                        {item.chamber ? (
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--admin-text, #0f172a)' }}>
                              {item.chamber.hospital?.name || item.chamber.hospital_name || 'নির্দিষ্ট চেম্বার'}
                            </div>
                            {item.chamber.day && (
                              <div style={{ fontSize: 12, color: 'var(--admin-text-muted, #64748b)' }}>
                                {item.chamber.day}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '3px 9px',
                              borderRadius: 6,
                              background: 'rgba(59, 130, 246, 0.1)',
                              color: '#3b82f6',
                              fontSize: 12,
                              fontWeight: 600,
                            }}
                          >
                            সকল চেম্বার
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td style={{ padding: '14px 18px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '4px 10px',
                            borderRadius: 20,
                            background: status.bg,
                            color: status.color,
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          {status.label}
                        </span>
                      </td>

                      {/* Reason */}
                      <td style={{ padding: '14px 18px', color: 'var(--admin-text, #334155)', maxWidth: 220 }}>
                        {item.reason ? (
                          <span title={item.reason} style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {item.reason}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--admin-text-muted, #94a3b8)', fontStyle: 'italic' }}>
                            উল্লেখ নেই
                          </span>
                        )}
                      </td>

                      {/* Action */}
                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        {status.isPast ? (
                          <button
                            type="button"
                            disabled
                            title="অতীতের ছুটির রেকর্ড মুছে ফেলা সম্ভব নয়"
                            aria-label="অতীতের ছুটির রেকর্ড মুছে ফেলা সম্ভব নয়"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: 34,
                              height: 34,
                              borderRadius: 8,
                              border: '1px solid var(--admin-border, #e2e8f0)',
                              background: 'transparent',
                              color: 'var(--admin-text-muted, #94a3b8)',
                              cursor: 'not-allowed',
                              opacity: 0.4,
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            title="ছুটি মুছে ফেলুন"
                            aria-label="ছুটি মুছে ফেলুন"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: 34,
                              height: 34,
                              borderRadius: 8,
                              border: '1px solid var(--admin-border, #e2e8f0)',
                              background: 'transparent',
                              color: 'var(--admin-danger, #ef4444)',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'
                              e.currentTarget.style.borderColor = 'var(--admin-danger, #ef4444)'
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = 'transparent'
                              e.currentTarget.style.borderColor = 'var(--admin-border, #e2e8f0)'
                            }}
                          >
                            <Trash2 size={16} />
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

        {/* ── Table Pagination Footer ── */}
        {!loading && totalEntries > 0 && (
          <TableFooter
            total={totalEntries}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            perPage={perPage}
            setPerPage={setPerPage}
          />
        )}
      </div>

      {/* ── Delete Confirmation Modal ── */}
      <DeleteModal
        show={Boolean(deleteTarget)}
        title="ডাক্তারের ছুটি মুছে ফেলতে চান?"
        message={`আপনি কি নিশ্চিত যে ${deleteTarget?.doctor?.name ? `${deleteTarget.doctor.name}-এর` : ''} এই ছুটিটি মুছে ফেলতে চান? এটি মুছে ফেললে নির্ধারিত তারিখে পুনরায় অ্যাপয়েন্টমেন্ট নেওয়া যাবে।`}
        onConfirm={handleDeleteLeave}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
        confirmText="হ্যাঁ, মুছে ফেলুন"
        cancelText="বাতিল"
      />

      <style dangerouslySetInnerHTML={{ __html: `
        .dl-mobile-list,
        .dl-mobile-card-header {
          display: none !important;
        }

        @media (max-width: 768px) {
          .dl-page-container {
            padding: 0 !important;
          }
        }

        @media (max-width: 640px) {
          .dl-page-header {
            margin-bottom: 14px !important;
          }
          .dl-page-title {
            font-size: 18px !important;
            gap: 8px !important;
          }
          .dl-page-subtitle {
            font-size: 12.5px !important;
          }
          .dl-list-toolbar .list-toolbar-primary {
            gap: 8px !important;
          }
          .dl-list-toolbar .list-toolbar-actions {
            width: 100% !important;
            margin-left: 0 !important;
            flex-wrap: nowrap !important;
            gap: 8px !important;
          }
          .dl-list-toolbar .list-toolbar-filter-btn {
            flex: 1 1 auto !important;
            justify-content: center !important;
            height: 36px !important;
            padding: 0 12px !important;
            font-size: 12.5px !important;
          }
          .dl-list-toolbar .list-toolbar-refresh-btn {
            width: 36px !important;
            height: 36px !important;
            padding: 0 !important;
            justify-content: center !important;
            flex-shrink: 0 !important;
          }
          .dl-list-toolbar .list-toolbar-filters-panel {
            margin-top: 10px !important;
            padding: 10px !important;
            border-top: none !important;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
            border-radius: 10px;
          }
          .dl-list-toolbar .dl-filter-field {
            padding-top: 0 !important;
          }
          .dl-list-toolbar .dl-filter-field select {
            height: 36px !important;
            font-size: 12.5px !important;
            border-radius: 8px !important;
          }
          .dl-mobile-card-header {
            display: flex !important;
            align-items: center;
            justify-content: space-between;
            padding: 12px 14px;
            border-bottom: 1px solid var(--admin-border, #e2e8f0);
          }
          .dl-count-pill {
            font-size: 11px;
            font-weight: 700;
            color: #059669;
            background: rgba(16, 185, 129, 0.12);
            border: 1px solid rgba(16, 185, 129, 0.25);
            padding: 3px 10px;
            border-radius: 999px;
            white-space: nowrap;
          }
          .dl-desktop-table {
            display: none !important;
          }
          .dl-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
            background: var(--admin-card-bg, #ffffff);
          }
          .dl-mobile-item {
            display: flex;
            flex-direction: column;
            gap: 9px;
            padding: 12px;
            border-radius: 12px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
          }
          .dl-mobile-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
          }
          .dl-mobile-avatar {
            width: 38px;
            height: 38px;
            border-radius: 10px;
            background: rgba(0, 184, 117, 0.1);
            color: var(--admin-primary, #00B875);
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .dl-mobile-doc-name {
            font-size: 14px;
            font-weight: 800;
            color: var(--admin-text, #0f172a);
            line-height: 1.25;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .dl-mobile-doc-spec {
            font-size: 11.5px;
            color: var(--admin-text-muted, #64748b);
            margin-top: 2px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .dl-status-pill {
            display: inline-flex;
            align-items: center;
            padding: 3px 9px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 700;
            white-space: nowrap;
            flex-shrink: 0;
          }
          .dl-mobile-chips {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 5px;
          }
          .dl-chip {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 11px;
            font-weight: 600;
            color: var(--admin-text, #334155);
            background: var(--admin-card-bg, #ffffff);
            border: 1px solid var(--admin-border, #e2e8f0);
            padding: 3px 8px;
            border-radius: 999px;
            max-width: 100%;
          }
          .dl-chip-date {
            font-weight: 700;
            color: var(--admin-text, #0f172a);
          }
          .dl-chip-blue {
            background: rgba(59, 130, 246, 0.1);
            color: #2563EB;
            border-color: rgba(59, 130, 246, 0.25);
            font-weight: 700;
          }
          .dl-mobile-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            padding-top: 8px;
            border-top: 1px dashed var(--admin-border, #e2e8f0);
          }
          .dl-mobile-reason {
            font-size: 12px;
            color: var(--admin-text, #334155);
            line-height: 1.4;
            min-width: 0;
            flex: 1;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }
          .dl-mobile-del-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 34px;
            height: 34px;
            border-radius: 9px;
            border: 1px solid var(--admin-border, #e2e8f0);
            background: var(--admin-card-bg, #ffffff);
            flex-shrink: 0;
          }
          .dl-mobile-del-active {
            color: #ef4444;
            border-color: rgba(239, 68, 68, 0.3);
            background: rgba(239, 68, 68, 0.06);
            cursor: pointer;
          }
        }
      `}} />
    </div>
  )
}
