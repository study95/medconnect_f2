// HospitalListPage.jsx — Premium Hospital Management
import { getMediaUrl } from '../../../utils/mediaUtils'
import { getErrorMessage } from '../../../utils/errorHelper'
import { safeHttpUrl } from '../../../utils/sanitizeHtml'
import { useState, useEffect, useRef, useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Filter, ChevronDown, ChevronUp, FileText, ExternalLink, Building2 } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useDebounce } from '../../../hooks/useDebounce'
import useTableUrlFilters from '../../../hooks/useTableUrlFilters'
import { useMyHospitalProfile, useAdminHospitals, useAdminHospitalLookups, useAdminHospitalMutations } from '../../../features/hospitals/useAdminHospitals'
import DeleteModal from '../../../components/admin/DeleteModal'
import ListToolbar from '../../../components/admin/ListToolbar'
import { TableSkeleton, DetailSkeleton } from '../../../components/common/Skeletons'
import EmptyState from '../../../components/common/EmptyState'
import CompactUlid from '../../../components/common/CompactUlid'
import TableFooter from '../../../components/admin/TableFooter'
import HospitalManagerProfileView from './HospitalManagerProfileView'
import { PulseLight } from '../../../components/common/NewItemPulseLight'
import { useSeenTracker } from '../../../utils/seenTracker'
import toast from 'react-hot-toast'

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

// Custom Searchable Dropdown Component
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
    <div className={`searchable-select-container ${className}`} ref={dropdownRef} style={{ position: 'relative', flex: '1 1 180px', minWidth: 150, opacity: disabled ? 0.6 : 1 }}>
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
            <div
              style={{ padding: '10px 14px', fontSize: 12, cursor: 'pointer', color: '#10B981', fontWeight: 700, textAlign: 'center', background: 'rgba(16, 185, 129, 0.05)' }}
              onClick={() => { onChange(''); setIsOpen(false); setSearch('') }}
            >
              ✕ Clear Selection
            </div>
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

export default function HospitalListPage() {
  const { isAdmin, isManager } = useAuth()
  const { isSeen, markSeen } = useSeenTracker('hospitals')
  const navigate = useNavigate()
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false)

  const isManagerOnly = Boolean(isManager && !isAdmin)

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
      statusFilter: '',
      verificationStatus: '',
      hospitalIdFilter: '',
      divisionId: '',
      districtId: '',
      upazilaId: '',
      unionId: '',
      fromDate: '',
      toDate: '',
    },
    aliases: {
      statusFilter: ['status', 'is_active'],
      verificationStatus: ['verification_status'],
      hospitalIdFilter: ['hospital_id'],
      divisionId: ['division_id'],
      districtId: ['district_id'],
      upazilaId: ['upazila_id'],
      unionId: ['union_id'],
      fromDate: ['from_date', 'start_date', 'registered_from'],
      toDate: ['to_date', 'end_date', 'registered_to'],
    },
    storageKey: 'admin_hospitals_filters'
  })

  const {
    statusFilter,
    verificationStatus,
    hospitalIdFilter,
    divisionId,
    districtId,
    upazilaId,
    unionId,
    fromDate,
    toDate,
  } = filters

  const setStatusFilter = (val) => setFilter('statusFilter', val)
  const setVerificationStatus = (val) => setFilter('verificationStatus', val)
  const setHospitalIdFilter = (val) => setFilter('hospitalIdFilter', val)
  const setDivisionId = (val) => setFilter('divisionId', val)
  const setDistrictId = (val) => setFilter('districtId', val)
  const setUpazilaId = (val) => setFilter('upazilaId', val)
  const setUnionId = (val) => setFilter('unionId', val)
  const setFromDate = (val) => setFilter('fromDate', val)
  const setToDate = (val) => setFilter('toDate', val)

  const [showFilters, setShowFilters] = useState(Boolean(
    statusFilter || verificationStatus || hospitalIdFilter || divisionId || districtId || upazilaId || unionId || fromDate || toDate
  ))

  // Server-side filter memo for TanStack Query (Admin view)
  const serverFilters = useMemo(() => {
    const params = {
      page: currentPage,
      per_page: perPage,
    }
    if (debouncedSearch && debouncedSearch.trim()) params.search = debouncedSearch.trim()
    if (hospitalIdFilter) params.hospital_id = hospitalIdFilter
    if (divisionId) params.division_id = divisionId
    if (districtId) params.district_id = districtId
    if (upazilaId) params.upazila_id = upazilaId
    if (unionId) params.union_id = unionId
    if (statusFilter !== '') params.is_active = statusFilter === 'active' ? 1 : 0
    if (verificationStatus) params.verification_status = verificationStatus
    if (fromDate) params.from_date = fromDate
    if (toDate) params.to_date = toDate
    return params
  }, [currentPage, perPage, debouncedSearch, hospitalIdFilter, divisionId, districtId, upazilaId, unionId, statusFilter, verificationStatus, fromDate, toDate])

  // Dedicated own-facility query for Hospital Portal (/hospital/me)
  const {
    hospital: myHospital,
    isLoading: loadingMyHospital,
    refetch: refetchMyHospital,
  } = useMyHospitalProfile({ enabled: isManagerOnly })

  // Enterprise TanStack Query Hooks (disabled for Manager-only portal to prevent 1,000-row directory fetches)
  const {
    hospitals,
    total,
    isLoading: loadingList,
    isFetching: refreshing,
    refetch: refetchHospitalsList,
  } = useAdminHospitals(serverFilters, { enabled: !isManagerOnly })
  const { divisions, districts, upazilas, unions, hospitalsOptions } = useAdminHospitalLookups({
    divisionId,
    districtId,
    upazilaId,
    enabled: !isManagerOnly,
  })
  const loading = isManagerOnly ? loadingMyHospital : loadingList
  const fetchHospitals = isManagerOnly ? refetchMyHospital : refetchHospitalsList
  const {
    deleteHospital,
    isDeleting: deleting,
    bulkDeleteHospitals,
    isBulkDeleting: bulkDeleting,
    toggleStatus,
  } = useAdminHospitalMutations()

  const handleDivisionChange = (val) => {
    setFilters({ divisionId: val, districtId: '', upazilaId: '', unionId: '', hospitalIdFilter: '' })
  }

  const handleDistrictChange = (val) => {
    setFilters({ districtId: val, upazilaId: '', unionId: '', hospitalIdFilter: '' })
  }

  const handleUpazilaChange = (val) => {
    setFilters({ upazilaId: val, unionId: '', hospitalIdFilter: '' })
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteHospital(deleteTarget.id)
      toast.success('Hospital deleted successfully.')
      setSelectedIds(prev => prev.filter(id => id !== deleteTarget.id))
    } catch (err) {
      console.error('Failed to delete hospital', err)
      toast.error('Failed to delete hospital.')
    } finally {
      setDeleteTarget(null)
    }
  }

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return
    try {
      const res = await bulkDeleteHospitals(selectedIds)
      toast.success(res.data?.message || `Successfully deleted ${selectedIds.length} hospital(s).`)
      setSelectedIds([])
      setShowBulkDeleteModal(false)
    } catch (err) {
      console.error('Failed to delete selected hospitals', err)
      toast.error(err.response?.data?.message || 'Failed to delete selected hospitals')
    }
  }

  const handleToggleStatus = async (hospital) => {
    try {
      await toggleStatus({ id: hospital.id, is_active: !hospital.is_active })
      window.dispatchEvent(new Event('unread-count-sync'))
    } catch (err) {
      console.error('Failed to toggle hospital status', err)
    }
  }

  const clearFilters = () => {
    resetFilters()
  }

  // Server-side filtered & paginated dataset
  const filtered = hospitals
  const paginatedData = hospitals

  const isAllSelected = paginatedData.length > 0 && paginatedData.every(h => selectedIds.includes(h.id))
  const isSomeSelected = paginatedData.some(h => selectedIds.includes(h.id))

  const toggleSelectAll = () => {
    if (isAllSelected) {
      const pageIds = paginatedData.map(h => h.id)
      setSelectedIds(prev => prev.filter(id => !pageIds.includes(id)))
    } else {
      const newIds = paginatedData.map(h => h.id).filter(id => !selectedIds.includes(id))
      setSelectedIds(prev => [...prev, ...newIds])
    }
  }

  const toggleSelectOne = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    )
  }

  // If the user is a hospital manager (not admin), show the dedicated executive profile dashboard directly
  if (isManagerOnly) {
    if (loading && !myHospital) return <DetailSkeleton />

    if (!myHospital) {
      return (
        <div className="admin-card" style={{ textAlign: 'center', padding: '60px 20px', margin: '40px auto', maxWidth: 600 }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>🏥</div>
          <h3 style={{ fontWeight: 800, color: 'var(--admin-text)', marginBottom: 8 }}>Hospital Profile Not Found</h3>
          <p style={{ color: 'var(--admin-text-muted)', fontSize: 14 }}>
            No registered hospital facility is currently associated with your account.
          </p>
        </div>
      )
    }

    return <HospitalManagerProfileView hospitalId={myHospital.id} initialHospital={myHospital} />
  }

  return (
    <div className="admin-container">
      <div className="admin-page-header">
        <div>
          <h2 className="admin-page-title" style={{ color: 'var(--admin-text)' }}>
            <span style={{ marginRight: 12 }}>🏥</span>
            {isManager ? 'My Hospital' : 'Hospital Management'}
          </h2>
          <p className="admin-page-subtitle" style={{ color: 'var(--admin-text-muted)' }}>
            {isManager ? 'Manage facility details and clinical settings' : `${total} total facilities registered`}
          </p>
        </div>
      </div>

      <ListToolbar
        className="hosp-list-toolbar"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search hospital by ID, name, phone, branch, email..."
        onRefresh={fetchHospitals}
        refreshing={refreshing || loading}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters(p => !p)}
        hasActiveFilters={Boolean(divisionId || districtId || upazilaId || unionId || hospitalIdFilter || statusFilter !== '' || verificationStatus || fromDate || toDate)}
        onClearFilters={clearFilters}
        activeFilters={[
          divisionId && { key: 'division', label: `Division: ${divisions.find(d => String(d.id) === String(divisionId))?.name || divisionId}`, onRemove: () => handleDivisionChange('') },
          districtId && { key: 'district', label: `District: ${districts.find(d => String(d.id) === String(districtId))?.name || districtId}`, onRemove: () => handleDistrictChange('') },
          upazilaId && { key: 'upazila', label: `Upazila: ${upazilas.find(u => String(u.id) === String(upazilaId))?.name || upazilaId}`, onRemove: () => handleUpazilaChange('') },
          unionId && { key: 'union', label: `Union: ${unions.find(u => String(u.id) === String(unionId))?.name || unionId}`, onRemove: () => setUnionId('') },
          hospitalIdFilter && { key: 'hospital', label: `Facility: ${hospitalsOptions.find(h => String(h.id) === String(hospitalIdFilter))?.name || hospitalIdFilter}`, onRemove: () => setHospitalIdFilter('') },
          statusFilter !== '' && { key: 'status', label: `Status: ${statusFilter === 'active' ? 'Active' : 'Inactive'}`, onRemove: () => setStatusFilter('') },
          verificationStatus && { key: 'verification', label: `Verification: ${verificationStatus}`, onRemove: () => setVerificationStatus('') },
          fromDate && { key: 'fromDate', label: `Registered From: ${fromDate}`, onRemove: () => setFromDate('') },
          toDate && { key: 'toDate', label: `Registered To: ${toDate}`, onRemove: () => setToDate('') },
        ].filter(Boolean)}
        actions={
          isAdmin && (
            <Link to="/admin/hospitals/create" className="admin-btn admin-btn-primary hosp-add-btn" style={{ height: 38, display: 'inline-flex', alignItems: 'center' }}>
              + Add New Hospital
            </Link>
          )
        }
      >
        <SearchableSelect label="Division" placeholder="All Divisions" options={divisions} value={divisionId} onChange={handleDivisionChange} />
        <SearchableSelect label="District" placeholder="All Districts" options={districts} value={districtId} onChange={handleDistrictChange} disabled={!divisionId} />
        <SearchableSelect label="Upazila" placeholder="All Upazilas" options={upazilas} value={upazilaId} onChange={handleUpazilaChange} disabled={!districtId} />
        <SearchableSelect label="Union" placeholder="All Unions" options={unions} value={unionId} onChange={setUnionId} disabled={!upazilaId} />
        {!isManager && (
          <SearchableSelect className="hosp-filter-full" label="Hospital / Clinic" placeholder="All Facilities" options={hospitalsOptions} value={hospitalIdFilter} onChange={setHospitalIdFilter} />
        )}
        <div className="hosp-filter-field hosp-filter-full" style={{ flex: '1 1 140px', minWidth: 120 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</label>
          <select className="status-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: '100%', height: 42, background: 'var(--admin-card-bg)', border: '1px solid var(--admin-border)', color: 'var(--admin-text)', borderRadius: 10, padding: '0 14px', fontSize: 13, fontWeight: 500, boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)' }}>
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <div className="hosp-filter-field" style={{ flex: '1 1 140px', minWidth: 135 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>From Date</label>
          <input
            type="date"
            className="status-select"
            value={fromDate}
            onChange={e => setFromDate(e.target.value)}
            style={{ width: '100%', height: 42, background: 'var(--admin-card-bg)', border: '1px solid var(--admin-border)', color: 'var(--admin-text)', borderRadius: 10, padding: '0 12px', fontSize: 12.5, fontWeight: 500 }}
          />
        </div>
        <div className="hosp-filter-field" style={{ flex: '1 1 140px', minWidth: 135 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>To Date</label>
          <input
            type="date"
            className="status-select"
            value={toDate}
            onChange={e => setToDate(e.target.value)}
            style={{ width: '100%', height: 42, background: 'var(--admin-card-bg)', border: '1px solid var(--admin-border)', color: 'var(--admin-text)', borderRadius: 10, padding: '0 12px', fontSize: 12.5, fontWeight: 500 }}
          />
        </div>
      </ListToolbar>

      <div className="admin-card hosp-list-card">
        <div
          className="admin-card-header hosp-card-header"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            padding: '14px 20px',
          }}
        >
          <div className="hosp-card-header-left" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div className="hosp-title-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <h3 className="admin-card-title" style={{ margin: 0 }}>
                {isManager ? 'My Facility' : 'All Registered Hospitals'}
              </h3>
              <span className="hosp-count-pill-mobile">
                {total} Facilities
              </span>
            </div>
            {!isManager && (
              <div className="hosp-verif-tabs" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'var(--admin-bg, #F1F5F9)', padding: '3px 4px', borderRadius: 8, border: '1px solid var(--admin-border, #E2E8F0)' }}>
                {[
                  { key: '', label: 'All' },
                  { key: 'submitted', label: '⏳ In Review' },
                  { key: 'approved', label: '✓ Approved' },
                  { key: 'draft', label: 'Draft' },
                ].map(tab => (
                  <button
                    key={tab.key}
                    type="button"
                    className="hosp-verif-tab"
                    onClick={() => setVerificationStatus(tab.key)}
                    style={{
                      border: 'none',
                      background: verificationStatus === tab.key ? 'var(--admin-card-bg, #FFFFFF)' : 'transparent',
                      color: verificationStatus === tab.key ? '#00A88C' : 'var(--admin-text-muted, #64748B)',
                      fontWeight: verificationStatus === tab.key ? 700 : 600,
                      fontSize: 11.5,
                      padding: '3px 10px',
                      borderRadius: 6,
                      cursor: 'pointer',
                      boxShadow: verificationStatus === tab.key ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                      transition: 'all 0.15s ease',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="hosp-card-header-right" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {selectedIds.length > 0 && (
              <div
                className="hosp-bulk-bar"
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
              const unreadHosps = (hospitals || []).filter(h => 
                (h.verification_status === 'submitted' || h.verification_status === 'in_review') && 
                !isSeen(h.id, h.public_id)
              )
              if (unreadHosps.length === 0) return null
              return (
                <button
                  type="button"
                  onClick={() => unreadHosps.forEach(h => markSeen(h.id, h.public_id))}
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
                  title="এই তালিকার সকল নতুন হাসপাতাল আবেদন দেখা হয়েছে চিহ্নিত করুন"
                >
                  ✓ সব দেখা হয়েছে ({unreadHosps.length})
                </button>
              )
            })()}
            <div
              className="hosp-count-pill-desktop"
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
              <strong style={{ color: 'var(--admin-text, #0F172A)' }}>{total}</strong> Facilities Found
            </div>
          </div>
        </div>

        {(loading && hospitals.length === 0) ? (
          <TableSkeleton rowCount={8} columnWidths={['44px', '32%', '22%', '24%', '12%', '100px']} headers={['', 'Facility Name', 'Contact Details', 'Verification & Docs', 'Account Status', 'Actions']} />
        ) : total === 0 ? (
          <EmptyState hasFilters={Boolean(divisionId || districtId || upazilaId || unionId || hospitalIdFilter || statusFilter || verificationStatus || fromDate || toDate || search)} searchQuery={search} onClearFilters={clearFilters} onClearSearch={() => setSearch('')} icon="🏥" title="No hospitals found" description="Try changing your search keywords or reset active filters." primaryAction={isAdmin ? { label: '+ Add New Hospital', to: '/admin/hospitals/create' } : undefined} />
        ) : (
          <>
          {/* Mobile Card List (≤ 640px) */}
          <div className="hosp-mobile-list">
            <div className="hosp-mobile-selectbar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <TableCheckbox
                  checked={isAllSelected}
                  indeterminate={isSomeSelected && !isAllSelected}
                  onChange={toggleSelectAll}
                  title={isAllSelected ? 'Deselect all' : 'Select all on this page'}
                />
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--admin-text-muted)' }}>
                  Select all on page
                </span>
              </div>
              <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--admin-text-muted)' }}>
                Page {currentPage}
              </span>
            </div>

            {paginatedData.map(h => {
              const isSelected = selectedIds.includes(h.id)
              const status = h.verification_status || (h.is_active ? 'approved' : ((h.license_document || h.trade_license_document) ? 'submitted' : 'draft'))
              const isApproved = status === 'approved'
              const isRevision = status === 'revision_requested'
              const isResubmitted = (status === 'submitted' || status === 'in_review') && Boolean(h.verification_notes)
              const isInReview = status === 'submitted' || status === 'in_review'
              const hasDghs = Boolean(h.license_document)
              const hasTrade = Boolean(h.trade_license_document)
              const mediaSrc = h.photo_url || h.logo_url || h.photo || h.hospital_logo
              const badgeConfig = isApproved
                ? { bg: 'rgba(16, 185, 129, 0.12)', color: '#059669', border: 'rgba(16, 185, 129, 0.25)', icon: '✓', text: 'অনুমোদিত' }
                : isResubmitted
                ? { bg: 'rgba(37, 99, 235, 0.12)', color: '#2563EB', border: 'rgba(37, 99, 235, 0.25)', icon: '📩', text: 'পুনঃজমা' }
                : isInReview
                ? { bg: 'rgba(245, 158, 11, 0.12)', color: '#D97706', border: 'rgba(245, 158, 11, 0.25)', icon: '⏳', text: 'অপেক্ষমাণ' }
                : isRevision
                ? { bg: 'rgba(239, 68, 68, 0.12)', color: '#DC2626', border: 'rgba(239, 68, 68, 0.25)', icon: '⚠', text: 'সংশোধন' }
                : { bg: 'rgba(100, 116, 139, 0.1)', color: '#64748B', border: 'rgba(100, 116, 139, 0.2)', icon: '○', text: 'Draft' }
              const locStr = [h.upazila?.name, h.district?.name].filter(Boolean).join(', ')

              return (
                <div
                  key={h.id}
                  className="hosp-mobile-item"
                  style={isSelected ? { background: 'rgba(16, 185, 129, 0.06)', borderColor: 'rgba(16, 185, 129, 0.35)' } : undefined}
                >
                  <div className="hosp-mobile-top">
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, minWidth: 0, flex: 1 }}>
                      <div style={{ paddingTop: 2 }}>
                        <TableCheckbox
                          checked={isSelected}
                          onChange={() => toggleSelectOne(h.id)}
                          title="Select row"
                        />
                      </div>
                      <div
                        className="hosp-mobile-avatar"
                        onClick={() => { markSeen(h.id, h.public_id); navigate(`/admin/hospitals/view/${h.id}`) }}
                      >
                        {mediaSrc ? (
                          <img
                            src={getMediaUrl(mediaSrc)}
                            alt={h.name || 'H'}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => {
                              e.target.style.display = 'none'
                              if (e.target.nextElementSibling) e.target.nextElementSibling.style.display = 'flex'
                            }}
                          />
                        ) : null}
                        <span style={{ fontSize: 20, display: mediaSrc ? 'none' : 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' }}>🏥</span>
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          {(h.verification_status === 'submitted' || h.verification_status === 'in_review') && !isSeen(h.id, h.public_id) && (
                            <span onClick={() => markSeen(h.id, h.public_id)} style={{ cursor: 'pointer', display: 'inline-flex', flexShrink: 0 }}>
                              <PulseLight size={6} />
                            </span>
                          )}
                          <div
                            className="hosp-mobile-name"
                            onClick={() => { markSeen(h.id, h.public_id); navigate(`/admin/hospitals/view/${h.id}`) }}
                          >
                            {h.name}
                          </div>
                        </div>
                        <div style={{ marginTop: 2, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <CompactUlid value={h.public_id || h.id} />
                          {(h.top_10_hospital === 'yes' || h.top_10_hospital === true) && (
                            <span style={{ fontSize: 9.5, fontWeight: 800, color: '#92400E', background: 'rgba(254, 243, 199, 0.5)', padding: '1px 6px', borderRadius: 4, border: '1px solid rgba(146, 64, 14, 0.2)' }}>
                              ⭐ TOP 10
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span
                      className="hosp-verif-pill"
                      style={{ background: badgeConfig.bg, color: badgeConfig.color, borderColor: badgeConfig.border }}
                    >
                      <span>{badgeConfig.icon}</span>
                      <span>{badgeConfig.text}</span>
                    </span>
                  </div>

                  <div className="hosp-mobile-chips">
                    {h.phone && <span className="hosp-chip">📞 {h.phone}</span>}
                    {h.email && <span className="hosp-chip">✉️ {h.email}</span>}
                    {locStr && <span className="hosp-chip">📍 {locStr}</span>}
                    {hasDghs ? (
                      <a href={getMediaUrl(h.license_document)} target="_blank" rel="noopener noreferrer" className="hosp-chip hosp-chip-teal">
                        <FileText size={10} /> DGHS ✓
                      </a>
                    ) : (
                      <span className="hosp-chip" style={{ opacity: 0.7 }}>DGHS —</span>
                    )}
                    {hasTrade ? (
                      <a href={getMediaUrl(h.trade_license_document)} target="_blank" rel="noopener noreferrer" className="hosp-chip hosp-chip-blue">
                        <Building2 size={10} /> Trade Lic ✓
                      </a>
                    ) : (
                      <span className="hosp-chip" style={{ opacity: 0.7 }}>Trade —</span>
                    )}
                  </div>

                  <div className="hosp-mobile-footer">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {isAdmin ? (
                        <div
                          onClick={() => handleToggleStatus(h)}
                          style={{
                            width: 36, height: 20, borderRadius: 10, padding: 2, cursor: 'pointer',
                            background: h.is_active ? '#10B981' : '#CBD5E1',
                            display: 'flex', transition: '0.2s',
                            justifyContent: h.is_active ? 'flex-end' : 'flex-start'
                          }}
                        >
                          <div style={{ width: 16, height: 16, borderRadius: '50%', background: 'white', boxShadow: '0 1px 2px rgba(0,0,0,0.15)' }} />
                        </div>
                      ) : (
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: h.is_active ? '#10B981' : '#CBD5E1' }} />
                      )}
                      <span style={{ fontSize: 11, fontWeight: 800, color: h.is_active ? '#10B981' : 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
                        {h.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div className="hosp-mobile-actions">
                      <button
                        className="admin-action-btn admin-action-btn-view"
                        onClick={() => { markSeen(h.id, h.public_id); navigate(`/admin/hospitals/view/${h.id}`) }}
                        title="View Detail"
                      >
                        <img src="/icons/view.png" alt="View" />
                      </button>
                      {safeHttpUrl(h.url) && (
                        <a
                          href={safeHttpUrl(h.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="admin-action-btn"
                          style={{ background: 'rgba(14, 165, 233, 0.1)', color: '#0284C7', border: '1px solid rgba(14, 165, 233, 0.25)', textDecoration: 'none', fontSize: 14 }}
                          title="Visit Website"
                        >
                          🌐
                        </a>
                      )}
                      <button
                        className="admin-action-btn admin-action-btn-edit"
                        onClick={() => { markSeen(h.id, h.public_id); navigate(`/admin/hospitals/edit/${h.id}`) }}
                        title="Edit Hospital"
                      >
                        <img src="/icons/edit.png" alt="Edit" />
                      </button>
                      {isAdmin && (
                        <button
                          className="admin-action-btn admin-action-btn-delete"
                          onClick={() => setDeleteTarget(h)}
                          title="Delete Hospital"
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

          <div className="admin-table-wrapper hosp-desktop-table">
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
                  <th style={{ paddingLeft: 16, color: 'var(--admin-text-muted)' }}>Facility Name</th>
                  <th style={{ color: 'var(--admin-text-muted)' }}>Contact Details</th>
                  <th style={{ color: 'var(--admin-text-muted)' }}>Verification & Docs</th>
                  <th style={{ color: 'var(--admin-text-muted)' }}>Account Status</th>
                  <th style={{ textAlign: 'right', paddingRight: 24, color: 'var(--admin-text-muted)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedData.map(h => {
                  const isSelected = selectedIds.includes(h.id)
                  return (
                  <tr
                    key={h.id}
                    style={{
                      background: isSelected ? 'rgba(16, 185, 129, 0.06)' : undefined,
                      transition: 'background 0.15s'
                    }}
                  >
                    <td style={{ width: 44, textAlign: 'center', paddingLeft: 16 }} onClick={e => e.stopPropagation()}>
                      <TableCheckbox
                        checked={isSelected}
                        onChange={() => toggleSelectOne(h.id)}
                        title="Select row"
                      />
                    </td>
                    <td style={{ paddingLeft: 16 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <Link to={`/admin/hospitals/view/${h.id}`} style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                          {h.photo_url || h.logo_url || h.photo || h.hospital_logo ? (
                            <img
                              src={getMediaUrl(h.photo_url || h.logo_url || h.photo || h.hospital_logo)}
                              alt={h.name || 'H'}
                              style={{ width: 44, height: 44, borderRadius: 12, objectFit: 'cover', border: '1px solid var(--admin-border)' }}
                              onError={(e) => {
                                e.target.style.display = 'none';
                                if (e.target.nextElementSibling) e.target.nextElementSibling.style.display = 'flex';
                              }}
                            />
                          ) : null}
                          <div
                            style={{
                              width: 44,
                              height: 44,
                              borderRadius: 12,
                              background: 'rgba(0,0,0,0.02)',
                              display: (h.photo_url || h.logo_url || h.photo || h.hospital_logo) ? 'none' : 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 20,
                              border: '1px solid var(--admin-border)'
                            }}
                          >
                            🏥
                          </div>
                        </Link>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {(h.verification_status === 'submitted' || h.verification_status === 'in_review') && !isSeen(h.id, h.public_id) && (
                              <span
                                onClick={(e) => {
                                  e.stopPropagation()
                                  markSeen(h.id, h.public_id)
                                }}
                                style={{ cursor: 'pointer', display: 'inline-flex' }}
                                title="নতুন হাসপাতাল আবেদন (ক্লিক করে দেখা হয়েছে চিহ্নিত করুন)"
                              >
                                <PulseLight size={6.5} />
                              </span>
                            )}
                            <Link 
                              to={`/admin/hospitals/view/${h.id}`} 
                              onClick={() => markSeen(h.id, h.public_id)}
                              style={{ textDecoration: 'none', fontWeight: 700, color: 'var(--admin-text)', display: 'inline-block' }}
                              onMouseEnter={(e) => e.currentTarget.style.color = 'var(--admin-primary, #00A88C)'}
                              onMouseLeave={(e) => e.currentTarget.style.color = 'var(--admin-text)'}
                            >
                              {h.name}
                            </Link>
                          </div>
                          <div onClick={(e) => e.stopPropagation()} style={{ marginTop: 2 }}>
                            <CompactUlid value={h.public_id || h.id} />
                          </div>
                          {(h.top_10_hospital === 'yes' || h.top_10_hospital === true) && (
                            <span style={{ fontSize: 10, fontWeight: 800, color: '#92400E', background: 'rgba(254, 243, 199, 0.2)', padding: '2px 8px', borderRadius: 6, display: 'inline-block', marginTop: 4, border: '1px solid rgba(146, 64, 14, 0.2)' }}>
                              ⭐ TOP 10
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--admin-text)', fontSize: 13 }}>📞 {h.phone || 'N/A'}</div>
                      <div style={{ fontSize: 11, color: 'var(--admin-text-muted)' }}>✉️ {h.email || 'N/A'}</div>
                    </td>
                    <td>
                      {(() => {
                        const status = h.verification_status || (h.is_active ? 'approved' : ((h.license_document || h.trade_license_document) ? 'submitted' : 'draft'))
                        const isApproved = status === 'approved'
                        const isRevision = status === 'revision_requested'
                        const isResubmitted = (status === 'submitted' || status === 'in_review') && Boolean(h.verification_notes)
                        const isInReview = status === 'submitted' || status === 'in_review'
                        const hasDghs = Boolean(h.license_document)
                        const hasTrade = Boolean(h.trade_license_document)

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
                              {hasDghs ? (
                                <a
                                  href={getMediaUrl(h.license_document)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  title="DGHS লাইসেন্স সনদ দেখুন (নতুন ট্যাবে খুলুন)"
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
                                  <span>DGHS ✓</span>
                                  <ExternalLink size={9} style={{ opacity: 0.7 }} />
                                </a>
                              ) : (
                                <span
                                  title="DGHS সনদ জমা দেওয়া হয়নি"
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
                                  <span>DGHS —</span>
                                </span>
                              )}

                              {hasTrade ? (
                                <a
                                  href={getMediaUrl(h.trade_license_document)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  title="ট্রেড লাইসেন্স দেখুন (নতুন ট্যাবে খুলুন)"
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
                                  <Building2 size={10} />
                                  <span>Trade Lic ✓</span>
                                  <ExternalLink size={9} style={{ opacity: 0.7 }} />
                                </a>
                              ) : (
                                <span
                                  title="ট্রেড লাইসেন্স জমা দেওয়া হয়নি"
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
                                  <span>Trade —</span>
                                </span>
                              )}
                            </div>
                          </div>
                        )
                      })()}
                    </td>
                    <td>
                      {isAdmin ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div
                            onClick={() => handleToggleStatus(h)}
                            style={{
                              width: 44, height: 24, borderRadius: 12, padding: 2, cursor: 'pointer',
                              background: h.is_active ? '#10B981' : '#CBD5E1',
                              display: 'flex', transition: '0.2s',
                              justifyContent: h.is_active ? 'flex-end' : 'flex-start'
                            }}
                          >
                            <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
                          </div>
                          <span style={{ fontSize: 11, fontWeight: 800, color: h.is_active ? '#10B981' : 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
                            {h.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      ) : (
                        <span style={{
                          fontSize: 10, fontWeight: 800, padding: '4px 10px', borderRadius: 8,
                          background: h.is_active ? 'rgba(16, 185, 129, 0.1)' : 'rgba(0,0,0,0.05)',
                          color: h.is_active ? '#10B981' : 'var(--admin-text-muted)',
                          textTransform: 'uppercase'
                        }}>
                          {h.is_active ? 'Active' : 'Inactive'}
                        </span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right', paddingRight: 24 }}>
                      <div className="admin-actions" style={{ justifyContent: 'flex-end' }}>
                        <button className="admin-action-btn admin-action-btn-view" onClick={() => { markSeen(h.id, h.public_id); navigate(`/admin/hospitals/view/${h.id}`); }} title="View Detail">
                          <img src="/icons/view.png" alt="View" />
                        </button>
                        {safeHttpUrl(h.url) && (
                          <a href={safeHttpUrl(h.url)} target="_blank" rel="noopener noreferrer" className="admin-btn admin-btn-outline admin-btn-sm" style={{ padding: '6px 10px', fontSize: 12 }}>
                            🌐 Site
                          </a>
                        )}
                        <button className="admin-action-btn admin-action-btn-edit" onClick={() => { markSeen(h.id, h.public_id); navigate(`/admin/hospitals/edit/${h.id}`); }} title="Edit Hospital">
                          <img src="/icons/edit.png" alt="Edit" />
                        </button>
                        {isAdmin && (
                          <button className="admin-action-btn admin-action-btn-delete" onClick={() => setDeleteTarget(h)} title="Delete Hospital">
                            <img src="/icons/delete.png" alt="Delete" />
                          </button>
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
      </div>

      <TableFooter
        total={total}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        perPage={perPage}
        setPerPage={setPerPage}
      />

      <DeleteModal
        show={!!deleteTarget}
        title="Delete Hospital"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />

      <DeleteModal
        show={showBulkDeleteModal}
        title="Bulk Delete Hospitals"
        message={`Are you sure you want to delete ${selectedIds.length} selected facility/hospital(s)? All associated doctor and chamber relationships will be affected. This action cannot be undone.`}
        onConfirm={handleBulkDelete}
        onCancel={() => setShowBulkDeleteModal(false)}
        loading={bulkDeleting}
      />

      <style dangerouslySetInnerHTML={{
        __html: `
        .admin-container { animation: fadeIn 0.4s ease-out; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

        .hosp-mobile-list,
        .hosp-count-pill-mobile {
          display: none !important;
        }
        .hosp-verif-tabs::-webkit-scrollbar {
          display: none;
        }

        @media (max-width: 640px) {
          .hosp-list-toolbar .list-toolbar-primary {
            gap: 8px !important;
          }
          .hosp-list-toolbar .list-toolbar-actions {
            width: 100% !important;
            margin-left: 0 !important;
            flex-wrap: nowrap !important;
            gap: 6px !important;
          }
          .hosp-list-toolbar .list-toolbar-filter-btn {
            height: 36px !important;
            padding: 0 10px !important;
            font-size: 12.5px !important;
            gap: 5px !important;
            flex-shrink: 0 !important;
            white-space: nowrap !important;
          }
          .hosp-list-toolbar .list-toolbar-refresh-btn {
            width: 36px !important;
            height: 36px !important;
            padding: 0 !important;
            justify-content: center !important;
            flex-shrink: 0 !important;
          }
          .hosp-list-toolbar .hosp-add-btn {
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
          .hosp-list-toolbar .list-toolbar-filters-panel {
            margin-top: 10px !important;
            padding: 10px !important;
            border-top: none !important;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
            border-radius: 10px;
          }
          .hosp-list-toolbar .list-toolbar-filters-grid {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 9px 8px !important;
            align-items: end !important;
          }
          .hosp-list-toolbar .searchable-select-container,
          .hosp-list-toolbar .hosp-filter-field {
            min-width: 0 !important;
            width: 100% !important;
            flex: none !important;
          }
          .hosp-list-toolbar .hosp-filter-full {
            grid-column: 1 / -1 !important;
          }
          .hosp-list-toolbar .searchable-select-container label,
          .hosp-list-toolbar .hosp-filter-field label {
            font-size: 10px !important;
            font-weight: 700 !important;
            letter-spacing: 0.04em !important;
            margin-bottom: 4px !important;
          }
          .hosp-list-toolbar .searchable-select-container .status-select,
          .hosp-list-toolbar .hosp-filter-field .status-select {
            height: 36px !important;
            padding: 0 9px !important;
            border-radius: 8px !important;
            font-size: 12px !important;
            box-sizing: border-box !important;
            width: 100% !important;
          }
          .hosp-list-toolbar .hosp-filter-field input[type="date"] {
            padding: 0 7px !important;
            font-size: 11.5px !important;
          }
          .hosp-list-toolbar .searchable-select-dropdown {
            border-radius: 10px !important;
          }
          .hosp-list-toolbar .list-toolbar-active-chips {
            gap: 5px !important;
          }
          .hosp-list-toolbar .list-toolbar-active-chips > span:first-child {
            width: 100%;
            margin-bottom: 2px;
          }
          .hosp-list-card {
            border-radius: 14px !important;
            overflow: hidden;
          }
          .hosp-card-header {
            padding: 12px 14px !important;
            gap: 10px !important;
            flex-direction: column !important;
            align-items: stretch !important;
          }
          .hosp-card-header-left {
            width: 100%;
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 10px !important;
          }
          .hosp-title-row {
            width: 100%;
          }
          .hosp-count-pill-mobile {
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
          .hosp-count-pill-desktop {
            display: none !important;
          }
          .hosp-verif-tabs {
            width: 100%;
            display: flex !important;
            overflow-x: auto;
            scrollbar-width: none;
            -webkit-overflow-scrolling: touch;
          }
          .hosp-verif-tab {
            flex: 1 0 auto;
            text-align: center;
            padding: 6px 10px !important;
          }
          .hosp-card-header-right {
            width: 100%;
            gap: 8px !important;
          }
          .hosp-bulk-bar {
            width: 100%;
            justify-content: space-between;
            flex-wrap: wrap;
            padding: 6px 10px !important;
            border-radius: 12px !important;
          }
          .hosp-desktop-table {
            display: none !important;
          }
          .hosp-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
            background: var(--admin-card-bg, #ffffff);
          }
          .hosp-mobile-selectbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 6px 10px;
            border-radius: 10px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
          }
          .hosp-mobile-item {
            display: flex;
            flex-direction: column;
            gap: 9px;
            padding: 12px;
            border-radius: 12px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
            transition: background 0.15s, border-color 0.15s;
          }
          .hosp-mobile-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
          }
          .hosp-mobile-avatar {
            width: 42px;
            height: 42px;
            min-width: 42px;
            border-radius: 10px;
            overflow: hidden;
            background: rgba(16, 185, 129, 0.08);
            border: 1px solid rgba(16, 185, 129, 0.2);
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            cursor: pointer;
          }
          .hosp-mobile-name {
            font-size: 14px;
            font-weight: 800;
            color: var(--admin-text, #0f172a);
            line-height: 1.25;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            cursor: pointer;
          }
          .hosp-verif-pill {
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
          .hosp-mobile-chips {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 5px;
          }
          .hosp-chip {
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
          .hosp-chip-teal {
            background: rgba(0, 168, 140, 0.1);
            color: #00A88C;
            border-color: rgba(0, 168, 140, 0.25);
            font-weight: 700;
          }
          .hosp-chip-blue {
            background: rgba(59, 130, 246, 0.1);
            color: #2563EB;
            border-color: rgba(59, 130, 246, 0.25);
            font-weight: 700;
          }
          .hosp-mobile-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding-top: 8px;
            border-top: 1px dashed var(--admin-border, #e2e8f0);
          }
          .hosp-mobile-actions {
            display: flex;
            align-items: center;
            gap: 6px;
          }
          .hosp-mobile-actions .admin-action-btn {
            width: 34px !important;
            height: 34px !important;
            border-radius: 9px !important;
          }
        }
        @media (max-width: 380px) {
          .hosp-list-toolbar .list-toolbar-filter-btn {
            padding: 0 8px !important;
            font-size: 12px !important;
            gap: 4px !important;
          }
          .hosp-list-toolbar .hosp-add-btn {
            padding: 0 8px !important;
            font-size: 12px !important;
          }
        }
      `}} />
    </div>
  )
}
