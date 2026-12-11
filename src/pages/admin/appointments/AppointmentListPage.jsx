import { useState, useMemo, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../../../context/AuthContext'
import { useAdminAppointments, useAdminAppointmentLookups, useAdminAppointmentMutations, useAdminAppointmentStats } from '../../../features/appointments/useAdminAppointments'
import StatusBadge from '../../../components/admin/StatusBadge'
import DeleteModal from '../../../components/admin/DeleteModal'
import ListToolbar from '../../../components/admin/ListToolbar'
import { TableSkeleton } from '../../../components/common/Skeletons'
import EmptyState from '../../../components/common/EmptyState'
import CompactUlid from '../../../components/common/CompactUlid'
import TableFooter from '../../../components/admin/TableFooter'
import { PulseLight } from '../../../components/common/NewItemPulseLight'
import { useSeenTracker } from '../../../utils/seenTracker'
import SearchableSelect from '../../../components/common/SearchableSelect'
import useDebounce from '../../../hooks/useDebounce'
import useTableUrlFilters from '../../../hooks/useTableUrlFilters'
import { CalendarCheck, Printer, CalendarDays, FileText, CheckCircle2, Sparkles, Clock, XCircle } from 'lucide-react'
import AppointmentPrintModal from '../../../components/admin/AppointmentPrintModal'
import AppointmentStatusModal from '../../../components/admin/AppointmentStatusModal'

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

export default function AppointmentListPage() {
  const { user, isAdmin, isDoctor, isManager } = useAuth()
  const { isSeen, markSeen } = useSeenTracker('appointments')
  const navigate = useNavigate()
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [changingStatus, setChangingStatus] = useState(null)
  const [statusModalTarget, setStatusModalTarget] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false)
  const [showPrintModal, setShowPrintModal] = useState(false)

  // Filters State synchronized with URL Query Parameters and SessionStorage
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
      dateFrom: '',
      dateTo: '',
      month: '',
      year: '',
      doctorId: '',
      hospitalId: '',
      roleFilter: '',
    },
    aliases: {
      statusFilter: ['status'],
      roleFilter: ['role'],
      doctorId: ['doctor_id'],
      hospitalId: ['hospital_id'],
      dateFrom: ['date_from'],
      dateTo: ['date_to']
    },
    storageKey: 'admin_appointments_filters'
  })

  const {
    statusFilter,
    dateFrom,
    dateTo,
    month,
    year,
    doctorId,
    hospitalId,
    roleFilter,
  } = filters

  const setDateFrom = (val) => setFilter('dateFrom', val)
  const setDateTo = (val) => setFilter('dateTo', val)
  const setMonth = (val) => setFilter('month', val)
  const setYear = (val) => setFilter('year', val)
  const setDoctorId = (val) => setFilter('doctorId', val)
  const setHospitalId = (val) => setFilter('hospitalId', val)
  const setRoleFilter = (val) => setFilter('roleFilter', val)
  const setStatusFilter = (val) => setFilter('statusFilter', val)

  const [showFilters, setShowFilters] = useState(Boolean(statusFilter || dateFrom || dateTo || month || year || doctorId || hospitalId || roleFilter))

  // Today's local date in 'YYYY-MM-DD'
  const todayStr = useMemo(() => {
    const d = new Date()
    const yearVal = d.getFullYear()
    const monthVal = String(d.getMonth() + 1).padStart(2, '0')
    const dayVal = String(d.getDate()).padStart(2, '0')
    return `${yearVal}-${monthVal}-${dayVal}`
  }, [])

  // Current month & year strings
  const currentMonthStr = useMemo(() => String(new Date().getMonth() + 1), [])
  const currentYearStr = useMemo(() => String(new Date().getFullYear()), [])

  // Check if Today's quick filter is active
  const isTodayActive = useMemo(() => {
    return dateFrom === todayStr && dateTo === todayStr && !month && !year
  }, [dateFrom, dateTo, month, year, todayStr])

  // Check if Current Month filter is active
  const isMonthlyActive = useMemo(() => {
    return String(month) === currentMonthStr && String(year) === currentYearStr && !dateFrom && !dateTo
  }, [month, year, dateFrom, dateTo, currentMonthStr, currentYearStr])

  // Check if All (Total) is active
  const isAllActive = useMemo(() => {
    return !statusFilter && !dateFrom && !dateTo && !month && !year
  }, [statusFilter, dateFrom, dateTo, month, year])

  const handleToggleToday = () => {
    if (isTodayActive) {
      setFilters({ dateFrom: '', dateTo: '' })
    } else {
      setFilters({
        dateFrom: todayStr,
        dateTo: todayStr,
        month: '',
        year: ''
      })
    }
  }

  const handleSelectTotal = () => {
    setFilters({
      statusFilter: '',
      dateFrom: '',
      dateTo: '',
      month: '',
      year: ''
    })
  }

  const handleToggleMonthly = () => {
    if (isMonthlyActive) {
      setFilters({ month: '', year: '' })
    } else {
      setFilters({
        dateFrom: '',
        dateTo: '',
        month: currentMonthStr,
        year: currentYearStr
      })
    }
  }

  const handleToggleStatus = (status) => {
    if (statusFilter === status) {
      setStatusFilter('')
    } else {
      setStatusFilter(status)
    }
  }

  // Memoized server filters for TanStack Query
  const serverFilters = useMemo(() => {
    const params = {
      page: currentPage,
      per_page: perPage,
    }
    if (debouncedSearch && debouncedSearch.trim()) params.search = debouncedSearch.trim()
    if (dateFrom) params.date_from = dateFrom
    if (dateTo) params.date_to = dateTo
    if (month) params.month = month
    if (year) params.year = year
    if (doctorId) params.doctor_id = doctorId
    if (hospitalId) params.hospital_id = hospitalId
    if (roleFilter) params.role = roleFilter
    if (statusFilter) params.status = statusFilter
    return params
  }, [currentPage, perPage, debouncedSearch, dateFrom, dateTo, month, year, doctorId, hospitalId, roleFilter, statusFilter])

  // Enterprise TanStack Query Hooks
  const { appointments, total, isLoading: loading, isFetching: refreshing, refetch: fetchAppointments } = useAdminAppointments(serverFilters)
  const { doctors, hospitals } = useAdminAppointmentLookups()
  const {
    deleteAppointment,
    isDeleting: deleting,
    bulkDeleteAppointments,
    isBulkDeleting: bulkDeleting,
    updateAppointmentStatus,
  } = useAdminAppointmentMutations()

  // Realtime KPI Stats for badge cards
  const { data: statsData, isLoading: statsLoading } = useAdminAppointmentStats()
  const liveStats = useMemo(() => {
    return {
      total: statsData?.total ?? total ?? 0,
      today: statsData?.today ?? 0,
      monthly: statsData?.monthly ?? 0,
      confirmed: statsData?.confirmed ?? 0,
      completed: statsData?.completed ?? 0,
      pending: statsData?.pending ?? 0,
      cancelled: statsData?.cancelled ?? 0,
    }
  }, [statsData, total])

  const kpiCards = [
    {
      id: 'total',
      title: 'সর্বমোট',
      count: liveStats.total,
      icon: <FileText size={16} />,
      color: '#3B82F6',
      bgLight: 'rgba(59, 130, 246, 0.1)',
      isActive: isAllActive,
      onClick: handleSelectTotal,
    },
    {
      id: 'today',
      title: 'আজকের শিডিউল',
      count: liveStats.today,
      icon: <CalendarDays size={16} />,
      color: '#00B875',
      bgLight: 'rgba(0, 184, 117, 0.12)',
      isActive: isTodayActive,
      onClick: handleToggleToday,
    },
    {
      id: 'monthly',
      title: 'চলতি মাসের',
      count: liveStats.monthly,
      icon: <CalendarCheck size={16} />,
      color: '#6366F1',
      bgLight: 'rgba(99, 102, 241, 0.1)',
      isActive: isMonthlyActive,
      onClick: handleToggleMonthly,
    },
    {
      id: 'confirmed',
      title: 'কনফার্মড',
      count: liveStats.confirmed,
      icon: <CheckCircle2 size={16} />,
      color: '#10B981',
      bgLight: 'rgba(16, 185, 129, 0.12)',
      isActive: statusFilter === 'confirmed',
      onClick: () => handleToggleStatus('confirmed'),
    },
    {
      id: 'completed',
      title: 'ভিজিট সম্পন্ন',
      count: liveStats.completed,
      icon: <Sparkles size={16} />,
      color: '#8B5CF6',
      bgLight: 'rgba(139, 92, 246, 0.12)',
      isActive: statusFilter === 'completed',
      onClick: () => handleToggleStatus('completed'),
    },
    {
      id: 'pending',
      title: 'অপেক্ষমান',
      count: liveStats.pending,
      icon: <Clock size={16} />,
      color: '#F59E0B',
      bgLight: 'rgba(245, 158, 11, 0.12)',
      isActive: statusFilter === 'pending',
      onClick: () => handleToggleStatus('pending'),
    },
    {
      id: 'cancelled',
      title: 'বাতিলকৃত',
      count: liveStats.cancelled,
      icon: <XCircle size={16} />,
      color: '#EF4444',
      bgLight: 'rgba(239, 68, 68, 0.12)',
      isActive: statusFilter === 'cancelled',
      onClick: () => handleToggleStatus('cancelled'),
    },
  ]

  const handleStatusChange = async (id, newStatus) => {
    setChangingStatus(id)
    try {
      await updateAppointmentStatus({ id, status: newStatus })
      window.dispatchEvent(new Event('unread-count-sync'))
    } catch (err) {
      console.error('Failed to update status', err)
    } finally {
      setChangingStatus(null)
    }
  }

  const handleModalConfirmStatus = async (payload) => {
    setChangingStatus(payload.id)
    try {
      await updateAppointmentStatus(payload)
      window.dispatchEvent(new Event('unread-count-sync'))
      toast.success(
        payload.status === 'cancelled'
          ? 'অ্যাপয়েন্টমেন্ট বাতিল করা হয়েছে'
          : `অ্যাপয়েন্টমেন্ট ${payload.status.toUpperCase()} এবং পেমেন্ট (${payload.payment_status || 'Paid'}) সফলভাবে আপডেট হয়েছে`
      )
      setStatusModalTarget(null)
    } catch (err) {
      console.error('Failed to update status', err)
      toast.error(err.response?.data?.message || 'স্ট্যাটাস আপডেট করা সম্ভব হয়নি')
    } finally {
      setChangingStatus(null)
    }
  }

  const handleQuickCashCollect = (appt) => {
    setStatusModalTarget({ appt, targetStatus: 'confirmed' })
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteAppointment(deleteTarget.id)
      toast.success('Appointment deleted successfully')
      setSelectedIds(prev => prev.filter(id => id !== deleteTarget.id))
    } catch (err) {
      console.error('Failed to delete appointment', err)
      toast.error('Failed to delete appointment')
    } finally {
      setDeleteTarget(null)
    }
  }

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return
    try {
      const res = await bulkDeleteAppointments(selectedIds)
      toast.success(res.data?.message || `Successfully deleted ${selectedIds.length} appointment(s)`)
      setSelectedIds([])
      setShowBulkDeleteModal(false)
    } catch (err) {
      console.error('Failed to delete selected appointments', err)
      toast.error(err.response?.data?.message || 'Failed to delete selected appointments')
    }
  }

  const isAllSelected = appointments.length > 0 && appointments.every(a => selectedIds.includes(a.id))
  const isSomeSelected = appointments.some(a => selectedIds.includes(a.id))

  const toggleSelectAll = () => {
    if (isAllSelected) {
      const pageIds = appointments.map(a => a.id)
      setSelectedIds(prev => prev.filter(id => !pageIds.includes(id)))
    } else {
      const newIds = appointments.map(a => a.id).filter(id => !selectedIds.includes(id))
      setSelectedIds(prev => [...prev, ...newIds])
    }
  }

  const toggleSelectOne = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    )
  }

  const clearFilters = () => {
    resetFilters()
  }

  const statusOptions = [
    { id: 'pending', name: 'Pending' },
    { id: 'confirmed', name: 'Confirmed' },
    { id: 'completed', name: 'Completed' },
    { id: 'cancelled', name: 'Cancelled' },
  ]

  const roleOptions = [
    { id: 'patient', name: '😷 Patient' },
    { id: 'doctor', name: '👨‍⚕️ Doctor' },
    { id: 'manager', name: '🏥 Hospital' },
    { id: 'admin', name: '🔧 Admin' }
  ]

  const months = [
    { id: 1, name: 'January' }, { id: 2, name: 'February' }, { id: 3, name: 'March' },
    { id: 4, name: 'April' }, { id: 5, name: 'May' }, { id: 6, name: 'June' },
    { id: 7, name: 'July' }, { id: 8, name: 'August' }, { id: 9, name: 'September' },
    { id: 10, name: 'October' }, { id: 11, name: 'November' }, { id: 12, name: 'December' }
  ]

  const years = Array.from({ length: 5 }, (_, i) => ({ id: new Date().getFullYear() + i, name: String(new Date().getFullYear() + i) }))


  return (
    <div className="admin-container appt-list-page">
      <div
        className="admin-page-header appt-page-header"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
          marginBottom: 20
        }}
      >
        <div>
          <h2 className="admin-page-title appt-page-title" style={{ color: 'var(--admin-text)', margin: 0 }}>
            <span style={{ marginRight: 10 }}>📅</span>
            Appointment Management
          </h2>
          <p className="admin-page-subtitle appt-page-subtitle" style={{ color: 'var(--admin-text-muted)', margin: '4px 0 0 0' }}>
            Track patient bookings and manage clinical schedules
          </p>
        </div>

        {/* Action Controls: Quick Today Filter, Print & Export */}
        <div className="appt-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* Today's Appointments Quick Button */}
          <button
            type="button"
            onClick={handleToggleToday}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '9px 16px',
              borderRadius: 12,
              border: isTodayActive ? '1.5px solid #00B875' : '1.5px solid var(--admin-border, #E2E8F0)',
              background: isTodayActive
                ? 'linear-gradient(135deg, #00B875 0%, #059669 100%)'
                : 'var(--admin-card-bg, #FFFFFF)',
              color: isTodayActive ? '#FFFFFF' : 'var(--admin-text, #0F172A)',
              fontSize: 13,
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: isTodayActive
                ? '0 4px 14px rgba(0, 184, 117, 0.35)'
                : '0 1px 3px rgba(0,0,0,0.04)',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
          >
            <CalendarCheck size={16} />
            <span>আজকের অ্যাপয়েন্টমেন্ট</span>
          </button>

          {/* Print & Report Sheet Modal Trigger */}
          <button
            type="button"
            onClick={() => setShowPrintModal(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '9px 16px',
              borderRadius: 12,
              border: '1.5px solid #0284C7',
              background: 'linear-gradient(135deg, #0284C7 0%, #0369A1 100%)',
              color: '#FFFFFF',
              fontSize: 13,
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(2, 132, 199, 0.25)',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
          >
            <Printer size={16} />
            <span>প্রিন্ট ও রিপোর্ট</span>
          </button>
        </div>
      </div>

      {/* Interactive KPI Badge/Stat Cards (Admin, Doctor & Hospital Panels) */}
      <div className="appointment-kpi-grid">
        {kpiCards.map((card, idx) => (
          <div
            key={card.id}
            onClick={card.onClick}
            className={`appointment-kpi-card ${idx === 0 ? 'appt-kpi-wide' : ''} ${card.isActive ? 'active' : ''}`}
            style={{
              '--kpi-color': card.color,
              '--kpi-bg': card.bgLight,
            }}
            title={`${card.title}: ${Number(card.count).toLocaleString()} (ফিল্টার করতে ক্লিক করুন)`}
          >
            <div className="appointment-kpi-icon" style={{ background: card.bgLight, color: card.color }}>
              {card.icon}
            </div>
            <div className="appointment-kpi-content">
              <span className="appointment-kpi-title">{card.title}</span>
              <div className="appointment-kpi-value">
                {statsLoading && !statsData ? (
                  <span className="appointment-kpi-skeleton" />
                ) : (
                  Number(card.count).toLocaleString()
                )}
              </div>
            </div>
            {card.isActive && (
              <span className="appointment-kpi-active-badge">✓</span>
            )}
          </div>
        ))}
      </div>

      <div className="appt-list-toolbar">
      <ListToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by ID, patient name, doctor, hospital, serial, phone..."
        onRefresh={fetchAppointments}
        refreshing={refreshing || loading}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters(p => !p)}
        hasActiveFilters={Boolean(dateFrom || dateTo || month || year || doctorId || hospitalId || roleFilter || statusFilter || search)}
        onClearFilters={clearFilters}
        activeFilters={[
          isTodayActive
            ? { key: 'today', label: '📅 ফিল্টার: আজকের অ্যাপয়েন্টমেন্ট', onRemove: () => setFilters({ dateFrom: '', dateTo: '' }) }
            : null,
          isMonthlyActive
            ? { key: 'monthly', label: `📅 ফিল্টার: চলতি মাসের (${months.find(m => String(m.id) === currentMonthStr)?.name || ''})`, onRemove: () => setFilters({ month: '', year: '' }) }
            : null,
          !isTodayActive && dateFrom && { key: 'date_from', label: `From: ${dateFrom}`, onRemove: () => setDateFrom('') },
          !isTodayActive && dateTo && { key: 'date_to', label: `To: ${dateTo}`, onRemove: () => setDateTo('') },
          !isMonthlyActive && month && { key: 'month', label: `Month: ${months.find(m => String(m.id) === String(month))?.name || month}`, onRemove: () => setMonth('') },
          !isMonthlyActive && year && { key: 'year', label: `Year: ${year}`, onRemove: () => setYear('') },
          doctorId && { key: 'doctor', label: `Doctor: ${doctors.find(d => String(d.id) === String(doctorId))?.name || doctorId}`, onRemove: () => setDoctorId('') },
          hospitalId && { key: 'hospital', label: `Hospital: ${hospitals.find(h => String(h.id) === String(hospitalId))?.name || hospitalId}`, onRemove: () => setHospitalId('') },
          statusFilter && { key: 'status', label: `Status: ${statusOptions.find(s => s.id === statusFilter)?.name || statusFilter}`, onRemove: () => setStatusFilter('') },
          roleFilter && { key: 'role', label: `Role: ${roleFilter}`, onRemove: () => setRoleFilter('') },
        ].filter(Boolean)}
      >
        <div className="appt-filter-item" style={{ minWidth: 140 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>From Date</label>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} style={{ width: '100%', height: 38, padding: '0 10px', borderRadius: 8, border: '1px solid var(--admin-border)', background: 'var(--admin-card-bg)', color: 'var(--admin-text)' }} />
        </div>
        <div className="appt-filter-item" style={{ minWidth: 140 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>To Date</label>
          <input type="date" value={dateTo} min={dateFrom || undefined} onChange={e => setDateTo(e.target.value)} style={{ width: '100%', height: 38, padding: '0 10px', borderRadius: 8, border: '1px solid var(--admin-border)', background: 'var(--admin-card-bg)', color: 'var(--admin-text)' }} />
        </div>
        <div className="appt-filter-item" style={{ minWidth: 130 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>Month</label>
          <select value={month} onChange={e => setMonth(e.target.value)} style={{ width: '100%', height: 38, padding: '0 10px', borderRadius: 8, border: '1px solid var(--admin-border)', background: 'var(--admin-card-bg)', color: 'var(--admin-text)' }}>
            <option value="">All Months</option>
            {months.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div className="appt-filter-item" style={{ minWidth: 110 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>Year</label>
          <select value={year} onChange={e => setYear(e.target.value)} style={{ width: '100%', height: 38, padding: '0 10px', borderRadius: 8, border: '1px solid var(--admin-border)', background: 'var(--admin-card-bg)', color: 'var(--admin-text)' }}>
            <option value="">All Years</option>
            {years.map(y => <option key={y.id} value={y.id}>{y.name}</option>)}
          </select>
        </div>
        <SearchableSelect label="Status" placeholder="All Statuses" options={statusOptions} value={statusFilter} onChange={setStatusFilter} />
        <SearchableSelect label="Role" placeholder="All Roles" options={roleOptions} value={roleFilter} onChange={setRoleFilter} />
        <SearchableSelect label="Doctor" placeholder="All Doctors" options={doctors} value={doctorId} onChange={setDoctorId} />
        {!isManager && (
          <SearchableSelect label="Hospital" placeholder="All Hospitals" options={hospitals} value={hospitalId} onChange={setHospitalId} />
        )}
      </ListToolbar>
      </div>

      <div className="admin-card appt-data-card">
        <div
          className="admin-card-header appt-card-header"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            padding: '14px 20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h3 className="admin-card-title" style={{ margin: 0 }}>Patient Appointments</h3>
          </div>

          <div className="appt-card-header-right" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {selectedIds.length > 0 && (
              <div
                className="appt-bulk-bar"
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
              <span>Results</span>
            </div>
          </div>
        </div>

        <div className="admin-card-body" style={{ padding: 0 }}>
          {!loading && appointments.length === 0 ? (
            <EmptyState hasFilters={Boolean(dateFrom || dateTo || month || year || doctorId || hospitalId || roleFilter || search)} searchQuery={search} onClearFilters={clearFilters} onClearSearch={() => setSearch('')} icon="📅" title="No appointments found" description="Try selecting a different date range or reset active filters." />
          ) : (
            <>
            <div className="admin-table-wrapper appt-table-wrap">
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
                    <th style={{ width: 135 }}>ID</th>
                    <th style={{ minWidth: 170 }}>Patient Details</th>
                    <th style={{ minWidth: 160 }}>Doctor Information</th>
                    <th style={{ minWidth: 170 }}>Facility & Venue</th>
                    <th>Booked By</th>
                    <th>Schedule</th>
                    <th>Fee & Payment</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right', paddingRight: 24 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(loading && appointments.length === 0) ? (
                    Array.from({ length: 8 }).map((_, rIdx) => (
                      <tr key={`appt-skeleton-${rIdx}`}>
                        {isAdmin && (
                          <td style={{ width: 44, textAlign: 'center', paddingLeft: 16 }}>
                            <div className="skeleton-box" style={{ width: 18, height: 18, borderRadius: 5, margin: '0 auto' }} />
                          </td>
                        )}
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <div className="skeleton-box" style={{ width: 85, height: 22, borderRadius: 6 }} />
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <div className="skeleton-box" style={{ width: 110, height: 14, borderRadius: 4 }} />
                            <div className="skeleton-box" style={{ width: 80, height: 11, borderRadius: 4 }} />
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <div className="skeleton-box" style={{ width: 120, height: 14, borderRadius: 4 }} />
                            <div className="skeleton-box" style={{ width: 75, height: 11, borderRadius: 4 }} />
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <div className="skeleton-box" style={{ width: 130, height: 14, borderRadius: 4 }} />
                            <div className="skeleton-box" style={{ width: 90, height: 11, borderRadius: 4 }} />
                          </div>
                        </td>
                        <td>
                          <div className="skeleton-box" style={{ width: 70, height: 20, borderRadius: 12 }} />
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <div className="skeleton-box" style={{ width: 85, height: 14, borderRadius: 4 }} />
                            <div className="skeleton-box" style={{ width: 60, height: 11, borderRadius: 4 }} />
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <div className="skeleton-box" style={{ width: 60, height: 14, borderRadius: 4 }} />
                            <div className="skeleton-box" style={{ width: 75, height: 18, borderRadius: 6 }} />
                          </div>
                        </td>
                        <td>
                          <div className="skeleton-box" style={{ width: 80, height: 24, borderRadius: 12 }} />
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
                  ) : appointments.map(appt => {
                    const isSelected = selectedIds.includes(appt.id)
                    return (
                    <tr
                      key={appt.id}
                      style={{
                        background: isSelected ? 'rgba(16, 185, 129, 0.06)' : undefined,
                        transition: 'background 0.15s',
                      }}
                    >
                      {isAdmin && (
                        <td style={{ width: 44, textAlign: 'center', paddingLeft: 16 }} onClick={e => e.stopPropagation()}>
                          <TableCheckbox
                            checked={isSelected}
                            onChange={() => toggleSelectOne(appt.id)}
                            title="Select row"
                          />
                        </td>
                      )}
                      <td style={{ whiteSpace: 'nowrap' }}><CompactUlid value={appt.public_id || appt.id} /></td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--admin-bg)', border: '1px solid var(--admin-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14, color: 'var(--admin-text)', flexShrink: 0 }}>
                            {(appt.patient?.name || appt.user_name || 'P').charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, color: 'var(--admin-text)', display: 'flex', alignItems: 'center', gap: 6 }}>
                              {appt.status === 'pending' && !isSeen(appt.id, appt.public_id) && (
                                <span
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    markSeen(appt.id, appt.public_id)
                                  }}
                                  style={{ cursor: 'pointer', display: 'inline-flex' }}
                                  title="নতুন / অপেক্ষমাণ অ্যাপয়েন্টমেন্ট (ক্লিক করে দেখা হয়েছে চিহ্নিত করুন)"
                                >
                                  <PulseLight size={6.5} />
                                </span>
                              )}
                              <span>{appt.patient?.name || appt.patient_name || appt.user_name || 'Unknown Patient'}</span>
                            </div>
                            {(appt.booking_for && appt.booking_for !== 'myself') ? (
                              <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  padding: '1px 7px',
                                  borderRadius: 6,
                                  fontSize: 10.5,
                                  fontWeight: 700,
                                  background: '#FEF3C7',
                                  color: '#92400E',
                                  border: '1px solid #FDE68A',
                                  fontFamily: "'Hind Siliguri', sans-serif"
                                }}>
                                  আত্মীয় ({appt.patient_relation || appt.patient?.patient_relation || 'Relative'})
                                </span>
                                {(appt.user_name || appt.booker?.name) && (
                                  <span style={{ fontSize: 10.5, color: 'var(--admin-text-muted)' }} title="বুকিংকারী">
                                    দ্বারা: {appt.user_name || appt.booker?.name}
                                  </span>
                                )}
                              </div>
                            ) : (appt.patient_public_id || appt.patient?.public_id || appt.patient?.patient_id) ? (
                              <div style={{ marginTop: 4 }}>
                                <CompactUlid value={appt.patient_public_id || appt.patient?.public_id || appt.patient?.patient_id} />
                              </div>
                            ) : (
                              <div style={{ fontSize: 11, color: 'var(--admin-text-muted)' }}>—</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--admin-text)' }}>{appt.doctor?.name || appt.doctor_name || 'No Doctor assigned'}</div>
                        {(appt.doctor_public_id || appt.doctor?.public_id || appt.doctor?.id) && (
                          <div style={{ marginTop: 4 }}>
                            <CompactUlid value={appt.doctor_public_id || appt.doctor?.public_id || appt.doctor?.id} />
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--admin-text)' }}>
                          {appt.hospital?.name || appt.hospital_name || appt.chamber?.name || appt.chamber?.chamber_name || appt.chamber_name || '—'}
                        </div>
                        {(appt.hospital_public_id || appt.hospital?.public_id || appt.chamber_public_id || appt.chamber?.public_id || appt.hospital?.id) && (
                          <div style={{ marginTop: 4 }}>
                            <CompactUlid value={appt.hospital_public_id || appt.hospital?.public_id || appt.chamber_public_id || appt.chamber?.public_id || appt.hospital?.id} />
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 30, height: 30, borderRadius: 8, overflow: 'hidden', background: 'var(--admin-bg)', border: '1px solid var(--admin-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <span style={{ fontSize: 16 }}>{appt.created_by_role === 'patient' ? '👤' : '👨‍⚕️'}</span>
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--admin-text)' }}>
                              {appt.created_by_name || appt.user_name || appt.booker?.name || 'Unknown'}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2, flexWrap: 'wrap' }}>
                              <span style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', color: appt.created_by_role === 'patient' ? '#6366F1' : '#0D9488' }}>
                                {appt.created_by_role || 'PATIENT'}
                              </span>
                              {(appt.created_by_phone || appt.booker?.phone || appt.user?.phone) && (
                                <span style={{ fontSize: 11, color: 'var(--admin-text-muted)', fontFamily: 'monospace' }}>
                                  {appt.created_by_phone || appt.booker?.phone || appt.user?.phone}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <div style={{ fontWeight: 700, color: 'var(--admin-text)' }}>
                            {appt.date ? new Date(appt.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                          </div>
                          <span style={{ fontSize: 10, fontWeight: 700, background: 'rgba(0, 168, 140, 0.1)', color: '#00A88C', padding: '2px 6px', borderRadius: 4 }}>
                            Serial-{appt.serial_number || 1}
                          </span>
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--admin-text-muted)', marginTop: 2 }}>{appt.time || '10:00 AM'}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--admin-text)' }}>
                            ৳{appt.amount || appt.chamber?.fee || 500}
                          </span>
                          {appt.payment_status === 'Paid' ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                fontSize: 10.5,
                                fontWeight: 700,
                                background: '#DCFCE7',
                                color: '#15803D',
                                border: '1px solid #BBF7D0',
                                padding: '2px 7px',
                                borderRadius: 6,
                                width: 'fit-content'
                              }}>
                                ✓ Paid ({appt.payment_method || 'Cash'})
                              </span>
                              {appt.payment_collector_name && (
                                <span 
                                  style={{
                                    fontSize: 10,
                                    color: 'var(--admin-text-muted)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 3,
                                    maxWidth: 160,
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap'
                                  }}
                                  title={`ক্যাশ গ্রহণকারী: ${appt.payment_collector_name}`}
                                >
                                  {appt.payment_collected_by_role === 'hospital' ? '🏦' : (appt.payment_collected_by_role === 'doctor' ? '🩺' : '🛡️')} {appt.payment_collector_name}
                                </span>
                              )}
                            </div>
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3,
                                fontSize: 10.5,
                                fontWeight: 700,
                                background: '#FEF3C7',
                                color: '#92400E',
                                border: '1px solid #FDE68A',
                                padding: '1px 6px',
                                borderRadius: 6
                              }}>
                                ⏳ Unpaid
                              </span>
                              <button
                                type="button"
                                disabled={changingStatus === appt.id}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleQuickCashCollect(appt)
                                }}
                                title="চেম্বার কাউন্টারে ক্যাশ ফি গ্রহণ নিশ্চিত করুন"
                                style={{
                                  background: 'linear-gradient(135deg, #00A88C, #00C9A7)',
                                  color: '#FFFFFF',
                                  border: 'none',
                                  borderRadius: 6,
                                  padding: '2px 8px',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 3,
                                  boxShadow: '0 1px 3px rgba(0, 168, 140, 0.25)',
                                  whiteSpace: 'nowrap'
                                }}
                              >
                                💵 ক্যাশ গ্রহণ
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {appt.status === 'completed' || appt.is_payment_locked ? (
                            <span 
                              style={{ 
                                display: 'inline-flex', 
                                alignItems: 'center', 
                                gap: 4, 
                                fontSize: 11, 
                                fontWeight: 800, 
                                padding: '4px 8px', 
                                borderRadius: 6, 
                                background: 'rgba(16,185,129,0.12)', 
                                color: '#059669', 
                                border: '1px solid rgba(16,185,129,0.3)',
                                whiteSpace: 'nowrap'
                              }}
                              title="প্রেসক্রিপশন সম্পন্ন ও স্ট্যাটাস লক করা হয়েছে"
                            >
                              🔒 Completed
                            </span>
                          ) : (
                            <select
                              className={`status-select-minimal status-${appt.status}`}
                              value={appt.status}
                              disabled={changingStatus === appt.id}
                              onChange={(e) => {
                                const newStat = e.target.value
                                if (newStat === appt.status) return
                                setStatusModalTarget({ appt, targetStatus: newStat })
                              }}
                            >
                              <option value="pending">Pending</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          )}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', paddingRight: 24 }}>
                        <div className="admin-actions" style={{ justifyContent: 'flex-end' }}>
                          <Link to={`/admin/appointments/view/${appt.id}`} onClick={() => markSeen(appt.id, appt.public_id)} className="admin-action-btn admin-action-btn-view" title="View Details">
                            <img src="/icons/view.png" alt="View" />
                          </Link>
                          {isAdmin && (
                            <Link to={`/admin/appointments/edit/${appt.id}`} className="admin-action-btn admin-action-btn-edit" title="Edit Appointment">
                              <img src="/icons/edit.png" alt="Edit" />
                            </Link>
                          )}
                          {(isDoctor || isAdmin) && (() => {
                            const prescId = appt.prescription?.public_id || appt.prescription_public_id || appt.prescription_id
                            const rawDate = appt.appointment_date || appt.date
                            const isFuture = (() => {
                              if (!rawDate) return false
                              const d = new Date(rawDate)
                              if (isNaN(d.getTime())) return false
                              const today = new Date()
                              today.setHours(0, 0, 0, 0)
                              d.setHours(0, 0, 0, 0)
                              return d.getTime() > today.getTime()
                            })()

                            if (prescId) {
                              return (
                                <Link 
                                  to={`/admin/prescriptions/view/${prescId}`}
                                  className="admin-btn admin-btn-outline admin-btn-sm"
                                  style={{ color: 'var(--admin-primary)', borderColor: 'rgba(0, 168, 140, 0.2)', background: 'rgba(0, 168, 140, 0.05)', fontWeight: 800 }}
                                  title="View Prescription"
                                >
                                  Rx
                                </Link>
                              )
                            }

                            if (isFuture) {
                              return (
                                <span 
                                  className="admin-btn admin-btn-outline admin-btn-sm"
                                  style={{ 
                                    color: '#94a3b8', 
                                    borderColor: '#e2e8f0', 
                                    background: '#f8fafc', 
                                    fontWeight: 800, 
                                    cursor: 'not-allowed', 
                                    opacity: 0.6 
                                  }}
                                  title="Cannot create prescription before the scheduled appointment date"
                                >
                                  Rx 🔒
                                </span>
                              )
                            }

                            return (
                              <Link 
                                to={`/admin/prescriptions/create?appointment_id=${appt.public_id || appt.id}`}
                                state={{ appointment: appt }}
                                className="admin-btn admin-btn-outline admin-btn-sm"
                                style={{ color: 'var(--admin-primary)', borderColor: 'rgba(0, 168, 140, 0.2)', background: 'rgba(0, 168, 140, 0.05)', fontWeight: 800 }}
                                title="Write Prescription"
                              >
                                Rx
                              </Link>
                            )
                          })()}
                          {isAdmin && (
                            <button className="admin-action-btn admin-action-btn-delete" title="Delete" onClick={() => setDeleteTarget(appt)}>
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

            {/* ── NATIVE MOBILE APPOINTMENT CARDS (≤ 640px) ── */}
            <div className="appt-mobile-list">
              {isAdmin && appointments.length > 0 && (
                <div className="appt-mobile-selectbar" onClick={toggleSelectAll}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <TableCheckbox
                      checked={!loading && isAllSelected}
                      indeterminate={!loading && isSomeSelected && !isAllSelected}
                      onChange={toggleSelectAll}
                      title={isAllSelected ? 'Deselect all' : 'Select all on this page'}
                    />
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--admin-text-muted)' }}>
                      Select all on page
                    </span>
                  </div>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--admin-text-muted)' }}>
                    Page {currentPage}
                  </span>
                </div>
              )}

              {(loading && appointments.length === 0) ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <div key={`appt-mob-skel-${idx}`} className="appt-mobile-card" style={{ borderLeftColor: '#CBD5E1' }}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <div className="skeleton-box" style={{ width: 38, height: 38, borderRadius: 10 }} />
                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div className="skeleton-box" style={{ width: '65%', height: 14, borderRadius: 4 }} />
                        <div className="skeleton-box" style={{ width: '40%', height: 11, borderRadius: 4 }} />
                      </div>
                    </div>
                    <div className="skeleton-box" style={{ width: '100%', height: 48, borderRadius: 8, marginTop: 10 }} />
                  </div>
                ))
              ) : appointments.map(appt => {
                const isSelected = selectedIds.includes(appt.id)
                const borderColor = appt.status === 'confirmed'
                  ? '#10B981'
                  : appt.status === 'completed'
                  ? '#8B5CF6'
                  : appt.status === 'cancelled'
                  ? '#EF4444'
                  : '#F59E0B'
                const patientName = appt.patient?.name || appt.patient_name || appt.user_name || 'Unknown Patient'
                const doctorName = appt.doctor?.name || appt.doctor_name || 'No Doctor assigned'
                const venueName = appt.hospital?.name || appt.hospital_name || appt.chamber?.name || appt.chamber?.chamber_name || appt.chamber_name || '—'
                const bookerName = appt.created_by_name || appt.user_name || appt.booker?.name || 'Unknown'
                const bookerPhone = appt.created_by_phone || appt.booker?.phone || appt.user?.phone || appt.patient_phone || appt.patient?.phone
                const prescId = appt.prescription?.public_id || appt.prescription_public_id || appt.prescription_id
                const rawDate = appt.appointment_date || appt.date
                const isFuture = (() => {
                  if (!rawDate) return false
                  const d = new Date(rawDate)
                  if (isNaN(d.getTime())) return false
                  const today = new Date()
                  today.setHours(0, 0, 0, 0)
                  d.setHours(0, 0, 0, 0)
                  return d.getTime() > today.getTime()
                })()

                return (
                  <div
                    key={`mob-${appt.id}`}
                    className={`appt-mobile-card ${isSelected ? 'selected' : ''}`}
                    style={{ borderLeftColor: borderColor }}
                  >
                    {/* Header: Checkbox + Avatar + Patient Name + Serial/Date */}
                    <div className="appt-mcard-head">
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, minWidth: 0, flex: 1 }}>
                        {isAdmin && (
                          <div style={{ paddingTop: 2 }} onClick={e => e.stopPropagation()}>
                            <TableCheckbox
                              checked={isSelected}
                              onChange={() => toggleSelectOne(appt.id)}
                              title="Select row"
                            />
                          </div>
                        )}
                        <div className="appt-mcard-avatar">
                          {patientName.charAt(0).toUpperCase()}
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div className="appt-mcard-patient">
                            {appt.status === 'pending' && !isSeen(appt.id, appt.public_id) && (
                              <span
                                onClick={(e) => {
                                  e.stopPropagation()
                                  markSeen(appt.id, appt.public_id)
                                }}
                                style={{ cursor: 'pointer', display: 'inline-flex', flexShrink: 0 }}
                                title="নতুন / অপেক্ষমাণ অ্যাপয়েন্টমেন্ট"
                              >
                                <PulseLight size={6.5} />
                              </span>
                            )}
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{patientName}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 3 }}>
                            <CompactUlid value={appt.public_id || appt.id} />
                            <span style={{ fontSize: 10.5, fontWeight: 800, background: 'rgba(0, 168, 140, 0.12)', color: '#00876D', padding: '1px 6px', borderRadius: 5 }}>
                              Serial-{appt.serial_number || 1}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--admin-text)' }}>
                          {appt.date ? new Date(appt.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
                        </div>
                        <div style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--admin-text-muted)' }}>
                          {appt.time || '10:00 AM'}
                        </div>
                      </div>
                    </div>

                    {/* Relative Badge if booking for someone else */}
                    {appt.booking_for && appt.booking_for !== 'myself' && (
                      <div style={{ marginTop: 7, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', padding: '1px 7px', borderRadius: 6,
                          fontSize: 10.5, fontWeight: 700, background: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A'
                        }}>
                          আত্মীয় ({appt.patient_relation || appt.patient?.patient_relation || 'Relative'})
                        </span>
                        {(appt.user_name || appt.booker?.name) && (
                          <span style={{ fontSize: 10.5, color: 'var(--admin-text-muted)' }}>
                            দ্বারা: {appt.user_name || appt.booker?.name}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Doctor & Facility 2-Col Info Box */}
                    <div className="appt-mcard-grid">
                      <div className="appt-mcard-box">
                        <div className="appt-mcard-box-lbl">👨‍⚕️ Doctor</div>
                        <div className="appt-mcard-box-val">{doctorName}</div>
                      </div>
                      <div className="appt-mcard-box">
                        <div className="appt-mcard-box-lbl">🏥 Facility</div>
                        <div className="appt-mcard-box-val">{venueName}</div>
                      </div>
                    </div>

                    {/* Booked By + Phone Strip */}
                    <div className="appt-mcard-booker">
                      <span style={{ fontSize: 11, color: 'var(--admin-text-muted)' }}>
                        {appt.created_by_role === 'patient' ? '👤' : '👨‍⚕️'} <strong style={{ color: 'var(--admin-text)' }}>{bookerName}</strong>{' '}
                        <span style={{ fontSize: 9.5, fontWeight: 800, textTransform: 'uppercase', color: appt.created_by_role === 'patient' ? '#6366F1' : '#0D9488' }}>
                          ({appt.created_by_role || 'PATIENT'})
                        </span>
                      </span>
                      {bookerPhone && (
                        <a href={`tel:${bookerPhone}`} style={{ fontSize: 11, fontWeight: 700, color: '#059669', textDecoration: 'none', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                          📞 {bookerPhone}
                        </a>
                      )}
                    </div>

                    {/* Fee/Payment & Status Strip */}
                    <div className="appt-mcard-paystatus">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', minWidth: 0, flex: 1 }}>
                        <span style={{ fontSize: 13.5, fontWeight: 900, color: 'var(--admin-text)' }}>
                          ৳{appt.amount || appt.chamber?.fee || 500}
                        </span>
                        {appt.payment_status === 'Paid' ? (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10.5, fontWeight: 700,
                            background: '#DCFCE7', color: '#15803D', border: '1px solid #BBF7D0', padding: '2px 6px', borderRadius: 6
                          }}>
                            ✓ Paid ({appt.payment_method || 'Cash'})
                          </span>
                        ) : (
                          <>
                            <span style={{
                              display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10.5, fontWeight: 700,
                              background: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A', padding: '1.5px 6px', borderRadius: 6
                            }}>
                              ⏳ Unpaid
                            </span>
                            <button
                              type="button"
                              disabled={changingStatus === appt.id}
                              onClick={(e) => {
                                e.stopPropagation()
                                handleQuickCashCollect(appt)
                              }}
                              style={{
                                background: 'linear-gradient(135deg, #00A88C, #00C9A7)', color: '#FFFFFF', border: 'none',
                                borderRadius: 6, padding: '2.5px 7px', fontSize: 10.5, fontWeight: 700, cursor: 'pointer',
                                display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap'
                              }}
                            >
                              💵 ক্যাশ
                            </button>
                          </>
                        )}
                      </div>

                      <div style={{ flexShrink: 0 }}>
                        {appt.status === 'completed' || appt.is_payment_locked ? (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10.5, fontWeight: 800,
                            padding: '4px 8px', borderRadius: 7, background: 'rgba(16,185,129,0.12)', color: '#059669',
                            border: '1px solid rgba(16,185,129,0.3)', whiteSpace: 'nowrap'
                          }}>
                            🔒 Completed
                          </span>
                        ) : (
                          <select
                            className={`status-select-minimal status-${appt.status}`}
                            style={{ padding: '4px 8px', fontSize: 11.5 }}
                            value={appt.status}
                            disabled={changingStatus === appt.id}
                            onChange={(e) => {
                              const newStat = e.target.value
                              if (newStat === appt.status) return
                              setStatusModalTarget({ appt, targetStatus: newStat })
                            }}
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        )}
                      </div>
                    </div>

                    {/* Action Footer Row */}
                    <div className="appt-mcard-footer">
                      <Link
                        to={`/admin/appointments/view/${appt.id}`}
                        onClick={() => markSeen(appt.id, appt.public_id)}
                        className="appt-mact-btn appt-mact-view"
                      >
                        👁 View
                      </Link>
                      {isAdmin && (
                        <Link to={`/admin/appointments/edit/${appt.id}`} className="appt-mact-btn appt-mact-edit">
                          ✏️ Edit
                        </Link>
                      )}
                      {(isDoctor || isAdmin) && (
                        prescId ? (
                          <Link to={`/admin/prescriptions/view/${prescId}`} className="appt-mact-btn appt-mact-rx">
                            Rx View
                          </Link>
                        ) : isFuture ? (
                          <span className="appt-mact-btn appt-mact-rx-locked" title="Cannot create prescription before scheduled date">
                            Rx 🔒
                          </span>
                        ) : (
                          <Link
                            to={`/admin/prescriptions/create?appointment_id=${appt.public_id || appt.id}`}
                            state={{ appointment: appt }}
                            className="appt-mact-btn appt-mact-rx"
                          >
                            + Rx
                          </Link>
                        )
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          className="appt-mact-del"
                          title="Delete"
                          onClick={() => setDeleteTarget(appt)}
                        >
                          🗑️
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
            </>
          )}
        </div>
      </div>

      <TableFooter
        total={total}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        perPage={perPage}
        setPerPage={(val) => {
          setPerPage(val)
          setCurrentPage(1)
        }}
      />

      <DeleteModal
        show={!!deleteTarget}
        title="Delete Appointment"
        message="Are you sure you want to delete this appointment? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />

      <DeleteModal
        show={showBulkDeleteModal}
        title="Bulk Delete Appointments"
        message={`Are you sure you want to delete ${selectedIds.length} selected appointment(s)? This action cannot be undone.`}
        onConfirm={handleBulkDelete}
        onCancel={() => setShowBulkDeleteModal(false)}
        loading={bulkDeleting}
      />

      <AppointmentPrintModal
        show={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        appointments={appointments}
        total={total}
        filters={serverFilters}
        doctors={doctors}
        hospitals={hospitals}
        user={user}
      />

      <AppointmentStatusModal
        show={!!statusModalTarget}
        onClose={() => setStatusModalTarget(null)}
        appointment={statusModalTarget?.appt}
        targetStatus={statusModalTarget?.targetStatus}
        onConfirm={handleModalConfirmStatus}
        loading={changingStatus === statusModalTarget?.appt?.id}
      />

      <style dangerouslySetInnerHTML={{ __html: `
        .admin-container { animation: fadeIn 0.4s ease-out; }
        
        .status-tab {
          padding: 8px 20px;
          background: var(--admin-card-bg);
          border: 1px solid var(--admin-border);
          border-radius: 30px;
          font-size: 13px;
          font-weight: 700;
          color: var(--admin-text-muted);
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .status-tab span {
          background: var(--admin-bg);
          padding: 2px 8px;
          border-radius: 10px;
          font-size: 11px;
        }
        .status-tab.active {
          background: var(--tab-color, var(--admin-primary));
          color: white;
          border-color: var(--tab-color, var(--admin-primary));
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        .status-tab.active span {
          background: rgba(255,255,255,0.2);
          color: white;
        }

        .status-select-minimal {
          border: none;
          background: var(--admin-bg);
          padding: 6px 12px;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          outline: none;
          color: var(--admin-text);
        }
        .status-select-minimal.status-pending { background: rgba(245, 158, 11, 0.15); color: #f59e0b; }
        .status-select-minimal.status-confirmed { background: rgba(16, 185, 129, 0.15); color: #10b981; }
        .status-select-minimal.status-completed { background: rgba(99, 102, 241, 0.15); color: #6366f1; }
        .status-select-minimal.status-cancelled { background: rgba(239, 68, 68, 0.15); color: #ef4444; }

        /* Compact Single-Row KPI Badge Cards */
        .appointment-kpi-grid {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
          gap: 8px;
          margin-bottom: 16px;
        }

        @media (max-width: 1080px) {
          .appointment-kpi-grid {
            display: flex;
            overflow-x: auto;
            flex-wrap: nowrap;
            scroll-snap-type: x mandatory;
            -webkit-overflow-scrolling: touch;
            padding-bottom: 6px;
            gap: 8px;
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
          border-radius: 10px;
          padding: 8px 10px;
          cursor: pointer;
          transition: all 0.15s cubic-bezier(0.4, 0, 0.2, 1);
          display: flex;
          align-items: center;
          gap: 9px;
          position: relative;
          user-select: none;
          box-shadow: 0 1px 2px rgba(0,0,0,0.03);
          min-height: 48px;
          min-width: 0;
        }

        @media (max-width: 1080px) {
          .appointment-kpi-card {
            flex: 0 0 140px;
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
          width: 30px;
          height: 30px;
          border-radius: 8px;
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
          transition: padding-right 0.15s ease;
        }

        .appointment-kpi-card.active .appointment-kpi-content {
          padding-right: 12px;
        }

        .appointment-kpi-title {
          font-size: 11px;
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
          font-size: 17px;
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
          top: 3px;
          right: 4px;
          width: 14px;
          height: 14px;
          border-radius: 99px;
          background: var(--kpi-color);
          color: #FFFFFF;
          font-size: 9px;
          font-weight: 900;
          display: flex;
          align-items: center;
          justify-content: center;
          line-height: 1;
        }

        .appointment-kpi-skeleton {
          display: inline-block;
          width: 28px;
          height: 16px;
          background: var(--admin-border, #E2E8F0);
          border-radius: 4px;
          animation: kpiPulse 1.5s infinite;
        }

        @keyframes kpiPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }

        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

        .appt-mobile-list { display: none; }

        @media (max-width: 640px) {
          .appt-list-page { padding: 0 !important; }
          .appt-page-header {
            margin-bottom: 12px !important;
            gap: 10px !important;
          }
          .appt-page-title {
            font-size: 18px !important;
            line-height: 1.25 !important;
          }
          .appt-page-subtitle {
            font-size: 12px !important;
          }
          .admin-content .appt-list-page .appt-header-actions {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 8px !important;
            width: 100% !important;
          }
          .appt-header-actions button {
            width: 100% !important;
            justify-content: center !important;
            padding: 8px 10px !important;
            font-size: 11.5px !important;
            gap: 5px !important;
            border-radius: 10px !important;
            white-space: nowrap !important;
          }

          /* 7 KPI Cards: Top wide 'Total' + 2x3 balanced grid */
          .admin-content .appt-list-page .appointment-kpi-grid {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            overflow-x: visible !important;
            padding-bottom: 0 !important;
            gap: 7px !important;
            margin-bottom: 12px !important;
          }
          .appt-list-page .appointment-kpi-card {
            flex: unset !important;
            width: 100% !important;
            padding: 8px 10px !important;
            gap: 8px !important;
            min-height: 46px !important;
          }
          .appt-list-page .appointment-kpi-card.appt-kpi-wide {
            grid-column: 1 / -1 !important;
            padding: 9px 12px !important;
          }
          .appt-list-page .appointment-kpi-card.appt-kpi-wide .appointment-kpi-content {
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
          }
          .appt-list-page .appointment-kpi-icon {
            width: 28px !important;
            height: 28px !important;
          }
          .appt-list-page .appointment-kpi-title {
            font-size: 10.5px !important;
          }
          .appt-list-page .appointment-kpi-value {
            font-size: 16px !important;
          }

          /* ListToolbar single-row actions + 2-col filter drawer */
          .appt-list-toolbar .list-toolbar-actions {
            width: 100% !important;
            display: flex !important;
            align-items: center !important;
            gap: 8px !important;
          }
          .appt-list-toolbar .list-toolbar-filter-btn {
            flex: 1 1 auto !important;
            justify-content: center !important;
          }
          .admin-content .appt-list-page .list-toolbar-filters-grid {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 8px !important;
          }
          .appt-list-toolbar .appt-filter-item,
          .appt-list-toolbar .list-toolbar-filters-grid > * {
            min-width: 0 !important;
            width: 100% !important;
          }
          .appt-list-toolbar .appt-filter-item input,
          .appt-list-toolbar .appt-filter-item select {
            font-size: 12px !important;
            height: 36px !important;
            padding: 0 7px !important;
          }

          /* Card header & bulk bar */
          .appt-card-header {
            padding: 12px !important;
            gap: 8px !important;
          }
          .appt-card-header .admin-card-title {
            font-size: 14.5px !important;
          }
          .appt-card-header-right {
            width: 100% !important;
            justify-content: space-between !important;
            flex-wrap: wrap !important;
            gap: 8px !important;
          }
          .appt-bulk-bar {
            width: 100% !important;
            justify-content: space-between !important;
            border-radius: 12px !important;
            padding: 6px 10px !important;
            gap: 8px !important;
          }

          /* Swap desktop table for native mobile cards */
          .appt-table-wrap { display: none !important; }
          .appt-mobile-list {
            display: flex;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
          }
          .appt-mobile-selectbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 8px 10px;
            border-radius: 10px;
            background: var(--admin-bg, #F8FAFC);
            border: 1px solid var(--admin-border, #E2E8F0);
            cursor: pointer;
          }
          .appt-mobile-card {
            background: var(--admin-card-bg, #FFFFFF);
            border: 1px solid var(--admin-border, #E2E8F0);
            border-left-width: 4px;
            border-radius: 12px;
            padding: 11px;
            box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          }
          .appt-mobile-card.selected {
            background: rgba(16, 185, 129, 0.05);
            border-color: #6EE7B7;
          }
          .appt-mcard-head {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
          }
          .appt-mcard-avatar {
            width: 34px;
            height: 34px;
            border-radius: 9px;
            background: var(--admin-bg, #F1F5F9);
            border: 1px solid var(--admin-border, #E2E8F0);
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 800;
            font-size: 13px;
            color: var(--admin-text, #0F172A);
            flex-shrink: 0;
          }
          .appt-mcard-patient {
            font-weight: 800;
            font-size: 13.5px;
            color: var(--admin-text, #0F172A);
            display: flex;
            align-items: center;
            gap: 5px;
            line-height: 1.25;
            min-width: 0;
          }
          .admin-content .appt-list-page .appt-mcard-grid {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 6px !important;
            margin-top: 9px !important;
          }
          .appt-mcard-box {
            background: var(--admin-bg, #F8FAFC);
            border: 1px solid var(--admin-border, #E2E8F0);
            border-radius: 8px;
            padding: 6px 8px;
            min-width: 0;
          }
          .appt-mcard-box-lbl {
            font-size: 9.5px;
            font-weight: 700;
            color: var(--admin-text-muted, #64748B);
            text-transform: uppercase;
            letter-spacing: 0.02em;
          }
          .appt-mcard-box-val {
            font-size: 11.5px;
            font-weight: 700;
            color: var(--admin-text, #0F172A);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            margin-top: 2px;
          }
          .appt-mcard-booker {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            flex-wrap: wrap;
            margin-top: 7px;
            padding: 5px 8px;
            border-radius: 7px;
            background: var(--admin-bg, #F8FAFC);
          }
          .appt-mcard-paystatus {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            margin-top: 8px;
            padding-top: 8px;
            border-top: 1px dashed var(--admin-border, #E2E8F0);
          }
          .appt-mcard-footer {
            display: flex;
            align-items: center;
            gap: 6px;
            margin-top: 9px;
            padding-top: 8px;
            border-top: 1px solid var(--admin-border, #F1F5F9);
          }
          .appt-mact-btn {
            flex: 1 1 0;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            padding: 6px 8px;
            border-radius: 8px;
            font-size: 11.5px;
            font-weight: 700;
            text-decoration: none;
            white-space: nowrap;
            border: 1px solid transparent;
          }
          .appt-mact-view {
            background: #EFF6FF;
            color: #2563EB;
            border-color: #BFDBFE;
          }
          .appt-mact-edit {
            background: #FEF3C7;
            color: #B45309;
            border-color: #FDE68A;
          }
          .appt-mact-rx {
            background: rgba(0, 168, 140, 0.1);
            color: #00876D;
            border-color: rgba(0, 168, 140, 0.3);
            font-weight: 800;
          }
          .appt-mact-rx-locked {
            background: #F8FAFC;
            color: #94A3B8;
            border-color: #E2E8F0;
            opacity: 0.7;
          }
          .appt-mact-del {
            width: 32px;
            height: 31px;
            padding: 0;
            border-radius: 8px;
            background: #FEF2F2;
            color: #DC2626;
            border: 1px solid #FECACA;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            flex-shrink: 0;
            font-size: 13px;
          }
        }
      `}} />
    </div>
  )
}
