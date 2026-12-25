import React, { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { trackLiveSerialByPhone } from '../../api/appointmentApi'
import { calculateDynamicWaitTime } from '../../utils/queueWaitHelper'
import { subscribeToPublicChamber, subscribeToAppointment, isWebSocketConnected } from '../../utils/echoService'
import { useBottomSheetGestures, animateBottomSheetClose } from '../../hooks/useBottomSheetGestures'
import {
  IconPhone,
  IconX,
  IconBroadcast,
  IconActivity,
  IconArrowRight,
  IconBuildingHospital,
  IconDeviceTv,
  IconReportMedical,
  IconHeadset,
  IconCalendar,
  IconClock,
  IconInfoCircle,
  IconCalendarEvent,
  IconTicket,
  IconSearch,
  IconSparkles,
  IconUsers,
  IconAlertCircle,
  IconCoffee
} from '@tabler/icons-react'

// Convert numbers to Bengali digits
const toBn = (num) => {
  if (num === null || num === undefined || num === '') return ''
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']
  return String(num).replace(/\d/g, d => bnDigits[Number(d)])
}

// Format YYYY-MM-DD to Bengali readable date (e.g. ২৮ অক্টোবর, ২০২৬ (বুধবার))
const formatBanglaDate = (dateStr) => {
  if (!dateStr) return ''
  try {
    const cleanStr = String(dateStr).substring(0, 10)
    const [y, m, d] = cleanStr.split('-').map(Number)
    if (!y || !m || !d) return dateStr

    const monthsBn = [
      'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
      'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
    ]
    const dayNameBnMap = {
      0: 'রবিবার',
      1: 'সোমবার',
      2: 'মঙ্গলবার',
      3: 'বুধবার',
      4: 'বৃহস্পতিবার',
      5: 'শুক্রবার',
      6: 'শনিবার'
    }
    const dateObj = new Date(y, m - 1, d, 12, 0, 0)
    const dayOfWeek = dayNameBnMap[dateObj.getDay()] || ''
    const monthName = monthsBn[m - 1] || ''
    const dayBn = toBn(d)
    const yearBn = toBn(y)

    return `${dayBn} ${monthName}, ${yearBn}${dayOfWeek ? ` (${dayOfWeek})` : ''}`
  } catch {
    return toBn(dateStr)
  }
}

// Format 24h / time string to 12-hour Bengali time (e.g. বিকেল ৫:৩০ টা)
const formatTime12h = (timeStr) => {
  if (!timeStr) return null
  const cleaned = String(timeStr).trim()
  if (!cleaned || cleaned === 'null' || cleaned === 'undefined') return null

  if (cleaned.includes('-')) {
    const parts = cleaned.split('-').map(p => formatTime12h(p.trim())).filter(Boolean)
    if (parts.length === 2) return `${parts[0]} - ${parts[1]}`
  }

  const m = cleaned.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM|am|pm)?$/i)
  if (m) {
    let hours = parseInt(m[1], 10)
    const minutes = m[2]
    const meridiem = (m[3] || '').toUpperCase()

    if (meridiem === 'PM' && hours < 12) hours += 12
    if (meridiem === 'AM' && hours === 12) hours = 0

    let period = 'সকাল'
    if (hours >= 12 && hours < 16) {
      period = 'দুপুর'
    } else if (hours >= 16 && hours < 18) {
      period = 'বিকেল'
    } else if (hours >= 18 && hours < 20) {
      period = 'সন্ধ্যা'
    } else if (hours >= 20 || hours < 5) {
      period = 'রাত'
    }
    const h12 = hours % 12 || 12
    return `${period} ${toBn(h12)}:${toBn(minutes)}`
  }
  return toBn(cleaned)
}

export default function QuickLiveSerialModal({ isOpen, onClose }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [results, setResults] = useState([])
  const [errorMsg, setErrorMsg] = useState('')
  const [isExpanded, setIsExpanded] = useState(false)
  const inputRef = useRef(null)
  const qlsSheetRef = useRef(null)
  const qlsOverlayRef = useRef(null)
  const qlsBodyRef = useRef(null)
  const isExpandedRef = useRef(false)
  const lastDragEndTimeRef = useRef(0)
  const lastSearchedQueryRef = useRef('')

  useEffect(() => {
    isExpandedRef.current = isExpanded
  }, [isExpanded])

  const handleClose = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth <= 576) {
      animateBottomSheetClose({
        sheetRef: qlsSheetRef,
        overlayRef: qlsOverlayRef,
        onDone: () => {
          setIsExpanded(false)
          isExpandedRef.current = false
          onClose?.()
        },
      })
    } else {
      setIsExpanded(false)
      isExpandedRef.current = false
      onClose?.()
    }
  }, [onClose])

  useBottomSheetGestures({
    isOpen,
    sheetRef: qlsSheetRef,
    overlayRef: qlsOverlayRef,
    bodyRef: qlsBodyRef,
    isExpandedRef,
    setIsExpanded,
    lastDragEndTimeRef,
    onClose: handleClose,
    handleSelectors: ['.qls-drag-zone', '.qls-modal-header'],
    excludeSelectors: ['.qls-close-btn', '.qls-search-form'],
    mobileOnly: true,
    mobileBreakpoint: 576,
    enableExpand: true,
  })

  const handleDragZoneTap = () => {
    if (Date.now() - lastDragEndTimeRef.current < 320) return
    const nextExpanded = !isExpandedRef.current
    const sheet = qlsSheetRef.current
    if (sheet) {
      sheet.style.animation = 'none'
      sheet.style.transition = 'height 0.3s cubic-bezier(0.22, 1, 0.36, 1), max-height 0.3s cubic-bezier(0.22, 1, 0.36, 1), transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)'
      sheet.style.height = nextExpanded ? '92dvh' : '70dvh'
      sheet.style.maxHeight = nextExpanded ? '92dvh' : '70dvh'
      sheet.style.transform = 'translate3d(0, 0, 0)'
    }
    isExpandedRef.current = nextExpanded
    setIsExpanded(nextExpanded)
  }

  useEffect(() => {
    if (isOpen) {
      const initialPhone = user?.phone || user?.mobile || ''
      if (initialPhone) {
        setSearchQuery(initialPhone)
        handleSearchSubmit(null, initialPhone)
      } else {
        // Only autofocus on desktop screens to prevent abrupt virtual keyboard popup on mobile
        if (typeof window !== 'undefined' && window.innerWidth > 640) {
          setTimeout(() => inputRef.current?.focus(), 120)
        }
      }
    } else {
      setSearched(false)
      setResults([])
      setErrorMsg('')
      setIsExpanded(false)
      isExpandedRef.current = false
    }
  }, [isOpen])

  const handleSearchSubmit = async (e, directQuery = null) => {
    if (e && e.preventDefault) e.preventDefault()
    const target = (directQuery !== null ? directQuery : searchQuery).trim()
    if (!target) {
      setErrorMsg('অনুগ্রহ করে মোবাইল নম্বর অথবা অ্যাপয়েন্টমেন্ট আইডি দিন')
      return
    }

    const cleanDigits = target.replace(/[^\d]/g, '')
    // If the input starts with 01 and looks like a phone number, validate 11 digits
    if (/^01[3-9]/.test(target) && cleanDigits.length < 11) {
      setErrorMsg('অনুগ্রহ করে সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 01XXXXXXXXX)')
      return
    }

    if (target.length < 3) {
      setErrorMsg('অনুগ্রহ করে সঠিক নম্বর বা আইডি দিন (কমপক্ষে ৩ অক্ষর)')
      return
    }

    setLoading(true)
    setErrorMsg('')
    try {
      const res = await trackLiveSerialByPhone(target)
      if (res.data?.success) {
        lastSearchedQueryRef.current = target
        setResults(res.data.data || [])
        setSearched(true)
      } else {
        setErrorMsg(res.data?.message || 'কোনো সক্রিয় সিরিয়াল পাওয়া যায়নি')
        setSearched(true)
      }
    } catch {
      setErrorMsg('সার্ভারে সাময়িক সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।')
    } finally {
      setLoading(false)
    }
  }

  // Real-time WebSocket Subscription + Silent Fallback Polling (Active ONLY while modal is open & has today's session)
  const todaySubscriptionKey = results
    .filter(r => Boolean(r.is_today))
    .map(r => `${r.display_token || ''}:${r.public_id || r.id || ''}:${r.registration_id || ''}`)
    .join('|')

  useEffect(() => {
    if (!isOpen || !todaySubscriptionKey) return

    let isSubscribed = true
    const cleanupFns = []

    const applyRealtimePayload = (payload) => {
      if (!payload || !isSubscribed) return

      setResults(prev =>
        prev.map(item => {
          if (!item.is_today) return item

          const matchesChamber = Boolean(
            payload.display_token && item.display_token && payload.display_token === item.display_token
          )
          const matchesAppt = Boolean(
            (payload.appointment_public_id &&
              (payload.appointment_public_id === item.public_id || payload.appointment_public_id === item.id)) ||
            (payload.registration_id && item.registration_id && payload.registration_id === item.registration_id)
          )

          if (!matchesChamber && !matchesAppt) return item

          const mySerial = Number(item.serial_number || 0)
          const nextServing =
            payload.current_serial !== undefined
              ? (payload.current_serial !== null ? Number(payload.current_serial) : null)
              : item.current_serving

          let nextStatus = String(item.queue_status || 'waiting').toLowerCase()
          const isTargetedToMe =
            matchesAppt ||
            (payload.serial_number && mySerial > 0 && Number(payload.serial_number) === mySerial)

          if (isTargetedToMe && payload.queue_status) {
            nextStatus = String(payload.queue_status).toLowerCase()
          } else if (payload.event_type === 'CALL_NEXT' && payload.current_serial !== undefined && mySerial > 0) {
            if (Number(payload.current_serial) === mySerial) {
              nextStatus = 'serving'
            } else if (Number(payload.current_serial) > mySerial) {
              nextStatus = nextStatus === 'no_show' ? 'no_show' : 'completed'
            }
          }

          let nextIsOnBreak = Boolean(item.is_on_break)
          let nextBreakReason = item.break_reason || null
          let nextBreakResumeTime = item.break_resume_time || null

          if (payload.event_type === 'BREAK') {
            nextIsOnBreak = true
            if (payload.break_reason !== undefined) nextBreakReason = payload.break_reason
            if (payload.break_resume_time !== undefined) nextBreakResumeTime = payload.break_resume_time
          } else if (payload.event_type === 'RESUME') {
            nextIsOnBreak = false
            nextBreakReason = null
            nextBreakResumeTime = null
          }
          if (payload.is_on_break !== undefined) nextIsOnBreak = Boolean(payload.is_on_break)
          if (payload.break_reason !== undefined) nextBreakReason = payload.break_reason
          if (payload.break_resume_time !== undefined) nextBreakResumeTime = payload.break_resume_time

          const nextSlotDuration =
            payload.slot_duration_minutes !== undefined
              ? Number(payload.slot_duration_minutes)
              : item.slot_duration_minutes

          let nextPatientsAhead = item.patients_ahead
          if (mySerial > 0) {
            if (nextStatus === 'serving' || nextStatus === 'no_show' || nextStatus === 'completed') {
              nextPatientsAhead = 0
            } else if (nextServing !== null && Number(nextServing) > 0) {
              nextPatientsAhead = Math.max(0, mySerial - Number(nextServing) - 1)
            } else {
              nextPatientsAhead = Math.max(0, mySerial - 1)
            }
          }

          return {
            ...item,
            current_serving: nextServing,
            queue_status: nextStatus,
            patients_ahead: nextPatientsAhead,
            is_on_break: nextIsOnBreak,
            break_reason: nextBreakReason,
            break_resume_time: nextBreakResumeTime,
            slot_duration_minutes: nextSlotDuration,
          }
        })
      )
    }

    // Subscribe to unique chamber display tokens & appointment channels
    const chamberTokens = new Set()
    const apptKeys = new Set()
    todaySubscriptionKey.split('|').forEach(entry => {
      const [token, pubId, regId] = entry.split(':')
      if (token) chamberTokens.add(token)
      if (pubId) apptKeys.add(pubId)
      else if (regId) apptKeys.add(regId)
    })

    chamberTokens.forEach(token => {
      try {
        cleanupFns.push(subscribeToPublicChamber(token, applyRealtimePayload))
      } catch {}
    })
    apptKeys.forEach(key => {
      try {
        cleanupFns.push(subscribeToAppointment(key, applyRealtimePayload))
      } catch {}
    })

    // Silent fallback refresh (only active while modal is open)
    const silentRefresh = async () => {
      const q = lastSearchedQueryRef.current
      if (!q || !isSubscribed) return
      try {
        const res = await trackLiveSerialByPhone(q)
        if (isSubscribed && res.data?.success && Array.isArray(res.data.data)) {
          setResults(res.data.data)
        }
      } catch {
        // Ignore transient polling errors silently
      }
    }

    const pollMs = isWebSocketConnected && isWebSocketConnected() ? 25000 : 8000
    const pollTimer = setInterval(silentRefresh, pollMs)

    return () => {
      isSubscribed = false
      clearInterval(pollTimer)
      cleanupFns.forEach(fn => {
        try { fn?.() } catch {}
      })
    }
  }, [isOpen, todaySubscriptionKey])

  // Detect pattern for dynamic icon helper
  const isPhonePattern = /^01[3-9]/.test(searchQuery.trim())
  const isIdPattern = /^AP/i.test(searchQuery.trim()) || /[a-zA-Z]/.test(searchQuery.trim())

  // Sort results so today's appointment comes first, then upcoming dates
  const sortedResults = [...results].sort((a, b) => {
    if (a.is_today && !b.is_today) return -1
    if (!a.is_today && b.is_today) return 1
    const dateA = a.appointment_date || ''
    const dateB = b.appointment_date || ''
    return dateA.localeCompare(dateB)
  })

  if (!isOpen) return null

  return createPortal(
    <div ref={qlsOverlayRef} className="qls-modal-overlay" onClick={handleClose}>
      <div
        ref={qlsSheetRef}
        className={`qls-modal-content ${isExpanded ? 'is-expanded' : ''}`}
        onClick={e => e.stopPropagation()}
      >
        {/* Mobile Swipe & Tap-to-Expand Handle */}
        <div
          className="qls-drag-zone"
          onClick={handleDragZoneTap}
          role="button"
          tabIndex={0}
          aria-label={isExpanded ? 'ছোট করুন' : 'বড় করুন'}
        >
          <div className="qls-drag-indicator" />
        </div>

        {/* Modal Header */}
        <div className="qls-modal-header">
          <div className="qls-header-title-box">
            <div className="qls-title-row">
              <h3 className="qls-title">লাইভ সিরিয়াল ট্র্যাকিং</h3>
              <span className="qls-live-pill-badge">
                <span className="qls-pulse-dot" />
                <span>লাইভ</span>
              </span>
            </div>
            {sortedResults.length === 0 && (
              <p className="qls-subtitle">মোবাইল নম্বর বা অ্যাপয়েন্টমেন্ট আইডি দিয়ে সিরিয়াল জানুন</p>
            )}
          </div>
          <button className="qls-close-btn" onClick={handleClose} aria-label="Close">
            <IconX size={18} />
          </button>
        </div>

        {/* Search Input Box */}
        <form onSubmit={handleSearchSubmit} className="qls-search-form">
          <div className="qls-input-wrap">
            {isIdPattern ? (
              <IconTicket size={18} className="qls-input-icon text-amber-600" />
            ) : isPhonePattern ? (
              <IconPhone size={18} className="qls-input-icon text-sky-600" />
            ) : (
              <IconSearch size={18} className="qls-input-icon text-slate-400" />
            )}
            <input
              ref={inputRef}
              type="text"
              inputMode="text"
              autoComplete="off"
              placeholder="মোবাইল বা আইডি দিন"
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value)
                if (errorMsg) setErrorMsg('')
              }}
              className="qls-input"
            />
            {searchQuery && (
              <button
                type="button"
                className="qls-clear-input"
                onClick={() => {
                  setSearchQuery('')
                  setResults([])
                  setSearched(false)
                  setErrorMsg('')
                  inputRef.current?.focus()
                }}
              >
                <IconX size={14} />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={loading || searchQuery.trim().length < 3}
            className="qls-submit-btn"
          >
            <IconBroadcast size={17} />
            <span>{loading ? 'অনুসন্ধান হচ্ছে...' : 'সিরিয়াল দেখুন'}</span>
          </button>
        </form>

        {errorMsg && (
          <div className="qls-error-box">
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Results Body */}
        <div ref={qlsBodyRef} className="qls-results-container">
          {loading && (
            <div className="qls-skeleton-container" aria-busy="true" aria-live="polite">
              <div className="qls-skeleton-card">
                <div className="qls-skeleton-top">
                  <div style={{ flex: 1 }}>
                    <div className="qls-shimmer-box" style={{ width: '38%', height: 11, marginBottom: 8 }} />
                    <div className="qls-shimmer-box" style={{ width: '62%', height: 17, marginBottom: 8 }} />
                    <div className="qls-shimmer-box" style={{ width: '48%', height: 13 }} />
                  </div>
                  <div className="qls-shimmer-box" style={{ width: 84, height: 24, borderRadius: 999 }} />
                </div>

                <div className="qls-skeleton-counters">
                  <div className="qls-shimmer-box" style={{ height: 54, borderRadius: 10 }} />
                  <div className="qls-shimmer-box" style={{ height: 54, borderRadius: 10 }} />
                  <div className="qls-shimmer-box" style={{ height: 54, borderRadius: 10 }} />
                  <div className="qls-shimmer-box" style={{ height: 54, borderRadius: 10 }} />
                </div>

                <div className="qls-skeleton-actions">
                  <div className="qls-shimmer-box" style={{ flex: 1, height: 38, borderRadius: 9 }} />
                  <div className="qls-shimmer-box" style={{ width: 88, height: 38, borderRadius: 9 }} />
                </div>
              </div>
              <div className="qls-skeleton-hint">
                <span className="qls-pulse-dot" />
                <span>লাইভ চেম্বার সার্ভার থেকে তথ্য সংগ্রহ করা হচ্ছে...</span>
              </div>
            </div>
          )}

          {!loading && searched && sortedResults.length === 0 && (
            <div className="qls-empty-state">
              <div className="qls-empty-icon-box">
                <IconActivity size={32} color="#0EA5E9" />
              </div>
              <h4>কোনো সক্রিয় সিরিয়াল নেই</h4>
              <p>এই মোবাইল নম্বর বা অ্যাপয়েন্টমেন্ট আইডিতে আজকের বা আসন্ন কোনো সক্রিয় সিরিয়াল পাওয়া যায়নি। আপনি কি নতুন কোনো ডাক্তারের সিরিয়াল বুক করতে চান?</p>
              <button
                type="button"
                className="qls-book-cta-btn"
                onClick={() => {
                  onClose()
                  navigate('/quick-appointment')
                }}
              >
                <span>নতুন সিরিয়াল বুক করুন</span>
                <IconArrowRight size={16} />
              </button>
            </div>
          )}

          {!loading && sortedResults.length > 0 && (
            <div className="qls-appointments-list">
              {sortedResults.length > 1 && (
                <div className="qls-multi-count-pill">
                  <IconCalendarEvent size={15} />
                  <span>আপনার মোট <strong>{toBn(sortedResults.length)}টি</strong> সিরিয়াল পাওয়া গেছে:</span>
                </div>
              )}

              {sortedResults.map((item, idx) => {
                const isToday = Boolean(item.is_today)
                const startTimeStr = formatTime12h(item.appointment_time || item.chamber_start_time)
                const rawChamber = (item.chamber_name || '').trim()
                const rawHospital = (item.hospital_name || '').trim()
                const isGenericChamber = !rawChamber || rawChamber === 'চেম্বার' || rawChamber.toLowerCase() === 'chamber'
                const chamberLabel = rawHospital
                  ? (isGenericChamber || rawChamber.toLowerCase() === rawHospital.toLowerCase()
                      ? rawHospital
                      : `${rawChamber}, ${rawHospital}`)
                  : (rawChamber || 'চেম্বার')
                const roomNo = item.room_number || item.chamber_room || item.chamber?.room_number || ''
                const mySerial = Number(item.serial_number || 0)
                const currentServing = item.current_serving !== null && item.current_serving !== undefined && Number(item.current_serving) > 0
                  ? Number(item.current_serving)
                  : null
                const qStatus = String(item.queue_status || '').toLowerCase()
                const isNoShow = qStatus === 'no_show'
                const isCompleted = qStatus === 'completed'
                const isCancelled = qStatus === 'cancelled'
                const isServingNow = !isNoShow && !isCompleted && !isCancelled && (qStatus === 'serving' || (currentServing !== null && currentServing === mySerial))
                const isNextInLine = !isNoShow && !isCompleted && !isCancelled && !isServingNow && currentServing !== null && mySerial === currentServing + 1
                const isOnBreak = Boolean(item.is_on_break)
                const patientsAheadVal = (isServingNow || isNoShow || isCompleted)
                  ? 0
                  : (item.patients_ahead !== null && item.patients_ahead !== undefined
                      ? Number(item.patients_ahead)
                      : Math.max(0, currentServing ? mySerial - currentServing - 1 : mySerial - 1))

                const dynamicWait = isToday ? calculateDynamicWaitTime({
                  patientsAhead: patientsAheadVal,
                  slotDurationMinutes: Number(item.slot_duration_minutes || 10),
                  isOnBreak,
                  breakResumeTime: item.break_resume_time || null,
                  isServingNow,
                  isNextInLine,
                  isNoShow,
                  currentServing,
                  bookingTimeRaw: item.appointment_time || null,
                  chamberStartTimeRaw: item.chamber_start_time || null,
                }) : null

                let statusBadgeText = 'অপেক্ষমাণ'
                let statusBadgeClass = 'is-waiting'
                if (isNoShow) {
                  statusBadgeText = 'স্থগিত রয়েছে'
                  statusBadgeClass = 'is-noshow'
                } else if (isServingNow) {
                  statusBadgeText = 'ডাকা হয়েছে'
                  statusBadgeClass = 'is-serving'
                } else if (isOnBreak) {
                  statusBadgeText = item.break_reason || 'বিরতিতে আছেন'
                  statusBadgeClass = 'is-noshow'
                } else if (isNextInLine) {
                  statusBadgeText = 'প্রস্তুত থাকুন'
                  statusBadgeClass = 'is-next'
                } else if (dynamicWait && !dynamicWait.isChamberActive) {
                  statusBadgeText = 'শুরুর অপেক্ষায়'
                  statusBadgeClass = 'is-waiting'
                }

                return (
                  <div
                    key={item.id || idx}
                    className={`qls-appointment-card ${isToday ? 'is-today-card' : 'is-upcoming-card'}`}
                  >
                    {/* Floating Status Badge on Top-Right Card Border */}
                    {isToday ? (
                      <div className="qls-today-badge">
                        <span className="qls-pulse-dot" />
                        <span>আজকের সেশন</span>
                      </div>
                    ) : (
                      <div className="qls-upcoming-badge">
                        <IconCalendar size={12} />
                        <span>আসন্ন সিরিয়াল</span>
                      </div>
                    )}

                    {/* Doctor & Chamber Header */}
                    <div className="qls-card-top">
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="qls-doc-specialty">{item.doctor_specialty || 'বিশেষজ্ঞ'}</div>
                        <h4 className="qls-doc-name">{item.doctor_name}</h4>
                        <div className="qls-chamber-row">
                          <div className="qls-chamber-name" title={chamberLabel}>
                            <IconBuildingHospital size={14} className="qls-chamber-icon" />
                            <span className="qls-chamber-text">{chamberLabel}</span>
                          </div>
                          {roomNo ? (
                            <span className="qls-room-inline-pill">
                              রুম নং: {toBn(roomNo)}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {isToday ? (
                      /* ── CASE 1: TODAY'S APPOINTMENT (REAL-TIME QUEUE) ── */
                      <>
                        {/* Session Status / Break / Starting Time Banner */}
                        <div className={`qls-session-time-banner ${isOnBreak ? 'is-break-banner' : isNoShow ? 'is-noshow-banner' : ''}`}>
                          {isOnBreak ? (
                            <>
                              <IconCoffee size={14} className="qls-break-icon" />
                              <span>
                                {`${item.break_reason || 'সাময়িক বিরতি'} চলছে (+${toBn(dynamicWait?.remainingBreakMinutes || 10)} মিনিট যুক্ত হয়েছে)`}
                              </span>
                            </>
                          ) : isNoShow ? (
                            <>
                              <IconAlertCircle size={14} className="qls-noshow-icon" />
                              <span>অনুপস্থিত চিহ্নিত — রিসেপশনে যোগাযোগ করুন</span>
                            </>
                          ) : (
                            <>
                              <IconClock size={14} className="qls-time-icon" />
                              <span>
                                {item.current_serving
                                  ? `চেম্বার লাইভ চলছে • আপনার সিরিয়াল ${toBn(String(item.serial_number).padStart(2, '0'))}`
                                  : startTimeStr
                                    ? `চেম্বার শুরুর নির্ধারিত সময়: ${startTimeStr}`
                                    : 'চেম্বার আজ নির্ধারিত সময়ে শুরু হবে'}
                              </span>
                            </>
                          )}
                        </div>

                        {/* 1-Row Compact 4-Card Soft Stat Strip */}
                        <div className="qls-stat-grid">
                          {/* Card 1: Current Serving */}
                          <div className="qls-stat-card is-current-card">
                            <span className="qls-stat-label">বর্তমান</span>
                            <span className={`qls-stat-value ${currentServing ? '' : 'is-muted'}`}>
                              {currentServing ? toBn(String(currentServing).padStart(2, '0')) : '—'}
                            </span>
                          </div>

                          {/* Card 2: Your Serial */}
                          <div className={`qls-stat-card ${isNoShow ? 'is-noshow-card' : 'is-your-card'}`}>
                            <span className="qls-stat-label">আপনার</span>
                            <span className="qls-stat-value">
                              {mySerial > 0 ? toBn(String(mySerial).padStart(2, '0')) : '—'}
                            </span>
                          </div>

                          {/* Card 3: Patients Ahead */}
                          <div className="qls-stat-card is-ahead-card">
                            <span className="qls-stat-label">অপেক্ষমাণ</span>
                            <span className="qls-stat-value">
                              {toBn(patientsAheadVal)} জন
                            </span>
                          </div>

                          {/* Card 4: Dynamic Wait Time */}
                          <div className={`qls-stat-card ${isNoShow ? 'is-noshow-card' : isServingNow ? 'is-your-card' : (isNextInLine && !isOnBreak) ? 'is-next-card' : 'is-wait-card'}`}>
                            <span className="qls-stat-label">
                              {isNoShow || isServingNow ? 'অবস্থা' : 'আনুমানিক'}
                            </span>
                            <span className="qls-stat-value qls-stat-wait-val">
                              {isNoShow
                                ? 'অনুপস্থিত'
                                : (isServingNow
                                    ? 'প্রবেশ করুন'
                                    : (isNextInLine && !isOnBreak
                                        ? 'প্রস্তুত থাকুন'
                                        : (dynamicWait?.highWaitText || '—')))}
                            </span>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="qls-card-actions">
                          {item.display_token ? (
                            <button
                              type="button"
                              className="qls-tv-btn"
                              onClick={() => {
                                onClose()
                                navigate(`/display/${item.display_token}`)
                              }}
                            >
                              <IconDeviceTv size={15} />
                              <span>লাইভ ডিসপ্লে দেখুন</span>
                            </button>
                          ) : null}

                          {(item.public_id || item.id) ? (
                            <button
                              type="button"
                              className="qls-ticket-btn"
                              onClick={() => {
                                onClose()
                                navigate(`/appointment-ticket/${item.public_id || item.id}`)
                              }}
                            >
                              <IconReportMedical size={15} />
                              <span>ফুল টিকিট</span>
                            </button>
                          ) : (
                            <div style={{ fontSize: 11.5, color: '#64748B', width: '100%', textAlign: 'center', padding: '4px 0' }}>
                              পূর্ণাঙ্গ টিকিট ও চেম্বার বিস্তারিত দেখতে লগইন করুন অথবা বুকিং আইডি (যেমন: AP-XXXXXX) ব্যবহার করুন।
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      /* ── CASE 2: UPCOMING APPOINTMENT ON FUTURE DATE ── */
                      <>
                        <div className="qls-upcoming-box">
                          <div className="qls-upcoming-grid">
                            <div className="qls-upcoming-field">
                              <span className="qls-field-label">
                                <IconCalendar size={13} />
                                তারিখ
                              </span>
                              <span className="qls-field-value qls-date-highlight">
                                {formatBanglaDate(item.appointment_date)}
                              </span>
                            </div>

                            <div className="qls-upcoming-field">
                              <span className="qls-field-label">
                                <IconClock size={13} />
                                নির্ধারিত সময়
                              </span>
                              <span className="qls-field-value">
                                {startTimeStr || 'শিডিউল অনুযায়ী'}
                              </span>
                            </div>
                          </div>

                          <div className="qls-upcoming-footer-row">
                            <div className="qls-upcoming-serial-pill">
                              <span>আপনার সিরিয়াল নম্বর:</span>
                              <strong>#{toBn(item.serial_number) || '—'}</strong>
                            </div>
                            {item.room_number ? (
                              <div className="qls-room-pill">
                                <span>রুম নং:</span>
                                <strong>{toBn(item.room_number)}</strong>
                              </div>
                            ) : null}
                          </div>
                        </div>

                        <div className="qls-upcoming-hint">
                          <IconInfoCircle size={14} className="flex-shrink-0" />
                          <span>অ্যাপয়েন্টমেন্টের দিন এই নম্বরে লাইভ সিরিয়াল মনিটরিং চালু হবে।</span>
                        </div>

                        <div className="qls-card-actions">
                          {(item.public_id || item.id) ? (
                            <button
                              type="button"
                              className="qls-details-primary-btn"
                              onClick={() => {
                                onClose()
                                navigate(`/appointment-ticket/${item.public_id || item.id}`)
                              }}
                            >
                              <IconReportMedical size={16} />
                              <span>বিস্তারিত অ্যাপয়েন্টমেন্ট দেখুন</span>
                              <IconArrowRight size={15} />
                            </button>
                          ) : (
                            <div style={{ fontSize: 11.5, color: '#64748B', width: '100%', textAlign: 'center', padding: '4px 0' }}>
                              পূর্ণাঙ্গ টিকিট ও চেম্বার বিস্তারিত দেখতে লগইন করুন অথবা বুকিং আইডি (যেমন: AP-XXXXXX) ব্যবহার করুন।
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer Helpline Note */}
        <div className="qls-modal-footer">
          <IconHeadset size={15} />
          <span>প্রয়োজনে সরাসরি সহায়তা পেতে কল করুন: <strong>09613868438</strong></span>
        </div>
      </div>

      <QlsModalStyles />
    </div>,
    document.body
  )
}

const QlsModalStyles = React.memo(function QlsModalStyles() {
  return (
    <style>{`
        .qls-modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: rgba(15, 23, 42, 0.55);
          z-index: 999999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          animation: qlsOverlayFade 0.24s ease-out;
        }

        @keyframes qlsOverlayFade {
          from { background-color: rgba(15, 23, 42, 0); }
          to { background-color: rgba(15, 23, 42, 0.55); }
        }

        .qls-modal-content {
          background: #FFFFFF;
          border-radius: 20px;
          width: 100%;
          max-width: 480px;
          max-height: 90vh;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          box-shadow: 0 20px 45px rgba(15, 23, 42, 0.28);
          animation: qlsModalSlideUp 0.28s cubic-bezier(0.16, 1, 0.3, 1);
          font-family: 'Hind Siliguri', sans-serif;
        }

        @keyframes qlsModalSlideUp {
          from { transform: translateY(20px) scale(0.97); opacity: 0; }
          to { transform: translateY(0) scale(1); opacity: 1; }
        }

        .qls-drag-zone {
          display: none;
        }

        .qls-drag-indicator {
          display: none;
        }

        .qls-modal-header {
          padding: 12px 16px 10px 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #F1F5F9;
          background: #FFFFFF;
        }

        .qls-header-title-box {
          flex: 1;
          min-width: 0;
        }

        .qls-title-row {
          display: flex;
          align-items: center;
          gap: 7px;
        }

        .qls-live-pill-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          background: #E0F2FE;
          color: #0284C7;
          font-size: 10.5px;
          font-weight: 700;
          padding: 2px 7px;
          border-radius: 999px;
          border: 1px solid #BAE6FD;
          flex-shrink: 0;
          line-height: 1.25;
        }

        .qls-pulse-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #0284C7;
          box-shadow: 0 0 6px #0284C7;
          animation: qlsPulseDot 1.4s infinite ease-in-out;
        }

        @keyframes qlsPulseDot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.35; transform: scale(0.75); }
        }

        .qls-title {
          font-size: 16.5px;
          font-weight: 800;
          color: #0F172A;
          margin: 0;
          line-height: 1.25;
          white-space: nowrap;
        }

        .qls-subtitle {
          font-size: 11.5px;
          color: #64748B;
          margin: 3px 0 0 0;
          line-height: 1.3;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .qls-close-btn {
          background: #F1F5F9;
          border: none;
          width: 30px;
          height: 30px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #64748B;
          cursor: pointer;
          transition: all 0.18s;
          flex-shrink: 0;
          margin-left: 10px;
        }

        .qls-close-btn:hover {
          background: #E2E8F0;
          color: #0F172A;
        }

        .qls-search-form {
          padding: 12px 18px;
          background: #F8FAFC;
          border-bottom: 1px solid #F1F5F9;
          display: flex;
          gap: 8px;
          align-items: center;
        }

        .qls-input-wrap {
          position: relative;
          flex: 1;
          display: flex;
          align-items: center;
        }

        .qls-input-icon {
          position: absolute;
          left: 11px;
          color: #0284C7;
          pointer-events: none;
        }

        .qls-input {
          width: 100%;
          height: 42px;
          padding: 0 30px 0 36px;
          border: 1.5px solid #CBD5E1;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 700;
          color: #0F172A;
          outline: none;
          background: #FFFFFF;
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        .qls-input::placeholder {
          font-size: 12.5px;
          font-weight: 500;
          color: #94A3B8;
          letter-spacing: 0;
        }

        .qls-input:focus {
          border-color: #0284C7;
          box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.16);
        }

        .qls-clear-input {
          position: absolute;
          right: 8px;
          background: none;
          border: none;
          color: #94A3B8;
          cursor: pointer;
          padding: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .qls-clear-input:hover {
          color: #E11D48;
        }

        .qls-submit-btn {
          height: 42px;
          padding: 0 16px;
          background: linear-gradient(135deg, #0284C7 0%, #0369A1 100%);
          color: #FFFFFF;
          border: none;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          white-space: nowrap;
          box-shadow: 0 3px 10px rgba(2, 132, 199, 0.3);
          transition: transform 0.18s, box-shadow 0.18s;
        }

        .qls-submit-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          box-shadow: none;
        }

        .qls-submit-btn:not(:disabled):hover {
          transform: translateY(-1px);
          box-shadow: 0 5px 14px rgba(2, 132, 199, 0.4);
        }

        .qls-error-box {
          margin: 10px 18px 0 18px;
          padding: 8px 12px;
          background: #FEF2F2;
          border: 1px solid #FECACA;
          border-radius: 8px;
          color: #DC2626;
          font-size: 12px;
          font-weight: 600;
        }

        .qls-results-container {
          flex: 1;
          overflow-y: auto;
          -webkit-overflow-scrolling: touch;
          overscroll-behavior-y: contain;
          padding: 14px 18px;
          min-height: 160px;
          max-height: 420px;
        }

        /* ── Skeleton Shimmer Loader (Option 2) ── */
        .qls-shimmer-box {
          background: linear-gradient(90deg, #F1F5F9 0%, #E2E8F0 50%, #F1F5F9 100%);
          background-size: 200% 100%;
          animation: qlsShimmerAnim 1.4s infinite linear;
          border-radius: 6px;
        }

        @keyframes qlsShimmerAnim {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }

        .qls-skeleton-container {
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding-top: 4px;
          animation: qlsFadeIn 0.2s ease-out;
        }

        @keyframes qlsFadeIn {
          from { opacity: 0; transform: translateY(3px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .qls-skeleton-card {
          background: #FFFFFF;
          border: 1.5px solid #E2E8F0;
          border-radius: 14px;
          padding: 14px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
        }

        .qls-skeleton-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 14px;
          gap: 10px;
        }

        .qls-skeleton-counters {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 6px;
          margin-bottom: 12px;
        }

        .qls-skeleton-actions {
          display: flex;
          gap: 8px;
        }

        .qls-skeleton-hint {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          font-size: 11.5px;
          color: #64748B;
          padding: 2px 0 6px 0;
        }

        .qls-empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 24px 16px;
          text-align: center;
        }

        .qls-empty-icon-box {
          width: 52px;
          height: 52px;
          border-radius: 50%;
          background: #E0F2FE;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 10px;
        }

        .qls-empty-state h4 {
          font-size: 15px;
          font-weight: 800;
          color: #1E293B;
          margin: 0 0 6px 0;
        }

        .qls-empty-state p {
          font-size: 12px;
          color: #64748B;
          max-width: 290px;
          margin: 0 0 14px 0;
          line-height: 1.5;
        }

        .qls-book-cta-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 16px;
          background: #00B875;
          color: #FFFFFF;
          border: none;
          border-radius: 999px;
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 2px 8px rgba(0, 184, 117, 0.28);
        }

        .qls-multi-count-pill {
          display: flex;
          align-items: center;
          gap: 6px;
          background: #F1F5F9;
          border: 1px solid #E2E8F0;
          padding: 6px 11px;
          border-radius: 8px;
          font-size: 12px;
          color: #334155;
          margin-bottom: 11px;
        }

        .qls-appointments-list {
          display: flex;
          flex-direction: column;
          gap: 18px;
          padding-top: 8px;
        }

        .qls-appointment-card {
          position: relative;
          background: #FFFFFF;
          border: 1.5px solid #E2E8F0;
          border-radius: 14px;
          padding: 15px 14px 13px 14px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        .qls-appointment-card.is-today-card {
          border-color: #BAE6FD;
          background: linear-gradient(180deg, #F8FAFC 0%, #FFFFFF 100%);
        }

        .qls-appointment-card.is-upcoming-card {
          border-color: #E2E8F0;
          background: #FFFFFF;
        }

        .qls-card-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 8px;
          margin-bottom: 10px;
        }

        .qls-doc-specialty {
          font-size: 11px;
          font-weight: 700;
          color: #0284C7;
          text-transform: uppercase;
          letter-spacing: 0.03em;
        }

        .qls-doc-name {
          font-size: 14.5px;
          font-weight: 800;
          color: #0F172A;
          margin: 2px 0 3px 0;
        }

        .qls-chamber-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          min-width: 0;
        }

        .qls-chamber-name {
          font-size: 12px;
          color: #64748B;
          display: flex;
          align-items: center;
          gap: 4px;
          min-width: 0;
          flex: 1;
        }

        .qls-chamber-icon {
          flex-shrink: 0;
          color: #64748B;
        }

        .qls-chamber-text {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          display: block;
          min-width: 0;
        }

        .qls-room-inline-pill {
          flex-shrink: 0;
          white-space: nowrap;
          background: #F1F5F9;
          color: #0F172A;
          border: 1px solid #CBD5E1;
          border-radius: 6px;
          padding: 1.5px 7px;
          font-size: 11px;
          font-weight: 700;
          line-height: 1.4;
        }

        .qls-today-badge {
          position: absolute;
          top: -11px;
          right: 14px;
          z-index: 2;
          background: #059669;
          color: #FFFFFF;
          font-size: 10.5px;
          font-weight: 700;
          padding: 2.5px 10px;
          border-radius: 999px;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          white-space: nowrap;
          border: 1.5px solid #FFFFFF;
          box-shadow: 0 2px 6px rgba(5, 150, 105, 0.28);
        }

        .qls-today-badge .qls-pulse-dot {
          background: #FFFFFF;
          box-shadow: 0 0 6px rgba(255, 255, 255, 0.9);
        }

        .qls-upcoming-badge {
          position: absolute;
          top: -11px;
          right: 14px;
          z-index: 2;
          background: #D97706;
          color: #FFFFFF;
          font-size: 10.5px;
          font-weight: 700;
          padding: 2.5px 10px;
          border-radius: 999px;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          white-space: nowrap;
          border: 1.5px solid #FFFFFF;
          box-shadow: 0 2px 6px rgba(217, 119, 6, 0.28);
        }

        .qls-session-time-banner {
          display: flex;
          align-items: center;
          gap: 6px;
          background: #E0F2FE;
          border: 1px solid #BAE6FD;
          border-radius: 8px;
          padding: 6px 10px;
          font-size: 11.5px;
          font-weight: 700;
          color: #0369A1;
          margin-bottom: 10px;
        }

        .qls-time-icon {
          color: #0284C7;
          flex-shrink: 0;
        }

        .qls-session-time-banner.is-break-banner {
          background: #FFFBEB;
          border-color: #FDE68A;
          color: #B45309;
        }

        .qls-break-icon {
          color: #D97706;
          flex-shrink: 0;
        }

        .qls-session-time-banner.is-noshow-banner {
          background: #FEF2F2;
          border-color: #FECACA;
          color: #B91C1C;
        }

        .qls-noshow-icon {
          color: #DC2626;
          flex-shrink: 0;
        }

        .qls-stat-grid {
          display: grid;
          grid-template-columns: 0.88fr 0.88fr 0.92fr 1.32fr;
          gap: 6px;
          margin-bottom: 11px;
        }

        .qls-stat-card {
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 10px;
          padding: 7px 3px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          min-height: 52px;
          min-width: 0;
          box-sizing: border-box;
        }

        .qls-stat-card.is-current-card {
          background: #F0F9FF;
          border-color: #BAE6FD;
        }

        .qls-stat-card.is-your-card {
          background: #ECFDF5;
          border-color: #A7F3D0;
        }

        .qls-stat-card.is-ahead-card {
          background: #FFFBEB;
          border-color: #FDE68A;
        }

        .qls-stat-card.is-wait-card {
          background: #EEF2FF;
          border-color: #C7D2FE;
        }

        .qls-stat-card.is-noshow-card {
          background: #FEF2F2;
          border-color: #FECACA;
        }

        .qls-stat-card.is-next-card {
          background: #FFFBEB;
          border-color: #FCD34D;
        }

        .qls-stat-label {
          font-size: 9.5px;
          font-weight: 700;
          color: #64748B;
          white-space: nowrap;
          line-height: 1.2;
        }

        .qls-stat-card.is-current-card .qls-stat-label {
          color: #0369A1;
        }

        .qls-stat-card.is-your-card .qls-stat-label {
          color: #047857;
        }

        .qls-stat-card.is-ahead-card .qls-stat-label {
          color: #B45309;
        }

        .qls-stat-card.is-wait-card .qls-stat-label {
          color: #4338CA;
        }

        .qls-stat-card.is-noshow-card .qls-stat-label {
          color: #DC2626;
        }

        .qls-stat-card.is-next-card .qls-stat-label {
          color: #B45309;
        }

        .qls-stat-value {
          font-size: 14px;
          font-weight: 900;
          color: #0F172A;
          margin-top: 3px;
          line-height: 1.15;
          letter-spacing: -0.2px;
          white-space: nowrap;
        }

        .qls-stat-value.is-muted {
          color: #94A3B8;
        }

        .qls-stat-card.is-current-card .qls-stat-value:not(.is-muted) {
          color: #0369A1;
        }

        .qls-stat-card.is-your-card .qls-stat-value {
          color: #065F46;
        }

        .qls-stat-card.is-ahead-card .qls-stat-value {
          color: #92400E;
        }

        .qls-stat-card.is-wait-card .qls-stat-value {
          color: #3730A3;
        }

        .qls-stat-card.is-noshow-card .qls-stat-value {
          color: #991B1B;
        }

        .qls-stat-card.is-next-card .qls-stat-value {
          color: #B45309;
        }

        .qls-stat-wait-val {
          font-size: 11px;
          font-weight: 800;
        }

        /* ── Upcoming Appointment Card Specifics ── */
        .qls-upcoming-box {
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 10px;
          padding: 10px 12px;
          margin-bottom: 9px;
        }

        .qls-upcoming-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          margin-bottom: 8px;
        }

        .qls-upcoming-field {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .qls-field-label {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 10.5px;
          font-weight: 700;
          color: #64748B;
        }

        .qls-field-value {
          font-size: 12.5px;
          font-weight: 700;
          color: #1E293B;
          line-height: 1.35;
        }

        .qls-date-highlight {
          color: #0F172A;
        }

        .qls-upcoming-footer-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          padding-top: 8px;
          border-top: 1px dashed #E2E8F0;
        }

        .qls-upcoming-serial-pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          background: #EFF6FF;
          border: 1px solid #DBEAFE;
          border-radius: 6px;
          padding: 3px 8px;
          font-size: 11.5px;
          color: #1D4ED8;
        }

        .qls-upcoming-serial-pill strong {
          font-size: 12.5px;
          font-weight: 800;
        }

        .qls-room-pill {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          background: #F1F5F9;
          border: 1px solid #E2E8F0;
          border-radius: 6px;
          padding: 3px 8px;
          font-size: 11px;
          color: #475569;
        }

        .qls-upcoming-hint {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 11px;
          color: #64748B;
          margin-bottom: 11px;
          line-height: 1.4;
        }

        .qls-details-primary-btn {
          width: 100%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 9px 14px;
          background: linear-gradient(135deg, #0284C7 0%, #0369A1 100%);
          color: #FFFFFF;
          border: none;
          border-radius: 10px;
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 3px 10px rgba(2, 132, 199, 0.28);
          transition: transform 0.15s, box-shadow 0.15s;
        }

        .qls-details-primary-btn:hover {
          box-shadow: 0 5px 14px rgba(2, 132, 199, 0.38);
        }

        .qls-details-primary-btn:active {
          transform: scale(0.98);
        }

        .qls-card-actions {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .qls-tv-btn {
          flex: 1;
          min-width: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          padding: 9px 10px;
          background: linear-gradient(135deg, #0284C7 0%, #0369A1 100%);
          color: #FFFFFF;
          border: none;
          border-radius: 9px;
          font-size: 12px;
          font-weight: 700;
          white-space: nowrap;
          cursor: pointer;
          transition: transform 0.15s;
        }

        .qls-tv-btn:active {
          transform: scale(0.97);
        }

        .qls-ticket-btn {
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          padding: 9px 11px;
          background: #F1F5F9;
          color: #334155;
          border: 1px solid #CBD5E1;
          border-radius: 9px;
          font-size: 12px;
          font-weight: 700;
          white-space: nowrap;
          cursor: pointer;
        }

        .qls-modal-footer {
          padding: 10px 16px;
          background: #F8FAFC;
          border-top: 1px solid #F1F5F9;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          font-size: 11.5px;
          color: #64748B;
          text-align: center;
        }

        @media (max-width: 576px) {
          .qls-modal-overlay {
            align-items: flex-end;
            padding: 0;
            overscroll-behavior: none;
            touch-action: none;
          }
          .qls-modal-content {
            border-radius: 22px 22px 0 0;
            height: 70dvh;
            max-height: 70dvh;
            overscroll-behavior: contain;
            will-change: transform, height;
            transition: height 0.3s cubic-bezier(0.22, 1, 0.36, 1), max-height 0.3s cubic-bezier(0.22, 1, 0.36, 1), transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
            animation: qlsBottomSheetSlide 0.28s cubic-bezier(0.16, 1, 0.3, 1);
          }
          .qls-modal-content.is-expanded {
            height: 92dvh;
            max-height: 92dvh;
          }
          @keyframes qlsBottomSheetSlide {
            from { transform: translateY(100%); }
            to { transform: translateY(0); }
          }
          .qls-modal-header {
            padding: 4px 14px 8px 14px;
            touch-action: none;
            user-select: none;
            -webkit-user-select: none;
            cursor: grab;
          }
          .qls-close-btn {
            touch-action: manipulation;
          }
          .qls-drag-zone {
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 10px 0 6px 0;
            cursor: grab;
            touch-action: none;
            user-select: none;
            -webkit-user-select: none;
            flex-shrink: 0;
          }
          .qls-drag-indicator {
            display: block;
            width: 38px;
            height: 4px;
            background: #CBD5E1;
            border-radius: 999px;
            margin: 0;
          }

          /* Mobile Search Input & Button Compact Layout */
          .qls-search-form {
            padding: 8px 14px;
            gap: 7px;
            touch-action: pan-x;
          }
          .qls-input {
            height: 38px;
            padding: 0 26px 0 32px;
            font-size: 13.5px;
          }
          .qls-input-icon {
            left: 9px;
          }
          .qls-input::placeholder {
            font-size: 12px;
            font-weight: 500;
          }
          .qls-submit-btn {
            height: 38px;
            padding: 0 12px;
            font-size: 12px;
            gap: 5px;
          }
          .qls-results-container {
            max-height: none;
            padding: 10px 14px;
            touch-action: pan-y;
            overscroll-behavior-y: contain;
          }
          .qls-footer {
            touch-action: none;
          }
        }
      `}</style>
  )
})
