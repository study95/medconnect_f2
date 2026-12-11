// DoctorListPage.jsx — Admin doctor management + Doctor own profile
import { useState, useEffect, useRef, useMemo } from 'react'
import { Filter, ChevronDown, ChevronUp, Award, IdCard, Copy, Check, AlertTriangle, FileText, ExternalLink, ShieldCheck, Clock } from 'lucide-react'
import { getMediaUrl } from '../../../utils/mediaUtils'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import { useDebounce } from '../../../hooks/useDebounce'
import useTableUrlFilters from '../../../hooks/useTableUrlFilters'
import { useMyDoctorProfile, useAdminDoctors, useAdminDoctorLookups, useAdminDoctorMutations } from '../../../features/doctors/useAdminDoctors'
import DeleteModal from '../../../components/admin/DeleteModal'
import ListToolbar from '../../../components/admin/ListToolbar'
import { TableSkeleton, DetailSkeleton } from '../../../components/common/Skeletons'
import EmptyState from '../../../components/common/EmptyState'
import CompactUlid from '../../../components/common/CompactUlid'
import TableFooter from '../../../components/admin/TableFooter'
import { PulseLight } from '../../../components/common/NewItemPulseLight'
import { useSeenTracker } from '../../../utils/seenTracker'
import toast from 'react-hot-toast'
import { getErrorMessage } from '../../../utils/errorHelper'
import { getDoctorSeatInvitations, acceptDoctorSeatInvitation, rejectDoctorSeatInvitation } from '../../../api/subscriptionApi'

const DEMO_AVATAR = '/images/default-doctor.png'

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
          border: checked || indeterminate ? '1.5px solid #10B981' : '1.5px solid #D1D5DB',
          background: checked || indeterminate ? '#10B981' : '#FFFFFF',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.15s ease-in-out',
          boxShadow: checked || indeterminate ? '0 1px 3px rgba(16, 185, 129, 0.3)' : '0 1px 2px rgba(0,0,0,0.04)',
        }}
      >
        {checked && (
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
        {!checked && indeterminate && (
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        )}
      </span>
    </label>
  )
}

// Custom Searchable Dropdown Component (Premium Select)
function SearchableSelect({ label, options, value, onChange, placeholder, disabled = false, className = '' }) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const dropdownRef = useRef(null)
  const inputRef = useRef(null)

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
    <div className={`searchable-select-container ${className}`} ref={dropdownRef} style={{ position: 'relative', flex: '1 1 180px', opacity: disabled ? 0.6 : 1 }}>
      <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</label>
      <div
        className="status-select"
        style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6,
          cursor: disabled ? 'not-allowed' : 'pointer', background: 'var(--admin-card-bg)',
          height: 42, padding: '0 14px', border: '1px solid var(--admin-border)', borderRadius: 10,
          fontSize: 13, fontWeight: 500, boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)', transition: 'all 0.2s',
          color: 'var(--admin-text)'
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
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2)', overflow: 'hidden', zIndex: 1000
        }}>
          <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--admin-border)', background: 'var(--admin-bg)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, flexShrink: 0 }}>🔍</span>
            <input
              ref={inputRef}
              type="text"
              autoFocus
              placeholder="Search..."
              style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: 12.5, width: '100%', minWidth: 0, color: 'var(--admin-text)' }}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div style={{ maxHeight: 250, overflowY: 'auto' }}>
            {filteredOptions.length === 0 ? (
              <div style={{ padding: '20px 14px', textAlign: 'center', color: 'var(--admin-text-muted)', fontSize: 12 }}>No matching results</div>
            ) : (
              filteredOptions.map(opt => (
                <div
                  key={opt.id}
                  style={{
                    padding: '10px 14px', fontSize: 13, cursor: 'pointer',
                    background: value.toString() === opt.id.toString() ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                    borderBottom: '1px solid var(--admin-border)',
                    color: 'var(--admin-text)'
                  }}
                  onMouseEnter={(e) => e.target.style.background = 'rgba(0, 168, 140, 0.05)'}
                  onMouseLeave={(e) => e.target.style.background = value.toString() === opt.id.toString() ? 'rgba(99, 102, 241, 0.1)' : 'transparent'}
                  onClick={() => {
                    onChange(opt.id.toString())
                    setIsOpen(false)
                    setSearch('')
                  }}
                >
                  <div style={{ fontWeight: value.toString() === opt.id.toString() ? 700 : 500 }}>{opt.name}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default function DoctorListPage() {
  const { user, isAdmin, isManager, isDoctor } = useAuth()
  const { isSeen, markSeen } = useSeenTracker('doctors')
  const navigate = useNavigate()
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false)
  const [copiedDoctorId, setCopiedDoctorId] = useState(false)

  // Filters State synchronized with URL Query Parameters & SessionStorage
  const {
    filters,
    setFilter,
    setFilters,
    resetFilters,
    search,
    setSearch,
    debouncedSearch,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    hasActiveFilters: hasTableFilters
  } = useTableUrlFilters({
    initialFilters: {
      divisionId: '',
      districtId: '',
      upazilaId: '',
      unionId: '',
      statusFilter: '',
      top10Filter: '',
      telemedicineFilter: '',
      specialtyId: '',
      verificationStatus: '',
      fromDate: '',
      toDate: '',
    },
    aliases: {
      statusFilter: ['is_active', 'status'],
      divisionId: ['division_id'],
      districtId: ['district_id'],
      upazilaId: ['upazila_id'],
      unionId: ['union_id'],
      specialtyId: ['specialty_id'],
      top10Filter: ['top_10_doctor'],
      telemedicineFilter: ['available_telemedicine'],
      verificationStatus: ['verification_status'],
      fromDate: ['from_date', 'start_date', 'registered_from'],
      toDate: ['to_date', 'end_date', 'registered_to'],
    },
    storageKey: 'admin_doctors_filters'
  })

  const {
    divisionId,
    districtId,
    upazilaId,
    unionId,
    statusFilter,
    top10Filter,
    telemedicineFilter,
    specialtyId,
    verificationStatus,
    fromDate,
    toDate,
  } = filters

  const setDivisionId = (val) => setFilter('divisionId', val)
  const setDistrictId = (val) => setFilter('districtId', val)
  const setUpazilaId = (val) => setFilter('upazilaId', val)
  const setUnionId = (val) => setFilter('unionId', val)
  const setStatusFilter = (val) => setFilter('statusFilter', val)
  const setTop10Filter = (val) => setFilter('top10Filter', val)
  const setTelemedicineFilter = (val) => setFilter('telemedicineFilter', val)
  const setSpecialtyId = (val) => setFilter('specialtyId', val)
  const setVerificationStatus = (val) => setFilter('verificationStatus', val)
  const setFromDate = (val) => setFilter('fromDate', val)
  const setToDate = (val) => setFilter('toDate', val)

  const [showFilters, setShowFilters] = useState(Boolean(
    divisionId || districtId || upazilaId || unionId || statusFilter !== '' || top10Filter !== '' || telemedicineFilter !== '' || specialtyId || verificationStatus || fromDate || toDate
  ))

  const isDoctorOnly = !isAdmin && !isManager && isDoctor

  // Server-side filter memo for TanStack Query (Admin / Hospital views)
  const serverFilters = useMemo(() => {
    const params = {
      page: currentPage,
      per_page: perPage,
    }
    if (debouncedSearch && debouncedSearch.trim()) params.search = debouncedSearch.trim()
    if (divisionId) params.division_id = divisionId
    if (districtId) params.district_id = districtId
    if (upazilaId) params.upazila_id = upazilaId
    if (unionId) params.union_id = unionId
    if (statusFilter !== '') params.is_active = statusFilter
    if (top10Filter !== '') params.top_10_doctor = top10Filter
    if (telemedicineFilter !== '') params.available_telemedicine = telemedicineFilter
    if (specialtyId) params.specialty_id = specialtyId
    if (verificationStatus) params.verification_status = verificationStatus
    if (fromDate) params.from_date = fromDate
    if (toDate) params.to_date = toDate
    return params
  }, [currentPage, perPage, debouncedSearch, divisionId, districtId, upazilaId, unionId, statusFilter, top10Filter, telemedicineFilter, specialtyId, verificationStatus, fromDate, toDate])

  // Dedicated lightweight own-profile query for Doctor Portal (/doctor/me)
  const {
    doctor: myDoctorProfile,
    isLoading: loadingMyProfile,
    refetch: refetchMyProfile,
  } = useMyDoctorProfile({ enabled: isDoctorOnly })

  // Enterprise TanStack Query Hooks (disabled for Doctor-only portal to prevent 5,000-row directory fetches)
  const {
    doctors,
    total,
    isLoading: loadingList,
    isFetching: refreshing,
    refetch: refetchDoctorsList,
  } = useAdminDoctors(serverFilters, { enabled: !isDoctorOnly })

  const { divisions, specialties, districts, upazilas, unions } = useAdminDoctorLookups({
    divisionId,
    districtId,
    upazilaId,
    enabled: !isDoctorOnly,
    includeHospitals: false,
  })

  const loading = isDoctorOnly ? loadingMyProfile : loadingList
  const fetchDoctors = isDoctorOnly ? refetchMyProfile : refetchDoctorsList
  const {
    deleteDoctor,
    isDeleting: deleting,
    bulkDeleteDoctors,
    isBulkDeleting: bulkDeleting,
    toggleStatus,
  } = useAdminDoctorMutations()

  const handleDivisionChange = (val) => {
    setFilters({ divisionId: val, districtId: '', upazilaId: '', unionId: '' })
  }

  const handleDistrictChange = (val) => {
    setFilters({ districtId: val, upazilaId: '', unionId: '' })
  }

  const handleUpazilaChange = (val) => {
    setFilters({ upazilaId: val, unionId: '' })
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteDoctor(deleteTarget.id)
      toast.success('Doctor deleted successfully.')
      setSelectedIds(prev => prev.filter(id => id !== deleteTarget.id))
    } catch (err) {
      console.error('Failed to delete doctor', err)
      toast.error('Failed to delete doctor.')
    } finally {
      setDeleteTarget(null)
    }
  }

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return
    try {
      const res = await bulkDeleteDoctors(selectedIds)
      toast.success(res.data?.message || `Successfully deleted ${selectedIds.length} doctor(s).`)
      setSelectedIds([])
      setShowBulkDeleteModal(false)
    } catch (err) {
      console.error('Failed to delete selected doctors', err)
      toast.error(err.response?.data?.message || 'Failed to delete selected doctors')
    }
  }

  const clearFilters = () => {
    resetFilters()
  }

  const handleToggleStatus = async (doctor) => {
    try {
      await toggleStatus({ id: doctor.id, is_active: !doctor.is_active })
      window.dispatchEvent(new Event('unread-count-sync'))
    } catch (err) {
      console.error('Failed to toggle doctor status', err)
    }
  }

  const filtered = doctors
  const myProfile = isDoctorOnly ? myDoctorProfile : null

  // Doctor Institutional Seat Invitations State
  const [seatInvitations, setSeatInvitations] = useState([])
  const [loadingInvitations, setLoadingInvitations] = useState(false)
  const [respondingInviteId, setRespondingInviteId] = useState(null)

  const loadDoctorInvitations = async () => {
    if (!isDoctorOnly) return
    try {
      setLoadingInvitations(true)
      const res = await getDoctorSeatInvitations()
      const list = res.data || []
      setSeatInvitations(Array.isArray(list) ? list : [])
    } catch (err) {
      console.error('Failed to load doctor seat invitations:', err)
    } finally {
      setLoadingInvitations(false)
    }
  }

  const handleAcceptInvitation = async (invitation) => {
    try {
      setRespondingInviteId(invitation.id)
      const res = await acceptDoctorSeatInvitation(invitation.id)
      toast.success(res.message || 'আমন্ত্রণটি সফলভাবে গৃহীত হয়েছে!')
      await loadDoctorInvitations()
      await fetchDoctors()
    } catch (err) {
      toast.error(err.response?.data?.message || 'আমন্ত্রণ গ্রহণ করতে ব্যর্থ হয়েছে।')
    } finally {
      setRespondingInviteId(null)
    }
  }

  // Rejection modal state
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [rejectingInvitation, setRejectingInvitation] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [submittingReject, setSubmittingReject] = useState(false)

  const REJECT_PRESETS = [
    'বর্তমানে চেম্বার শিডিউল সম্পূর্ণ ব্যস্ত।',
    'হাসপাতালের লোকেশন বা দূরত্ব সুবিধাজনক নয়।',
    'সম্মানী বা প্রাতিষ্ঠানিক শর্তাবলীর সাথে সমন্বয় হচ্ছে না।',
    'অন্যান্য ব্যক্তিগত কারণ।'
  ]

  const handleOpenRejectModal = (invitation) => {
    setRejectingInvitation(invitation)
    setRejectReason('')
    setRejectModalOpen(true)
  }

  const handleConfirmReject = async () => {
    if (!rejectingInvitation) return
    try {
      setSubmittingReject(true)
      const res = await rejectDoctorSeatInvitation(rejectingInvitation.id, rejectReason)
      toast.success(res.message || 'আমন্ত্রণটি প্রত্যাখ্যান করা হয়েছে।')
      setRejectModalOpen(false)
      setRejectingInvitation(null)
      await loadDoctorInvitations()
      await fetchDoctors()
    } catch (err) {
      toast.error(err.response?.data?.message || 'আমন্ত্রণ প্রত্যাখ্যান করতে ব্যর্থ হয়েছে।')
    } finally {
      setSubmittingReject(false)
    }
  }

  // Ensure doctor's own profile view and invitations are freshly fetched on mount
  useEffect(() => {
    if (isDoctorOnly) {
      loadDoctorInvitations()
    }
  }, [isDoctorOnly])

  if (isDoctorOnly) {
    if (loading && !myProfile) return <DetailSkeleton />

    if (!myProfile) {
      return (
        <div className="admin-container">
          <div className="admin-page-header">
            <div>
              <h2 className="admin-page-title" style={{ color: 'var(--admin-text)' }}>My Profile</h2>
              <p className="admin-page-subtitle" style={{ color: 'var(--admin-text-muted)' }}>Your doctor profile is not linked yet</p>
            </div>
          </div>
          <div className="admin-card">
            <div className="admin-card-body" style={{ textAlign: 'center', padding: '60px 20px' }}>
              <div style={{ fontSize: 64, marginBottom: 16 }}>👨‍⚕️</div>
              <h4 style={{ fontWeight: 700, marginBottom: 8, color: 'var(--admin-text)' }}>No Profile Found</h4>
              <p style={{ color: 'var(--admin-text-muted)', maxWidth: 400, margin: '0 auto 20px' }}>
                Your user account ({user?.email}) is not linked to any doctor profile yet.
                Please contact the administrator to link your profile.
              </p>
            </div>
          </div>
        </div>
      )
    }

    return (
      <div className="dr-profile-wrapper">
        <style>{`
          .dr-profile-wrapper {
            max-width: 1200px;
            margin: 0 auto;
            padding: 16px 12px 48px;
            animation: fadeIn 0.4s ease-out;
          }
          .dr-page-top-bar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 16px;
            margin-bottom: 22px;
            flex-wrap: wrap;
          }
          .dr-page-top-info {
            display: flex;
            flex-direction: column;
            gap: 4px;
          }
          .dr-page-top-title {
            font-size: 24px;
            font-weight: 900;
            color: #0f172a;
            margin: 0;
            display: flex;
            align-items: center;
            gap: 10px;
            letter-spacing: -0.02em;
          }
          .dr-page-top-sub {
            font-size: 13.5px;
            color: #64748b;
            margin: 0;
          }
          .dr-edit-btn {
            background: linear-gradient(135deg, #00A88C 0%, #0284c7 100%);
            color: #ffffff;
            border: none;
            padding: 10px 22px;
            border-radius: 12px;
            font-weight: 800;
            font-size: 13.5px;
            cursor: pointer;
            box-shadow: 0 4px 14px rgba(0, 168, 140, 0.25);
            display: inline-flex;
            align-items: center;
            gap: 8px;
            transition: all 0.2s ease;
          }
          .dr-edit-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(0, 168, 140, 0.35);
            filter: brightness(1.06);
          }
          .dr-profile-header-card {
            background: #ffffff;
            border-radius: 20px;
            border: 1px solid #e2e8f0;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);
            position: relative;
            overflow: hidden;
            padding: 26px 30px;
            display: flex;
            align-items: center;
            gap: 26px;
            flex-wrap: wrap;
          }
          .dr-profile-header-card::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 5px;
            background: linear-gradient(90deg, #00A88C 0%, #0284c7 50%, #38bdf8 100%);
          }
          .dr-avatar-container {
            width: 125px;
            height: 155px;
            border-radius: 16px;
            border: 2px solid #f1f5f9;
            box-shadow: 0 6px 18px rgba(0,0,0,0.07);
            overflow: hidden;
            flex-shrink: 0;
            background: linear-gradient(135deg, #00A88C, #00C9A7);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
          }
          .dr-avatar-img {
            width: 100%;
            height: 100%;
            object-fit: cover;
          }
          .dr-header-meta {
            flex: 1;
            min-width: 260px;
          }
          .dr-name-title {
            font-size: 28px;
            font-weight: 900;
            color: #0f172a;
            margin: 0 0 6px;
            letter-spacing: -0.5px;
            display: flex;
            align-items: baseline;
            flex-wrap: wrap;
            gap: 8px;
          }
          .dr-name-bn {
            font-size: 19px;
            font-weight: 600;
            color: #64748b;
          }
          .dr-meta-badges {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
            margin-top: 10px;
          }
          .dr-meta-pill {
            padding: 5px 12px;
            border-radius: 8px;
            font-size: 12.5px;
            font-weight: 700;
            display: inline-flex;
            align-items: center;
            gap: 5px;
          }
          .dr-quick-stats-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 16px;
            margin-top: 24px;
          }
          .dr-stat-tile {
            background: #ffffff;
            border-radius: 16px;
            padding: 16px 20px;
            border: 1px solid #e2e8f0;
            box-shadow: 0 2px 8px rgba(0,0,0,0.02);
            display: flex;
            align-items: center;
            gap: 16px;
            transition: transform 0.2s, box-shadow 0.2s;
          }
          .dr-stat-tile:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 16px rgba(0,0,0,0.06);
          }
          .dr-stat-icon-wrap {
            width: 48px;
            height: 48px;
            border-radius: 14px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 22px;
            flex-shrink: 0;
          }
          .dr-stat-value {
            font-size: 19px;
            font-weight: 900;
            color: #0f172a;
            line-height: 1.2;
          }
          .dr-stat-label {
            font-size: 11px;
            font-weight: 700;
            color: #64748b;
            margin-top: 2px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
          }
          .dr-main-grid {
            display: grid;
            grid-template-columns: 360px 1fr;
            gap: 22px;
            margin-top: 22px;
            align-items: flex-start;
          }
          .dr-card {
            background: #ffffff;
            border-radius: 18px;
            border: 1px solid #e2e8f0;
            box-shadow: 0 2px 10px rgba(0,0,0,0.02);
            padding: 22px 24px;
            margin-bottom: 20px;
          }
          .dr-card-title {
            font-size: 14.5px;
            font-weight: 800;
            color: #0f172a;
            margin: 0 0 16px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            white-space: nowrap;
          }
          .dr-card-title-left {
            display: flex;
            align-items: center;
            gap: 8px;
            white-space: nowrap;
          }
          .dr-sig-box {
            background: #f8fafc;
            border: 1.5px dashed #cbd5e1;
            border-radius: 14px;
            padding: 16px;
            text-align: center;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 90px;
            transition: all 0.2s ease;
          }
          .dr-sig-box:hover {
            border-color: #00A88C;
            background: #f0fdfa;
          }
          .dr-sig-img {
            max-width: 100%;
            max-height: 70px;
            object-fit: contain;
            display: block;
          }
          .dr-contact-list {
            display: flex;
            flex-direction: column;
            gap: 14px;
          }
          .dr-contact-item {
            display: flex;
            align-items: flex-start;
            gap: 12px;
            font-size: 13.5px;
          }
          .dr-contact-icon {
            width: 34px;
            height: 34px;
            border-radius: 10px;
            background: #f1f5f9;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 16px;
            flex-shrink: 0;
          }
          .dr-contact-text-label {
            font-size: 10.5px;
            font-weight: 800;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 0.04em;
          }
          .dr-contact-text-val {
            font-weight: 700;
            color: #0f172a;
            margin-top: 1px;
            word-break: break-word;
          }
          .dr-chamber-card {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 14px;
            padding: 18px;
            margin-bottom: 12px;
          }
          .dr-chamber-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 12px;
            margin-bottom: 10px;
            flex-wrap: wrap;
          }
          .dr-chamber-name {
            font-size: 16px;
            font-weight: 800;
            color: #b91c1c;
          }
          .dr-chamber-address {
            font-size: 12.5px;
            color: #64748b;
            margin-top: 3px;
          }
          .dr-schedule-chip {
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            padding: 8px 14px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 13px;
            margin-top: 6px;
          }

          /* Tablet & Mobile Responsiveness */
          @media (max-width: 900px) {
            .dr-main-grid {
              grid-template-columns: 1fr;
              gap: 16px;
            }
            .dr-quick-stats-grid {
              grid-template-columns: repeat(2, 1fr);
              gap: 12px;
            }
          }
          @media (max-width: 640px) {
            .dr-page-top-bar {
              flex-direction: column;
              align-items: stretch;
              text-align: center;
            }
            .dr-edit-btn {
              justify-content: center;
            }
            .dr-profile-header-card {
              padding: 20px 16px;
              flex-direction: column;
              text-align: center;
              gap: 16px;
            }
            .dr-avatar-container {
              width: 110px;
              height: 140px;
              margin: 0 auto;
            }
            .dr-name-title {
              font-size: 22px;
              justify-content: center;
            }
            .dr-meta-badges {
              justify-content: center;
            }
            .dr-quick-stats-grid {
              grid-template-columns: 1fr 1fr;
              gap: 10px;
            }
            .dr-stat-tile {
              padding: 14px 12px;
              gap: 10px;
            }
            .dr-stat-icon-wrap {
              width: 40px;
              height: 40px;
              font-size: 18px;
            }
            .dr-stat-value {
              font-size: 16px;
            }
            .dr-card {
              padding: 18px 16px;
              border-radius: 16px;
            }
          }
        `}</style>

        {/* 1. Page Header Bar */}
        <div className="dr-page-top-bar">
          <div className="dr-page-top-info">
            <h2 className="dr-page-top-title">
              <span>👨‍⚕️</span> My Profile
            </h2>
            <p className="dr-page-top-sub">
              Manage your credentials, visiting chambers, and clinical practice
            </p>
          </div>

          <button
            className="dr-edit-btn"
            onClick={() => navigate(isDoctorOnly ? `/doctor/my-profile/edit/${myProfile.public_id || myProfile.id}` : `/admin/doctors/edit/${myProfile.public_id || myProfile.id}`)}
          >
            ✏️ Edit Profile
          </button>
        </div>

        {/* Pending Hospital Invitations Banner */}
        {(() => {
          const pendingInvitations = seatInvitations.filter(
            (i) => (i.status === 'pending' || i.status?.value === 'pending') && (!i.expires_at || new Date(i.expires_at) > new Date())
          )
          if (pendingInvitations.length === 0) return null

          return (
            <div style={{ marginBottom: 20 }}>
              {pendingInvitations.map((inv) => (
                <div
                  key={inv.id}
                  style={{
                    background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)',
                    border: '1.5px solid #6ee7b7',
                    borderRadius: 18,
                    padding: '20px 24px',
                    boxShadow: '0 4px 16px rgba(16, 185, 129, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 20,
                    flexWrap: 'wrap',
                    marginBottom: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, minWidth: 260, flex: 1 }}>
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 14,
                        background: '#10b981',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 22,
                        flexShrink: 0,
                        boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)',
                      }}
                    >
                      🏥
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#065f46' }}>
                          {inv.hospital?.name || 'হাসপাতাল'} আপনাকে প্রাতিষ্ঠানিক সিট বরাদ্দ আমন্ত্রণ পাঠিয়েছে
                        </h3>
                        <span
                          style={{
                            background: '#d1fae5',
                            color: '#047857',
                            fontSize: 11,
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 6,
                            border: '1px solid #a7f3d0',
                          }}
                        >
                          অপেক্ষমাণ আমন্ত্রণ
                        </span>
                      </div>

                      <p style={{ margin: '6px 0 0', fontSize: 13, color: '#047857', lineHeight: 1.4 }}>
                        {inv.hospital?.address && (
                          <span>📍 {inv.hospital.address} &bull; </span>
                        )}
                        <span>আমন্ত্রণকারী: {inv.invited_by_user?.name || 'হাসপাতাল কর্তৃপক্ষ'}</span>
                      </p>

                      {(inv.notes || inv.response_note) && (
                        <div
                          style={{
                            marginTop: 10,
                            background: '#F0FDF4',
                            border: '1px solid #A7F3D0',
                            borderLeft: '4px solid #10B981',
                            borderRadius: 8,
                            padding: '8px 14px',
                            fontSize: 13,
                            color: '#065F46',
                            lineHeight: 1.5,
                          }}
                        >
                          <span style={{ fontWeight: 700, display: 'inline', fontSize: 12, color: '#047857', marginRight: 4 }}>
                            💬 হাসপাতালের বিশেষ বার্তা / অফার:
                          </span>
                          &ldquo;{(inv.notes || inv.response_note)?.replace(/\r?\n+/g, ' ').trim()}&rdquo;
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                    <button
                      type="button"
                      disabled={respondingInviteId === inv.id}
                      onClick={() => handleAcceptInvitation(inv)}
                      style={{
                        background: '#10b981',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: 10,
                        padding: '10px 20px',
                        fontSize: 13.5,
                        fontWeight: 700,
                        cursor: respondingInviteId === inv.id ? 'not-allowed' : 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        boxShadow: '0 2px 8px rgba(16, 185, 129, 0.25)',
                        transition: 'all 0.15s ease',
                        opacity: respondingInviteId === inv.id ? 0.7 : 1,
                      }}
                    >
                      ✓ গ্রহণ করুন (Accept)
                    </button>

                    <button
                      type="button"
                      disabled={respondingInviteId === inv.id || submittingReject}
                      onClick={() => handleOpenRejectModal(inv)}
                      style={{
                        background: '#ffffff',
                        color: '#dc2626',
                        border: '1px solid #fecaca',
                        borderRadius: 10,
                        padding: '10px 16px',
                        fontSize: 13,
                        fontWeight: 700,
                        cursor: respondingInviteId === inv.id || submittingReject ? 'not-allowed' : 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        transition: 'all 0.15s ease',
                        opacity: respondingInviteId === inv.id || submittingReject ? 0.7 : 1,
                      }}
                    >
                      ✕ প্রত্যাখ্যান
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        })()}

        {/* 2. Unified Doctor Profile Card */}
        <div className="dr-profile-header-card">
          {/* Avatar Photo */}
          <div className="dr-avatar-container">
            {myProfile.photo ? (
              <img 
                src={getMediaUrl(myProfile.photo)} 
                alt={myProfile.name} 
                onError={(e) => { e.target.onerror = null; e.target.src = DEMO_AVATAR; }} 
                className="dr-avatar-img"
              />
            ) : (
              <span style={{ fontSize: 56, fontWeight: 900 }}>{myProfile.name?.charAt(0)?.toUpperCase()}</span>
            )}
          </div>

          {/* Header Meta */}
          <div className="dr-header-meta">
            <h1 className="dr-name-title">
              <span>{myProfile.name}</span>
              {myProfile.name_bn && (
                <span className="dr-name-bn">({myProfile.name_bn})</span>
              )}
            </h1>

            <div style={{ fontSize: 14.5, color: '#00A88C', fontWeight: 800, marginTop: 2, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span>🩺 {myProfile.specialty?.name || 'General Physician'}</span>
              {(myProfile.specialty?.name_bn || myProfile.specialty?.bangla_name) && (
                <span style={{ color: '#64748b', fontWeight: 600 }}>({myProfile.specialty?.name_bn || myProfile.specialty?.bangla_name})</span>
              )}
            </div>

            <div className="dr-meta-badges">
              {/* Active Practitioner Status */}
              <span className="dr-meta-pill" style={{ 
                background: myProfile.is_active !== false && myProfile.is_active !== 0 && myProfile.is_active !== '0' && myProfile.is_active !== 'no' ? '#ecfdf5' : '#fef2f2', 
                color: myProfile.is_active !== false && myProfile.is_active !== 0 && myProfile.is_active !== '0' && myProfile.is_active !== 'no' ? '#065f46' : '#991b1b', 
                border: myProfile.is_active !== false && myProfile.is_active !== 0 && myProfile.is_active !== '0' && myProfile.is_active !== 'no' ? '1px solid #a7f3d0' : '1px solid #fecaca' 
              }}>
                <span style={{ 
                  color: myProfile.is_active !== false && myProfile.is_active !== 0 && myProfile.is_active !== '0' && myProfile.is_active !== 'no' ? '#10b981' : '#ef4444', 
                  fontSize: 10 
                }}>●</span> {myProfile.is_active !== false && myProfile.is_active !== 0 && myProfile.is_active !== '0' && myProfile.is_active !== 'no' ? 'Active Practitioner' : 'Inactive'}
              </span>

              {/* Telemedicine: ONLY if strictly enabled ('yes' or true) */}
              {(myProfile.available_telemedicine === 'yes' || myProfile.available_telemedicine === true || myProfile.available_telemedicine === 1 || myProfile.available_telemedicine === '1') && (
                <span className="dr-meta-pill" style={{ background: '#f0f9ff', color: '#0369a1', border: '1px solid #bae6fd' }}>
                  📱 Telemedicine Enabled
                </span>
              )}

              {/* Verified Profile */}
              <span className="dr-meta-pill" style={{ background: '#f8fafc', color: '#475569', border: '1px solid #e2e8f0' }}>
                🛡️ Verified Profile
              </span>

              {/* BMDC */}
              {myProfile.bmdc && (
                <span className="dr-meta-pill" style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Award size={13} color="#1d4ed8" style={{ flexShrink: 0 }} /> BMDC: <strong>{myProfile.bmdc}</strong>
                </span>
              )}

              {/* Doctor Public ID (Doctor ID Number) */}
              {(myProfile.public_id || myProfile.id) && (
                <span 
                  className="dr-meta-pill" 
                  style={{ 
                    background: '#f0fdfa', 
                    color: '#0f766e', 
                    border: '1.5px solid #99f6e4', 
                    display: 'inline-flex', 
                    alignItems: 'center', 
                    gap: 6,
                    boxShadow: '0 1px 3px rgba(13, 148, 136, 0.08)'
                  }}
                  title="Official Doctor ID Number (Doctor Public ID)"
                >
                  <IdCard size={14} color="#0d9488" style={{ flexShrink: 0 }} />
                  <span style={{ color: '#115e59', fontWeight: 800, fontSize: 12 }}>Doctor ID:</span>
                  <strong style={{ 
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', 
                    fontSize: 13, 
                    color: '#042f2e',
                    letterSpacing: '0.04em',
                    fontWeight: 800
                  }}>
                    {myProfile.public_id || myProfile.id}
                  </strong>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      const val = String(myProfile.public_id || myProfile.id).replace(/^#+/, '').trim()
                      if (navigator?.clipboard?.writeText) {
                        navigator.clipboard.writeText(val)
                      }
                      setCopiedDoctorId(true)
                      setTimeout(() => setCopiedDoctorId(false), 1600)
                      toast.success(`Doctor ID (${val}) copied to clipboard!`)
                    }}
                    style={{
                      background: copiedDoctorId ? '#ccfbf1' : 'transparent',
                      border: copiedDoctorId ? '1px solid #5eead4' : 'none',
                      padding: copiedDoctorId ? '1px 5px' : '2px 4px',
                      borderRadius: 4,
                      cursor: 'pointer',
                      color: copiedDoctorId ? '#0f766e' : '#0d9488',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                      fontSize: 10.5,
                      fontWeight: 700,
                      transition: 'all 0.15s ease',
                      marginLeft: 2
                    }}
                    title="Copy Doctor ID"
                    aria-label="Copy Doctor ID"
                  >
                    {copiedDoctorId ? (
                      <>
                        <Check size={11} strokeWidth={2.5} />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <Copy size={12} strokeWidth={2.2} />
                    )}
                  </button>
                </span>
              )}

              {/* End of meta badges */}
            </div>
          </div>
        </div>

        {/* 3. Quick Stat Tiles */}
        <div className="dr-quick-stats-grid">
          <div className="dr-stat-tile">
            <div className="dr-stat-icon-wrap" style={{ background: 'rgba(245, 158, 11, 0.1)', color: '#d97706' }}>
              ⭐
            </div>
            <div>
              <div className="dr-stat-value" style={{ color: '#b45309' }}>
                {myProfile.experience || 1}
              </div>
              <div className="dr-stat-label">Years Experience</div>
            </div>
          </div>

          <div className="dr-stat-tile">
            <div className="dr-stat-icon-wrap" style={{ background: 'rgba(99, 102, 241, 0.1)', color: '#6366F1' }}>
              🏥
            </div>
            <div>
              <div className="dr-stat-value">
                {myProfile.grouped_chambers?.length || (myProfile.chambers?.length ? 1 : 0)}
              </div>
              <div className="dr-stat-label">Active Chambers</div>
            </div>
          </div>

          <div className="dr-stat-tile">
            <div className="dr-stat-icon-wrap" style={{ background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>
              🎓
            </div>
            <div>
              <div className="dr-stat-value" style={{ fontSize: 16, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 140 }}>
                {myProfile.degree || 'MBBS'}
              </div>
              <div className="dr-stat-label">Primary Degree</div>
            </div>
          </div>

          <div className="dr-stat-tile">
            <div className="dr-stat-icon-wrap" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
              📍
            </div>
            <div>
              <div className="dr-stat-value" style={{ fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 140 }}>
                {myProfile.district?.name || myProfile.upazila?.name || 'Bangladesh'}
              </div>
              <div className="dr-stat-label">Location Area</div>
            </div>
          </div>
        </div>

        {/* 4. Main 2-Column Responsive Body */}
        <div className="dr-main-grid">
          
          {/* Left Column: Official Digital Signature & Contact */}
          <div>
            {/* Signature Card (Exact Markable Area) */}
            <div className="dr-card">
              <div className="dr-card-title" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', whiteSpace: 'nowrap', flexWrap: 'nowrap', gap: 8 }}>
                <div className="dr-card-title-left" style={{ whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
                  <span>✍️</span> Official Digital Signature
                </div>
                {(myProfile.signature_photo || myProfile.signature) && (
                  <span style={{ fontSize: 10, fontWeight: 700, color: '#047857', background: '#ecfdf5', padding: '3px 8px', borderRadius: 6, whiteSpace: 'nowrap', flexShrink: 0 }}>
                    ✓ Active on Rx
                  </span>
                )}
              </div>

              <div className="dr-sig-box">
                {(myProfile.signature_photo || myProfile.signature) ? (
                  <img 
                    src={getMediaUrl(myProfile.signature_photo || myProfile.signature)} 
                    alt="Official Signature" 
                    className="dr-sig-img"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                ) : (
                  <div style={{ padding: '12px 0' }}>
                    <div style={{ fontSize: 24, marginBottom: 4 }}>📝</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>No signature uploaded yet</div>
                    <button
                      onClick={() => navigate(isDoctorOnly ? `/doctor/my-profile/edit/${myProfile.public_id || myProfile.id}` : `/admin/doctors/edit/${myProfile.public_id || myProfile.id}`)}
                      style={{ marginTop: 8, fontSize: 11.5, color: '#00A88C', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}
                    >
                      + Upload Signature
                    </button>
                  </div>
                )}
              </div>
              <p style={{ margin: '10px 0 0', fontSize: 11.5, color: '#64748b', textAlign: 'center', lineHeight: 1.4 }}>
                This signature is automatically placed onto your digital prescriptions and clinical tickets.
              </p>
            </div>

            {/* Contact Information Card */}
            <div className="dr-card">
              <div className="dr-card-title">
                <div className="dr-card-title-left">
                  <span>📞</span> Contact &amp; Clinical Workplace
                </div>
              </div>

              <div className="dr-contact-list">
                {(myProfile.public_id || myProfile.id) && (
                  <div className="dr-contact-item">
                    <div className="dr-contact-icon">🆔</div>
                    <div>
                      <div className="dr-contact-text-label">Doctor ID (Public ID)</div>
                      <div className="dr-contact-text-val" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', color: '#0f766e', fontWeight: 800 }}>
                          {myProfile.public_id || myProfile.id}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="dr-contact-item">
                  <div className="dr-contact-icon">🏥</div>
                  <div>
                    <div className="dr-contact-text-label">Workplace / Hospital</div>
                    <div className="dr-contact-text-val">
                      {myProfile.workplace || '—'}
                      {myProfile.workplace_bn && (
                        <span style={{ display: 'block', fontSize: 12.5, color: '#64748b', fontWeight: 500, marginTop: 2 }}>
                          {myProfile.workplace_bn}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="dr-contact-item">
                  <div className="dr-contact-icon">📱</div>
                  <div>
                    <div className="dr-contact-text-label">Contact Phone</div>
                    <div className="dr-contact-text-val">
                      {myProfile.phone ? (
                        <a href={`tel:${myProfile.phone}`} style={{ color: '#0f172a', textDecoration: 'none' }}>
                          {myProfile.phone}
                        </a>
                      ) : '—'}
                    </div>
                  </div>
                </div>

                <div className="dr-contact-item">
                  <div className="dr-contact-icon">✉️</div>
                  <div>
                    <div className="dr-contact-text-label">Email Address</div>
                    <div className="dr-contact-text-val">
                      {myProfile.email ? (
                        <a href={`mailto:${myProfile.email}`} style={{ color: '#0284c7', textDecoration: 'none' }}>
                          {myProfile.email}
                        </a>
                      ) : '—'}
                    </div>
                  </div>
                </div>

                <div className="dr-contact-item">
                  <div className="dr-contact-icon">📍</div>
                  <div>
                    <div className="dr-contact-text-label">District &amp; Upazila</div>
                    <div className="dr-contact-text-val">
                      {[myProfile.upazila?.name, myProfile.district?.name, myProfile.division?.name].filter(Boolean).join(', ') || 'Bangladesh'}
                    </div>
                  </div>
                </div>

                {myProfile.hospital?.name && (
                  <div className="dr-contact-item">
                    <div className="dr-contact-icon">🏢</div>
                    <div>
                      <div className="dr-contact-text-label">Primary Hospital</div>
                      <div className="dr-contact-text-val">
                        {myProfile.hospital.name}
                        {myProfile.hospital.address && (
                          <span style={{ display: 'block', fontSize: 12, color: '#64748b', fontWeight: 500, marginTop: 2 }}>
                            {myProfile.hospital.address}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Qualifications, Chambers, Biography */}
          <div>
            {/* Degrees & Qualifications Card */}
            <div className="dr-card">
              <div className="dr-card-title">
                <div className="dr-card-title-left">
                  <span>🎓</span> Medical Degrees &amp; Qualifications
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ background: '#f8fafc', padding: '14px 18px', borderRadius: 14, border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ fontSize: 24 }}>📜</div>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Primary Degree</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
                      {myProfile.degree || 'MBBS'}
                      {myProfile.degree_bn && (
                        <span style={{ fontSize: 14, fontWeight: 600, color: '#64748b', marginLeft: 8 }}>
                          ({myProfile.degree_bn})
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Additional Degrees */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                  {[1, 2, 3, 4].map(num => {
                    const en = myProfile[`degree${num}`]
                    const bn = myProfile[`degree${num}_bn`]
                    if (!en && !bn) return null
                    return (
                      <div key={num} style={{ background: 'rgba(0, 168, 140, 0.08)', color: '#00A88C', border: '1px solid rgba(0, 168, 140, 0.2)', padding: '6px 14px', borderRadius: 10, fontSize: 13, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <span>• {en || bn}</span>
                        {en && bn && <span style={{ color: '#64748b', fontWeight: 500 }}>({bn})</span>}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Chambers & Visiting Schedule Card */}
            <div className="dr-card">
              <div className="dr-card-title">
                <div className="dr-card-title-left">
                  <span>🏥</span> Chambers &amp; Visiting Schedules
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#00A88C' }}>
                  {(() => {
                    if (myProfile.grouped_chambers && myProfile.grouped_chambers.length > 0) return myProfile.grouped_chambers.length
                    if (myProfile.chambers && myProfile.chambers.length > 0) {
                      const hSet = new Set(myProfile.chambers.map(c => c.hospital_id || c.hospital?.id || 'default'))
                      return hSet.size
                    }
                    return 0
                  })()} {((myProfile.grouped_chambers?.length || myProfile.chambers?.length || 0) > 1) ? 'Branches' : 'Branch'}
                </span>
              </div>

              {((myProfile.grouped_chambers && myProfile.grouped_chambers.length > 0) || (myProfile.chambers && myProfile.chambers.length > 0)) ? (
                <div>
                  {(() => {
                    if (myProfile.grouped_chambers && myProfile.grouped_chambers.length > 0) {
                      return myProfile.grouped_chambers
                    }
                    if (myProfile.chambers && myProfile.chambers.length > 0) {
                      const grpMap = {}
                      myProfile.chambers.forEach(c => {
                        const hId = c.hospital?.id || c.hospital_id || 'default'
                        if (!grpMap[hId]) {
                          grpMap[hId] = {
                            hospital_name: c.hospital?.name || myProfile.workplace || 'Chamber Branch',
                            hospital_name_bn: c.hospital?.name_bn || null,
                            address: c.hospital?.address || c.address || '',
                            phone: c.hospital?.hotline || c.hospital?.phone || null,
                            schedules: []
                          }
                        }
                        grpMap[hId].schedules.push(c)
                      })
                      return Object.values(grpMap)
                    }
                    return []
                  })().map((grp, idx) => (
                    <div key={idx} className="dr-chamber-card">
                      <div className="dr-chamber-header">
                        <div>
                          <div className="dr-chamber-name">
                            {grp.hospital_name}
                          </div>
                          {grp.address && (
                            <div className="dr-chamber-address">
                              📍 {grp.address}
                            </div>
                          )}
                        </div>
                        {grp.phone && (
                          <div style={{ fontSize: 12, fontWeight: 700, color: '#0284c7', background: '#f0f9ff', padding: '4px 10px', borderRadius: 8 }}>
                            📞 {grp.phone}
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {(grp.schedules || []).map((sch, sIdx) => (
                          <div key={sIdx} className="dr-schedule-chip">
                            <span style={{ fontWeight: 800, color: '#0f172a' }}>
                              🗓️ {sch.day_bn || sch.day}
                              {sch.room_number && (
                                <span style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600, marginLeft: 8 }}>
                                  (Room: {sch.room_number})
                                </span>
                              )}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <span style={{ color: '#00A88C', fontWeight: 700, fontSize: 12.5 }}>
                                ⏰ {sch.formatted_time || (sch.start_time_formatted ? `${sch.start_time_formatted} - ${sch.end_time_formatted}` : sch.start_time)}
                              </span>
                              {sch.fee && (
                                <span style={{ background: '#ecfdf5', color: '#047857', fontWeight: 800, fontSize: 11.5, padding: '2px 8px', borderRadius: 6 }}>
                                  ৳{sch.fee}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', background: '#f8fafc', borderRadius: 14 }}>
                  No chamber schedules configured yet.
                </div>
              )}
            </div>

            {/* Short Biography Card */}
            {myProfile.bio && (
              <div className="dr-card">
                <div className="dr-card-title">
                  <div className="dr-card-title-left">
                    <span>📝</span> Professional Biography
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: 14.5, color: '#334155', lineHeight: 1.7 }}>
                  {myProfile.bio}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Centered Rejection Reason Modal */}
        {rejectModalOpen && (
          <div 
            className="admin-modal-overlay" 
            onClick={() => !submittingReject && setRejectModalOpen(false)}
            style={{
              position: 'fixed', inset: 0,
              background: 'rgba(15, 23, 42, 0.6)',
              backdropFilter: 'blur(4px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              zIndex: 100000, padding: 16
            }}
          >
            <div 
              className="admin-modal"
              onClick={e => e.stopPropagation()}
              style={{
                maxWidth: 480,
                width: '100%',
                background: '#FFFFFF',
                borderRadius: 18,
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                overflow: 'hidden',
                border: '1px solid #E2E8F0',
                animation: 'fadeIn 0.2s ease-out'
              }}
            >
              {/* Header */}
              <div style={{
                padding: '18px 24px',
                borderBottom: '1px solid #F1F5F9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: '#FFF5F5'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: '50%',
                    background: '#FEE2E2',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#DC2626', flexShrink: 0
                  }}>
                    <AlertTriangle size={18} />
                  </div>
                  <div>
                    <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#991B1B' }}>
                      আমন্ত্রণ প্রত্যাখ্যানের কারণ
                    </h4>
                    <span style={{ fontSize: 12, color: '#DC2626' }}>
                      {rejectingInvitation?.hospital?.name || 'হাসপাতাল'}-এর জন্য কারণ উল্লেখ করুন
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={submittingReject}
                  onClick={() => setRejectModalOpen(false)}
                  style={{
                    border: 'none', background: 'transparent',
                    cursor: 'pointer', color: '#94A3B8', fontSize: 16
                  }}
                >
                  ✕
                </button>
              </div>

              {/* Body */}
              <div style={{ padding: '22px 24px' }}>
                <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#475569', lineHeight: 1.6 }}>
                  হাসপাতাল কর্তৃপক্ষকে জানাতে আপনি কেন আমন্ত্রণটি গ্রহণ করতে পারছেন না তা নির্বাচন করুন বা লিখে দিন:
                </p>

                {/* Presets */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                  {REJECT_PRESETS.map((preset, idx) => {
                    const isSelected = rejectReason === preset
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={submittingReject}
                        onClick={() => setRejectReason(preset)}
                        style={{
                          textAlign: 'left',
                          padding: '9px 14px',
                          borderRadius: 10,
                          fontSize: 12.5,
                          fontWeight: isSelected ? 700 : 500,
                          border: isSelected ? '1.5px solid #EF4444' : '1px solid #E2E8F0',
                          background: isSelected ? '#FEF2F2' : '#F8FAFC',
                          color: isSelected ? '#991B1B' : '#334155',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {isSelected ? '✓ ' : '• '} {preset}
                      </button>
                    )
                  })}
                </div>

                {/* Custom Text Area */}
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 6 }}>
                    অথবা বিস্তারিত মন্তব্য / কারণ লিখুন:
                  </label>
                  <textarea
                    rows={3}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="যেমন: বর্তমানে চেম্বার শিডিউল ব্যস্ত, আগামী মাসে আলোচনা করতে পারি..."
                    disabled={submittingReject}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: '1px solid #CBD5E1',
                      fontSize: 13,
                      outline: 'none',
                      resize: 'vertical',
                      fontFamily: 'inherit',
                      color: '#0F172A',
                      boxSizing: 'border-box'
                    }}
                    onFocus={e => e.target.style.borderColor = '#EF4444'}
                    onBlur={e => e.target.style.borderColor = '#CBD5E1'}
                  />
                </div>
              </div>

              {/* Footer */}
              <div style={{
                padding: '14px 24px',
                borderTop: '1px solid #F1F5F9',
                background: '#FAFBFD',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 10
              }}>
                <button
                  type="button"
                  disabled={submittingReject}
                  onClick={() => setRejectModalOpen(false)}
                  className="admin-btn admin-btn-outline"
                  style={{ padding: '8px 18px', borderRadius: 8, fontSize: 13, background: '#FFFFFF' }}
                >
                  বাতিল করুন
                </button>

                <button
                  type="button"
                  disabled={submittingReject}
                  onClick={handleConfirmReject}
                  style={{
                    padding: '8px 20px',
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 700,
                    border: 'none',
                    background: '#DC2626',
                    color: '#FFFFFF',
                    cursor: submittingReject ? 'not-allowed' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    boxShadow: '0 2px 8px rgba(220, 38, 38, 0.3)',
                    opacity: submittingReject ? 0.7 : 1
                  }}
                >
                  {submittingReject ? 'প্রক্রিয়াধীন...' : '✕ নিশ্চিতভাবে প্রত্যাখ্যান করুন'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  const paginatedData = doctors

  const isAllSelected = paginatedData.length > 0 && paginatedData.every(d => selectedIds.includes(d.id))
  const isSomeSelected = paginatedData.some(d => selectedIds.includes(d.id))

  const toggleSelectAll = () => {
    if (isAllSelected) {
      const pageIds = paginatedData.map(d => d.id)
      setSelectedIds(prev => prev.filter(id => !pageIds.includes(id)))
    } else {
      const newIds = paginatedData.map(d => d.id).filter(id => !selectedIds.includes(id))
      setSelectedIds(prev => [...prev, ...newIds])
    }
  }

  const toggleSelectOne = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    )
  }

  return (
    <div className="admin-container">
      <div className="admin-page-header">
        <div>
          <h2 className="admin-page-title" style={{ color: 'var(--admin-text)' }}>
            <span style={{ marginRight: 12 }}>👨‍⚕️</span>
            {isDoctorOnly ? 'My Profile' : 'Doctor Management'}
          </h2>
          <p className="admin-page-subtitle" style={{ color: 'var(--admin-text-muted)' }}>Manage medical professionals and their clinical associations</p>
        </div>
      </div>

      <ListToolbar
        className="doc-list-toolbar"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search doctor by ID, name, BMDC, phone, specialty, location..."
        onRefresh={fetchDoctors}
        refreshing={refreshing || loading}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters(p => !p)}
        hasActiveFilters={Boolean(divisionId || districtId || upazilaId || unionId || specialtyId || statusFilter !== '' || top10Filter !== '' || telemedicineFilter !== '' || verificationStatus || fromDate || toDate)}
        onClearFilters={clearFilters}
        activeFilters={[
          divisionId && { key: 'division', label: `Division: ${divisions.find(d => String(d.id) === String(divisionId))?.name || divisionId}`, onRemove: () => handleDivisionChange('') },
          districtId && { key: 'district', label: `District: ${districts.find(d => String(d.id) === String(districtId))?.name || districtId}`, onRemove: () => handleDistrictChange('') },
          upazilaId && { key: 'upazila', label: `Upazila: ${upazilas.find(u => String(u.id) === String(upazilaId))?.name || upazilaId}`, onRemove: () => handleUpazilaChange('') },
          unionId && { key: 'union', label: `Union: ${unions.find(u => String(u.id) === String(unionId))?.name || unionId}`, onRemove: () => setUnionId('') },
          specialtyId && { key: 'specialty', label: `Specialty: ${specialties.find(s => String(s.id) === String(specialtyId))?.name || specialtyId}`, onRemove: () => setSpecialtyId('') },
          statusFilter !== '' && { key: 'status', label: `Status: ${statusFilter === '1' ? 'Active' : 'Inactive'}`, onRemove: () => setStatusFilter('') },
          verificationStatus && { key: 'verification', label: `Verification: ${verificationStatus}`, onRemove: () => setVerificationStatus('') },
          top10Filter !== '' && { key: 'top10', label: `Top 10: ${top10Filter === 'yes' ? 'Yes' : 'No'}`, onRemove: () => setTop10Filter('') },
          telemedicineFilter !== '' && { key: 'tele', label: `Telemedicine: ${telemedicineFilter === 'yes' ? 'Yes' : 'No'}`, onRemove: () => setTelemedicineFilter('') },
          fromDate && { key: 'fromDate', label: `From: ${fromDate}`, onRemove: () => setFromDate('') },
          toDate && { key: 'toDate', label: `To: ${toDate}`, onRemove: () => setToDate('') },
        ].filter(Boolean)}
        actions={
          isAdmin ? (
            <Link to="/admin/doctors/create" className="admin-btn admin-btn-primary doc-add-btn" style={{ height: 38, display: 'inline-flex', alignItems: 'center' }}>
              + Add New Doctor
            </Link>
          ) : (isDoctorOnly && !myProfile) && (
            <Link to="/admin/doctors/create" className="admin-btn admin-btn-primary doc-add-btn" style={{ height: 38, display: 'inline-flex', alignItems: 'center' }}>
              ✨ Create My Profile
            </Link>
          )
        }
      >
        <SearchableSelect
          label="Division"
          placeholder="All Divisions"
          options={divisions}
          value={divisionId}
          onChange={handleDivisionChange}
        />
        <SearchableSelect
          label="District"
          placeholder="All Districts"
          options={districts}
          value={districtId}
          onChange={handleDistrictChange}
          disabled={!divisionId}
        />
        <SearchableSelect
          label="Upazila"
          placeholder="All Upazilas"
          options={upazilas}
          value={upazilaId}
          onChange={handleUpazilaChange}
          disabled={!districtId}
        />
        <SearchableSelect
          label="Union"
          placeholder="All Unions"
          options={unions}
          value={unionId}
          onChange={setUnionId}
          disabled={!upazilaId}
        />
        <SearchableSelect
          className="doc-filter-full"
          label="Specialty"
          placeholder="All Specialties"
          options={specialties}
          value={specialtyId}
          onChange={setSpecialtyId}
        />
        <div className="doc-filter-field" style={{ minWidth: 120 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>Status</label>
          <select className="status-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: '100%', height: 38, background: 'var(--admin-card-bg)', border: '1px solid var(--admin-border)', color: 'var(--admin-text)', borderRadius: 8 }}>
            <option value="">All Status</option>
            <option value="1">Active</option>
            <option value="0">Inactive</option>
          </select>
        </div>
        <div className="doc-filter-field" style={{ minWidth: 140 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>Verification</label>
          <select className="status-select" value={verificationStatus} onChange={e => setVerificationStatus(e.target.value)} style={{ width: '100%', height: 38, background: 'var(--admin-card-bg)', border: '1px solid var(--admin-border)', color: 'var(--admin-text)', borderRadius: 8 }}>
            <option value="">All Verification</option>
            <option value="submitted">⏳ In Review (যাচাই অপেক্ষমাণ)</option>
            <option value="approved">✓ Approved (অনুমোদিত)</option>
            <option value="revision_requested">⚠ Revision Needed</option>
            <option value="draft">○ Draft (খসড়া)</option>
          </select>
        </div>
        <div className="doc-filter-field" style={{ minWidth: 110 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>Top 10</label>
          <select className="status-select" value={top10Filter} onChange={e => setTop10Filter(e.target.value)} style={{ width: '100%', height: 38, background: 'var(--admin-card-bg)', border: '1px solid var(--admin-border)', color: 'var(--admin-text)', borderRadius: 8 }}>
            <option value="">All</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </div>
        <div className="doc-filter-field" style={{ minWidth: 110 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>Telemedicine</label>
          <select className="status-select" value={telemedicineFilter} onChange={e => setTelemedicineFilter(e.target.value)} style={{ width: '100%', height: 38, background: 'var(--admin-card-bg)', border: '1px solid var(--admin-border)', color: 'var(--admin-text)', borderRadius: 8 }}>
            <option value="">All</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </div>
        <div className="doc-filter-field" style={{ minWidth: 135 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>From Date</label>
          <input
            type="date"
            className="status-select"
            value={fromDate}
            onChange={e => setFromDate(e.target.value)}
            style={{ width: '100%', height: 38, background: 'var(--admin-card-bg)', border: '1px solid var(--admin-border)', color: 'var(--admin-text)', borderRadius: 8, padding: '0 8px', fontSize: 12 }}
          />
        </div>
        <div className="doc-filter-field" style={{ minWidth: 135 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>To Date</label>
          <input
            type="date"
            className="status-select"
            value={toDate}
            onChange={e => setToDate(e.target.value)}
            style={{ width: '100%', height: 38, background: 'var(--admin-card-bg)', border: '1px solid var(--admin-border)', color: 'var(--admin-text)', borderRadius: 8, padding: '0 8px', fontSize: 12 }}
          />
        </div>
      </ListToolbar>

      <div className="admin-card doc-list-card">
        <div
          className="admin-card-header doc-card-header"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            padding: '14px 20px',
          }}
        >
          <div className="doc-card-header-left" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div className="doc-title-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <h3 className="admin-card-title" style={{ margin: 0 }}>All Registered Doctors</h3>
              <span className="doc-count-pill-mobile">
                {total} Doctors
              </span>
            </div>
            <div className="doc-verif-tabs" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'var(--admin-bg, #F1F5F9)', padding: '3px 4px', borderRadius: 8, border: '1px solid var(--admin-border, #E2E8F0)' }}>
              {[
                { key: '', label: 'All' },
                { key: 'submitted', label: '⏳ In Review' },
                { key: 'approved', label: '✓ Approved' },
                { key: 'draft', label: 'Draft' },
              ].map(tab => (
                <button
                  key={tab.key}
                  type="button"
                  className="doc-verif-tab"
                  onClick={() => setVerificationStatus(tab.key)}
                  style={{
                    border: 'none',
                    background: verificationStatus === tab.key ? 'var(--admin-card-bg, #FFFFFF)' : 'transparent',
                    color: verificationStatus === tab.key ? '#00A88C' : 'var(--admin-text-muted, #64748B)',
                    fontWeight: verificationStatus === tab.key ? 700 : 600,
                    fontSize: 11.5,
                    padding: '4px 10px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    boxShadow: verificationStatus === tab.key ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="doc-card-header-right" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            {selectedIds.length > 0 && (
              <div
                className="doc-bulk-bar"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 12,
                  background: 'linear-gradient(135deg, #FEF2F2 0%, #FFF1F2 100%)',
                  border: '1px solid #FECDD3',
                  borderRadius: 20,
                  padding: '4px 6px 4px 14px',
                  boxShadow: '0 2px 6px rgba(225, 29, 72, 0.08)',
                  animation: 'fadeInSlide 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: '50%',
                      background: '#E11D48',
                      color: '#ffffff',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 10,
                      fontWeight: 800,
                    }}
                  >
                    ✓
                  </span>
                  <span style={{ fontWeight: 700, fontSize: 13, color: '#9F1239', letterSpacing: '-0.01em' }}>
                    {selectedIds.length} <span style={{ fontWeight: 600, color: '#BE123C' }}>selected</span>
                  </span>
                </div>

                <div style={{ width: 1, height: 16, background: '#FDA4AF', opacity: 0.6 }} />

                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#9F1239',
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: 600,
                    padding: '3px 8px',
                    borderRadius: 12,
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(225, 29, 72, 0.1)'
                    e.currentTarget.style.color = '#881337'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent'
                    e.currentTarget.style.color = '#9F1239'
                  }}
                >
                  Deselect
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setShowBulkDeleteModal(true)}
                    style={{
                      background: 'linear-gradient(135deg, #E11D48 0%, #BE123C 100%)',
                      color: '#ffffff',
                      border: 'none',
                      padding: '5px 14px',
                      borderRadius: 16,
                      fontSize: 12,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      cursor: 'pointer',
                      boxShadow: '0 2px 4px rgba(225, 29, 72, 0.25)',
                      transition: 'transform 0.1s ease, box-shadow 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.boxShadow = '0 4px 8px rgba(225, 29, 72, 0.35)'
                      e.currentTarget.style.transform = 'translateY(-0.5px)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow = '0 2px 4px rgba(225, 29, 72, 0.25)'
                      e.currentTarget.style.transform = 'translateY(0)'
                    }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      <line x1="10" y1="11" x2="10" y2="17" />
                      <line x1="14" y1="11" x2="14" y2="17" />
                    </svg>
                    <span>Delete ({selectedIds.length})</span>
                  </button>
                )}
              </div>
            )}
            {(() => {
              const unreadDocs = (doctors || []).filter(d => 
                (d.verification_status === 'submitted' || d.verification_status === 'in_review') && 
                !isSeen(d.id, d.public_id)
              )
              if (unreadDocs.length === 0) return null
              return (
                <button
                  type="button"
                  onClick={() => unreadDocs.forEach(d => markSeen(d.id, d.public_id))}
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#047857',
                    background: '#ECFDF5',
                    border: '1px solid #A7F3D0',
                    padding: '4px 10px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                  title="এই তালিকার সকল নতুন আবেদন দেখা হয়েছে চিহ্নিত করুন"
                >
                  ✓ সব দেখা হয়েছে ({unreadDocs.length})
                </button>
              )
            })()}
            <div
              className="doc-count-pill-desktop"
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--admin-text-muted, #64748B)',
                background: 'var(--admin-bg, #F8FAFC)',
                padding: '4px 10px',
                borderRadius: 8,
                border: '1px solid var(--admin-border, #E2E8F0)',
              }}
            >
              <strong style={{ color: 'var(--admin-text, #0F172A)' }}>{total}</strong> Records Found
            </div>
          </div>
        </div>

        {(loading && doctors.length === 0) ? (
          <TableSkeleton rowCount={8} columnWidths={['44px', '130px', '25%', '20%', '14%', '18%', '13%', '110px']} headers={['', 'ID', 'Professional Details', 'Workplace Identity', 'Contact Info', 'Verification & Docs', 'Account Status', 'Actions']} />
        ) : total === 0 ? (
          <EmptyState hasFilters={Boolean(divisionId || districtId || upazilaId || unionId || specialtyId || statusFilter || top10Filter || telemedicineFilter || verificationStatus || fromDate || toDate || search)} searchQuery={search} onClearFilters={clearFilters} onClearSearch={() => setSearch('')} icon="👨‍⚕️" title="No doctors found" description="Try adjusting your search criteria or clear your active filters." primaryAction={isAdmin ? { label: '+ Add New Doctor', to: '/admin/doctors/create' } : undefined} />
        ) : (
          <>
            {/* Mobile Card List View (<= 640px) */}
            <div className="doc-mobile-list">
              <div className="doc-mobile-selectbar">
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, color: 'var(--admin-text-muted)', cursor: 'pointer', margin: 0 }}>
                  <TableCheckbox
                    checked={isAllSelected}
                    indeterminate={isSomeSelected && !isAllSelected}
                    onChange={toggleSelectAll}
                    title={isAllSelected ? 'Deselect all' : 'Select all on this page'}
                  />
                  <span>{isAllSelected ? 'Deselect all on page' : 'Select all on page'}</span>
                </label>
                <span style={{ fontSize: 11.5, color: 'var(--admin-text-muted)', fontWeight: 600 }}>
                  Page {currentPage}
                </span>
              </div>

              {paginatedData.map(doctor => {
                const isSelected = selectedIds.includes(doctor.id)
                const status = doctor.verification_status || (doctor.is_active ? 'approved' : (doctor.bmdc_document ? 'submitted' : 'draft'))
                const isApproved = status === 'approved'
                const isRevision = status === 'revision_requested'
                const isResubmitted = (status === 'submitted' || status === 'in_review') && Boolean(doctor.verification_notes)
                const isInReview = status === 'submitted' || status === 'in_review'
                const hasBmdc = Boolean(doctor.bmdc_document)
                const hasNid = Boolean(doctor.nid_document)
                const workplaceText = doctor.workplace || doctor.workplace_bn || doctor.hospital?.name || ''

                const badgeConfig = isApproved
                  ? { bg: 'rgba(16, 185, 129, 0.12)', color: '#059669', border: 'rgba(16, 185, 129, 0.28)', icon: '✓', text: 'অনুমোদিত' }
                  : isResubmitted
                  ? { bg: 'rgba(37, 99, 235, 0.1)', color: '#2563EB', border: 'rgba(37, 99, 235, 0.25)', icon: '📩', text: 'পুনঃজমা' }
                  : isInReview
                  ? { bg: 'rgba(245, 158, 11, 0.12)', color: '#D97706', border: 'rgba(245, 158, 11, 0.28)', icon: '⏳', text: 'অপেক্ষমাণ' }
                  : isRevision
                  ? { bg: 'rgba(239, 68, 68, 0.1)', color: '#DC2626', border: 'rgba(239, 68, 68, 0.25)', icon: '⚠', text: 'সংশোধন' }
                  : { bg: 'rgba(100, 116, 139, 0.1)', color: '#64748B', border: 'rgba(100, 116, 139, 0.22)', icon: '○', text: 'খসড়া' }

                return (
                  <div
                    key={doctor.id}
                    className="doc-mobile-item"
                    style={{
                      background: isSelected ? 'rgba(16, 185, 129, 0.08)' : undefined,
                      borderColor: isSelected ? 'rgba(16, 185, 129, 0.45)' : undefined
                    }}
                  >
                    {/* Top Row: Checkbox + Avatar + Name/Specialty + Verification Badge */}
                    <div className="doc-mobile-top">
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, minWidth: 0, flex: 1 }}>
                        <div style={{ marginTop: 4 }} onClick={e => e.stopPropagation()}>
                          <TableCheckbox
                            checked={isSelected}
                            onChange={() => toggleSelectOne(doctor.id)}
                            title="Select row"
                          />
                        </div>
                        <div
                          onClick={() => {
                            markSeen(doctor.id, doctor.public_id)
                            navigate(`/admin/doctors/view/${doctor.id}`)
                          }}
                          className="doc-mobile-avatar"
                        >
                          {doctor.photo ? (
                            <img
                              src={getMediaUrl(doctor.photo)}
                              alt={doctor.name || ''}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              onError={(e) => {
                                e.target.onerror = null
                                e.target.style.display = 'none'
                                if (e.target.nextElementSibling) e.target.nextElementSibling.style.display = 'block'
                              }}
                            />
                          ) : null}
                          <span style={{ fontSize: 16, fontWeight: 900, color: '#00A88C', display: doctor.photo ? 'none' : 'block' }}>
                            {doctor.name?.charAt(0) || 'D'}
                          </span>
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            {(doctor.verification_status === 'submitted' || doctor.verification_status === 'in_review') && !isSeen(doctor.id, doctor.public_id) && (
                              <span
                                onClick={(e) => { e.stopPropagation(); markSeen(doctor.id, doctor.public_id) }}
                                style={{ cursor: 'pointer', display: 'inline-flex', flexShrink: 0 }}
                              >
                                <PulseLight size={6.5} />
                              </span>
                            )}
                            <span
                              onClick={() => {
                                markSeen(doctor.id, doctor.public_id)
                                navigate(`/admin/doctors/view/${doctor.id}`)
                              }}
                              className="doc-mobile-name"
                            >
                              {doctor.name}
                            </span>
                          </div>
                          <div className="doc-mobile-spec">
                            {doctor.specialty?.name || 'General Physician'}
                          </div>
                          <div className="doc-mobile-bmdc">
                            BMDC: {doctor.bmdc || 'N/A'}
                          </div>
                        </div>
                      </div>

                      <span
                        className="doc-verif-pill"
                        style={{
                          background: badgeConfig.bg,
                          color: badgeConfig.color,
                          borderColor: badgeConfig.border
                        }}
                      >
                        <span>{badgeConfig.icon}</span>
                        <span>{badgeConfig.text}</span>
                      </span>
                    </div>

                    {/* Meta Chips: Workplace, Phone, Docs, Badges */}
                    <div className="doc-mobile-chips">
                      {workplaceText && <span className="doc-chip">🏥 {workplaceText}</span>}
                      {doctor.phone && <span className="doc-chip">📞 {doctor.phone}</span>}
                      {hasBmdc && (
                        <a
                          href={getMediaUrl(doctor.bmdc_document)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => { e.stopPropagation(); markSeen(doctor.id, doctor.public_id) }}
                          className="doc-chip doc-chip-teal"
                        >
                          <FileText size={10} /> BMDC ✓ <ExternalLink size={9} />
                        </a>
                      )}
                      {hasNid && (
                        <a
                          href={getMediaUrl(doctor.nid_document)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => { e.stopPropagation(); markSeen(doctor.id, doctor.public_id) }}
                          className="doc-chip doc-chip-blue"
                        >
                          <IdCard size={10} /> NID ✓ <ExternalLink size={9} />
                        </a>
                      )}
                      {(doctor.top_10_doctor === 'yes' || doctor.top_10_doctor === true) && (
                        <span className="doc-chip" style={{ background: 'rgba(254, 243, 199, 0.4)', color: '#B45309', borderColor: 'rgba(217, 119, 6, 0.25)' }}>⭐ TOP 10</span>
                      )}
                      {(doctor.available_telemedicine === 'yes' || doctor.available_telemedicine === true) && (
                        <span className="doc-chip" style={{ background: 'rgba(99, 102, 241, 0.1)', color: '#4F46E5', borderColor: 'rgba(99, 102, 241, 0.22)' }}>📹 TELE</span>
                      )}
                      <CompactUlid value={doctor.public_id || doctor.id} />
                    </div>

                    {/* Footer: Active Toggle + View/Edit/Delete Actions */}
                    <div className="doc-mobile-footer">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        {isAdmin ? (
                          <div
                            onClick={() => handleToggleStatus(doctor)}
                            style={{
                              width: 34, height: 18, borderRadius: 10, padding: 2, cursor: 'pointer',
                              background: doctor.is_active ? '#10B981' : '#CBD5E1',
                              display: 'flex', transition: '0.2s',
                              justifyContent: doctor.is_active ? 'flex-end' : 'flex-start'
                            }}
                          >
                            <div style={{ width: 14, height: 14, borderRadius: '50%', background: 'white', boxShadow: '0 1px 2px rgba(0,0,0,0.1)' }} />
                          </div>
                        ) : (
                          <div style={{ width: 8, height: 8, borderRadius: '50%', background: doctor.is_active ? '#10B981' : '#CBD5E1' }} />
                        )}
                        <span style={{ fontSize: 11, fontWeight: 800, color: doctor.is_active ? '#059669' : 'var(--admin-text-muted)' }}>
                          {doctor.is_active ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </div>

                      <div className="admin-actions doc-mobile-actions">
                        <button
                          className="admin-action-btn admin-action-btn-view"
                          title="View Profile"
                          onClick={() => {
                            markSeen(doctor.id, doctor.public_id)
                            navigate(`/admin/doctors/view/${doctor.id}`)
                          }}
                        >
                          <img src="/icons/view.png" alt="View" />
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              className="admin-action-btn admin-action-btn-edit"
                              title="Edit Doctor"
                              onClick={() => {
                                markSeen(doctor.id, doctor.public_id)
                                navigate(`/admin/doctors/edit/${doctor.id}`)
                              }}
                            >
                              <img src="/icons/edit.png" alt="Edit" />
                            </button>
                            <button
                              className="admin-action-btn admin-action-btn-delete"
                              title="Delete Doctor"
                              onClick={() => setDeleteTarget(doctor)}
                            >
                              <img src="/icons/delete.png" alt="Delete" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Desktop Table View (> 640px) */}
            <div className="admin-table-wrapper doc-desktop-table">
            <table className="admin-table">
              <thead>
                <tr>
                  <th style={{ width: 44, textAlign: 'center', paddingLeft: 16 }}>
                    <TableCheckbox
                      checked={isAllSelected}
                      indeterminate={isSomeSelected && !isAllSelected}
                      onChange={toggleSelectAll}
                      title={isAllSelected ? 'Deselect all' : 'Select all on this page'}
                    />
                  </th>
                  <th style={{ width: 130, color: 'var(--admin-text-muted)' }}>ID</th>
                  <th style={{ width: '25%', color: 'var(--admin-text-muted)' }}>Professional Details</th>
                  <th style={{ width: '20%', color: 'var(--admin-text-muted)' }}>Workplace Identity</th>
                  <th style={{ width: '14%', color: 'var(--admin-text-muted)' }}>Contact Info</th>
                  <th style={{ width: '18%', color: 'var(--admin-text-muted)' }}>Verification & Docs</th>
                  <th style={{ width: '13%', color: 'var(--admin-text-muted)' }}>Account Status</th>
                  <th style={{ width: 110, textAlign: 'right', paddingRight: 24, color: 'var(--admin-text-muted)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedData.map(doctor => {
                  const isSelected = selectedIds.includes(doctor.id)
                  return (
                  <tr
                    key={doctor.id}
                    style={{
                      background: isSelected ? 'rgba(16, 185, 129, 0.06)' : undefined,
                      transition: 'background 0.15s'
                    }}
                  >
                    <td style={{ width: 44, textAlign: 'center', paddingLeft: 16 }} onClick={e => e.stopPropagation()}>
                      <TableCheckbox
                        checked={isSelected}
                        onChange={() => toggleSelectOne(doctor.id)}
                        title="Select row"
                      />
                    </td>
                    <td style={{ width: 130, whiteSpace: 'nowrap' }}>
                      <CompactUlid value={doctor.public_id || doctor.id} />
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div 
                          onClick={() => {
                            markSeen(doctor.id, doctor.public_id)
                            navigate(`/admin/doctors/view/${doctor.id}`)
                          }}
                          style={{
                            width: 44, height: 44, minWidth: 44, borderRadius: 10, overflow: 'hidden',
                            background: 'rgba(0, 168, 140, 0.06)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            border: '1px solid rgba(0, 168, 140, 0.15)',
                            flexShrink: 0,
                            cursor: 'pointer'
                          }}
                          title="View Profile"
                        >
                          {doctor.photo ? (
                            <img
                              src={getMediaUrl(doctor.photo)}
                              alt={doctor.name || ''}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.style.display = 'none';
                                if (e.target.nextElementSibling) e.target.nextElementSibling.style.display = 'block';
                              }}
                            />
                          ) : null}
                          <span style={{ fontSize: 17, fontWeight: 900, color: '#00A88C', display: doctor.photo ? 'none' : 'block' }}>
                            {doctor.name?.charAt(0) || 'D'}
                          </span>
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {(doctor.verification_status === 'submitted' || doctor.verification_status === 'in_review') && !isSeen(doctor.id, doctor.public_id) && (
                              <span
                                onClick={(e) => {
                                  e.stopPropagation()
                                  markSeen(doctor.id, doctor.public_id)
                                }}
                                style={{ cursor: 'pointer', display: 'inline-flex' }}
                                title="নতুন আবেদন (ক্লিক করে দেখা হয়েছে চিহ্নিত করুন)"
                              >
                                <PulseLight size={6.5} />
                              </span>
                            )}
                            <span 
                              onClick={() => {
                                markSeen(doctor.id, doctor.public_id)
                                navigate(`/admin/doctors/view/${doctor.id}`)
                              }}
                              style={{ fontWeight: 700, color: 'var(--admin-text)', fontSize: 14.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', cursor: 'pointer' }}
                              title="View Profile"
                            >
                              {doctor.name}
                            </span>
                          </div>
                          <div style={{ fontSize: 11, color: '#00A88C', fontWeight: 700, marginTop: 2 }}>
                            BMDC: {doctor.bmdc || 'N/A'}
                          </div>
                          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--admin-text-muted)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {doctor.specialty?.name || 'General Physician'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {doctor.workplace ? (
                        <>
                          <div style={{ fontWeight: 700, color: 'var(--admin-text)', fontSize: 13.5 }}>
                            {doctor.workplace}
                          </div>
                          {doctor.workplace_bn && (
                            <div style={{ fontSize: 11, color: 'var(--admin-text-muted)', marginTop: 2, fontFamily: "'Hind Siliguri', sans-serif" }}>
                              {doctor.workplace_bn}
                            </div>
                          )}
                        </>
                      ) : doctor.workplace_bn ? (
                        <div style={{ fontWeight: 700, color: 'var(--admin-text)', fontSize: 13.5, fontFamily: "'Hind Siliguri', sans-serif" }}>
                          {doctor.workplace_bn}
                        </div>
                      ) : doctor.hospital?.name ? (
                        <div style={{ fontWeight: 700, color: 'var(--admin-text)', fontSize: 13.5 }}>
                          {doctor.hospital.name}
                        </div>
                      ) : (
                        <div style={{ fontSize: 12, color: 'var(--admin-text-muted)', fontStyle: 'italic' }}>
                          —
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--admin-text)' }}>{doctor.phone || '—'}</div>
                      <div style={{ fontSize: 11, color: 'var(--admin-text-muted)' }}>{doctor.email || '—'}</div>
                    </td>
                    <td>
                      {(() => {
                        const status = doctor.verification_status || (doctor.is_active ? 'approved' : (doctor.bmdc_document ? 'submitted' : 'draft'))
                        const isApproved = status === 'approved'
                        const isRevision = status === 'revision_requested'
                        const isResubmitted = (status === 'submitted' || status === 'in_review') && Boolean(doctor.verification_notes)
                        const isInReview = status === 'submitted' || status === 'in_review'
                        const hasBmdc = Boolean(doctor.bmdc_document)
                        const hasNid = Boolean(doctor.nid_document)

                        const badgeConfig = isApproved
                          ? { bg: 'rgba(16, 185, 129, 0.1)', color: '#059669', border: 'rgba(16, 185, 129, 0.25)', icon: '✓', text: 'অনুমোদিত' }
                          : isResubmitted
                          ? { bg: 'rgba(37, 99, 235, 0.1)', color: '#2563EB', border: 'rgba(37, 99, 235, 0.25)', icon: '📩', text: 'পুনঃজমা (Re-submitted)' }
                          : isInReview
                          ? { bg: 'rgba(245, 158, 11, 0.1)', color: '#D97706', border: 'rgba(245, 158, 11, 0.25)', icon: '⏳', text: 'যাচাই অপেক্ষমাণ' }
                          : isRevision
                          ? { bg: 'rgba(239, 68, 68, 0.1)', color: '#DC2626', border: 'rgba(239, 68, 68, 0.25)', icon: '⚠', text: 'সংশোধন আবশ্যক' }
                          : { bg: 'rgba(100, 116, 139, 0.08)', color: '#64748B', border: 'rgba(100, 116, 139, 0.2)', icon: '○', text: 'খসড়া (Draft)' }

                        return (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 145 }}>
                            <div>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  padding: '2px 8px',
                                  borderRadius: 6,
                                  background: badgeConfig.bg,
                                  color: badgeConfig.color,
                                  border: `1px solid ${badgeConfig.border}`,
                                }}
                              >
                                <span>{badgeConfig.icon}</span>
                                <span>{badgeConfig.text}</span>
                              </span>
                            </div>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
                              {hasBmdc ? (
                                <a
                                  href={getMediaUrl(doctor.bmdc_document)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    markSeen(doctor.id, doctor.public_id)
                                  }}
                                  title="BMDC সনদ দেখুন (নতুন ট্যাবে খুলুন)"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 3,
                                    fontSize: 10,
                                    fontWeight: 700,
                                    padding: '2px 6px',
                                    borderRadius: 4,
                                    background: 'rgba(0, 168, 140, 0.1)',
                                    color: '#00A88C',
                                    border: '1px solid rgba(0, 168, 140, 0.25)',
                                    textDecoration: 'none',
                                    transition: 'all 0.15s ease'
                                  }}
                                >
                                  <FileText size={10} />
                                  <span>BMDC ✓</span>
                                  <ExternalLink size={9} style={{ opacity: 0.7 }} />
                                </a>
                              ) : (
                                <span
                                  title="BMDC সনদ জমা দেওয়া হয়নি"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 2,
                                    fontSize: 10,
                                    fontWeight: 600,
                                    padding: '2px 6px',
                                    borderRadius: 4,
                                    background: 'rgba(148, 163, 184, 0.08)',
                                    color: 'var(--admin-text-muted, #94A3B8)',
                                    border: '1px dashed var(--admin-border, #CBD5E1)',
                                  }}
                                >
                                  <span>BMDC —</span>
                                </span>
                              )}

                              {hasNid ? (
                                <a
                                  href={getMediaUrl(doctor.nid_document)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    markSeen(doctor.id, doctor.public_id)
                                  }}
                                  title="NID কার্ড দেখুন (নতুন ট্যাবে খুলুন)"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 3,
                                    fontSize: 10,
                                    fontWeight: 700,
                                    padding: '2px 6px',
                                    borderRadius: 4,
                                    background: 'rgba(59, 130, 246, 0.1)',
                                    color: '#2563EB',
                                    border: '1px solid rgba(59, 130, 246, 0.25)',
                                    textDecoration: 'none',
                                    transition: 'all 0.15s ease'
                                  }}
                                >
                                  <IdCard size={10} />
                                  <span>NID ✓</span>
                                  <ExternalLink size={9} style={{ opacity: 0.7 }} />
                                </a>
                              ) : (
                                <span
                                  title="NID কার্ড জমা দেওয়া হয়নি"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 2,
                                    fontSize: 10,
                                    fontWeight: 600,
                                    padding: '2px 6px',
                                    borderRadius: 4,
                                    background: 'rgba(148, 163, 184, 0.08)',
                                    color: 'var(--admin-text-muted, #94A3B8)',
                                    border: '1px dashed var(--admin-border, #CBD5E1)',
                                  }}
                                >
                                  <span>NID —</span>
                                </span>
                              )}
                            </div>
                          </div>
                        )
                      })()}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {isAdmin ? (
                            <div
                              onClick={() => handleToggleStatus(doctor)}
                              style={{
                                width: 34, height: 18, borderRadius: 10, padding: 2, cursor: 'pointer',
                                background: doctor.is_active ? '#10B981' : '#CBD5E1',
                                display: 'flex', transition: '0.2s',
                                justifyContent: doctor.is_active ? 'flex-end' : 'flex-start'
                              }}
                            >
                              <div style={{ width: 14, height: 14, borderRadius: '50%', background: 'white', boxShadow: '0 1px 2px rgba(0,0,0,0.1)' }} />
                            </div>
                          ) : (
                            <div style={{ width: 8, height: 8, borderRadius: '50%', background: doctor.is_active ? '#10B981' : '#CBD5E1' }} />
                          )}
                          <span style={{ fontSize: 11, fontWeight: 700, color: doctor.is_active ? '#10B981' : 'var(--admin-text-muted)' }}>
                            {doctor.is_active ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {(doctor.top_10_doctor === 'yes' || doctor.top_10_doctor === true) && (
                            <span style={{ fontSize: 9, fontWeight: 800, padding: '2px 6px', borderRadius: 4, background: 'rgba(254, 243, 199, 0.2)', color: '#D97706', border: '1px solid rgba(217, 119, 6, 0.2)' }}>⭐ TOP 10</span>
                          )}
                          {(doctor.available_telemedicine === 'yes' || doctor.available_telemedicine === true) && (
                            <span style={{ fontSize: 9, fontWeight: 800, padding: '2px 6px', borderRadius: 4, background: 'rgba(99, 102, 241, 0.1)', color: '#6366F1', border: '1px solid rgba(99, 102, 241, 0.2)' }}>📹 TELE</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td style={{ width: 110, textAlign: 'right', paddingRight: 24 }}>
                      <div className="admin-actions" style={{ justifyContent: 'flex-end', gap: 8, flexWrap: 'nowrap' }}>
                        <button 
                          className="admin-action-btn admin-action-btn-view" 
                          title="View Profile" 
                          onClick={() => {
                            markSeen(doctor.id, doctor.public_id)
                            navigate(`/admin/doctors/view/${doctor.id}`)
                          }}
                        >
                          <img src="/icons/view.png" alt="View" />
                        </button>
                        {isAdmin && (
                          <>
                            <button 
                              className="admin-action-btn admin-action-btn-edit" 
                              title="Edit Doctor" 
                              onClick={() => {
                                markSeen(doctor.id, doctor.public_id)
                                navigate(`/admin/doctors/edit/${doctor.id}`)
                              }}
                            >
                              <img src="/icons/edit.png" alt="Edit" />
                            </button>
                            <button 
                              className="admin-action-btn admin-action-btn-delete" 
                              title="Delete Doctor" 
                              onClick={() => setDeleteTarget(doctor)}
                            >
                              <img src="/icons/delete.png" alt="Delete" />
                            </button>
                          </>
                        )}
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
          total={total}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          perPage={perPage}
          setPerPage={setPerPage}
        />
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
        .admin-container { animation: fadeIn 0.4s ease-out; }
        .profile-info-group { padding: 12px 0; border-bottom: 1px solid var(--admin-border); }
        .profile-info-group:last-child { border-bottom: none; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

        .doc-mobile-list,
        .doc-count-pill-mobile {
          display: none !important;
        }
        .doc-verif-tabs::-webkit-scrollbar {
          display: none;
        }

        @media (max-width: 640px) {
          .doc-list-toolbar .list-toolbar-primary {
            gap: 8px !important;
          }
          .doc-list-toolbar .list-toolbar-actions {
            width: 100% !important;
            margin-left: 0 !important;
            flex-wrap: nowrap !important;
            gap: 6px !important;
          }
          .doc-list-toolbar .list-toolbar-filter-btn {
            height: 36px !important;
            padding: 0 10px !important;
            font-size: 12.5px !important;
            gap: 5px !important;
            flex-shrink: 0 !important;
            white-space: nowrap !important;
          }
          .doc-list-toolbar .list-toolbar-refresh-btn {
            width: 36px !important;
            height: 36px !important;
            padding: 0 !important;
            justify-content: center !important;
            flex-shrink: 0 !important;
          }
          .doc-list-toolbar .doc-add-btn {
            flex: 1 1 auto !important;
            min-width: 0 !important;
            height: 36px !important;
            padding: 0 10px !important;
            font-size: 12.5px !important;
            justify-content: center !important;
            white-space: nowrap !important;
            border-radius: 9px !important;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .doc-list-toolbar .list-toolbar-filters-panel {
            margin-top: 10px !important;
            padding: 10px !important;
            border-top: none !important;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
            border-radius: 10px;
          }
          .doc-list-toolbar .list-toolbar-filters-grid {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 9px 8px !important;
            align-items: end !important;
          }
          .doc-list-toolbar .searchable-select-container,
          .doc-list-toolbar .doc-filter-field {
            min-width: 0 !important;
            width: 100% !important;
            flex: none !important;
          }
          .doc-list-toolbar .doc-filter-full {
            grid-column: 1 / -1 !important;
          }
          .doc-list-toolbar .searchable-select-container label,
          .doc-list-toolbar .doc-filter-field label {
            font-size: 10px !important;
            font-weight: 700 !important;
            letter-spacing: 0.04em !important;
            margin-bottom: 4px !important;
          }
          .doc-list-toolbar .searchable-select-container .status-select,
          .doc-list-toolbar .doc-filter-field .status-select {
            height: 36px !important;
            padding: 0 9px !important;
            border-radius: 8px !important;
            font-size: 12px !important;
            box-sizing: border-box !important;
            width: 100% !important;
          }
          .doc-list-toolbar .doc-filter-field input[type="date"] {
            padding: 0 7px !important;
            font-size: 11.5px !important;
          }
          .doc-list-toolbar .searchable-select-dropdown {
            border-radius: 10px !important;
          }
          .doc-list-toolbar .list-toolbar-active-chips {
            gap: 5px !important;
          }
          .doc-list-toolbar .list-toolbar-active-chips > span:first-child {
            width: 100%;
            margin-bottom: 2px;
          }
          .doc-list-card {
            border-radius: 14px !important;
            overflow: hidden;
          }
          .doc-card-header {
            padding: 12px 14px !important;
            gap: 10px !important;
            flex-direction: column !important;
            align-items: stretch !important;
          }
          .doc-card-header-left {
            width: 100%;
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 10px !important;
          }
          .doc-title-row {
            width: 100%;
          }
          .doc-count-pill-mobile {
            display: inline-flex !important;
            align-items: center;
            font-size: 11px;
            font-weight: 700;
            color: #059669;
            background: rgba(16, 185, 129, 0.12);
            border: 1px solid rgba(16, 185, 129, 0.25);
            padding: 3px 10px;
            border-radius: 999px;
            white-space: nowrap;
          }
          .doc-count-pill-desktop {
            display: none !important;
          }
          .doc-verif-tabs {
            width: 100%;
            display: flex !important;
            overflow-x: auto;
            scrollbar-width: none;
            -webkit-overflow-scrolling: touch;
          }
          .doc-verif-tab {
            flex: 1 0 auto;
            text-align: center;
            padding: 6px 10px !important;
          }
          .doc-card-header-right {
            width: 100%;
            gap: 8px !important;
          }
          .doc-bulk-bar {
            width: 100%;
            justify-content: space-between;
            flex-wrap: wrap;
            padding: 6px 10px !important;
            border-radius: 12px !important;
          }
          .doc-desktop-table {
            display: none !important;
          }
          .doc-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
            background: var(--admin-card-bg, #ffffff);
          }
          .doc-mobile-selectbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 6px 10px;
            border-radius: 10px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
          }
          .doc-mobile-item {
            display: flex;
            flex-direction: column;
            gap: 9px;
            padding: 12px;
            border-radius: 12px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
            transition: background 0.15s, border-color 0.15s;
          }
          .doc-mobile-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
          }
          .doc-mobile-avatar {
            width: 42px;
            height: 42px;
            min-width: 42px;
            border-radius: 10px;
            overflow: hidden;
            background: rgba(0, 168, 140, 0.08);
            border: 1px solid rgba(0, 168, 140, 0.2);
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            cursor: pointer;
          }
          .doc-mobile-name {
            font-size: 14px;
            font-weight: 800;
            color: var(--admin-text, #0f172a);
            line-height: 1.25;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            cursor: pointer;
          }
          .doc-mobile-spec {
            font-size: 11.5px;
            font-weight: 600;
            color: var(--admin-text-muted, #64748b);
            margin-top: 2px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .doc-mobile-bmdc {
            font-size: 11px;
            font-weight: 700;
            color: #00A88C;
            margin-top: 1px;
          }
          .doc-verif-pill {
            display: inline-flex;
            align-items: center;
            gap: 3px;
            font-size: 10.5px;
            font-weight: 700;
            padding: 3px 8px;
            border-radius: 999px;
            border: 1px solid transparent;
            white-space: nowrap;
            flex-shrink: 0;
          }
          .doc-mobile-chips {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 5px;
          }
          .doc-chip {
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
          .doc-chip-teal {
            background: rgba(0, 168, 140, 0.1);
            color: #00A88C;
            border-color: rgba(0, 168, 140, 0.25);
            font-weight: 700;
          }
          .doc-chip-blue {
            background: rgba(59, 130, 246, 0.1);
            color: #2563EB;
            border-color: rgba(59, 130, 246, 0.25);
            font-weight: 700;
          }
          .doc-mobile-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding-top: 8px;
            border-top: 1px dashed var(--admin-border, #e2e8f0);
          }
          .doc-mobile-actions {
            display: flex;
            align-items: center;
            gap: 6px;
          }
          .doc-mobile-actions .admin-action-btn {
            width: 34px !important;
            height: 34px !important;
            border-radius: 9px !important;
          }
        }
        @media (max-width: 380px) {
          .doc-list-toolbar .list-toolbar-filter-btn {
            padding: 0 8px !important;
            font-size: 12px !important;
            gap: 4px !important;
          }
          .doc-list-toolbar .doc-add-btn {
            padding: 0 8px !important;
            font-size: 12px !important;
          }
        }
      `}} />

      <DeleteModal
        show={!!deleteTarget}
        title="Delete Doctor"
        message={`Are you sure you want to delete Dr. ${deleteTarget?.name}? All associated chamber and appointment data will be affected.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />

      <DeleteModal
        show={showBulkDeleteModal}
        title="Bulk Delete Doctors"
        message={`Are you sure you want to delete ${selectedIds.length} selected doctor(s)? All associated chamber and appointment data will be affected. This action cannot be undone.`}
        onConfirm={handleBulkDelete}
        onCancel={() => setShowBulkDeleteModal(false)}
        loading={bulkDeleting}
      />
    </div>
  )
}
