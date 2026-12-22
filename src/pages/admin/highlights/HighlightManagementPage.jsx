import React, { useState, useEffect, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-hot-toast'
import {
  Star,
  Building2,
  Video,
  Plus,
  Search,
  X,
  Check,
  Trash2,
  Pencil,
  RefreshCw,
  MapPin,
  Stethoscope,
  Sparkles,
  AlertCircle,
  Loader2,
  Users,
} from 'lucide-react'
import { TableSkeleton } from '../../../components/common/Skeletons'
import { getMediaUrl } from '../../../utils/mediaUtils'
import {
  getDoctors,
  updateDoctor,
  getHospitals,
  updateHospital,
} from '../../../api/adminApi'
import { queryKeys } from '../../../lib/queryKeys'
import useDebounce from '../../../hooks/useDebounce'
import DeleteModal from '../../../components/admin/DeleteModal'

const TABS = {
  DOCTORS: 'doctors',
  HOSPITALS: 'hospitals',
  TELEMEDICINE: 'telemedicine',
}

const TAB_CONFIG = {
  [TABS.DOCTORS]: {
    label: 'Top 10 Doctors',
    mobileLabel: 'Top Doctors',
    heading: 'Featured Top 10 Doctors',
    modalTitle: 'Add Doctors to Top 10',
    entityLabel: 'Doctor',
    entityPlural: 'doctors',
    limit: 10,
    accent: '#00A88C',
  },
  [TABS.HOSPITALS]: {
    label: 'Top 10 Hospitals',
    mobileLabel: 'Top Hospitals',
    heading: 'Featured Top 10 Hospitals',
    modalTitle: 'Add Hospitals to Top 10',
    entityLabel: 'Hospital',
    entityPlural: 'hospitals',
    limit: 10,
    accent: '#00A88C',
  },
  [TABS.TELEMEDICINE]: {
    label: 'Telemedicine',
    mobileLabel: 'Telemedicine',
    heading: 'Telemedicine Specialists',
    modalTitle: 'Add Telemedicine Specialists',
    entityLabel: 'Doctor',
    entityPlural: 'doctors',
    limit: null,
    accent: '#4F46E5',
  },
}

const extractListAndMeta = (res) => {
  const payload = res?.data
  if (Array.isArray(payload?.data)) {
    return {
      list: payload.data,
      meta: payload.meta || {
        current_page: 1,
        last_page: 1,
        total: payload.data.length,
      },
    }
  }
  if (Array.isArray(payload?.data?.data)) {
    return {
      list: payload.data.data,
      meta: {
        current_page: payload.data.current_page || 1,
        last_page: payload.data.last_page || 1,
        total: payload.data.total ?? payload.data.data.length,
      },
    }
  }
  return { list: [], meta: { current_page: 1, last_page: 1, total: 0 } }
}

export default function HighlightManagementPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const queryClient = useQueryClient()
  const initialTab = searchParams.get('tab')
  const [activeTab, setActiveTab] = useState(
    initialTab && Object.values(TABS).includes(initialTab) ? initialTab : TABS.DOCTORS
  )

  const currentConfig = TAB_CONFIG[activeTab]
  const isHospitalTab = activeTab === TABS.HOSPITALS

  // Sync state when URL changes externally (Back / Forward)
  useEffect(() => {
    const t = searchParams.get('tab')
    if (t && Object.values(TABS).includes(t) && t !== activeTab) {
      setActiveTab(t)
    }
  }, [searchParams])

  // Sync tab changes to URL
  useEffect(() => {
    const next = new URLSearchParams()
    if (activeTab && activeTab !== TABS.DOCTORS) {
      next.set('tab', activeTab)
    }
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true })
    }
  }, [activeTab, searchParams, setSearchParams])

  // Featured list query (uses admin_view: 1 so all admin records appear)
  const {
    data: items = [],
    isLoading: loading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: queryKeys.highlights.list({ tab: activeTab }),
    queryFn: async () => {
      let res
      if (activeTab === TABS.DOCTORS) {
        res = await getDoctors({ top_10: 1, per_page: 50, admin_view: 1 })
      } else if (activeTab === TABS.HOSPITALS) {
        res = await getHospitals({ top_10: 1, per_page: 50, admin_view: 1 })
      } else {
        res = await getDoctors({ available_telemedicine: 'yes', per_page: 50, admin_view: 1 })
      }
      return extractListAndMeta(res).list
    },
    staleTime: 60 * 1000,
  })

  const existingIdSet = useMemo(() => new Set(items.map(i => String(i.id))), [items])

  // ── Picker Modal State ───────────────────────────────────────────────────────
  const [showPicker, setShowPicker] = useState(false)
  const [pickerSearch, setPickerSearch] = useState('')
  const [pickerOnlyAvailable, setPickerOnlyAvailable] = useState(false)
  const [pickerItems, setPickerItems] = useState([])
  const [pickerMeta, setPickerMeta] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [pickerLoading, setPickerLoading] = useState(false)
  const [pickerLoadingMore, setPickerLoadingMore] = useState(false)
  const [pickerError, setPickerError] = useState(null)
  const [togglingIds, setTogglingIds] = useState(() => new Set())

  const debouncedPickerSearch = useDebounce(pickerSearch, 300)

  // Reset picker when switching tabs
  useEffect(() => {
    setShowPicker(false)
    setPickerSearch('')
    setPickerOnlyAvailable(false)
    setPickerItems([])
    setPickerError(null)
  }, [activeTab])

  // Fetch picker candidates whenever modal opens or search changes
  const fetchPickerPage = async (pageNum = 1, append = false) => {
    if (append) setPickerLoadingMore(true)
    else setPickerLoading(true)
    setPickerError(null)

    try {
      const params = {
        admin_view: 1,
        per_page: 20,
        page: pageNum,
      }
      if (debouncedPickerSearch.trim()) {
        params.search = debouncedPickerSearch.trim()
      }

      const res = isHospitalTab ? await getHospitals(params) : await getDoctors(params)
      const { list, meta } = extractListAndMeta(res)

      setPickerItems(prev => {
        if (!append) return list
        const seen = new Set(prev.map(x => String(x.id)))
        return [...prev, ...list.filter(x => !seen.has(String(x.id)))]
      })
      setPickerMeta(meta)
    } catch (err) {
      console.error('Highlight Picker Load Error:', err)
      setPickerError(err?.response?.data?.message || `Failed to load ${currentConfig.entityPlural} list.`)
    } finally {
      setPickerLoading(false)
      setPickerLoadingMore(false)
    }
  }

  useEffect(() => {
    if (!showPicker) return
    fetchPickerPage(1, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showPicker, debouncedPickerSearch, activeTab])

  // Close picker on Escape key
  useEffect(() => {
    if (!showPicker) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowPicker(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [showPicker])

  const displayedPickerItems = useMemo(() => {
    if (!pickerOnlyAvailable) return pickerItems
    return pickerItems.filter(item => !existingIdSet.has(String(item.id)))
  }, [pickerItems, pickerOnlyAvailable, existingIdSet])

  // ── Add / Remove Handlers ────────────────────────────────────────────────────
  const [removingItem, setRemovingItem] = useState(null)
  const [processing, setProcessing] = useState(false)

  const mutateHighlightStatus = async (item, enable) => {
    const idKey = String(item.id)
    setTogglingIds(prev => {
      const next = new Set(prev)
      next.add(idKey)
      return next
    })

    try {
      const val = enable ? 'yes' : 'no'
      const formData = new FormData()
      formData.append('_method', 'PUT')

      if (activeTab === TABS.HOSPITALS) {
        formData.append('top_10_hospital', val)
        await updateHospital(item.id, formData)
      } else if (activeTab === TABS.DOCTORS) {
        formData.append('top_10_doctor', val)
        await updateDoctor(item.id, formData)
      } else {
        formData.append('available_telemedicine', val)
        await updateDoctor(item.id, formData)
      }

      toast.success(
        enable
          ? `"${item.name}" added to ${currentConfig.label}`
          : `"${item.name}" removed from ${currentConfig.label}`
      )

      await Promise.all([
        refetch(),
        queryClient.invalidateQueries({ queryKey: queryKeys.highlights.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.doctors.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.hospitals.all }),
      ])
      return true
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        `Could not ${enable ? 'add' : 'remove'} "${item.name}". Please try again.`
      toast.error(msg)
      return false
    } finally {
      setTogglingIds(prev => {
        const next = new Set(prev)
        next.delete(idKey)
        return next
      })
    }
  }

  const handleConfirmRemove = async () => {
    if (!removingItem) return
    setProcessing(true)
    await mutateHighlightStatus(removingItem, false)
    setProcessing(false)
    setRemovingItem(null)
  }

  const renderItemThumb = (item, size = 42) => {
    const src = isHospitalTab
      ? item.photo_url || item.photo || item.hospital_logo
      : item.photo || item.photo_url
    return (
      <div
        className="hl-thumb"
        style={{ width: size, height: size, borderRadius: size >= 40 ? 11 : 9 }}
      >
        {src ? (
          <img src={getMediaUrl(src)} alt={item.name || ''} />
        ) : isHospitalTab ? (
          <Building2 size={Math.round(size * 0.46)} color="#64748b" />
        ) : (
          <Stethoscope size={Math.round(size * 0.46)} color="#64748b" />
        )}
      </div>
    )
  }

  const isTop10LimitReached = Boolean(currentConfig.limit && items.length >= currentConfig.limit)

  return (
    <div className="admin-container hl-page">
      {/* ─── 1. PAGE HEADER ─── */}
      <div className="admin-page-header hl-header">
        <div className="hl-header-text">
          <h2 className="admin-page-title hl-title">Highlight Management</h2>
          <p className="admin-page-subtitle hl-subtitle">
            Manage Top 10 Doctors, Hospitals, and Telemedicine specialists
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="hl-refresh-btn"
          title="Refresh list"
          aria-label="Refresh highlights"
          disabled={loading || isFetching}
        >
          <RefreshCw size={15} className={loading || isFetching ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* ─── 2. SEGMENTED TABS ─── */}
      <div className="hl-tabs-bar" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === TABS.DOCTORS}
          onClick={() => setActiveTab(TABS.DOCTORS)}
          className={`hl-tab-btn ${activeTab === TABS.DOCTORS ? 'active is-emerald' : ''}`}
        >
          <Star size={15} />
          <span className="hl-desktop-text">{TAB_CONFIG[TABS.DOCTORS].label}</span>
          <span className="hl-mobile-text">{TAB_CONFIG[TABS.DOCTORS].mobileLabel}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === TABS.HOSPITALS}
          onClick={() => setActiveTab(TABS.HOSPITALS)}
          className={`hl-tab-btn ${activeTab === TABS.HOSPITALS ? 'active is-emerald' : ''}`}
        >
          <Building2 size={15} />
          <span className="hl-desktop-text">{TAB_CONFIG[TABS.HOSPITALS].label}</span>
          <span className="hl-mobile-text">{TAB_CONFIG[TABS.HOSPITALS].mobileLabel}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === TABS.TELEMEDICINE}
          onClick={() => setActiveTab(TABS.TELEMEDICINE)}
          className={`hl-tab-btn ${activeTab === TABS.TELEMEDICINE ? 'active is-indigo' : ''}`}
        >
          <Video size={15} />
          <span className="hl-desktop-text">{TAB_CONFIG[TABS.TELEMEDICINE].label}</span>
          <span className="hl-mobile-text">{TAB_CONFIG[TABS.TELEMEDICINE].mobileLabel}</span>
        </button>
      </div>

      {/* ─── 3. FEATURED LIST CARD ─── */}
      <div className="admin-card hl-main-card">
        <div className="admin-card-header hl-card-header">
          <div className="hl-card-title-group">
            <h3 className="hl-card-heading">{currentConfig.heading}</h3>
            <span
              className={`hl-count-pill ${
                isTop10LimitReached ? 'is-amber' : activeTab === TABS.TELEMEDICINE ? 'is-indigo' : 'is-emerald'
              }`}
            >
              {currentConfig.limit
                ? `${items.length} / ${currentConfig.limit} Featured`
                : `${items.length} Active`}
            </span>
          </div>

          <button
            type="button"
            className="admin-btn admin-btn-primary hl-add-btn"
            style={activeTab === TABS.TELEMEDICINE ? { background: '#4F46E5', borderColor: '#4F46E5' } : undefined}
            onClick={() => setShowPicker(true)}
          >
            <Plus size={16} />
            <span>Add {currentConfig.entityLabel}</span>
          </button>
        </div>

        <div className="admin-card-body hl-card-body">
          {loading ? (
            <TableSkeleton rows={5} columns={4} />
          ) : items.length === 0 ? (
            <div className="hl-empty-state">
              <div className="hl-empty-icon">
                <Sparkles size={28} />
              </div>
              <h4>List is currently empty</h4>
              <p>
                Click &ldquo;Add {currentConfig.entityLabel}&rdquo; to browse and feature your first{' '}
                {currentConfig.entityLabel.toLowerCase()}.
              </p>
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                onClick={() => setShowPicker(true)}
              >
                <Plus size={15} /> Browse {currentConfig.entityLabel}s
              </button>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="admin-table-wrapper hl-desktop-table">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ width: 52 }}>#</th>
                      <th>Item Details</th>
                      <th>{isHospitalTab ? 'Location' : 'Specialty & Workplace'}</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, idx) => (
                      <tr key={item.id}>
                        <td>
                          <span className="hl-rank-badge">{idx + 1}</span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            {renderItemThumb(item, 44)}
                            <div>
                              <div className="hl-item-name">{item.name}</div>
                              <div className="hl-item-id">ID: #{item.public_id || item.id}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          {isHospitalTab ? (
                            <>
                              <div className="hl-item-meta-primary">{item.district?.name || '—'}</div>
                              <div className="hl-item-meta-secondary">
                                {item.district?.division?.name || item.address || ''}
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="hl-item-meta-primary">{item.specialty?.name || 'General'}</div>
                              <div className="hl-item-meta-secondary">
                                {item.workplace || 'General Practitioner'}
                              </div>
                            </>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 8 }}>
                            <Link
                              to={
                                isHospitalTab
                                  ? `/admin/hospitals/edit/${item.id}`
                                  : `/admin/doctors/edit/${item.id}`
                              }
                              className="admin-btn admin-btn-outline admin-btn-sm hl-action-btn"
                            >
                              <Pencil size={13} /> Edit
                            </Link>
                            <button
                              type="button"
                              className="admin-btn admin-btn-danger admin-btn-sm hl-action-btn"
                              onClick={() => setRemovingItem(item)}
                            >
                              <Trash2 size={13} /> Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Native Cards */}
              <div className="hl-mobile-list">
                {items.map((item, idx) => (
                  <div key={item.id} className="hl-mcard">
                    <div className="hl-mcard-top">
                      <span className="hl-rank-badge">{idx + 1}</span>
                      {renderItemThumb(item, 42)}
                      <div className="hl-mcard-info">
                        <div className="hl-item-name">{item.name}</div>
                        <div className="hl-item-id">ID: #{item.public_id || item.id}</div>
                      </div>
                    </div>

                    <div className="hl-mcard-meta">
                      {isHospitalTab ? (
                        <>
                          <MapPin size={13} />
                          <span>
                            {[item.district?.name, item.district?.division?.name]
                              .filter(Boolean)
                              .join(', ') || item.address || 'Location not set'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Stethoscope size={13} />
                          <span>
                            {item.specialty?.name || 'General'}
                            {item.workplace ? ` • ${item.workplace}` : ''}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="hl-mcard-actions">
                      <Link
                        to={
                          isHospitalTab
                            ? `/admin/hospitals/edit/${item.id}`
                            : `/admin/doctors/edit/${item.id}`
                        }
                        className="admin-btn admin-btn-outline admin-btn-sm hl-mcard-btn"
                      >
                        <Pencil size={13} /> Edit
                      </Link>
                      <button
                        type="button"
                        className="admin-btn admin-btn-danger admin-btn-sm hl-mcard-btn"
                        onClick={() => setRemovingItem(item)}
                      >
                        <Trash2 size={13} /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ─── 4. PROFESSIONAL ADD PICKER MODAL (Desktop Modal + Mobile Bottom Sheet) ─── */}
      {showPicker && (
        <div
          className="hl-modal-backdrop"
          onClick={() => setShowPicker(false)}
          role="dialog"
          aria-modal="true"
          aria-label={currentConfig.modalTitle}
        >
          <div className="hl-picker-modal" onClick={(e) => e.stopPropagation()}>
            <div className="hl-drag-bar" aria-hidden="true">
              <span />
            </div>

            {/* Modal Header */}
            <div className="hl-picker-header">
              <div className="hl-picker-header-left">
                <div className="hl-picker-title-row">
                  <h3>{currentConfig.modalTitle}</h3>
                  <span
                    className={`hl-count-pill ${
                      isTop10LimitReached
                        ? 'is-amber'
                        : activeTab === TABS.TELEMEDICINE
                        ? 'is-indigo'
                        : 'is-emerald'
                    }`}
                  >
                    {currentConfig.limit
                      ? `${items.length} / ${currentConfig.limit}`
                      : `${items.length} Active`}
                  </span>
                </div>
                <p className="hl-picker-sub">
                  Select {currentConfig.entityPlural} below to add or remove from {currentConfig.label}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowPicker(false)}
                className="hl-picker-close"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* Soft Top-10 Limit Notice */}
            {isTop10LimitReached && (
              <div className="hl-limit-banner">
                <AlertCircle size={15} style={{ flexShrink: 0 }} />
                <span>
                  Top 10 limit reached ({items.length}/10). Consider removing an existing item before adding more.
                </span>
              </div>
            )}

            {/* Search & Filter Controls */}
            <div className="hl-picker-controls">
              <div className="hl-search-input-wrap">
                <Search size={15} className="hl-search-icon" />
                <input
                  type="text"
                  className="hl-search-input"
                  placeholder={`Search ${currentConfig.entityLabel.toLowerCase()} by name, ID, ${
                    isHospitalTab ? 'district' : 'specialty'
                  }...`}
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  autoFocus
                />
                {pickerSearch && (
                  <button
                    type="button"
                    className="hl-search-clear"
                    onClick={() => setPickerSearch('')}
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="hl-filter-chips">
                <button
                  type="button"
                  className={`hl-filter-chip ${!pickerOnlyAvailable ? 'active' : ''}`}
                  onClick={() => setPickerOnlyAvailable(false)}
                >
                  All ({pickerMeta.total || pickerItems.length})
                </button>
                <button
                  type="button"
                  className={`hl-filter-chip ${pickerOnlyAvailable ? 'active' : ''}`}
                  onClick={() => setPickerOnlyAvailable(true)}
                >
                  Not Added Yet
                </button>
              </div>
            </div>

            {/* Scrollable Candidate List */}
            <div className="hl-picker-body">
              {pickerLoading ? (
                <div className="hl-picker-skeletons">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="hl-picker-skel-row">
                      <div className="hl-skel-box" style={{ width: 40, height: 40, borderRadius: 10 }} />
                      <div style={{ flex: 1 }}>
                        <div className="hl-skel-box" style={{ width: '55%', height: 13, marginBottom: 6 }} />
                        <div className="hl-skel-box" style={{ width: '38%', height: 11 }} />
                      </div>
                      <div className="hl-skel-box" style={{ width: 72, height: 32, borderRadius: 8 }} />
                    </div>
                  ))}
                </div>
              ) : pickerError ? (
                <div className="hl-picker-empty">
                  <AlertCircle size={28} color="#ef4444" />
                  <div className="hl-picker-empty-title">{pickerError}</div>
                  <button
                    type="button"
                    className="admin-btn admin-btn-outline admin-btn-sm"
                    onClick={() => fetchPickerPage(1, false)}
                  >
                    <RefreshCw size={13} /> Retry
                  </button>
                </div>
              ) : displayedPickerItems.length === 0 ? (
                <div className="hl-picker-empty">
                  <Users size={28} color="#94a3b8" />
                  <div className="hl-picker-empty-title">
                    {pickerSearch.trim()
                      ? `No ${currentConfig.entityPlural} matched "${pickerSearch.trim()}"`
                      : pickerOnlyAvailable
                      ? `All loaded ${currentConfig.entityPlural} are already added`
                      : `No ${currentConfig.entityPlural} found`}
                  </div>
                  {pickerOnlyAvailable && pickerMeta.current_page < pickerMeta.last_page && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-outline admin-btn-sm"
                      onClick={() => fetchPickerPage(pickerMeta.current_page + 1, true)}
                    >
                      Load more {currentConfig.entityPlural}
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="hl-picker-list">
                    {displayedPickerItems.map((item) => {
                      const isAdded = existingIdSet.has(String(item.id))
                      const isBusy = togglingIds.has(String(item.id))

                      return (
                        <div
                          key={item.id}
                          className={`hl-picker-row ${isAdded ? 'is-added' : ''}`}
                        >
                          <div className="hl-picker-row-left">
                            {renderItemThumb(item, 40)}
                            <div className="hl-picker-row-info">
                              <div className="hl-picker-row-name">
                                <span>{item.name}</span>
                                {item.is_active === false && (
                                  <span className="hl-inactive-tag">Inactive</span>
                                )}
                              </div>
                              <div className="hl-picker-row-meta">
                                <span className="hl-picker-id">#{item.public_id || item.id}</span>
                                <span>•</span>
                                <span className="hl-picker-submeta">
                                  {isHospitalTab
                                    ? [item.district?.name, item.district?.division?.name]
                                        .filter(Boolean)
                                        .join(', ') || item.address || 'Hospital'
                                    : [item.specialty?.name, item.workplace]
                                        .filter(Boolean)
                                        .join(' — ') || 'General Practitioner'}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="hl-picker-row-actions">
                            {isAdded ? (
                              <>
                                <span className="hl-added-badge">
                                  <Check size={12} /> Added
                                </span>
                                <button
                                  type="button"
                                  className="hl-picker-remove-btn"
                                  onClick={() => mutateHighlightStatus(item, false)}
                                  disabled={isBusy}
                                  title="Remove from highlights"
                                  aria-label={`Remove ${item.name}`}
                                >
                                  {isBusy ? (
                                    <Loader2 size={13} className="animate-spin" />
                                  ) : (
                                    <Trash2 size={13} />
                                  )}
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="hl-picker-add-btn"
                                style={
                                  activeTab === TABS.TELEMEDICINE
                                    ? { background: '#4F46E5' }
                                    : undefined
                                }
                                onClick={() => mutateHighlightStatus(item, true)}
                                disabled={isBusy}
                              >
                                {isBusy ? (
                                  <Loader2 size={13} className="animate-spin" />
                                ) : (
                                  <>
                                    <Plus size={13} /> Add
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {pickerMeta.current_page < pickerMeta.last_page && (
                    <div className="hl-loadmore-wrap">
                      <button
                        type="button"
                        className="hl-loadmore-btn"
                        disabled={pickerLoadingMore}
                        onClick={() => fetchPickerPage(pickerMeta.current_page + 1, true)}
                      >
                        {pickerLoadingMore ? (
                          <>
                            <Loader2 size={14} className="animate-spin" /> Loading more...
                          </>
                        ) : (
                          <>
                            Load More ({pickerItems.length} of {pickerMeta.total})
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="hl-picker-footer">
              <span className="hl-picker-foot-info">
                Showing {displayedPickerItems.length} of {pickerMeta.total || pickerItems.length}{' '}
                {currentConfig.entityPlural}
              </span>
              <button
                type="button"
                className="admin-btn admin-btn-primary hl-picker-done-btn"
                onClick={() => setShowPicker(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      <DeleteModal
        show={!!removingItem}
        title="Remove from Highlights"
        message={`Are you sure you want to remove "${removingItem?.name}" from ${currentConfig.label}? This will not delete the record, just hide it from the featured section.`}
        onConfirm={handleConfirmRemove}
        onCancel={() => setRemovingItem(null)}
        loading={processing}
        confirmText="Remove"
      />

      <style>{`
        .hl-mobile-text,
        .hl-mobile-list,
        .hl-drag-bar {
          display: none;
        }

        .hl-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
        }
        .hl-refresh-btn {
          width: 38px;
          height: 38px;
          border-radius: 10px;
          border: 1px solid var(--admin-border, #e2e8f0);
          background: var(--admin-card-bg, #ffffff);
          color: var(--admin-text-muted, #64748b);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
          transition: all 0.18s ease;
        }
        .hl-refresh-btn:hover {
          color: var(--admin-primary, #00A88C);
          border-color: var(--admin-primary, #00A88C);
        }

        /* Tabs */
        .hl-tabs-bar {
          display: inline-flex;
          gap: 8px;
          margin-bottom: 20px;
          background: var(--admin-card-bg, #ffffff);
          padding: 6px;
          border-radius: 13px;
          border: 1px solid var(--admin-border, #e2e8f0);
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
        }
        .hl-tab-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 9px 20px;
          border-radius: 9px;
          border: none;
          cursor: pointer;
          font-weight: 700;
          font-size: 13.5px;
          background: transparent;
          color: var(--admin-text-muted, #64748b);
          transition: all 0.18s ease;
          white-space: nowrap;
        }
        .hl-tab-btn:hover:not(.active) {
          background: rgba(148, 163, 184, 0.1);
          color: var(--admin-text, #1e293b);
        }
        .hl-tab-btn.active.is-emerald {
          background: var(--admin-primary, #00A88C);
          color: #ffffff;
          box-shadow: 0 3px 10px rgba(0, 168, 140, 0.25);
        }
        .hl-tab-btn.active.is-indigo {
          background: #4F46E5;
          color: #ffffff;
          box-shadow: 0 3px 10px rgba(79, 70, 229, 0.25);
        }

        /* Card Header */
        .hl-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .hl-card-title-group {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .hl-card-heading {
          margin: 0;
          font-size: 18px;
          font-weight: 800;
          color: var(--admin-text, #1A1D2E);
        }
        .hl-count-pill {
          display: inline-flex;
          align-items: center;
          font-size: 11.5px;
          font-weight: 700;
          padding: 3px 10px;
          border-radius: 999px;
        }
        .hl-count-pill.is-emerald {
          background: rgba(0, 168, 140, 0.12);
          color: #008972;
        }
        .hl-count-pill.is-indigo {
          background: rgba(79, 70, 229, 0.12);
          color: #4F46E5;
        }
        .hl-count-pill.is-amber {
          background: rgba(245, 158, 11, 0.15);
          color: #b45309;
        }
        .hl-add-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-weight: 700;
        }

        /* Thumb & Table Cells */
        .hl-thumb {
          background: var(--admin-bg, #f1f5f9);
          border: 1px solid var(--admin-border, #e2e8f0);
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .hl-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .hl-rank-badge {
          width: 26px;
          height: 26px;
          border-radius: 8px;
          background: rgba(0, 168, 140, 0.1);
          color: #008972;
          font-size: 12px;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .hl-item-name {
          font-weight: 700;
          font-size: 14px;
          color: var(--admin-text, #1A1D2E);
          line-height: 1.3;
        }
        .hl-item-id {
          font-size: 11px;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          color: var(--admin-text-muted, #94a3b8);
          margin-top: 2px;
        }
        .hl-item-meta-primary {
          font-weight: 600;
          font-size: 13.5px;
          color: var(--admin-text, #1e293b);
        }
        .hl-item-meta-secondary {
          font-size: 12px;
          color: var(--admin-text-muted, #64748b);
          margin-top: 2px;
        }
        .hl-action-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }

        /* Empty state */
        .hl-empty-state {
          padding: 64px 20px;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
        }
        .hl-empty-icon {
          width: 56px;
          height: 56px;
          border-radius: 16px;
          background: rgba(0, 168, 140, 0.1);
          color: #00A88C;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 6px;
        }
        .hl-empty-state h4 {
          margin: 0;
          font-size: 16px;
          font-weight: 800;
          color: var(--admin-text, #1A1D2E);
        }
        .hl-empty-state p {
          margin: 0 0 10px 0;
          font-size: 13px;
          color: var(--admin-text-muted, #64748b);
          max-width: 360px;
        }

        /* ─── PICKER MODAL ─── */
        .hl-modal-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.55);
          backdrop-filter: blur(4px);
          z-index: 1050;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          animation: hlFadeIn 0.16s ease;
        }
        @keyframes hlFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .hl-picker-modal {
          width: 100%;
          max-width: 600px;
          max-height: 85vh;
          background: var(--admin-card-bg, #ffffff);
          border: 1px solid var(--admin-border, #e2e8f0);
          border-radius: 18px;
          box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25);
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .hl-picker-header {
          padding: 18px 20px 14px;
          border-bottom: 1px solid var(--admin-border, #e2e8f0);
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          flex-shrink: 0;
        }
        .hl-picker-header-left {
          flex: 1;
          min-width: 0;
        }
        .hl-picker-title-row {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .hl-picker-title-row h3 {
          margin: 0;
          font-size: 17px;
          font-weight: 800;
          color: var(--admin-text, #1A1D2E);
        }
        .hl-picker-sub {
          margin: 4px 0 0;
          font-size: 12.5px;
          color: var(--admin-text-muted, #64748b);
        }
        .hl-picker-close {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          border: 1px solid var(--admin-border, #e2e8f0);
          background: var(--admin-bg, #f8fafc);
          color: var(--admin-text-muted, #64748b);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
        }
        .hl-picker-close:hover {
          color: var(--admin-text, #0f172a);
        }

        .hl-limit-banner {
          margin: 12px 20px 0;
          padding: 9px 12px;
          border-radius: 10px;
          background: rgba(245, 158, 11, 0.12);
          border: 1px solid rgba(245, 158, 11, 0.3);
          color: #b45309;
          font-size: 12px;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }

        .hl-picker-controls {
          padding: 14px 20px 12px;
          border-bottom: 1px solid var(--admin-border, #e2e8f0);
          display: flex;
          flex-direction: column;
          gap: 10px;
          flex-shrink: 0;
          background: var(--admin-bg, #f8fafc);
        }
        .hl-search-input-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }
        .hl-search-icon {
          position: absolute;
          left: 12px;
          color: var(--admin-text-muted, #94a3b8);
          pointer-events: none;
        }
        .hl-search-input {
          width: 100%;
          padding: 10px 36px 10px 36px;
          border-radius: 10px;
          border: 1.5px solid var(--admin-border, #cbd5e1);
          background: var(--admin-card-bg, #ffffff);
          color: var(--admin-text, #1e293b);
          font-size: 13.5px;
          outline: none;
          transition: border-color 0.18s;
        }
        .hl-search-input:focus {
          border-color: var(--admin-primary, #00A88C);
        }
        .hl-search-clear {
          position: absolute;
          right: 10px;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          border: none;
          background: rgba(148, 163, 184, 0.2);
          color: var(--admin-text-muted, #64748b);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .hl-filter-chips {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .hl-filter-chip {
          padding: 5px 12px;
          border-radius: 999px;
          border: 1px solid var(--admin-border, #cbd5e1);
          background: var(--admin-card-bg, #ffffff);
          color: var(--admin-text-muted, #64748b);
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s;
        }
        .hl-filter-chip.active {
          background: #0f172a;
          border-color: #0f172a;
          color: #ffffff;
        }

        .hl-picker-body {
          flex: 1;
          overflow-y: auto;
          padding: 12px 16px;
          min-height: 240px;
          -webkit-overflow-scrolling: touch;
        }
        .hl-picker-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .hl-picker-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 10px 12px;
          border-radius: 12px;
          border: 1px solid var(--admin-border, #e2e8f0);
          background: var(--admin-card-bg, #ffffff);
          transition: border-color 0.15s, background 0.15s;
        }
        .hl-picker-row:hover {
          border-color: rgba(0, 168, 140, 0.45);
          background: rgba(0, 168, 140, 0.025);
        }
        .hl-picker-row.is-added {
          background: rgba(16, 185, 129, 0.05);
          border-color: rgba(16, 185, 129, 0.3);
        }
        .hl-picker-row-left {
          display: flex;
          align-items: center;
          gap: 11px;
          flex: 1;
          min-width: 0;
        }
        .hl-picker-row-info {
          flex: 1;
          min-width: 0;
        }
        .hl-picker-row-name {
          font-size: 13.5px;
          font-weight: 700;
          color: var(--admin-text, #1A1D2E);
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        .hl-inactive-tag {
          font-size: 10px;
          font-weight: 700;
          padding: 1px 6px;
          border-radius: 999px;
          background: rgba(239, 68, 68, 0.12);
          color: #ef4444;
        }
        .hl-picker-row-meta {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 11.5px;
          color: var(--admin-text-muted, #64748b);
          margin-top: 2px;
          overflow: hidden;
        }
        .hl-picker-id {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 11px;
          flex-shrink: 0;
        }
        .hl-picker-submeta {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .hl-picker-row-actions {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
        }
        .hl-picker-add-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          padding: 7px 13px;
          border-radius: 9px;
          border: none;
          background: var(--admin-primary, #00A88C);
          color: #ffffff;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          min-width: 68px;
          transition: opacity 0.15s;
        }
        .hl-picker-add-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }
        .hl-added-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 5px 10px;
          border-radius: 999px;
          background: rgba(16, 185, 129, 0.14);
          color: #059669;
          font-size: 11.5px;
          font-weight: 700;
        }
        .hl-picker-remove-btn {
          width: 30px;
          height: 30px;
          border-radius: 8px;
          border: 1px solid rgba(239, 68, 68, 0.25);
          background: rgba(239, 68, 68, 0.08);
          color: #ef4444;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .hl-picker-remove-btn:hover {
          background: rgba(239, 68, 68, 0.16);
        }

        .hl-picker-skeletons {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .hl-picker-skel-row {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 12px;
          border-radius: 12px;
          border: 1px solid var(--admin-border, #e2e8f0);
        }
        .hl-skel-box {
          background: linear-gradient(90deg, rgba(148,163,184,0.14) 25%, rgba(148,163,184,0.25) 50%, rgba(148,163,184,0.14) 75%);
          background-size: 200% 100%;
          animation: hlShimmer 1.3s infinite;
          border-radius: 6px;
        }
        @keyframes hlShimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }

        .hl-picker-empty {
          padding: 48px 16px;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }
        .hl-picker-empty-title {
          font-size: 13.5px;
          font-weight: 600;
          color: var(--admin-text-muted, #64748b);
        }

        .hl-loadmore-wrap {
          display: flex;
          justify-content: center;
          margin-top: 12px;
        }
        .hl-loadmore-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 16px;
          border-radius: 9px;
          border: 1px solid var(--admin-border, #cbd5e1);
          background: var(--admin-bg, #f8fafc);
          color: var(--admin-text, #1e293b);
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
        }

        .hl-picker-footer {
          padding: 12px 20px;
          border-top: 1px solid var(--admin-border, #e2e8f0);
          background: var(--admin-card-bg, #ffffff);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-shrink: 0;
        }
        .hl-picker-foot-info {
          font-size: 12px;
          color: var(--admin-text-muted, #64748b);
          font-weight: 600;
        }
        .hl-picker-done-btn {
          padding: 8px 22px;
          font-weight: 700;
        }

        /* ─── MOBILE VIEW (≤640px) ─── */
        @media (max-width: 640px) {
          .hl-page {
            padding: 0 0 24px !important;
          }
          .hl-desktop-text {
            display: none !important;
          }
          .hl-mobile-text {
            display: inline !important;
          }

          .hl-header {
            margin-bottom: 12px !important;
          }
          .hl-title {
            font-size: 18px !important;
            line-height: 1.25 !important;
          }
          .hl-subtitle {
            font-size: 12px !important;
            margin-top: 3px !important;
          }
          .hl-refresh-btn {
            width: 36px;
            height: 36px;
          }

          /* 3-col Segmented Tabs */
          .hl-tabs-bar {
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
            width: 100% !important;
            gap: 4px !important;
            padding: 4px !important;
            margin-bottom: 12px !important;
          }
          .hl-tab-btn {
            padding: 9px 4px !important;
            font-size: 11.5px !important;
            gap: 4px !important;
            border-radius: 8px !important;
          }

          /* Featured Card Header */
          .hl-card-header {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 10px !important;
            padding: 13px !important;
          }
          .hl-card-title-group {
            justify-content: space-between;
          }
          .hl-card-heading {
            font-size: 15.5px;
          }
          .hl-add-btn {
            width: 100% !important;
            justify-content: center !important;
            min-height: 40px;
          }
          .hl-card-body {
            padding: 12px !important;
          }

          /* Swap Table → Native Cards */
          .hl-desktop-table {
            display: none !important;
          }
          .hl-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
          }
          .hl-mcard {
            border: 1px solid var(--admin-border, #e2e8f0);
            border-radius: 13px;
            padding: 12px;
            background: var(--admin-card-bg, #ffffff);
            display: flex;
            flex-direction: column;
            gap: 10px;
          }
          .hl-mcard-top {
            display: flex;
            align-items: center;
            gap: 10px;
          }
          .hl-mcard-info {
            flex: 1;
            min-width: 0;
          }
          .hl-mcard-meta {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 12px;
            color: var(--admin-text-muted, #64748b);
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
            border-radius: 9px;
            padding: 7px 10px;
          }
          .hl-mcard-meta svg {
            flex-shrink: 0;
          }
          .hl-mcard-actions {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
          }
          .hl-mcard-btn {
            width: 100%;
            justify-content: center !important;
            display: inline-flex !important;
            align-items: center;
            gap: 5px;
            min-height: 36px;
          }

          /* Bottom Sheet Picker Modal */
          .hl-modal-backdrop {
            padding: 0 !important;
            align-items: flex-end !important;
          }
          .hl-picker-modal {
            max-width: 100% !important;
            max-height: 90vh !important;
            border-radius: 20px 20px 0 0 !important;
          }
          .hl-drag-bar {
            display: flex !important;
            justify-content: center;
            padding: 8px 0 2px;
            flex-shrink: 0;
          }
          .hl-drag-bar span {
            width: 38px;
            height: 4px;
            border-radius: 999px;
            background: var(--admin-border, #cbd5e1);
          }
          .hl-picker-header {
            padding: 8px 14px 12px !important;
          }
          .hl-picker-title-row h3 {
            font-size: 15.5px;
          }
          .hl-picker-sub {
            font-size: 11.5px;
          }
          .hl-limit-banner {
            margin: 10px 14px 0;
            font-size: 11.5px;
          }
          .hl-picker-controls {
            padding: 10px 14px !important;
          }
          .hl-search-input {
            font-size: 14px !important;
          }
          .hl-picker-body {
            padding: 10px 12px !important;
          }
          .hl-picker-row {
            padding: 9px 10px;
            gap: 8px;
          }
          .hl-picker-row-name {
            font-size: 13px;
          }
          .hl-picker-add-btn {
            padding: 7px 11px;
            min-width: 60px;
          }
          .hl-added-badge {
            padding: 4px 8px;
            font-size: 11px;
          }
          .hl-picker-footer {
            padding: 10px 14px max(12px, env(safe-area-inset-bottom)) !important;
          }
          .hl-picker-done-btn {
            min-height: 38px;
            padding: 8px 20px;
          }
        }
      `}</style>
    </div>
  )
}
