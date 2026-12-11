import React, { useState, useRef, useEffect, useCallback, memo } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import { useQuery } from '@tanstack/react-query'
import useLocations from '../../hooks/useLocations'
import { useTypewriter } from '../../hooks/useTypewriter'
import { getSpecialties, getDoctors } from '../../api/doctorApi'
import { getHospitals } from '../../api/hospitalApi'
import {
  IconSearch,
  IconMapPin,
  IconChevronDown,
  IconChevronRight,
  IconChevronLeft,
  IconChevronsDown,
  IconUserCheck,
  IconCalendarEvent,
  IconShieldCheck,
  IconHeadset,
  IconStethoscope,
  IconBuildingHospital,
  IconWriting,
  IconX,
  IconCheck,
  IconMicrophone,
  IconAdjustmentsHorizontal,
  IconUsers,
  IconReportMedical,
  IconArrowRight,
  IconHeart,
  IconStarFilled,
  IconActivity,
  IconBroadcast,
  IconPhone,
  IconDeviceTv,
  IconClock,
  IconDroplet,
  IconBuildingStore,
  IconAmbulance,
  IconFlame,
  IconCalendarCheck,
  IconHistory,
  IconTrash,
  IconRotate
} from '@tabler/icons-react'
import { getContent } from '../../utils/contentService'
import { getMediaUrl } from '../../utils/mediaUtils'
import { getDoctorUrl, getBookingUrl } from '../../utils/identifierHelper'
import { useFavorites } from '../../context/FavoritesContext'
import { useAuth } from '../../context/AuthContext'
import { trackLiveSerialByPhone } from '../../api/appointmentApi'
import ScrollReveal from '../common/ScrollReveal'
import QuickLiveSerialModal from '../common/QuickLiveSerialModal'
import VoiceSearchModal from '../common/VoiceSearchModal'
import { useBottomSheetGestures, animateBottomSheetClose } from '../../hooks/useBottomSheetGestures'
import { useRecentlyViewedDoctors, formatRelativeViewedTimeBn } from '../../utils/recentlyViewedDoctors'

// ── Location Popup Picker ───────────────────────────────────────────────────
function LocationPopup({ onClose, onSelect }) {
  const {
    divisions, districts, upazilas, unions,
    selectedDivision, setSelectedDivision,
    selectedDistrict, setSelectedDistrict,
    selectedUpazila, setSelectedUpazila,
    selectedUnion, setSelectedUnion,
    loadingDistricts, loadingUpazilas, loadingUnions
  } = useLocations()

  const [step, setStep] = useState('division')
  const [divisionLabel, setDivisionLabel] = useState('')
  const [districtLabel, setDistrictLabel] = useState('')
  const [upazilaLabel, setUpazilaLabel] = useState('')

  const handleDivisionClick = (div) => {
    setSelectedDivision(div.id)
    setDivisionLabel(div.name || div.bangla_name)
    setStep('district')
  }

  const handleDistrictClick = (dist) => {
    setSelectedDistrict(dist.id)
    setDistrictLabel(dist.name || dist.bangla_name)
    setStep('upazila')
  }

  const handleUpazilaClick = (upz) => {
    setSelectedUpazila(upz.id)
    setUpazilaLabel(upz.name || upz.bangla_name)
    setStep('union')
  }

  const handleUnionClick = (union) => {
    setSelectedUnion(union.id)
    const label = `${divisionLabel} > ${districtLabel} > ${upazilaLabel} > ${union.name || union.bangla_name}`
    onSelect({ division_id: selectedDivision, district_id: selectedDistrict, upazila_id: selectedUpazila, union_id: union.id, label })
    onClose()
  }

  const handleConfirmWithoutUnion = () => {
    let label = divisionLabel
    if (districtLabel) label += ` > ${districtLabel}`
    if (upazilaLabel) label += ` > ${upazilaLabel}`
    onSelect({ division_id: selectedDivision, district_id: selectedDistrict || '', upazila_id: selectedUpazila || '', union_id: '', label })
    onClose()
  }

  // ── Back navigation: go one step back, reset child selections ──
  const goBack = () => {
    if (step === 'district') {
      setSelectedDivision(''); setSelectedDistrict(''); setSelectedUpazila(''); setSelectedUnion('')
      setDivisionLabel(''); setDistrictLabel(''); setUpazilaLabel('')
      setStep('division')
    } else if (step === 'upazila') {
      setSelectedDistrict(''); setSelectedUpazila(''); setSelectedUnion('')
      setDistrictLabel(''); setUpazilaLabel('')
      setStep('district')
    } else if (step === 'union') {
      setSelectedUpazila(''); setSelectedUnion('')
      setUpazilaLabel('')
      setStep('upazila')
    }
  }

  // ── Clickable breadcrumb: jump to any previous step ──
  const goToStep = (targetStep) => {
    const order = ['division', 'district', 'upazila', 'union']
    const currentIdx = order.indexOf(step)
    const targetIdx = order.indexOf(targetStep)
    if (targetIdx >= currentIdx) return
    if (targetStep === 'division') {
      setSelectedDivision(''); setSelectedDistrict(''); setSelectedUpazila(''); setSelectedUnion('')
      setDivisionLabel(''); setDistrictLabel(''); setUpazilaLabel(''); setStep('division')
    } else if (targetStep === 'district') {
      setSelectedDistrict(''); setSelectedUpazila(''); setSelectedUnion('')
      setDistrictLabel(''); setUpazilaLabel(''); setStep('district')
    } else if (targetStep === 'upazila') {
      setSelectedUpazila(''); setSelectedUnion('')
      setUpazilaLabel(''); setStep('upazila')
    }
  }

  const stepLabels = {
    division: 'বিভাগ নির্বাচন করুন',
    district: 'জেলা নির্বাচন করুন',
    upazila: 'উপজেলা নির্বাচন করুন',
    union: 'ইউনিয়ন নির্বাচন করুন'
  }

  const getItems = () => {
    if (step === 'division') return divisions
    if (step === 'district') return districts
    if (step === 'upazila') return upazilas
    if (step === 'union') return unions
    return []
  }

  const isLoading =
    (step === 'district' && loadingDistricts) ||
    (step === 'upazila' && loadingUpazilas) ||
    (step === 'union' && loadingUnions)

  const breadcrumb = [divisionLabel, districtLabel, upazilaLabel].filter(Boolean)
  const breadcrumbSteps = ['division', 'district', 'upazila']

  return (
    <div className="loc-popup-overlay" onClick={onClose}>
      <div className="loc-popup-box" onClick={e => e.stopPropagation()}>

        {/* Header with back button */}
        <div className="loc-popup-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {step !== 'division' && (
              <button className="loc-back-btn" onClick={goBack} title="পেছনে যান">
                <IconChevronLeft size={20} />
              </button>
            )}
            <div>
              <div className="loc-popup-title">{stepLabels[step]}</div>
              {breadcrumb.length > 0 && (
                <div className="loc-breadcrumb">
                  {breadcrumb.map((b, i) => (
                    <span
                      key={i}
                      className="loc-breadcrumb-item"
                      onClick={() => goToStep(breadcrumbSteps[i])}
                    >
                      {i > 0 && <IconChevronRight size={11} style={{ margin: '0 3px', opacity: 0.45 }} />}
                      <span>{b}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {step !== 'division' && (
              <button className="loc-confirm-btn" onClick={handleConfirmWithoutUnion}>
                <IconCheck size={15} />
                <span>নিশ্চিত</span>
              </button>
            )}
            <button className="loc-close-btn" onClick={onClose}>
              <IconX size={18} />
            </button>
          </div>
        </div>

        {/* Step tabs — clicking a done tab jumps back */}
        <div className="loc-steps">
          {['division', 'district', 'upazila', 'union'].map((s, idx) => {
            const labels = ['বিভাগ', 'জেলা', 'উপজেলা', 'ইউনিয়ন']
            const isActive = step === s
            const isDone = (
              (s === 'division' && selectedDivision && step !== 'division') ||
              (s === 'district' && selectedDistrict && step !== 'district') ||
              (s === 'upazila' && selectedUpazila && step !== 'upazila')
            )
            const isClickable = isDone
            return (
              <div
                key={s}
                className={`loc-step-tab ${isActive ? 'active' : ''} ${isDone ? 'done' : ''} ${isClickable ? 'clickable' : ''}`}
                onClick={isClickable ? () => goToStep(s) : undefined}
              >
                <span className="loc-step-num">{idx + 1}</span>
                <span>{labels[idx]}</span>
              </div>
            )
          })}
        </div>

        {/* List */}
        <div className="loc-list">
          {isLoading ? (
            <div className="loc-loading">লোড হচ্ছে...</div>
          ) : getItems().length === 0 ? (
            <div className="loc-empty">কোনো তথ্য পাওয়া যায়নি</div>
          ) : (
            getItems().map((item) => (
              <button
                key={item.id}
                className="loc-item"
                onClick={() => {
                  if (step === 'division') handleDivisionClick(item)
                  else if (step === 'district') handleDistrictClick(item)
                  else if (step === 'upazila') handleUpazilaClick(item)
                  else handleUnionClick(item)
                }}
              >
                <span>{item.name || item.bangla_name}</span>
                {step !== 'union' && <IconChevronRight size={16} className="loc-item-arrow" />}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

// ── Shared Searchable Popup (for Specialties, Hospitals, etc.) ──────────────
function SearchablePopup({ title, placeholder, items, getLabel, onClose, onSelect }) {
  const [query, setQuery] = useState('')
  const inputRef = React.useRef(null)

  // Auto-focus search input when popup opens
  React.useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 80)
  }, [])

  const filtered = query.trim()
    ? items.filter(item => {
        const label = getLabel(item) || ''
        return label.toLowerCase().includes(query.trim().toLowerCase())
      })
    : items

  return (
    <div className="loc-popup-overlay" onClick={onClose}>
      <div className="loc-popup-box" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="loc-popup-header">
          <div className="loc-popup-title">{title}</div>
          <button className="loc-close-btn" onClick={onClose}>
            <IconX size={18} />
          </button>
        </div>

        {/* Search Input */}
        <div className="srch-popup-search">
          <IconSearch size={16} style={{ color: '#A0AEC0', flexShrink: 0 }} />
          <input
            ref={inputRef}
            type="text"
            placeholder={placeholder}
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="srch-popup-input"
          />
          {query && (
            <button onClick={() => setQuery('')} className="srch-popup-clear">
              <IconX size={14} />
            </button>
          )}
        </div>

        {/* Results list */}
        <div className="loc-list">
          {filtered.length === 0 ? (
            <div className="loc-empty">
              {query ? `"${query}" পাওয়া যায়নি` : 'কোনো তথ্য পাওয়া যায়নি'}
            </div>
          ) : (
            filtered.map(item => (
              <button
                key={item.id}
                className="loc-item"
                onClick={() => onSelect(item)}
              >
                <span>{getLabel(item)}</span>
                <IconCheck size={15} className="srch-item-check" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

// ── Unified Location Tab (Unified List View + Search + 4-Level Hierarchy) ────────────────
function UnifiedLocationTab({ locationParams, setLocationParams, locationLabel, setLocationLabel }) {
  const {
    divisions, districts, upazilas, unions,
    selectedDivision, setSelectedDivision,
    selectedDistrict, setSelectedDistrict,
    selectedUpazila, setSelectedUpazila,
    selectedUnion, setSelectedUnion,
    loadingDistricts, loadingUpazilas, loadingUnions
  } = useLocations()

  const [locQuery, setLocQuery] = useState('')
  const [step, setStep] = useState(() => {
    if (locationParams.upazila_id) return 'union'
    if (locationParams.district_id) return 'upazila'
    if (locationParams.division_id) return 'district'
    return 'division'
  })

  const [divName, setDivName] = useState(() => {
    if (!locationLabel) return ''
    return locationLabel.split('>')[0]?.trim() || ''
  })
  const [distName, setDistName] = useState(() => {
    if (!locationLabel) return ''
    return locationLabel.split('>')[1]?.trim() || ''
  })
  const [upzName, setUpzName] = useState(() => {
    if (!locationLabel) return ''
    return locationLabel.split('>')[2]?.trim() || ''
  })

  useEffect(() => {
    if (locationParams.division_id && !selectedDivision) {
      setSelectedDivision(locationParams.division_id)
    }
    if (locationParams.district_id && !selectedDistrict) {
      setSelectedDistrict(locationParams.district_id)
    }
    if (locationParams.upazila_id && !selectedUpazila) {
      setSelectedUpazila(locationParams.upazila_id)
    }
    if (locationParams.union_id && !selectedUnion) {
      setSelectedUnion(locationParams.union_id)
    }
    if (!locationParams.division_id && !locationParams.district_id && !locationParams.upazila_id && !locationParams.union_id) {
      setStep('division')
      setDivName('')
      setDistName('')
      setUpzName('')
    }
  }, [locationParams])

  const handleDivSelect = (div) => {
    setSelectedDivision(div.id)
    setSelectedDistrict('')
    setSelectedUpazila('')
    setSelectedUnion('')
    const name = div.bangla_name || div.name
    setDivName(name)
    setDistName('')
    setUpzName('')
    setLocationParams({ division_id: div.id, district_id: '', upazila_id: '', union_id: '' })
    setLocationLabel(name)
    setLocQuery('')
    setStep('district')
  }

  const handleDistSelect = (dist) => {
    setSelectedDistrict(dist.id)
    setSelectedUpazila('')
    setSelectedUnion('')
    const name = dist.bangla_name || dist.name
    setDistName(name)
    setUpzName('')
    setLocationParams(prev => ({
      ...prev,
      division_id: selectedDivision || prev?.division_id,
      district_id: dist.id,
      upazila_id: '',
      union_id: ''
    }))
    setLocationLabel(`${divName} > ${name}`)
    setLocQuery('')
    setStep('upazila')
  }

  const handleUpzSelect = (upz) => {
    setSelectedUpazila(upz.id)
    setSelectedUnion('')
    const name = upz.bangla_name || upz.name
    setUpzName(name)
    setLocationParams(prev => ({
      ...prev,
      division_id: selectedDivision || prev?.division_id,
      district_id: selectedDistrict || prev?.district_id,
      upazila_id: upz.id,
      union_id: ''
    }))
    setLocationLabel(`${divName} > ${distName} > ${name}`)
    setLocQuery('')
    setStep('union')
  }

  const handleUnionSelect = (union) => {
    const isAlreadySel = String(locationParams.union_id) === String(union.id)
    if (isAlreadySel) {
      setSelectedUnion('')
      setLocationParams(prev => ({
        ...prev,
        division_id: selectedDivision || prev?.division_id,
        district_id: selectedDistrict || prev?.district_id,
        upazila_id: selectedUpazila || prev?.upazila_id,
        union_id: ''
      }))
      setLocationLabel([divName, distName, upzName].filter(Boolean).join(' > '))
      return
    }
    setSelectedUnion(union.id)
    const name = union.bangla_name || union.name
    setLocationParams(prev => ({
      ...prev,
      division_id: selectedDivision || prev?.division_id,
      district_id: selectedDistrict || prev?.district_id,
      upazila_id: selectedUpazila || prev?.upazila_id,
      union_id: union.id
    }))
    setLocationLabel([divName, distName, upzName, name].filter(Boolean).join(' > '))
  }

  const rawItems =
    step === 'division'
      ? (divisions || [])
      : step === 'district'
        ? (districts || [])
        : step === 'upazila'
          ? (upazilas || [])
          : (unions || [])

  const filteredItems = rawItems.filter((item) => {
    if (!locQuery.trim()) return true
    const q = locQuery.trim().toLowerCase()
    const bn = (item.bangla_name || item.name_bn || '').toLowerCase()
    const en = (item.name || '').toLowerCase()
    return bn.includes(q) || en.includes(q)
  })

  const searchPlaceholder =
    step === 'division'
      ? 'বিভাগের নাম লিখে খুঁজুন...'
      : step === 'district'
        ? `${divName ? `${divName}-এর ` : ''}জেলার নাম লিখে খুঁজুন...`
        : step === 'upazila'
          ? `${distName ? `${distName}-এর ` : ''}উপজেলার নাম লিখে খুঁজুন...`
          : `${upzName ? `${upzName}-এর ` : ''}ইউনিয়নের নাম লিখে খুঁজুন...`

  const isLoadingStep =
    (step === 'district' && loadingDistricts) ||
    (step === 'upazila' && loadingUpazilas) ||
    (step === 'union' && loadingUnions)

  return (
    <div className="unified-loc-container" style={{ display: 'flex', flexDirection: 'column', height: '100%', flex: 1, minHeight: 0 }}>
      {/* Search Bar (Consistent with Specialty & Hospital Tabs) */}
      <div className="hero-mobile-specialties-popup-search" style={{ padding: '0 0 10px 0', background: 'transparent', flexShrink: 0 }}>
        <div className="hero-mobile-specialties-search-box" style={{ height: 40, borderRadius: 12 }}>
          <IconSearch size={17} color="#059669" />
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={locQuery}
            onChange={(e) => setLocQuery(e.target.value)}
            className="hero-mobile-specialties-search-input"
          />
          {locQuery && (
            <button
              type="button"
              onClick={() => setLocQuery('')}
              className="hero-mobile-specialties-search-clear"
            >
              <IconX size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Step Breadcrumb / Back Navigation Bar */}
      <div className="unified-loc-nav-bar">
        {step !== 'division' && (
          <button
            type="button"
            className="unified-loc-back-btn"
            onClick={() => {
              setLocQuery('')
              if (step === 'union') {
                setSelectedUnion('')
                setSelectedUpazila('')
                setUpzName('')
                setLocationParams(prev => ({
                  ...prev,
                  division_id: selectedDivision || prev?.division_id || '',
                  district_id: selectedDistrict || prev?.district_id || '',
                  upazila_id: '',
                  union_id: ''
                }))
                setLocationLabel([divName, distName].filter(Boolean).join(' > '))
                setStep('upazila')
              } else if (step === 'upazila') {
                setSelectedUnion('')
                setSelectedUpazila('')
                setSelectedDistrict('')
                setUpzName('')
                setDistName('')
                setLocationParams(prev => ({
                  ...prev,
                  division_id: selectedDivision || prev?.division_id || '',
                  district_id: '',
                  upazila_id: '',
                  union_id: ''
                }))
                setLocationLabel(divName || '')
                setStep('district')
              } else if (step === 'district') {
                setSelectedUnion('')
                setSelectedUpazila('')
                setSelectedDistrict('')
                setSelectedDivision('')
                setUpzName('')
                setDistName('')
                setDivName('')
                setLocationParams({})
                setLocationLabel('')
                setStep('division')
              }
            }}
          >
            <IconChevronLeft size={15} /> পূর্ববর্তী
          </button>
        )}
        <span className="unified-loc-step-title">
          {step === 'division' && 'বিভাগ নির্বাচন করুন'}
          {step === 'district' && `${divName} · জেলা নির্বাচন করুন`}
          {step === 'upazila' && `${distName} · উপজেলা নির্বাচন করুন`}
          {step === 'union' && `${upzName} · ইউনিয়ন নির্বাচন করুন`}
        </span>
      </div>

      {/* Unified List View */}
      <div className="unified-hospital-list">
        {isLoadingStep ? (
          <div style={{ padding: '28px 0', textAlign: 'center', color: '#64748B', fontSize: 13 }}>
            {step === 'district' ? 'জেলা লোড হচ্ছে...' : step === 'upazila' ? 'উপজেলা লোড হচ্ছে...' : 'ইউনিয়ন লোড হচ্ছে...'}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="hero-mobile-specialties-empty">
            <IconMapPin size={30} color="#94A3B8" />
            <div>
              {step === 'union' && !locQuery.trim()
                ? 'এই উপজেলায় আলাদা ইউনিয়ন তালিকা নেই — নিচের "ডাক্তার খুঁজুন" বাটনে চাপুন'
                : 'কোনো অবস্থান পাওয়া যায়নি'}
            </div>
          </div>
        ) : (
          filteredItems.map((item) => {
            const bnName = item.bangla_name || item.name_bn || item.name
            const enName = item.name && item.name !== bnName ? item.name : ''
            const isSel =
              (step === 'division' && String(locationParams.division_id) === String(item.id)) ||
              (step === 'district' && String(locationParams.district_id) === String(item.id)) ||
              (step === 'upazila' && String(locationParams.upazila_id) === String(item.id)) ||
              (step === 'union' && String(locationParams.union_id) === String(item.id))

            return (
              <div
                key={item.id}
                className={`unified-hospital-card ${isSel ? 'active' : ''}`}
                onClick={() => {
                  if (step === 'division') handleDivSelect(item)
                  else if (step === 'district') handleDistSelect(item)
                  else if (step === 'upazila') handleUpzSelect(item)
                  else handleUnionSelect(item)
                }}
              >
                <div className="unified-hospital-icon-box">
                  <IconMapPin size={19} color={isSel ? '#00803D' : '#059669'} stroke={2.1} />
                </div>
                <div className="unified-hospital-info">
                  <div className="unified-hospital-name">{bnName}</div>
                  {enName && <div className="unified-hospital-sub">{enName}</div>}
                </div>
                {step === 'union' ? (
                  isSel ? (
                    <div className="unified-check-circle active">
                      <IconCheck size={14} color="#FFFFFF" stroke={3} />
                    </div>
                  ) : (
                    <div className="unified-check-circle" />
                  )
                ) : (
                  <div className="unified-loc-row-right">
                    {isSel && (
                      <span className="unified-loc-sel-dot">
                        <IconCheck size={12} color="#FFFFFF" stroke={3} />
                      </span>
                    )}
                    <IconChevronRight size={17} color={isSel ? '#059669' : '#94A3B8'} stroke={2.2} />
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

// ── Unified Specialty Tab (Unified List View) ──────────────────────
function UnifiedSpecialtyTab({
  activeSpecialtiesList,
  selectedSpecialty,
  setSelectedSpecialty,
  specialtyLabel,
  setSpecialtyLabel,
  getMobileSpecialtyMeta
}) {
  const [specQuery, setSpecQuery] = useState('')

  const filtered = activeSpecialtiesList.filter(s => {
    if (!specQuery.trim()) return true
    const q = specQuery.trim().toLowerCase()
    const bn = (s.name_bn || s.title_bn || s.name || '').toLowerCase()
    const en = (s.name_en || s.title_en || s.name || '').toLowerCase()
    return bn.includes(q) || en.includes(q)
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', flex: 1, minHeight: 0 }}>
      <div className="hero-mobile-specialties-popup-search" style={{ padding: '0 0 10px 0', background: 'transparent', flexShrink: 0 }}>
        <div className="hero-mobile-specialties-search-box" style={{ height: 40, borderRadius: 12 }}>
          <IconSearch size={17} color="#059669" />
          <input
            type="text"
            placeholder="বিভাগের নাম খুঁজুন (মেডিসিন, হৃদরোগ...)"
            value={specQuery}
            onChange={(e) => setSpecQuery(e.target.value)}
            className="hero-mobile-specialties-search-input"
          />
          {specQuery && (
            <button
              type="button"
              onClick={() => setSpecQuery('')}
              className="hero-mobile-specialties-search-clear"
            >
              <IconX size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="unified-hospital-list">
        {filtered.map(spec => {
          const meta = getMobileSpecialtyMeta(spec)
          const displayName = spec.name_bn || spec.name || meta.name
          const enSub = (spec.name && spec.name !== displayName) ? spec.name : (spec.name_en && spec.name_en !== displayName ? spec.name_en : '')
          const isSel = String(selectedSpecialty) === String(spec.id) || specialtyLabel === displayName
          return (
            <div
              key={spec.id || meta.name}
              className={`unified-hospital-card ${isSel ? 'active' : ''}`}
              onClick={() => {
                if (isSel) {
                  setSelectedSpecialty('')
                  setSpecialtyLabel('')
                } else {
                  setSelectedSpecialty(spec.id)
                  setSpecialtyLabel(displayName)
                }
              }}
            >
              <div
                className="unified-spec-list-icon"
                style={{
                  background: `linear-gradient(145deg, #FFFFFF 0%, ${meta.bg || '#ECFDF5'} 45%, ${meta.border || '#D1FAE5'} 100%)`,
                }}
              >
                {meta.icon}
              </div>
              <div className="unified-hospital-info">
                <div className="unified-hospital-name">{displayName}</div>
                {enSub && <div className="unified-hospital-sub">{enSub}</div>}
              </div>
              {isSel ? (
                <div className="unified-check-circle active">
                  <IconCheck size={14} color="#FFFFFF" stroke={3} />
                </div>
              ) : (
                <div className="unified-check-circle" />
              )}
            </div>
          )
        })}
        {filtered.length === 0 && (
          <div className="hero-mobile-specialties-empty">
            <IconSearch size={30} color="#94A3B8" />
            <div>কোনো বিশেষজ্ঞ বিভাগ পাওয়া যায়নি</div>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Unified Hospital Tab (Unified List View) ───────────────────────
function UnifiedHospitalTab({
  hospitals,
  selectedHospital,
  setSelectedHospital,
  hospitalLabel,
  setHospitalLabel
}) {
  const [hospQuery, setHospQuery] = useState('')

  const filteredHospitals = (hospitals || []).filter(h => {
    if (!hospQuery.trim()) return true
    const q = hospQuery.trim().toLowerCase()
    const bn = (h.name_bn || h.name || '').toLowerCase()
    const en = (h.name || '').toLowerCase()
    const loc = (h.address || h.city || '').toLowerCase()
    return bn.includes(q) || en.includes(q) || loc.includes(q)
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', flex: 1, minHeight: 0 }}>
      <div className="hero-mobile-specialties-popup-search" style={{ padding: '0 0 10px 0', background: 'transparent', flexShrink: 0 }}>
        <div className="hero-mobile-specialties-search-box" style={{ height: 40, borderRadius: 12 }}>
          <IconSearch size={17} color="#059669" />
          <input
            type="text"
            placeholder="হাসপাতালের নাম লিখে খুঁজুন..."
            value={hospQuery}
            onChange={(e) => setHospQuery(e.target.value)}
            className="hero-mobile-specialties-search-input"
          />
          {hospQuery && (
            <button
              type="button"
              onClick={() => setHospQuery('')}
              className="hero-mobile-specialties-search-clear"
            >
              <IconX size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="unified-hospital-list">
        {filteredHospitals.map(h => {
          const isSel = String(selectedHospital) === String(h.id) || hospitalLabel === (h.name_bn || h.name)
          return (
            <div
              key={h.id}
              className={`unified-hospital-card ${isSel ? 'active' : ''}`}
              onClick={() => {
                if (isSel) {
                  setSelectedHospital('')
                  setHospitalLabel('')
                } else {
                  setSelectedHospital(h.id)
                  setHospitalLabel(h.name_bn || h.name)
                }
              }}
            >
              <div className="unified-hospital-icon-box">
                <IconBuildingHospital size={20} color={isSel ? '#00803D' : '#00B875'} />
              </div>
              <div className="unified-hospital-info">
                <div className="unified-hospital-name">{h.name_bn || h.name}</div>
                {(h.address || h.city) && (
                  <div className="unified-hospital-sub">{h.address || h.city}</div>
                )}
              </div>
              {isSel ? (
                <div className="unified-check-circle active">
                  <IconCheck size={14} color="#FFFFFF" stroke={3} />
                </div>
              ) : (
                <div className="unified-check-circle" />
              )}
            </div>
          )
        })}
        {filteredHospitals.length === 0 && (
          <div className="hero-mobile-specialties-empty">
            <IconBuildingHospital size={32} color="#94A3B8" />
            <div>কোনো হাসপাতাল পাওয়া যায়নি</div>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Mobile Home Search Typing Phrases ──────────────────────────────
const HOME_SEARCH_PHRASES_MOBILE = [
  'ডাক্তার খুঁজুন... (মেডিসিন)',
  'ডাক্তারের নাম লিখুন...',
  'হাসপাতাল খুঁজুন... (স্কয়ার)',
  'বিশেষজ্ঞতা দিয়ে খুঁজুন...',
  'এলাকা খুঁজুন... (ধানমন্ডি)',
  'ডাক্তার বা হাসপাতাল খুঁজুন...'
]

// ── Main Hero Section ───────────────────────────────────────────────
const HeroSection = memo(function HeroSection({ stats: propStats }) {
  const navigate = useNavigate()
  const animatedPlaceholder = useTypewriter(HOME_SEARCH_PHRASES_MOBILE, 70, 35, 1800)
  const [cms, setCms] = useState(getContent())
  useEffect(() => {
    const update = () => setCms(getContent())
    window.addEventListener('cms-updated', update)
    return () => window.removeEventListener('cms-updated', update)
  }, [])
  const hero = cms.hero || {}

  const line2Text = 'ডাক্তার বুকিং, এখন আরো সহজ ও দ্রুত'
  const [typedLine2, setTypedLine2] = useState('')

  useEffect(() => {
    let isMounted = true
    let charIndex = 0
    let isDeleting = false
    let timeoutId = null

    function typeLoop() {
      if (!isMounted) return

      if (!isDeleting) {
        setTypedLine2(line2Text.slice(0, charIndex))
        if (charIndex < line2Text.length) {
          charIndex++
          timeoutId = setTimeout(typeLoop, 85) // Smooth writing speed
        } else {
          isDeleting = true
          timeoutId = setTimeout(typeLoop, 3200) // Stay visible for 3.2s
        }
      } else {
        setTypedLine2(line2Text.slice(0, charIndex))
        if (charIndex > 0) {
          charIndex--
          timeoutId = setTimeout(typeLoop, 40)
        } else {
          isDeleting = false
          timeoutId = setTimeout(typeLoop, 500)
        }
      }
    }

    typeLoop()

    return () => {
      isMounted = false
      if (timeoutId) clearTimeout(timeoutId)
    }
  }, [line2Text])

  const [showLocationPopup, setShowLocationPopup] = useState(false)
  const [locationLabel, setLocationLabel] = useState('')
  const [locationParams, setLocationParams] = useState({})

  const [showSpecialtyPopup, setShowSpecialtyPopup] = useState(false)
  const [specialtyLabel, setSpecialtyLabel] = useState('')
  const [selectedSpecialty, setSelectedSpecialty] = useState('')

  const [showHospitalPopup, setShowHospitalPopup] = useState(false)
  const [hospitalLabel, setHospitalLabel] = useState('')
  const [selectedHospital, setSelectedHospital] = useState('')

  const [searchText, setSearchText] = useState('')
  const [showVoiceModal, setShowVoiceModal] = useState(false)
  const mobileSearchInputRef = useRef(null)
  const [showLiveSerialModal, setShowLiveSerialModal] = useState(false)
  const [showMobileFilterModal, setShowMobileFilterModal] = useState(false)
  const [showUnifiedModal, setShowUnifiedModal] = useState(false)
  const [unifiedTab, setUnifiedTab] = useState('specialty')
  const [showAllSpecialtiesPopup, setShowAllSpecialtiesPopup] = useState(false)
  const [showEmergencyPopup, setShowEmergencyPopup] = useState(false)
  const [showRecentlyViewedPopup, setShowRecentlyViewedPopup] = useState(false)
  const {
    doctors: recentlyViewedDoctors,
    count: recentlyViewedCount,
    removeDoctor: removeRecentlyViewedDoctor,
    clearAll: clearRecentlyViewedDoctors,
  } = useRecentlyViewedDoctors()
  const [specialtySearchQuery, setSpecialtySearchQuery] = useState('')
  const [activeSlide, setActiveSlide] = useState(0)
  const [selectedDate, setSelectedDate] = useState('')
  const dateInputRef = useRef(null)

  // Unified Bottom Sheet drag-to-dismiss refs & handlers (Hardware Accelerated)
  const UNIFIED_TABS = ['specialty', 'location', 'hospital']
  const unifiedTabRef = useRef(unifiedTab)
  const unifiedSheetRef = useRef(null)
  const unifiedOverlayRef = useRef(null)
  const unifiedBodyRef = useRef(null)
  const unifiedPagerTrackRef = useRef(null)
  const wasUnifiedModalOpenRef = useRef(false)
  const sheetTouchStartY = useRef(0)
  const sheetCurrentY = useRef(0)
  const isSheetDragging = useRef(false)
  const [isUnifiedSheetExpanded, setIsUnifiedSheetExpanded] = useState(false)
  const isUnifiedSheetExpandedRef = useRef(false)
  const lastUnifiedDragEndTimeRef = useRef(0)

  useEffect(() => {
    unifiedTabRef.current = unifiedTab
  }, [unifiedTab])

  useEffect(() => {
    isUnifiedSheetExpandedRef.current = isUnifiedSheetExpanded
  }, [isUnifiedSheetExpanded])

  const closeUnifiedSheet = useCallback(() => {
    if (unifiedSheetRef.current) {
      unifiedSheetRef.current.style.animation = 'none'
      unifiedSheetRef.current.style.transition = 'transform 0.26s cubic-bezier(0.32, 0.72, 0, 1)'
      unifiedSheetRef.current.style.transform = 'translate3d(0, 100%, 0)'
    }
    if (unifiedOverlayRef.current) {
      unifiedOverlayRef.current.style.animation = 'none'
      unifiedOverlayRef.current.style.pointerEvents = 'none'
      unifiedOverlayRef.current.style.transition = 'background-color 0.24s ease'
      unifiedOverlayRef.current.style.backgroundColor = 'rgba(15, 23, 42, 0)'
    }
    setTimeout(() => {
      setShowUnifiedModal(false)
      setIsUnifiedSheetExpanded(false)
      isUnifiedSheetExpandedRef.current = false
      sheetCurrentY.current = 0
      if (unifiedSheetRef.current) {
        unifiedSheetRef.current.style.transform = ''
        unifiedSheetRef.current.style.height = ''
        unifiedSheetRef.current.style.maxHeight = ''
        unifiedSheetRef.current.style.transition = ''
        unifiedSheetRef.current.style.animation = ''
      }
      if (unifiedOverlayRef.current) {
        unifiedOverlayRef.current.style.backgroundColor = ''
        unifiedOverlayRef.current.style.transition = ''
        unifiedOverlayRef.current.style.animation = ''
        unifiedOverlayRef.current.style.pointerEvents = ''
      }
    }, 265)
  }, [])

  // ── UNIFIED BOTTOM SHEET 2-STAGE SNAP GESTURE LISTENER (YOUTUBE-STYLE SCROLL + FORCE DISMISS) ──
  useEffect(() => {
    if (!showUnifiedModal) return
    const sheet = unifiedSheetRef.current
    const overlay = unifiedOverlayRef.current
    const body = unifiedBodyRef.current
    if (!sheet) return

    let isTracking = false
    let startY = 0
    let startX = 0
    let lastY = 0
    let lastTime = 0
    let velocityY = 0
    let initialHeight = 0
    let isDragging = false
    let dragMode = null // 'expand' | 'collapse' | 'dismiss'
    let startScrollTop = 0
    let scrollableEl = null
    let lockedToNativeScroll = false
    let isHandleTouch = false
    let currentDeltaY = 0

    const getMinHeight = () => Math.round(window.innerHeight * 0.78)
    const getMaxHeight = () => Math.round(window.innerHeight * 0.92)

    const findScrollableAncestor = (target) => {
      let el = target
      while (el && el !== sheet) {
        if (el.scrollHeight > el.clientHeight + 1) {
          const oy = window.getComputedStyle(el).overflowY
          if (oy === 'auto' || oy === 'scroll' || oy === 'overlay') {
            return el
          }
        }
        el = el.parentElement
      }
      return body || null
    }

    const isInteractiveExcluded = (target) => {
      if (!target) return true
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return true
      if (target.closest('.hero-mobile-unified-footer')) return true
      if (target.closest('.hero-mobile-unified-tabs')) return true
      if (target.closest('.hero-mobile-unified-chips')) return true
      if (target.closest('.hero-mobile-unified-header button')) return true
      return false
    }

    const handleTouchStart = (e) => {
      isTracking = false
      isDragging = false
      dragMode = null
      lockedToNativeScroll = false
      currentDeltaY = 0
      velocityY = 0

      if (e.touches.length > 1 || isInteractiveExcluded(e.target)) return

      const touch = e.touches[0]
      isTracking = true
      startY = touch.clientY
      startX = touch.clientX
      lastY = touch.clientY
      lastTime = performance.now()

      isHandleTouch = Boolean(
        e.target.closest('.hero-mobile-sheet-drag-zone') ||
        e.target.closest('.hero-mobile-unified-header')
      )

      scrollableEl = isHandleTouch ? null : findScrollableAncestor(e.target)
      startScrollTop = scrollableEl ? scrollableEl.scrollTop : 0
      if (!isHandleTouch && startScrollTop > 1) {
        lockedToNativeScroll = true
      }

      initialHeight = sheet.getBoundingClientRect().height
    }

    const handleTouchMove = (e) => {
      if (!isTracking || e.touches.length > 1) return
      const touch = e.touches[0]
      const now = performance.now()
      const dt = now - lastTime
      if (dt > 0) {
        const instantV = (touch.clientY - lastY) / dt
        velocityY = velocityY * 0.4 + instantV * 0.6
        lastY = touch.clientY
        lastTime = now
      }

      const deltaY = touch.clientY - startY
      const deltaX = touch.clientX - startX

      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 8 && !isDragging) {
        lockedToNativeScroll = true
        return
      }

      if (lockedToNativeScroll) return

      const minH = getMinHeight()
      const maxH = getMaxHeight()
      const isExpanded = isUnifiedSheetExpandedRef.current

      // Drag up: only expand from handle/header; inside body lock to native scroll
      if (deltaY < -5) {
        if (!isExpanded && isHandleTouch) {
          if (e.cancelable) e.preventDefault()
          isDragging = true
          dragMode = 'expand'
          currentDeltaY = deltaY
          const targetH = Math.min(maxH, initialHeight - deltaY)
          sheet.style.transition = 'none'
          sheet.style.height = `${targetH}px`
          sheet.style.maxHeight = `${targetH}px`
          sheet.style.transform = ''
        } else if (!isHandleTouch && !isDragging) {
          lockedToNativeScroll = true
        }
      }
      // Drag down
      else if (deltaY > 5) {
        // Never hijack scroll if the inner list still has scroll remaining
        if (!isHandleTouch && scrollableEl && scrollableEl.scrollTop > 1) {
          lockedToNativeScroll = true
          return
        }

        // Body drag requires a deliberate dead-zone before moving the sheet
        const deadZone = isHandleTouch ? 5 : 18
        if (!isDragging && deltaY < deadZone) return

        const effectiveDelta = Math.max(0, deltaY - (isHandleTouch ? 0 : deadZone))

        if (isExpanded) {
          if (isHandleTouch || startScrollTop <= 1) {
            if (e.cancelable) e.preventDefault()
            isDragging = true
            dragMode = 'collapse'
            currentDeltaY = effectiveDelta
            const targetH = Math.max(minH, initialHeight - effectiveDelta)
            sheet.style.transition = 'none'
            sheet.style.height = `${targetH}px`
            sheet.style.maxHeight = `${targetH}px`
            sheet.style.transform = ''
          }
        } else {
          if (isHandleTouch || startScrollTop <= 1) {
            if (e.cancelable) e.preventDefault()
            isDragging = true
            dragMode = 'dismiss'
            currentDeltaY = effectiveDelta
            sheet.style.transition = 'none'
            sheet.style.transform = `translate3d(0, ${effectiveDelta}px, 0)`
            if (overlay) {
              const alpha = Math.max(0, 0.55 * (1 - effectiveDelta / 320))
              overlay.style.animation = 'none'
              overlay.style.transition = 'none'
              overlay.style.backgroundColor = `rgba(15, 23, 42, ${alpha.toFixed(3)})`
            }
          }
        }
      }
    }

    const handleTouchEnd = () => {
      isTracking = false
      if (!isDragging) return
      isDragging = false
      lastUnifiedDragEndTimeRef.current = Date.now()

      const finalDeltaY = currentDeltaY
      const releaseVelocityY = (performance.now() - lastTime > 90) ? 0 : velocityY

      if (dragMode === 'expand') {
        sheet.style.transition = 'height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1)'
        if (finalDeltaY < -30) {
          sheet.style.height = '92dvh'
          sheet.style.maxHeight = '92dvh'
          setIsUnifiedSheetExpanded(true)
          isUnifiedSheetExpandedRef.current = true
        } else {
          sheet.style.height = '78dvh'
          sheet.style.maxHeight = '78dvh'
          setIsUnifiedSheetExpanded(false)
          isUnifiedSheetExpandedRef.current = false
        }
      } else if (dragMode === 'collapse') {
        sheet.style.transition = 'height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1)'
        const shouldCollapse = isHandleTouch
          ? (finalDeltaY > 45 || (finalDeltaY > 20 && releaseVelocityY >= 0.45))
          : (finalDeltaY >= 120 || (finalDeltaY >= 55 && releaseVelocityY >= 0.65))
        if (shouldCollapse) {
          sheet.style.height = '78dvh'
          sheet.style.maxHeight = '78dvh'
          setIsUnifiedSheetExpanded(false)
          isUnifiedSheetExpandedRef.current = false
        } else {
          sheet.style.height = '92dvh'
          sheet.style.maxHeight = '92dvh'
          setIsUnifiedSheetExpanded(true)
          isUnifiedSheetExpandedRef.current = true
        }
      } else if (dragMode === 'dismiss') {
        const shouldDismiss = isHandleTouch
          ? (finalDeltaY > 75 || (finalDeltaY > 35 && releaseVelocityY >= 0.45))
          : (finalDeltaY >= 155 || (finalDeltaY >= 65 && releaseVelocityY >= 0.65))

        if (shouldDismiss) {
          closeUnifiedSheet()
        } else {
          sheet.style.transition = 'transform 0.26s cubic-bezier(0.22, 1, 0.36, 1)'
          sheet.style.transform = ''
          if (overlay) {
            overlay.style.transition = 'background-color 0.24s ease'
            overlay.style.backgroundColor = 'rgba(15, 23, 42, 0.55)'
          }
        }
      }
    }

    const handleMouseDown = (e) => {
      if (e.button !== 0 || isInteractiveExcluded(e.target)) return
      if (e.target.closest('button') || e.target.closest('a')) return

      startY = e.clientY
      startX = e.clientX
      lastY = e.clientY
      lastTime = performance.now()
      velocityY = 0
      currentDeltaY = 0
      lockedToNativeScroll = false

      isHandleTouch = Boolean(
        e.target.closest('.hero-mobile-sheet-drag-zone') ||
        e.target.closest('.hero-mobile-unified-header')
      )

      scrollableEl = isHandleTouch ? null : findScrollableAncestor(e.target)
      startScrollTop = scrollableEl ? scrollableEl.scrollTop : 0
      if (!isHandleTouch && startScrollTop > 1) {
        lockedToNativeScroll = true
      }

      initialHeight = sheet.getBoundingClientRect().height
      isDragging = false
      dragMode = null

      const handleMouseMove = (moveEvent) => {
        if (lockedToNativeScroll) return
        const now = performance.now()
        const dt = now - lastTime
        if (dt > 0) {
          const instantV = (moveEvent.clientY - lastY) / dt
          velocityY = velocityY * 0.4 + instantV * 0.6
          lastY = moveEvent.clientY
          lastTime = now
        }

        const deltaY = moveEvent.clientY - startY
        const deltaX = moveEvent.clientX - startX

        if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 8 && !isDragging) {
          lockedToNativeScroll = true
          return
        }

        const minH = getMinHeight()
        const maxH = getMaxHeight()
        const isExpanded = isUnifiedSheetExpandedRef.current

        if (deltaY < -5) {
          if (!isExpanded && isHandleTouch) {
            moveEvent.preventDefault()
            isDragging = true
            dragMode = 'expand'
            currentDeltaY = deltaY
            const targetH = Math.min(maxH, initialHeight - deltaY)
            sheet.style.transition = 'none'
            sheet.style.height = `${targetH}px`
            sheet.style.maxHeight = `${targetH}px`
            sheet.style.transform = ''
          } else if (!isHandleTouch && !isDragging) {
            lockedToNativeScroll = true
          }
        } else if (deltaY > 5) {
          if (!isHandleTouch && scrollableEl && scrollableEl.scrollTop > 1) {
            lockedToNativeScroll = true
            return
          }
          const deadZone = isHandleTouch ? 5 : 18
          if (!isDragging && deltaY < deadZone) return
          const effectiveDelta = Math.max(0, deltaY - (isHandleTouch ? 0 : deadZone))

          if (isExpanded) {
            if (isHandleTouch || startScrollTop <= 1) {
              moveEvent.preventDefault()
              isDragging = true
              dragMode = 'collapse'
              currentDeltaY = effectiveDelta
              const targetH = Math.max(minH, initialHeight - effectiveDelta)
              sheet.style.transition = 'none'
              sheet.style.height = `${targetH}px`
              sheet.style.maxHeight = `${targetH}px`
              sheet.style.transform = ''
            }
          } else {
            if (isHandleTouch || startScrollTop <= 1) {
              moveEvent.preventDefault()
              isDragging = true
              dragMode = 'dismiss'
              currentDeltaY = effectiveDelta
              sheet.style.transition = 'none'
              sheet.style.transform = `translate3d(0, ${effectiveDelta}px, 0)`
              if (overlay) {
                const alpha = Math.max(0, 0.55 * (1 - effectiveDelta / 320))
                overlay.style.animation = 'none'
                overlay.style.transition = 'none'
                overlay.style.backgroundColor = `rgba(15, 23, 42, ${alpha.toFixed(3)})`
              }
            }
          }
        }
      }

      const handleMouseUp = () => {
        window.removeEventListener('mousemove', handleMouseMove)
        window.removeEventListener('mouseup', handleMouseUp)

        if (!isDragging) return
        isDragging = false
        lastUnifiedDragEndTimeRef.current = Date.now()

        const finalDeltaY = currentDeltaY
        const releaseVelocityY = (performance.now() - lastTime > 90) ? 0 : velocityY

        if (dragMode === 'expand') {
          sheet.style.transition = 'height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1)'
          if (finalDeltaY < -30) {
            sheet.style.height = '92dvh'
            sheet.style.maxHeight = '92dvh'
            setIsUnifiedSheetExpanded(true)
            isUnifiedSheetExpandedRef.current = true
          } else {
            sheet.style.height = '78dvh'
            sheet.style.maxHeight = '78dvh'
            setIsUnifiedSheetExpanded(false)
            isUnifiedSheetExpandedRef.current = false
          }
        } else if (dragMode === 'collapse') {
          sheet.style.transition = 'height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1)'
          const shouldCollapse = isHandleTouch
            ? (finalDeltaY > 45 || (finalDeltaY > 20 && releaseVelocityY >= 0.45))
            : (finalDeltaY >= 120 || (finalDeltaY >= 55 && releaseVelocityY >= 0.65))
          if (shouldCollapse) {
            sheet.style.height = '78dvh'
            sheet.style.maxHeight = '78dvh'
            setIsUnifiedSheetExpanded(false)
            isUnifiedSheetExpandedRef.current = false
          } else {
            sheet.style.height = '92dvh'
            sheet.style.maxHeight = '92dvh'
            setIsUnifiedSheetExpanded(true)
            isUnifiedSheetExpandedRef.current = true
          }
        } else if (dragMode === 'dismiss') {
          const shouldDismiss = isHandleTouch
            ? (finalDeltaY > 75 || (finalDeltaY > 35 && releaseVelocityY >= 0.45))
            : (finalDeltaY >= 155 || (finalDeltaY >= 65 && releaseVelocityY >= 0.65))

          if (shouldDismiss) {
            closeUnifiedSheet()
          } else {
            sheet.style.transition = 'transform 0.26s cubic-bezier(0.22, 1, 0.36, 1)'
            sheet.style.transform = ''
            if (overlay) {
              overlay.style.transition = 'background-color 0.24s ease'
              overlay.style.backgroundColor = 'rgba(15, 23, 42, 0.55)'
            }
          }
        }
      }

      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
    }

    sheet.addEventListener('touchstart', handleTouchStart, { passive: true })
    sheet.addEventListener('touchmove', handleTouchMove, { passive: false })
    sheet.addEventListener('touchend', handleTouchEnd, { passive: true })
    sheet.addEventListener('touchcancel', handleTouchEnd, { passive: true })
    sheet.addEventListener('mousedown', handleMouseDown)

    return () => {
      sheet.removeEventListener('touchstart', handleTouchStart)
      sheet.removeEventListener('touchmove', handleTouchMove)
      sheet.removeEventListener('touchend', handleTouchEnd)
      sheet.removeEventListener('touchcancel', handleTouchEnd)
      sheet.removeEventListener('mousedown', handleMouseDown)
    }
  }, [showUnifiedModal, closeUnifiedSheet])

  // ── UNIFIED FILTER HORIZONTAL SWIPEABLE TAB PAGER (NATIVE APP VIEWPAGER FEEL) ──
  useEffect(() => {
    if (!showUnifiedModal) {
      wasUnifiedModalOpenRef.current = false
      return
    }
    const track = unifiedPagerTrackRef.current
    if (!track) return
    const idx = Math.max(0, UNIFIED_TABS.indexOf(unifiedTab))
    const isInitialOpen = !wasUnifiedModalOpenRef.current
    wasUnifiedModalOpenRef.current = true
    track.style.transition = isInitialOpen ? 'none' : 'transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)'
    track.style.transform = `translate3d(-${idx * 100}%, 0, 0)`
  }, [showUnifiedModal, unifiedTab])

  useEffect(() => {
    if (!showUnifiedModal) return
    const viewport = unifiedBodyRef.current
    const track = unifiedPagerTrackRef.current
    if (!viewport || !track) return

    let isTracking = false
    let isMouseTracking = false
    let directionLocked = null // null | 'horizontal' | 'vertical'
    let startX = 0
    let startY = 0
    let lastX = 0
    let lastTime = 0
    let velocityX = 0
    let currentDx = 0
    let viewportWidth = 360
    let startIdx = 0
    let suppressNextClickUntil = 0

    const isSwipeExcluded = (target) => {
      if (!target) return true
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return true
      return false
    }

    const beginSwipe = (clientX, clientY) => {
      isTracking = true
      directionLocked = null
      startX = clientX
      startY = clientY
      lastX = clientX
      lastTime = performance.now()
      velocityX = 0
      currentDx = 0
      viewportWidth = viewport.clientWidth || window.innerWidth || 360
      startIdx = Math.max(0, UNIFIED_TABS.indexOf(unifiedTabRef.current))
    }

    const moveSwipe = (clientX, clientY, ev) => {
      if (!isTracking) return
      const dx = clientX - startX
      const dy = clientY - startY

      if (directionLocked === null) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
        if (Math.abs(dx) > Math.abs(dy) * 1.15) {
          directionLocked = 'horizontal'
          if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
            document.activeElement.blur()
          }
        } else {
          directionLocked = 'vertical'
          return
        }
      }

      if (directionLocked !== 'horizontal') return
      if (ev && ev.cancelable) ev.preventDefault()

      const now = performance.now()
      const dt = now - lastTime
      if (dt > 0) {
        const instantV = (clientX - lastX) / dt
        velocityX = velocityX * 0.4 + instantV * 0.6
        lastX = clientX
        lastTime = now
      }

      let effectiveDx = dx
      if ((startIdx === 0 && dx > 0) || (startIdx === UNIFIED_TABS.length - 1 && dx < 0)) {
        effectiveDx = dx * 0.24
      }
      currentDx = effectiveDx

      track.style.transition = 'none'
      track.style.transform = `translate3d(calc(-${startIdx * 100}% + ${effectiveDx}px), 0, 0)`
    }

    const endSwipe = () => {
      if (!isTracking) return
      const wasHorizontal = directionLocked === 'horizontal'
      isTracking = false
      directionLocked = null

      if (!wasHorizontal) return

      if (Math.abs(currentDx) > 8) {
        suppressNextClickUntil = Date.now() + 260
      }

      let nextIdx = startIdx
      const passedDistance = Math.abs(currentDx) > viewportWidth * 0.22
      const passedFlick = Math.abs(velocityX) > 0.35 && Math.abs(currentDx) > 22

      if (passedDistance || passedFlick) {
        if (currentDx < 0 && startIdx < UNIFIED_TABS.length - 1) {
          nextIdx = startIdx + 1
        } else if (currentDx > 0 && startIdx > 0) {
          nextIdx = startIdx - 1
        }
      }

      track.style.transition = 'transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)'
      track.style.transform = `translate3d(-${nextIdx * 100}%, 0, 0)`

      if (nextIdx !== startIdx) {
        setUnifiedTab(UNIFIED_TABS[nextIdx])
      }
    }

    const handleTouchStart = (e) => {
      if (e.touches.length > 1 || isSwipeExcluded(e.target)) return
      const t = e.touches[0]
      beginSwipe(t.clientX, t.clientY)
    }

    const handleTouchMove = (e) => {
      if (!isTracking || e.touches.length > 1) return
      const t = e.touches[0]
      moveSwipe(t.clientX, t.clientY, e)
    }

    const handleTouchEnd = () => {
      endSwipe()
    }

    const handleMouseDown = (e) => {
      if (e.button !== 0 || isSwipeExcluded(e.target)) return
      isMouseTracking = true
      beginSwipe(e.clientX, e.clientY)
    }

    const handleMouseMove = (e) => {
      if (!isMouseTracking) return
      moveSwipe(e.clientX, e.clientY, e)
    }

    const handleMouseUp = () => {
      if (!isMouseTracking) return
      isMouseTracking = false
      endSwipe()
    }

    const handleCaptureClick = (e) => {
      if (Date.now() < suppressNextClickUntil) {
        e.preventDefault()
        e.stopPropagation()
      }
    }

    viewport.addEventListener('touchstart', handleTouchStart, { passive: true })
    viewport.addEventListener('touchmove', handleTouchMove, { passive: false })
    viewport.addEventListener('touchend', handleTouchEnd, { passive: true })
    viewport.addEventListener('touchcancel', handleTouchEnd, { passive: true })
    viewport.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    viewport.addEventListener('click', handleCaptureClick, true)

    return () => {
      viewport.removeEventListener('touchstart', handleTouchStart)
      viewport.removeEventListener('touchmove', handleTouchMove)
      viewport.removeEventListener('touchend', handleTouchEnd)
      viewport.removeEventListener('touchcancel', handleTouchEnd)
      viewport.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
      viewport.removeEventListener('click', handleCaptureClick, true)
    }
  }, [showUnifiedModal])

  const handleSheetTouchStart = () => {}
  const handleSheetTouchMove = () => {}
  const handleSheetTouchEnd = () => {}

  // All Specialties Mobile Popup drag-to-dismiss refs & handlers (Hardware Accelerated)
  const specSheetRef = useRef(null)
  const specOverlayRef = useRef(null)
  const specBodyRef = useRef(null)
  const specSheetTouchStartY = useRef(0)
  const specSheetCurrentY = useRef(0)
  const isSpecSheetDragging = useRef(false)
  const [isSpecPopupExpanded, setIsSpecPopupExpanded] = useState(false)
  const isSpecPopupExpandedRef = useRef(false)
  const lastSpecPopupDragEndTimeRef = useRef(0)

  useEffect(() => {
    isSpecPopupExpandedRef.current = isSpecPopupExpanded
  }, [isSpecPopupExpanded])

  const closeSpecialtiesPopup = useCallback(() => {
    animateBottomSheetClose({
      sheetRef: specSheetRef,
      overlayRef: specOverlayRef,
      onDone: () => {
        setShowAllSpecialtiesPopup(false)
        setIsSpecPopupExpanded(false)
        isSpecPopupExpandedRef.current = false
        specSheetCurrentY.current = 0
      },
    })
  }, [])

  // ── ALL SPECIALTIES POPUP 2-STAGE SNAP GESTURE LISTENER (YOUTUBE-STYLE SCROLL + FORCE DISMISS) ──
  useBottomSheetGestures({
    isOpen: showAllSpecialtiesPopup,
    sheetRef: specSheetRef,
    overlayRef: specOverlayRef,
    bodyRef: specBodyRef,
    isExpandedRef: isSpecPopupExpandedRef,
    setIsExpanded: setIsSpecPopupExpanded,
    lastDragEndTimeRef: lastSpecPopupDragEndTimeRef,
    onClose: closeSpecialtiesPopup,
    handleSelectors: ['.hero-mobile-sheet-drag-zone', '.hero-mobile-specialties-popup-header'],
    excludeSelectors: ['.hero-mobile-specialties-popup-header button'],
  })

  const handleSpecSheetTouchStart = () => {}
  const handleSpecSheetTouchMove = () => {}
  const handleSpecSheetTouchEnd = () => {}

  // Recently Viewed Bottom Sheet refs & gestures
  const recentViewedSheetRef = useRef(null)
  const recentViewedOverlayRef = useRef(null)
  const recentViewedBodyRef = useRef(null)
  const [isRecentViewedExpanded, setIsRecentViewedExpanded] = useState(false)
  const isRecentViewedExpandedRef = useRef(false)
  const lastRecentViewedDragEndTimeRef = useRef(0)

  useEffect(() => {
    isRecentViewedExpandedRef.current = isRecentViewedExpanded
  }, [isRecentViewedExpanded])

  const closeRecentlyViewedPopup = useCallback(() => {
    animateBottomSheetClose({
      sheetRef: recentViewedSheetRef,
      overlayRef: recentViewedOverlayRef,
      onDone: () => {
        setShowRecentlyViewedPopup(false)
        setIsRecentViewedExpanded(false)
        isRecentViewedExpandedRef.current = false
      },
    })
  }, [])

  useBottomSheetGestures({
    isOpen: showRecentlyViewedPopup,
    sheetRef: recentViewedSheetRef,
    overlayRef: recentViewedOverlayRef,
    bodyRef: recentViewedBodyRef,
    isExpandedRef: isRecentViewedExpandedRef,
    setIsExpanded: setIsRecentViewedExpanded,
    lastDragEndTimeRef: lastRecentViewedDragEndTimeRef,
    onClose: closeRecentlyViewedPopup,
    handleSelectors: ['.hero-mobile-sheet-drag-zone', '.hero-recent-viewed-header'],
    excludeSelectors: ['.hero-recent-viewed-header button'],
  })

  // Prevent background scroll when any mobile bottom sheet is open
  useEffect(() => {
    if (showUnifiedModal || showAllSpecialtiesPopup || showEmergencyPopup || showRecentlyViewedPopup) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [showUnifiedModal, showAllSpecialtiesPopup, showEmergencyPopup, showRecentlyViewedPopup])

  const getDateLabel = () => {
    if (!selectedDate) return 'তারিখ'
    const today = new Date().toISOString().split('T')[0]
    const tom = new Date()
    tom.setDate(tom.getDate() + 1)
    const tomorrow = tom.toISOString().split('T')[0]
    if (selectedDate === today) return 'আজ'
    if (selectedDate === tomorrow) return 'আগামীকাল'
    const parts = selectedDate.split('-')
    if (parts.length === 3) return `${parts[2]}/${parts[1]}`
    return selectedDate
  }

  const openDatePicker = (e) => {
    e.stopPropagation()
    if (dateInputRef.current) {
      if (dateInputRef.current.showPicker) {
        try {
          dateInputRef.current.showPicker()
          return
        } catch (err) {}
      }
      dateInputRef.current.focus()
      dateInputRef.current.click()
    }
  }

  const FALLBACK_MOBILE_BANNERS = [
    { id: 'fb-1', image: '/mobile-hero-banner.png', alt: 'বিশ্বস্ত ডাক্তারের সহজ অ্যাপয়েন্টমেন্ট', link: '/doctors' },
    { id: 'fb-2', image: '/mobile-hero-banner-02.png', alt: 'অনলাইন ও চেম্বার দ্রুত সিরিয়াল বুকিং', link: '/doctors' },
    { id: 'fb-3', image: '/mobile-hero-banner-03.png', alt: 'যাচাইকৃত বিশেষজ্ঞ নিরাপদ স্বাস্থ্যসেবা', link: '/doctors' },
    { id: 'fb-4', image: '/mobile-hero-banner-04.png', alt: 'জরুরি প্রয়োজনে ২৪/৭ সাপোর্ট', link: '/contact' },
  ]

  const resolveMobileBanners = useCallback(() => {
    const raw = getContent()?.mobile_hero_banners?.items
    if (Array.isArray(raw)) {
      const active = raw.filter(item => item && item.is_active !== false && item.image)
      if (active.length > 0) return active
    }
    return FALLBACK_MOBILE_BANNERS
  }, [])

  const [mobileBanners, setMobileBanners] = useState(() => resolveMobileBanners())
  const [bannerLoadedMap, setBannerLoadedMap] = useState({})
  const [isBannerTouching, setIsBannerTouching] = useState(false)
  const bannerTouchStartX = useRef(0)
  const bannerTouchDeltaX = useRef(0)

  useEffect(() => {
    const handleCmsUpdate = () => {
      setMobileBanners(resolveMobileBanners())
    }
    window.addEventListener('cms-updated', handleCmsUpdate)
    return () => window.removeEventListener('cms-updated', handleCmsUpdate)
  }, [resolveMobileBanners])

  useEffect(() => {
    if (activeSlide >= mobileBanners.length) {
      setActiveSlide(0)
    }
  }, [activeSlide, mobileBanners.length])

  useEffect(() => {
    if (mobileBanners.length <= 1 || isBannerTouching) return
    const timer = setInterval(() => {
      setActiveSlide(prev => (prev + 1) % mobileBanners.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [mobileBanners.length, isBannerTouching])

  const handleBannerTouchStart = (e) => {
    if (!e.touches?.[0]) return
    bannerTouchStartX.current = e.touches[0].clientX
    bannerTouchDeltaX.current = 0
    setIsBannerTouching(true)
  }

  const handleBannerTouchMove = (e) => {
    if (!e.touches?.[0]) return
    bannerTouchDeltaX.current = e.touches[0].clientX - bannerTouchStartX.current
  }

  const handleBannerTouchEnd = () => {
    const delta = bannerTouchDeltaX.current
    if (mobileBanners.length > 1 && Math.abs(delta) > 40) {
      if (delta < 0) {
        setActiveSlide(prev => (prev + 1) % mobileBanners.length)
      } else {
        setActiveSlide(prev => (prev - 1 + mobileBanners.length) % mobileBanners.length)
      }
    }
    setIsBannerTouching(false)
  }

  const handleMobileBannerClick = (slide) => {
    if (Math.abs(bannerTouchDeltaX.current) >= 10) return
    const link = (slide?.link || '').trim()
    if (!link) return
    if (link.startsWith('http://') || link.startsWith('https://')) {
      window.open(link, '_blank', 'noopener,noreferrer')
    } else if (link.startsWith('/')) {
      navigate(link)
    }
  }

  const resolveMobileBannerSrc = (img) => {
    if (!img) return '/mobile-hero-banner.png'
    if (img.startsWith('http://') || img.startsWith('https://') || img.startsWith('/')) return img
    return getMediaUrl(img, '/mobile-hero-banner.png')
  }

  useEffect(() => {
    const handleOpenLoc = () => setShowLocationPopup(true)
    window.addEventListener('open-hero-location-popup', handleOpenLoc)
    return () => window.removeEventListener('open-hero-location-popup', handleOpenLoc)
  }, [])

  const handleVoiceSearch = () => {
    setShowVoiceModal(true)
  }

  // Fetch specialties — uses same cache key as useSpecialties() hook
  // → If useSpecialties() already fetched on this page, this is instant (cache hit)
  const specialtiesQuery = useQuery({
    queryKey: ['specialties'],
    queryFn: async () => {
      const res = await getSpecialties()
      return res.data?.data || res.data || []
    },
    staleTime: 2 * 60 * 1000
  })
  const specialties = specialtiesQuery.data || []

  // Fetch hospitals for filter popup
  const hospitalsQuery = useQuery({
    queryKey: ['hospitals-hero-list'],
    queryFn: async () => {
      const res = await getHospitals({ per_page: 50 })
      return res.data?.data || res.data || []
    },
    staleTime: 2 * 60 * 1000
  })
  const hospitals = hospitalsQuery.data || []

  const activeFiltersCount = [
    locationLabel ? 1 : 0,
    specialtyLabel ? 1 : 0,
    hospitalLabel ? 1 : 0,
    selectedDate ? 1 : 0
  ].reduce((a, b) => a + b, 0)

  const handleResetAllFilters = () => {
    setLocationLabel('')
    setLocationParams({})
    setSpecialtyLabel('')
    setSelectedSpecialty('')
    setHospitalLabel('')
    setSelectedHospital('')
    setSelectedDate('')
  }

  const { isDoctorFavorite, toggleFavoriteDoctor } = useFavorites()

  // Fetch today's doctors — uses same cache key as TodayDoctorsSection
  const todayDoctorsQuery = useQuery({
    queryKey: ['home-today-doctors'],
    queryFn: async () => {
      const res = await getDoctors({ date: 'today', per_page: 8 })
      const raw = res.data?.data || res.data || []
      return Array.isArray(raw) ? raw : []
    },
    staleTime: 5 * 60 * 1000
  })
  const todayDoctors = todayDoctorsQuery.data || []
  const loadingTodayDoctors = todayDoctorsQuery.isLoading

  // Helper converters for doctor card
  const enToBn = { '0':'০','1':'১','2':'২','3':'৩','4':'৪','5':'৫','6':'৬','7':'৭','8':'৮','9':'৯' }
  const toBnNumber = (str) => (str !== null && str !== undefined && str !== '') ? String(str).replace(/\d/g, d => enToBn[d] || d) : ''

  const getDoctorSpecialtyTitle = (doc) => {
    if (doc.specialty_name) return doc.specialty_name
    if (doc.speciality_name) return doc.speciality_name
    if (doc.specialty?.name_bn || doc.specialty?.name) return doc.specialty.name_bn || doc.specialty.name
    if (Array.isArray(doc.specialties) && doc.specialties[0]) {
      const s = doc.specialties[0]
      return typeof s === 'object' ? (s.name_bn || s.name || s.title_bn || s.title) : s
    }
    if (doc.department?.name_bn || doc.department?.name) return doc.department.name_bn || doc.department.name
    if (doc.designation_bn || doc.designation) return doc.designation_bn || doc.designation
    return 'বিশেষজ্ঞ চিকিৎসক'
  }

  const getDoctorHospitalTitle = (doc) => {
    const matchedChamber = doc.matched_chamber || null
    const activeChamber = matchedChamber || doc.primary_chamber || (Array.isArray(doc.chambers) ? doc.chambers.find(c => c.is_primary && c.is_active !== false) || doc.chambers[0] : null)
    const name = activeChamber?.chamber_name_bn || activeChamber?.chamber_name || activeChamber?.hospital?.name_bn || activeChamber?.hospital?.name || doc.workplace_bn || doc.workplace || doc.hospital?.name
    const loc = activeChamber?.city || activeChamber?.district_name || activeChamber?.district?.name_bn || activeChamber?.district?.name || doc.district?.name_bn || doc.district?.name || ''
    if (name && loc) return `${name}, ${loc}`
    return name || loc || 'বিশেষজ্ঞ চেম্বার'
  }

  const getDoctorRating = (doc) => {
    const r = doc?.rating_avg ?? doc?.rating ?? doc?.average_rating ?? doc?.total_rating
    if (r !== undefined && r !== null && r !== '') {
      const num = Number(r)
      if (!isNaN(num) && num > 0) return num.toFixed(1)
    }
    return '5.0'
  }

  const getDoctorReviewsCount = (doc) => {
    const c = doc?.total_reviews ?? doc?.reviews_count ?? doc?.review_count ?? doc?.ratings_count ?? (Array.isArray(doc?.reviews) ? doc.reviews.length : null)
    if (c !== undefined && c !== null && c !== '') {
      const num = Number(c)
      if (!isNaN(num) && num > 0) return num
    }
    return 120
  }

  // Helper to get concise, clean specialty titles for mobile chips
  const cleanSpecialtyName = (rawName = '') => {
    const n = (rawName || '').trim()
    if (!n) return 'চিকিৎসা'
    const lower = n.toLowerCase()
    if (n.includes('হৃদরোগ') || n.includes('হার্ট') || lower.includes('cardio') || lower.includes('heart')) return 'হৃদরোগ'
    if (n.includes('অর্থোপেডিক') || n.includes('হাড়') || lower.includes('ortho') || lower.includes('bone')) return 'অর্থোপেডিক'
    if (n.includes('শিশু') || lower.includes('pediatric') || lower.includes('child')) return 'শিশু'
    if (n.includes('স্ত্রী') || n.includes('প্রসূতি') || n.includes('নারী') || n.includes('গাইনি') || lower.includes('gyne') || lower.includes('obs')) return 'নারী ও প্রসূতি'
    if (n.includes('ডেন্টাল') || n.includes('দাঁত') || n.includes('দন্ত') || lower.includes('dent') || lower.includes('tooth')) return 'ডেন্টাল'
    if (n.includes('চোখ') || n.includes('চক্ষু') || lower.includes('eye') || lower.includes('ophthal')) return 'চোখ'
    if (n.includes('কিডনি') || n.includes('নেফ্রোলজি') || lower.includes('nephro') || lower.includes('kidney')) return 'কিডনি'
    if (n.includes('ক্যান্সার') || n.includes('অনকোলজি') || lower.includes('cancer') || lower.includes('oncol')) return 'ক্যান্সার'
    if (n.includes('নিউরোলজি') || n.includes('স্নায়ু') || n.includes('নিউরো') || lower.includes('neuro') || lower.includes('brain')) return 'নিউরোলজি'
    if (n.includes('মেডিসিন') || lower.includes('med') || n.includes('শ্বাস') || lower.includes('pulmon') || lower.includes('lung')) return 'মেডিসিন'
    if (n.includes('লিভার') || lower.includes('hepat') || lower.includes('liver')) return 'লিভার'
    if (n.includes('পরিপাক') || n.includes('গ্যাস্ট্রো') || n.includes('পাকস্থলী') || n.includes('পেট') || lower.includes('gastro') || lower.includes('stomach')) return 'গ্যাস্ট্রো'
    if (n.includes('মানসিক') || n.includes('মনোরোগ') || lower.includes('psychiat') || lower.includes('mental')) return 'মানসিক'
    if (n.includes('চর্ম') || n.includes('ডার্মা') || n.includes('যৌন') || n.includes('ত্বক') || lower.includes('dermat') || lower.includes('skin')) return 'চর্মরোগ'
    if (n.includes('নাক') || n.includes('কান') || n.includes('গলা') || lower.includes('ent')) return 'ইএনটি'
    if (n.includes('সার্জারি') || lower.includes('surgery')) return 'সার্জারি'
    if (n.includes('ডায়াবেটিস') || n.includes('হরমোন') || lower.includes('diabet') || lower.includes('endocrin')) return 'ডায়াবেটিস'
    if (n.includes('ইউরোলজি') || n.includes('মূত্র') || lower.includes('urol')) return 'ইউরোলজি'
    
    // Clean trailing redundant words
    return n.replace(/বিশেষজ্ঞ/g, '').replace(/বিভাগ/g, '').replace(/ডাক্তার/g, '').trim() || n
  }

  // Helper function to resolve icon & pastel colors for dynamic specialties
  const getMobileSpecialtyMeta = (spec) => {
    const rawBn = spec.name_bn || spec.title_bn || ''
    const rawEn = (spec.name_en || spec.title_en || spec.name || '').toLowerCase()
    const combined = (rawBn + ' ' + rawEn).toLowerCase()
    const exactName = (rawBn || spec.name || '').trim()
    const displayName = exactName || cleanSpecialtyName(exactName) || 'চিকিৎসা'

    // 1. Cardiology (হৃদরোগ)
    if (combined.includes('হৃদরোগ') || combined.includes('হার্ট') || combined.includes('cardio') || combined.includes('heart')) {
      return {
        name: displayName,
        bg: '#FFF1F2',
        border: '#FFE4E6',
        color: '#EF4444',
        icon: (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="#EF4444" />
            <path d="M7 6.5L7.5 5.5L8 6.5L9 7L8 7.5L7.5 8.5L7 7.5L6 7Z" fill="#FFFFFF" />
            <circle cx="8" cy="7.2" r="0.7" fill="#FFFFFF" opacity="0.9" />
          </svg>
        )
      }
    }

    // 2. Orthopedics (অর্থোপেডিক)
    if (combined.includes('অর্থোপেডিক') || combined.includes('হাড়') || combined.includes('ortho') || combined.includes('bone')) {
      return {
        name: displayName,
        bg: '#EFF6FF',
        border: '#DBEAFE',
        color: '#38BDF8',
        icon: (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M19.4 6.8c.8-.8.8-2 0-2.8s-2-.8-2.8 0l-.6.6c-.4.4-1 .4-1.4 0l-.2-.2c-.8-.8-2-.8-2.8 0s-.8 2 0 2.8l.6.6c.4.4.4 1 0 1.4L7.4 14c-.4.4-1 .4-1.4 0l-.6-.6c-.8-.8-2-.8-2.8 0s-.8 2 0 2.8l.2.2c.4.4.4 1 0 1.4l-.6.6c-.8.8-.8 2 0 2.8s2 .8 2.8 0l.6-.6c.4-.4 1-.4 1.4 0l.2.2c.8.8 2 .8 2.8 0s.8-2 0-2.8l-.6-.6c-.4-.4-.4-1 0-1.4l4.8-4.8c.4-.4 1-.4 1.4 0l.6.6c.8.8 2 .8 2.8 0s.8-2 0-2.8l-.2-.2c-.4-.4-.4-1 0-1.4l.6-.6z" fill="#38BDF8" />
          </svg>
        )
      }
    }

    // 3. Pediatrics (শিশু)
    if (combined.includes('শিশু') || combined.includes('pediatric') || combined.includes('child')) {
      return {
        name: displayName,
        bg: '#FFF7ED',
        border: '#FFEDD5',
        color: '#F97316',
        icon: (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="13" r="7.5" fill="#FFF7ED" stroke="#F97316" strokeWidth="2.2" />
            <path d="M12 5.5c-.8-1.5.8-2.2 1.4-.8" stroke="#F97316" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <circle cx="9.5" cy="12.5" r="1.1" fill="#F97316" />
            <circle cx="14.5" cy="12.5" r="1.1" fill="#F97316" />
            <path d="M10 15.2c.8.8 2.2.8 3 0" stroke="#F97316" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="7.8" cy="14" r="0.8" fill="#FDBA74" />
            <circle cx="16.2" cy="14" r="0.8" fill="#FDBA74" />
            <path d="M4.5 11.5c-1 0-1.5 1-1.5 1.5s.5 1.5 1.5 1.5" stroke="#F97316" strokeWidth="2" strokeLinecap="round" />
            <path d="M19.5 11.5c1 0 1.5 1 1.5 1.5s-.5 1.5-1.5 1.5" stroke="#F97316" strokeWidth="2" strokeLinecap="round" />
          </svg>
        )
      }
    }

    // 4. Gynecology & Obs (নারী ও প্রসূতি)
    if (combined.includes('স্ত্রী') || combined.includes('প্রসূতি') || combined.includes('নারী') || combined.includes('গাইনি') || combined.includes('gyne') || combined.includes('obs')) {
      return {
        name: displayName,
        bg: '#FAF5FF',
        border: '#F3E8FF',
        color: '#9333EA',
        icon: (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="8.5" r="5" stroke="#9333EA" strokeWidth="2.8" fill="none" />
            <path d="M12 13.5V21" stroke="#9333EA" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M8.5 17.5H15.5" stroke="#9333EA" strokeWidth="2.8" strokeLinecap="round" />
          </svg>
        )
      }
    }

    // 5. Dental / দন্ত / দাঁত (ডেন্টাল)
    if (combined.includes('ডেন্টাল') || combined.includes('দাঁত') || combined.includes('দন্ত') || combined.includes('dent') || combined.includes('tooth')) {
      return {
        name: displayName,
        bg: '#F0FDF9',
        border: '#CCFBF1',
        color: '#06B6D4',
        icon: (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M7 3C4.5 3 3 5.2 3 8.2c0 3 1.5 5.2 2.5 8.2s1.5 5.1 2.5 5.1c1 0 1.5-2.1 2-4.1.5-2 1-2 2-2s1.5 0 2 2c.5 2 1 4.1 2 4.1s1.5-2.1 2.5-5.1c1-3 2.5-5.2 2.5-8.2C21 5.2 19.5 3 17 3c-2 0-3 1.5-4 1.5S10 3 7 3z" fill="#38BDF8" />
            <path d="M9 6.5c-1.5.5-2.5 2-2.5 3.5" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
          </svg>
        )
      }
    }

    // 6. Kidney / Nephrology (কিডনি)
    if (combined.includes('কিডনি') || combined.includes('নেফ্রোলজি') || combined.includes('nephro') || combined.includes('kidney')) {
      return {
        name: displayName,
        bg: '#F0FDFA',
        border: '#CCFBF1',
        color: '#0D9488',
        icon: (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M7 6c-2 0-3.5 1.8-3.5 4.5s1.5 5.5 3.5 5.5c2 0 2.5-2 2.5-3.5s-.5-2.5-1-3.5c.5-1.5 0-3-1.5-3z" fill="#0D9488" />
            <path d="M17 6c2 0 3.5 1.8 3.5 4.5s-1.5 5.5-3.5 5.5c-2 0-2.5-2-2.5-3.5s.5-2.5 1-3.5c-.5-1.5 0-3 1.5-3z" fill="#14B8A6" />
            <path d="M8.5 12.5h7" stroke="#5EEAD4" strokeWidth="2" strokeLinecap="round" />
          </svg>
        )
      }
    }

    // 7. Oncology / Cancer (ক্যান্সার)
    if (combined.includes('ক্যান্সার') || combined.includes('অনকোলজি') || combined.includes('cancer') || combined.includes('oncol')) {
      return {
        name: displayName,
        bg: '#FAF5FF',
        border: '#F3E8FF',
        color: '#A855F7',
        icon: (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M7 20l5.5-10.5a3.5 3.5 0 1 1 5 3.5l-4.5 7" stroke="#A855F7" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M17 20l-5.5-10.5a3.5 3.5 0 1 0-5 3.5l4.5 7" stroke="#A855F7" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      }
    }

    // 8. Gastroenterology / Digestive / Hepatology (গ্যাস্ট্রো / পরিপাকতন্ত্র)
    if (combined.includes('পরিপাক') || combined.includes('গ্যাস্ট্রো') || combined.includes('পাকস্থলী') || combined.includes('পেট') || combined.includes('লিভার') || combined.includes('gastro') || combined.includes('stomach') || combined.includes('hepat')) {
      return {
        name: displayName,
        bg: '#ECFDF5',
        border: '#A7F3D0',
        color: '#059669',
        icon: (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M13 3v3.5c0 1.2-.6 2.3-1.6 3.1-2 1.5-2.6 3.2-2.6 5.2 0 3 2.2 5.5 5.2 5.5 3.2 0 5.5-2.3 5.5-5.5 0-3.2-2-5.5-4-7l-1-1" fill="#10B981" />
            <path d="M11 2v4M13.5 17.5c1.2.6 2.2 1.6 2.5 2.5" stroke="#047857" strokeWidth="2" strokeLinecap="round" />
          </svg>
        )
      }
    }

    // 9. Psychiatry / Mental Health (মানসিক রোগ)
    if (combined.includes('মানসিক') || combined.includes('মনোরোগ') || combined.includes('psychiat') || combined.includes('mental')) {
      return {
        name: displayName,
        bg: '#F5F3FF',
        border: '#DDD6FE',
        color: '#7C3AED',
        icon: (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M6 19v-2a4 4 0 0 1 4-4h2a4 4 0 0 1 4 4v2" fill="#DDD6FE" />
            <circle cx="12" cy="9" r="5.5" fill="#8B5CF6" />
            <path d="M10 8.5c.5-.8 1.5-1 2-1s1.5.2 2 1" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="10" cy="10" r="0.8" fill="#FFFFFF" />
            <circle cx="14" cy="10" r="0.8" fill="#FFFFFF" />
          </svg>
        )
      }
    }

    // 10. Neurology (নিউরোলজি)
    if (combined.includes('নিউরোলজি') || combined.includes('স্নায়ু') || combined.includes('নিউরো') || combined.includes('neuro') || combined.includes('brain')) {
      return {
        name: displayName,
        bg: '#FFF1F5',
        border: '#FFE4E8',
        color: '#F43F5E',
        icon: (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M12 4C9.5 4 7.5 5.5 7.5 7.5c-1.8 0-3.5 1.4-3.5 3.5 0 .8.3 1.6.8 2.2C4.3 13.8 4 14.6 4 15.5 4 17.4 5.6 19 7.5 19h4.5V4z" fill="#FB7185" />
            <path d="M12 4c2.5 0 4.5 1.5 4.5 3.5 1.8 0 3.5 1.4 3.5 3.5 0 .8-.3 1.6-.8 2.2.5.6.8 1.4.8 2.3 0 1.9-1.6 3.5-3.5 3.5H12V4z" fill="#F43F5E" />
            <path d="M9 8.5c.5.8 1.5 1 2 1M8 13c1 0 1.5.8 1.5 1.5M15 8.5c-.5.8-1.5 1-2 1M16 13c-1 0-1.5.8-1.5 1.5" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
          </svg>
        )
      }
    }

    // 11. Ophthalmology (চোখ)
    if (combined.includes('চোখ') || combined.includes('চক্ষু') || combined.includes('eye') || combined.includes('ophthal')) {
      return {
        name: displayName,
        bg: '#F0F9FF',
        border: '#E0F2FE',
        color: '#0284C7',
        icon: (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M12 4.5C6.5 4.5 2 12 2 12s4.5 7.5 10 7.5 10-7.5 10-7.5-4.5-7.5-10-7.5z" fill="#0284C7" />
            <circle cx="12" cy="12" r="4.2" fill="#FFFFFF" />
            <circle cx="12" cy="12" r="2.2" fill="#0369A1" />
            <circle cx="13" cy="11" r="0.7" fill="#FFFFFF" />
          </svg>
        )
      }
    }

    // 12. Medicine / Pulmonology (মেডিসিন)
    if (combined.includes('মেডিসিন') || combined.includes('med') || combined.includes('শ্বাস') || combined.includes('pulmon') || combined.includes('lung')) {
      return {
        name: displayName,
        bg: '#FFF1F2',
        border: '#FFE4E6',
        color: '#E11D48',
        icon: (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M12 3v7M10 8l2 2 2-2" stroke="#E11D48" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M10.5 10.5c-2.8-.5-5.5 1.5-6 4.5-.5 3.5 1.2 6.5 4.5 6.5 1.5 0 2-1 2-2.5v-8.5z" fill="#FB7185" />
            <path d="M13.5 10.5c2.8-.5 5.5 1.5 6 4.5.5 3.5-1.2 6.5-4.5 6.5-1.5 0-2-1-2-2.5v-8.5z" fill="#F43F5E" />
          </svg>
        )
      }
    }

    // 13. ENT (ইএনটি)
    if (combined.includes('নাক') || combined.includes('কান') || combined.includes('গলা') || combined.includes('ent')) {
      return {
        name: displayName,
        bg: '#EEF2FF',
        border: '#C7D2FE',
        color: '#6366F1',
        icon: (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M14 3.5c3 1.5 4 4.5 4 7.5c0 4.5-2.5 7.5-6 8.5c-2.5.7-4 .2-5-1.5" stroke="#6366F1" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M10 7.5a3.5 3.5 0 0 0-3.5 3.5c0 2.5 1.5 4.5 3.5 5.5" stroke="#818CF8" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="10" cy="11" r="1.5" fill="#6366F1" />
          </svg>
        )
      }
    }

    // 14. Dermatology (চর্মরোগ)
    if (combined.includes('চর্ম') || combined.includes('ডার্মা') || combined.includes('যৌন') || combined.includes('ত্বক') || combined.includes('dermat') || combined.includes('skin')) {
      return {
        name: displayName,
        bg: '#FFF7ED',
        border: '#FED7AA',
        color: '#EA580C',
        icon: (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round">
            <circle cx="12" cy="12" r="9" fill="#FFF7ED" stroke="#EA580C" strokeWidth="2" />
            <path d="M12 7v5l3 2" stroke="#EA580C" strokeWidth="2" strokeLinecap="round" />
            <circle cx="8" cy="9" r="1.5" fill="#EA580C" />
            <circle cx="15" cy="8" r="1" fill="#EA580C" />
          </svg>
        )
      }
    }

    // 15. Diabetes / Endocrinology (ডায়াবেটিস)
    if (combined.includes('ডায়াবেটিস') || combined.includes('হরমোন') || combined.includes('diabet') || combined.includes('endocrin')) {
      return {
        name: displayName,
        bg: '#FEF2F2',
        border: '#FECDD3',
        color: '#E11D48',
        icon: (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M12 3l4.5 7.5C18 13 18 15 16.5 17.5A6 6 0 0 1 12 20a6 6 0 0 1-4.5-2.5C6 15 6 13 7.5 10.5L12 3z" fill="#F43F5E" />
            <circle cx="12" cy="14" r="2" fill="#FFFFFF" />
          </svg>
        )
      }
    }

    // 16. Surgery (সার্জারি)
    if (combined.includes('সার্জারি') || combined.includes('surgery')) {
      return {
        name: displayName,
        bg: '#F0FDFA',
        border: '#99F6E4',
        color: '#0D9488',
        icon: (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0D9488" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="6" cy="7" r="3" />
            <circle cx="6" cy="17" r="3" />
            <line x1="8.6" y1="8.6" x2="19" y2="19" />
            <line x1="8.6" y1="15.4" x2="19" y2="5" />
          </svg>
        )
      }
    }

    // 17. Urology (ইউরোলজি)
    if (combined.includes('ইউরোলজি') || combined.includes('মূত্র') || combined.includes('urol')) {
      return {
        name: displayName,
        bg: '#EFF6FF',
        border: '#BFDBFE',
        color: '#2563EB',
        icon: (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="7" r="3" fill="#3B82F6" />
            <path d="M12 10v3c-3 0-5 2-5 5 0 2 2 3 5 3s5-1 5-3c0-3-2-5-5-5" fill="#60A5FA" />
          </svg>
        )
      }
    }

    // Default Clean Medical Fallback (Stethoscope badge)
    return {
      name: displayName,
      bg: '#F0FDF4',
      border: '#DCFCE7',
      color: '#16A34A',
      icon: (
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9.5" fill="#DCFCE7" />
          <path d="M8 8a2 2 0 1 1 4 0v4a2 2 0 1 0 4 0V8" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="16" cy="8" r="1.5" fill="#16A34A" />
        </svg>
      )
    }
  }

  // Fallback Specialties (10 top departments) in case backend data is loading
  const fallbackSpecialties = [
    { id: '1', name_bn: 'হৃদরোগ', name_en: 'Cardiology' },
    { id: '2', name_bn: 'অর্থোপেডিক', name_en: 'Orthopedics' },
    { id: '3', name_bn: 'শিশু', name_en: 'Pediatrics' },
    { id: '4', name_bn: 'নারী ও প্রসূতি', name_en: 'Gynecology' },
    { id: '5', name_bn: 'নিউরোলজি', name_en: 'Neurology' },
    { id: '6', name_bn: 'চোখ', name_en: 'Ophthalmology' },
    { id: '7', name_bn: 'ডেন্টাল', name_en: 'Dental' },
    { id: '8', name_bn: 'মেডিসিন', name_en: 'Medicine' },
    { id: '9', name_bn: 'চর্ম ও যৌন', name_en: 'Dermatology' },
    { id: '10', name_bn: 'ইএনটি', name_en: 'ENT' }
  ]

  // Dynamic specialties list from database with fallback
  const activeSpecialtiesList = (specialties && specialties.length > 0) ? specialties : fallbackSpecialties
  // 10 items shown horizontally
  const top10Specialties = activeSpecialtiesList.slice(0, 10)

  // Filtered list for the All Specialties popup
  const filteredPopupSpecialties = activeSpecialtiesList.filter(s => {
    if (!specialtySearchQuery.trim()) return true
    const q = specialtySearchQuery.trim().toLowerCase()
    const bn = (s.name_bn || s.title_bn || s.name || '').toLowerCase()
    const en = (s.name_en || s.title_en || s.name || '').toLowerCase()
    return bn.includes(q) || en.includes(q)
  })

  // Handle specialty click: filter doctors and close popup
  const handleSpecialtyClick = (spec) => {
    setShowAllSpecialtiesPopup(false)
    if (spec.id && !isNaN(spec.id)) {
      navigate(`/doctors?specialty_id=${spec.id}`)
      return
    }

    const nameBn = spec.name_bn || spec.title_bn || spec.name || ''
    const nameEn = (spec.name_en || spec.title_en || spec.name || '').toLowerCase()

    const matched = specialties?.find(s => {
      const sBn = s.name_bn || s.title_bn || ''
      const sEn = (s.name_en || s.title_en || s.name || '').toLowerCase()
      return (
        (nameBn && sBn.includes(nameBn)) ||
        (sBn && nameBn.includes(sBn)) ||
        (nameEn && sEn.includes(nameEn))
      )
    })

    if (matched?.id) {
      navigate(`/doctors?specialty_id=${matched.id}`)
    } else if (nameBn) {
      navigate(`/doctors?search=${encodeURIComponent(nameBn)}`)
    } else {
      navigate('/doctors')
    }
  }

  const handleLocationSelect = (data) => {
    setLocationLabel(data.label)
    setLocationParams({
      division_id: data.division_id,
      district_id: data.district_id,
      upazila_id: data.upazila_id,
      union_id: data.union_id
    })
    const shortName = (data.label || '').split('>')[0].trim()
    if (shortName) {
      localStorage.setItem('user_location_name', shortName)
      window.dispatchEvent(new CustomEvent('location-selected', { detail: { name: shortName } }))
    }
  }

  const handleSearch = (e) => {
    if (e && e.preventDefault) e.preventDefault()
    const params = new URLSearchParams()
    if (locationParams.division_id) params.set('division_id', locationParams.division_id)
    if (locationParams.district_id) params.set('district_id', locationParams.district_id)
    if (locationParams.upazila_id) params.set('upazila_id', locationParams.upazila_id)
    if (locationParams.union_id) params.set('union_id', locationParams.union_id)
    if (selectedSpecialty) {
      params.set('specialty_id', selectedSpecialty)
      if (specialtyLabel) params.set('specialty_name', specialtyLabel)
    }
    if (selectedHospital) {
      params.set('hospital_id', selectedHospital)
      if (hospitalLabel) params.set('hospital_name', hospitalLabel)
    }
    if (selectedDate) params.set('date', selectedDate)
    if (searchText.trim()) params.set('search', searchText.trim())

    navigate(`/doctors?${params.toString()}`)
  }

  const handleScrollDown = () => {
    const heroSec = document.querySelector('.hero-section-main')
    if (heroSec) {
      // Once scrolled (> 20px), fixed header height is 102px (36px topbar + 66px main header)
      const scrolledFixedHeaderHeight = 102
      // If currently at top (scrollY <= 20), --header-height is 102px and will shrink to 66px (-36px) on scroll
      const headerVarShrink = 0
      const exactSliderSectionTop = heroSec.offsetTop + heroSec.offsetHeight - headerVarShrink
      const targetTop = exactSliderSectionTop - scrolledFixedHeaderHeight
      window.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' })
    } else {
      window.scrollBy({ top: window.innerHeight * 0.85, behavior: 'smooth' })
    }
  }

  const featureCards = [
    { icon: <IconUserCheck size={26} color="#15803D" />, title: 'যাচাইকৃত ডাক্তার', desc: '১০০% যাচাইকৃত ও অভিজ্ঞ স্বাস্থ্যসেবা বিশেষজ্ঞ' },
    { icon: <IconCalendarEvent size={26} color="#15803D" />, title: 'সহজ অ্যাপয়েন্টমেন্ট', desc: 'মাত্র কয়েক ক্লিকেই অ্যাপয়েন্টমেন্ট বুক করুন' },
    { icon: <IconShieldCheck size={26} color="#15803D" />, title: 'নিরাপদ ও নির্ভরযোগ্য', desc: 'আপনার স্বাস্থ্য তথ্য আমাদের কাছে সম্পূর্ণ নিরাপদ' },
    { icon: <IconHeadset size={26} color="#15803D" />, title: '২৪/৭ সহায়তা', desc: 'যেকোনো প্রয়োজনে যেকোনো সময় পাশে আছি' }
  ]

  const heroBgImage = hero.bg_image_url || '/images/city_hero_bg.jpg'

  const exactDoctorsBn =
    propStats?.total_doctors !== undefined && propStats?.total_doctors !== null
      ? toBnNumber(Number(propStats.total_doctors).toLocaleString('en-US'))
      : null

  const exactHospitalsBn =
    propStats?.total_hospitals !== undefined && propStats?.total_hospitals !== null
      ? toBnNumber(Number(propStats.total_hospitals).toLocaleString('en-US'))
      : null

  return (
    <section
      className="hero-section-main"
      style={{
        paddingTop: 'calc(var(--header-height, 90px) + 16px)',
        paddingBottom: '20px',
        position: 'relative',
        zIndex: 1,
        color: '#0F172A',
        overflow: 'hidden'
      }}
    >
      {/* ── CLEAN LIGHT MINT-WHITE HEALTHCARE BACKGROUND CANVAS ── */}
      <div className="hero-ambient-canvas" aria-hidden="true">
        {/* 1. Soft Mint-to-White Base Gradient Canvas */}
        <div className="hero-canvas-base" />

        {/* 2. Subtle Soft Ambient Glow Accents */}
        <div className="hero-ambient-glow hero-glow-left" />
        <div className="hero-ambient-glow hero-glow-right" />
        <div className="hero-ambient-glow hero-glow-center-spotlight" />

        {/* 3. Optional: Custom CMS uploaded image overlay */}
        {hero.bg_image_url && hero.bg_image_url !== '/images/city_hero_bg.jpg' && (
          <div
            className="hero-cms-bg-overlay"
            style={{ backgroundImage: `url('${hero.bg_image_url}')` }}
          />
        )}
      </div>
      {/* Location Popup */}
      {showLocationPopup && (
        <LocationPopup
          onClose={() => setShowLocationPopup(false)}
          onSelect={handleLocationSelect}
        />
      )}

      {/* Specialty Popup */}
      {showSpecialtyPopup && (
        <SearchablePopup
          title="বিশেষজ্ঞতা নির্বাচন করুন"
          placeholder="বিশেষজ্ঞতার নাম লিখুন..."
          items={specialties}
          getLabel={(s) => s.name || s.name_bn || s.title}
          onClose={() => setShowSpecialtyPopup(false)}
          onSelect={(item) => {
            setSelectedSpecialty(item.id)
            setSpecialtyLabel(item.name || item.name_bn || item.title)
            setShowSpecialtyPopup(false)
          }}
        />
      )}

      {/* Hospital Popup */}
      {showHospitalPopup && (
        <SearchablePopup
          title="হাসপাতাল নির্বাচন করুন"
          placeholder="হাসপাতালের নাম লিখুন..."
          items={hospitals}
          getLabel={(h) => h.name || h.name_bn}
          onClose={() => setShowHospitalPopup(false)}
          onSelect={(item) => {
            setSelectedHospital(item.id)
            setHospitalLabel(item.name || item.name_bn)
            setShowHospitalPopup(false)
          }}
        />
      )}

      {/* Live Serial Tracking Modal */}
      <QuickLiveSerialModal
        isOpen={showLiveSerialModal}
        onClose={() => setShowLiveSerialModal(false)}
      />

      {/* DESKTOP HERO VIEW (>= 992px) — Dynamic Light Healthcare Style */}
      <div className="hero-desktop-wrapper">
        {/* Background Texture, Animated Healthcare 3D Illustrations & Subtle Wave Layer */}
        <div className="sz-hero-decor-layer" aria-hidden="true">
          <div className="sz-dot-matrix-overlay" />

          {/* Healthcare-Themed Animated Background Illustrations */}
          <div className="sz-hero-shapes-layer">
            {/* Top-Left: 3D Emerald-Teal Medical Shield with Cross */}
            <svg
              className="sz-shape sz-shape-med-shield"
              viewBox="0 0 140 140"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="szMedShieldGrad" x1="15%" y1="10%" x2="85%" y2="92%">
                  <stop offset="0%" stopColor="#34D399" />
                  <stop offset="55%" stopColor="#059669" />
                  <stop offset="100%" stopColor="#0D9488" />
                </linearGradient>
                <linearGradient id="szMedShieldShine" x1="20%" y1="5%" x2="70%" y2="65%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M70 14L118 32V68C118 98 97.5 120.5 70 128C42.5 120.5 22 98 22 68V32L70 14Z"
                fill="url(#szMedShieldGrad)"
                stroke="rgba(255,255,255,0.85)"
                strokeWidth="2.5"
              />
              <path
                d="M70 18L113 34.5V67C113 93.5 94.8 113.5 70 121C45.2 113.5 27 93.5 27 67V34.5L70 18Z"
                fill="url(#szMedShieldShine)"
              />
              <rect x="61" y="45" width="18" height="48" rx="6" fill="#FFFFFF" opacity="0.95" />
              <rect x="46" y="60" width="48" height="18" rx="6" fill="#FFFFFF" opacity="0.95" />
            </svg>

            {/* Top-Right: 3D Rose-Coral Heart with Live ECG Pulse */}
            <svg
              className="sz-shape sz-shape-heart-ecg"
              viewBox="0 0 140 140"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="szHeartGrad" x1="15%" y1="12%" x2="88%" y2="88%">
                  <stop offset="0%" stopColor="#FDA4AF" />
                  <stop offset="48%" stopColor="#FB7185" />
                  <stop offset="100%" stopColor="#E11D48" />
                </linearGradient>
              </defs>
              <path
                d="M70 120C70 120 20 88.5 20 52.5C20 35.5 33.5 22 49.5 22C59.2 22 66.8 27 70 33.8C73.2 27 80.8 22 90.5 22C106.5 22 120 35.5 120 52.5C120 88.5 70 120 70 120Z"
                fill="url(#szHeartGrad)"
                stroke="rgba(255,255,255,0.85)"
                strokeWidth="2.4"
              />
              <path
                d="M36 66H52L59 50L68 82L76 58L82 66H104"
                stroke="#FFFFFF"
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            {/* Bottom-Right: 3D Sky-Teal Appointment Calendar Card with Checkmark */}
            <svg
              className="sz-shape sz-shape-calendar-card"
              viewBox="0 0 140 140"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="szCalBodyGrad" x1="10%" y1="15%" x2="90%" y2="95%">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="55%" stopColor="#0284C7" />
                  <stop offset="100%" stopColor="#0D9488" />
                </linearGradient>
              </defs>
              <rect
                x="20"
                y="30"
                width="100"
                height="92"
                rx="22"
                fill="url(#szCalBodyGrad)"
                stroke="rgba(255,255,255,0.85)"
                strokeWidth="2.5"
              />
              <path
                d="M22 52C22 41 31 32 42 32H98C109 32 118 41 118 52V58H22V52Z"
                fill="rgba(255,255,255,0.22)"
              />
              <rect x="44" y="18" width="11" height="24" rx="5.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
              <rect x="85" y="18" width="11" height="24" rx="5.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
              <circle cx="70" cy="88" r="21" fill="rgba(255,255,255,0.95)" />
              <path
                d="M60 88.5L66.8 95.2L80.5 81.5"
                stroke="#059669"
                strokeWidth="4.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            {/* 3 Subtle Healthcare Micro-Accents (Medical Plus & Mini Heart) */}
            <div className="sz-mini-accent sz-accent-plus-left">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <rect x="9.5" y="3" width="5" height="18" rx="2.5" />
                <rect x="3" y="9.5" width="18" height="5" rx="2.5" />
              </svg>
            </div>
            <div className="sz-mini-accent sz-accent-heart-right">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 21s-7-4.5-9.2-8.5C1.2 9.4 2.8 5.5 6.5 5.1c2.1-.2 3.9.9 5.5 2.8 1.6-1.9 3.4-3 5.5-2.8 3.7.4 5.3 4.3 3.7 7.4C19 16.5 12 21 12 21z" />
              </svg>
            </div>
            <div className="sz-mini-accent sz-accent-plus-bottom">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <rect x="9.5" y="3" width="5" height="18" rx="2.5" />
                <rect x="3" y="9.5" width="18" height="5" rx="2.5" />
              </svg>
            </div>
          </div>

          {/* 2 Inner Floating Frosted-Glass Feature Badges (Wide Desktop >= 1360px) */}
          <div className="sz-inner-badge-wrap sz-inner-left">
            <div className="sz-inner-badge sz-inner-emerald">
              <IconShieldCheck size={15} stroke={2.4} />
              <span>১০০% বিএমডিসি ভেরিফাইড</span>
            </div>
          </div>

          <div className="sz-inner-badge-wrap sz-inner-right">
            <div className="sz-inner-badge sz-inner-sky">
              <IconActivity size={15} stroke={2.4} />
              <span>রিয়েল-টাইম কিউ আপডেট</span>
            </div>
          </div>

          {/* Subtle Pastel Bottom Wave Accent */}
          <svg
            className="sz-bottom-wave-svg"
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="szWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.34" />
                <stop offset="50%" stopColor="#06B6D4" stopOpacity="0.30" />
                <stop offset="100%" stopColor="#F43F5E" stopOpacity="0.24" />
              </linearGradient>
            </defs>
            <path
              d="M0,48 C260,108 540,8 840,56 C1080,94 1280,32 1440,52 L1440,120 L0,120 Z"
              fill="url(#szWaveGrad)"
            />
          </svg>
        </div>

        {/* 4 Compact Interactive Floating Pastel Pills (Exact Counts, Razor-Sharp Text) */}
        <div className="sz-float-layer">
          <div className="sz-float-motion-wrap sz-float-tl">
            <div
              className="sz-float-badge sz-pill-emerald"
              onClick={() => navigate('/doctors')}
              title="বিশেষজ্ঞ ডাক্তার দেখুন"
            >
              <span className="sz-float-pill-icon sz-icon-emerald">
                <IconUserCheck size={16} stroke={2.4} />
              </span>
              <span className="sz-float-pill-label">
                {exactDoctorsBn !== null ? `${exactDoctorsBn} জন বিশেষজ্ঞ ডাক্তার` : 'বিশেষজ্ঞ ডাক্তার'}
              </span>
            </div>
          </div>

          <div className="sz-float-motion-wrap sz-float-bl">
            <div
              className="sz-float-badge sz-pill-amber"
              onClick={() => navigate('/hospitals')}
              title="হাসপাতাল ও চেম্বার দেখুন"
            >
              <span className="sz-float-pill-icon sz-icon-amber">
                <IconBuildingHospital size={16} stroke={2.4} />
              </span>
              <span className="sz-float-pill-label">
                {exactHospitalsBn !== null ? `${exactHospitalsBn}টি শীর্ষ হাসপাতাল ও চেম্বার` : 'শীর্ষ হাসপাতাল ও চেম্বার'}
              </span>
            </div>
          </div>

          <div className="sz-float-motion-wrap sz-float-tr">
            <div
              className="sz-float-badge sz-pill-rose"
              onClick={() => setShowLiveSerialModal(true)}
              title="লাইভ সিরিয়াল ট্র্যাক করুন"
            >
              <span className="sz-float-pill-icon sz-icon-rose">
                <IconBroadcast size={16} stroke={2.4} />
              </span>
              <span className="sz-float-pill-label">লাইভ সিরিয়াল ট্র্যাকিং</span>
              <span className="sz-live-inline-dot" />
            </div>
          </div>

          <div className="sz-float-motion-wrap sz-float-br">
            <div
              className="sz-float-badge sz-pill-sky"
              onClick={() => navigate('/quick-appointment')}
              title="দ্রুত অ্যাপয়েন্টমেন্ট নিন"
            >
              <span className="sz-float-pill-icon sz-icon-sky">
                <IconClock size={16} stroke={2.4} />
              </span>
              <span className="sz-float-pill-label">৩০ সেকেন্ডে দ্রুত বুকিং</span>
            </div>
          </div>
        </div>

        <Container style={{ maxWidth: 1120, position: 'relative', zIndex: 10 }}>
          <ScrollReveal direction="up" distance={20} duration={600}>
            <div className="text-center mx-auto hero-title-wrapper" style={{ maxWidth: 960 }}>
              {/* Top Animated Pill Badge */}
              <div className="sz-top-pill-wrap">
                <div className="sz-top-pill">
                  <span className="sz-ping-dot-wrap">
                    <span className="sz-ping-circle" />
                    <span className="sz-ping-core" />
                  </span>
                  <span className="sz-top-pill-text">
                    বাংলাদেশের আধুনিক{' '}
                    <span className="sz-top-pill-highlight">ডিজিটাল হেলথকেয়ার</span>{' '}
                    প্ল্যাটফর্ম
                  </span>
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="sz-top-pill-sparkle"
                  >
                    <path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" />
                    <path d="M20 2v4" />
                    <path d="M22 4h-4" />
                    <circle cx="4" cy="20" r="2" />
                  </svg>
                </div>
              </div>

              {/* Bold Display Headline with Curved Brush Swoosh (Style 1) */}
              <h1 className="sz-hero-h1">
                <span className="sz-hero-main-line">ডাক্তার অ্যাপয়েন্টমেন্ট এখন</span>{' '}
                <span className="sz-hero-highlight-box">
                  <span className="sz-hero-highlight-text">আরো সহজ ও দ্রুত</span>
                  <svg
                    className="sz-hero-swoosh-svg"
                    viewBox="0 0 360 26"
                    fill="none"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="szSwooshGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#10B981" stopOpacity="0.2" />
                        <stop offset="25%" stopColor="#059669" stopOpacity="0.95" />
                        <stop offset="65%" stopColor="#10B981" stopOpacity="0.95" />
                        <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.2" />
                      </linearGradient>
                    </defs>
                    <path
                      className="sz-swoosh-path-main"
                      d="M4 19 C 82 5, 235 4, 356 15 C 245 10, 95 11, 4 19 Z"
                      fill="url(#szSwooshGrad)"
                    />
                    <path
                      className="sz-swoosh-stroke-main"
                      d="M6 17 Q 180 4 354 14"
                      stroke="url(#szSwooshGrad)"
                      strokeWidth="3.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              {/* Rich Subtitle */}
              <p className="sz-hero-subtitle">
                {hero.subtitle ? (
                  hero.subtitle
                ) : (
                  <>
                    দেশের অভিজ্ঞ ও বিএমডিসি নিবন্ধিত{' '}
                    <strong className="sz-sub-strong">বিশেষজ্ঞ ডাক্তার</strong>, শীর্ষস্থানীয়{' '}
                    <strong className="sz-sub-strong">হাসপাতাল ও চেম্বার</strong> খুঁজুন এবং ঘরে বসেই নিমিষেই নিশ্চিত করুন আপনার{' '}
                    <strong className="sz-sub-strong">অ্যাপয়েন্টমেন্ট</strong> ও{' '}
                    <strong className="sz-sub-strong">লাইভ সিরিয়াল</strong>।
                  </>
                )}
              </p>

              {/* Rounded-Full Dual CTA Buttons (Vector Icons Only) */}
              <div className="sz-cta-row">
                <button
                  type="button"
                  onClick={() => navigate('/doctors')}
                  className="sz-btn-primary"
                >
                  <IconStethoscope size={21} stroke={2.4} />
                  <span>অ্যাপয়েন্টমেন্ট নিন</span>
                  <IconArrowRight size={18} stroke={2.5} className="sz-btn-arrow" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowLiveSerialModal(true)}
                  className="sz-btn-secondary"
                >
                  <span className="hero-btn-live-pulse" />
                  <IconActivity size={20} stroke={2.3} className="sz-btn-sec-icon" />
                  <span>লাইভ সিরিয়াল ট্র্যাকিং</span>
                  <IconChevronRight size={17} stroke={2.4} className="sz-btn-sec-arrow" />
                </button>
              </div>

              {/* Bottom 4 Colorful Checkmark Trust Pills */}
              <div className="sz-trust-pills-row">
                <span className="sz-trust-pill sz-trust-pill-emerald">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                  {exactDoctorsBn !== null ? `${exactDoctorsBn} জন বিশেষজ্ঞ ডাক্তার` : 'যাচাইকৃত বিশেষজ্ঞ ডাক্তার'}
                </span>

                <span className="sz-trust-pill sz-trust-pill-sky">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                  রিয়েল-টাইম লাইভ সিরিয়াল আপডেট
                </span>

                <span className="sz-trust-pill sz-trust-pill-amber">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                  ইনস্ট্যান্ট এসএমএস কনফার্মেশন
                </span>

                <span className="sz-trust-pill sz-trust-pill-indigo">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                  কোনো অতিরিক্ত ঝামেলা নেই
                </span>
              </div>

              {/* Animated Scroll-Down Button to Position Slider Perfectly */}
              <div
                className="hero-scroll-down-btn"
                onClick={handleScrollDown}
                title="নিচে স্লাইডার দেখুন"
                role="button"
                tabIndex={0}
                aria-label="Scroll to banner slider"
              >
                <div className="hero-scroll-icon">
                  <IconChevronsDown size={22} stroke={2.4} />
                </div>
              </div>
            </div>
          </ScrollReveal>
        </Container>
      </div>

      {/* MOBILE APP HERO VIEW (< 992px) - Matching Image 1 Reference */}
      <div className="hero-mobile-wrapper">
        <div className="hero-mobile-container">
          {/* 1. Mobile Hero Image-Only Banner Slider (Backend / Cloudflare R2 Managed) */}
          <div
            className="hero-mobile-banner-slider"
            onTouchStart={handleBannerTouchStart}
            onTouchMove={handleBannerTouchMove}
            onTouchEnd={handleBannerTouchEnd}
            onTouchCancel={() => setIsBannerTouching(false)}
          >
            <div
              className="hero-mobile-banner-track"
              style={{ transform: `translate3d(-${activeSlide * 100}%, 0, 0)` }}
            >
              {mobileBanners.map((slide, idx) => {
                const key = slide.id || idx
                const isLoaded = !!bannerLoadedMap[key]
                const hasLink = !!(slide.link && slide.link.trim())
                return (
                  <div
                    key={key}
                    className={`hero-mobile-banner-slide ${hasLink ? 'is-clickable' : ''}`}
                    onClick={() => handleMobileBannerClick(slide)}
                    role={hasLink ? 'button' : undefined}
                    tabIndex={hasLink ? 0 : undefined}
                  >
                    {!isLoaded && <div className="hero-mobile-banner-skeleton" aria-hidden="true" />}
                    <img
                      src={resolveMobileBannerSrc(slide.image)}
                      alt={slide.alt || 'Doctor Booklet Banner'}
                      className={`hero-mobile-banner-img ${isLoaded ? 'is-loaded' : ''}`}
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      fetchPriority={idx === 0 ? 'high' : 'auto'}
                      decoding="async"
                      draggable={false}
                      onLoad={() => setBannerLoadedMap(prev => ({ ...prev, [key]: true }))}
                      onError={(e) => {
                        e.currentTarget.onerror = null
                        e.currentTarget.src = '/mobile-hero-banner.png'
                        setBannerLoadedMap(prev => ({ ...prev, [key]: true }))
                      }}
                    />
                  </div>
                )
              })}
            </div>

            {mobileBanners.length > 1 && (
              <div className="hero-mobile-banner-dots" role="tablist" aria-label="Banner slides">
                {mobileBanners.map((slide, idx) => (
                  <button
                    key={slide.id || idx}
                    type="button"
                    role="tab"
                    aria-selected={activeSlide === idx}
                    aria-label={`ব্যানার ${idx + 1}`}
                    className={`hero-mobile-banner-dot ${activeSlide === idx ? 'active' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      setActiveSlide(idx)
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* 2. Search & Filter Bar */}
          <form onSubmit={handleSearch} className="hero-mobile-search-row">
            <div className={`hero-mobile-search-pill ${searchText.trim() ? 'has-text' : ''}`}>
              <IconSearch size={19} className="hero-mobile-search-icon" />
              <input
                ref={mobileSearchInputRef}
                type="text"
                placeholder={animatedPlaceholder || ' '}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="hero-mobile-search-input"
              />
              {searchText.trim().length > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchText('')
                      mobileSearchInputRef.current?.focus()
                    }}
                    className="hero-mobile-clear-btn"
                    title="মুছুন"
                    aria-label="মুছুন"
                  >
                    <IconX size={15} stroke={2.2} />
                  </button>
                  <button
                    type="submit"
                    className="hero-mobile-go-btn"
                    title="খুঁজুন"
                    aria-label="খুঁজুন"
                  >
                    <IconArrowRight size={16} stroke={2.4} />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleVoiceSearch}
                  className="hero-mobile-mic-btn"
                  title="ভয়েস সার্চ"
                  aria-label="ভয়েস সার্চ"
                >
                  <IconMicrophone size={18} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setUnifiedTab('specialty')
                setShowUnifiedModal(true)
              }}
              className={`hero-mobile-filter-btn ${locationLabel || specialtyLabel || hospitalLabel ? 'active' : ''}`}
              title="ফিল্টার ও অনুসন্ধান"
            >
              <IconAdjustmentsHorizontal size={22} />
              {(locationLabel || specialtyLabel || hospitalLabel) && (
                <span className="hero-mobile-filter-active-dot" />
              )}
            </button>
          </form>

          <VoiceSearchModal
            isOpen={showVoiceModal}
            onClose={() => setShowVoiceModal(false)}
            onTranscript={(text) => setSearchText(text)}
            onComplete={(text) => {
              setSearchText(text)
              setTimeout(() => mobileSearchInputRef.current?.focus(), 60)
            }}
            hint="যেমন: মেডিসিন বিশেষজ্ঞ, হৃদরোগ ডাক্তার, ঢাকা..."
          />

          {/* 3. Native Super-App 3x3 Quick Services Dock */}
          <div className="hero-mobile-app-dock">
            <div className="hero-mobile-app-grid">
              {/* 1. জনপ্রিয় ডাক্তার (Top 10 Doctors) */}
              <button
                type="button"
                className="hero-mobile-app-tile"
                onClick={() => navigate('/doctors?top_10=1')}
              >
                <div className="hero-mobile-app-squircle squircle-amber">
                  <IconFlame size={22} color="#D97706" stroke={2.1} />
                </div>
                <span className="hero-mobile-app-label">জনপ্রিয়<br />ডাক্তার</span>
              </button>

              {/* 2. আজকের ডাক্তার */}
              <button
                type="button"
                className="hero-mobile-app-tile"
                onClick={() => navigate('/doctors?date=today')}
              >
                <div className="hero-mobile-app-squircle squircle-emerald">
                  {todayDoctors.length > 0 ? (
                    <span className="hero-mobile-app-badge badge-emerald">
                      <span className="hero-mobile-app-pulse" />
                      {toBnNumber(todayDoctors.length)}+
                    </span>
                  ) : (
                    <span className="hero-mobile-app-status-dot" aria-hidden="true" />
                  )}
                  <IconCalendarCheck size={22} color="#059669" stroke={2.1} />
                </div>
                <span className="hero-mobile-app-label">আজকের<br />ডাক্তার</span>
              </button>

              {/* 3. সম্প্রতি দেখা */}
              <button
                type="button"
                className="hero-mobile-app-tile"
                onClick={() => setShowRecentlyViewedPopup(true)}
              >
                <div className="hero-mobile-app-squircle squircle-indigo">
                  {recentlyViewedCount > 0 && (
                    <span className="hero-mobile-app-badge badge-indigo badge-count">
                      {toBnNumber(recentlyViewedCount)}
                    </span>
                  )}
                  <IconHistory size={22} color="#4F46E5" stroke={2.1} />
                </div>
                <span className="hero-mobile-app-label">সম্প্রতি<br />দেখা</span>
              </button>

              {/* 4. অ্যাপয়েন্টমেন্ট বুক করুন */}
              <button
                type="button"
                className="hero-mobile-app-tile"
                onClick={() => navigate('/quick-appointment')}
              >
                <div className="hero-mobile-app-squircle squircle-mint">
                  <IconCalendarEvent size={22} color="#00803D" stroke={2.1} />
                </div>
                <span className="hero-mobile-app-label">অ্যাপয়েন্টমেন্ট<br />বুক করুন</span>
              </button>

              {/* 5. লাইভ সিরিয়াল ট্র্যাকিং */}
              <button
                type="button"
                className="hero-mobile-app-tile"
                onClick={() => setShowLiveSerialModal(true)}
              >
                <div className="hero-mobile-app-squircle squircle-cyan">
                  <span className="hero-mobile-app-badge badge-cyan">
                    <span className="hero-mobile-app-pulse" />
                    LIVE
                  </span>
                  <IconActivity size={22} color="#0284C7" stroke={2.2} />
                </div>
                <span className="hero-mobile-app-label">লাইভ সিরিয়াল<br />ট্র্যাকিং</span>
              </button>

              {/* 6. বিশেষজ্ঞ ডাক্তার */}
              <button
                type="button"
                className="hero-mobile-app-tile"
                onClick={() => navigate('/doctors')}
              >
                <div className="hero-mobile-app-squircle squircle-orange">
                  <IconUserCheck size={22} color="#EA580C" stroke={2.1} />
                </div>
                <span className="hero-mobile-app-label">বিশেষজ্ঞ<br />ডাক্তার</span>
              </button>

              {/* 7. রক্তদাতা */}
              <button
                type="button"
                className="hero-mobile-app-tile"
                onClick={() => navigate('/blood-donors')}
              >
                <div className="hero-mobile-app-squircle squircle-rose">
                  <IconDroplet size={22} color="#E11D48" stroke={2.1} />
                </div>
                <span className="hero-mobile-app-label">রক্তদাতা</span>
              </button>

              {/* 8. ফার্মেসি */}
              <button
                type="button"
                className="hero-mobile-app-tile"
                onClick={() => navigate('/pharmacies')}
              >
                <div className="hero-mobile-app-squircle squircle-teal">
                  <IconBuildingStore size={22} color="#0D9488" stroke={2.1} />
                </div>
                <span className="hero-mobile-app-label">ফার্মেসি</span>
              </button>

              {/* 9. অ্যাম্বুলেন্স */}
              <button
                type="button"
                className="hero-mobile-app-tile"
                onClick={() => navigate('/ambulances')}
              >
                <div className="hero-mobile-app-squircle squircle-red">
                  <span className="hero-mobile-app-badge badge-red">
                    <span className="hero-mobile-app-pulse" />
                    ২৪/৭
                  </span>
                  <IconAmbulance size={22} color="#DC2626" stroke={2.1} />
                </div>
                <span className="hero-mobile-app-label">অ্যাম্বুলেন্স</span>
              </button>
            </div>
          </div>

          {/* 6. Popular Specialties Section (জনপ্রিয় বিশেষজ্ঞতা - Option 1: Matching Horizontal Squircle App Dock) */}
          <div className="hero-mobile-specialties-section">
            <div className="hero-mobile-section-header">
              <h3 className="hero-mobile-section-title">জনপ্রিয় বিশেষজ্ঞতা</h3>
              <button
                type="button"
                className="hero-mobile-section-all-link"
                onClick={() => setShowAllSpecialtiesPopup(true)}
              >
                সব দেখুন
              </button>
            </div>

            <div className="hero-mobile-spec-dock">
              <div className="hero-mobile-spec-scroll">
                {top10Specialties.map((spec) => {
                  const meta = getMobileSpecialtyMeta(spec)
                  return (
                    <button
                      type="button"
                      key={spec.id || meta.name}
                      className="hero-mobile-spec-tile"
                      onClick={() => handleSpecialtyClick(spec)}
                    >
                      <div
                        className="hero-mobile-spec-squircle"
                        style={{
                          background: `linear-gradient(145deg, #FFFFFF 0%, ${meta.bg || '#F0FDF4'} 45%, ${meta.border || '#DCFCE7'} 100%)`,
                        }}
                      >
                        {meta.icon}
                      </div>
                      <span className="hero-mobile-spec-label" title={meta.name}>
                        {meta.name}
                      </span>
                    </button>
                  )
                })}

                {/* Last Tile: সব দেখুন (Opens All Specialties Popup) */}
                <button
                  type="button"
                  className="hero-mobile-spec-tile"
                  onClick={() => setShowAllSpecialtiesPopup(true)}
                >
                  <div className="hero-mobile-spec-squircle hero-mobile-spec-squircle-all">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="4" y="4" width="6" height="6" rx="2" fill="rgba(5, 150, 105, 0.16)" />
                      <rect x="14" y="4" width="6" height="6" rx="2" fill="rgba(5, 150, 105, 0.16)" />
                      <rect x="4" y="14" width="6" height="6" rx="2" fill="rgba(5, 150, 105, 0.16)" />
                      <rect x="14" y="14" width="6" height="6" rx="2" fill="rgba(5, 150, 105, 0.16)" />
                    </svg>
                  </div>
                  <span className="hero-mobile-spec-label hero-mobile-spec-label-all">
                    সব দেখুন
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* 7. Today Doctors Section (আজ যেসব ডাক্তার বসবেন - Matching Reference Design) */}
          {(loadingTodayDoctors || todayDoctors.length > 0) && (
            <div className="hero-mobile-today-doctors-section">
              <div className="hero-mobile-section-header">
                <h3 className="hero-mobile-section-title">আজ যেসব ডাক্তার বসবেন</h3>
                <button
                  type="button"
                  className="hero-mobile-section-all-link"
                  onClick={() => navigate('/doctors?date=today')}
                >
                  সব দেখুন
                </button>
              </div>

              {loadingTodayDoctors ? (
                <div className="hero-mobile-today-scroll">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="hero-mobile-today-card hero-mobile-today-skeleton">
                      <div className="hero-mobile-today-skeleton-img" />
                      <div className="hero-mobile-today-skeleton-line short" />
                      <div className="hero-mobile-today-skeleton-line" />
                      <div className="hero-mobile-today-skeleton-line shorter" />
                      <div className="hero-mobile-today-skeleton-btn" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="hero-mobile-today-scroll">
                  {todayDoctors.map((doc) => {
                    const isFav = isDoctorFavorite(doc.id)
                    const photo = doc.photo || doc.photo_url || doc.image || doc.avatar || doc.profile_image
                    const docImg = photo ? getMediaUrl(photo) : '/images/default-doctor.png'
                    const docName = doc.name_bn || doc.name || doc.doctor_name || 'ডা. বিশেষজ্ঞ'
                    const specialty = getDoctorSpecialtyTitle(doc)
                    const hospital = getDoctorHospitalTitle(doc)
                    const rating = getDoctorRating(doc)
                    const reviewsCount = getDoctorReviewsCount(doc)

                    return (
                      <div
                        key={doc.id}
                        className="hero-mobile-today-card"
                        onClick={() => navigate(getDoctorUrl(doc))}
                      >
                        {/* Wishlist Heart Button */}
                        <button
                          type="button"
                          className={`hero-mobile-today-fav-btn ${isFav ? 'active' : ''}`}
                          aria-label="Wishlist"
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleFavoriteDoctor(doc)
                          }}
                        >
                          <IconHeart size={18} fill={isFav ? '#EF4444' : 'none'} color={isFav ? '#EF4444' : '#94A3B8'} stroke={1.8} />
                        </button>

                        {/* Doctor Avatar Circle */}
                        <div className="hero-mobile-today-avatar-wrap">
                          <img
                            src={docImg}
                            alt={docName}
                            className="hero-mobile-today-avatar-img"
                            onError={(e) => {
                              e.currentTarget.onerror = null
                              e.currentTarget.src = '/images/default-doctor.png'
                            }}
                          />
                        </div>

                        {/* Doctor Name */}
                        <h4 className="hero-mobile-today-name" title={docName}>
                          {docName}
                        </h4>

                        {/* Specialty */}
                        <div className="hero-mobile-today-specialty" title={specialty}>
                          {specialty}
                        </div>

                        {/* Hospital & Location */}
                        <div className="hero-mobile-today-hospital" title={hospital}>
                          {hospital}
                        </div>

                        {/* Star Rating & Review Count */}
                        <div className="hero-mobile-today-rating">
                          <IconStarFilled size={15} color="#F59E0B" />
                          <span className="hero-mobile-today-rating-val">{toBnNumber(rating)}</span>
                          <span className="hero-mobile-today-rating-count">({toBnNumber(reviewsCount)})</span>
                        </div>

                        {/* Action Button: অ্যাপয়েন্টমেন্ট নিন */}
                        <button
                          type="button"
                          className="hero-mobile-today-book-btn"
                          onClick={(e) => {
                            e.stopPropagation()
                            navigate(getBookingUrl(doc, doc.matched_chamber?.id || null, 'today'))
                          }}
                        >
                          অ্যাপয়েন্টমেন্ট নিন
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 4. Smart Unified Search Bottom Sheet Modal (Portal to body for top z-index) */}
      {showUnifiedModal && typeof document !== 'undefined' && createPortal(
        <div
          ref={unifiedOverlayRef}
          className="hero-mobile-unified-overlay"
          onClick={closeUnifiedSheet}
        >
          <div
            ref={unifiedSheetRef}
            className={`hero-mobile-unified-popup ${isUnifiedSheetExpanded ? 'is-expanded' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Drag Indicator Handle Bar (Swipe down to dismiss, tap to expand/collapse) */}
            <div
              className="hero-mobile-sheet-drag-zone"
              onClick={() => {
                if (Date.now() - lastUnifiedDragEndTimeRef.current < 250) return
                const next = !isUnifiedSheetExpandedRef.current
                setIsUnifiedSheetExpanded(next)
                isUnifiedSheetExpandedRef.current = next
                if (unifiedSheetRef.current) {
                  unifiedSheetRef.current.style.transition = 'height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1)'
                  unifiedSheetRef.current.style.height = next ? '92dvh' : '78dvh'
                  unifiedSheetRef.current.style.maxHeight = next ? '92dvh' : '78dvh'
                }
              }}
            >
              <div className="hero-mobile-sheet-drag-bar" />
            </div>

            {/* Header */}
            <div className="hero-mobile-unified-header">
              <div className="hero-mobile-unified-header-text">
                <div className="hero-mobile-unified-title">
                  <span>ডাক্তার ও সেবা অনুসন্ধান</span>
                  {activeFiltersCount > 0 && (
                    <span className="hero-mobile-unified-badge">
                      {toBnNumber(activeFiltersCount)}
                    </span>
                  )}
                </div>
                <div className="hero-mobile-unified-sub">
                  পছন্দের বিভাগ, অবস্থান বা হাসপাতাল বেছে নিন
                </div>
              </div>
              <button
                type="button"
                onClick={closeUnifiedSheet}
                aria-label="Close"
                className="hero-mobile-unified-close-btn"
              >
                <IconX size={17} stroke={2.2} />
              </button>
            </div>

            {/* Clean Modern Underline Tab Bar */}
            <div className="hero-mobile-unified-tabs-wrap">
              <div className="hero-mobile-unified-tabs">
                <button
                  type="button"
                  className={`hero-mobile-unified-tab ${unifiedTab === 'specialty' ? 'active' : ''}`}
                  onClick={() => setUnifiedTab('specialty')}
                >
                  <IconStethoscope size={16} stroke={unifiedTab === 'specialty' ? 2.1 : 1.8} />
                  <span>বিশেষজ্ঞতা</span>
                  {specialtyLabel && <span className="unified-tab-dot" />}
                </button>

                <button
                  type="button"
                  className={`hero-mobile-unified-tab ${unifiedTab === 'location' ? 'active' : ''}`}
                  onClick={() => setUnifiedTab('location')}
                >
                  <IconMapPin size={16} stroke={unifiedTab === 'location' ? 2.1 : 1.8} />
                  <span>অবস্থান</span>
                  {locationLabel && <span className="unified-tab-dot" />}
                </button>

                <button
                  type="button"
                  className={`hero-mobile-unified-tab ${unifiedTab === 'hospital' ? 'active' : ''}`}
                  onClick={() => setUnifiedTab('hospital')}
                >
                  <IconBuildingHospital size={16} stroke={unifiedTab === 'hospital' ? 2.1 : 1.8} />
                  <span>হাসপাতাল</span>
                  {hospitalLabel && <span className="unified-tab-dot" />}
                </button>
              </div>
            </div>

            {/* Live Selected Filter Chips */}
            {(specialtyLabel || locationLabel || hospitalLabel) && (
              <div className="hero-mobile-unified-chips">
                {specialtyLabel && (
                  <span className="hero-mobile-unified-chip">
                    <IconStethoscope size={12} stroke={2.3} />
                    <span className="hero-mobile-unified-chip-text">{specialtyLabel}</span>
                    <button
                      type="button"
                      className="hero-mobile-unified-chip-x"
                      aria-label="বিশেষজ্ঞতা মুছুন"
                      onClick={() => {
                        setSelectedSpecialty('')
                        setSpecialtyLabel('')
                      }}
                    >
                      <IconX size={12} stroke={2.6} />
                    </button>
                  </span>
                )}
                {locationLabel && (
                  <span className="hero-mobile-unified-chip hero-mobile-unified-chip-loc">
                    <IconMapPin size={12} stroke={2.3} />
                    <span className="hero-mobile-unified-chip-loc-text">
                      {locationLabel.split('>').map(s => s.trim()).filter(Boolean).join(' › ')}
                    </span>
                    <button
                      type="button"
                      className="hero-mobile-unified-chip-x"
                      aria-label="অবস্থান মুছুন"
                      onClick={() => {
                        setLocationLabel('')
                        setLocationParams({})
                      }}
                    >
                      <IconX size={12} stroke={2.6} />
                    </button>
                  </span>
                )}
                {hospitalLabel && (
                  <span className="hero-mobile-unified-chip">
                    <IconBuildingHospital size={12} stroke={2.3} />
                    <span className="hero-mobile-unified-chip-text">{hospitalLabel}</span>
                    <button
                      type="button"
                      className="hero-mobile-unified-chip-x"
                      aria-label="হাসপাতাল মুছুন"
                      onClick={() => {
                        setSelectedHospital('')
                        setHospitalLabel('')
                      }}
                    >
                      <IconX size={12} stroke={2.6} />
                    </button>
                  </span>
                )}
              </div>
            )}

            {/* Swipeable Horizontal Tab Pager Content Body */}
            <div ref={unifiedBodyRef} className="hero-mobile-unified-content">
              <div ref={unifiedPagerTrackRef} className="hero-mobile-unified-pager-track">
                <div className="hero-mobile-unified-pager-pane">
                  <UnifiedSpecialtyTab
                    activeSpecialtiesList={activeSpecialtiesList}
                    selectedSpecialty={selectedSpecialty}
                    setSelectedSpecialty={setSelectedSpecialty}
                    specialtyLabel={specialtyLabel}
                    setSpecialtyLabel={setSpecialtyLabel}
                    getMobileSpecialtyMeta={getMobileSpecialtyMeta}
                  />
                </div>

                <div className="hero-mobile-unified-pager-pane">
                  <UnifiedLocationTab
                    locationParams={locationParams}
                    setLocationParams={setLocationParams}
                    locationLabel={locationLabel}
                    setLocationLabel={setLocationLabel}
                  />
                </div>

                <div className="hero-mobile-unified-pager-pane">
                  <UnifiedHospitalTab
                    hospitals={hospitals}
                    selectedHospital={selectedHospital}
                    setSelectedHospital={setSelectedHospital}
                    hospitalLabel={hospitalLabel}
                    setHospitalLabel={setHospitalLabel}
                  />
                </div>
              </div>
            </div>

            {/* Sticky Action Footer */}
            <div className="hero-mobile-unified-footer">
              <button
                type="button"
                className={`hero-mobile-unified-reset-btn ${activeFiltersCount === 0 ? 'is-muted' : 'is-active'}`}
                disabled={activeFiltersCount === 0}
                onClick={handleResetAllFilters}
              >
                <IconRotate size={15} stroke={2.2} />
                <span>রিসেট</span>
              </button>
              <button
                type="button"
                className="hero-mobile-unified-search-btn"
                onClick={(e) => {
                  closeUnifiedSheet()
                  handleSearch(e)
                }}
              >
                <IconSearch size={17} stroke={2.4} />
                <span>ডাক্তার খুঁজুন</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 5. All Specialties Mobile Popup / Modal (Rendered into document.body to ensure top z-index over bottom nav) */}
      {showAllSpecialtiesPopup && typeof document !== 'undefined' && createPortal(
        <div
          ref={specOverlayRef}
          className="hero-mobile-specialties-overlay"
          onClick={closeSpecialtiesPopup}
        >
          <div
            ref={specSheetRef}
            className={`hero-mobile-specialties-popup ${isSpecPopupExpanded ? 'is-expanded' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Drag Indicator Handle Bar (Swipe down to dismiss, tap to expand/collapse) */}
            <div
              className="hero-mobile-sheet-drag-zone"
              onClick={() => {
                if (Date.now() - lastSpecPopupDragEndTimeRef.current < 250) return
                const next = !isSpecPopupExpandedRef.current
                setIsSpecPopupExpanded(next)
                isSpecPopupExpandedRef.current = next
                if (specSheetRef.current) {
                  specSheetRef.current.style.transition = 'height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1)'
                  specSheetRef.current.style.height = next ? '92dvh' : '70dvh'
                  specSheetRef.current.style.maxHeight = next ? '92dvh' : '70dvh'
                }
              }}
            >
              <div className="hero-mobile-sheet-drag-bar" />
            </div>

            {/* Header (Swipeable) */}
            <div
              className="hero-mobile-specialties-popup-header"
            >
              <div>
                <div className="hero-mobile-specialties-popup-title">
                  সকল বিশেষজ্ঞতা
                  <span className="hero-mobile-specialties-count-badge">
                    {activeSpecialtiesList.length} টি বিভাগ
                  </span>
                </div>
                <div className="hero-mobile-specialties-popup-sub">
                  যেকোনো বিভাগ নির্বাচন করে সরাসরি ডাক্তারের তালিকা দেখুন
                </div>
              </div>
              <button
                type="button"
                className="loc-close-btn"
                onClick={closeSpecialtiesPopup}
              >
                <IconX size={20} />
              </button>
            </div>

            {/* Search Input */}
            <div className="hero-mobile-specialties-popup-search">
              <div className="hero-mobile-specialties-search-box">
                <IconSearch size={18} color="#00803D" />
                <input
                  type="text"
                  placeholder="বিভাগের নাম লিখে খুঁজুন (মেডিসিন, হৃদরোগ...)"
                  value={specialtySearchQuery}
                  onChange={(e) => setSpecialtySearchQuery(e.target.value)}
                  className="hero-mobile-specialties-search-input"
                />
                {specialtySearchQuery && (
                  <button
                    type="button"
                    onClick={() => setSpecialtySearchQuery('')}
                    className="hero-mobile-specialties-search-clear"
                  >
                    <IconX size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* Grid of Specialties */}
            <div ref={specBodyRef} className="hero-mobile-specialties-popup-grid">
              {filteredPopupSpecialties.map((spec) => {
                const meta = getMobileSpecialtyMeta(spec)
                return (
                  <div
                    key={spec.id || meta.name}
                    className="hero-mobile-specialties-popup-card"
                    style={{ backgroundColor: meta.bg, borderColor: meta.border }}
                    onClick={() => handleSpecialtyClick(spec)}
                  >
                    <div className="hero-mobile-specialty-icon">
                      {meta.icon}
                    </div>
                    <div className="hero-mobile-specialty-name">
                      {meta.name}
                    </div>
                  </div>
                )
              })}
              {filteredPopupSpecialties.length === 0 && (
                <div className="hero-mobile-specialties-empty">
                  <IconSearch size={32} color="#94A3B8" />
                  <div>কোনো বিশেষজ্ঞ বিভাগ পাওয়া যায়নি</div>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 6. Mobile Emergency Services Popup (Center Dialog - Informative & Beautiful) */}
      {showEmergencyPopup && typeof document !== 'undefined' && createPortal(
        <div
          className="hero-emergency-sheet-overlay"
          onClick={() => setShowEmergencyPopup(false)}
        >
          <div
            className="hero-emergency-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="hero-emergency-sheet-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="hero-emergency-header-badge">
                  <IconAmbulance size={20} color="#DC2626" stroke={2.2} />
                </div>
                <div>
                  <h4 className="hero-emergency-sheet-title">জরুরি স্বাস্থ্য সেবা</h4>
                  <p className="hero-emergency-sheet-sub">প্রয়োজনীয় সেবাটি নির্বাচন করুন</p>
                </div>
              </div>
              <button
                type="button"
                className="hero-emergency-close-btn"
                onClick={() => setShowEmergencyPopup(false)}
                title="বন্ধ করুন"
              >
                <IconX size={17} />
              </button>
            </div>

            {/* Informative & Beautiful Cards List */}
            <div className="hero-emergency-options-list">
              {/* Option 1: Blood */}
              <div
                className="hero-emergency-info-card card-blood"
                onClick={() => {
                  setShowEmergencyPopup(false)
                  navigate('/blood-donors')
                }}
              >
                <div className="hero-emergency-card-icon icon-blood">
                  <IconDroplet size={21} stroke={2.2} />
                </div>
                <div className="hero-emergency-card-text">
                  <div className="hero-emergency-card-title">রক্তদাতাদের তালিকা</div>
                  <div className="hero-emergency-card-desc">রক্তদাতার সন্ধান ও সরাসরি যোগাযোগ</div>
                </div>
                <div className="hero-emergency-card-arrow arrow-blood">
                  <IconChevronRight size={17} stroke={2.4} />
                </div>
              </div>

              {/* Option 2: Pharmacy */}
              <div
                className="hero-emergency-info-card card-pharmacy"
                onClick={() => {
                  setShowEmergencyPopup(false)
                  navigate('/pharmacies')
                }}
              >
                <div className="hero-emergency-card-icon icon-pharmacy">
                  <IconBuildingStore size={21} stroke={2.2} />
                </div>
                <div className="hero-emergency-card-text">
                  <div className="hero-emergency-card-title">অনুমোদিত ফার্মেসি তালিকা</div>
                  <div className="hero-emergency-card-desc">নিকটস্থ ফার্মেসি ও জরুরি ওষুধ সেবা</div>
                </div>
                <div className="hero-emergency-card-arrow arrow-pharmacy">
                  <IconChevronRight size={17} stroke={2.4} />
                </div>
              </div>

              {/* Option 3: Ambulance */}
              <div
                className="hero-emergency-info-card card-ambulance"
                onClick={() => {
                  setShowEmergencyPopup(false)
                  navigate('/ambulances')
                }}
              >
                <div className="hero-emergency-card-icon icon-ambulance">
                  <IconAmbulance size={21} stroke={2.2} />
                </div>
                <div className="hero-emergency-card-text">
                  <div className="hero-emergency-card-title">জরুরি অ্যাম্বুলেন্স তালিকা</div>
                  <div className="hero-emergency-card-desc">হাসপাতালের নিজস্ব ২৪/৭ হটলাইন</div>
                </div>
                <div className="hero-emergency-card-arrow arrow-ambulance">
                  <IconChevronRight size={17} stroke={2.4} />
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 7. Recently Viewed Doctors Mobile Bottom Sheet */}
      {showRecentlyViewedPopup && typeof document !== 'undefined' && createPortal(
        <div
          ref={recentViewedOverlayRef}
          className="hero-recent-viewed-overlay"
          onClick={closeRecentlyViewedPopup}
        >
          <div
            ref={recentViewedSheetRef}
            className={`hero-recent-viewed-sheet ${isRecentViewedExpanded ? 'is-expanded' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag Handle */}
            <div
              className="hero-mobile-sheet-drag-zone"
              onClick={() => {
                if (Date.now() - lastRecentViewedDragEndTimeRef.current < 250) return
                const next = !isRecentViewedExpandedRef.current
                setIsRecentViewedExpanded(next)
                isRecentViewedExpandedRef.current = next
                if (recentViewedSheetRef.current) {
                  recentViewedSheetRef.current.style.transition = 'height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1)'
                  recentViewedSheetRef.current.style.height = next ? '90dvh' : '70dvh'
                  recentViewedSheetRef.current.style.maxHeight = next ? '90dvh' : '70dvh'
                }
              }}
            >
              <div className="hero-mobile-sheet-drag-bar" />
            </div>

            {/* Header */}
            <div className="hero-recent-viewed-header">
              <div className="hero-recent-viewed-header-left">
                <div className="hero-recent-viewed-header-icon">
                  <IconHistory size={18} color="#4F46E5" stroke={2.2} />
                </div>
                <div className="hero-recent-viewed-title-wrap">
                  <div className="hero-recent-viewed-title">
                    <span>সম্প্রতি দেখা ডাক্তার</span>
                    {recentlyViewedCount > 0 && (
                      <span className="hero-recent-viewed-count-pill">
                        {toBnNumber(recentlyViewedCount)}
                      </span>
                    )}
                  </div>
                  <div className="hero-recent-viewed-sub">
                    আপনার ব্রাউজ করা ডাক্তারদের তালিকা
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="hero-recent-viewed-close-btn"
                onClick={closeRecentlyViewedPopup}
                aria-label="বন্ধ করুন"
              >
                <IconX size={18} stroke={2.2} />
              </button>
            </div>

            {/* Slim Utility Action Strip (only when list has items) */}
            {recentlyViewedCount > 0 && (
              <div className="hero-recent-viewed-toolbar">
                <span className="hero-recent-viewed-toolbar-text">
                  সর্বশেষ {toBnNumber(recentlyViewedCount)} জন ডাক্তার
                </span>
                <button
                  type="button"
                  className="hero-recent-viewed-clear-btn"
                  onClick={clearRecentlyViewedDoctors}
                >
                  <IconTrash size={13} stroke={2.2} />
                  <span>সব মুছুন</span>
                </button>
              </div>
            )}

            {/* Content List */}
            <div ref={recentViewedBodyRef} className="hero-recent-viewed-body">
              {recentlyViewedDoctors.length === 0 ? (
                <div className="hero-recent-viewed-empty">
                  <div className="hero-recent-viewed-empty-icon">
                    <IconHistory size={30} color="#6366F1" stroke={1.8} />
                  </div>
                  <div className="hero-recent-viewed-empty-title">
                    এখনো কোনো ডাক্তার দেখা হয়নি
                  </div>
                  <p className="hero-recent-viewed-empty-desc">
                    আপনি যেকোনো ডাক্তারের প্রোফাইল দেখলে সেটি এখানে স্বয়ংক্রিয়ভাবে জমা থাকবে, যাতে পরবর্তীতে এক ট্যাপেই খুঁজে পান।
                  </p>
                  <button
                    type="button"
                    className="hero-recent-viewed-explore-btn"
                    onClick={() => {
                      closeRecentlyViewedPopup()
                      navigate('/doctors')
                    }}
                  >
                    <span>সকল ডাক্তার দেখুন</span>
                    <IconArrowRight size={16} stroke={2.4} />
                  </button>
                </div>
              ) : (
                <div className="hero-recent-viewed-list">
                  {recentlyViewedDoctors.map((doc) => {
                    const docImg = doc.photo ? getMediaUrl(doc.photo) : '/images/default-doctor.png'
                    const displayName = doc.name || doc.name_bn || 'Specialist Doctor'
                    const relTime = formatRelativeViewedTimeBn(doc.viewed_at)

                    return (
                      <div
                        key={doc.id}
                        className="hero-recent-viewed-item"
                        onClick={() => {
                          closeRecentlyViewedPopup()
                          navigate(doc.url || '/doctors')
                        }}
                      >
                        <div className="hero-recent-viewed-avatar">
                          <img
                            src={docImg}
                            alt={displayName}
                            onError={(e) => {
                              e.currentTarget.onerror = null
                              e.currentTarget.src = '/images/default-doctor.png'
                            }}
                          />
                        </div>

                        <div className="hero-recent-viewed-info">
                          <div className="hero-recent-viewed-name">{displayName}</div>
                          <div className="hero-recent-viewed-spec">{doc.specialty}</div>
                          {doc.hospital && (
                            <div className="hero-recent-viewed-hosp">{doc.hospital}</div>
                          )}
                          <div className="hero-recent-viewed-meta">
                            {doc.rating > 0 && (
                              <span className="hero-recent-viewed-rating">
                                <IconStarFilled size={12} color="#F59E0B" />
                                {toBnNumber(doc.rating.toFixed(1))}
                              </span>
                            )}
                            {relTime && (
                              <span className="hero-recent-viewed-time">{relTime}</span>
                            )}
                          </div>
                        </div>

                        <div className="hero-recent-viewed-actions">
                          <button
                            type="button"
                            className="hero-recent-viewed-book-btn"
                            onClick={(e) => {
                              e.stopPropagation()
                              closeRecentlyViewedPopup()
                              navigate(doc.booking_url || '/book-appointment')
                            }}
                          >
                            বুক করুন
                          </button>
                          <button
                            type="button"
                            className="hero-recent-viewed-remove-btn"
                            aria-label="তালিকা থেকে সরান"
                            onClick={(e) => {
                              e.stopPropagation()
                              removeRecentlyViewedDoctor(doc.id)
                            }}
                          >
                            <IconX size={15} stroke={2.2} />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      <style>{`
        /* ── Stable Typewriter Container (Zero Layout Shift) ──── */
        .hero-typed-wrapper {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          white-space: nowrap;
          min-height: 1.35em;
          line-height: 1.35;
        }

        /* ── Hero Section Background Layers ──── */
        .hero-section-main {
          position: relative;
          overflow: hidden;
        }

        /* ── Clean Light Mint-White Healthcare Background Canvas ──── */
        .hero-ambient-canvas {
          position: absolute;
          inset: 0;
          overflow: hidden;
          pointer-events: none;
          z-index: -1;
        }

        .hero-canvas-base {
          position: absolute;
          inset: 0;
          background: linear-gradient(180deg, #E8FAF1 0%, #F4FCF8 56%, #FFFFFF 100%);
          z-index: 1;
        }

        /* ── Medical Cross & Atmospheric Symbols ── */
        .hero-medical-symbols {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 2;
        }

        .hero-med-symbol {
          position: absolute;
          font-family: system-ui, -apple-system, sans-serif;
          font-weight: 300;
          color: rgba(52, 211, 153, 0.16);
          line-height: 1;
          user-select: none;
          pointer-events: none;
          animation: heroSymbolFloat 12s ease-in-out infinite alternate;
        }

        .hero-med-cross-1 {
          top: 18%;
          left: 6%;
          font-size: 58px;
          animation-duration: 10s;
        }

        .hero-med-cross-2 {
          top: 26%;
          right: 7%;
          font-size: 72px;
          color: rgba(56, 189, 248, 0.14);
          animation-duration: 14s;
          animation-delay: -3s;
        }

        .hero-med-cross-3 {
          top: 64%;
          left: 12%;
          font-size: 40px;
          animation-duration: 11s;
          animation-delay: -5s;
        }

        .hero-med-cross-4 {
          top: 56%;
          right: 12%;
          font-size: 48px;
          color: rgba(52, 211, 153, 0.12);
          animation-duration: 13s;
          animation-delay: -2s;
        }

        .hero-med-cross-5 {
          top: 10%;
          right: 25%;
          font-size: 34px;
          animation-duration: 9s;
          animation-delay: -6s;
        }

        @keyframes heroSymbolFloat {
          0% { transform: translateY(0px) rotate(0deg); opacity: 0.5; }
          50% { transform: translateY(-16px) rotate(8deg); opacity: 0.9; }
          100% { transform: translateY(12px) rotate(-6deg); opacity: 0.6; }
        }

        /* ── Modern Glowing Medical Bio-Bubbles ── */
        .hero-bubbles-container {
          position: absolute;
          inset: 0;
          overflow: hidden;
          pointer-events: none;
          z-index: 2;
        }

        .hero-bubble {
          position: absolute;
          border-radius: 50%;
          background: radial-gradient(circle at 32% 28%, rgba(255, 255, 255, 0.42) 0%, rgba(52, 211, 153, 0.18) 40%, rgba(56, 189, 248, 0.10) 75%, transparent 100%);
          border: 1px solid rgba(255, 255, 255, 0.22);
          box-shadow: inset 0 2px 6px rgba(255, 255, 255, 0.28), 0 0 16px rgba(52, 211, 153, 0.2);
          backdrop-filter: blur(2px);
          animation: heroBubbleFloat ease-in-out infinite alternate;
          will-change: transform, opacity;
        }

        .hero-bubble-1 {
          width: 58px;
          height: 58px;
          top: 22%;
          left: 10%;
          animation-duration: 9s;
          animation-delay: 0s;
        }

        .hero-bubble-2 {
          width: 82px;
          height: 82px;
          top: 48%;
          left: 6%;
          animation-duration: 13s;
          animation-delay: -2s;
        }

        .hero-bubble-3 {
          width: 36px;
          height: 36px;
          top: 68%;
          left: 19%;
          animation-duration: 8s;
          animation-delay: -4s;
        }

        .hero-bubble-4 {
          width: 70px;
          height: 70px;
          top: 18%;
          right: 12%;
          animation-duration: 11s;
          animation-delay: -1s;
        }

        .hero-bubble-5 {
          width: 46px;
          height: 46px;
          top: 54%;
          right: 7%;
          animation-duration: 10s;
          animation-delay: -3s;
        }

        .hero-bubble-6 {
          width: 92px;
          height: 92px;
          top: 62%;
          right: 20%;
          animation-duration: 14s;
          animation-delay: -5s;
        }

        .hero-bubble-7 {
          width: 28px;
          height: 28px;
          top: 12%;
          left: 26%;
          animation-duration: 7s;
          animation-delay: -2.5s;
        }

        .hero-bubble-8 {
          width: 42px;
          height: 42px;
          top: 74%;
          left: 45%;
          animation-duration: 9.5s;
          animation-delay: -6s;
        }

        @keyframes heroBubbleFloat {
          0% {
            transform: translateY(0px) translateX(0px) scale(1);
            opacity: 0.6;
          }
          50% {
            transform: translateY(-24px) translateX(10px) scale(1.06);
            opacity: 0.95;
          }
          100% {
            transform: translateY(-48px) translateX(-8px) scale(0.96);
            opacity: 0.65;
          }
        }

        .hero-ambient-glow {
          position: absolute;
          border-radius: 50%;
          pointer-events: none;
          filter: blur(75px);
          z-index: 3;
        }

        .hero-glow-left {
          top: 4%;
          left: 3%;
          width: 440px;
          height: 440px;
          background: radial-gradient(circle, rgba(16, 185, 129, 0.16) 0%, rgba(56, 189, 248, 0.10) 52%, transparent 74%);
        }

        .hero-glow-right {
          top: 6%;
          right: 3%;
          width: 480px;
          height: 480px;
          background: radial-gradient(circle, rgba(251, 113, 133, 0.12) 0%, rgba(251, 191, 36, 0.08) 52%, transparent 74%);
        }

        .hero-glow-center-spotlight {
          bottom: 4%;
          left: 50%;
          transform: translateX(-50%);
          width: 680px;
          height: 320px;
          border-radius: 50%;
          background: radial-gradient(ellipse at 50% 50%, rgba(14, 165, 233, 0.11) 0%, rgba(16, 185, 129, 0.08) 50%, transparent 78%);
          filter: blur(70px);
        }

        .hero-cms-bg-overlay {
          position: absolute;
          inset: 0;
          background-size: cover;
          background-position: center;
          opacity: 0.06;
          z-index: 2;
          pointer-events: none;
        }




        /* ── Minimalist Rating Pill & CTA Buttons ──── */
        .hero-trust-badge-container {
          display: flex;
          justify-content: center;
          margin-bottom: 6px;
        }

        .hero-trust-badge-minimal {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 16px;
          background: rgba(255, 255, 255, 0.08);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.16);
          border-radius: 999px;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
          font-family: 'Hind Siliguri', sans-serif;
          font-size: 13px;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.95);
        }

        .hero-trust-star-icon {
          color: #FBBF24;
          font-size: 14px;
        }

        .hero-trust-rating-val {
          color: #FFFFFF;
          font-weight: 700;
        }

        .hero-trust-divider-dot {
          color: rgba(255, 255, 255, 0.35);
          font-size: 12px;
        }

        .hero-trust-doc-count {
          color: #34D399;
          font-weight: 700;
        }

        /* ── Modern Medical Call-To-Action (CTA) Buttons ── */
        .hero-cta-actions-wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 18px;
          flex-wrap: wrap;
          margin-top: 0;
          margin-bottom: 20px;
        }

        .hero-btn-primary-cta {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          padding: 15px 34px;
          background: linear-gradient(135deg, #00B875 0%, #009E64 100%);
          color: #FFFFFF;
          border: 1px solid rgba(255, 255, 255, 0.25);
          border-radius: 14px;
          font-size: 16px;
          font-weight: 700;
          font-family: 'Hind Siliguri', sans-serif;
          cursor: pointer;
          box-shadow: 0 10px 28px rgba(0, 184, 117, 0.38), 0 2px 6px rgba(0, 0, 0, 0.2);
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .hero-btn-primary-cta:hover {
          transform: translateY(-2px);
          box-shadow: 0 14px 36px rgba(0, 184, 117, 0.52), 0 4px 10px rgba(0, 0, 0, 0.25);
          background: linear-gradient(135deg, #00CC82 0%, #00B875 100%);
        }

        .hero-btn-primary-cta:active {
          transform: translateY(0);
        }

        .hero-btn-arrow {
          transition: transform 0.2s ease;
        }

        .hero-btn-primary-cta:hover .hero-btn-arrow {
          transform: translateX(4px);
        }

        .hero-btn-secondary-cta {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 15px 30px;
          background: rgba(255, 255, 255, 0.08);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          color: #FFFFFF;
          border: 1.5px solid rgba(255, 255, 255, 0.24);
          border-radius: 14px;
          font-size: 15.5px;
          font-weight: 600;
          font-family: 'Hind Siliguri', sans-serif;
          cursor: pointer;
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.18);
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .hero-btn-secondary-cta:hover {
          background: rgba(255, 255, 255, 0.14);
          border-color: rgba(56, 189, 248, 0.55);
          color: #38BDF8;
          transform: translateY(-2px);
          box-shadow: 0 10px 28px rgba(56, 189, 248, 0.22);
        }

        .hero-btn-secondary-cta:active {
          transform: translateY(0);
        }

        .hero-btn-live-pulse {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #38BDF8;
          box-shadow: 0 0 10px #38BDF8;
          animation: heroLivePulse 2s infinite;
        }

        /* ── Search Bar (Health-Tech Precision Glow) ───────────────────────── */
        .hero-search-bar {
          background: #FFFFFF;
          border-radius: 16px;
          overflow: hidden;
          border: 1.5px solid rgba(52, 211, 153, 0.35);
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.32), 0 0 30px rgba(0, 184, 117, 0.14);
          display: flex;
          align-items: stretch;
          width: 100%;
          max-width: 1160px;
          margin: 0 auto;
          height: 60px;
        }

        .hero-field-icon-bg {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: #E8F8F2;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: transform 0.2s ease;
        }

        .hero-field-col {
          flex: 1 1 22%;
          position: relative;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 0 16px;
          border-right: 1px solid #E2E8F0;
          overflow: hidden;
          transition: background 0.2s ease;
        }

        .hero-field-location {
          cursor: pointer;
          user-select: none;
        }
        .hero-field-location:hover {
          background: #F8FAFC;
        }
        .hero-field-location:hover .hero-field-icon-bg {
          transform: scale(1.05);
        }

        .hero-field-text {
          font-size: 13.5px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          flex: 1;
        }

        .hero-text-input {
          border: none;
          background: transparent;
          outline: none;
          width: 100%;
          font-size: 13.5px;
          font-weight: 700;
          color: #1E293B;
        }
        .hero-text-input::placeholder { color: #64748B; opacity: 1; font-weight: 500; }

        .hero-search-btn {
          background: linear-gradient(135deg, #00B875 0%, #008A58 100%);
          color: #FFFFFF;
          border: none;
          border-radius: 0;
          padding: 0 32px;
          font-size: 15px;
          font-weight: 800;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          cursor: pointer;
          transition: all 0.2s ease;
          flex-shrink: 0;
          height: 100%;
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.2);
        }
        .hero-search-btn:hover {
          background: linear-gradient(135deg, #00A368 0%, #00774C 100%);
        }

        /* ── Location Popup ─────────────────── */
        .loc-popup-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.55);
          z-index: 9999;
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding-top: 130px;
          backdrop-filter: blur(4px);
          animation: locFadeIn 0.18s ease;
        }

        @keyframes locFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .loc-popup-box {
          background: #FFFFFF;
          width: 100%;
          max-width: 560px;
          border-radius: 0;
          box-shadow: 0 24px 64px rgba(0,0,0,0.35);
          overflow: hidden;
          animation: locSlideUp 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        @keyframes locSlideUp {
          from { transform: translateY(20px); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }

        .loc-popup-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          padding: 18px 20px 14px;
          border-bottom: 1px solid #EDF2F7;
          background: #F8FAFC;
        }

        .loc-popup-title {
          font-size: 16px;
          font-weight: 700;
          color: #1A202C;
        }

        .loc-breadcrumb {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 2px;
          margin-top: 4px;
          font-size: 12px;
          color: #718096;
        }

        .loc-confirm-btn {
          display: flex;
          align-items: center;
          gap: 5px;
          background: #00803D;
          color: #fff;
          border: none;
          border-radius: 8px;
          padding: 6px 12px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.2s;
        }
        .loc-confirm-btn:hover { background: #006630; }

        .loc-close-btn {
          background: none;
          border: none;
          cursor: pointer;
          color: #A0AEC0;
          padding: 4px;
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: color 0.2s;
        }
        .loc-close-btn:hover { color: #E53E3E; }

        /* Step tabs */
        .loc-steps {
          display: flex;
          border-bottom: 1px solid #EDF2F7;
          background: #FFFFFF;
        }

        .loc-step-tab {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 10px 4px;
          font-size: 12px;
          font-weight: 600;
          color: #CBD5E0;
          border-bottom: 2px solid transparent;
          transition: all 0.2s;
        }

        .loc-step-tab.active {
          color: #00803D;
          border-bottom-color: #00803D;
        }

        .loc-step-tab.done {
          color: #48BB78;
        }

        .loc-step-num {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #EDF2F7;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 700;
        }

        .loc-step-tab.active .loc-step-num { background: #00803D; color: #fff; }
        .loc-step-tab.done .loc-step-num { background: #48BB78; color: #fff; }
        .loc-step-tab.clickable { cursor: pointer; }
        .loc-step-tab.clickable:hover { background: #F0FFF4; color: #00803D; }

        /* Back button */
        .loc-back-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 34px;
          height: 34px;
          border-radius: 8px;
          background: #F0FFF4;
          border: 1.5px solid #C6F6D5;
          color: #00803D;
          cursor: pointer;
          flex-shrink: 0;
          transition: all 0.18s;
        }
        .loc-back-btn:hover {
          background: #00803D;
          border-color: #00803D;
          color: #FFFFFF;
        }

        /* Clickable breadcrumb items */
        .loc-breadcrumb-item {
          display: inline-flex;
          align-items: center;
          cursor: pointer;
          transition: color 0.15s;
        }
        .loc-breadcrumb-item:hover span { color: #00803D; text-decoration: underline; }

        /* List */
        .loc-list {
          max-height: 340px;
          overflow-y: auto;
          padding: 8px 0;
        }

        .loc-list::-webkit-scrollbar { width: 5px; }
        .loc-list::-webkit-scrollbar-thumb { background: #CBD5E0; border-radius: 99px; }

        .loc-item {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 20px;
          background: none;
          border: none;
          text-align: left;
          font-size: 14px;
          font-weight: 500;
          color: #2D3748;
          cursor: pointer;
          transition: background 0.15s;
          border-bottom: 1px solid #F7FAFC;
        }

        .loc-item:hover {
          background: #F0FFF4;
          color: #00803D;
        }

        .loc-item-arrow { color: #CBD5E0; transition: color 0.15s; }
        .loc-item:hover .loc-item-arrow { color: #00803D; }

        .loc-loading, .loc-empty {
          text-align: center;
          padding: 32px;
          color: #A0AEC0;
          font-size: 14px;
        }

        /* Search popup search bar */
        .srch-popup-search {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 20px;
          border-bottom: 1px solid #EDF2F7;
          background: #F8FAFC;
        }

        .srch-popup-input {
          flex: 1;
          border: none;
          background: transparent;
          outline: none;
          font-size: 14px;
          font-weight: 500;
          color: #2D3748;
        }
        .srch-popup-input::placeholder { color: #A0AEC0; }

        .srch-popup-clear {
          display: flex;
          align-items: center;
          justify-content: center;
          background: none;
          border: none;
          cursor: pointer;
          color: #A0AEC0;
          padding: 2px;
        }
        .srch-popup-clear:hover { color: #E53E3E; }

        .srch-item-check {
          color: #E2E8F0;
          flex-shrink: 0;
          transition: color 0.15s;
        }
        .loc-item:hover .srch-item-check { color: #00803D; }

        /* ── Feature row (Medical Frosted Glass Cards) ──────── */
        .hero-features-row {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
          max-width: 1180px;
          margin: 16px auto 36px;
        }

        .hero-feature-card {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 12px 16px;
          background: rgba(255, 255, 255, 0.06);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 14px;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.15);
        }

        .hero-feature-card:hover {
          background: rgba(255, 255, 255, 0.11);
          border-color: rgba(52, 211, 153, 0.38);
          transform: translateY(-3px);
          box-shadow: 0 8px 24px rgba(0, 184, 117, 0.18);
        }

        .hero-feature-icon-box {
          width: 46px;
          height: 46px;
          border-radius: 12px;
          background: linear-gradient(135deg, #FFFFFF 0%, #F0FDF4 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.16);
          border: 1px solid rgba(255, 255, 255, 0.85);
          transition: transform 0.25s ease;
        }

        .hero-feature-card:hover .hero-feature-icon-box {
          transform: scale(1.08);
        }

        .hero-feature-text {
          text-align: left;
        }

        .hero-feature-title {
          font-size: 15px;
          font-weight: 700;
          color: #FFFFFF;
          line-height: 1.25;
          margin-bottom: 2px;
          font-family: 'Hind Siliguri', sans-serif;
        }

        .hero-feature-desc {
          font-size: 11.5px;
          color: rgba(241, 245, 249, 0.82);
          line-height: 1.35;
          font-family: 'Hind Siliguri', sans-serif;
        }

        .hero-scroll-down-btn {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          margin: 18px auto 0;
          cursor: pointer;
          width: fit-content;
          user-select: none;
          position: relative;
          z-index: 15;
        }

        .hero-scroll-icon {
          width: 42px;
          height: 42px;
          border-radius: 50%;
          background: #FFFFFF;
          border: 1.5px solid #A7F3D0;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #059669;
          box-shadow: 0 6px 18px rgba(5, 150, 105, 0.12);
          animation: heroScrollBounce 2.2s infinite ease-in-out;
          transition: all 0.3s ease;
        }

        @keyframes heroScrollBounce {
          0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(8px); }
          60% { transform: translateY(4px); }
        }

        .hero-scroll-down-btn:hover .hero-scroll-icon {
          background: linear-gradient(135deg, #00A86B 0%, #059669 100%);
          border-color: #059669;
          color: #FFFFFF;
          box-shadow: 0 8px 22px rgba(5, 150, 105, 0.28);
          transform: scale(1.08);
        }

        @keyframes cursorBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }

        /* ── Dynamic Light Healthcare Desktop Hero ── */
        .hero-desktop-wrapper {
          position: relative;
          width: 100%;
          padding: 18px 0 18px;
        }

        .sz-hero-decor-layer {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 1;
          user-select: none;
          overflow: hidden;
        }

        .sz-dot-matrix-overlay {
          position: absolute;
          inset: -24px 0;
          opacity: 0.55;
          background-image:
            radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.09) 0%, transparent 78%),
            radial-gradient(rgba(5, 150, 105, 0.18) 1.35px, transparent 1.35px);
          background-size: 100% 100%, 34px 34px;
          mask-image: radial-gradient(ellipse 84% 76% at 50% 45%, black 35%, transparent 92%);
          -webkit-mask-image: radial-gradient(ellipse 84% 76% at 50% 45%, black 35%, transparent 92%);
        }

        .sz-hero-shapes-layer {
          position: absolute;
          inset: 0;
        }

        .sz-float-layer {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 20;
        }

        /* Animated Healthcare 3D Vector Illustrations */
        .sz-shape {
          position: absolute;
          pointer-events: none;
        }

        .sz-shape-med-shield {
          top: 2%;
          left: 4.2%;
          width: 106px;
          height: 106px;
          opacity: 0.86;
          filter: drop-shadow(0 12px 22px rgba(5, 150, 105, 0.22));
          animation: szShapeShield 7.2s ease-in-out infinite;
        }

        .sz-shape-heart-ecg {
          top: 3%;
          right: 4.8%;
          width: 108px;
          height: 108px;
          opacity: 0.84;
          filter: drop-shadow(0 12px 22px rgba(244, 63, 94, 0.22));
          animation: szShapeHeart 6.4s ease-in-out infinite;
        }

        .sz-shape-calendar-card {
          bottom: 10%;
          right: 4.8%;
          width: 102px;
          height: 102px;
          opacity: 0.86;
          filter: drop-shadow(0 12px 22px rgba(2, 132, 199, 0.22));
          animation: szShapeCalendar 7s ease-in-out infinite;
        }

        @keyframes szShapeShield {
          0%, 100% { transform: translateY(0px) rotate(-4deg); }
          50% { transform: translateY(-14px) rotate(4deg); }
        }

        @keyframes szShapeHeart {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(12px) scale(1.05); }
        }

        @keyframes szShapeCalendar {
          0%, 100% { transform: translateY(0px) rotate(3deg); }
          50% { transform: translateY(-11px) rotate(-3deg); }
        }

        /* 3 Subtle Healthcare Micro-Accents */
        .sz-mini-accent {
          position: absolute;
          pointer-events: none;
        }

        .sz-accent-plus-left {
          top: 18%;
          left: 22.5%;
          color: #10B981;
          animation: szAccentPulse 4.2s ease-in-out infinite;
        }

        .sz-accent-heart-right {
          top: 22%;
          right: 21.5%;
          color: #FB7185;
          animation: szAccentPulse 3.8s ease-in-out -1.2s infinite;
        }

        .sz-accent-plus-bottom {
          bottom: 24%;
          right: 20.5%;
          color: #0EA5E9;
          animation: szAccentPulse 4.6s ease-in-out -2.1s infinite;
        }

        @keyframes szAccentPulse {
          0%, 100% { transform: scale(0.92); opacity: 0.52; }
          50% { transform: scale(1.18); opacity: 0.92; }
        }

        /* Subtle Bottom Pastel Wave */
        .sz-bottom-wave-svg {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          width: 100%;
          height: 72px;
          pointer-events: none;
          opacity: 0.55;
        }

        /* Inner Floating Frosted-Glass Feature Mini-Badges (Crisp Vertical Drift Only) */
        .sz-inner-badge-wrap {
          position: absolute;
          z-index: 6;
          pointer-events: none;
        }

        .sz-inner-left {
          top: 28%;
          left: 11%;
          animation: szCrispFloatA 5.2s ease-in-out infinite;
        }

        .sz-inner-right {
          top: 33%;
          right: 10.5%;
          animation: szCrispFloatB 5.8s ease-in-out infinite;
        }

        .sz-inner-badge {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 6px 13px;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.92);
          font-family: 'Hind Siliguri', sans-serif;
          font-size: 12px;
          font-weight: 700;
          box-shadow: 0 8px 22px rgba(15, 23, 42, 0.08);
          white-space: nowrap;
        }

        .sz-inner-emerald {
          color: #047857;
          border: 1px solid #D1FAE5;
        }

        .sz-inner-sky {
          color: #0369A1;
          border: 1px solid #BAE6FD;
        }

        @keyframes szCrispFloatA {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }

        @keyframes szCrispFloatB {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(10px); }
        }

        /* 4 Compact Interactive Floating Pastel Pills (Crisp Text, Zero Blur) */
        .sz-float-motion-wrap {
          position: absolute;
          pointer-events: auto;
        }

        .sz-float-badge {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          padding: 8px 15px 8px 10px;
          border-radius: 15px;
          cursor: pointer;
          font-family: 'Hind Siliguri', sans-serif;
          transition: transform 0.22s ease, box-shadow 0.22s ease, background-color 0.22s ease;
          white-space: nowrap;
          user-select: none;
        }

        .sz-float-badge:hover {
          transform: translateY(-4px);
        }

        .sz-float-pill-icon {
          width: 28px;
          height: 28px;
          border-radius: 9px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: transform 0.22s ease;
        }

        .sz-float-badge:hover .sz-float-pill-icon {
          transform: scale(1.06);
        }

        .sz-float-pill-label {
          font-size: 12.5px;
          font-weight: 800;
          letter-spacing: -0.01em;
        }

        .sz-pill-emerald {
          background: rgba(236, 253, 245, 0.96);
          color: #065F46;
          border: 1px solid #A7F3D0;
          box-shadow: 0 10px 26px rgba(16, 185, 129, 0.14), 0 2px 6px rgba(15, 23, 42, 0.04);
        }
        .sz-pill-emerald:hover {
          background: #FFFFFF;
          box-shadow: 0 14px 32px rgba(16, 185, 129, 0.22);
        }
        .sz-icon-emerald {
          background: #D1FAE5;
          color: #059669;
        }

        .sz-pill-amber {
          background: rgba(255, 251, 235, 0.96);
          color: #92400E;
          border: 1px solid #FDE68A;
          box-shadow: 0 10px 26px rgba(245, 158, 11, 0.14), 0 2px 6px rgba(15, 23, 42, 0.04);
        }
        .sz-pill-amber:hover {
          background: #FFFFFF;
          box-shadow: 0 14px 32px rgba(245, 158, 11, 0.22);
        }
        .sz-icon-amber {
          background: #FEF3C7;
          color: #D97706;
        }

        .sz-pill-rose {
          background: rgba(255, 241, 242, 0.96);
          color: #9F1239;
          border: 1px solid #FECDD3;
          box-shadow: 0 10px 26px rgba(244, 63, 94, 0.14), 0 2px 6px rgba(15, 23, 42, 0.04);
        }
        .sz-pill-rose:hover {
          background: #FFFFFF;
          box-shadow: 0 14px 32px rgba(244, 63, 94, 0.22);
        }
        .sz-icon-rose {
          background: #FFE4E6;
          color: #E11D48;
        }

        .sz-pill-sky {
          background: rgba(240, 249, 255, 0.96);
          color: #075985;
          border: 1px solid #BAE6FD;
          box-shadow: 0 10px 26px rgba(14, 165, 233, 0.14), 0 2px 6px rgba(15, 23, 42, 0.04);
        }
        .sz-pill-sky:hover {
          background: #FFFFFF;
          box-shadow: 0 14px 32px rgba(14, 165, 233, 0.22);
        }
        .sz-icon-sky {
          background: #E0F2FE;
          color: #0284C7;
        }

        .sz-live-inline-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #EF4444;
          box-shadow: 0 0 8px rgba(239, 68, 68, 0.6);
          animation: qlsPulseDot 1.5s infinite ease-in-out;
        }

        /* Positions + Smooth Crisp Vertical Float Keyframes (Zero Text Rotation Blur) */
        .sz-float-tl {
          top: 11%;
          left: 3.5%;
          animation: szCrispFloatA 5.4s ease-in-out infinite;
        }

        .sz-float-bl {
          bottom: 22%;
          left: 4.2%;
          animation: szCrispFloatB 6.2s ease-in-out infinite;
        }

        .sz-float-tr {
          top: 11%;
          right: 3.5%;
          animation: szCrispFloatA 5.8s ease-in-out -1.5s infinite;
        }

        .sz-float-br {
          bottom: 20%;
          right: 4.2%;
          animation: szCrispFloatB 5.6s ease-in-out -2.2s infinite;
        }

        @media (max-width: 1360px) {
          .sz-inner-badge-wrap {
            display: none;
          }
        }

        @media (max-width: 1200px) {
          .sz-float-motion-wrap,
          .sz-shape {
            display: none;
          }
        }

        /* Center Top Animated Pill Badge */
        .sz-top-pill-wrap {
          display: flex;
          justify-content: center;
          margin-bottom: 18px;
        }

        .sz-top-pill {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 6px 18px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.94);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border: 1px solid #BBF7D0;
          box-shadow: 0 4px 14px rgba(5, 150, 105, 0.08);
          cursor: default;
          transition: transform 0.25s ease, border-color 0.25s ease;
        }

        .sz-top-pill:hover {
          transform: scale(1.03);
          border-color: #6EE7B7;
        }

        .sz-ping-dot-wrap {
          position: relative;
          display: flex;
          width: 9px;
          height: 9px;
        }

        .sz-ping-circle {
          position: absolute;
          display: inline-flex;
          width: 100%;
          height: 100%;
          border-radius: 50%;
          background: #10B981;
          opacity: 0.55;
          animation: szPing 1.6s cubic-bezier(0, 0, 0.2, 1) infinite;
        }

        .sz-ping-core {
          position: relative;
          display: inline-flex;
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: #059669;
        }

        @keyframes szPing {
          75%, 100% {
            transform: scale(2.4);
            opacity: 0;
          }
        }

        .sz-top-pill-text {
          font-size: 13.5px;
          font-weight: 700;
          color: #334155;
          font-family: 'Hind Siliguri', sans-serif;
        }

        .sz-top-pill-highlight {
          font-weight: 900;
          color: #059669;
        }

        .sz-top-pill-sparkle {
          color: #F59E0B;
          animation: szSpinSlow 4.5s linear infinite;
        }

        @keyframes szSpinSlow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        /* Main Display Headline with Curved Brush Swoosh */
        .sz-hero-h1 {
          font-size: clamp(34px, 4.3vw, 58px);
          font-weight: 900;
          color: #0F172A;
          line-height: 1.26;
          letter-spacing: -0.02em;
          margin: 0 auto 24px;
          font-family: 'Hind Siliguri', sans-serif;
        }

        .sz-hero-main-line {
          color: #0F172A;
        }

        .sz-hero-highlight-box {
          position: relative;
          display: inline-block;
          padding: 0 8px 8px;
          z-index: 1;
        }

        .sz-hero-highlight-text {
          position: relative;
          z-index: 2;
          background: linear-gradient(135deg, #00A86B 0%, #059669 55%, #0D9488 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          text-shadow: none;
        }

        .sz-hero-swoosh-svg {
          position: absolute;
          left: -2%;
          bottom: -5px;
          width: 104%;
          height: 20px;
          z-index: 1;
          pointer-events: none;
          overflow: visible;
          filter: drop-shadow(0 3px 8px rgba(16, 185, 129, 0.22));
        }

        .sz-swoosh-stroke-main {
          stroke-dasharray: 400;
          stroke-dashoffset: 400;
          animation: szSwooshDraw 1s cubic-bezier(0.22, 1, 0.36, 1) 0.15s forwards;
        }

        .sz-swoosh-path-main {
          opacity: 0;
          animation: szSwooshFade 0.8s ease 0.35s forwards;
        }

        @keyframes szSwooshDraw {
          to {
            stroke-dashoffset: 0;
          }
        }

        @keyframes szSwooshFade {
          to {
            opacity: 0.72;
          }
        }

        /* Rich Subtitle */
        .sz-hero-subtitle {
          font-size: clamp(15px, 1.35vw, 18px);
          color: #475569;
          font-weight: 500;
          line-height: 1.65;
          max-width: 680px;
          margin: 0 auto 28px;
          font-family: 'Hind Siliguri', sans-serif;
        }

        .sz-sub-strong {
          color: #0F172A;
          font-weight: 700;
          text-decoration: underline;
          text-decoration-color: rgba(16, 185, 129, 0.38);
          text-underline-offset: 4px;
        }

        /* Dual Rounded-Full CTA Buttons */
        .sz-cta-row {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 16px;
          flex-wrap: wrap;
          margin-bottom: 34px;
        }

        .sz-btn-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 14px 32px;
          border-radius: 999px;
          background: linear-gradient(135deg, #00A86B 0%, #059669 100%);
          color: #FFFFFF;
          font-size: 16px;
          font-weight: 800;
          font-family: 'Hind Siliguri', sans-serif;
          border: 1px solid rgba(5, 150, 105, 0.2);
          box-shadow: 0 10px 24px rgba(0, 168, 107, 0.28), 0 2px 6px rgba(0, 168, 107, 0.14);
          cursor: pointer;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .sz-btn-primary:hover {
          transform: translateY(-2px);
          background: linear-gradient(135deg, #059669 0%, #047857 100%);
          box-shadow: 0 14px 30px rgba(5, 150, 105, 0.36), 0 4px 10px rgba(5, 150, 105, 0.18);
        }

        .sz-btn-primary:active {
          transform: translateY(0) scale(0.98);
        }

        .sz-btn-arrow,
        .sz-btn-sec-arrow {
          transition: transform 0.22s ease;
        }

        .sz-btn-primary:hover .sz-btn-arrow,
        .sz-btn-secondary:hover .sz-btn-sec-arrow {
          transform: translateX(4px);
        }

        .sz-btn-secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 14px 30px;
          border-radius: 999px;
          background: #FFFFFF;
          border: 1.5px solid #A7F3D0;
          color: #0F172A;
          font-size: 15.5px;
          font-weight: 700;
          font-family: 'Hind Siliguri', sans-serif;
          box-shadow: 0 6px 18px rgba(15, 23, 42, 0.06);
          cursor: pointer;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .sz-btn-secondary:hover {
          transform: translateY(-2px);
          background: #F0FDF4;
          border-color: #10B981;
          color: #065F46;
          box-shadow: 0 10px 24px rgba(16, 185, 129, 0.14);
        }

        .sz-btn-secondary:active {
          transform: translateY(0) scale(0.98);
        }

        .sz-btn-secondary .hero-btn-live-pulse {
          background: #EF4444;
          box-shadow: 0 0 8px rgba(239, 68, 68, 0.55);
        }

        .sz-btn-sec-icon {
          color: #059669;
        }

        .sz-btn-sec-arrow {
          color: #64748B;
        }

        /* Bottom 4 Clean Light Checkmark Trust Pills */
        .sz-trust-pills-row {
          display: flex;
          flex-wrap: nowrap;
          align-items: center;
          justify-content: center;
          gap: 10px;
          margin-top: 4px;
          margin-bottom: 10px;
        }

        .sz-trust-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 13px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 700;
          font-family: 'Hind Siliguri', sans-serif;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
          transition: transform 0.2s ease;
          white-space: nowrap;
        }

        @media (max-width: 1100px) {
          .sz-trust-pills-row {
            flex-wrap: wrap;
          }
        }

        .sz-trust-pill:hover {
          transform: translateY(-2px);
        }

        .sz-trust-pill-emerald {
          color: #047857;
          background: #ECFDF5;
          border: 1px solid #A7F3D0;
        }

        .sz-trust-pill-sky {
          color: #0369A1;
          background: #F0F9FF;
          border: 1px solid #BAE6FD;
        }

        .sz-trust-pill-amber {
          color: #B45309;
          background: #FFFBEB;
          border: 1px solid #FDE68A;
        }

        .sz-trust-pill-indigo {
          color: #4338CA;
          background: #EEF2FF;
          border: 1px solid #C7D2FE;
        }

        @media (min-width: 992px) {
          .hero-desktop-wrapper {
            display: block !important;
          }
          .hero-mobile-wrapper {
            display: none !important;
          }
          .hero-section-main {
            min-height: auto !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: flex-start !important;
            padding-top: calc(var(--header-height, 102px) + 22px) !important;
            padding-bottom: 28px !important;
          }
          .hero-title-wrapper {
            margin-top: 4px !important;
          }
        }

        @media (max-width: 991px) {
          .hero-desktop-wrapper {
            display: none !important;
          }
          .hero-mobile-wrapper {
            display: block !important;
          }
          .hero-bg-dynamic,
          .hero-bg-dark-overlay,
          .hero-ambient-canvas {
            display: none !important;
          }
          .hero-section-main {
            background: linear-gradient(180deg, #E8F8F2 0%, #F1FAF5 160px, #F8FAFC 300px, #F8FAFC 100%) !important;
            color: #0F172A !important;
            min-height: auto !important;
            display: block !important;
            padding-top: calc(var(--header-height, 58px) + 8px) !important;
            padding-bottom: 4px !important;
            position: relative;
          }

          /* ── Mobile Container ── */
          .hero-mobile-container {
            width: 100%;
            max-width: 500px;
            margin: 0 auto;
            padding: 0 14px;
          }

          /* ── 1. Mobile Hero Image-Only Banner Slider (R2 Managed) ── */
          .hero-mobile-banner-slider {
            position: relative;
            width: 100%;
            aspect-ratio: 16 / 7;
            border-radius: 16px;
            overflow: hidden;
            background: #E8F8F2;
            border: 1px solid rgba(16, 185, 129, 0.18);
            box-shadow: 0 6px 20px rgba(15, 23, 42, 0.08);
            touch-action: pan-y;
            user-select: none;
            -webkit-user-select: none;
          }

          .hero-mobile-banner-track {
            display: flex;
            width: 100%;
            height: 100%;
            transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
            will-change: transform;
          }

          .hero-mobile-banner-slide {
            position: relative;
            flex: 0 0 100%;
            width: 100%;
            height: 100%;
            overflow: hidden;
          }

          .hero-mobile-banner-slide.is-clickable {
            cursor: pointer;
          }

          .hero-mobile-banner-skeleton {
            position: absolute;
            inset: 0;
            background: linear-gradient(
              90deg,
              #E2F5EC 25%,
              #F2FBF7 50%,
              #E2F5EC 75%
            );
            background-size: 200% 100%;
            animation: heroBannerShimmer 1.4s ease-in-out infinite;
          }

          @keyframes heroBannerShimmer {
            0% { background-position: 200% 0; }
            100% { background-position: -200% 0; }
          }

          .hero-mobile-banner-img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            object-position: center;
            display: block;
            opacity: 0;
            transition: opacity 0.28s ease;
          }

          .hero-mobile-banner-img.is-loaded {
            opacity: 1;
          }

          .hero-mobile-banner-dots {
            position: absolute;
            left: 50%;
            bottom: 10px;
            transform: translateX(-50%);
            display: flex;
            align-items: center;
            gap: 6px;
            padding: 4px 10px;
            border-radius: 999px;
            background: rgba(15, 23, 42, 0.28);
            backdrop-filter: blur(6px);
            -webkit-backdrop-filter: blur(6px);
            z-index: 3;
          }

          .hero-mobile-banner-dot {
            width: 6px;
            height: 6px;
            border-radius: 999px;
            border: none;
            padding: 0;
            background: rgba(255, 255, 255, 0.55);
            cursor: pointer;
            transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          }

          .hero-mobile-banner-dot.active {
            width: 20px;
            background: #FFFFFF;
          }

          .hero-mobile-card-right {
            position: relative;
            width: 135px;
            display: flex;
            align-items: flex-end;
            justify-content: center;
            flex-shrink: 0;
          }

          .hero-mobile-doctor-glow {
            position: absolute;
            width: 130px;
            height: 130px;
            border-radius: 50%;
            background: radial-gradient(circle, rgba(16, 185, 129, 0.26) 0%, rgba(255,255,255,0) 70%);
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            z-index: 0;
            pointer-events: none;
          }

          .hero-mobile-doctor-img {
            height: 142px;
            width: auto;
            object-fit: contain;
            position: relative;
            z-index: 1;
            mix-blend-mode: multiply;
            pointer-events: none;
            margin-bottom: -4px;
          }

          .hero-mobile-floating-badge {
            position: absolute;
            right: -6px;
            bottom: 12px;
            background: #FFFFFF;
            border-radius: 12px;
            padding: 5px 8px;
            box-shadow: 0 6px 18px rgba(0, 0, 0, 0.1);
            border: 1px solid rgba(226, 232, 240, 0.9);
            display: flex;
            align-items: center;
            gap: 6px;
            z-index: 3;
            white-space: nowrap;
          }

          .hero-mobile-badge-icon {
            width: 24px;
            height: 24px;
            border-radius: 7px;
            background: #E8F8F2;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #00B875;
            flex-shrink: 0;
          }

          .hero-mobile-badge-num {
            font-size: 11px;
            font-weight: 800;
            color: #0F172A;
            line-height: 1.1;
          }

          .hero-mobile-badge-label {
            font-size: 9px;
            font-weight: 600;
            color: #64748B;
            line-height: 1.1;
          }

          /* ── 2. Search & Filter Bar ── */
          .hero-mobile-search-row {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-top: 10px;
            width: 100%;
          }

          .hero-mobile-search-pill {
            flex: 1;
            min-width: 0;
            height: 46px;
            background: #FFFFFF;
            border: 1px solid rgba(15, 23, 42, 0.07);
            border-radius: 16px;
            padding: 0 11px;
            display: flex;
            align-items: center;
            gap: 6px;
            box-shadow: 0 4px 16px -4px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.03);
            transition: all 0.2s ease;
          }

          .hero-mobile-search-pill.has-text {
            padding-right: 6px;
          }

          .hero-mobile-search-pill:focus-within {
            border-color: #059669;
            box-shadow: 0 4px 16px -2px rgba(5, 150, 105, 0.16);
          }

          .hero-mobile-search-icon {
            color: #059669;
            flex-shrink: 0;
          }

          .hero-mobile-search-input {
            border: none;
            background: transparent;
            outline: none;
            width: 100%;
            min-width: 0;
            font-size: 13px;
            font-weight: 500;
            color: #1E293B;
            font-family: 'Hind Siliguri', sans-serif;
          }

          .hero-mobile-search-input::placeholder {
            color: #64748B;
            font-weight: 500;
            opacity: 1;
            text-overflow: ellipsis;
          }

          .hero-mobile-clear-btn {
            width: 26px;
            height: 26px;
            border-radius: 50%;
            border: none;
            background: transparent;
            color: #94A3B8;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 0;
            cursor: pointer;
            flex-shrink: 0;
            -webkit-tap-highlight-color: transparent;
            transition: background-color 0.15s ease, color 0.15s ease, transform 0.12s ease;
          }

          .hero-mobile-clear-btn:active {
            background: #F1F5F9;
            color: #475569;
            transform: scale(0.92);
          }

          .hero-mobile-mic-btn {
            width: 28px;
            height: 28px;
            border-radius: 50%;
            background: transparent;
            border: none;
            padding: 0;
            color: #059669;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            flex-shrink: 0;
            transition: transform 0.15s ease, background-color 0.15s ease;
          }

          .hero-mobile-mic-btn:active {
            transform: scale(0.9);
            background: #ECFDF5;
          }

          .hero-mobile-go-btn {
            width: 32px;
            height: 32px;
            padding: 0;
            border-radius: 50%;
            border: none;
            background: linear-gradient(135deg, #10B981 0%, #059669 100%);
            color: #FFFFFF;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            flex-shrink: 0;
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 3px 10px -2px rgba(5, 150, 105, 0.42);
            -webkit-tap-highlight-color: transparent;
            -webkit-user-select: none;
            user-select: none;
            animation: heroGoPop 0.18s cubic-bezier(0.22, 1, 0.36, 1);
            transition: transform 0.14s ease, filter 0.14s ease;
          }

          @keyframes heroGoPop {
            from { opacity: 0; transform: scale(0.72); }
            to { opacity: 1; transform: scale(1); }
          }

          .hero-mobile-go-btn:active {
            transform: scale(0.95);
            filter: brightness(0.95);
          }

          .hero-mobile-filter-btn {
            width: 46px;
            height: 46px;
            border-radius: 16px;
            background: #FFFFFF;
            border: 1px solid rgba(15, 23, 42, 0.07);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #1E293B;
            flex-shrink: 0;
            cursor: pointer;
            box-shadow: 0 4px 16px -4px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.03);
            position: relative;
            transition: all 0.2s ease;
          }

          .hero-mobile-filter-btn:active {
            transform: scale(0.96);
            background: #F8FAFC;
          }

          .hero-mobile-filter-btn.active {
            border-color: #00B875;
            background: #E8F8F2;
            color: #008A58;
          }

          .hero-mobile-filter-active-dot {
            position: absolute;
            top: 10px;
            right: 10px;
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: #00B875;
            box-shadow: 0 0 0 2px #FFFFFF;
          }

          /* ── 3. Smart Doctor Discovery Cards (3-Grid: Most Visited, Today, Recently Viewed) ── */
          /* ── 3. Native Super-App 3x3 Quick Services Dock ── */
          .hero-mobile-app-dock {
            margin-top: 10px;
            background: #FFFFFF;
            border-radius: 20px;
            padding: 11px 6px 9px 6px;
            border: 1px solid rgba(15, 23, 42, 0.06);
            box-shadow: 0 8px 24px -8px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(15, 23, 42, 0.03);
            width: 100%;
            box-sizing: border-box;
          }

          .hero-mobile-app-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            row-gap: 8px;
            column-gap: 2px;
            width: 100%;
          }

          .hero-mobile-app-tile {
            appearance: none;
            -webkit-appearance: none;
            background: transparent;
            border: none;
            border-radius: 14px;
            padding: 4px 4px 3px 4px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: flex-start;
            cursor: pointer;
            transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.16s ease;
            user-select: none;
            -webkit-tap-highlight-color: transparent;
            text-align: center;
            min-width: 0;
            width: 100%;
            box-sizing: border-box;
          }

          .hero-mobile-app-tile:active {
            transform: scale(0.92);
            background: #F8FAFC;
          }

          .hero-mobile-app-squircle {
            width: 44px;
            height: 44px;
            border-radius: 14px;
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
            flex-shrink: 0;
            transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
          }

          .hero-mobile-app-tile:hover .hero-mobile-app-squircle {
            transform: translateY(-2px);
          }

          .squircle-amber {
            background: linear-gradient(145deg, #FFFBEB 0%, #FDE68A 100%);
            box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.85), 0 5px 12px -4px rgba(217, 119, 6, 0.28);
          }

          .squircle-emerald {
            background: linear-gradient(145deg, #ECFDF5 0%, #A7F3D0 100%);
            box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.85), 0 5px 12px -4px rgba(5, 150, 105, 0.28);
          }

          .squircle-indigo {
            background: linear-gradient(145deg, #EEF2FF 0%, #C7D2FE 100%);
            box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.85), 0 5px 12px -4px rgba(79, 70, 229, 0.28);
          }

          .squircle-mint {
            background: linear-gradient(145deg, #E8FBF2 0%, #A7F3D0 100%);
            box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.85), 0 5px 12px -4px rgba(0, 128, 61, 0.26);
          }

          .squircle-cyan {
            background: linear-gradient(145deg, #F0F9FF 0%, #BAE6FD 100%);
            box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.85), 0 5px 12px -4px rgba(2, 132, 199, 0.28);
          }

          .squircle-orange {
            background: linear-gradient(145deg, #FFF7ED 0%, #FED7AA 100%);
            box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.85), 0 5px 12px -4px rgba(234, 88, 12, 0.26);
          }

          .squircle-rose {
            background: linear-gradient(145deg, #FFF1F2 0%, #FECDD3 100%);
            box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.85), 0 5px 12px -4px rgba(225, 29, 72, 0.26);
          }

          .squircle-teal {
            background: linear-gradient(145deg, #F0FDFA 0%, #99F6E4 100%);
            box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.85), 0 5px 12px -4px rgba(13, 148, 136, 0.26);
          }

          .squircle-red {
            background: linear-gradient(145deg, #FEF2F2 0%, #FECACA 100%);
            box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.85), 0 5px 12px -4px rgba(220, 38, 38, 0.28);
          }

          .hero-mobile-app-badge {
            position: absolute;
            top: -4px;
            right: -6px;
            font-size: 7.5px;
            font-weight: 800;
            padding: 1.5px 4.8px;
            border-radius: 999px;
            border: 1.5px solid #FFFFFF;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 2.5px;
            line-height: 1.1;
            color: #FFFFFF;
            z-index: 2;
            font-family: 'Hind Siliguri', 'Inter', sans-serif;
            letter-spacing: 0.02em;
            white-space: nowrap;
            box-shadow: 0 2px 5px rgba(15, 23, 42, 0.14);
          }

          .hero-mobile-app-badge.badge-count {
            min-width: 17px;
            height: 17px;
            padding: 0 4px;
            right: -5px;
            font-size: 9px;
          }

          .hero-mobile-app-status-dot {
            position: absolute;
            top: -2px;
            right: -2px;
            width: 10px;
            height: 10px;
            border-radius: 50%;
            background: #10B981;
            border: 2px solid #FFFFFF;
            box-shadow: 0 1px 4px rgba(16, 185, 129, 0.45);
            z-index: 2;
          }

          .badge-amber { background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%); }
          .badge-emerald { background: linear-gradient(135deg, #10B981 0%, #059669 100%); }
          .badge-indigo { background: linear-gradient(135deg, #6366F1 0%, #4F46E5 100%); }
          .badge-cyan { background: linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%); }
          .badge-red { background: linear-gradient(135deg, #EF4444 0%, #DC2626 100%); }

          .hero-mobile-app-pulse {
            width: 3.5px;
            height: 3.5px;
            border-radius: 50%;
            background: #FFFFFF;
            display: inline-block;
            box-shadow: 0 0 4px #FFFFFF;
            animation: qlsPulseDot 1.4s infinite ease-in-out;
          }

          .hero-mobile-app-label {
            margin-top: 5px;
            font-size: 11.2px;
            font-weight: 600;
            color: #334155;
            line-height: 1.24;
            font-family: 'Hind Siliguri', sans-serif;
            letter-spacing: 0;
            text-align: center;
            word-break: keep-all;
          }

          @media (max-width: 360px) {
            .hero-mobile-app-dock {
              padding: 10px 4px 8px 4px;
              border-radius: 18px;
            }
            .hero-mobile-app-grid {
              row-gap: 7px;
            }
            .hero-mobile-app-squircle {
              width: 41px;
              height: 41px;
              border-radius: 13px;
            }
            .hero-mobile-app-label {
              font-size: 10.6px;
              margin-top: 4.5px;
            }
          }

          .hero-mobile-emergency-banner:hover .hero-mobile-emergency-arrow,
          .hero-mobile-emergency-banner:active .hero-mobile-emergency-arrow {
            transform: translateX(2px);
          }

          /* ── 6. Popular Specialties Section (Matching Reference Design) ── */
          .hero-mobile-specialties-section {
            margin-top: 14px;
            width: 100%;
          }

          .hero-mobile-section-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 12px;
            padding: 0 3px;
          }

          .hero-mobile-section-title {
            font-size: 17px;
            font-weight: 800;
            color: #0F172A;
            margin: 0;
            line-height: 1.2;
            font-family: 'Hind Siliguri', sans-serif;
            letter-spacing: -0.01em;
          }

          .hero-mobile-section-all-link {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 13px;
            font-weight: 700;
            color: #00803D;
            background: none;
            border: none;
            padding: 2px 4px;
            cursor: pointer;
            font-family: 'Hind Siliguri', sans-serif;
            transition: all 0.2s ease;
            text-decoration: none;
            border-radius: 6px;
          }

          .hero-mobile-section-all-link:hover,
          .hero-mobile-section-all-link:active {
            color: #00602D;
            background: rgba(0, 128, 61, 0.08);
          }

          .hero-mobile-section-all-arrow {
            font-size: 15px;
            line-height: 1;
            font-weight: 800;
            transition: transform 0.2s ease;
          }

          .hero-mobile-section-all-link:hover .hero-mobile-section-all-arrow {
            transform: translateX(3px);
          }

          /* ── 6.1 Popular Specialties Horizontal Squircle App Dock ── */
          .hero-mobile-spec-dock {
            margin-top: 4px;
            background: #FFFFFF;
            border-radius: 20px;
            padding: 10px 6px 8px 6px;
            border: 1px solid rgba(15, 23, 42, 0.06);
            box-shadow: 0 8px 24px -8px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(15, 23, 42, 0.03);
            width: 100%;
            box-sizing: border-box;
          }

          .hero-mobile-spec-scroll {
            display: flex;
            align-items: flex-start;
            gap: 4px;
            overflow-x: auto;
            scroll-behavior: smooth;
            -webkit-overflow-scrolling: touch;
            scroll-snap-type: x proximity;
            padding: 2px 2px 2px 2px;
            scrollbar-width: none;
          }

          .hero-mobile-spec-scroll::-webkit-scrollbar {
            display: none;
          }

          .hero-mobile-spec-tile {
            appearance: none;
            -webkit-appearance: none;
            flex: 0 0 78px;
            width: 78px;
            min-width: 78px;
            background: transparent;
            border: none;
            border-radius: 14px;
            padding: 4px 3px 3px 3px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: flex-start;
            cursor: pointer;
            user-select: none;
            -webkit-tap-highlight-color: transparent;
            scroll-snap-align: start;
            text-align: center;
            transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.16s ease;
            box-sizing: border-box;
          }

          .hero-mobile-spec-tile:active {
            transform: scale(0.92);
            background: #F8FAFC;
          }

          .hero-mobile-spec-squircle {
            width: 44px;
            height: 44px;
            border-radius: 14px;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.85), 0 5px 12px -4px rgba(15, 23, 42, 0.13);
            transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
          }

          .hero-mobile-spec-squircle svg {
            width: 22px;
            height: 22px;
          }

          .hero-mobile-spec-tile:hover .hero-mobile-spec-squircle {
            transform: translateY(-2px);
          }

          .hero-mobile-spec-squircle-all {
            background: linear-gradient(145deg, #ECFDF5 0%, #A7F3D0 100%);
            box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.85), 0 5px 12px -4px rgba(5, 150, 105, 0.28);
          }

          .hero-mobile-spec-label {
            margin-top: 6px;
            font-size: 11px;
            font-weight: 600;
            color: #334155;
            line-height: 1.24;
            font-family: 'Hind Siliguri', 'Plus Jakarta Sans', sans-serif;
            text-align: center;
            width: 100%;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
            word-break: break-word;
            box-sizing: border-box;
          }

          .hero-mobile-spec-label-all {
            color: #059669;
            font-weight: 700;
          }

          @media (max-width: 360px) {
            .hero-mobile-spec-dock {
              padding: 9px 4px 7px 4px;
              border-radius: 18px;
            }
            .hero-mobile-spec-tile {
              flex: 0 0 74px;
              width: 74px;
              min-width: 74px;
            }
            .hero-mobile-spec-squircle {
              width: 41px;
              height: 41px;
              border-radius: 13px;
            }
            .hero-mobile-spec-label {
              font-size: 10.5px;
              margin-top: 5px;
            }
          }

          .hero-mobile-specialties-scroll {
            display: flex;
            align-items: stretch;
            gap: 10px;
            overflow-x: auto;
            scroll-behavior: smooth;
            -webkit-overflow-scrolling: touch;
            padding: 8px 3px 10px 3px;
            scrollbar-width: none;
          }

          .hero-mobile-specialties-scroll::-webkit-scrollbar {
            display: none;
          }

          .hero-mobile-specialty-card {
            flex: 0 0 76px;
            width: 76px;
            min-width: 76px;
            max-width: 76px;
            min-height: 84px;
            border-radius: 16px;
            border: 1px solid transparent;
            padding: 9px 3px 7px 3px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            user-select: none;
            transition: transform 0.18s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.18s ease;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
            text-align: center;
            overflow: hidden;
            box-sizing: border-box;
          }

          .hero-mobile-specialty-card:active {
            transform: scale(0.93);
          }

          .hero-mobile-specialty-icon {
            display: flex;
            align-items: center;
            justify-content: center;
            height: 34px;
            margin-bottom: 5px;
            transition: transform 0.2s ease;
            flex-shrink: 0;
          }

          .hero-mobile-specialty-card:hover .hero-mobile-specialty-icon {
            transform: translateY(-2px);
          }

          .hero-mobile-specialty-name {
            font-size: 11px;
            font-weight: 700;
            color: #0F172A;
            line-height: 1.2;
            font-family: 'Hind Siliguri', sans-serif;
            text-align: center;
            width: 100%;
            max-width: 100%;
            padding: 0 2px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            letter-spacing: -0.01em;
            box-sizing: border-box;
          }

          /* 11th "সব দেখুন" card special styling */
          .hero-mobile-specialty-all-card {
            background: #E8F8F0 !important;
            border: 1px dashed #00B875 !important;
            box-shadow: 0 2px 8px rgba(0, 184, 117, 0.08) !important;
          }

          .hero-mobile-specialty-all-card:active {
            background: #D4F4E4 !important;
          }

          .hero-mobile-all-icon-box {
            background: #FFFFFF;
            width: 38px;
            height: 38px;
            border-radius: 12px;
            box-shadow: 0 2px 6px rgba(0, 184, 117, 0.12);
          }

          /* ── 6.2 Today Doctors Section (Matching Reference Design) ── */
          .hero-mobile-today-doctors-section {
            margin-top: 20px;
            width: 100%;
          }

          .hero-mobile-today-scroll {
            display: flex;
            align-items: stretch;
            gap: 12px;
            overflow-x: auto;
            scroll-behavior: smooth;
            -webkit-overflow-scrolling: touch;
            padding: 4px 2px 6px 2px;
            scrollbar-width: none;
          }

          .hero-mobile-today-scroll::-webkit-scrollbar {
            display: none;
          }

          .hero-mobile-today-card {
            flex: 0 0 178px;
            width: 178px;
            min-width: 178px;
            max-width: 178px;
            background: #FFFFFF;
            border: 1px solid #E2E8F0;
            border-radius: 18px;
            padding: 16px 12px 14px 12px;
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
            position: relative;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.03);
            transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
            cursor: pointer;
            box-sizing: border-box;
            user-select: none;
          }

          .hero-mobile-today-card:active {
            transform: scale(0.98);
            box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
          }

          .hero-mobile-today-fav-btn {
            position: absolute;
            top: 10px;
            right: 10px;
            background: transparent;
            border: none;
            padding: 4px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            color: #94A3B8;
            transition: transform 0.2s ease;
            z-index: 2;
          }

          .hero-mobile-today-fav-btn:active {
            transform: scale(1.2);
          }

          .hero-mobile-today-fav-btn.active {
            color: #EF4444;
          }

          .hero-mobile-today-avatar-wrap {
            width: 76px;
            height: 76px;
            border-radius: 50%;
            overflow: hidden;
            margin-bottom: 12px;
            background: #F1F5F9;
            border: 2px solid #FFFFFF;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .hero-mobile-today-avatar-img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            object-position: top center;
            display: block;
          }

          .hero-mobile-today-name {
            font-size: 14px;
            font-weight: 800;
            color: #0F172A;
            line-height: 1.25;
            margin: 0 0 4px 0;
            font-family: 'Hind Siliguri', sans-serif;
            letter-spacing: -0.01em;
            display: -webkit-box;
            -webkit-line-clamp: 1;
            -webkit-box-orient: vertical;
            overflow: hidden;
            width: 100%;
          }

          .hero-mobile-today-specialty {
            font-size: 11.5px;
            font-weight: 600;
            color: #64748B;
            line-height: 1.25;
            margin-bottom: 2px;
            font-family: 'Hind Siliguri', sans-serif;
            display: -webkit-box;
            -webkit-line-clamp: 1;
            -webkit-box-orient: vertical;
            overflow: hidden;
            width: 100%;
          }

          .hero-mobile-today-hospital {
            font-size: 11px;
            font-weight: 500;
            color: #94A3B8;
            line-height: 1.25;
            margin-bottom: 8px;
            font-family: 'Hind Siliguri', sans-serif;
            display: -webkit-box;
            -webkit-line-clamp: 1;
            -webkit-box-orient: vertical;
            overflow: hidden;
            width: 100%;
          }

          .hero-mobile-today-rating {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            margin-bottom: 12px;
            line-height: 1;
          }

          .hero-mobile-today-rating-val {
            font-size: 13px;
            font-weight: 800;
            color: #0F172A;
            font-family: 'Hind Siliguri', sans-serif;
          }

          .hero-mobile-today-rating-count {
            font-size: 11.5px;
            font-weight: 600;
            color: #64748B;
            font-family: 'Hind Siliguri', sans-serif;
          }

          .hero-mobile-today-book-btn {
            width: 100%;
            height: 38px;
            border-radius: 999px;
            background: #FFFFFF;
            color: #00B875;
            border: 1.5px solid #00B875;
            font-size: 13px;
            font-weight: 700;
            font-family: 'Hind Siliguri', sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            box-shadow: 0 2px 6px rgba(0, 184, 117, 0.08);
            transition: all 0.22s ease;
            margin-top: auto;
          }

          .hero-mobile-today-book-btn:hover {
            background: #00B875;
            color: #FFFFFF !important;
            border-color: #00B875;
            box-shadow: 0 4px 14px rgba(0, 184, 117, 0.25);
          }

          .hero-mobile-today-book-btn:active {
            transform: scale(0.97);
            background: #009E64;
            color: #FFFFFF !important;
            border-color: #009E64;
          }

          /* Skeleton Loading for Today Doctors */
          .hero-mobile-today-skeleton {
            background: #FFFFFF;
            pointer-events: none;
          }

          .hero-mobile-today-skeleton-img {
            width: 76px;
            height: 76px;
            border-radius: 50%;
            background: linear-gradient(90deg, #F1F5F9 25%, #E2E8F0 50%, #F1F5F9 75%);
            background-size: 200% 100%;
            animation: heroShimmer 1.5s infinite;
            margin-bottom: 12px;
          }

          .hero-mobile-today-skeleton-line {
            height: 12px;
            width: 80%;
            border-radius: 6px;
            background: linear-gradient(90deg, #F1F5F9 25%, #E2E8F0 50%, #F1F5F9 75%);
            background-size: 200% 100%;
            animation: heroShimmer 1.5s infinite;
            margin-bottom: 6px;
          }

          .hero-mobile-today-skeleton-line.short { width: 65%; }
          .hero-mobile-today-skeleton-line.shorter { width: 45%; margin-bottom: 12px; }

          .hero-mobile-today-skeleton-btn {
            height: 36px;
            width: 100%;
            border-radius: 999px;
            background: linear-gradient(90deg, #F1F5F9 25%, #E2E8F0 50%, #F1F5F9 75%);
            background-size: 200% 100%;
            animation: heroShimmer 1.5s infinite;
            margin-top: auto;
          }

          @keyframes heroShimmer {
            0% { background-position: 200% 0; }
            100% { background-position: -200% 0; }
          }

          /* ── 6.1 All Specialties Mobile Popup / Bottom Sheet (YouTube-style solid sheet) ── */
          .hero-mobile-specialties-overlay {
            position: fixed;
            inset: 0;
            background-color: rgba(15, 23, 42, 0.55);
            z-index: 999999;
            display: flex;
            align-items: flex-end;
            justify-content: center;
            animation: ytBackdropDimIn 0.24s ease-out;
            touch-action: none;
            overscroll-behavior: none;
            overscroll-behavior-y: none;
          }

          .hero-mobile-specialties-popup {
            background: #FFFFFF;
            width: 100%;
            max-width: 480px;
            height: 70vh;
            height: 70dvh;
            max-height: 72dvh;
            border-radius: 16px 16px 0 0;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            box-shadow: 0 -10px 40px rgba(0, 0, 0, 0.22);
            animation: mobileFilterSlideUp 0.28s cubic-bezier(0.22, 1, 0.36, 1);
            will-change: transform;
            overscroll-behavior: none;
            overscroll-behavior-y: none;
            transition: height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1);
          }

          .hero-mobile-specialties-popup.is-expanded {
            height: 92vh !important;
            height: 92dvh !important;
            max-height: 94dvh !important;
          }

          .hero-mobile-specialties-popup-header {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            padding: 4px 20px 14px 20px;
            border-bottom: 1px solid #F1F5F9;
            flex-shrink: 0;
            cursor: grab;
            touch-action: none;
            user-select: none;
          }

          .hero-mobile-specialties-popup-title {
            font-size: 17px;
            font-weight: 800;
            color: #0F172A;
            display: flex;
            align-items: center;
            gap: 8px;
            font-family: 'Hind Siliguri', sans-serif;
          }

          .hero-mobile-specialties-count-badge {
            font-size: 11.5px;
            font-weight: 700;
            color: #00803D;
            background: #E8F8F0;
            padding: 2px 8px;
            border-radius: 20px;
            border: 1px solid rgba(0, 184, 117, 0.2);
          }

          .hero-mobile-specialties-popup-sub {
            font-size: 12px;
            color: #64748B;
            margin-top: 3px;
            font-family: 'Hind Siliguri', sans-serif;
          }

          .hero-mobile-specialties-popup-search {
            padding: 12px 18px;
            background: #F8FAFC;
            border-bottom: 1px solid #F1F5F9;
            flex-shrink: 0;
          }

          .hero-mobile-specialties-search-box {
            display: flex;
            align-items: center;
            gap: 8px;
            background: #FFFFFF;
            border: 1px solid #CBD5E1;
            border-radius: 12px;
            padding: 8px 12px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
            transition: border-color 0.15s ease;
          }

          .hero-mobile-specialties-search-box:focus-within {
            border-color: #00B875;
            box-shadow: 0 0 0 3px rgba(0, 184, 117, 0.12);
          }

          .hero-mobile-specialties-search-input {
            flex: 1;
            border: none;
            outline: none;
            background: transparent;
            font-size: 13.5px;
            color: #0F172A;
            font-family: 'Hind Siliguri', sans-serif;
          }

          .hero-mobile-specialties-search-input::placeholder {
            color: #94A3B8;
          }

          .hero-mobile-specialties-search-clear {
            background: none;
            border: none;
            padding: 0;
            color: #94A3B8;
            cursor: pointer;
            display: flex;
            align-items: center;
          }

          .hero-mobile-specialties-popup-grid {
            padding: 16px 16px calc(36px + env(safe-area-inset-bottom, 0px)) 16px;
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 10px;
            overflow-y: auto;
            flex: 1;
            align-content: start;
            max-height: calc(85vh - 160px);
            scrollbar-width: thin;
            -webkit-overflow-scrolling: touch;
            overscroll-behavior: none;
            overscroll-behavior-y: none;
          }

          @media (max-width: 360px) {
            .hero-mobile-specialties-popup-grid {
              grid-template-columns: repeat(3, 1fr);
            }
          }

          .hero-mobile-specialties-popup-card {
            border-radius: 14px;
            border: 1px solid transparent;
            padding: 8px 4px 6px 4px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            user-select: none;
            transition: transform 0.15s ease, box-shadow 0.15s ease;
            box-shadow: 0 2px 6px rgba(0, 0, 0, 0.03);
            text-align: center;
            min-height: 84px;
            height: 86px;
            overflow: hidden;
            box-sizing: border-box;
          }

          .hero-mobile-specialties-popup-card .hero-mobile-specialty-name {
            white-space: normal;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            line-height: 1.15;
            word-break: break-word;
          }

          .hero-mobile-specialties-popup-card:active {
            transform: scale(0.93);
          }

          .hero-mobile-specialties-empty {
            grid-column: 1 / -1;
            padding: 40px 10px;
            text-align: center;
            color: #94A3B8;
            font-size: 13px;
            font-family: 'Hind Siliguri', sans-serif;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 8px;
          }

          /* ── 7. Mobile Filter Bottom Sheet ── */
          .hero-mobile-filter-sheet {
            background: #FFFFFF;
            width: 100%;
            max-width: 480px;
            border-radius: 16px 16px 0 0;
            padding: 20px 20px calc(24px + env(safe-area-inset-bottom, 0px));
            box-shadow: 0 -10px 40px rgba(0,0,0,0.18);
            animation: mobileFilterSlideUp 0.25s cubic-bezier(0.165, 0.84, 0.44, 1);
          }

          @keyframes mobileFilterSlideUp {
            from { transform: translateY(100%); }
            to { transform: translateY(0); }
          }

          .hero-mobile-filter-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 16px;
            padding-bottom: 12px;
            border-bottom: 1px solid #EDF2F7;
          }

          .hero-mobile-filter-title {
            font-size: 17px;
            font-weight: 800;
            color: #0F172A;
            font-family: "'Hind Siliguri', sans-serif";
          }

          .hero-mobile-filter-body {
            display: flex;
            flex-direction: column;
            gap: 12px;
            margin-bottom: 20px;
          }

          .hero-mobile-filter-item {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px 14px;
            border-radius: 14px;
            background: #F8FAFC;
            border: 1.5px solid #E2E8F0;
            cursor: pointer;
            transition: all 0.18s ease;
          }

          .hero-mobile-filter-item:active {
            background: #E8F8F2;
            border-color: #00B875;
          }

          .hero-mobile-filter-icon-box {
            width: 38px;
            height: 38px;
            border-radius: 10px;
            background: #E8F8F2;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }

          .hero-mobile-filter-item-info {
            flex: 1;
            overflow: hidden;
          }

          .hero-mobile-filter-item-label {
            font-size: 11px;
            color: #64748B;
            font-weight: 600;
            display: block;
          }

          .hero-mobile-filter-item-val {
            font-size: 13.5px;
            color: #1E293B;
            font-weight: 700;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            display: block;
            margin-top: 2px;
          }

          .hero-mobile-filter-footer {
            display: flex;
            gap: 10px;
          }

          .hero-mobile-filter-reset-btn {
            flex: 1;
            height: 48px;
            border-radius: 14px;
            background: #F1F5F9;
            border: none;
            color: #475569;
            font-weight: 700;
            font-size: 14px;
            cursor: pointer;
          }

          .hero-mobile-filter-apply-btn {
            flex: 2;
            height: 48px;
            border-radius: 14px;
            background: linear-gradient(135deg, #00B875 0%, #008A58 100%);
            border: none;
            color: #FFFFFF;
            font-weight: 800;
            font-size: 15px;
            box-shadow: 0 4px 14px rgba(0, 184, 117, 0.3);
            cursor: pointer;
          }

          /* ── 8. Smart Unified Search Bottom Sheet Modal (YouTube-style solid sheet, clean backdrop) ── */
          @keyframes ytBackdropDimIn {
            from { background-color: rgba(15, 23, 42, 0); }
            to { background-color: rgba(15, 23, 42, 0.55); }
          }

          .hero-mobile-unified-overlay {
            position: fixed;
            inset: 0;
            background-color: rgba(15, 23, 42, 0.55);
            z-index: 99999;
            display: flex;
            align-items: flex-end;
            justify-content: center;
            animation: ytBackdropDimIn 0.24s ease-out;
            touch-action: none;
            overscroll-behavior: none;
            overscroll-behavior-y: none;
          }

          .hero-mobile-unified-popup {
            background: #FFFFFF;
            width: 100%;
            max-width: 480px;
            height: 78vh;
            height: 78dvh;
            max-height: 80dvh;
            border-radius: 22px 22px 0 0;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.22);
            animation: mobileFilterSlideUp 0.28s cubic-bezier(0.22, 1, 0.36, 1);
            will-change: transform;
            touch-action: pan-y;
            overscroll-behavior: none;
            overscroll-behavior-y: none;
            transition: height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1);
          }

          .hero-mobile-unified-popup.is-expanded {
            height: 92vh !important;
            height: 92dvh !important;
            max-height: 94dvh !important;
          }

          /* Top Drag Handle Indicator Bar */
          .hero-mobile-sheet-drag-zone {
            width: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 9px 0 4px 0;
            cursor: grab;
            touch-action: none;
            user-select: none;
            background: #FFFFFF;
          }

          .hero-mobile-sheet-drag-zone:active {
            cursor: grabbing;
          }

          .hero-mobile-sheet-drag-bar {
            width: 40px;
            height: 4px;
            border-radius: 999px;
            background: #CBD5E1;
            transition: background 0.2s ease, transform 0.2s ease;
          }

          .hero-mobile-sheet-drag-zone:hover .hero-mobile-sheet-drag-bar,
          .hero-mobile-sheet-drag-zone:active .hero-mobile-sheet-drag-bar {
            background: #94A3B8;
            transform: scaleY(1.2);
          }

          .hero-mobile-unified-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            padding: 2px 16px 6px 16px;
            flex-shrink: 0;
            touch-action: none;
            cursor: grab;
            user-select: none;
          }

          .hero-mobile-unified-header-text {
            min-width: 0;
            flex: 1;
          }

          .hero-mobile-unified-title {
            font-size: 15.5px;
            font-weight: 800;
            color: #0F172A;
            display: flex;
            align-items: center;
            gap: 7px;
            line-height: 1.25;
            font-family: 'Hind Siliguri', sans-serif;
          }

          .hero-mobile-unified-badge {
            background: #ECFDF5;
            color: #059669;
            font-size: 11px;
            font-weight: 800;
            min-width: 20px;
            height: 20px;
            padding: 0 6px;
            border-radius: 999px;
            border: 1px solid #A7F3D0;
            display: inline-flex;
            align-items: center;
            justify-content: center;
          }

          .hero-mobile-unified-sub {
            font-size: 11.5px;
            color: #64748B;
            margin-top: 1px;
            font-family: 'Hind Siliguri', sans-serif;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          .hero-mobile-unified-close-btn {
            width: 32px;
            height: 32px;
            border-radius: 50%;
            border: none;
            background: #F1F5F9;
            color: #475569;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            flex-shrink: 0;
            padding: 0;
            transition: background 0.15s ease, color 0.15s ease;
          }

          .hero-mobile-unified-close-btn:active {
            background: #E2E8F0;
            color: #0F172A;
          }

          .hero-mobile-unified-tabs-wrap {
            padding: 4px 14px 6px 14px;
            flex-shrink: 0;
            background: #FFFFFF;
            border-bottom: none;
          }

          .hero-mobile-unified-tabs {
            display: flex;
            background: transparent;
            padding: 0;
            gap: 6px;
            -webkit-user-select: none;
            user-select: none;
            -webkit-touch-callout: none;
          }

          .hero-mobile-unified-tab {
            flex: 1;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 5px;
            padding: 8px 6px;
            border: 1px solid transparent;
            border-radius: 11px;
            background: transparent;
            color: #64748B;
            font-size: 13px;
            font-weight: 500;
            font-family: 'Hind Siliguri', sans-serif;
            line-height: 1.25;
            letter-spacing: 0.01em;
            -webkit-font-smoothing: antialiased;
            -webkit-tap-highlight-color: transparent;
            cursor: pointer;
            transition: background-color 0.22s ease, border-color 0.22s ease, color 0.18s ease, transform 0.12s ease;
            position: relative;
            white-space: nowrap;
          }

          .hero-mobile-unified-tab:active {
            transform: scale(0.97);
          }

          .hero-mobile-unified-tab.active {
            background: #ECFDF5;
            border-color: #D1FAE5;
            color: #059669;
            font-weight: 600;
          }

          .unified-tab-dot {
            width: 5.5px;
            height: 5.5px;
            border-radius: 50%;
            background: #10B981;
            flex-shrink: 0;
          }

          .hero-mobile-unified-chips {
            display: flex;
            align-items: center;
            gap: 6px;
            padding: 8px 14px 2px 14px;
            overflow-x: auto;
            scrollbar-width: none;
            flex-shrink: 0;
          }

          .hero-mobile-unified-chips::-webkit-scrollbar {
            display: none;
          }

          .hero-mobile-unified-chip {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            background: #ECFDF5;
            color: #047857;
            border: 1px solid #A7F3D0;
            border-radius: 999px;
            padding: 3px 6px 3px 8px;
            font-size: 11.5px;
            font-weight: 700;
            font-family: 'Hind Siliguri', sans-serif;
            white-space: nowrap;
            flex-shrink: 0;
          }

          .hero-mobile-unified-chip-text {
            max-width: 140px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .hero-mobile-unified-chip-loc-text {
            white-space: nowrap;
          }

          .hero-mobile-unified-chip-x {
            width: 16px;
            height: 16px;
            border-radius: 50%;
            border: none;
            background: rgba(5, 150, 105, 0.14);
            color: #047857;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 0;
            cursor: pointer;
          }

          .hero-mobile-unified-content {
            flex: 1;
            overflow: hidden;
            padding: 0;
            display: flex;
            flex-direction: column;
            min-height: 0;
            position: relative;
            touch-action: pan-y;
          }

          .hero-mobile-unified-pager-track {
            display: flex;
            flex: 1;
            width: 100%;
            height: 100%;
            min-height: 0;
            will-change: transform;
          }

          .hero-mobile-unified-pager-pane {
            flex: 0 0 100%;
            width: 100%;
            min-width: 100%;
            height: 100%;
            min-height: 0;
            display: flex;
            flex-direction: column;
            padding: 6px 14px 10px 14px;
            box-sizing: border-box;
            overflow: hidden;
          }

          /* Shared List Row Icon & Location Row Helpers inside Unified Filter */
          .unified-spec-list-icon {
            width: 36px;
            height: 36px;
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.85), 0 3px 8px -3px rgba(15, 23, 42, 0.12);
          }

          .unified-spec-list-icon svg {
            width: 20px;
            height: 20px;
          }

          .unified-loc-row-right {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            flex-shrink: 0;
          }

          .unified-loc-sel-dot {
            width: 18px;
            height: 18px;
            border-radius: 50%;
            background: #059669;
            display: inline-flex;
            align-items: center;
            justify-content: center;
          }

          .hero-mobile-unified-footer {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 14px calc(13px + env(safe-area-inset-bottom, 0px)) 14px;
            background: #FFFFFF;
            border-top: 1px solid rgba(226, 232, 240, 0.7);
            box-shadow: 0 -6px 20px rgba(15, 23, 42, 0.045);
            flex-shrink: 0;
            position: relative;
            z-index: 2;
          }

          .hero-mobile-unified-reset-btn {
            flex: 0 0 auto;
            height: 46px;
            padding: 0 15px;
            border-radius: 14px;
            background: #FFF1F2;
            border: 1px solid #FECDD3;
            color: #E11D48;
            font-weight: 600;
            font-size: 13.5px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 5px;
            cursor: pointer;
            font-family: 'Hind Siliguri', sans-serif;
            -webkit-tap-highlight-color: transparent;
            -webkit-user-select: none;
            user-select: none;
            transition: background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease, transform 0.12s ease;
            white-space: nowrap;
          }

          .hero-mobile-unified-reset-btn.is-active:active {
            transform: scale(0.96);
            background: #FFE4E6;
          }

          .hero-mobile-unified-reset-btn.is-muted {
            background: #F8FAFC;
            border-color: #E2E8F0;
            color: #94A3B8;
            cursor: not-allowed;
          }

          .hero-mobile-unified-search-btn {
            flex: 1;
            height: 46px;
            border-radius: 14px;
            background: linear-gradient(135deg, #10B981 0%, #059669 62%, #047857 100%);
            border: none;
            color: #FFFFFF;
            font-weight: 700;
            font-size: 14.5px;
            letter-spacing: 0.01em;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 7px;
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 8px 18px -6px rgba(5, 150, 105, 0.48);
            cursor: pointer;
            font-family: 'Hind Siliguri', sans-serif;
            -webkit-tap-highlight-color: transparent;
            -webkit-user-select: none;
            user-select: none;
            transition: transform 0.14s ease, box-shadow 0.14s ease, filter 0.14s ease;
            white-space: nowrap;
          }

          .hero-mobile-unified-search-btn:active {
            transform: scale(0.98);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 4px 10px -4px rgba(5, 150, 105, 0.42);
            filter: brightness(0.97);
          }

          /* Location styles inside unified sheet */
          .unified-loc-container {
            display: flex;
            flex-direction: column;
            gap: 10px;
          }
          .unified-loc-selected-bar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 8px 12px;
            background: #E8F8F2;
            border: 1px solid #A7F3D0;
            border-radius: 10px;
            font-size: 12.5px;
            color: #065F46;
            font-family: 'Hind Siliguri', sans-serif;
          }
          .unified-loc-clear-btn {
            background: none;
            border: none;
            color: #EF4444;
            padding: 2px;
            cursor: pointer;
            display: flex;
            align-items: center;
          }
          .unified-loc-nav-bar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 4px 2px;
          }
          .unified-loc-back-btn {
            background: #F1F5F9;
            border: 1px solid #CBD5E1;
            padding: 4px 10px;
            border-radius: 8px;
            font-size: 12px;
            font-weight: 700;
            color: #334155;
            display: inline-flex;
            align-items: center;
            gap: 4px;
            cursor: pointer;
            font-family: 'Hind Siliguri', sans-serif;
          }
          .unified-loc-step-title {
            font-size: 13px;
            font-weight: 700;
            color: #0F172A;
            font-family: 'Hind Siliguri', sans-serif;
          }
          .unified-loc-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 8px;
            flex: 1;
            min-height: 0;
            overflow-y: auto;
            padding: 4px;
          }
          .unified-loc-card {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 10px 12px;
            background: #FFFFFF;
            border: 1.5px solid #E2E8F0;
            border-radius: 10px;
            font-size: 13px;
            font-weight: 700;
            color: #1E293B;
            font-family: 'Hind Siliguri', sans-serif;
            cursor: pointer;
            text-align: left;
            transition: all 0.15s ease;
          }
          .unified-loc-card:active {
            background: #F8FAFC;
          }
          .unified-loc-card.active {
            background: #E8F8F2;
            border-color: #00B875;
            color: #00803D;
          }

          /* Hospital styles inside unified sheet */
          .unified-hospital-list {
            display: flex;
            flex-direction: column;
            gap: 8px;
            flex: 1;
            min-height: 0;
            overflow-y: auto;
          }
          .unified-hospital-card {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 10px 12px;
            background: #FFFFFF;
            border: 1.5px solid #E2E8F0;
            border-radius: 12px;
            cursor: pointer;
            transition: all 0.15s ease;
          }
          .unified-hospital-card.active {
            background: #F0FDF4;
            border-color: #00B875;
          }
          .unified-hospital-icon-box {
            width: 36px;
            height: 36px;
            border-radius: 10px;
            background: #E8F8F2;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .unified-hospital-info {
            flex: 1;
            overflow: hidden;
          }
          .unified-hospital-name {
            font-size: 13.5px;
            font-weight: 600;
            color: #1E293B;
            line-height: 1.3;
            font-family: 'Plus Jakarta Sans', 'Inter', 'Hind Siliguri', sans-serif;
            -webkit-font-smoothing: antialiased;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .unified-hospital-sub {
            font-size: 11.5px;
            font-weight: 500;
            color: #64748B;
            line-height: 1.3;
            font-family: 'Plus Jakarta Sans', 'Inter', 'Hind Siliguri', sans-serif;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            margin-top: 2px;
          }
          .unified-check-circle {
            width: 20px;
            height: 20px;
            border-radius: 50%;
            border: 1.5px solid #CBD5E1;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .unified-check-circle.active {
            background: #00B875;
            border-color: #00B875;
          }
          .unified-card-badge {
            position: absolute;
            top: 4px;
            right: 4px;
            width: 16px;
            height: 16px;
            border-radius: 50%;
            background: #00803D;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .loc-popup-box { max-width: 96vw; margin: 0 8px; }
          .loc-popup-overlay { padding-top: 80px; }
        }

        /* ── 9. Emergency Services Mobile Center Modal (Informative & Beautiful) ── */
        .hero-recent-viewed-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.58);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          z-index: 999998;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          animation: locFadeIn 0.2s ease;
        }

        .hero-recent-viewed-sheet {
          background: #FFFFFF;
          width: 100%;
          max-width: 520px;
          height: 70dvh;
          max-height: 70dvh;
          border-radius: 22px 22px 0 0;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          box-shadow: 0 -12px 40px rgba(15, 23, 42, 0.22);
          animation: mobileFilterSlideUp 0.26s cubic-bezier(0.16, 1, 0.3, 1);
          font-family: 'Hind Siliguri', sans-serif;
        }

        .hero-recent-viewed-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 6px 16px 12px 16px;
          border-bottom: 1px solid #F1F5F9;
          flex-shrink: 0;
        }

        .hero-recent-viewed-header-left {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
          flex: 1;
        }

        .hero-recent-viewed-header-icon {
          width: 36px;
          height: 36px;
          border-radius: 11px;
          background: #EEF2FF;
          border: 1px solid #C7D2FE;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .hero-recent-viewed-title-wrap {
          min-width: 0;
          flex: 1;
        }

        .hero-recent-viewed-title {
          font-size: 15.5px;
          font-weight: 800;
          color: #0F172A;
          display: flex;
          align-items: center;
          gap: 7px;
          line-height: 1.25;
          white-space: nowrap;
        }

        .hero-recent-viewed-count-pill {
          background: #EEF2FF;
          color: #4F46E5;
          font-size: 11px;
          font-weight: 800;
          padding: 1px 7px;
          border-radius: 999px;
          border: 1px solid #C7D2FE;
          line-height: 1.3;
          flex-shrink: 0;
        }

        .hero-recent-viewed-sub {
          font-size: 11.8px;
          color: #64748B;
          font-weight: 500;
          margin-top: 2px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .hero-recent-viewed-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 7px 16px;
          background: #F8FAFC;
          border-bottom: 1px solid #F1F5F9;
          flex-shrink: 0;
        }

        .hero-recent-viewed-toolbar-text {
          font-size: 12px;
          font-weight: 600;
          color: #64748B;
        }

        .hero-recent-viewed-clear-btn {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          background: #FEF2F2;
          color: #DC2626;
          border: 1px solid #FECACA;
          border-radius: 999px;
          padding: 4px 10px;
          font-size: 11.5px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s ease;
          font-family: 'Hind Siliguri', sans-serif;
          white-space: nowrap;
        }

        .hero-recent-viewed-clear-btn:active {
          transform: scale(0.95);
          background: #FEE2E2;
        }

        .hero-recent-viewed-close-btn {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          border: none;
          background: #F1F5F9;
          color: #475569;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
          transition: background 0.15s ease;
        }

        .hero-recent-viewed-close-btn:active {
          background: #E2E8F0;
        }

        .hero-recent-viewed-body {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          padding: 12px 14px calc(20px + env(safe-area-inset-bottom, 0px)) 14px;
          overscroll-behavior: contain;
        }

        .hero-recent-viewed-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 34px 18px 24px;
        }

        .hero-recent-viewed-empty-icon {
          width: 64px;
          height: 64px;
          border-radius: 50%;
          background: #EEF2FF;
          border: 1.5px solid #C7D2FE;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 14px;
        }

        .hero-recent-viewed-empty-title {
          font-size: 16px;
          font-weight: 800;
          color: #0F172A;
          margin-bottom: 6px;
        }

        .hero-recent-viewed-empty-desc {
          font-size: 13px;
          color: #64748B;
          line-height: 1.55;
          max-width: 290px;
          margin: 0 0 18px 0;
        }

        .hero-recent-viewed-explore-btn {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          background: linear-gradient(135deg, #00B875 0%, #059669 100%);
          color: #FFFFFF;
          border: none;
          border-radius: 999px;
          padding: 10px 22px;
          font-size: 13.5px;
          font-weight: 800;
          cursor: pointer;
          box-shadow: 0 6px 16px rgba(5, 150, 105, 0.25);
          font-family: 'Hind Siliguri', sans-serif;
        }

        .hero-recent-viewed-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .hero-recent-viewed-item {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 11px 11px;
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 15px;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
          cursor: pointer;
          transition: all 0.16s ease;
        }

        .hero-recent-viewed-item:active {
          transform: scale(0.985);
          background: #F8FAFC;
        }

        .hero-recent-viewed-avatar {
          width: 56px;
          height: 68px;
          border-radius: 12px;
          overflow: hidden;
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          box-shadow: 0 2px 6px rgba(15, 23, 42, 0.05);
          flex-shrink: 0;
        }

        .hero-recent-viewed-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: top center;
          display: block;
        }

        .hero-recent-viewed-info {
          flex: 1;
          min-width: 0;
        }

        .hero-recent-viewed-name {
          font-size: 14px;
          font-weight: 800;
          color: #0F172A;
          line-height: 1.3;
          font-family: 'Plus Jakarta Sans', 'Inter', 'Hind Siliguri', sans-serif;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .hero-recent-viewed-spec {
          font-size: 12px;
          font-weight: 600;
          color: #059669;
          line-height: 1.3;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          margin-top: 1px;
        }

        .hero-recent-viewed-hosp {
          font-size: 11.5px;
          color: #64748B;
          line-height: 1.25;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          margin-top: 1px;
        }

        .hero-recent-viewed-meta {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 4px;
          font-size: 11px;
          color: #64748B;
          font-weight: 600;
        }

        .hero-recent-viewed-rating {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          color: #0F172A;
          font-weight: 700;
        }

        .hero-recent-viewed-time {
          color: #6366F1;
          font-weight: 600;
        }

        .hero-recent-viewed-actions {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 6px;
          flex-shrink: 0;
        }

        .hero-recent-viewed-book-btn {
          background: #ECFDF5;
          color: #059669;
          border: 1px solid #A7F3D0;
          border-radius: 999px;
          padding: 5px 11px;
          font-size: 11.5px;
          font-weight: 800;
          cursor: pointer;
          white-space: nowrap;
          font-family: 'Hind Siliguri', sans-serif;
          transition: all 0.15s ease;
        }

        .hero-recent-viewed-book-btn:active {
          background: #059669;
          color: #FFFFFF;
        }

        .hero-recent-viewed-remove-btn {
          width: 26px;
          height: 26px;
          border-radius: 50%;
          border: none;
          background: #F8FAFC;
          color: #94A3B8;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .hero-recent-viewed-remove-btn:active {
          background: #FEE2E2;
          color: #DC2626;
        }

        .hero-emergency-sheet-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.62);
          z-index: 999999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px 16px;
          backdrop-filter: blur(5px);
          -webkit-backdrop-filter: blur(5px);
          animation: locFadeIn 0.2s ease;
        }

        .hero-emergency-sheet {
          background: #FFFFFF;
          width: 100%;
          max-width: 375px;
          border-radius: 22px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          box-shadow: 0 24px 60px -10px rgba(0, 0, 0, 0.35), 0 6px 20px rgba(0, 0, 0, 0.1);
          animation: emergencyModalPopIn 0.22s cubic-bezier(0.16, 1, 0.3, 1);
          padding: 18px 18px 16px;
          border: 1px solid rgba(255, 255, 255, 0.8);
        }

        @keyframes emergencyModalPopIn {
          from {
            opacity: 0;
            transform: scale(0.92) translateY(8px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }

        .hero-emergency-sheet-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 0 14px;
          border-bottom: 1px solid #F1F5F9;
          margin-bottom: 12px;
        }

        .hero-emergency-header-badge {
          width: 38px;
          height: 38px;
          border-radius: 11px;
          background: #FEF2F2;
          border: 1.5px solid #FECACA;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .hero-emergency-sheet-title {
          font-size: 16px;
          font-weight: 800;
          color: #0F172A;
          margin: 0 0 2px 0;
          font-family: 'Hind Siliguri', sans-serif;
          line-height: 1.25;
        }

        .hero-emergency-sheet-sub {
          font-size: 12px;
          color: #64748B;
          margin: 0;
          font-family: 'Hind Siliguri', sans-serif;
          font-weight: 500;
        }

        .hero-emergency-close-btn {
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: #F1F5F9;
          border: none;
          color: #64748B;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.15s ease;
          flex-shrink: 0;
        }
        .hero-emergency-close-btn:hover {
          background: #E2E8F0;
          color: #0F172A;
        }

        .hero-emergency-options-list {
          padding: 0;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .hero-emergency-info-card {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 14px;
          border-radius: 14px;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
          user-select: none;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.03);
        }
        .hero-emergency-info-card:active {
          transform: scale(0.985);
        }

        /* Specific card colors & subtle gradients */
        .card-blood {
          background: linear-gradient(135deg, #FFFFFF 0%, #FFF5F7 100%);
          border: 1.5px solid #FECDD3;
        }
        .card-blood:hover {
          border-color: #E11D48;
          box-shadow: 0 6px 16px rgba(225, 29, 72, 0.12);
        }
        .icon-blood {
          background: #FFE4E6;
          color: #E11D48;
        }
        .arrow-blood {
          color: #E11D48;
          background: rgba(225, 29, 72, 0.08);
        }

        .card-pharmacy {
          background: linear-gradient(135deg, #FFFFFF 0%, #F0FDF4 100%);
          border: 1.5px solid #A7F3D0;
        }
        .card-pharmacy:hover {
          border-color: #00B875;
          box-shadow: 0 6px 16px rgba(0, 184, 117, 0.12);
        }
        .icon-pharmacy {
          background: #ECFDF5;
          color: #00B875;
        }
        .arrow-pharmacy {
          color: #00B875;
          background: rgba(0, 184, 117, 0.08);
        }

        .card-ambulance {
          background: linear-gradient(135deg, #FFFFFF 0%, #FEF2F2 100%);
          border: 1.5px solid #FCA5A5;
        }
        .card-ambulance:hover {
          border-color: #DC2626;
          box-shadow: 0 6px 16px rgba(220, 38, 38, 0.12);
        }
        .icon-ambulance {
          background: #FEF2F2;
          color: #DC2626;
        }
        .arrow-ambulance {
          color: #DC2626;
          background: rgba(220, 38, 38, 0.08);
        }

        .hero-emergency-card-icon {
          width: 40px;
          height: 40px;
          border-radius: 11px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: transform 0.2s ease;
        }
        .hero-emergency-info-card:hover .hero-emergency-card-icon {
          transform: scale(1.06);
        }

        .hero-emergency-card-text {
          flex: 1;
          min-width: 0;
        }

        .hero-emergency-card-title {
          font-size: 14.5px;
          font-weight: 800;
          color: #0F172A;
          font-family: 'Hind Siliguri', sans-serif;
          line-height: 1.25;
          margin-bottom: 2px;
        }

        .hero-emergency-card-desc {
          font-size: 11.5px;
          color: #64748B;
          font-family: 'Hind Siliguri', sans-serif;
          line-height: 1.3;
          font-weight: 500;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .hero-emergency-card-arrow {
          width: 26px;
          height: 26px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: transform 0.2s ease;
        }
        .hero-emergency-info-card:hover .hero-emergency-card-arrow {
          transform: translateX(2px);
        }

        /* ── Mobile Layout Adjustments ── */
        @media (max-width: 576px) {
          .hero-section-main {
            padding-top: calc(var(--header-height, 68px) + 10px) !important;
            padding-bottom: 4px !important;
          }
        }
      `}</style>
    </section>
  )
})

export default HeroSection
