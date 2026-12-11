import { useState, useRef, useMemo, useEffect } from 'react'
import { Filter, ChevronDown, ChevronUp } from 'lucide-react'
import { getMediaUrl } from '../../../utils/mediaUtils'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import { useDebounce } from '../../../hooks/useDebounce'
import useTableUrlFilters from '../../../hooks/useTableUrlFilters'
import { useAdminPatients, useAdminPatientLookups, useAdminPatientMutations } from '../../../features/patients/useAdminPatients'
import DeleteModal from '../../../components/admin/DeleteModal'
import ListToolbar from '../../../components/admin/ListToolbar'
import { TableSkeleton } from '../../../components/common/Skeletons'
import EmptyState from '../../../components/common/EmptyState'
import CompactUlid from '../../../components/common/CompactUlid'
import TableFooter from '../../../components/admin/TableFooter'
import { getErrorMessage } from '../../../utils/errorHelper'
import toast from 'react-hot-toast'

// Custom Searchable Dropdown Component (Premium Select)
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

function SearchableSelect({ label, options, value, onChange, placeholder, disabled = false }) {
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
    <div className="searchable-select-container" ref={dropdownRef} style={{ position: 'relative', flex: '1 1 180px', opacity: disabled ? 0.6 : 1 }}>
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
        <div style={{ 
          position: 'absolute', top: '100%', left: 0, right: 0,
          background: 'var(--admin-card-bg)', border: '1px solid var(--admin-border)', borderRadius: 12, marginTop: 6,
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2)', overflow: 'hidden', zIndex: 1000
        }}>
          <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--admin-border)', background: 'rgba(0,0,0,0.02)' }}>
            <input 
              type="text" 
              autoFocus
              placeholder="Search..." 
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--admin-border)', outline: 'none', fontSize: 13, background: 'var(--admin-card-bg)', color: 'var(--admin-text)' }}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div style={{ maxHeight: 200, overflowY: 'auto' }}>
            {filteredOptions.length === 0 ? (
              <div style={{ padding: '16px', textAlign: 'center', color: 'var(--admin-text-muted)', fontSize: 12 }}>No matches</div>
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
                  onMouseEnter={(e) => e.target.style.background = 'rgba(0,0,0,0.03)'}
                  onMouseLeave={(e) => e.target.style.background = value.toString() === opt.id.toString() ? 'rgba(99, 102, 241, 0.1)' : 'transparent'}
                  onClick={() => {
                    onChange(opt.id.toString())
                    setIsOpen(false)
                    setSearch('')
                  }}
                >
                  <div style={{ fontWeight: 600 }}>{opt.name}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function calculateAge(dobString) {
  if (!dobString || dobString === '1900-01-01' || dobString === '0000-00-00') return null
  const dob = new Date(dobString)
  if (isNaN(dob.getTime())) return null
  const today = new Date()
  let age = today.getFullYear() - dob.getFullYear()
  const m = today.getMonth() - dob.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--
  }
  return age >= 1 && age <= 120 ? age : null
}

export default function PatientListPage() {
  const { isAdmin, isManager } = useAuth()
  const navigate = useNavigate()
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false)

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
    hasActiveFilters
  } = useTableUrlFilters({
    initialFilters: {
      dateFrom: '',
      dateTo: '',
      bloodGroupFilter: '',
      genderFilter: '',
      divisionId: '',
      districtId: '',
      upazilaId: '',
      unionId: '',
    },
    aliases: {
      dateFrom: ['date_from'],
      dateTo: ['date_to'],
      bloodGroupFilter: ['blood_group', 'bloodGroup'],
      genderFilter: ['gender'],
      divisionId: ['division_id'],
      districtId: ['district_id'],
      upazilaId: ['upazila_id'],
      unionId: ['union_id']
    },
    storageKey: 'admin_patients_filters'
  })

  const {
    dateFrom,
    dateTo,
    bloodGroupFilter,
    genderFilter,
    divisionId,
    districtId,
    upazilaId,
    unionId,
  } = filters

  const setDateFrom = (val) => setFilter('dateFrom', val)
  const setDateTo = (val) => setFilter('dateTo', val)
  const setBloodGroupFilter = (val) => setFilter('bloodGroupFilter', val)
  const setGenderFilter = (val) => setFilter('genderFilter', val)
  const setDivisionId = (val) => setFilter('divisionId', val)
  const setDistrictId = (val) => setFilter('districtId', val)
  const setUpazilaId = (val) => setFilter('upazilaId', val)
  const setUnionId = (val) => setFilter('unionId', val)

  const [showFilters, setShowFilters] = useState(Boolean(
    dateFrom || dateTo || bloodGroupFilter || genderFilter || divisionId || districtId || upazilaId || unionId
  ))

  const hasFilters = hasActiveFilters

  // Cached cascading location lookups
  const { divisions, districts, upazilas, unions } = useAdminPatientLookups({
    divisionId,
    districtId,
    upazilaId,
  })

  // Memoized server filters for TanStack Query (true server-side pagination + search)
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
    if (bloodGroupFilter) params.blood_group = bloodGroupFilter
    if (genderFilter) params.gender = genderFilter
    if (dateFrom) params.date_from = dateFrom
    if (dateTo) params.date_to = dateTo
    return params
  }, [currentPage, perPage, debouncedSearch, divisionId, districtId, upazilaId, unionId, bloodGroupFilter, genderFilter, dateFrom, dateTo])

  // Enterprise TanStack Query Hooks
  const { patients, total, isLoading: loading, isFetching: refreshing, refetch: fetchPatients } = useAdminPatients(serverFilters)
  const {
    deletePatient,
    isDeleting: deleting,
    bulkDeletePatients,
    isBulkDeleting: bulkDeleting,
  } = useAdminPatientMutations()

  const clearFilters = () => {
    resetFilters()
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await deletePatient(deleteTarget.id)
      toast.success('Patient deleted successfully.')
      setSelectedIds(prev => prev.filter(id => id !== deleteTarget.id))
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete patient.'))
    } finally {
      setDeleteTarget(null)
    }
  }

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return
    try {
      const res = await bulkDeletePatients(selectedIds)
      toast.success(res.data?.message || `Successfully deleted ${selectedIds.length} patient(s).`)
      setSelectedIds([])
      setShowBulkDeleteModal(false)
    } catch (err) {
      console.error('Failed to delete selected patients', err)
      toast.error(err.response?.data?.message || 'Failed to delete selected patients')
    }
  }

  // Server-side filtered & paginated dataset
  const filtered = patients
  const paginatedData = patients

  const isAllSelected = paginatedData.length > 0 && paginatedData.every(p => selectedIds.includes(p.id))
  const isSomeSelected = paginatedData.some(p => selectedIds.includes(p.id))

  const toggleSelectAll = () => {
    if (isAllSelected) {
      const pageIds = paginatedData.map(p => p.id)
      setSelectedIds(prev => prev.filter(id => !pageIds.includes(id)))
    } else {
      const newIds = paginatedData.map(p => p.id).filter(id => !selectedIds.includes(id))
      setSelectedIds(prev => [...prev, ...newIds])
    }
  }

  const toggleSelectOne = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    )
  }

  return (
    <div style={{ animation: 'fadeIn 0.5s ease-out' }}>
      <div className="admin-page-header">
        <div>
          <h2 className="admin-page-title" style={{ color: 'var(--admin-text)' }}>
            <span style={{ marginRight: 12 }}>👤</span>
            Patient Registry
          </h2>
          <p className="admin-page-subtitle" style={{ color: 'var(--admin-text-muted)' }}>Manage medical accounts and clinical profiles</p>
        </div>
      </div>

      <ListToolbar
        className="pt-list-toolbar"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by ID, patient name, phone, email, blood group, location..."
        onRefresh={fetchPatients}
        refreshing={refreshing || loading}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters(p => !p)}
        hasActiveFilters={hasFilters}
        onClearFilters={clearFilters}
        activeFilters={[
          divisionId && { key: 'division', label: `Division: ${divisions.find(d => String(d.id) === String(divisionId))?.name || divisionId}`, onRemove: () => setDivisionId('') },
          districtId && { key: 'district', label: `District: ${districts.find(d => String(d.id) === String(districtId))?.name || districtId}`, onRemove: () => setDistrictId('') },
          upazilaId && { key: 'upazila', label: `Upazila: ${upazilas.find(u => String(u.id) === String(upazilaId))?.name || upazilaId}`, onRemove: () => setUpazilaId('') },
          unionId && { key: 'union', label: `Union: ${unions.find(u => String(u.id) === String(unionId))?.name || unionId}`, onRemove: () => setUnionId('') },
          bloodGroupFilter && { key: 'blood_group', label: `Blood: ${bloodGroupFilter}`, onRemove: () => setBloodGroupFilter('') },
          genderFilter && { key: 'gender', label: `Gender: ${genderFilter}`, onRemove: () => setGenderFilter('') },
          dateFrom && { key: 'dateFrom', label: `From: ${dateFrom}`, onRemove: () => setDateFrom('') },
          dateTo && { key: 'dateTo', label: `To: ${dateTo}`, onRemove: () => setDateTo('') },
        ].filter(Boolean)}
        actions={
          isAdmin && (
            <Link to="/admin/patients/create" className="admin-btn admin-btn-primary pt-add-btn" style={{ height: 38, display: 'inline-flex', alignItems: 'center' }}>
              + Register New Patient
            </Link>
          )
        }
      >
        <SearchableSelect label="Division" placeholder="All Divisions" options={divisions} value={divisionId} onChange={setDivisionId} />
        <SearchableSelect label="District" placeholder="All Districts" options={districts} value={districtId} onChange={setDistrictId} disabled={!divisionId} />
        <SearchableSelect label="Upazila" placeholder="All Upazilas" options={upazilas} value={upazilaId} onChange={setUpazilaId} disabled={!districtId} />
        <SearchableSelect label="Union" placeholder="All Unions" options={unions} value={unionId} onChange={setUnionId} disabled={!upazilaId} />
        <div className="pt-filter-field" style={{ minWidth: 140, flex: '1 1 140px' }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Blood Group</label>
          <select
            className="status-select"
            value={bloodGroupFilter}
            onChange={e => setBloodGroupFilter(e.target.value)}
            style={{
              width: '100%',
              height: 42,
              padding: '0 12px',
              borderRadius: 10,
              border: '1px solid var(--admin-border)',
              background: 'var(--admin-card-bg)',
              color: bloodGroupFilter ? 'var(--admin-text)' : 'var(--admin-text-muted)',
              fontSize: 13,
              fontWeight: 500,
              cursor: 'pointer',
              outline: 'none'
            }}
          >
            <option value="">All Blood Groups</option>
            {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map(bg => (
              <option key={bg} value={bg}>{bg}</option>
            ))}
          </select>
        </div>
        <div className="pt-filter-field" style={{ minWidth: 130, flex: '1 1 130px' }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Gender</label>
          <select
            className="status-select"
            value={genderFilter}
            onChange={e => setGenderFilter(e.target.value)}
            style={{
              width: '100%',
              height: 42,
              padding: '0 12px',
              borderRadius: 10,
              border: '1px solid var(--admin-border)',
              background: 'var(--admin-card-bg)',
              color: genderFilter ? 'var(--admin-text)' : 'var(--admin-text-muted)',
              fontSize: 13,
              fontWeight: 500,
              cursor: 'pointer',
              outline: 'none'
            }}
          >
            <option value="">All Genders</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div className="pt-filter-field" style={{ minWidth: 140, flex: '1 1 140px' }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Registered From</label>
          <input
            type="date"
            className="status-select"
            value={dateFrom}
            onChange={e => setDateFrom(e.target.value)}
            style={{
              width: '100%',
              height: 42,
              padding: '0 10px',
              borderRadius: 10,
              border: '1px solid var(--admin-border)',
              background: 'var(--admin-card-bg)',
              color: 'var(--admin-text)',
              fontSize: 13,
              outline: 'none'
            }}
          />
        </div>
        <div className="pt-filter-field" style={{ minWidth: 140, flex: '1 1 140px' }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Registered To</label>
          <input
            type="date"
            className="status-select"
            value={dateTo}
            onChange={e => setDateTo(e.target.value)}
            style={{
              width: '100%',
              height: 42,
              padding: '0 10px',
              borderRadius: 10,
              border: '1px solid var(--admin-border)',
              background: 'var(--admin-card-bg)',
              color: 'var(--admin-text)',
              fontSize: 13,
              outline: 'none'
            }}
          />
        </div>
      </ListToolbar>

      <div className="admin-card pt-list-card">
        <div
          className="admin-card-header pt-card-header"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            padding: '14px 20px',
          }}
        >
          <div className="pt-title-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <h3 className="admin-card-title" style={{ margin: 0 }}>Patient Records</h3>
            <span className="pt-count-pill-mobile">
              {loading ? '...' : `${total} Accounts`}
            </span>
          </div>

          <div className="pt-card-header-right" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {selectedIds.length > 0 && (
              <div
                className="pt-bulk-bar"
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
            <div
              className="pt-count-pill-desktop"
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--admin-text-muted, #64748B)',
                background: 'var(--admin-bg, #F8FAFC)',
                padding: '4px 10px',
                borderRadius: 8,
                border: '1px solid var(--admin-border, #E2E8F0)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              {loading ? (
                <span className="skeleton-box" style={{ width: 22, height: 14, borderRadius: 4 }} />
              ) : (
                <strong style={{ color: 'var(--admin-text, #0F172A)' }}>{total}</strong>
              )}
              <span>Accounts Found</span>
            </div>
          </div>
        </div>

        {!loading && total === 0 ? (
          <EmptyState hasFilters={hasFilters} searchQuery={search} onClearFilters={clearFilters} onClearSearch={() => setSearch('')} icon="👤" title="No patients found" description="Try changing your search keywords or clear applied filters." primaryAction={isAdmin ? { label: '+ Register New Patient', to: '/admin/patients/create' } : undefined} />
        ) : (
          <>
          {/* Mobile Patient Cards (≤ 640px) */}
          <div className="pt-mobile-list">
            {isAdmin && (
              <div className="pt-mobile-selectbar">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <TableCheckbox
                    checked={!loading && isAllSelected}
                    indeterminate={!loading && isSomeSelected && !isAllSelected}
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
            )}

            {(loading && patients.length === 0) ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={`pt-mob-skel-${i}`} className="pt-mobile-item">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="skeleton-box" style={{ width: 40, height: 40, borderRadius: '50%' }} />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div className="skeleton-box" style={{ width: '60%', height: 14, borderRadius: 4 }} />
                      <div className="skeleton-box" style={{ width: '40%', height: 11, borderRadius: 4 }} />
                    </div>
                  </div>
                </div>
              ))
            ) : paginatedData.map(patient => {
              const isSelected = selectedIds.includes(patient.id)
              const displayName = patient.name || patient.user?.name || 'Unnamed'
              const displayPhone = patient.phone || patient.mobile || patient.user?.phone || patient.user?.mobile
              const displayEmail = patient.email || patient.user?.email
              const patientAge = calculateAge(patient.date_of_birth || patient.dob || patient.user?.date_of_birth)
              const locStr = [patient.upazila?.name, patient.district?.name, patient.division?.name].filter(Boolean).slice(0, 2).join(', ')

              return (
                <div
                  key={patient.id}
                  className="pt-mobile-item"
                  style={isSelected ? { background: 'rgba(16, 185, 129, 0.06)', borderColor: 'rgba(16, 185, 129, 0.35)' } : undefined}
                >
                  <div className="pt-mobile-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0, flex: 1 }}>
                      {isAdmin && (
                        <TableCheckbox
                          checked={isSelected}
                          onChange={() => toggleSelectOne(patient.id)}
                          title="Select row"
                        />
                      )}
                      <div
                        className="pt-mobile-avatar"
                        onClick={() => navigate(`/admin/patients/view/${patient.id}`)}
                      >
                        {patient.profile_pic || patient.photo ? (
                          <img
                            src={getMediaUrl(patient.profile_pic || patient.photo)}
                            alt={displayName}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => { e.target.style.display = 'none' }}
                          />
                        ) : (
                          displayName.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          className="pt-mobile-name"
                          onClick={() => navigate(`/admin/patients/view/${patient.id}`)}
                        >
                          {displayName}
                        </div>
                        <div style={{ marginTop: 2 }}>
                          <CompactUlid value={patient.public_id || patient.id} />
                        </div>
                      </div>
                    </div>

                    {patient.blood_group && (
                      <span className="pt-blood-pill">🩸 {patient.blood_group}</span>
                    )}
                  </div>

                  <div className="pt-mobile-chips">
                    {displayPhone && (
                      <a href={`tel:${displayPhone}`} className="pt-chip">📞 {displayPhone}</a>
                    )}
                    {patient.gender && (
                      <span className="pt-chip pt-chip-indigo">
                        {patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)}
                      </span>
                    )}
                    {patientAge !== null && (
                      <span className="pt-chip pt-chip-green">{patientAge} Yrs</span>
                    )}
                    {locStr && <span className="pt-chip">📍 {locStr}</span>}
                    {displayEmail && <span className="pt-chip">✉️ {displayEmail}</span>}
                  </div>

                  <div className="pt-mobile-footer">
                    <span style={{ fontSize: 11.5, color: 'var(--admin-text-muted)', fontWeight: 600 }}>
                      Reg: {patient.created_at ? new Date(patient.created_at).toLocaleDateString('en-GB') : '—'}
                    </span>

                    <div className="pt-mobile-actions">
                      <Link
                        to={`/admin/patients/view/${patient.id}`}
                        className="admin-action-btn admin-action-btn-view"
                        title="View patient details"
                      >
                        <img src="/icons/view.png" alt="View" />
                      </Link>
                      {isAdmin && (
                        <Link
                          to={`/admin/patients/edit/${patient.id}`}
                          className="admin-action-btn admin-action-btn-edit"
                          title="Edit patient profile"
                        >
                          <img src="/icons/edit.png" alt="Edit" />
                        </Link>
                      )}
                      {isAdmin && (
                        <button
                          onClick={() => setDeleteTarget(patient)}
                          className="admin-action-btn admin-action-btn-delete"
                          title="Delete patient account"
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

          <div className="admin-table-wrapper pt-desktop-table">
            <table className="admin-table">
              <thead>
                <tr>
                  {isAdmin && (
                    <th style={{ width: 44, textAlign: 'center', paddingLeft: 16 }}>
                      <TableCheckbox
                        checked={!loading && isAllSelected}
                        indeterminate={!loading && isSomeSelected && !isAllSelected}
                        onChange={toggleSelectAll}
                        title={isAllSelected ? 'Deselect all' : 'Select all on this page'}
                      />
                    </th>
                  )}
                  <th style={{ width: '25%', color: 'var(--admin-text-muted)' }}>Patient</th>
                  <th style={{ width: '20%', color: 'var(--admin-text-muted)' }}>Contact Info</th>
                  <th style={{ width: '18%', color: 'var(--admin-text-muted)' }}>Clinical Info</th>
                  <th style={{ width: '21%', color: 'var(--admin-text-muted)' }}>Location Profile</th>
                  <th style={{ width: '16%', color: 'var(--admin-text-muted)' }}>Registered</th>
                  <th style={{ width: isAdmin ? 130 : 80, textAlign: 'right', paddingRight: 24, color: 'var(--admin-text-muted)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(loading && patients.length === 0) ? (
                  Array.from({ length: 8 }).map((_, rIdx) => (
                    <tr key={`patient-skeleton-${rIdx}`}>
                      {isAdmin && (
                        <td style={{ width: 44, textAlign: 'center', paddingLeft: 16 }}>
                          <div className="skeleton-box" style={{ width: 18, height: 18, borderRadius: 5, margin: '0 auto' }} />
                        </td>
                      )}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="skeleton-box" style={{ width: 38, height: 38, borderRadius: '50%', flexShrink: 0 }} />
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1, minWidth: 0 }}>
                            <div className="skeleton-box" style={{ width: `${60 + (rIdx % 3) * 15}%`, height: 14, borderRadius: 4 }} />
                            <div className="skeleton-box" style={{ width: 85, height: 12, borderRadius: 4 }} />
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <div className="skeleton-box" style={{ width: 95, height: 14, borderRadius: 4 }} />
                          <div className="skeleton-box" style={{ width: `${65 + (rIdx % 3) * 12}%`, height: 11, borderRadius: 4 }} />
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div className="skeleton-box" style={{ width: 50, height: 20, borderRadius: 6 }} />
                          <div className="skeleton-box" style={{ width: 55, height: 20, borderRadius: 6 }} />
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <div className="skeleton-box" style={{ width: `${72 + (rIdx % 3) * 10}%`, height: 14, borderRadius: 4 }} />
                          <div className="skeleton-box" style={{ width: `${48 + (rIdx % 2) * 16}%`, height: 11, borderRadius: 4 }} />
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <div className="skeleton-box" style={{ width: 85, height: 14, borderRadius: 4 }} />
                          <div className="skeleton-box" style={{ width: 58, height: 11, borderRadius: 4 }} />
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', paddingRight: 24 }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          <div className="skeleton-box" style={{ width: 28, height: 28, borderRadius: 6 }} />
                          <div className="skeleton-box" style={{ width: 28, height: 28, borderRadius: 6 }} />
                          {isAdmin && <div className="skeleton-box" style={{ width: 28, height: 28, borderRadius: 6 }} />}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : paginatedData.map(patient => {
                  const isSelected = selectedIds.includes(patient.id)
                  const displayName = patient.name || patient.user?.name || 'Unnamed'
                  const displayPhone = patient.phone || patient.mobile || patient.user?.phone || patient.user?.mobile
                  const displayEmail = patient.email || patient.user?.email
                  const patientAge = calculateAge(patient.date_of_birth || patient.dob || patient.user?.date_of_birth)

                  return (
                    <tr
                      key={patient.id}
                      style={{
                        background: isSelected ? 'rgba(16, 185, 129, 0.06)' : undefined,
                        transition: 'background 0.15s'
                      }}
                    >
                      {isAdmin && (
                        <td style={{ width: 44, textAlign: 'center', paddingLeft: 16 }} onClick={e => e.stopPropagation()}>
                          <TableCheckbox
                            checked={isSelected}
                            onChange={() => toggleSelectOne(patient.id)}
                            title="Select row"
                          />
                        </td>
                      )}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(99, 102, 241, 0.1)', color: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, overflow: 'hidden', flexShrink: 0 }}>
                            {patient.profile_pic || patient.photo ? (
                              <img src={getMediaUrl(patient.profile_pic || patient.photo)} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.target.style.display = 'none' }} />
                            ) : (
                              displayName.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--admin-text)', fontSize: 13.5, marginBottom: 2 }}>{displayName}</div>
                            <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                              <CompactUlid value={patient.public_id || patient.id} />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: 13, color: 'var(--admin-text)' }}>{displayPhone || '—'}</div>
                        <div style={{ fontSize: 11, color: 'var(--admin-text-muted)' }}>{displayEmail || ''}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          {patient.blood_group ? (
                            <span style={{ 
                              fontSize: 11, 
                              fontWeight: 700, 
                              padding: '2px 8px', 
                              borderRadius: 6, 
                              background: 'rgba(239, 68, 68, 0.1)', 
                              color: '#EF4444',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 2
                            }}>
                              🩸 {patient.blood_group}
                            </span>
                          ) : null}
                          {patient.gender ? (
                            <span style={{ 
                              fontSize: 11, 
                              fontWeight: 600, 
                              padding: '2px 8px', 
                              borderRadius: 6, 
                              background: 'rgba(99, 102, 241, 0.1)', 
                              color: '#6366f1' 
                            }}>
                              {patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)}
                            </span>
                          ) : null}
                          {patientAge !== null ? (
                            <span style={{
                              fontSize: 11,
                              fontWeight: 600,
                              padding: '2px 8px',
                              borderRadius: 6,
                              background: 'rgba(16, 185, 129, 0.1)',
                              color: '#059669'
                            }}>
                              {patientAge} Yrs
                            </span>
                          ) : null}
                          {!patient.blood_group && !patient.gender && patientAge === null && (
                            <span style={{ fontSize: 13, color: 'var(--admin-text-muted)' }}>—</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--admin-text)' }}>
                          {[patient.division?.name, patient.district?.name].filter(Boolean).join(', ') || (
                            <span style={{ fontSize: 13, color: 'var(--admin-text-muted)' }}>—</span>
                          )}
                        </div>
                        {Boolean(patient.upazila?.name || patient.union?.name) && (
                          <div style={{ fontSize: 11, color: 'var(--admin-text-muted)' }}>
                            {[patient.upazila?.name, patient.union?.name].filter(Boolean).join(', ')}
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontSize: 12, color: 'var(--admin-text)', fontWeight: 500 }}>
                          {patient.created_at ? new Date(patient.created_at).toLocaleDateString('en-GB') : '—'}
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--admin-text-muted)' }}>
                          {patient.created_at ? new Date(patient.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', paddingRight: 24 }}>
                        <div className="admin-actions" style={{ justifyContent: 'flex-end', display: 'inline-flex', gap: 6 }}>
                          <Link
                            to={`/admin/patients/view/${patient.id}`}
                            className="admin-action-btn admin-action-btn-view"
                            title="View patient details"
                          >
                            <img src="/icons/view.png" alt="View" />
                          </Link>
                          {isAdmin && (
                            <Link
                              to={`/admin/patients/edit/${patient.id}`}
                              className="admin-action-btn admin-action-btn-edit"
                              title="Edit patient profile"
                            >
                              <img src="/icons/edit.png" alt="Edit" />
                            </Link>
                          )}
                          {isAdmin && (
                            <button
                              onClick={() => setDeleteTarget(patient)}
                              className="admin-action-btn admin-action-btn-delete"
                              title="Delete patient account"
                            >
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

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .pt-mobile-list,
        .pt-count-pill-mobile {
          display: none !important;
        }

        @media (max-width: 640px) {
          .pt-list-toolbar .list-toolbar-primary {
            gap: 8px !important;
          }
          .pt-list-toolbar .list-toolbar-actions {
            width: 100% !important;
            margin-left: 0 !important;
            flex-wrap: nowrap !important;
            gap: 6px !important;
          }
          .pt-list-toolbar .list-toolbar-filter-btn {
            height: 36px !important;
            padding: 0 10px !important;
            font-size: 12.5px !important;
            gap: 5px !important;
            flex-shrink: 0 !important;
            white-space: nowrap !important;
          }
          .pt-list-toolbar .list-toolbar-refresh-btn {
            width: 36px !important;
            height: 36px !important;
            padding: 0 !important;
            justify-content: center !important;
            flex-shrink: 0 !important;
          }
          .pt-list-toolbar .pt-add-btn {
            flex: 1 1 auto !important;
            min-width: 0 !important;
            height: 36px !important;
            padding: 0 8px !important;
            font-size: 12px !important;
            justify-content: center !important;
            white-space: nowrap !important;
            border-radius: 9px !important;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .pt-list-toolbar .list-toolbar-filters-panel {
            margin-top: 10px !important;
            padding: 10px !important;
            border-top: none !important;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
            border-radius: 10px;
          }
          .pt-list-toolbar .list-toolbar-filters-grid {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 9px 8px !important;
            align-items: end !important;
          }
          .pt-list-toolbar .searchable-select-container,
          .pt-list-toolbar .pt-filter-field {
            min-width: 0 !important;
            width: 100% !important;
            flex: none !important;
          }
          .pt-list-toolbar .searchable-select-container label,
          .pt-list-toolbar .pt-filter-field label {
            font-size: 10px !important;
            font-weight: 700 !important;
            letter-spacing: 0.04em !important;
            margin-bottom: 4px !important;
          }
          .pt-list-toolbar .searchable-select-container .status-select,
          .pt-list-toolbar .pt-filter-field .status-select {
            height: 36px !important;
            padding: 0 9px !important;
            border-radius: 8px !important;
            font-size: 12px !important;
            box-sizing: border-box !important;
            width: 100% !important;
          }
          .pt-list-toolbar .pt-filter-field input[type="date"] {
            padding: 0 7px !important;
            font-size: 11.5px !important;
          }
          .pt-list-toolbar .list-toolbar-active-chips {
            gap: 5px !important;
          }
          .pt-list-toolbar .list-toolbar-active-chips > span:first-child {
            width: 100%;
            margin-bottom: 2px;
          }
          .pt-list-card {
            border-radius: 14px !important;
            overflow: hidden;
          }
          .pt-card-header {
            padding: 12px 14px !important;
            gap: 10px !important;
            flex-direction: column !important;
            align-items: stretch !important;
          }
          .pt-title-row {
            width: 100%;
          }
          .pt-count-pill-mobile {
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
          .pt-count-pill-desktop {
            display: none !important;
          }
          .pt-card-header-right {
            width: 100%;
            gap: 8px !important;
          }
          .pt-bulk-bar {
            width: 100%;
            justify-content: space-between;
            flex-wrap: wrap;
            padding: 6px 10px !important;
            border-radius: 12px !important;
          }
          .pt-desktop-table {
            display: none !important;
          }
          .pt-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
            background: var(--admin-card-bg, #ffffff);
          }
          .pt-mobile-selectbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 6px 10px;
            border-radius: 10px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
          }
          .pt-mobile-item {
            display: flex;
            flex-direction: column;
            gap: 9px;
            padding: 12px;
            border-radius: 12px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
          }
          .pt-mobile-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
          }
          .pt-mobile-avatar {
            width: 40px;
            height: 40px;
            border-radius: 50%;
            background: rgba(99, 102, 241, 0.12);
            color: #6366f1;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 800;
            font-size: 14px;
            overflow: hidden;
            flex-shrink: 0;
            cursor: pointer;
          }
          .pt-mobile-name {
            font-size: 14px;
            font-weight: 800;
            color: var(--admin-text, #0f172a);
            line-height: 1.25;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            cursor: pointer;
          }
          .pt-blood-pill {
            display: inline-flex;
            align-items: center;
            gap: 2px;
            font-size: 11px;
            font-weight: 800;
            padding: 3px 8px;
            border-radius: 999px;
            background: rgba(239, 68, 68, 0.12);
            color: #EF4444;
            border: 1px solid rgba(239, 68, 68, 0.25);
            white-space: nowrap;
            flex-shrink: 0;
          }
          .pt-mobile-chips {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 5px;
          }
          .pt-chip {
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
          .pt-chip-indigo {
            background: rgba(99, 102, 241, 0.1);
            color: #4f46e5;
            border-color: rgba(99, 102, 241, 0.22);
          }
          .pt-chip-green {
            background: rgba(16, 185, 129, 0.1);
            color: #059669;
            border-color: rgba(16, 185, 129, 0.22);
          }
          .pt-mobile-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding-top: 8px;
            border-top: 1px dashed var(--admin-border, #e2e8f0);
          }
          .pt-mobile-actions {
            display: flex;
            align-items: center;
            gap: 6px;
          }
          .pt-mobile-actions .admin-action-btn {
            width: 34px !important;
            height: 34px !important;
            border-radius: 9px !important;
          }
        }
        @media (max-width: 380px) {
          .pt-list-toolbar .list-toolbar-filter-btn {
            padding: 0 8px !important;
            font-size: 12px !important;
            gap: 4px !important;
          }
          .pt-list-toolbar .pt-add-btn {
            padding: 0 7px !important;
            font-size: 11.5px !important;
          }
        }
      `}} />

      <DeleteModal
        show={!!deleteTarget}
        title="Remove Patient"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? All associated clinical records will be removed.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />

      <DeleteModal
        show={showBulkDeleteModal}
        title="Bulk Delete Patients"
        message={`Are you sure you want to delete ${selectedIds.length} selected patient(s)? All associated clinical records will be removed. This action cannot be undone.`}
        onConfirm={handleBulkDelete}
        onCancel={() => setShowBulkDeleteModal(false)}
        loading={bulkDeleting}
      />
    </div>
  )
}
