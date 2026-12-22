// ChamberListPage.jsx — Premium Doctor Chamber Management
import { getErrorMessage } from '../../../utils/errorHelper'
import { useState, useEffect, useRef, useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Filter, ChevronDown, ChevronUp, Plus } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { useAuth } from '../../../context/AuthContext'
import { useDialog } from '../../../hooks/useDialog'
import { useAdminChambers, useAdminChamberLookups, useAdminChamberMutations } from '../../../features/chambers/useAdminChambers'
import DeleteModal from '../../../components/admin/DeleteModal'
import ListToolbar from '../../../components/admin/ListToolbar'
import { TableSkeleton } from '../../../components/common/Skeletons'
import EmptyState from '../../../components/common/EmptyState'
import TableFooter from '../../../components/admin/TableFooter'
import CompactUlid from '../../../components/common/CompactUlid'
import useTableUrlFilters from '../../../hooks/useTableUrlFilters'

// Premium Searchable Select for Filters
function SearchableSelect({ label, options, value, onChange, placeholder, disabled = false, className = '' }) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const dropdownRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setIsOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const selectedOption = options.find(opt => opt.id.toString() === value.toString())
  const filteredOptions = options
    .filter(opt => opt.name?.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''))

  return (
    <div className={`searchable-select-container ${className}`} ref={dropdownRef} style={{ position: 'relative', flex: '1 1 200px', opacity: disabled ? 0.6 : 1 }}>
      <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</label>
      <div 
        className="status-select" 
        style={{ 
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6,
          cursor: disabled ? 'not-allowed' : 'pointer', background: 'var(--admin-card-bg)', 
          height: 42, padding: '0 14px', border: '1px solid var(--admin-border)', borderRadius: 10, 
          fontSize: 13, fontWeight: 500, boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)', color: 'var(--admin-text)'
        }}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span style={{ color: selectedOption ? 'var(--admin-text)' : 'var(--admin-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>
          {selectedOption ? selectedOption.name : placeholder}
        </span>
        <span style={{ fontSize: 10, color: 'var(--admin-text-muted)', flexShrink: 0 }}>{isOpen ? '▲' : '▼'}</span>
      </div>

      {isOpen && (
        <div className="searchable-select-dropdown" style={{ 
          position: 'absolute', top: '100%', left: 0, right: 0,
          background: 'var(--admin-card-bg)', border: '1px solid var(--admin-border)', borderRadius: 12, marginTop: 6,
          boxShadow: 'var(--admin-shadow-lg)', overflow: 'hidden', zIndex: 1000
        }}>
          <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--admin-border)', background: 'var(--admin-bg)' }}>
            <input 
              type="text" 
              autoFocus
              placeholder="Search..." 
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--admin-border)', outline: 'none', fontSize: 13, background: 'var(--admin-card-bg)', color: 'var(--admin-text)' }}
              value={search}
              onChange={e => setSearch(e.target.value)}
              onClick={e => e.stopPropagation()}
            />
          </div>
          <div style={{ maxHeight: 250, overflowY: 'auto' }}>
            <div 
              style={{ padding: '10px 14px', fontSize: 12, cursor: 'pointer', color: 'var(--admin-primary)', fontWeight: 700, textAlign: 'center', background: 'rgba(0, 168, 140, 0.05)' }}
              onClick={() => { onChange(''); setIsOpen(false); setSearch('') }}
            >
              ✕ Clear Filter
            </div>
            {filteredOptions.length === 0 ? (
              <div style={{ padding: '16px', textAlign: 'center', color: 'var(--admin-text-muted)', fontSize: 12 }}>No matching results</div>
            ) : (
              filteredOptions.map(opt => (
                <div 
                  key={opt.id} 
                  style={{ 
                    padding: '10px 14px', fontSize: 13, cursor: 'pointer', 
                    background: value.toString() === opt.id.toString() ? 'rgba(0, 168, 140, 0.1)' : 'transparent',
                    borderBottom: '1px solid var(--admin-border)'
                  }}
                  onMouseEnter={(e) => e.target.style.background = 'rgba(0,0,0,0.03)'}
                  onMouseLeave={(e) => e.target.style.background = value.toString() === opt.id.toString() ? 'rgba(0, 168, 140, 0.1)' : 'transparent'}
                  onClick={() => {
                    onChange(opt.id.toString())
                    setIsOpen(false)
                    setSearch('')
                  }}
                >
                  <div style={{ fontWeight: 600, color: 'var(--admin-text)' }}>{opt.name}</div>
                  {opt.subtext && <div style={{ fontSize: 11, color: 'var(--admin-text-muted)' }}>{opt.subtext}</div>}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// Helper to format 24h time to 12h AM/PM
function format12Hour(timeStr) {
  if (!timeStr) return '—'
  const parts = timeStr.split(':')
  if (parts.length < 2) return timeStr
  const h = parseInt(parts[0], 10)
  const m = parseInt(parts[1], 10)
  if (isNaN(h)) return timeStr
  const period = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 === 0 ? 12 : h % 12
  const minStr = m < 10 ? `0${m}` : m
  return `${hour12}:${minStr} ${period}`
}

// Chamber Details Preview Modal
function ChamberDetailModal({ chamber, onClose, onEdit, canEdit }) {
  if (!chamber) return null

  return (
    <div 
      className="db-dialog-overlay"
      onClick={onClose}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: 16
      }}
    >
      <div 
        className="chm-modal-box"
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--admin-card-bg, #ffffff)',
          borderRadius: 20,
          border: '1.5px solid var(--admin-border, #e2e8f0)',
          maxWidth: 560,
          width: '100%',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.08)',
          overflow: 'hidden',
          animation: 'fadeInSlide 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
      >
        {/* Header */}
        <div className="chm-modal-header" style={{
          padding: '18px 24px',
          borderBottom: '1px solid var(--admin-border, #e2e8f0)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          background: 'var(--admin-bg, #f8fafc)'
        }}>
          <div className="chm-modal-header-left" style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
            <div className="chm-modal-icon" style={{
              width: 36, height: 36, borderRadius: 10, flexShrink: 0,
              background: 'linear-gradient(135deg, #00A88C, #008f77)',
              color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 800, fontSize: 16
            }}>
              🏥
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <h3 className="chm-modal-title" style={{ margin: 0, fontSize: 16, fontWeight: 800, color: 'var(--admin-text, #0f172a)', lineHeight: 1.25 }}>
                Chamber Routine Details
              </h3>
              <div className="chm-modal-sub" style={{ fontSize: 12, color: 'var(--admin-text-muted, #64748b)', marginTop: 3, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                <span style={{ whiteSpace: 'nowrap' }}>Routine #{chamber.id}</span>
                {chamber.public_id && (
                  <>
                    <span>•</span>
                    <CompactUlid value={chamber.public_id} />
                  </>
                )}
                <span className="chm-modal-status-mobile" style={{
                  display: 'none',
                  fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 999, whiteSpace: 'nowrap',
                  background: chamber.is_active ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                  color: chamber.is_active ? '#059669' : '#DC2626',
                  border: `1px solid ${chamber.is_active ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)'}`
                }}>
                  {chamber.is_active ? '● ACTIVE' : '○ INACTIVE'}
                </span>
              </div>
            </div>
          </div>

          <div className="chm-modal-header-right" style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <span className="chm-modal-status-desktop" style={{
              fontSize: 11, fontWeight: 800, padding: '3px 10px', borderRadius: 20, whiteSpace: 'nowrap',
              background: chamber.is_active ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
              color: chamber.is_active ? '#10B981' : '#EF4444',
              border: `1px solid ${chamber.is_active ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)'}`
            }}>
              {chamber.is_active ? '● ACTIVE' : '○ INACTIVE'}
            </span>
            <button
              onClick={onClose}
              style={{
                width: 30, height: 30, borderRadius: 8, border: 'none', flexShrink: 0,
                background: 'transparent', cursor: 'pointer', color: 'var(--admin-text-muted, #64748b)',
                fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="chm-modal-body" style={{ padding: '22px 24px', maxHeight: 'calc(85vh - 130px)', overflowY: 'auto' }}>
          
          {/* Doctor Profile Box */}
          <div style={{
            padding: '14px 16px', borderRadius: 14,
            background: 'rgba(0, 168, 140, 0.04)',
            border: '1px solid rgba(0, 168, 140, 0.15)',
            marginBottom: 16, display: 'flex', alignItems: 'center', gap: 14
          }}>
            <div style={{
              width: 46, height: 46, borderRadius: 12,
              background: '#00A88C', color: '#ffffff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, fontWeight: 800, flexShrink: 0
            }}>
              👨‍⚕️
            </div>
            <div>
              <div style={{ fontWeight: 800, color: 'var(--admin-text, #0f172a)', fontSize: 15 }}>
                {chamber.doctor?.name || 'Assigned Doctor'}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4, alignItems: 'center' }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#00A88C' }}>
                  BMDC: {chamber.doctor?.bmdc || '—'}
                </span>
                {chamber.doctor?.specialty?.name && (
                  <>
                    <span style={{ color: 'var(--admin-border, #cbd5e1)' }}>•</span>
                    <span style={{ fontSize: 11.5, color: 'var(--admin-text-muted, #64748b)' }}>
                      {chamber.doctor.specialty.name}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Details Grid */}
          <div className="chm-modal-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            
            {/* Hospital / Facility */}
            <div className="chm-modal-span-full" style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--admin-bg, #f8fafc)', border: '1px solid var(--admin-border, #e2e8f0)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4, flexWrap: 'wrap', gap: 4 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted, #64748b)', textTransform: 'uppercase' }}>
                  {(!chamber.hospital_id || !chamber.hospital) ? '🏠 Private Facility' : '🏥 Hospital & Facility'}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  {Boolean(chamber.is_primary) && (
                    <span style={{ fontSize: 10.5, fontWeight: 700, background: '#E6F7F4', color: '#008F77', padding: '1px 6px', borderRadius: 4, border: '1px solid #99E2D8' }}>
                      ⭐ Primary
                    </span>
                  )}
                  {(!chamber.hospital_id || !chamber.hospital) && (
                    <span style={{ fontSize: 10.5, fontWeight: 700, background: '#EEF2FF', color: '#4F46E5', padding: '1px 6px', borderRadius: 4, border: '1px solid #C7D2FE' }}>
                      Private
                    </span>
                  )}
                </div>
              </div>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--admin-text, #0f172a)' }}>
                {chamber.chamber_name || chamber.hospital?.name || 'ব্যক্তিগত চেম্বার'}
              </div>
              {(chamber.hospital?.public_id || chamber.hospital_id) && (
                <div style={{ marginTop: 4 }}>
                  <CompactUlid value={chamber.hospital?.public_id || chamber.hospital_id} />
                </div>
              )}
              {(chamber.address || chamber.hospital?.address) && (
                <div style={{ fontSize: 11, color: 'var(--admin-text-muted, #64748b)', marginTop: 2 }}>
                  {chamber.address || chamber.hospital?.address}
                </div>
              )}
            </div>

            {/* Room / Counter */}
            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--admin-bg, #f8fafc)', border: '1px solid var(--admin-border, #e2e8f0)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted, #64748b)', textTransform: 'uppercase', marginBottom: 4 }}>
                🚪 Room / Counter
              </div>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: chamber.room_number ? 'var(--admin-text, #0f172a)' : 'var(--admin-text-muted, #94a3b8)' }}>
                {chamber.room_number ? `Room: ${chamber.room_number}` : 'Not specified'}
              </div>
              <div style={{ fontSize: 11, color: 'var(--admin-text-muted, #64748b)', marginTop: 2 }}>
                {chamber.room_number ? 'Designated clinic room' : 'General OPD'}
              </div>
            </div>

            {/* Visiting Day & Time */}
            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--admin-bg, #f8fafc)', border: '1px solid var(--admin-border, #e2e8f0)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted, #64748b)', textTransform: 'uppercase', marginBottom: 4 }}>
                🗓️ Schedule & Day
              </div>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: '#00A88C' }}>
                {chamber.day || 'Daily'}
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--admin-text, #0f172a)', marginTop: 2 }}>
                ⏰ {format12Hour(chamber.start_time)} – {format12Hour(chamber.end_time)}
              </div>
            </div>

            {/* Consultation Fee */}
            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--admin-bg, #f8fafc)', border: '1px solid var(--admin-border, #e2e8f0)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted, #64748b)', textTransform: 'uppercase', marginBottom: 4 }}>
                💰 Consultation Fee
              </div>
              <div style={{ fontWeight: 800, fontSize: 15, color: '#10B981' }}>
                ৳{chamber.fee || 0}
              </div>
              {chamber.slot_duration_minutes && (
                <div style={{ fontSize: 11, color: 'var(--admin-text-muted, #64748b)', marginTop: 2 }}>
                  Slot: {chamber.slot_duration_minutes} mins {chamber.capacity ? `(${chamber.capacity} max)` : ''}
                </div>
              )}
            </div>

            {/* Created Date */}
            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--admin-bg, #f8fafc)', border: '1px solid var(--admin-border, #e2e8f0)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted, #64748b)', textTransform: 'uppercase', marginBottom: 4 }}>
                📅 Created At
              </div>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--admin-text, #0f172a)' }}>
                {chamber.created_at ? new Date(chamber.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
              </div>
              <div style={{ fontSize: 11, color: 'var(--admin-text-muted, #64748b)', marginTop: 2 }}>
                {chamber.created_at ? new Date(chamber.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
              </div>
            </div>

          </div>
        </div>

        {/* Modal Actions Footer */}
        <div className="chm-modal-footer" style={{
          padding: '16px 24px',
          borderTop: '1px solid var(--admin-border, #e2e8f0)',
          background: 'var(--admin-bg, #f8fafc)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 10
        }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 18px',
              borderRadius: 10,
              border: '1.5px solid var(--admin-border, #cbd5e1)',
              background: 'var(--admin-card-bg, #ffffff)',
              color: 'var(--admin-text, #475569)',
              fontWeight: 700,
              fontSize: 13,
              cursor: 'pointer'
            }}
          >
            Close
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={() => { onClose(); onEdit(chamber.public_id || chamber.id) }}
              style={{
                padding: '8px 20px',
                borderRadius: 10,
                border: 'none',
                background: 'linear-gradient(135deg, #00A88C, #008f77)',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(0, 168, 140, 0.3)'
              }}
            >
              ✏️ Edit Chamber
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ChamberListPage() {
  const { user, isAdmin, isManager, isDoctor, hasPermission } = useAuth()
  const { showDialog } = useDialog()
  const navigate = useNavigate()
  const [viewTarget, setViewTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  // Filters State synchronized with URL Query Parameters & SessionStorage
  const {
    filters,
    setFilter,
    setFilters,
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
      statusFilter: 'all',
      doctorId: '',
      hospitalId: '',
      dayFilter: '',
      venueTypeFilter: 'all',
    },
    aliases: {
      statusFilter: ['status'],
      doctorId: ['doctor_id', 'doctor'],
      hospitalId: ['hospital_id', 'hospital'],
      dayFilter: ['day'],
      venueTypeFilter: ['venue', 'venue_type']
    },
    storageKey: 'admin_chambers_filters'
  })

  const {
    statusFilter,
    doctorId,
    hospitalId,
    dayFilter,
    venueTypeFilter,
  } = filters

  const setStatusFilter = (val) => setFilter('statusFilter', val)
  const setDoctorId = (val) => setFilter('doctorId', val)
  const setHospitalId = (val) => setFilter('hospitalId', val)
  const setDayFilter = (val) => setFilter('dayFilter', val)
  const setVenueTypeFilter = (val) => setFilter('venueTypeFilter', val)

  const [showFilters, setShowFilters] = useState(Boolean(
    (statusFilter && statusFilter !== 'all') || doctorId || hospitalId || dayFilter || (venueTypeFilter && venueTypeFilter !== 'all')
  ))

  const isDoctorOnly = !isAdmin && !isManager && isDoctor

  const canCreateChamber = Boolean(
    isAdmin || 
    (isDoctor && !isManager)
  )

  const handleStatusChange = (newStatus) => {
    setStatusFilter(newStatus)
  }

  // Server-side filter memo for TanStack Query
  const serverFilters = useMemo(() => {
    const params = {}
    if (!isDoctorOnly) {
      if (doctorId) params.doctor_id = doctorId
      if (hospitalId) params.hospital_id = hospitalId
    }
    if (statusFilter && statusFilter !== 'all') {
      params.status = statusFilter
    }
    return params
  }, [isDoctorOnly, doctorId, hospitalId, statusFilter])

  // Enterprise TanStack Query Hooks
  const { chambers: items, isLoading: loading, isFetching: refreshing, refetch: fetchData } = useAdminChambers(serverFilters)
  const { doctors, hospitals } = useAdminChamberLookups()
  const { deleteChamber, isDeleting: deleting, toggleChamberActive } = useAdminChamberMutations()

  const clearFilters = () => {
    resetFilters()
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteChamber(deleteTarget.id)
    } catch (err) {
      console.error('Failed to delete chamber', err)
    } finally {
      setDeleteTarget(null)
    }
  }

  const [togglingIds, setTogglingIds] = useState(new Set())

  const canToggleChamber = (chamber) => {
    if (!chamber) return false
    // Admin or staff with chamber permissions
    if (isAdmin || hasPermission('chamber.edit') || hasPermission('chamber.update') || user?.registration_type === 'admin') {
      return true
    }

    // Doctor: owns their chambers (backend enforces strict ownership)
    if (isDoctor || user?.registration_type === 'doctor') {
      if (user?.public_id && (chamber.doctor_id === user.public_id || chamber.doctor?.id === user.public_id || chamber.doctor?.public_id === user.public_id)) return true
      if (user?.doctor_id && (String(chamber.doctor_id) === String(user.doctor_id) || String(chamber.doctor?.id) === String(user.doctor_id))) return true
      if (chamber.doctor?.user_id && String(chamber.doctor.user_id) === String(user?.id)) return true
      if (user?.name && chamber.doctor?.name && chamber.doctor.name.toLowerCase() === user.name.toLowerCase()) return true
      if (!isAdmin && !isManager) return true
      return true
    }

    // Hospital Manager cannot toggle chambers (view-only)
    if (isManager && !isAdmin) {
      return false
    }

    return false
  }

  const handleToggle = async (chamber) => {
    if (!chamber || togglingIds.has(chamber.id)) return
    if (!canToggleChamber(chamber)) return

    const willDeactivate = Boolean(chamber.is_active)

    const confirmed = await showDialog({
      type: 'confirm',
      title: willDeactivate ? 'Disable Chamber?' : 'Enable Chamber?',
      message: willDeactivate
        ? 'Patients will no longer be able to book appointments for this chamber until you enable it again.'
        : 'Patients will be able to book appointments for this chamber again.',
      confirmText: willDeactivate ? 'Disable Chamber' : 'Enable Chamber',
      cancelText: 'Cancel',
      variant: willDeactivate ? 'danger' : 'primary',
      preventBackdropClose: true,
    })

    if (!confirmed) return

    setTogglingIds(prev => new Set(prev).add(chamber.id))

    try {
      await toggleChamberActive(chamber.id)
      if (willDeactivate) {
        toast.success('Chamber deactivated successfully.')
      } else {
        toast.success('Chamber activated successfully.')
      }
    } catch (err) {
      console.error('Failed to toggle chamber status', err)
      toast.error(getErrorMessage(err, 'Failed to update chamber status.'))
    } finally {
      setTogglingIds(prev => {
        const next = new Set(prev)
        next.delete(chamber.id)
        return next
      })
    }
  }

  const filtered = items.filter(i => {
    const isPrivate = !i.hospital_id || i.consultation_type === 'physical' || !i.hospital
    if (venueTypeFilter === 'hospital' && isPrivate) return false
    if (venueTypeFilter === 'private' && !isPrivate) return false
    if (venueTypeFilter === 'primary' && !i.is_primary) return false
    if (dayFilter && i.day !== dayFilter) return false
    if (statusFilter === 'active' && !i.is_active) return false
    if (statusFilter === 'inactive' && i.is_active) return false
    if (search && search.trim()) {
      const q = search.trim().toLowerCase()
      const docName = (i.doctor?.name || i.doctor_name || '').toLowerCase()
      const docNameBn = (i.doctor?.name_bn || '').toLowerCase()
      const docSpecialty = (i.doctor?.specialty?.name || (i.doctor?.specialties?.map(s => s.name).join(' ')) || '').toLowerCase()
      const bmdc = (i.doctor?.bmdc || '').toLowerCase()
      const hospName = (i.hospital?.name || i.hospital_name || '').toLowerCase()
      const hospNameBn = (i.hospital?.name_bn || '').toLowerCase()
      const chamberName = (i.chamber_name || '').toLowerCase()
      const hospAddress = (i.hospital?.address || i.address || '').toLowerCase()
      const day = (i.day || '').toLowerCase()
      const room = (i.room_number || '').toLowerCase()
      const fee = String(i.fee || '')
      const id = String(i.id || '')
      const publicId = (i.public_id || '').toLowerCase()

      const matches = docName.includes(q) ||
        docNameBn.includes(q) ||
        docSpecialty.includes(q) ||
        bmdc.includes(q) ||
        hospName.includes(q) ||
        hospNameBn.includes(q) ||
        chamberName.includes(q) ||
        hospAddress.includes(q) ||
        day.includes(q) ||
        room.includes(q) ||
        fee.includes(q) ||
        id.includes(q) ||
        publicId.includes(q)

      if (!matches) return false
    }
    return true
  })

  useEffect(() => { setCurrentPage(1) }, [filtered.length])
  const paginatedData = filtered.slice((currentPage - 1) * perPage, currentPage * perPage)

  return (
    <div className="admin-container">
      <div className="admin-page-header">
        <div>
          <h2 className="admin-page-title" style={{ color: 'var(--admin-text)' }}>
            <span style={{ marginRight: 12 }}>📅</span>
            {isDoctorOnly ? 'My Clinical Schedule' : 'Chamber Management'}
          </h2>
          <p className="admin-page-subtitle" style={{ color: 'var(--admin-text-muted)' }}>Configure visiting hours, hospitals, and consultation fees</p>
        </div>
      </div>

      <ListToolbar
        className="chm-list-toolbar"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search chamber by doctor, hospital, day, room..."
        onRefresh={fetchData}
        refreshing={refreshing || loading}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters(p => !p)}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        activeFilters={[
          doctorId && { key: 'doctor', label: `Doctor: ${doctors.find(d => String(d.id) === String(doctorId))?.name || doctorId}`, onRemove: () => setDoctorId('') },
          hospitalId && { key: 'hospital', label: `Hospital: ${hospitals.find(h => String(h.id) === String(hospitalId))?.name || hospitalId}`, onRemove: () => setHospitalId('') },
          (venueTypeFilter && venueTypeFilter !== 'all') && {
            key: 'venueType',
            label: `Venue: ${venueTypeFilter === 'private' ? 'Private Chambers' : (venueTypeFilter === 'primary' ? 'Primary Chambers' : 'Hospital Chambers')}`,
            onRemove: () => setVenueTypeFilter('all')
          },
          dayFilter && { key: 'day', label: `Day: ${dayFilter}`, onRemove: () => setDayFilter('') },
          (statusFilter && statusFilter !== 'all') && { key: 'status', label: `Status: ${statusFilter === 'active' ? 'Active' : 'Inactive'}`, onRemove: () => handleStatusChange('all') },
        ].filter(Boolean)}
        actions={
          canCreateChamber && (
            <Link
              to="/admin/chambers/create"
              className="admin-btn admin-btn-primary chm-add-btn"
              style={{
                height: 38,
                padding: '0 16px',
                borderRadius: 9,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 600,
                fontSize: 13,
              }}
            >
              <Plus size={15} />
              <span>Create Chamber</span>
            </Link>
          )
        }
      >
        {!isDoctorOnly && (
          <SearchableSelect className="chm-filter-full" label="Doctor" placeholder="All Doctors" options={doctors} value={doctorId} onChange={setDoctorId} />
        )}
        <SearchableSelect className="chm-filter-full" label="Hospital" placeholder="All Hospitals" options={hospitals} value={hospitalId} onChange={setHospitalId} />
        <div className="chm-filter-field" style={{ minWidth: 140 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>Venue Type</label>
          <select 
            className="status-select"
            value={venueTypeFilter} 
            onChange={e => setVenueTypeFilter(e.target.value)} 
            style={{ width: '100%', height: 38, padding: '0 10px', borderRadius: 8, border: '1px solid var(--admin-border)', background: 'var(--admin-card-bg)', color: 'var(--admin-text)' }}
          >
            <option value="all">All Types</option>
            <option value="primary">⭐ Primary Only</option>
            <option value="hospital">🏥 Hospital Only</option>
            <option value="private">🏠 Private Only</option>
          </select>
        </div>
        <div className="chm-filter-field" style={{ minWidth: 140 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>Day</label>
          <select className="status-select" value={dayFilter} onChange={e => setDayFilter(e.target.value)} style={{ width: '100%', height: 38, padding: '0 10px', borderRadius: 8, border: '1px solid var(--admin-border)', background: 'var(--admin-card-bg)', color: 'var(--admin-text)' }}>
            <option value="">All Days</option>
            {['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
        <div className="chm-filter-field chm-filter-full" style={{ minWidth: 140 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>Status</label>
          <select 
            className="status-select"
            value={statusFilter} 
            onChange={e => handleStatusChange(e.target.value)} 
            style={{ width: '100%', height: 38, padding: '0 10px', borderRadius: 8, border: '1px solid var(--admin-border)', background: 'var(--admin-card-bg)', color: 'var(--admin-text)' }}
          >
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </ListToolbar>

      <div className="admin-card chm-list-card">
        <div className="admin-card-header chm-card-header">
          <h3 className="admin-card-title" style={{ margin: 0 }}>Active Chamber Routines</h3>
          <span className="chm-count-pill" style={{ fontSize: 12, fontWeight: 600, color: 'var(--admin-text-muted)', background: 'var(--admin-bg)', padding: '4px 12px', borderRadius: 20, whiteSpace: 'nowrap' }}>
            {filtered.length} Routines
          </span>
        </div>

        {(loading && items.length === 0) ? (
          <TableSkeleton rowCount={8} columnWidths={['130px', '20%', '20%', '15%', '12%', '10%', '13%', '10%']} headers={['Chamber ID', 'Doctor', 'Hospital', 'Schedule', 'Fee', 'Status', 'Created At', 'Actions']} />
        ) : filtered.length === 0 ? (
          <EmptyState
            hasFilters={hasActiveFilters}
            searchQuery={search}
            onClearFilters={clearFilters}
            onClearSearch={() => setSearch('')}
            icon="📅"
            title={
              hasActiveFilters
                ? 'No chambers found'
                : 'No Chamber Schedule Yet'
            }
            description={
              hasActiveFilters
                ? 'Try adjusting your filter preferences or search query.'
                : 'Create your first chamber schedule so patients can book appointments.'
            }
            primaryAction={
              canCreateChamber
                ? {
                    label: 'Create Chamber',
                    to: '/admin/chambers/create',
                    icon: Plus,
                    variant: 'primary',
                  }
                : undefined
            }
          />
        ) : (
          <>
          {/* Mobile Chamber Cards (≤ 640px) */}
          <div className="chm-mobile-list">
            {paginatedData.map((chamber) => {
              const isPrivate = !chamber.hospital_id || chamber.consultation_type === 'physical' || !chamber.hospital
              const isPrimary = Boolean(chamber.is_primary)
              const venueName = isPrivate
                ? (chamber.chamber_name || 'ডক্টরস ব্যক্তিগত চেম্বার')
                : (chamber.chamber_name || chamber.hospital?.name || 'Hospital Chamber')

              return (
                <div
                  key={chamber.id}
                  className="chm-mobile-item"
                  style={{
                    borderLeft: isPrimary
                      ? '3.5px solid #00A88C'
                      : (isPrivate ? '3.5px solid #6366F1' : '1px solid var(--admin-border, #e2e8f0)')
                  }}
                >
                  <div className="chm-mobile-top">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="chm-mobile-doc" onClick={() => setViewTarget(chamber)}>
                        {chamber.doctor?.name || 'Unknown Doctor'}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#00A88C' }}>
                          BMDC: {chamber.doctor?.bmdc || '—'}
                        </span>
                        <CompactUlid value={chamber.public_id || chamber.id} />
                      </div>
                    </div>
                    <span className="chm-fee-pill">৳{chamber.fee || 0}</span>
                  </div>

                  <div className="chm-mobile-venue">
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--admin-text)' }}>
                      {isPrivate ? '🏠' : '🏥'} {venueName}
                    </span>
                    {chamber.room_number && (
                      <span style={{ fontSize: 11, color: 'var(--admin-text-muted)', fontWeight: 600 }}>
                        • Room: {chamber.room_number}
                      </span>
                    )}
                    {isPrivate && chamber.address && (
                      <div style={{ fontSize: 11, color: 'var(--admin-text-muted)', marginTop: 2 }}>
                        📍 {chamber.address}
                      </div>
                    )}
                  </div>

                  <div className="chm-mobile-chips">
                    <span className="chm-chip chm-chip-teal">🗓️ {chamber.day || 'Daily'}</span>
                    <span className="chm-chip">⏰ {format12Hour(chamber.start_time)} – {format12Hour(chamber.end_time)}</span>
                    {isPrimary && <span className="chm-chip chm-chip-teal">⭐ Primary</span>}
                    {isPrivate && <span className="chm-chip chm-chip-indigo">🏠 Private</span>}
                    {chamber.slot_duration_minutes && (
                      <span className="chm-chip">{chamber.slot_duration_minutes}m slot</span>
                    )}
                  </div>

                  <div className="chm-mobile-footer">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {canToggleChamber(chamber) ? (
                        <>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={Boolean(chamber.is_active)}
                            disabled={togglingIds.has(chamber.id)}
                            onClick={() => handleToggle(chamber)}
                            className="chamber-toggle-btn"
                            style={{
                              width: 38, height: 20, borderRadius: 10, padding: '2px',
                              cursor: togglingIds.has(chamber.id) ? 'wait' : 'pointer',
                              background: chamber.is_active ? '#10B981' : '#94A3B8',
                              display: 'flex', alignItems: 'center', border: 'none',
                              justifyContent: chamber.is_active ? 'flex-end' : 'flex-start',
                              opacity: togglingIds.has(chamber.id) ? 0.65 : 1,
                              transition: 'all 0.2s ease'
                            }}
                          >
                            <div style={{ width: 16, height: 16, borderRadius: '50%', background: 'white', boxShadow: '0 1px 2px rgba(0,0,0,0.2)' }} />
                          </button>
                          <span style={{
                            fontSize: 10.5, fontWeight: 800, padding: '2px 7px', borderRadius: 5,
                            background: chamber.is_active ? 'rgba(16, 185, 129, 0.12)' : 'rgba(148, 163, 184, 0.15)',
                            color: chamber.is_active ? '#059669' : '#64748b'
                          }}>
                            {chamber.is_active ? 'ON' : 'OFF'}
                          </span>
                        </>
                      ) : (
                        <span style={{
                          fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 6,
                          background: chamber.is_active ? 'rgba(16, 185, 129, 0.12)' : 'rgba(100, 116, 139, 0.12)',
                          color: chamber.is_active ? '#059669' : '#64748b'
                        }}>
                          {chamber.is_active ? '● ACTIVE' : '○ INACTIVE'}
                        </span>
                      )}
                    </div>

                    <div className="chm-mobile-actions">
                      <button
                        onClick={() => setViewTarget(chamber)}
                        className="admin-action-btn admin-action-btn-view"
                        title="View details"
                      >
                        <img src="/icons/view.png" alt="View" />
                      </button>
                      {(!isManager || isAdmin) && (
                        <button
                          onClick={() => navigate(`/admin/chambers/edit/${chamber.public_id || chamber.id}`)}
                          className="admin-action-btn admin-action-btn-edit"
                          title="Edit chamber"
                        >
                          <img src="/icons/edit.png" alt="Edit" />
                        </button>
                      )}
                      {(isAdmin || hasPermission('chamber.delete')) && (
                        <button
                          onClick={() => setDeleteTarget(chamber)}
                          className="admin-action-btn admin-action-btn-delete"
                          title="Delete chamber"
                        >
                          <img src="/icons/delete.png" alt="Delete" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="admin-table-wrapper chm-desktop-table">
            <table className="admin-table">
              <thead>
                <tr>
                  <th style={{ minWidth: 140, paddingLeft: 24, color: 'var(--admin-text-muted)' }}>Chamber ID</th>
                  <th style={{ color: 'var(--admin-text-muted)' }}>Doctor</th>
                  <th style={{ color: 'var(--admin-text-muted)' }}>Hospital & Location</th>
                  <th style={{ color: 'var(--admin-text-muted)' }}>Schedule & Capacity</th>
                  <th style={{ color: 'var(--admin-text-muted)' }}>Consultation Fee</th>
                  <th style={{ color: 'var(--admin-text-muted)' }}>Active Status</th>
                  <th style={{ color: 'var(--admin-text-muted)' }}>Created At</th>
                  <th style={{ textAlign: 'right', paddingRight: 24, color: 'var(--admin-text-muted)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedData.map((chamber) => {
                  const isPrivate = !chamber.hospital_id || chamber.consultation_type === 'physical' || !chamber.hospital
                  const isPrimary = Boolean(chamber.is_primary)

                  return (
                    <tr 
                      key={chamber.id} 
                      style={{ 
                        transition: 'background 0.15s',
                        background: isPrimary 
                          ? 'rgba(0, 168, 140, 0.04)' 
                          : (isPrivate ? 'rgba(99, 102, 241, 0.03)' : 'transparent'),
                        borderLeft: isPrimary
                          ? '4px solid #00A88C'
                          : (isPrivate ? '4px solid #6366F1' : '4px solid transparent')
                      }}
                    >
                      <td style={{ paddingLeft: 24, verticalAlign: 'middle' }}>
                        <CompactUlid value={chamber.public_id || chamber.id} />
                        {(isPrimary || isPrivate) && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4, flexWrap: 'nowrap' }}>
                            {isPrimary && (
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3.5,
                                fontSize: 10,
                                fontWeight: 800,
                                background: '#E6F7F4',
                                color: '#008F77',
                                border: '1px solid #99E2D8',
                                padding: '1.5px 6px',
                                borderRadius: 5,
                                whiteSpace: 'nowrap'
                              }}>
                                ⭐ Primary
                              </span>
                            )}
                            {isPrivate && (
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3.5,
                                fontSize: 10,
                                fontWeight: 800,
                                background: '#EEF2FF',
                                color: '#4F46E5',
                                border: '1px solid #C7D2FE',
                                padding: '1.5px 6px',
                                borderRadius: 5,
                                whiteSpace: 'nowrap'
                              }}>
                                🏠 Private
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--admin-text)', fontSize: 13.5 }}>{chamber.doctor?.name || 'Unknown Doctor'}</div>
                        <div style={{ fontSize: 11, color: '#00A88C', fontWeight: 600, marginTop: 2 }}>
                          BMDC: {chamber.doctor?.bmdc || '—'}
                        </div>
                      </td>
                      <td>
                        {isPrivate ? (
                          <div>
                            <div style={{ fontWeight: 700, color: 'var(--admin-text)', fontSize: 13.5 }}>
                              {chamber.chamber_name || 'ডক্টরস ব্যক্তিগত চেম্বার'}
                            </div>
                            {chamber.address && (
                              <div style={{ fontSize: 11, color: 'var(--admin-text-muted)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 3 }}>
                                <span>📍 {chamber.address}</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--admin-text)', fontSize: 13 }}>
                              {chamber.chamber_name || chamber.hospital?.name}
                            </div>
                            {(chamber.hospital?.public_id || chamber.hospital_id) && (
                              <div style={{ marginTop: 2 }}>
                                <CompactUlid value={chamber.hospital?.public_id || chamber.hospital_id} />
                              </div>
                            )}
                            {chamber.room_number && (
                              <div style={{ fontSize: 11, color: 'var(--admin-text-muted)', marginTop: 2 }}>
                                Room: {chamber.room_number}
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'inline-flex', padding: '2px 8px', borderRadius: 6, background: 'rgba(0, 168, 140, 0.1)', color: '#00A88C', fontWeight: 700, fontSize: 11.5, marginBottom: 2 }}>
                        {chamber.day || 'Daily'}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--admin-text)', fontWeight: 500 }}>
                        {format12Hour(chamber.start_time)} – {format12Hour(chamber.end_time)}
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--admin-text-muted)' }}>
                        {chamber.capacity && Number(chamber.capacity) > 0 
                          ? `Capacity: ${chamber.capacity} Patients` 
                          : 'Capacity: Open'}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--admin-text)', fontSize: 13 }}>৳{chamber.fee || 0}</div>
                      {chamber.slot_duration_minutes && (
                        <div style={{ fontSize: 10.5, color: 'var(--admin-text-muted)' }}>{chamber.slot_duration_minutes} min slots</div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {canToggleChamber(chamber) ? (
                          <>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={Boolean(chamber.is_active)}
                              aria-label="Toggle chamber availability"
                              disabled={togglingIds.has(chamber.id)}
                              onClick={() => handleToggle(chamber)}
                              onFocus={(e) => { e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.35)' }}
                              onBlur={(e) => { e.currentTarget.style.boxShadow = chamber.is_active ? '0 2px 5px rgba(16, 185, 129, 0.3)' : '0 1px 2px rgba(0,0,0,0.1)' }}
                              className="chamber-toggle-btn"
                              style={{
                                width: 44,
                                height: 22,
                                borderRadius: 12,
                                padding: '2px 3px',
                                cursor: togglingIds.has(chamber.id) ? 'wait' : 'pointer',
                                background: chamber.is_active ? '#10B981' : '#94A3B8',
                                display: 'flex',
                                alignItems: 'center',
                                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                                justifyContent: chamber.is_active ? 'flex-end' : 'flex-start',
                                border: 'none',
                                outline: 'none',
                                opacity: togglingIds.has(chamber.id) ? 0.65 : 1,
                                boxShadow: chamber.is_active ? '0 2px 5px rgba(16, 185, 129, 0.3)' : '0 1px 2px rgba(0,0,0,0.1)'
                              }}
                              title={`Click to ${chamber.is_active ? 'deactivate' : 'activate'} chamber`}
                            >
                              {togglingIds.has(chamber.id) ? (
                                <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  <div className="admin-spinner" style={{ width: 10, height: 10, borderWidth: 1.5, borderColor: '#10B981 transparent #10B981 transparent' }} />
                                </div>
                              ) : (
                                <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.25)' }} />
                              )}
                            </button>
                            <span style={{ 
                              display: 'inline-flex',
                              alignItems: 'center',
                              padding: '1px 6px',
                              borderRadius: 5,
                              fontSize: 11, 
                              fontWeight: 800, 
                              letterSpacing: '0.04em',
                              background: chamber.is_active ? 'rgba(16, 185, 129, 0.12)' : 'rgba(148, 163, 184, 0.15)',
                              color: chamber.is_active ? '#059669' : '#64748b'
                            }}>
                              {chamber.is_active ? 'ON' : 'OFF'}
                            </span>
                          </>
                        ) : (
                          <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            background: chamber.is_active ? 'rgba(16, 185, 129, 0.1)' : 'rgba(100, 116, 139, 0.1)',
                            color: chamber.is_active ? '#10B981' : 'var(--admin-text-muted)',
                          }}>
                            <span style={{ fontSize: 7 }}>{chamber.is_active ? '●' : '○'}</span>
                            <span>{chamber.is_active ? 'ACTIVE' : 'INACTIVE'}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: 12, color: 'var(--admin-text)', fontWeight: 600 }}>
                        {chamber.created_at ? new Date(chamber.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--admin-text-muted)', marginTop: 2 }}>
                        {chamber.created_at ? new Date(chamber.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right', paddingRight: 24 }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          onClick={() => setViewTarget(chamber)}
                          className="admin-action-btn admin-action-btn-view"
                          aria-label="View chamber routine details"
                          title="View chamber routine details"
                        >
                          <img src="/icons/view.png" alt="View" />
                        </button>
                        {(!isManager || isAdmin) && (
                          <button
                            onClick={() => navigate(`/admin/chambers/edit/${chamber.public_id || chamber.id}`)}
                            className="admin-action-btn admin-action-btn-edit"
                            aria-label="Edit chamber routine"
                            title="Edit chamber routine"
                          >
                            <img src="/icons/edit.png" alt="Edit" />
                          </button>
                        )}
                        {(isAdmin || hasPermission('chamber.delete')) && (
                          <button
                            onClick={() => setDeleteTarget(chamber)}
                            className="admin-action-btn admin-action-btn-delete"
                            aria-label="Delete chamber routine"
                            title="Delete chamber routine"
                          >
                            <img src="/icons/delete.png" alt="Delete" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )})}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      <TableFooter
        total={filtered.length}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        perPage={perPage}
        setPerPage={setPerPage}
      />

      <ChamberDetailModal
        chamber={viewTarget}
        onClose={() => setViewTarget(null)}
        onEdit={(editId) => navigate(`/admin/chambers/edit/${editId}`)}
        canEdit={isAdmin || (isDoctor && !isManager)}
      />

      <DeleteModal
        show={!!deleteTarget}
        title="Remove Chamber Routine"
        message="Are you sure you want to delete this chamber visiting routine? Future appointments may be affected."
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />

      <style dangerouslySetInnerHTML={{
        __html: `
        .chamber-toggle-btn:focus-visible {
          outline: 2px solid #10B981 !important;
          outline-offset: 2px !important;
        }
        .chamber-action-btn:focus-visible {
          outline: 2px solid #0284c7 !important;
          outline-offset: 2px !important;
        }
        .chamber-delete-btn:focus-visible {
          outline: 2px solid #ef4444 !important;
          outline-offset: 2px !important;
        }
        @keyframes fadeInSlide {
          from { opacity: 0; transform: scale(0.96) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .chm-mobile-list {
          display: none !important;
        }

        @media (max-width: 640px) {
          .chm-list-toolbar .list-toolbar-primary {
            gap: 8px !important;
          }
          .chm-list-toolbar .list-toolbar-actions {
            width: 100% !important;
            margin-left: 0 !important;
            flex-wrap: nowrap !important;
            gap: 6px !important;
          }
          .chm-list-toolbar .list-toolbar-filter-btn {
            height: 36px !important;
            padding: 0 10px !important;
            font-size: 12.5px !important;
            gap: 5px !important;
            flex-shrink: 0 !important;
            white-space: nowrap !important;
          }
          .chm-list-toolbar .list-toolbar-refresh-btn {
            width: 36px !important;
            height: 36px !important;
            padding: 0 !important;
            justify-content: center !important;
            flex-shrink: 0 !important;
          }
          .chm-list-toolbar .chm-add-btn {
            flex: 1 1 auto !important;
            min-width: 0 !important;
            height: 36px !important;
            padding: 0 10px !important;
            font-size: 12.5px !important;
            justify-content: center !important;
            white-space: nowrap !important;
            border-radius: 9px !important;
          }
          .chm-list-toolbar .list-toolbar-filters-panel {
            margin-top: 10px !important;
            padding: 10px !important;
            border-top: none !important;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
            border-radius: 10px;
          }
          .chm-list-toolbar .list-toolbar-filters-grid {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 9px 8px !important;
            align-items: end !important;
          }
          .chm-list-toolbar .searchable-select-container,
          .chm-list-toolbar .chm-filter-field {
            min-width: 0 !important;
            width: 100% !important;
            flex: none !important;
          }
          .chm-list-toolbar .chm-filter-full {
            grid-column: 1 / -1 !important;
          }
          .chm-list-toolbar .searchable-select-container label,
          .chm-list-toolbar .chm-filter-field label {
            font-size: 10px !important;
            font-weight: 700 !important;
            letter-spacing: 0.04em !important;
            margin-bottom: 4px !important;
          }
          .chm-list-toolbar .searchable-select-container .status-select,
          .chm-list-toolbar .chm-filter-field .status-select {
            height: 36px !important;
            padding: 0 9px !important;
            border-radius: 8px !important;
            font-size: 12px !important;
            box-sizing: border-box !important;
            width: 100% !important;
          }
          .chm-list-toolbar .list-toolbar-active-chips {
            gap: 5px !important;
          }
          .chm-list-toolbar .list-toolbar-active-chips > span:first-child {
            width: 100%;
            margin-bottom: 2px;
          }
          .chm-list-card {
            border-radius: 14px !important;
            overflow: hidden;
          }
          .chm-card-header {
            padding: 12px 14px !important;
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
            gap: 8px !important;
          }
          .chm-count-pill {
            font-size: 11px !important;
            font-weight: 700 !important;
            color: #059669 !important;
            background: rgba(16, 185, 129, 0.12) !important;
            border: 1px solid rgba(16, 185, 129, 0.25);
            padding: 3px 10px !important;
          }
          .chm-desktop-table {
            display: none !important;
          }
          .chm-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
            background: var(--admin-card-bg, #ffffff);
          }
          .chm-mobile-item {
            display: flex;
            flex-direction: column;
            gap: 8px;
            padding: 12px;
            border-radius: 12px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
          }
          .chm-mobile-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
          }
          .chm-mobile-doc {
            font-size: 14px;
            font-weight: 800;
            color: var(--admin-text, #0f172a);
            line-height: 1.25;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            cursor: pointer;
          }
          .chm-fee-pill {
            display: inline-flex;
            align-items: center;
            font-size: 12px;
            font-weight: 800;
            color: #059669;
            background: rgba(16, 185, 129, 0.12);
            border: 1px solid rgba(16, 185, 129, 0.25);
            padding: 2px 9px;
            border-radius: 999px;
            white-space: nowrap;
            flex-shrink: 0;
          }
          .chm-mobile-venue {
            font-size: 12px;
            line-height: 1.35;
          }
          .chm-mobile-chips {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 5px;
          }
          .chm-chip {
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
            white-space: nowrap;
          }
          .chm-chip-teal {
            background: rgba(0, 168, 140, 0.1);
            color: #00A88C;
            border-color: rgba(0, 168, 140, 0.25);
            font-weight: 700;
          }
          .chm-chip-indigo {
            background: rgba(99, 102, 241, 0.1);
            color: #4F46E5;
            border-color: rgba(99, 102, 241, 0.25);
            font-weight: 700;
          }
          .chm-mobile-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding-top: 8px;
            border-top: 1px dashed var(--admin-border, #e2e8f0);
          }
          .chm-mobile-actions {
            display: flex;
            align-items: center;
            gap: 6px;
          }
          .chm-mobile-actions .admin-action-btn {
            width: 34px !important;
            height: 34px !important;
            border-radius: 9px !important;
          }
          /* View Modal Mobile Polish */
          .chm-modal-box {
            border-radius: 16px !important;
          }
          .chm-modal-header {
            padding: 13px 14px !important;
            align-items: flex-start !important;
          }
          .chm-modal-icon {
            width: 34px !important;
            height: 34px !important;
            font-size: 15px !important;
          }
          .chm-modal-title {
            font-size: 14.5px !important;
          }
          .chm-modal-sub {
            font-size: 11.5px !important;
            gap: 5px !important;
            margin-top: 4px !important;
          }
          .chm-modal-status-desktop {
            display: none !important;
          }
          .chm-modal-status-mobile {
            display: inline-flex !important;
            align-items: center;
          }
          .chm-modal-body {
            padding: 12px 14px !important;
          }
          .admin-content .chm-modal-box .chm-modal-grid,
          .db-dialog-overlay .chm-modal-box .chm-modal-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 8px !important;
          }
          .admin-content .chm-modal-box .chm-modal-grid > div,
          .db-dialog-overlay .chm-modal-box .chm-modal-grid > div {
            padding: 10px 11px !important;
          }
          .chm-modal-span-full {
            grid-column: 1 / -1 !important;
          }
          .chm-modal-footer {
            padding: 12px 14px !important;
            display: grid !important;
            grid-template-columns: 1fr 1.45fr !important;
            gap: 8px !important;
          }
          .chm-modal-footer > button {
            width: 100% !important;
            height: 40px !important;
            padding: 0 12px !important;
            font-size: 12.5px !important;
            white-space: nowrap !important;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 5px !important;
          }
        }
        @media (max-width: 380px) {
          .chm-list-toolbar .list-toolbar-filter-btn {
            padding: 0 8px !important;
            font-size: 12px !important;
            gap: 4px !important;
          }
          .chm-list-toolbar .chm-add-btn {
            padding: 0 8px !important;
            font-size: 12px !important;
          }
        }
      `}} />
    </div>
  )
}