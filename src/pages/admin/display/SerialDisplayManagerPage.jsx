import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { toast } from 'react-hot-toast'
import { useAuth } from '../../../context/AuthContext'
import { useDialog } from '../../../hooks/useDialog'
import { DIALOG_MESSAGES, DIALOG_BUTTONS } from '../../../utils/dialogMessages'
import { getHospitals, getMyHospitalProfile, getHospitalLookup, getDoctors, getChambers } from '../../../api/adminApi'
import { 
  getHospitalLiveQueue, 
  getLiveQueue, 
  callNextPatient, 
  completeConsultation, 
  markNoShow, 
  recallNoShow, 
  regenerateChamberToken,
  setChamberBreak
} from '../../../api/appointmentApi'
import { soundService } from '../../../utils/soundUtils'
import { subscribeToPublicChamber, onConnectionStateChange, isWebSocketConnected } from '../../../utils/echoService'
import { queryClient } from '../../../lib/queryClient'
import { queryKeys } from '../../../lib/queryKeys'
import { AdminContentSkeleton } from '../../../components/common/Skeletons'
import { 
  Tv, 
  Volume2, 
  VolumeX, 
  Play, 
  CheckCircle2, 
  UserX, 
  RotateCcw, 
  RefreshCw, 
  Calendar, 
  ExternalLink, 
  Copy, 
  QrCode, 
  Building2, 
  Stethoscope, 
  Clock, 
  Users, 
  Sparkles,
  ArrowRight,
  Maximize2,
  Phone,
  Radio,
  CheckCircle,
  AlertCircle,
  CalendarCheck,
  Award,
  Coffee,
  Pause,
  PlayCircle,
  X,
  MessageSquare,
  FileText,
  Edit2
} from 'lucide-react'

const enToBn = { '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪', '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯' }
const toBn = (str) => str !== null && str !== undefined ? String(str).replace(/\d/g, d => enToBn[d] || d) : ''
const formatSerial3 = (num) => {
  if (num === null || num === undefined) return '000'
  return String(num).padStart(3, '0')
}

const dayMapBn = {
  'Sunday': 'রবিবার',
  'Monday': 'সোমবার',
  'Tuesday': 'মঙ্গলবার',
  'Wednesday': 'বুধবার',
  'Thursday': 'বৃহস্পতিবার',
  'Friday': 'শুক্রবার',
  'Saturday': 'শনিবার'
}

const getDayNameBn = (dayNameEn) => {
  if (!dayNameEn) return ''
  return dayMapBn[dayNameEn] || dayNameEn
}

const formatTime12h = (timeStr) => {
  if (!timeStr) return ''
  try {
    const parts = timeStr.split(':')
    let hour = parseInt(parts[0], 10)
    const minute = parts[1] || '00'
    const ampm = hour >= 12 ? 'PM' : 'AM'
    hour = hour % 12 || 12
    const hourStr = hour < 10 ? `0${hour}` : `${hour}`
    return `${toBn(hourStr)}:${toBn(minute)} ${ampm}`
  } catch (e) {
    return timeStr
  }
}

const formatDateBn = (dateStr) => {
  if (!dateStr) return ''
  try {
    const d = new Date(dateStr + 'T00:00:00')
    const day = toBn(d.getDate())
    const monthsBn = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর']
    const month = monthsBn[d.getMonth()]
    const year = toBn(d.getFullYear())
    return `${day} ${month}, ${year}`
  } catch (e) {
    return dateStr
  }
}

const getLocalDateString = () => {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const getNextDateForDay = (targetDayName) => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const targetIndex = days.findIndex(d => d.toLowerCase() === (targetDayName || '').toLowerCase())
  if (targetIndex === -1) return getLocalDateString()
  
  const now = new Date()
  const currentDayIndex = now.getDay()
  let diff = targetIndex - currentDayIndex
  if (diff < 0) diff += 7
  const nextDate = new Date(now)
  nextDate.setDate(now.getDate() + diff)
  const year = nextDate.getFullYear()
  const month = String(nextDate.getMonth() + 1).padStart(2, '0')
  const day = String(nextDate.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const parseTimeToTodayDate = (timeStr) => {
  if (!timeStr) return null
  try {
    const clean = String(timeStr).trim()
    const isPm = /pm/i.test(clean)
    const isAm = /am/i.test(clean)
    const timeOnly = clean.replace(/\s*(am|pm)/i, '')
    const parts = timeOnly.split(':')
    if (parts.length < 2) return null
    let hour = parseInt(parts[0], 10)
    const minute = parseInt(parts[1], 10)
    if (isPm && hour < 12) hour += 12
    if (isAm && hour === 12) hour = 0
    const d = new Date()
    d.setHours(hour, minute, 0, 0)
    return d
  } catch (e) {
    return null
  }
}

const formatMinutesToBnDuration = (mins) => {
  if (mins < 60) {
    return `${toBn(mins)} মিনিট`
  }
  const hrs = Math.floor(mins / 60)
  const remMins = mins % 60
  if (remMins === 0) {
    return `${toBn(hrs)} ঘণ্টা`
  }
  return `${toBn(hrs)} ঘণ্টা ${toBn(remMins)} মিনিট`
}

const getPatientActualWaitBadge = (p, chamberStartTime) => {
  const now = new Date()
  let referenceDate = null

  if (p?.check_in_time) {
    try {
      const parsed = new Date(p.check_in_time)
      if (!isNaN(parsed.getTime())) {
        referenceDate = parsed
      }
    } catch (e) {}
  }

  if (!referenceDate && p?.appointment_time) {
    referenceDate = parseTimeToTodayDate(p.appointment_time)
  }

  if (!referenceDate && chamberStartTime) {
    referenceDate = parseTimeToTodayDate(chamberStartTime)
  }

  if (!referenceDate) return null

  const elapsedMinutes = Math.floor((now - referenceDate) / (1000 * 60))
  if (elapsedMinutes <= 0) {
    return {
      text: 'সময়মতো উপস্থিত',
      elapsedMinutes: 0,
      color: '#10B981',
      bg: 'rgba(16, 185, 129, 0.12)',
      border: 'rgba(16, 185, 129, 0.25)',
      isLate: false,
      severity: 'on_time'
    }
  }

  const durationStr = formatMinutesToBnDuration(elapsedMinutes)

  if (elapsedMinutes >= 60) {
    return {
      text: `${durationStr} ধরে অপেক্ষমাণ`,
      elapsedMinutes,
      color: '#EF4444',
      bg: 'rgba(239, 68, 68, 0.12)',
      border: 'rgba(239, 68, 68, 0.3)',
      isLate: true,
      severity: 'high'
    }
  } else if (elapsedMinutes >= 20) {
    return {
      text: `${durationStr} অপেক্ষমাণ`,
      elapsedMinutes,
      color: '#F59E0B',
      bg: 'rgba(245, 158, 11, 0.12)',
      border: 'rgba(245, 158, 11, 0.3)',
      isLate: true,
      severity: 'medium'
    }
  } else {
    return {
      text: `${durationStr} অপেক্ষা`,
      elapsedMinutes,
      color: '#64748B',
      bg: 'rgba(100, 116, 139, 0.1)',
      border: 'rgba(100, 116, 139, 0.2)',
      isLate: false,
      severity: 'low'
    }
  }
}

const getChamberScheduleDelay = (currentlyServing, waitingPatients, chamber) => {
  const now = new Date()
  let scheduledTimeStr = null

  if (currentlyServing?.appointment_time) {
    scheduledTimeStr = currentlyServing.appointment_time
  } else if (waitingPatients && waitingPatients.length > 0 && waitingPatients[0]?.appointment_time) {
    scheduledTimeStr = waitingPatients[0].appointment_time
  } else if (chamber?.start_time) {
    scheduledTimeStr = chamber.start_time
  }

  if (!scheduledTimeStr) return null

  const scheduledDate = parseTimeToTodayDate(scheduledTimeStr)
  if (!scheduledDate) return null

  const delayMins = Math.floor((now - scheduledDate) / (1000 * 60))
  if (delayMins > 10) {
    return {
      isDelayed: true,
      minutes: delayMins,
      badgeText: `সেশন ${formatMinutesToBnDuration(delayMins)} বিলম্বে চলছে`,
      color: delayMins >= 45 ? '#F87171' : '#FBBF24',
      bg: delayMins >= 45 ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)',
      border: delayMins >= 45 ? 'rgba(239, 68, 68, 0.4)' : 'rgba(245, 158, 11, 0.4)'
    }
  } else if (delayMins < -10) {
    return {
      isDelayed: false,
      minutes: delayMins,
      badgeText: 'শিডিউলের চেয়ে এগিয়ে চলছে',
      color: '#34D399',
      bg: 'rgba(16, 185, 129, 0.2)',
      border: 'rgba(16, 185, 129, 0.4)'
    }
  } else {
    return {
      isDelayed: false,
      minutes: 0,
      badgeText: 'শিডিউল অন-টাইম',
      color: '#34D399',
      bg: 'rgba(16, 185, 129, 0.2)',
      border: 'rgba(16, 185, 129, 0.4)'
    }
  }
}

export default function SerialDisplayManagerPage() {
  const navigate = useNavigate()
  const { user, isAdmin, isManager, isDoctor } = useAuth()
  const { confirm, showError } = useDialog()
  const isDoctorOnly = !isAdmin && !isManager && isDoctor

  // Selection states
  const [hospitals, setHospitals] = useState([])
  const [doctorChambersList, setDoctorChambersList] = useState([])
  const [selectedHospitalId, setSelectedHospitalId] = useState('')
  const [selectedChamberId, setSelectedChamberId] = useState('')
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateString())
  const [chamberFilterMode, setChamberFilterMode] = useState('today_only') // 'today_only' | 'all'
  const [viewMode, setViewMode] = useState('controller') // 'controller' | 'overview'

  // Data states
  const [hospitalQueueData, setHospitalQueueData] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [isManualRefreshing, setIsManualRefreshing] = useState(false)
  const hasInitializedSelectionRef = useRef(false)

  // Settings
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [showQrModal, setShowQrModal] = useState(false)
  const [qrModalData, setQrModalData] = useState({ title: '', url: '' })

  // Break / Pause notice modal states
  const [showBreakModal, setShowBreakModal] = useState(false)
  const [isClosingBreakModal, setIsClosingBreakModal] = useState(false)
  const [isDismissingBreakBanner, setIsDismissingBreakBanner] = useState(false)
  const [breakTargetChamber, setBreakTargetChamber] = useState(null)
  const [breakReason, setBreakReason] = useState('নামাজের বিরতি')
  const [breakResumeTime, setBreakResumeTime] = useState('১৫ মিনিট পর')
  const [breakCustomMessage, setBreakCustomMessage] = useState('')
  const [isSavingBreak, setIsSavingBreak] = useState(false)
  const [isEndingBreak, setIsEndingBreak] = useState(false)
  const [wsConnected, setWsConnected] = useState(() => isWebSocketConnected())

  const isMountedRef = useRef(true)
  const selectedChamberIdRef = useRef(selectedChamberId)
  selectedChamberIdRef.current = selectedChamberId
  const viewModeRef = useRef(viewMode)
  viewModeRef.current = viewMode
  const hospitalQueueDataRef = useRef(hospitalQueueData)
  hospitalQueueDataRef.current = hospitalQueueData
  const optimisticBreakLocksRef = useRef({})

  // Shield optimistic state against stale background polling / WebSocket races
  const applyOptimisticShield = (queues) => {
    if (!Array.isArray(queues)) return queues
    const locks = optimisticBreakLocksRef.current || {}
    const now = Date.now()

    return queues.map(dq => {
      const chId = String(dq.chamber?.id)
      const lock = locks[chId]
      if (lock && (now - lock.timestamp < 6000)) {
        return {
          ...dq,
          chamber: {
            ...dq.chamber,
            is_on_break: lock.is_on_break,
            break_reason: lock.is_on_break ? (lock.break_reason || dq.chamber?.break_reason) : null,
            break_message: lock.is_on_break ? (lock.break_message || dq.chamber?.break_message) : null,
            break_resume_time: lock.is_on_break ? (lock.break_resume_time || dq.chamber?.break_resume_time) : null
          }
        }
      }
      return dq
    })
  }

  useEffect(() => {
    isMountedRef.current = true
    const unsub = onConnectionStateChange((state) => {
      if (isMountedRef.current) {
        setWsConnected(state === 'connected')
      }
    })
    return () => {
      isMountedRef.current = false
      if (unsub) unsub()
    }
  }, [])

  // 1. Initial Data Fetch via TanStack Query: Hospitals & Chambers scoped to Role
  const roleScope = isDoctorOnly
    ? 'doctor'
    : (isManager || (!isAdmin && user?.registration_type === 'hospital'))
      ? 'hospital'
      : 'admin'

  const initLookupQuery = useQuery({
    queryKey: queryKeys.serialDisplay.list({ scope: 'init', role: roleScope, userId: user?.id || 'anon' }),
    queryFn: async () => {
      if (roleScope === 'doctor') {
        const chamberRes = await getChambers()
        const chambers = chamberRes.data?.data?.data || chamberRes.data?.data || chamberRes.data || []
        const hospMap = new Map()
        chambers.forEach(ch => {
          if (ch.hospital && ch.hospital.id) {
            hospMap.set(ch.hospital.id.toString(), ch.hospital)
          } else if (ch.hospital_id) {
            hospMap.set(ch.hospital_id.toString(), { id: ch.hospital_id, name: ch.hospital_name || 'হাসপাতাল চেম্বার' })
          } else {
            const pName = ch.chamber_name || ch.name || 'নিজস্ব চেম্বার'
            hospMap.set('personal', { id: 'personal', name: `${pName} (Personal Clinic)`, name_bn: pName })
          }
        })
        return {
          hospitals: Array.from(hospMap.values()),
          chambers,
        }
      }

      if (roleScope === 'hospital') {
        const myHospRes = await getMyHospitalProfile()
        const myHosp = myHospRes.data?.data ?? null
        return {
          hospitals: myHosp ? [myHosp] : [],
          chambers: [],
        }
      }

      const hospRes = await getHospitalLookup({ limit: 200 })
      const list = hospRes.data?.data || hospRes.data || []
      return {
        hospitals: Array.isArray(list) ? list : [],
        chambers: [],
      }
    },
    enabled: Boolean(user),
    staleTime: 2 * 60 * 1000,
  })

  useEffect(() => {
    const initPayload = initLookupQuery.data
    if (!initPayload) return

    setHospitals(initPayload.hospitals)
    if (roleScope === 'doctor') {
      setDoctorChambersList(initPayload.chambers)
    }

    if (!hasInitializedSelectionRef.current) {
      hasInitializedSelectionRef.current = true
      if (roleScope === 'doctor') {
        const chambers = initPayload.chambers
        const currentDayOfWeek = new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' })
        const todayChamber = chambers.find(ch => (ch.day || '').toLowerCase() === currentDayOfWeek.toLowerCase() && ch.is_active)
        setSelectedHospitalId('all')
        if (todayChamber) {
          setSelectedChamberId(todayChamber.id.toString())
        } else if (chambers[0]) {
          setSelectedChamberId(chambers[0].id.toString())
        }
      } else if (initPayload.hospitals.length > 0 && !selectedHospitalId) {
        setSelectedHospitalId(initPayload.hospitals[0].id.toString())
      }
    }
  }, [initLookupQuery.data, roleScope])

  // 2. Live Queue Query via TanStack Query (staleTime: 0 for real-time queue accuracy)
  const queueQuery = useQuery({
    queryKey: queryKeys.serialDisplay.list({
      scope: 'queue',
      hospitalId: selectedHospitalId,
      date: selectedDate,
      role: roleScope,
      hospitalCount: hospitals.length,
      chamberCount: doctorChambersList.length,
    }),
    queryFn: async () => {
      if (!selectedHospitalId) return null

      if (selectedHospitalId === 'all') {
        const targetHospitals = hospitals.filter(h => h.id && h.id !== 'all' && h.id !== 'personal')
        let allDoctorQueues = []
        let totalChambers = 0
        let activeSessions = 0
        let totalWaiting = 0
        let totalCompleted = 0
        let totalBooked = 0
        let hadAnySuccess = false
        let hadAnyFailure = false

        if (targetHospitals.length > 0) {
          const results = await Promise.all(
            targetHospitals.map(h =>
              getHospitalLiveQueue(h.id, selectedDate)
                .then(res => {
                  hadAnySuccess = true
                  return res
                })
                .catch(() => {
                  hadAnyFailure = true
                  return null
                })
            )
          )

          results.forEach(res => {
            if (res && res.data) {
              const hData = res.data?.data || res.data
              const queues = hData?.doctor_queues || []
              allDoctorQueues = allDoctorQueues.concat(queues)
              const summ = hData?.summary || {}
              totalChambers += summ.total_chambers || queues.length || 0
              activeSessions += summ.active_sessions || (queues.filter(q => q.currently_serving).length) || 0
              totalWaiting += summ.total_waiting || 0
              totalCompleted += summ.total_completed || 0
              totalBooked += summ.total_booked || 0
            }
          })
        }

        if (isDoctorOnly) {
          const personalChambers = doctorChambersList.filter(ch => !ch.hospital_id && ch.is_active)
          const docId = user?.doctor?.id || (doctorChambersList[0]?.doctor_id)
          if (docId && personalChambers.length > 0) {
            const pResults = await Promise.all(
              personalChambers.map(ch =>
                getLiveQueue(docId, ch.id, selectedDate)
                  .then(res => {
                    hadAnySuccess = true
                    return res
                  })
                  .catch(() => {
                    hadAnyFailure = true
                    return null
                  })
              )
            )
            pResults.forEach(res => {
              if (res && res.data) {
                const qData = res.data?.data || res.data
                if (qData) {
                  allDoctorQueues.push(qData)
                  totalChambers += 1
                  if (qData.currently_serving) activeSessions += 1
                  totalWaiting += (qData.statistics?.total_waiting || 0)
                  totalCompleted += (qData.statistics?.total_completed || 0)
                  totalBooked += (qData.statistics?.total_booked || 0)
                }
              }
            })
          }
        }

        // Preserve existing UI data on transient network/rate-limit failure instead of wiping to []
        if (hadAnyFailure && !hadAnySuccess) {
          throw new Error('Failed to refresh live queue data')
        }

        return {
          hospital: {
            id: 'all',
            name: 'All Hospitals & Locations',
            name_bn: isDoctorOnly ? 'সকল চেম্বার ও হাসপাতাল' : 'সকল হাসপাতাল'
          },
          summary: {
            total_chambers: totalChambers,
            active_sessions: activeSessions,
            total_waiting: totalWaiting,
            totalCompleted: totalCompleted,
            total_booked: totalBooked,
          },
          doctor_queues: allDoctorQueues
        }
      }

      if (selectedHospitalId === 'personal') {
        const personalChambers = doctorChambersList.filter(ch => !ch.hospital_id && ch.is_active)
        const docId = user?.doctor?.id || (doctorChambersList[0]?.doctor_id)
        let allDoctorQueues = []
        let hadPersonalSuccess = false
        let hadPersonalFailure = false
        if (docId && personalChambers.length > 0) {
          const pResults = await Promise.all(
            personalChambers.map(ch =>
              getLiveQueue(docId, ch.id, selectedDate)
                .then(res => {
                  hadPersonalSuccess = true
                  return res
                })
                .catch(() => {
                  hadPersonalFailure = true
                  return null
                })
            )
          )
          pResults.forEach(res => {
            if (res && res.data) {
              const qData = res.data?.data || res.data
              if (qData) allDoctorQueues.push(qData)
            }
          })
        }
        if (hadPersonalFailure && !hadPersonalSuccess) {
          throw new Error('Failed to refresh personal chamber queue data')
        }
        const personalName = personalChambers[0]?.chamber_name || personalChambers[0]?.name || 'নিজস্ব চেম্বার'
        return {
          hospital: {
            id: 'personal',
            name: `${personalName} (Personal Clinic)`,
            name_bn: personalName
          },
          summary: {
            total_chambers: personalChambers.length,
            active_sessions: allDoctorQueues.filter(q => q.currently_serving).length,
            total_waiting: allDoctorQueues.reduce((acc, q) => acc + (q.statistics?.total_waiting || 0), 0),
            total_completed: allDoctorQueues.reduce((acc, q) => acc + (q.statistics?.total_completed || 0), 0),
            total_booked: allDoctorQueues.reduce((acc, q) => acc + (q.statistics?.total_booked || 0), 0),
          },
          doctor_queues: allDoctorQueues
        }
      }

      const res = await getHospitalLiveQueue(selectedHospitalId, selectedDate)
      return res.data?.data || res.data || null
    },
    enabled: Boolean(selectedHospitalId),
    staleTime: 0,
    placeholderData: keepPreviousData,
  })

  const loading = initLookupQuery.isLoading || (Boolean(selectedHospitalId) && queueQuery.isLoading && !hospitalQueueData)

  // Sync TanStack queue payload through optimistic break shield
  useEffect(() => {
    const data = queueQuery.data
    if (!data || !isMountedRef.current) return

    const shieldedData = {
      ...data,
      doctor_queues: applyOptimisticShield(data.doctor_queues || [])
    }
    setHospitalQueueData(shieldedData)

    let doctorQueues = shieldedData.doctor_queues || []
    if (isDoctorOnly) {
      doctorQueues = doctorQueues.filter(dq =>
        String(dq.doctor?.user_id) === String(user?.id) ||
        dq.doctor?.email?.toLowerCase() === user?.email?.toLowerCase() ||
        (user?.doctor?.id && String(dq.doctor?.id) === String(user.doctor.id)) ||
        (user?.name && dq.doctor?.name?.toLowerCase().includes(user.name.toLowerCase()))
      )
    }

    if (doctorQueues.length > 0) {
      const currentDayOfWeek = new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' })
      const activeScheduled = doctorQueues.find(dq =>
        (dq.chamber?.day || '').toLowerCase() === currentDayOfWeek.toLowerCase() ||
        dq.is_scheduled_today ||
        dq.currently_serving
      )

      const currentMatchesDay = doctorQueues.some(
        dq => dq.chamber?.id?.toString() === selectedChamberIdRef.current &&
              (dq.chamber?.day || '').toLowerCase() === currentDayOfWeek.toLowerCase()
      )

      const currentExists = doctorQueues.some(dq => dq.chamber?.id?.toString() === selectedChamberIdRef.current)
      if (!selectedChamberIdRef.current || !currentExists || (!currentMatchesDay && activeScheduled)) {
        setSelectedChamberId(activeScheduled ? activeScheduled.chamber?.id?.toString() : doctorQueues[0].chamber?.id?.toString())
      }
    }
  }, [queueQuery.data, queueQuery.dataUpdatedAt, selectedDate, isDoctorOnly, user])

  const fetchHospitalData = async () => {
    if (!selectedHospitalId) return
    await queueQuery.refetch()
  }

  // 2b. Ultra-Fast Single Chamber Refresh (Scales to 10,000+ doctors, zero N+1 database pressure)
  const fetchSingleChamber = async (chamberId, silent = true) => {
    if (!chamberId) return
    try {
      const currentQueues = hospitalQueueDataRef.current?.doctor_queues || []
      const targetQueue = currentQueues.find(
        dq => String(dq.chamber?.id) === String(chamberId)
      )
      const docId = targetQueue?.doctor?.id || user?.doctor?.id || doctorChambersList.find(c => String(c.id) === String(chamberId))?.doctor_id
      
      if (!docId) {
        await fetchHospitalData(silent)
        return
      }

      const res = await getLiveQueue(docId, chamberId, selectedDate)
      const freshChamberData = res.data?.data || res.data

      if (isMountedRef.current && freshChamberData) {
        setHospitalQueueData(prev => {
          if (!prev) return prev
          const prevQueues = prev.doctor_queues || []
          const exists = prevQueues.some(dq => String(dq.chamber?.id) === String(chamberId))
          const rawUpdated = exists
            ? prevQueues.map(dq => String(dq.chamber?.id) === String(chamberId) ? { ...dq, ...freshChamberData } : dq)
            : [...prevQueues, freshChamberData]
          const updatedQueues = applyOptimisticShield(rawUpdated)

          const totalWaiting = updatedQueues.reduce((acc, q) => acc + (q.statistics?.total_waiting || (q.waiting_patients?.length || 0)), 0)
          const totalCompleted = updatedQueues.reduce((acc, q) => acc + (q.statistics?.total_completed || (q.completed_patients?.length || 0)), 0)
          const activeSessions = updatedQueues.filter(q => q.currently_serving).length

          return {
            ...prev,
            summary: {
              ...prev.summary,
              total_waiting: totalWaiting,
              total_completed: totalCompleted,
              active_sessions: activeSessions
            },
            doctor_queues: updatedQueues
          }
        })
      }
    } catch (err) {
      console.warn('Single chamber fetch failed', err)
      // Only fall back to full hospital refetch on explicit manual refresh, not silent background polling
      if (!silent) {
        await fetchHospitalData(silent)
      }
    }
  }

  // Manual User Refresh with guaranteed tactile animation & success feedback
  const handleManualRefresh = async () => {
    if (isManualRefreshing || loading) return
    setIsManualRefreshing(true)
    const startTime = Date.now()
    try {
      if (selectedChamberId && selectedChamberId !== 'all') {
        await fetchSingleChamber(selectedChamberId, false)
      } else {
        await fetchHospitalData(false)
      }
      toast.success('সিরিয়াল ও কিউ তথ্য সফলভাবে রিফ্রেশ হয়েছে', { id: 'serial-refresh-toast', duration: 2500 })
    } catch (err) {
      console.error('Manual refresh failed', err)
    } finally {
      const elapsed = Date.now() - startTime
      const remaining = Math.max(0, 650 - elapsed)
      setTimeout(() => {
        if (isMountedRef.current) setIsManualRefreshing(false)
      }, remaining)
    }
  }

  // 3. Fallback Auto Refresh / Heartbeat (Adaptive: 30s when WebSocket connected, 8s when disconnected)
  useEffect(() => {
    if (!autoRefresh || !selectedHospitalId) return

    const pollIntervalMs = wsConnected ? 30000 : 8000

    const interval = setInterval(() => {
      const activeChamberId = selectedChamberIdRef.current
      const currentMode = viewModeRef.current
      if (currentMode === 'controller' && activeChamberId) {
        fetchSingleChamber(activeChamberId, true)
      } else {
        fetchHospitalData(true)
      }
    }, pollIntervalMs)

    return () => clearInterval(interval)
  }, [autoRefresh, selectedHospitalId, selectedDate, wsConnected])

  // Process and filter active doctor list
  let rawDoctorsList = hospitalQueueData?.doctor_queues || []
  if (isDoctorOnly) {
    rawDoctorsList = rawDoctorsList.filter(dq => 
      String(dq.doctor?.user_id) === String(user?.id) ||
      dq.doctor?.email?.toLowerCase() === user?.email?.toLowerCase() ||
      (user?.doctor?.id && String(dq.doctor?.id) === String(user.doctor.id)) ||
      (user?.name && dq.doctor?.name?.toLowerCase().includes(user.name.toLowerCase()))
    )
  }

  // Deduplicate by chamber id
  const seenChamberIds = new Set()
  const dedupedList = []
  rawDoctorsList.forEach(dq => {
    const chId = dq.chamber?.id?.toString()
    if (chId && !seenChamberIds.has(chId)) {
      seenChamberIds.add(chId)
      dedupedList.push(dq)
    } else if (!chId) {
      dedupedList.push(dq)
    }
  })

  // Sort so today's scheduled chambers appear first, followed by others
  const currentSelectedDayOfWeek = new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' })
  const activeDoctorsList = dedupedList.sort((a, b) => {
    const aIsToday = (a.chamber?.day || '').toLowerCase() === currentSelectedDayOfWeek.toLowerCase() || a.is_scheduled_today ? 1 : 0
    const bIsToday = (b.chamber?.day || '').toLowerCase() === currentSelectedDayOfWeek.toLowerCase() || b.is_scheduled_today ? 1 : 0
    return bIsToday - aIsToday
  })

  // Filter chambers: today only vs all
  const todayOnlyChambers = activeDoctorsList.filter(dq => 
    (dq.chamber?.day || '').toLowerCase() === currentSelectedDayOfWeek.toLowerCase() ||
    dq.is_scheduled_today ||
    dq.currently_serving
  )

  const displayedDoctorsList = (isDoctorOnly && chamberFilterMode === 'today_only')
    ? todayOnlyChambers
    : activeDoctorsList

  // Current active doctor chamber queue from the aggregated data
  const currentChamberQueue = activeDoctorsList.find(
    dq => dq.chamber?.id?.toString() === selectedChamberId
  ) || todayOnlyChambers[0] || activeDoctorsList[0]

  // Realtime WebSocket Subscription (Instant push updates on queue changes from reception/patient booking)
  useEffect(() => {
    const cleanupFns = []

    const handleRealtimeUpdate = (event) => {
      if (!event || !isMountedRef.current) return

      const queues = hospitalQueueDataRef.current?.doctor_queues || []
      const matchedQueue = queues.find(dq => dq.chamber?.display_token === event.display_token)
      const matchedChamberId = matchedQueue?.chamber?.id || selectedChamberIdRef.current

      if (matchedChamberId) {
        fetchSingleChamber(matchedChamberId, true)
      } else {
        fetchHospitalData(true)
      }
    }

    // Subscribe to active chamber display token
    const activeToken = currentChamberQueue?.chamber?.display_token
    if (activeToken) {
      const unsub = subscribeToPublicChamber(activeToken, handleRealtimeUpdate)
      cleanupFns.push(unsub)
    }

    // Also subscribe to all active doctor chambers in the loaded dataset
    const doctorQueues = hospitalQueueData?.doctor_queues || []
    doctorQueues.forEach(dq => {
      const token = dq.chamber?.display_token
      if (token && token !== activeToken) {
        const unsub = subscribeToPublicChamber(token, handleRealtimeUpdate)
        cleanupFns.push(unsub)
      }
    })

    return () => {
      cleanupFns.forEach(fn => {
        try { fn() } catch (e) {}
      })
    }
  }, [currentChamberQueue?.chamber?.display_token, hospitalQueueData?.doctor_queues?.length])

  // Robust Chamber Name Resolver
  const getChamberDisplayName = (dq) => {
    if (!dq) return ''
    if (dq.chamber?.chamber_name) return dq.chamber.chamber_name
    const matched = doctorChambersList.find(c => String(c.id) === String(dq.chamber?.id))
    if (matched?.chamber_name) return matched.chamber_name
    if (matched?.name) return matched.name
    if (dq.hospital?.name_bn || dq.hospital?.name) return dq.hospital?.name_bn || dq.hospital?.name
    if (dq.chamber?.hospital_name) return dq.chamber.hospital_name
    if (matched?.hospital_name) return matched.hospital_name
    if (matched?.hospital?.name) return matched.hospital.name
    return dq.chamber?.hospital_id ? 'হাসপাতাল চেম্বার' : 'ব্যক্তিগত চেম্বার'
  }

  const getChamberSubtitle = (dq) => {
    if (!dq) return ''
    if (!isDoctorOnly) {
      return dq.doctor?.specialty?.name_bn || dq.doctor?.specialty?.name || 'বিশেষজ্ঞ'
    }
    const matched = doctorChambersList.find(c => String(c.id) === String(dq.chamber?.id))
    const isHospital = dq.chamber?.hospital_id || matched?.hospital_id
    if (isHospital) {
      return dq.hospital?.name_bn || dq.hospital?.name || dq.chamber?.hospital_name || matched?.hospital_name || 'হাসপাতাল চেম্বার'
    }
    return 'ব্যক্তিগত ক্লিনিক'
  }

  // Date Action Handler
  const handleSelectToday = () => {
    const today = getLocalDateString()
    setSelectedDate(today)

    const todayDayName = new Date().toLocaleDateString('en-US', { weekday: 'long' })
    const todayChamber = activeDoctorsList.find(dq => 
      (dq.chamber?.day || '').toLowerCase() === todayDayName.toLowerCase() ||
      dq.is_scheduled_today
    )
    if (todayChamber?.chamber?.id) {
      setSelectedChamberId(todayChamber.chamber.id.toString())
    }
    setChamberFilterMode('today_only')
    fetchHospitalData(false)
  }

  // Optimistic state updater for instant 0ms UI reactions
  const mutateChamberQueueOptimistically = (chamberId, mutatorFn) => {
    let previousState = null
    setHospitalQueueData(prev => {
      if (!prev) return prev
      previousState = prev
      const currentQueues = prev.doctor_queues || []
      const updatedQueues = currentQueues.map(dq => {
        if (String(dq.chamber?.id) !== String(chamberId)) return dq
        return mutatorFn(dq)
      })

      const totalWaiting = updatedQueues.reduce((acc, q) => acc + (q.statistics?.total_waiting || (q.waiting_patients?.length || 0)), 0)
      const totalCompleted = updatedQueues.reduce((acc, q) => acc + (q.statistics?.total_completed || (q.completed_patients?.length || 0)), 0)
      const activeSessions = updatedQueues.filter(q => q.currently_serving).length

      return {
        ...prev,
        summary: {
          ...prev.summary,
          total_waiting: totalWaiting,
          total_completed: totalCompleted,
          active_sessions: activeSessions
        },
        doctor_queues: updatedQueues
      }
    })
    return previousState
  }

  // Queue Action Handlers
  const handleCallNext = async (targetAppointmentId = null) => {
    if (!currentChamberQueue) return
    const docId = currentChamberQueue.doctor?.id
    const chamberId = currentChamberQueue.chamber?.id
    if (!chamberId || !docId) return

    // Find target patient in waiting list
    let nextPatient = null
    const waiting = currentChamberQueue.waiting_patients || []
    if (targetAppointmentId) {
      nextPatient = waiting.find(p => String(p.id) === String(targetAppointmentId) || String(p.appointment_id) === String(targetAppointmentId))
    } else {
      nextPatient = waiting[0]
    }

    if (!nextPatient && !currentChamberQueue.currently_serving) {
      toast('কিউ-তে কোনো অপেক্ষমাণ রোগী নেই', { icon: 'ℹ️' })
      return
    }

    const prevSnapshot = hospitalQueueData

    // 0ms Optimistic UI update!
    if (nextPatient) {
      mutateChamberQueueOptimistically(chamberId, (dq) => {
        const prevServing = dq.currently_serving
        const newCompleted = prevServing ? [...(dq.completed_patients || []), { ...prevServing, queue_status: 'completed', status: 'completed' }] : (dq.completed_patients || [])
        const newWaiting = (dq.waiting_patients || []).filter(p => String(p.id) !== String(nextPatient.id) && String(p.appointment_id) !== String(nextPatient.id))
        const newServing = { ...nextPatient, queue_status: 'serving', status: 'confirmed' }

        return {
          ...dq,
          currently_serving: newServing,
          waiting_patients: newWaiting,
          completed_patients: newCompleted,
          next_in_line: newWaiting[0] || null,
          statistics: {
            ...(dq.statistics || {}),
            total_waiting: newWaiting.length,
            total_completed: newCompleted.length
          }
        }
      })

      toast.success(`সিরিয়াল ${formatSerial3(nextPatient.serial_number)} (${nextPatient.patient_name || 'রোগী'}) কে ডাকা হয়েছে`)
      if (soundEnabled) {
        soundService.announceSerial({
          serialNumber: nextPatient.serial_number,
          roomNumber: currentChamberQueue.chamber?.room_number,
          doctorName: currentChamberQueue.doctor?.name || currentChamberQueue.doctor?.name_bn,
          lang: 'bn'
        })
      }
    }

    try {
      setActionLoading(true)
      const res = await callNextPatient(docId, chamberId, selectedDate, targetAppointmentId)
      const patient = res.data?.data
      if (!nextPatient && patient) {
        toast.success(`সিরিয়াল ${formatSerial3(patient.serial_number)} (${patient.patient_name || 'রোগী'}) কে ডাকা হয়েছে`)
      }
      await fetchSingleChamber(chamberId, true)
      queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all })
    } catch (err) {
      console.error(err)
      toast.error('রোগীকে ডাকতে সমস্যা হয়েছে, পূর্বের অবস্থায় ফিরিয়ে নেওয়া হচ্ছে')
      if (prevSnapshot) setHospitalQueueData(prevSnapshot)
    } finally {
      setActionLoading(false)
    }
  }

  const handleComplete = async (appointmentId) => {
    const chamberId = currentChamberQueue?.chamber?.id
    if (!chamberId) return

    const prevSnapshot = hospitalQueueData

    // 0ms Optimistic UI update
    mutateChamberQueueOptimistically(chamberId, (dq) => {
      const prevServing = dq.currently_serving
      const targetItem = (prevServing && (String(prevServing.id) === String(appointmentId) || String(prevServing.appointment_id) === String(appointmentId)))
        ? prevServing
        : (dq.waiting_patients || []).find(p => String(p.id) === String(appointmentId) || String(p.appointment_id) === String(appointmentId))

      const itemToComplete = targetItem || prevServing
      const newServing = (prevServing && itemToComplete && String(prevServing.id) === String(itemToComplete.id)) ? null : prevServing
      const newWaiting = (dq.waiting_patients || []).filter(p => String(p.id) !== String(appointmentId) && String(p.appointment_id) !== String(appointmentId))
      const newCompleted = itemToComplete 
        ? [...(dq.completed_patients || []), { ...itemToComplete, queue_status: 'completed', status: 'completed' }]
        : (dq.completed_patients || [])

      return {
        ...dq,
        currently_serving: newServing,
        waiting_patients: newWaiting,
        completed_patients: newCompleted,
        next_in_line: newWaiting[0] || null,
        statistics: {
          ...(dq.statistics || {}),
          total_waiting: newWaiting.length,
          total_completed: newCompleted.length
        }
      }
    })

    toast.success('পরামর্শ সম্পন্ন হয়েছে')

    try {
      setActionLoading(true)
      await completeConsultation(appointmentId)
      await fetchSingleChamber(chamberId, true)
      queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all })
    } catch (err) {
      console.error(err)
      toast.error('সম্পন্ন করতে সমস্যা হয়েছে')
      if (prevSnapshot) setHospitalQueueData(prevSnapshot)
    } finally {
      setActionLoading(false)
    }
  }

  const handleNoShow = async (appointmentId) => {
    const chamberId = currentChamberQueue?.chamber?.id
    if (!chamberId) return

    const prevSnapshot = hospitalQueueData

    // 0ms Optimistic UI update
    mutateChamberQueueOptimistically(chamberId, (dq) => {
      const prevServing = dq.currently_serving
      const isServingTarget = prevServing && (String(prevServing.id) === String(appointmentId) || String(prevServing.appointment_id) === String(appointmentId))
      const targetWaiting = (dq.waiting_patients || []).find(p => String(p.id) === String(appointmentId) || String(p.appointment_id) === String(appointmentId))

      const itemToNoShow = isServingTarget ? prevServing : targetWaiting
      const newServing = isServingTarget ? null : prevServing
      const newWaiting = (dq.waiting_patients || []).filter(p => String(p.id) !== String(appointmentId) && String(p.appointment_id) !== String(appointmentId))
      const newNoShow = itemToNoShow
        ? [...(dq.no_show_patients || []), { ...itemToNoShow, queue_status: 'no_show' }]
        : (dq.no_show_patients || [])

      return {
        ...dq,
        currently_serving: newServing,
        waiting_patients: newWaiting,
        no_show_patients: newNoShow,
        next_in_line: newWaiting[0] || null,
        statistics: {
          ...(dq.statistics || {}),
          total_waiting: newWaiting.length,
          total_no_show: newNoShow.length
        }
      }
    })

    toast('রোগীকে অনুপস্থিত মার্ক করা হয়েছে', { icon: 'ℹ️' })

    try {
      setActionLoading(true)
      await markNoShow(appointmentId)
      await fetchSingleChamber(chamberId, true)
      queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all })
    } catch (err) {
      console.error(err)
      toast.error('অনুপস্থিত মার্ক করতে সমস্যা হয়েছে')
      if (prevSnapshot) setHospitalQueueData(prevSnapshot)
    } finally {
      setActionLoading(false)
    }
  }

  const handleRecall = async (appointmentId) => {
    const chamberId = currentChamberQueue?.chamber?.id
    if (!chamberId) return

    const prevSnapshot = hospitalQueueData

    // 0ms Optimistic UI update
    mutateChamberQueueOptimistically(chamberId, (dq) => {
      const targetNoShow = (dq.no_show_patients || []).find(p => String(p.id) === String(appointmentId) || String(p.appointment_id) === String(appointmentId))
      const newNoShow = (dq.no_show_patients || []).filter(p => String(p.id) !== String(appointmentId) && String(p.appointment_id) !== String(appointmentId))
      const newWaiting = targetNoShow 
        ? [...(dq.waiting_patients || []), { ...targetNoShow, queue_status: 'waiting' }].sort((a, b) => (a.serial_number || 0) - (b.serial_number || 0))
        : (dq.waiting_patients || [])

      return {
        ...dq,
        waiting_patients: newWaiting,
        no_show_patients: newNoShow,
        next_in_line: newWaiting[0] || null,
        statistics: {
          ...(dq.statistics || {}),
          total_waiting: newWaiting.length,
          total_no_show: newNoShow.length
        }
      }
    })

    toast.success('রোগীকে পুনরায় কিউ-তে যুক্ত করা হয়েছে')

    try {
      setActionLoading(true)
      await recallNoShow(appointmentId)
      await fetchSingleChamber(chamberId, true)
      queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all })
    } catch (err) {
      console.error(err)
      toast.error('পুনরায় ডাকতে সমস্যা হয়েছে')
      if (prevSnapshot) setHospitalQueueData(prevSnapshot)
    } finally {
      setActionLoading(false)
    }
  }

  const handleRegenerateToken = async (chamberId) => {
    const isConfirmed = await confirm({
      title: DIALOG_MESSAGES.SERIAL_RESET_CONFIRM.title,
      message: DIALOG_MESSAGES.SERIAL_RESET_CONFIRM.message,
      confirmText: DIALOG_BUTTONS.CONFIRM,
      cancelText: DIALOG_BUTTONS.CANCEL,
      variant: 'danger',
    })
    if (!isConfirmed) return
    try {
      setActionLoading(true)
      await regenerateChamberToken(chamberId)
      await fetchSingleChamber(chamberId, true)
    } catch (err) {
      console.error(err)
    } finally {
      setActionLoading(false)
    }
  }

  // ── Break Notice Handlers ──
  const handleOpenBreakModal = (chamberQueue = null) => {
    const target = chamberQueue || currentChamberQueue
    if (!target) return
    const ch = target.chamber || {}
    setBreakTargetChamber(target)
    setBreakReason(ch.break_reason || 'নামাজের বিরতি')
    setBreakResumeTime(ch.break_resume_time || '১৫ মিনিট পর')
    setBreakCustomMessage(ch.break_message || '')
    setIsClosingBreakModal(false)
    setShowBreakModal(true)
  }

  const handleCloseBreakModalSmooth = () => {
    setIsClosingBreakModal(true)
    setTimeout(() => {
      setShowBreakModal(false)
      setIsClosingBreakModal(false)
    }, 180)
  }

  const updateOptimisticBreakState = (chamberId, isOnBreak, reason = null, message = null, resumeTime = null) => {
    // Record optimistic shield lock to protect against stale background polling / WebSocket races
    optimisticBreakLocksRef.current[String(chamberId)] = {
      is_on_break: isOnBreak,
      break_reason: isOnBreak ? reason : null,
      break_message: isOnBreak ? message : null,
      break_resume_time: isOnBreak ? resumeTime : null,
      timestamp: Date.now()
    }

    setHospitalQueueData(prev => {
      if (!prev) return prev
      const updatedQueues = (prev.doctor_queues || []).map(dq => {
        if (String(dq.chamber?.id) === String(chamberId)) {
          return {
            ...dq,
            chamber: {
              ...dq.chamber,
              is_on_break: isOnBreak,
              break_reason: isOnBreak ? reason : null,
              break_message: isOnBreak ? message : null,
              break_resume_time: isOnBreak ? resumeTime : null
            }
          }
        }
        return dq
      })
      return {
        ...prev,
        doctor_queues: updatedQueues
      }
    })

    setBreakTargetChamber(prev => {
      if (!prev) return prev
      if (String(prev.chamber?.id) === String(chamberId)) {
        return {
          ...prev,
          chamber: {
            ...prev.chamber,
            is_on_break: isOnBreak,
            break_reason: isOnBreak ? reason : null,
            break_message: isOnBreak ? message : null,
            break_resume_time: isOnBreak ? resumeTime : null
          }
        }
      }
      return prev
    })
  }

  const handleSaveBreak = async () => {
    const targetChamberId = breakTargetChamber?.chamber?.id || currentChamberQueue?.chamber?.id
    if (!targetChamberId) {
      showError({
        title: DIALOG_MESSAGES.ERROR.title,
        message: 'কোনো চেম্বার নির্বাচন করা নেই।',
      })
      return
    }

    // Smooth modal close and optimistic update for fluid UX
    handleCloseBreakModalSmooth()
    updateOptimisticBreakState(targetChamberId, true, breakReason, breakCustomMessage, breakResumeTime)
    if (wsConnected) {
      toast.success('টিভি স্ক্রিনে বিরতি নোটিশ দেখানো হয়েছে!')
    } else {
      toast('টিভি স্ক্রিনে বিরতি নোটিশ সিঙ্ক হচ্ছে (~৩ সেকেন্ডে আপডেট হবে)...', {
        icon: '⏳',
        duration: 4000
      })
    }

    try {
      setIsSavingBreak(true)
      await setChamberBreak(targetChamberId, {
        is_on_break: true,
        break_reason: breakReason,
        break_resume_time: breakResumeTime,
        break_message: breakCustomMessage
      })
      // Silently sync latest state in the background
      fetchSingleChamber(targetChamberId, true)
    } catch (err) {
      console.error('Failed to set break:', err)
      toast.error('বিরতি সংরক্ষণ করতে সমস্যা হয়েছে।')
      fetchSingleChamber(targetChamberId, true)
    } finally {
      setIsSavingBreak(false)
    }
  }

  const handleEndBreak = async (chamberId = null) => {
    const targetChamberId = chamberId || breakTargetChamber?.chamber?.id || currentChamberQueue?.chamber?.id
    if (!targetChamberId) return

    // If modal is open, close it smoothly
    if (showBreakModal) {
      handleCloseBreakModalSmooth()
    }

    // Smoothly animate the exit of the break banner
    setIsDismissingBreakBanner(true)
    toast.success('বিরতি শেষ এবং সেশন পুনরায় চালু করা হয়েছে!')

    setTimeout(() => {
      updateOptimisticBreakState(targetChamberId, false)
      setIsDismissingBreakBanner(false)
    }, 240)

    try {
      setIsEndingBreak(true)
      await setChamberBreak(targetChamberId, {
        is_on_break: false
      })
      // Silently sync latest state in the background
      fetchSingleChamber(targetChamberId, true)
    } catch (err) {
      console.error('Failed to end break:', err)
      toast.error('সেশন চালু করতে সমস্যা হয়েছে।')
      fetchSingleChamber(targetChamberId, true)
    } finally {
      setIsEndingBreak(false)
    }
  }

  const copyToClipboard = (text, label = 'লিংক') => {
    navigator.clipboard.writeText(text)
    toast.success(`${label} কপি করা হয়েছে!`)
  }

  const openQrModal = (title, url) => {
    setQrModalData({ title, url })
    setShowQrModal(true)
  }

  const currentHospital = hospitalQueueData?.hospital || hospitals.find(h => h.id.toString() === selectedHospitalId)
  const hospitalSummary = hospitalQueueData?.summary || {}

  const currentlyServing = currentChamberQueue?.currently_serving
  const nextInLine = currentChamberQueue?.next_in_line
  const waitingPatients = currentChamberQueue?.waiting_patients || []
  const completedPatients = currentChamberQueue?.completed_patients || []
  const noShowPatients = currentChamberQueue?.no_show_patients || []
  const stats = currentChamberQueue?.statistics || {}

  const singleTvUrl = currentChamberQueue?.chamber?.display_token 
    ? `${window.location.origin}/display/${currentChamberQueue.chamber.display_token}`
    : ''

  const hospitalTvTokenOrId = hospitalQueueData?.hospital?.display_token || hospitalQueueData?.hospital?.public_id || selectedHospitalId
  const hospitalTvUrl = hospitalTvTokenOrId 
    ? `${window.location.origin}/display/hospital/${hospitalTvTokenOrId}`
    : ''

  // Selected date weekday helper
  const selectedDayOfWeek = new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' })
  const selectedDayBn = getDayNameBn(selectedDayOfWeek)

  const isCurrentChamberScheduledToday = currentChamberQueue 
    ? ((currentChamberQueue.chamber?.day || '').toLowerCase() === selectedDayOfWeek.toLowerCase() || currentChamberQueue.is_scheduled_today)
    : false

  const isSelectedDateToday = selectedDate === getLocalDateString()
  const chamberDelayStatus = isSelectedDateToday 
    ? getChamberScheduleDelay(currentlyServing, waitingPatients, currentChamberQueue?.chamber)
    : null

  if (loading && !hospitalQueueData) {
    return <AdminContentSkeleton />
  }

  return (
    <div className="admin-container sdm-page" style={{ maxWidth: 1400, margin: '0 auto', paddingBottom: 60 }}>
      {/* ── Page Header Bar ── */}
      <div className="sdm-header-card" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        flexWrap: 'wrap',
        gap: 16,
        marginBottom: 24,
        background: 'var(--admin-card-bg)',
        padding: '20px 24px',
        borderRadius: 16,
        border: '1px solid var(--admin-border)',
        boxShadow: '0 4px 20px rgba(0,0,0,0.04)'
      }}>
        <div className="sdm-header-left" style={{ minWidth: 0, flex: '1 1 280px' }}>
          <div className="sdm-header-title-row" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 4 }}>
            <span className="sdm-header-icon" style={{ 
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', 
              width: 36, height: 36, borderRadius: 10, background: 'rgba(0, 184, 117, 0.12)', color: '#00B875', flexShrink: 0 
            }}>
              <Tv size={20} />
            </span>
            <h2 className="sdm-header-title" style={{ fontSize: '1.4rem', fontWeight: 800, margin: 0, color: 'var(--admin-text)' }}>
              সিরিয়াল ডিসপ্লে ও লাইভ কিউ কন্ট্রোল
            </h2>
            <div className="sdm-header-badges" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ 
                fontSize: 11, fontWeight: 800, color: '#00B875', background: 'rgba(0, 184, 117, 0.1)', 
                padding: '3px 8px', borderRadius: 6, textTransform: 'uppercase', letterSpacing: '0.5px' 
              }}>
                {isDoctorOnly ? 'Doctor Control Panel' : 'Live Monitor'}
              </span>
              <span style={{ 
                fontSize: 11, fontWeight: 700, 
                color: wsConnected ? '#10B981' : '#F59E0B', 
                background: wsConnected ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)', 
                padding: '3px 8px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 5 
              }}>
                <span style={{ 
                  width: 6, height: 6, borderRadius: '50%', 
                  background: wsConnected ? '#10B981' : '#F59E0B',
                  boxShadow: wsConnected ? '0 0 6px #10B981' : 'none'
                }} />
                {wsConnected ? 'রিয়েল-টাইম লাইভ' : 'পোলিং সক্রিয়'}
              </span>
            </div>
          </div>
          <p className="sdm-header-subtitle" style={{ margin: 0, fontSize: 13, color: 'var(--admin-text-muted)', fontWeight: 500 }}>
            {isDoctorOnly 
              ? 'আপনার চেম্বার নির্বাচন করুন, তারিখ অনুযায়ী রানিং সেশন মনিটর করুন এবং লাইভ সিরিয়াল পরিচালনা করুন।'
              : 'হাসপাতাল ভিত্তিক ডাক্তার অনুযায়ী সিরিয়াল পরিচালনা করুন এবং পেশাদার টিভি ডিসপ্লে বোর্ড মনিটর করুন।'}
          </p>
        </div>

        {/* Top Control Tools */}
        <div className="sdm-header-tools" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Sound Toggle */}
          <button
            onClick={() => {
              const next = !soundEnabled
              setSoundEnabled(next)
              soundService.setMuted(!next)
              if (next) soundService.playChime()
              toast.success(next ? 'সাউন্ড এলার্ট চালু হয়েছে' : 'সাউন্ড এলার্ট বন্ধ')
            }}
            className={`admin-btn sdm-sound-btn ${soundEnabled ? 'admin-btn-primary' : 'admin-btn-outline'}`}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, height: 38, borderRadius: 9 }}
            title={soundEnabled ? 'সাউন্ড বন্ধ করুন' : 'সাউন্ড চালু করুন'}
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            <span style={{ fontSize: 12.5 }}>{soundEnabled ? 'সাউন্ড অন' : 'মিউট'}</span>
          </button>

          {/* Manual Refresh */}
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={loading || isManualRefreshing}
            className="admin-btn admin-btn-outline sdm-refresh-btn"
            style={{
              height: 38,
              width: 38,
              padding: 0,
              borderRadius: 9,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              borderColor: isManualRefreshing ? 'var(--mc-primary, #00A88C)' : undefined,
              color: isManualRefreshing ? 'var(--mc-primary, #00A88C)' : undefined,
              background: isManualRefreshing ? 'rgba(0, 168, 140, 0.08)' : undefined,
              cursor: (loading || isManualRefreshing) ? 'not-allowed' : 'pointer',
              transition: 'all 0.18s ease'
            }}
            title={isManualRefreshing ? 'তথ্য রিফ্রেশ হচ্ছে...' : 'রিফ্রেশ করুন'}
          >
            <RefreshCw size={15} className={(loading || isManualRefreshing) ? 'spin-anim' : ''} />
          </button>
        </div>
      </div>

      {/* ── Filters & View Switcher Bar (Always Single Row on Desktop) ── */}
      <style>{`
        .serial-filter-bar-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.9fr) minmax(0, 1.25fr) minmax(0, 0.95fr);
          gap: 10px;
          margin-bottom: 24px;
          background: var(--admin-card-bg);
          padding: 12px 16px;
          border-radius: 14px;
          border: 1px solid var(--admin-border);
          align-items: end;
        }
        @media (max-width: 900px) {
          .serial-filter-bar-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
          }
        }
        @media (max-width: 580px) {
          .serial-filter-bar-grid {
            grid-template-columns: 1fr;
          }
        }
        @keyframes breakBannerEnter {
          0% {
            opacity: 0;
            transform: translateY(-16px) scale(0.98);
            max-height: 0;
            padding-top: 0;
            padding-bottom: 0;
            margin-bottom: 0;
          }
          40% {
            opacity: 0.7;
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
            max-height: 250px;
            padding-top: 20px;
            padding-bottom: 20px;
            margin-bottom: 16px;
          }
        }
        @keyframes breakBannerExit {
          0% {
            opacity: 1;
            transform: translateY(0) scale(1);
            max-height: 250px;
            padding-top: 16px;
            padding-bottom: 16px;
            margin-bottom: 16px;
          }
          100% {
            opacity: 0;
            transform: translateY(-12px) scale(0.98);
            max-height: 0;
            padding-top: 0;
            padding-bottom: 0;
            margin-bottom: 0;
          }
        }
        .break-banner-enter {
          animation: breakBannerEnter 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          overflow: hidden;
        }
        .break-banner-exit {
          animation: breakBannerExit 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          overflow: hidden;
        }
        @keyframes modalBackdropFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes modalContentZoomIn {
          from {
            opacity: 0;
            transform: scale(0.94) translateY(16px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        .break-modal-backdrop-in {
          animation: modalBackdropFadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .break-modal-content-in {
          animation: modalContentZoomIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .break-modal-backdrop-out {
          opacity: 0 !important;
          transition: opacity 0.18s cubic-bezier(0.16, 1, 0.3, 1) !important;
        }
        .break-modal-content-out {
          opacity: 0 !important;
          transform: scale(0.94) translateY(12px) !important;
          transition: all 0.18s cubic-bezier(0.16, 1, 0.3, 1) !important;
        }
        .sdm-wait-mobile-list {
          display: none;
        }
        @media (max-width: 640px) {
          .sdm-page {
            padding: 0 0 40px !important;
          }
          /* Header Card */
          .sdm-header-card {
            padding: 14px !important;
            border-radius: 14px !important;
            gap: 10px !important;
            margin-bottom: 12px !important;
          }
          .sdm-header-title-row {
            gap: 8px !important;
            margin-bottom: 6px !important;
          }
          .sdm-header-icon {
            width: 32px !important;
            height: 32px !important;
            border-radius: 9px !important;
          }
          .sdm-header-title {
            font-size: 1.05rem !important;
            line-height: 1.25 !important;
            flex: 1 1 180px !important;
          }
          .sdm-header-badges {
            width: 100% !important;
            gap: 6px !important;
          }
          .sdm-header-subtitle {
            font-size: 11.5px !important;
            line-height: 1.4 !important;
          }
          .sdm-header-tools {
            width: 100% !important;
            display: flex !important;
            gap: 8px !important;
          }
          .sdm-sound-btn {
            flex: 1 1 auto !important;
            height: 36px !important;
            justify-content: center !important;
          }
          .sdm-refresh-btn {
            height: 36px !important;
            width: 40px !important;
          }

          /* Filter & Mode Bar */
          .serial-filter-bar-grid {
            grid-template-columns: 1fr !important;
            gap: 9px !important;
            padding: 12px !important;
            margin-bottom: 12px !important;
            border-radius: 14px !important;
          }
          .serial-filter-bar-grid label {
            font-size: 10px !important;
            margin-bottom: 4px !important;
          }

          /* 2x2 + Wide 5th KPI Cards */
          .admin-content .sdm-page .sdm-kpi-grid,
          .sdm-page .sdm-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 8px !important;
            margin-bottom: 14px !important;
          }
          .sdm-kpi-card {
            padding: 10px 12px !important;
            border-radius: 12px !important;
          }
          .sdm-kpi-card-wide {
            grid-column: 1 / -1 !important;
            display: flex !important;
            align-items: center !important;
            justify-content: space-between !important;
            padding: 10px 14px !important;
          }
          .sdm-kpi-card-wide .sdm-kpi-val {
            margin-top: 0 !important;
          }
          .sdm-kpi-label {
            font-size: 10px !important;
          }
          .sdm-kpi-val {
            font-size: 1.25rem !important;
            margin-top: 2px !important;
          }

          /* Chambers Carousel */
          .sdm-chambers-sec {
            margin-bottom: 14px !important;
          }
          .sdm-chambers-head {
            gap: 8px !important;
            margin-bottom: 10px !important;
          }
          .sdm-chamber-mode-pills {
            width: 100% !important;
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          }
          .sdm-chamber-mode-pills button {
            text-align: center !important;
            padding: 5px 6px !important;
          }
          .sdm-room-tv-bar {
            width: 100% !important;
            justify-content: space-between !important;
            background: var(--admin-card-bg) !important;
            border: 1px solid var(--admin-border) !important;
            border-radius: 10px !important;
            padding: 6px 10px !important;
          }
          .sdm-chamber-strip {
            gap: 10px !important;
            scroll-snap-type: x mandatory !important;
            -webkit-overflow-scrolling: touch !important;
            padding-bottom: 6px !important;
          }
          .sdm-chamber-card {
            min-width: 262px !important;
            max-width: 280px !important;
            padding: 12px 13px !important;
            border-radius: 13px !important;
            scroll-snap-align: start !important;
          }

          /* Off-day warning */
          .sdm-offday-banner {
            padding: 12px 13px !important;
            margin-bottom: 14px !important;
            gap: 10px !important;
          }
          .sdm-offday-btn {
            width: 100% !important;
            justify-content: center !important;
          }

          /* Controller Canvas */
          .sdm-controller-grid {
            gap: 14px !important;
          }
          .sdm-col-stack {
            gap: 12px !important;
          }
          .sdm-doc-profile-card {
            padding: 12px 14px !important;
            border-radius: 14px !important;
          }
          .sdm-doc-avatar {
            width: 40px !important;
            height: 40px !important;
            border-radius: 10px !important;
          }

          /* Break Banner */
          .sdm-break-banner-row2 {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 8px !important;
          }
          .sdm-break-time-pill {
            width: 100% !important;
            justify-content: center !important;
            font-size: 11.5px !important;
          }
          .sdm-break-resume-btn {
            width: 100% !important;
            height: 38px !important;
            justify-content: center !important;
          }

          /* Currently Serving Dark Hero */
          .sdm-hero-box {
            padding: 15px 13px !important;
            border-radius: 16px !important;
          }
          .sdm-serving-inner {
            padding: 14px 10px !important;
            border-radius: 13px !important;
            margin: 6px 0 12px !important;
          }
          .sdm-hero-serial {
            font-size: 3.35rem !important;
            margin: 4px 0 !important;
          }
          .sdm-hero-patient {
            font-size: 1.12rem !important;
          }
          .admin-content .sdm-page .sdm-serving-actions,
          .sdm-page .sdm-serving-actions {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 8px !important;
          }
          .sdm-serving-btn {
            height: 42px !important;
            font-size: 12px !important;
            padding: 0 8px !important;
            white-space: nowrap !important;
          }
          .sdm-primary-call-row {
            gap: 8px !important;
            margin-top: 12px !important;
            padding-top: 12px !important;
          }
          .sdm-call-next-btn {
            height: 44px !important;
            font-size: 12.5px !important;
            padding: 0 10px !important;
            white-space: nowrap !important;
          }
          .sdm-break-trigger-btn {
            height: 44px !important;
            padding: 0 12px !important;
            font-size: 12px !important;
            white-space: nowrap !important;
          }

          /* Next in Line */
          .sdm-next-inline-card {
            padding: 12px 14px !important;
            border-radius: 12px !important;
          }
          .sdm-next-inline-name {
            font-size: 13.5px !important;
          }

          /* Waiting Queue Card Header & Native Mobile Cards */
          .admin-content .sdm-page .sdm-card-header-row {
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
            padding: 12px 14px !important;
            gap: 8px !important;
          }
          .admin-content .sdm-page .sdm-card-header-row .admin-card-title {
            font-size: 14px !important;
            margin: 0 !important;
          }
          .sdm-wait-body {
            max-height: 420px !important;
          }
          .sdm-wait-desktop-table {
            display: none !important;
          }
          .sdm-wait-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 8px;
            padding: 10px;
          }
          .sdm-wait-mob-card {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 11px;
            border-radius: 12px;
            background: var(--admin-bg);
            border: 1px solid var(--admin-border);
          }
          .sdm-wait-mob-card.is-next {
            background: rgba(0, 184, 117, 0.05);
            border-color: rgba(0, 184, 117, 0.35);
          }
          .sdm-wait-mob-serial {
            min-width: 44px;
            height: 40px;
            padding: 0 6px;
            border-radius: 10px;
            background: var(--admin-card-bg);
            border: 1px solid var(--admin-border);
            color: var(--admin-text);
            font-family: monospace;
            font-size: 13.5px;
            font-weight: 900;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .sdm-wait-mob-serial.is-next {
            background: rgba(0, 184, 117, 0.14);
            border-color: rgba(0, 184, 117, 0.35);
            color: #00B875;
          }
          .sdm-wait-mob-info {
            flex: 1 1 auto;
            min-width: 0;
          }
          .sdm-wait-mob-name {
            font-size: 13px;
            font-weight: 800;
            color: var(--admin-text);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .sdm-wait-mob-meta {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 4px;
            font-size: 11px;
            font-weight: 600;
            color: var(--admin-text-muted);
            margin-top: 2px;
          }
          .sdm-wait-mob-badge {
            display: inline-flex;
            align-items: center;
            gap: 3px;
            margin-top: 4px;
            padding: 2px 7px;
            border-radius: 6px;
            border: 1px solid transparent;
            font-size: 10px;
            font-weight: 700;
          }
          .sdm-wait-mob-call {
            height: 32px !important;
            padding: 0 11px !important;
            border-radius: 8px !important;
            font-size: 11.5px !important;
            font-weight: 800 !important;
            flex-shrink: 0 !important;
            white-space: nowrap !important;
          }
          .sdm-history-row {
            padding: 9px 12px !important;
          }

          /* View Mode 2: Overview Grid */
          .sdm-overview-head {
            gap: 10px !important;
            margin-bottom: 12px !important;
          }
          .sdm-overview-title {
            font-size: 1rem !important;
          }
          .sdm-overview-tv-btn {
            width: 100% !important;
            justify-content: center !important;
            height: 40px !important;
            font-size: 13px !important;
          }
          .sdm-overview-grid {
            gap: 12px !important;
          }

          /* Native Bottom-Sheet Modals */
          .sdm-modal-backdrop {
            padding: 0 !important;
            align-items: flex-end !important;
          }
          .sdm-modal-sheet {
            max-width: 100% !important;
            max-height: 90vh !important;
            border-radius: 20px 20px 0 0 !important;
          }
          .sdm-modal-active-break {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 8px !important;
          }
          .sdm-modal-active-break button {
            width: 100% !important;
            justify-content: center !important;
          }
          .admin-content .sdm-page .sdm-break-reason-grid,
          .sdm-page .sdm-break-reason-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 7px !important;
          }
          .sdm-break-reason-grid button {
            padding: 8px 9px !important;
            font-size: 11.5px !important;
          }
          .sdm-modal-footer {
            padding: 12px 14px calc(12px + env(safe-area-inset-bottom, 0px)) !important;
            gap: 8px !important;
          }
          .sdm-modal-footer button:first-child {
            flex: 0.42 1 0 !important;
            justify-content: center !important;
            padding: 0 10px !important;
          }
          .sdm-modal-footer button:last-child {
            flex: 1 1 0 !important;
            justify-content: center !important;
            padding: 0 12px !important;
            font-size: 12px !important;
          }
          .sdm-qr-sheet {
            max-width: 100% !important;
            border-radius: 20px 20px 0 0 !important;
            padding: 20px 16px calc(18px + env(safe-area-inset-bottom, 0px)) !important;
            margin: 0 !important;
          }
        }
      `}</style>
      <div className="serial-filter-bar-grid">
        {/* Hospital / Branch Selector */}
        <div style={{ minWidth: 0 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 5, textTransform: 'uppercase' }}>
            {isDoctorOnly ? 'চেম্বার হাসপাতাল / লোকেশন' : 'হাসপাতাল নির্বাচন (Hospital)'}
          </label>
          <div style={{ position: 'relative' }}>
            <select
              value={selectedHospitalId}
              onChange={(e) => {
                setSelectedHospitalId(e.target.value)
                setSelectedChamberId('')
              }}
              disabled={isManager}
              style={{
                width: '100%', height: 38, borderRadius: 9, border: '1px solid var(--admin-border)',
                background: 'var(--admin-bg)', color: 'var(--admin-text)', padding: '0 10px', fontSize: 12.5,
                fontWeight: 700, outline: 'none', cursor: isManager ? 'not-allowed' : 'pointer'
              }}
            >
              {hospitals.length > 0 && (
                <option value="all">
                  {isDoctorOnly ? '✨ সকল চেম্বার ও হাসপাতাল' : '✨ সকল হাসপাতাল'}
                </option>
              )}
              {hospitals.length === 0 ? (
                <option value="">কোনো চেম্বার হাসপাতাল যুক্ত নেই</option>
              ) : (
                hospitals.map(h => (
                  <option key={h.id} value={h.id}>
                    {h.name_bn || h.name} {h.district?.name ? `(${h.district.name})` : ''}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {/* Date Selector */}
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 5 }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
              তারিখ (Date)
            </label>
            <span style={{ fontSize: 10.5, fontWeight: 800, color: '#00B875', background: 'rgba(0, 184, 117, 0.1)', padding: '1px 6px', borderRadius: 5 }}>
              • {selectedDayBn}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{
                flex: 1, minWidth: 0, height: 38, borderRadius: 9, border: '1px solid var(--admin-border)',
                background: 'var(--admin-bg)', color: 'var(--admin-text)', padding: '0 8px', fontSize: 12,
                fontWeight: 600, outline: 'none'
              }}
            />
            <button
              type="button"
              onClick={handleSelectToday}
              style={{
                height: 38,
                padding: '0 10px',
                borderRadius: 9,
                fontSize: 11.5,
                fontWeight: 800,
                cursor: 'pointer',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                background: selectedDate === getLocalDateString() ? '#00B875' : 'var(--admin-bg)',
                color: selectedDate === getLocalDateString() ? '#FFFFFF' : 'var(--admin-text)',
                border: selectedDate === getLocalDateString() ? '1.5px solid #009661' : '1px solid var(--admin-border)',
                boxShadow: selectedDate === getLocalDateString() ? '0 2px 6px rgba(0, 184, 117, 0.28)' : 'none',
                flexShrink: 0
              }}
              title="আজকের তারিখে যান"
            >
              <CalendarCheck size={13} />
              <span>আজ</span>
            </button>
          </div>
        </div>

        {/* View Mode Switcher */}
        <div style={{ minWidth: 0 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 5, textTransform: 'uppercase' }}>
            ভিউ মোড (Display Mode)
          </label>
          <div style={{
            display: 'flex',
            height: 38,
            background: 'var(--admin-bg)',
            padding: 3,
            borderRadius: 9,
            border: '1px solid var(--admin-border)',
            gap: 3,
            boxSizing: 'border-box',
            overflow: 'hidden'
          }}>
            <button
              type="button"
              onClick={() => setViewMode('controller')}
              style={{
                flex: 1,
                minWidth: 0,
                border: 'none',
                borderRadius: 7,
                fontSize: 11,
                fontWeight: 800,
                cursor: 'pointer',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                whiteSpace: 'nowrap',
                padding: '0 6px',
                background: viewMode === 'controller'
                  ? 'linear-gradient(135deg, #00B875 0%, #009661 100%)'
                  : 'transparent',
                color: viewMode === 'controller' ? '#FFFFFF' : 'var(--admin-text-muted)',
                boxShadow: viewMode === 'controller'
                  ? '0 2px 6px rgba(0, 184, 117, 0.3)'
                  : 'none',
              }}
            >
              <Stethoscope size={13} style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{isDoctorOnly ? 'কিউ কন্ট্রোলার' : 'ডাক্তার কন্ট্রোলার'}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('overview')}
              style={{
                flex: 1,
                minWidth: 0,
                border: 'none',
                borderRadius: 7,
                fontSize: 11,
                fontWeight: 800,
                cursor: 'pointer',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                whiteSpace: 'nowrap',
                padding: '0 6px',
                background: viewMode === 'overview'
                  ? 'linear-gradient(135deg, #00B875 0%, #009661 100%)'
                  : 'transparent',
                color: viewMode === 'overview' ? '#FFFFFF' : 'var(--admin-text-muted)',
                boxShadow: viewMode === 'overview'
                  ? '0 2px 6px rgba(0, 184, 117, 0.3)'
                  : 'none',
              }}
            >
              <Building2 size={13} style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{isDoctorOnly ? 'চেম্বার ওভারভিউ' : 'হাসপাতাল মাস্টার'}</span>
            </button>
          </div>
        </div>

        {/* Master TV Launch Button */}
        <div style={{ minWidth: 0 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 5, textTransform: 'uppercase' }}>
            পাবলিক টিভি বোর্ড (TV Screens)
          </label>
          <div style={{ display: 'flex', gap: 6 }}>
            <a
              href={isDoctorOnly && singleTvUrl ? singleTvUrl : hospitalTvUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="admin-btn admin-btn-primary"
              style={{
                flex: 1, minWidth: 0, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center',
                gap: 5, borderRadius: 9, textDecoration: 'none', fontSize: 11.5, padding: '0 8px',
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
              }}
            >
              <ExternalLink size={13} style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{isDoctorOnly ? 'রুম টিভি' : 'হাসপাতাল টিভি'}</span>
            </a>
            <button
              type="button"
              onClick={() => openQrModal(isDoctorOnly ? 'রুম টিভি ডিসপ্লে বোর্ড' : 'হাসপাতাল মাস্টার টিভি বোর্ড', isDoctorOnly && singleTvUrl ? singleTvUrl : hospitalTvUrl)}
              className="admin-btn admin-btn-outline"
              style={{
                height: 38,
                width: 38,
                padding: 0,
                borderRadius: 9,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
              title="QR কোড দেখুন"
            >
              <QrCode size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Summary Counters Bar ── */}
      <div className="sdm-kpi-grid" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: 14,
        marginBottom: 24
      }}>
        <div className="admin-card sdm-kpi-card" style={{ padding: '16px 20px', borderLeft: '4px solid #00B875' }}>
          <div className="sdm-kpi-label" style={{ fontSize: 11, fontWeight: 800, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
            {isDoctorOnly ? 'মোট চেম্বার' : 'সক্রিয় চেম্বার'}
          </div>
          <div className="sdm-kpi-val" style={{ fontSize: '1.6rem', fontWeight: 900, color: '#00B875', marginTop: 4 }}>
            {toBn(activeDoctorsList.length || hospitalSummary.total_chambers || 0)} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--admin-text-muted)' }}>টি</span>
          </div>
        </div>

        <div className="admin-card sdm-kpi-card" style={{ padding: '16px 20px', borderLeft: '4px solid #3B82F6' }}>
          <div className="sdm-kpi-label" style={{ fontSize: 11, fontWeight: 800, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
            {isDoctorOnly ? 'আজকের রানিং সেশন' : 'রানিং সেশন'}
          </div>
          <div className="sdm-kpi-val" style={{ fontSize: '1.6rem', fontWeight: 900, color: '#3B82F6', marginTop: 4 }}>
            {toBn(hospitalSummary.active_sessions || (currentlyServing ? 1 : 0))} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--admin-text-muted)' }}>{isDoctorOnly ? 'টি সক্রিয়' : 'জন ডাক্তার'}</span>
          </div>
        </div>

        <div className="admin-card sdm-kpi-card" style={{ padding: '16px 20px', borderLeft: '4px solid #F59E0B' }}>
          <div className="sdm-kpi-label" style={{ fontSize: 11, fontWeight: 800, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>মোট অপেক্ষমাণ</div>
          <div className="sdm-kpi-val" style={{ fontSize: '1.6rem', fontWeight: 900, color: '#F59E0B', marginTop: 4 }}>
            {toBn(isDoctorOnly ? (stats.total_waiting || 0) : (hospitalSummary.total_waiting || 0))} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--admin-text-muted)' }}>জন</span>
          </div>
        </div>

        <div className="admin-card sdm-kpi-card" style={{ padding: '16px 20px', borderLeft: '4px solid #10B981' }}>
          <div className="sdm-kpi-label" style={{ fontSize: 11, fontWeight: 800, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>সম্পন্ন সেবা</div>
          <div className="sdm-kpi-val" style={{ fontSize: '1.6rem', fontWeight: 900, color: '#10B981', marginTop: 4 }}>
            {toBn(isDoctorOnly ? (stats.total_completed || 0) : (hospitalSummary.total_completed || 0))} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--admin-text-muted)' }}>জন</span>
          </div>
        </div>

        <div className="admin-card sdm-kpi-card sdm-kpi-card-wide" style={{ padding: '16px 20px', borderLeft: '4px solid #8B5CF6' }}>
          <div className="sdm-kpi-label" style={{ fontSize: 11, fontWeight: 800, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>মোট বুকিং</div>
          <div className="sdm-kpi-val" style={{ fontSize: '1.6rem', fontWeight: 900, color: '#8B5CF6', marginTop: 4 }}>
            {toBn(isDoctorOnly ? (stats.total_booked || 0) : (hospitalSummary.total_booked || 0))} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--admin-text-muted)' }}>টি</span>
          </div>
        </div>
      </div>

      {/* ── View Mode 1: Doctor Controller ── */}
      {viewMode === 'controller' && (
        <div>
          {/* Doctor Chamber / Session Selection Cards */}
          <div className="sdm-chambers-sec" style={{ marginBottom: 20 }}>
            <div className="sdm-chambers-head" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--admin-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {isDoctorOnly ? 'আপনার চেম্বার ও সেশন সমূহ' : `ডাক্তার চেম্বার নির্বাচন করুন (${toBn(displayedDoctorsList.length)} জন)`}
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: 'rgba(0, 184, 117, 0.1)', color: '#00B875' }}>
                  তারিখ: {formatDateBn(selectedDate)} ({selectedDayBn})
                </span>

                {isDoctorOnly && (
                  <div className="sdm-chamber-mode-pills" style={{
                    display: 'inline-flex',
                    background: 'var(--admin-bg)',
                    borderRadius: 8,
                    padding: 2,
                    border: '1px solid var(--admin-border)',
                    gap: 3
                  }}>
                    <button
                      type="button"
                      onClick={() => setChamberFilterMode('today_only')}
                      style={{
                        padding: '4px 10px',
                        fontSize: 11,
                        fontWeight: 800,
                        borderRadius: 6,
                        border: 'none',
                        cursor: 'pointer',
                        background: chamberFilterMode === 'today_only' ? '#00B875' : 'transparent',
                        color: chamberFilterMode === 'today_only' ? '#FFFFFF' : 'var(--admin-text)',
                        boxShadow: chamberFilterMode === 'today_only' ? '0 1px 4px rgba(0, 184, 117, 0.25)' : 'none',
                        transition: 'all 0.15s'
                      }}
                    >
                      আজকের সেশন ({toBn(todayOnlyChambers.length)} টি)
                    </button>
                    <button
                      type="button"
                      onClick={() => setChamberFilterMode('all')}
                      style={{
                        padding: '4px 10px',
                        fontSize: 11,
                        fontWeight: 800,
                        borderRadius: 6,
                        border: 'none',
                        cursor: 'pointer',
                        background: chamberFilterMode === 'all' ? '#00B875' : 'transparent',
                        color: chamberFilterMode === 'all' ? '#FFFFFF' : 'var(--admin-text)',
                        boxShadow: chamberFilterMode === 'all' ? '0 1px 4px rgba(0, 184, 117, 0.25)' : 'none',
                        transition: 'all 0.15s'
                      }}
                    >
                      সব দিনের শিডিউল ({toBn(dedupedList.length)} টি)
                    </button>
                  </div>
                )}
              </div>
              {currentChamberQueue && (
                <div className="sdm-room-tv-bar" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: 12,
                      background: wsConnected ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                      color: wsConnected ? '#10B981' : '#D97706',
                      border: `1px solid ${wsConnected ? 'rgba(16, 185, 129, 0.25)' : 'rgba(245, 158, 11, 0.25)'}`,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4
                    }}
                    title={wsConnected ? 'টিভি রিয়েল-টাইম পুশ সংযুক্ত (০ms)' : 'সকেট সার্ভার অফলাইন: টিভি ব্যাকআপ সিঙ্কে রয়েছে (৩ সে.)'}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        background: wsConnected ? '#10B981' : '#F59E0B',
                        display: 'inline-block'
                      }}
                      className={wsConnected ? "pulse-anim" : ""}
                    />
                    {wsConnected ? 'টিভি লাইভ' : 'টিভি সিঙ্ক (~৩ সে.)'}
                  </span>
                  <a
                    href={singleTvUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sdm-room-tv-link"
                    style={{ fontSize: 12, fontWeight: 700, color: '#00B875', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <ExternalLink size={13} /> রুমের টিভি স্ক্রিন
                  </a>
                  <button
                    onClick={() => openQrModal(`${currentChamberQueue.doctor?.name || currentChamberQueue.doctor?.name_bn} - রুম ডিসপ্লে`, singleTvUrl)}
                    className="sdm-room-qr-btn"
                    style={{ background: 'none', border: 'none', color: 'var(--admin-text-muted)', cursor: 'pointer', padding: 0, display: 'inline-flex', alignItems: 'center' }}
                    title="রুম QR কোড"
                  >
                    <QrCode size={14} />
                  </button>
                </div>
              )}
            </div>

            <div className="sdm-chamber-strip" style={{
              display: 'flex',
              gap: 12,
              overflowX: 'auto',
              paddingBottom: 8,
              scrollbarWidth: 'thin'
            }}>
              {displayedDoctorsList.length === 0 ? (
                <div style={{ padding: '24px', background: 'var(--admin-card-bg)', borderRadius: 12, border: '1px dashed var(--admin-border)', width: '100%', textAlign: 'center', color: 'var(--admin-text-muted)' }}>
                  {isDoctorOnly ? (
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>
                        নির্বাচিত তারিখে ({formatDateBn(selectedDate)} - {selectedDayBn}) আপনার কোনো সক্রিয় চেম্বার শিডিউল নেই।
                      </div>
                      <button
                        type="button"
                        onClick={() => setChamberFilterMode('all')}
                        style={{
                          marginTop: 10,
                          background: '#00B875',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 8,
                          padding: '6px 14px',
                          fontWeight: 800,
                          fontSize: 12,
                          cursor: 'pointer'
                        }}
                      >
                        সকল দিনের শিডিউল দেখুন ({toBn(dedupedList.length)} টি)
                      </button>
                    </div>
                  ) : (
                    'এই হাসপাতালে নির্বাচিত তারিখে কোনো সক্রিয় চেম্বার শিডিউল পাওয়া যায়নি।'
                  )}
                </div>
              ) : (
                displayedDoctorsList.map((dq) => {
                  const isSelected = dq.chamber?.id?.toString() === selectedChamberId
                  const isServing = !!dq.currently_serving
                  const chamberDay = dq.chamber?.day || ''
                  const chamberDayBn = getDayNameBn(chamberDay)
                  const isTodaySession = chamberDay.toLowerCase() === selectedDayOfWeek.toLowerCase() || dq.is_scheduled_today
                  const timeFormatted = dq.chamber?.start_time ? `${formatTime12h(dq.chamber.start_time)} - ${formatTime12h(dq.chamber.end_time)}` : ''

                  return (
                    <div
                      key={dq.chamber?.id}
                      onClick={() => setSelectedChamberId(dq.chamber?.id?.toString())}
                      className="sdm-chamber-card"
                      style={{
                        minWidth: 280,
                        maxWidth: 320,
                        padding: '14px 16px',
                        borderRadius: 14,
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        background: isSelected ? 'var(--admin-card-bg)' : 'var(--admin-bg)',
                        border: isSelected ? '2px solid #00B875' : '1px solid var(--admin-border)',
                        boxShadow: isSelected ? '0 6px 20px rgba(0, 184, 117, 0.15)' : 'none',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                        flexShrink: 0,
                        position: 'relative'
                      }}
                    >
                      {/* Top Row: Doctor/Chamber Name & Room */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 14, color: isSelected ? '#00B875' : 'var(--admin-text)' }}>
                            {isDoctorOnly 
                              ? getChamberDisplayName(dq) 
                              : (dq.doctor?.name || dq.doctor?.name_bn)}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--admin-text-muted)', fontWeight: 600 }}>
                            {getChamberSubtitle(dq)}
                          </div>
                        </div>

                        {dq.chamber?.room_number && (
                          <span style={{ fontSize: 11, fontWeight: 800, padding: '2px 6px', borderRadius: 6, background: 'rgba(0,0,0,0.06)', color: 'var(--admin-text)', whiteSpace: 'nowrap' }}>
                            রুম {toBn(dq.chamber.room_number)}
                          </span>
                        )}
                      </div>

                      {/* Day & Time Slot details */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, color: 'var(--admin-text-muted)', fontWeight: 600 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Calendar size={12} color="#00B875" /> {chamberDayBn || 'প্রতিদিন'}
                        </span>
                        {timeFormatted && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Clock size={12} /> {timeFormatted}
                          </span>
                        )}
                      </div>

                      {/* Session Status Badge & Waiting Count */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, fontWeight: 700, paddingTop: 4, borderTop: '1px dashed var(--admin-border)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ 
                            width: 8, height: 8, borderRadius: '50%', 
                            background: dq.chamber?.is_on_break ? '#F59E0B' : (isServing ? '#00B875' : (isTodaySession ? '#3B82F6' : '#94A3B8')),
                            boxShadow: dq.chamber?.is_on_break ? '0 0 6px #F59E0B' : (isServing ? '0 0 6px #00B875' : 'none')
                          }} />
                          <span style={{ color: dq.chamber?.is_on_break ? '#D97706' : (isServing ? '#00B875' : (isTodaySession ? '#3B82F6' : 'var(--admin-text-muted)')) }}>
                            {dq.chamber?.is_on_break 
                              ? `⏸️ বিরতি (${dq.chamber.break_reason || 'বিরতি'})` 
                              : (isServing ? `চলছে: ${formatSerial3(dq.currently_serving.serial_number)}` : (isTodaySession ? 'আজকের সেশন' : `শিডিউল: ${chamberDayBn}`))}
                          </span>
                        </div>
                        <span style={{ color: '#F59E0B' }}>
                          অপেক্ষমাণ: {toBn(dq.statistics?.total_waiting || 0)}
                        </span>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* Off-Day Notification / Schedule Switcher when selected date is not active for this chamber */}
          {currentChamberQueue && !isCurrentChamberScheduledToday && (
            <div className="sdm-offday-banner" style={{
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, rgba(245, 158, 11, 0.03) 100%)',
              border: '1px solid rgba(245, 158, 11, 0.25)',
              borderRadius: 14,
              padding: '14px 20px',
              marginBottom: 20,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: '1 1 220px' }}>
                <AlertCircle size={22} color="#F59E0B" style={{ flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--admin-text)' }}>
                    নির্বাচিত তারিখে ({formatDateBn(selectedDate)} - {selectedDayBn}) এই চেম্বারের নির্ধারিত সেশন নেই
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--admin-text-muted)', marginTop: 2 }}>
                    এই চেম্বারের নিয়মিত শিডিউল: <strong style={{ color: '#00B875' }}>{getDayNameBn(currentChamberQueue.chamber?.day)}</strong> ({formatTime12h(currentChamberQueue.chamber?.start_time)} - {formatTime12h(currentChamberQueue.chamber?.end_time)})
                  </div>
                </div>
              </div>

              {currentChamberQueue.chamber?.day && (
                <button
                  onClick={() => setSelectedDate(getNextDateForDay(currentChamberQueue.chamber?.day))}
                  className="admin-btn admin-btn-sm sdm-offday-btn"
                  style={{
                    background: '#F59E0B',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 8,
                    padding: '8px 14px',
                    fontWeight: 800,
                    fontSize: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6
                  }}
                >
                  <CalendarCheck size={14} /> পরবর্তী সেশন ({getDayNameBn(currentChamberQueue.chamber?.day)}) দেখুন
                </button>
              )}
            </div>
          )}

          {/* Main Queue Controller Canvas */}
          {currentChamberQueue && (
            <div className="sdm-controller-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
              
              {/* Left Column: Currently Serving Hero & Quick Controls */}
              <div className="sdm-col-stack" style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
                {/* Doctor Chamber Profile Card */}
                <div className="admin-card sdm-doc-profile-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                    <div className="sdm-doc-avatar" style={{
                      width: 46, height: 46, borderRadius: 12, flexShrink: 0,
                      background: 'rgba(0, 184, 117, 0.1)', color: '#00B875',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 18
                    }}>
                      <Stethoscope size={24} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--admin-text)' }}>
                        {currentChamberQueue.doctor?.name || currentChamberQueue.doctor?.name_bn}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--admin-text-muted)', fontWeight: 600 }}>
                        {currentChamberQueue.doctor?.degree_bn || currentChamberQueue.doctor?.degree || currentChamberQueue.doctor?.specialty?.name || 'বিশেষজ্ঞ'}
                        {currentChamberQueue.doctor?.bmdc ? ` • BMDC: ${currentChamberQueue.doctor.bmdc}` : ''}
                      </div>
                      <div style={{ fontSize: 11, color: '#00B875', fontWeight: 700, marginTop: 3 }}>
                        📍 {getChamberDisplayName(currentChamberQueue)}
                        {currentChamberQueue.chamber?.room_number ? ` • রুম ${toBn(currentChamberQueue.chamber.room_number)}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="sdm-doc-fee-box" style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 11, color: 'var(--admin-text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                      পরামর্শ ফি
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 900, color: '#00B875', whiteSpace: 'nowrap' }}>
                      ৳ {toBn(currentChamberQueue.chamber?.fee || 500)}
                    </div>
                  </div>
                </div>

                {/* Break Notification Banner when Chamber is on break */}
                {(currentChamberQueue.chamber?.is_on_break || isDismissingBreakBanner) && (
                  <div
                    key={`break-banner-${currentChamberQueue.chamber?.id}`}
                    className={isDismissingBreakBanner ? 'break-banner-exit' : ''}
                    style={{
                      background: 'linear-gradient(135deg, #FEF3C7 0%, #FFFBEB 100%)',
                      border: '2px solid #F59E0B',
                      borderRadius: 18,
                      padding: '16px 20px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                      boxShadow: '0 8px 25px rgba(245,158,11,0.18)',
                      transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
                    }}
                  >
                    {/* Row 1: Header (Icon + Reason + Live Badge) and Edit Button */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                        <div style={{
                          width: 40,
                          height: 40,
                          borderRadius: 12,
                          background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          boxShadow: '0 3px 10px rgba(245, 158, 11, 0.35)'
                        }}>
                          <Coffee size={22} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 900, fontSize: 16, color: '#92400E', letterSpacing: '-0.2px' }}>
                              {currentChamberQueue.chamber?.break_reason || 'সেশন সাময়িক বিরতি'}
                            </span>
                            <span style={{
                              fontSize: 10.5,
                              fontWeight: 800,
                              padding: '2px 8px',
                              borderRadius: 6,
                              background: wsConnected ? '#DCFCE7' : '#FDE68A',
                              color: wsConnected ? '#15803D' : '#78350F',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4
                            }}
                            title={wsConnected ? 'টিভি স্ক্রিনে তাৎক্ষণিক পুশ সক্রিয়' : 'টিভি স্ক্রিন ব্যাকআপ সিঙ্কে রয়েছে (৩-৪ সেকেন্ড লাগবে)'}
                            >
                              <span style={{ width: 6, height: 6, borderRadius: '50%', background: wsConnected ? '#16A34A' : '#D97706', display: 'inline-block' }} className="pulse-anim" />
                              {wsConnected ? 'টিভি ডিসপ্লেতে লাইভ রয়েছে' : 'টিভি সিঙ্ক হচ্ছে (~৩ সেকেন্ড)'}
                            </span>
                          </div>
                          {currentChamberQueue.chamber?.break_message && (
                            <div style={{ fontSize: 12, color: '#78350F', marginTop: 3, fontWeight: 600 }}>
                              বার্তা: {currentChamberQueue.chamber.break_message}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Edit Button on Top Right */}
                      <button
                        type="button"
                        onClick={() => handleOpenBreakModal()}
                        className="admin-btn admin-btn-sm"
                        style={{
                          height: 32,
                          padding: '0 12px',
                          borderRadius: 8,
                          fontSize: 12,
                          fontWeight: 700,
                          background: '#FFFFFF',
                          color: '#92400E',
                          border: '1px solid #FCD34D',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          cursor: 'pointer',
                          flexShrink: 0,
                          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <Edit2 size={12} />
                        <span>এডিট</span>
                      </button>
                    </div>

                    {/* Row 2: Bottom Status (Return Time Pill) and Resume Button */}
                    <div className="sdm-break-banner-row2" style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      paddingTop: 10,
                      borderTop: '1px solid rgba(245, 158, 11, 0.22)'
                    }}>
                      {/* Estimated return time pill */}
                      <div className="sdm-break-time-pill" style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        fontSize: 12,
                        color: '#92400E',
                        fontWeight: 700,
                        background: 'rgba(254, 243, 199, 0.85)',
                        padding: '5px 11px',
                        borderRadius: 8,
                        border: '1px solid rgba(245, 158, 11, 0.25)'
                      }}>
                        <span>⏰</span>
                        <span>সম্ভাব্য ফেরার সময়:</span>
                        <strong style={{ color: '#B45309', fontWeight: 900 }}>
                          {currentChamberQueue.chamber?.break_resume_time || '১৫ মিনিট পর'}
                        </strong>
                      </div>

                      {/* Resume Session Button on Bottom Right */}
                      <button
                        type="button"
                        onClick={() => handleEndBreak(currentChamberQueue?.chamber?.id)}
                        disabled={isEndingBreak}
                        className="admin-btn admin-btn-sm sdm-break-resume-btn"
                        style={{
                          height: 35,
                          padding: '0 16px',
                          background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 9,
                          fontWeight: 800,
                          fontSize: 12.5,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          cursor: isEndingBreak ? 'not-allowed' : 'pointer',
                          opacity: isEndingBreak ? 0.75 : 1,
                          boxShadow: '0 3px 10px rgba(5, 150, 105, 0.28)',
                          flexShrink: 0
                        }}
                      >
                        {isEndingBreak ? (
                          <>
                            <RefreshCw size={14} className="spin-anim" /> সেশন চালু হচ্ছে...
                          </>
                        ) : (
                          <>
                            <PlayCircle size={15} /> বিরতি শেষ ও সেশন চালু
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Currently Serving Hero Box */}
                <div className="sdm-hero-box" style={{
                  background: 'linear-gradient(145deg, #0F172A 0%, #132E27 100%)',
                  borderRadius: 20,
                  padding: '24px',
                  color: '#FFFFFF',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  boxShadow: '0 14px 40px rgba(15, 23, 42, 0.2)',
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
                    <div style={{
                      display: 'inline-flex', alignItems: 'center', gap: 7,
                      background: 'rgba(0, 184, 117, 0.15)', color: '#34D399', padding: '5px 14px',
                      borderRadius: 999, fontSize: 12, fontWeight: 800, letterSpacing: '0.5px',
                      border: '1px solid rgba(52, 211, 153, 0.3)'
                    }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#34D399', display: 'inline-block' }} className="pulse-anim" />
                      বর্তমান সেবাধীন রোগী (NOW SERVING)
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {chamberDelayStatus && (
                        <div style={{
                          fontSize: 11.5, fontWeight: 700,
                          color: chamberDelayStatus.color,
                          background: chamberDelayStatus.bg,
                          padding: '4px 10px',
                          borderRadius: 8,
                          border: `1px solid ${chamberDelayStatus.border}`,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5
                        }}>
                          {chamberDelayStatus.isDelayed ? '⚠️' : '🟢'} {chamberDelayStatus.badgeText}
                        </div>
                      )}
                      {currentChamberQueue.chamber?.room_number && (
                        <div style={{
                          fontSize: 12, fontWeight: 800, color: '#38BDF8',
                          background: 'rgba(56, 189, 248, 0.12)', padding: '4px 10px',
                          borderRadius: 8, border: '1px solid rgba(56, 189, 248, 0.25)'
                        }}>
                          🚪 রুম {toBn(currentChamberQueue.chamber.room_number)}
                        </div>
                      )}
                    </div>
                  </div>

                  {currentlyServing ? (
                    <div className="sdm-serving-inner" style={{ padding: '16px 12px', background: 'rgba(255, 255, 255, 0.04)', borderRadius: 16, border: '1px solid rgba(255, 255, 255, 0.08)', margin: '8px 0 16px', textAlign: 'center' }}>
                      <div style={{ fontSize: 12, color: '#94A3B8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>
                        চলতি টোকেন / সিরিয়াল
                      </div>
                      <div className="sdm-hero-serial" style={{ fontSize: '4.5rem', fontWeight: 900, color: '#34D399', lineHeight: 1.1, margin: '6px 0', textShadow: '0 4px 20px rgba(52,211,153,0.35)' }}>
                        {formatSerial3(currentlyServing.serial_number)}
                      </div>
                      <div className="sdm-hero-patient" style={{ fontSize: '1.35rem', fontWeight: 800, color: '#FFFFFF' }}>
                        {currentlyServing.patient_name || 'রোগীর নাম'}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
                        {currentlyServing.patient_age && (
                          <span style={{ fontSize: 12, color: '#CBD5E1', background: 'rgba(255,255,255,0.08)', padding: '2px 8px', borderRadius: 6 }}>
                            বয়স: {toBn(currentlyServing.patient_age)} বছর
                          </span>
                        )}
                        {currentlyServing.appointment_time && (
                          <span style={{ fontSize: 12, color: '#CBD5E1', background: 'rgba(255,255,255,0.08)', padding: '2px 8px', borderRadius: 6 }}>
                            সময়: {formatTime12h(currentlyServing.appointment_time)}
                          </span>
                        )}
                      </div>

                      {/* Action Buttons for Current Patient */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
                        {/* Prescription Action Button - Hidden from Hospital Panel */}
                        {!isManager && (isDoctor || isAdmin) && (
                          (currentlyServing.has_prescription || currentlyServing.prescription_id) ? (
                            <button
                              type="button"
                              onClick={() => navigate(`/admin/prescriptions/view/${currentlyServing.prescription_id || currentlyServing.id}?return_to=/admin/serial-display`)}
                              className="admin-btn"
                              style={{
                                background: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
                                color: '#FFFFFF',
                                border: '1px solid rgba(255, 255, 255, 0.2)',
                                height: 46,
                                borderRadius: 10,
                                fontWeight: 800,
                                fontSize: 13,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 8,
                                boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                              }}
                              title="প্রেসক্রিপশন দেখুন (View Prescription)"
                            >
                              <CheckCircle size={16} /> ✓ প্রেসক্রিপশন সম্পন্ন (প্রেসক্রিপশন দেখুন)
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => navigate(`/admin/prescriptions/create?appointment_id=${currentlyServing.id}&return_to=/admin/serial-display`)}
                              className="admin-btn"
                              style={{
                                background: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)',
                                color: '#FFFFFF',
                                border: '1px solid rgba(255, 255, 255, 0.18)',
                                height: 46,
                                borderRadius: 10,
                                fontWeight: 800,
                                fontSize: 13,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 8,
                                boxShadow: '0 4px 14px rgba(59, 130, 246, 0.35)',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                              }}
                              title="এই রোগীর প্রেসক্রিপশন লিখুন"
                            >
                              <FileText size={16} /> 📝 প্রেসক্রিপশন লিখুন (Write Prescription)
                            </button>
                          )
                        )}

                        <div className="sdm-serving-actions" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                          <button
                            type="button"
                            onClick={() => handleComplete(currentlyServing.id)}
                            disabled={actionLoading}
                            className="admin-btn sdm-serving-btn"
                            style={{
                              background: '#10B981', color: '#fff', border: 'none',
                              height: 44, borderRadius: 10, fontWeight: 800, fontSize: 13,
                              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                              boxShadow: '0 4px 14px rgba(16,185,129,0.3)', cursor: 'pointer'
                            }}
                          >
                            <CheckCircle size={16} /> সম্পন্ন করুন
                          </button>
                          {(() => {
                            const hasPrescription = Boolean(currentlyServing.has_prescription || currentlyServing.prescription_id)
                            return (
                              <button
                                type="button"
                                onClick={() => handleNoShow(currentlyServing.id)}
                                disabled={actionLoading || hasPrescription}
                                className="admin-btn sdm-serving-btn"
                                style={{
                                  background: hasPrescription ? 'rgba(255, 255, 255, 0.08)' : '#EF4444',
                                  color: hasPrescription ? '#94A3B8' : '#fff',
                                  border: hasPrescription ? '1px solid rgba(255, 255, 255, 0.12)' : 'none',
                                  height: 44,
                                  borderRadius: 10,
                                  fontWeight: 800,
                                  fontSize: 13,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: 6,
                                  boxShadow: hasPrescription ? 'none' : '0 4px 14px rgba(239,68,68,0.3)',
                                  cursor: hasPrescription ? 'not-allowed' : 'pointer',
                                  opacity: hasPrescription ? 0.65 : 1,
                                  transition: 'all 0.2s ease'
                                }}
                                title={hasPrescription ? 'প্রেসক্রিপশন তৈরি হওয়ায় অনুপস্থিত মার্ক করা সম্ভব নয়' : 'অনুপস্থিত (No-Show)'}
                              >
                                <UserX size={16} /> অনুপস্থিত
                              </button>
                            )
                          })()}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '28px 16px', background: 'rgba(255, 255, 255, 0.03)', borderRadius: 16, border: '1px dashed rgba(255, 255, 255, 0.12)', margin: '8px 0 16px' }}>
                      <div style={{
                        width: 54, height: 54, borderRadius: '50%',
                        background: 'rgba(0, 184, 117, 0.12)', color: '#34D399',
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        marginBottom: 12, border: '1px solid rgba(52, 211, 153, 0.25)'
                      }}>
                        <Users size={26} />
                      </div>
                      <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#FFFFFF' }}>
                        বর্তমানে কোনো রোগী ডাকা হয়নি
                      </h3>
                      <p style={{ margin: '6px 0 0', fontSize: 13, color: '#94A3B8', fontWeight: 500 }}>
                        পরবর্তী রোগীকে চেম্বারে ডাকতে নিচের <strong style={{ color: '#34D399' }}>'পরবর্তী সিরিয়াল ডাকুন'</strong> বাটনে চাপ দিন।
                      </p>
                    </div>
                  )}

                  {/* Primary Next Patient Call Trigger & Quick Break Button */}
                  <div className="sdm-primary-call-row" style={{ display: 'flex', gap: 10, marginTop: 16, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                    <button
                      type="button"
                      onClick={() => handleCallNext()}
                      disabled={actionLoading || waitingPatients.length === 0 || currentChamberQueue.chamber?.is_on_break}
                      className="admin-btn sdm-call-next-btn"
                      style={{
                        flex: 1,
                        minWidth: 0,
                        height: 48,
                        background: 'linear-gradient(135deg, #00B875 0%, #059669 100%)',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: 12,
                        fontWeight: 800,
                        fontSize: 14,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        boxShadow: '0 6px 18px rgba(0, 184, 117, 0.35)',
                        cursor: waitingPatients.length === 0 || currentChamberQueue.chamber?.is_on_break ? 'not-allowed' : 'pointer',
                        opacity: waitingPatients.length === 0 || currentChamberQueue.chamber?.is_on_break ? 0.6 : 1
                      }}
                    >
                      <Play size={17} fill="#FFFFFF" style={{ flexShrink: 0 }} /> পরবর্তী সিরিয়াল ডাকুন {nextInLine ? `(${formatSerial3(nextInLine.serial_number)})` : ''}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenBreakModal()}
                      className="admin-btn sdm-break-trigger-btn"
                      style={{
                        height: 48,
                        padding: '0 16px',
                        borderRadius: 12,
                        flexShrink: 0,
                        background: (currentChamberQueue.chamber?.is_on_break && !isDismissingBreakBanner) ? '#F59E0B' : 'rgba(255,255,255,0.08)',
                        color: (currentChamberQueue.chamber?.is_on_break && !isDismissingBreakBanner) ? '#000000' : '#FFFFFF',
                        border: (currentChamberQueue.chamber?.is_on_break && !isDismissingBreakBanner) ? '1px solid #F59E0B' : '1px solid rgba(255,255,255,0.15)',
                        fontWeight: 800,
                        fontSize: 13,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        cursor: 'pointer',
                        transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
                      }}
                      title={(currentChamberQueue.chamber?.is_on_break && !isDismissingBreakBanner) ? 'বিরতি সেটিংস' : 'সেশন বিরতি দিন'}
                    >
                      <Coffee size={17} />
                      {(currentChamberQueue.chamber?.is_on_break && !isDismissingBreakBanner) ? 'বিরতি চলছে' : 'বিরতি'}
                    </button>
                  </div>
                </div>

                {/* Next in Line Preview Box */}
                {nextInLine && (
                  <div className="admin-card sdm-next-inline-card" style={{ padding: '16px 20px', borderLeft: '4px solid #3B82F6' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: 11, fontWeight: 800, color: '#3B82F6', textTransform: 'uppercase' }}>
                          পরবর্তী অপেক্ষমাণ রোগী (NEXT IN LINE)
                        </div>
                        <div className="sdm-next-inline-name" style={{ fontSize: 16, fontWeight: 800, color: 'var(--admin-text)', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          সিরিয়াল {formatSerial3(nextInLine.serial_number)} — {nextInLine.patient_name}
                        </div>
                      </div>
                      <button
                        onClick={() => handleCallNext(nextInLine.id)}
                        disabled={actionLoading}
                        className="admin-btn admin-btn-sm admin-btn-primary"
                        style={{ borderRadius: 8, padding: '6px 14px', fontSize: 12, flexShrink: 0, whiteSpace: 'nowrap' }}
                      >
                        এখনই ডাকুন
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Waiting Queue List & History */}
              <div className="sdm-col-stack" style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
                {/* Waiting Patients List Table */}
                <div className="admin-card" style={{ flex: 1 }}>
                  <div className="admin-card-header sdm-card-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 className="admin-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Users size={18} color="#00B875" /> অপেক্ষমাণ কিউ তালিকা
                    </h3>
                    <span style={{ fontSize: 12, fontWeight: 800, background: 'rgba(0, 184, 117, 0.1)', color: '#00B875', padding: '4px 10px', borderRadius: 20, whiteSpace: 'nowrap' }}>
                      {toBn(waitingPatients.length)} জন লাইনে
                    </span>
                  </div>

                  <div className="admin-card-body sdm-wait-body" style={{ padding: 0, maxHeight: 360, overflowY: 'auto' }}>
                    {waitingPatients.length === 0 ? (
                      <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--admin-text-muted)' }}>
                        <div style={{ fontSize: 32, marginBottom: 8 }}>🎉</div>
                        <div style={{ fontWeight: 700 }}>বর্তমানে কোনো অপেক্ষমাণ রোগী নেই</div>
                      </div>
                    ) : (
                      <>
                        <table className="admin-table sdm-wait-desktop-table">
                          <thead>
                            <tr>
                              <th style={{ width: 80 }}>সিরিয়াল</th>
                              <th>রোগীর নাম</th>
                              <th>সময় / বয়স</th>
                              <th style={{ textAlign: 'right' }}>একশন</th>
                            </tr>
                          </thead>
                          <tbody>
                            {waitingPatients.map((p, idx) => (
                              <tr key={p.id}>
                                <td>
                                  <span style={{
                                    display: 'inline-block', padding: '4px 10px', borderRadius: 8,
                                    background: idx === 0 ? 'rgba(0, 184, 117, 0.15)' : 'var(--admin-bg)',
                                    color: idx === 0 ? '#00B875' : 'var(--admin-text)',
                                    fontWeight: 800, fontSize: 13,
                                    fontFamily: 'monospace'
                                  }}>
                                    {formatSerial3(p.serial_number)}
                                  </span>
                                </td>
                                <td>
                                  <div style={{ fontWeight: 700, color: 'var(--admin-text)' }}>{p.patient_name}</div>
                                  {p.estimated_wait_minutes > 0 && (
                                    <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                                      আনুমানিক ডাক: ~{toBn(Math.max(5, p.estimated_wait_minutes - 5))}–{toBn(p.estimated_wait_minutes)} মি. পর
                                    </div>
                                  )}
                                </td>
                                <td>
                                  <div style={{ fontSize: 12, color: 'var(--admin-text)', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                    <span>{p.appointment_time ? formatTime12h(p.appointment_time) : '—'}</span>
                                    {p.patient_age && (
                                      <span style={{ fontSize: 11, color: 'var(--admin-text-muted)' }}>
                                        • {toBn(p.patient_age)} বছর
                                      </span>
                                    )}
                                  </div>
                                  {(() => {
                                    const waitBadge = isSelectedDateToday ? getPatientActualWaitBadge(p, currentChamberQueue.chamber?.start_time) : null
                                    if (!waitBadge) return null
                                    return (
                                      <div style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 4,
                                        marginTop: 4,
                                        padding: '2px 8px',
                                        borderRadius: 6,
                                        fontSize: 10.5,
                                        fontWeight: 700,
                                        color: waitBadge.color,
                                        background: waitBadge.bg,
                                        border: `1px solid ${waitBadge.border}`
                                      }}>
                                        {waitBadge.severity === 'high' ? '🔴' : waitBadge.severity === 'medium' ? '⚠️' : waitBadge.severity === 'low' ? '⌛' : '🟢'} {waitBadge.text}
                                      </div>
                                    )
                                  })()}
                                </td>
                                <td style={{ textAlign: 'right' }}>
                                  <button
                                    onClick={() => handleCallNext(p.id)}
                                    disabled={actionLoading}
                                    className="admin-btn admin-btn-sm admin-btn-outline"
                                    style={{ borderRadius: 8, padding: '4px 10px', fontSize: 11 }}
                                  >
                                    ডাকুন
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>

                        {/* Mobile Native Waiting Queue Cards */}
                        <div className="sdm-wait-mobile-list">
                          {waitingPatients.map((p, idx) => {
                            const waitBadge = isSelectedDateToday ? getPatientActualWaitBadge(p, currentChamberQueue.chamber?.start_time) : null
                            return (
                              <div key={p.id} className={`sdm-wait-mob-card ${idx === 0 ? 'is-next' : ''}`}>
                                <div className={`sdm-wait-mob-serial ${idx === 0 ? 'is-next' : ''}`}>
                                  {formatSerial3(p.serial_number)}
                                </div>
                                <div className="sdm-wait-mob-info">
                                  <div className="sdm-wait-mob-name">{p.patient_name}</div>
                                  <div className="sdm-wait-mob-meta">
                                    <span>{p.appointment_time ? formatTime12h(p.appointment_time) : '—'}</span>
                                    {p.patient_age && <span>• {toBn(p.patient_age)} বছর</span>}
                                    {p.estimated_wait_minutes > 0 && (
                                      <span>• ~{toBn(Math.max(5, p.estimated_wait_minutes - 5))}–{toBn(p.estimated_wait_minutes)} মি.</span>
                                    )}
                                  </div>
                                  {waitBadge && (
                                    <div
                                      className="sdm-wait-mob-badge"
                                      style={{
                                        color: waitBadge.color,
                                        background: waitBadge.bg,
                                        borderColor: waitBadge.border
                                      }}
                                    >
                                      {waitBadge.severity === 'high' ? '🔴' : waitBadge.severity === 'medium' ? '⚠️' : waitBadge.severity === 'low' ? '⌛' : '🟢'} {waitBadge.text}
                                    </div>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleCallNext(p.id)}
                                  disabled={actionLoading}
                                  className={`admin-btn admin-btn-sm sdm-wait-mob-call ${idx === 0 ? 'admin-btn-primary' : 'admin-btn-outline'}`}
                                >
                                  ডাকুন
                                </button>
                              </div>
                            )
                          })}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Completed Patients Summary Box */}
                {completedPatients.length > 0 && (
                  <div className="admin-card">
                    <div className="admin-card-header sdm-card-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3 className="admin-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#10B981' }}>
                        <CheckCircle2 size={16} /> সম্পন্ন পরামর্শ ({toBn(completedPatients.length)})
                      </h3>
                    </div>
                    <div className="admin-card-body" style={{ padding: 0, maxHeight: 210, overflowY: 'auto' }}>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        {completedPatients.map((p) => (
                          <div key={p.id} className="sdm-history-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '8px 16px', borderBottom: '1px solid var(--admin-border)' }}>
                            <div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
                              <span style={{ fontWeight: 800, color: '#10B981', fontFamily: 'monospace', flexShrink: 0 }}>{formatSerial3(p.serial_number)}</span>
                              <span style={{ fontSize: 13, color: 'var(--admin-text)', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.patient_name}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                              <span style={{ fontSize: 11, color: 'var(--admin-text-muted)', whiteSpace: 'nowrap' }}>
                                {p.serving_completed_at ? new Date(p.serving_completed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'সম্পন্ন'}
                              </span>
                              {!isManager && (isDoctor || isAdmin) && (
                                (p.has_prescription || p.prescription_id) ? (
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/admin/prescriptions/view/${p.prescription_id || p.id}?return_to=/admin/serial-display`)}
                                    className="admin-btn admin-btn-sm"
                                    style={{
                                      borderRadius: 6, padding: '3px 8px', fontSize: 11, fontWeight: 700,
                                      background: 'rgba(16,185,129,0.12)', color: '#10B981', border: '1px solid rgba(16,185,129,0.3)',
                                      display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer', whiteSpace: 'nowrap'
                                    }}
                                    title="প্রেসক্রিপশন দেখুন"
                                  >
                                    <CheckCircle size={12} /> Rx (দেখুন)
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/admin/prescriptions/create?appointment_id=${p.id}&return_to=/admin/serial-display`)}
                                    className="admin-btn admin-btn-sm"
                                    style={{
                                      borderRadius: 6, padding: '3px 8px', fontSize: 11, fontWeight: 700,
                                      background: 'rgba(59,130,246,0.1)', color: '#3B82F6', border: '1px solid rgba(59,130,246,0.25)',
                                      display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer', whiteSpace: 'nowrap'
                                    }}
                                    title="প্রেসক্রিপশন লিখুন"
                                  >
                                    <FileText size={12} /> + Rx
                                  </button>
                                )
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* No-Show / Missed Patients Box */}
                {noShowPatients.length > 0 && (
                  <div className="admin-card">
                    <div className="admin-card-header sdm-card-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3 className="admin-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#EF4444' }}>
                        <UserX size={16} /> অনুপস্থিত রোগী ({toBn(noShowPatients.length)})
                      </h3>
                    </div>
                    <div className="admin-card-body" style={{ padding: 0 }}>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        {noShowPatients.map((p) => (
                          <div key={p.id} className="sdm-history-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '10px 16px', borderBottom: '1px solid var(--admin-border)' }}>
                            <div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
                              <span style={{ fontWeight: 800, color: 'var(--admin-text)', fontFamily: 'monospace', flexShrink: 0 }}>{formatSerial3(p.serial_number)}</span>
                              <span style={{ fontSize: 13, color: 'var(--admin-text)', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.patient_name}</span>
                            </div>
                            <button
                              onClick={() => handleRecall(p.id)}
                              disabled={actionLoading}
                              className="admin-btn admin-btn-sm admin-btn-outline"
                              style={{ borderRadius: 8, fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0, whiteSpace: 'nowrap' }}
                            >
                              <RotateCcw size={12} /> কিউ-তে আনুন
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── View Mode 2: Chamber Overview Live Grid ── */}
      {viewMode === 'overview' && (
        <div>
          <div className="sdm-overview-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h3 className="sdm-overview-title" style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, color: 'var(--admin-text)' }}>
                {isDoctorOnly ? 'আপনার চেম্বার সেশন ওভারভিউ' : 'হাসপাতাল ওভারভিউ ও টিভি ডিসপ্লে প্রিভিউ'}
              </h3>
              {isDoctorOnly && (
                <div style={{
                  display: 'inline-flex',
                  background: 'var(--admin-bg)',
                  borderRadius: 8,
                  padding: 2,
                  border: '1px solid var(--admin-border)',
                  gap: 3
                }}>
                  <button
                    type="button"
                    onClick={() => setChamberFilterMode('today_only')}
                    style={{
                      padding: '4px 10px',
                      fontSize: 11,
                      fontWeight: 800,
                      borderRadius: 6,
                      border: 'none',
                      cursor: 'pointer',
                      background: chamberFilterMode === 'today_only' ? '#00B875' : 'transparent',
                      color: chamberFilterMode === 'today_only' ? '#FFFFFF' : 'var(--admin-text)',
                      transition: 'all 0.15s'
                    }}
                  >
                    আজকের সেশন ({toBn(todayOnlyChambers.length)} টি)
                  </button>
                  <button
                    type="button"
                    onClick={() => setChamberFilterMode('all')}
                    style={{
                      padding: '4px 10px',
                      fontSize: 11,
                      fontWeight: 800,
                      borderRadius: 6,
                      border: 'none',
                      cursor: 'pointer',
                      background: chamberFilterMode === 'all' ? '#00B875' : 'transparent',
                      color: chamberFilterMode === 'all' ? '#FFFFFF' : 'var(--admin-text)',
                      transition: 'all 0.15s'
                    }}
                  >
                    সব দিনের শিডিউল ({toBn(dedupedList.length)} টি)
                  </button>
                </div>
              )}
            </div>
            <a
              href={isDoctorOnly && singleTvUrl ? singleTvUrl : hospitalTvUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="admin-btn admin-btn-primary sdm-overview-tv-btn"
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none', borderRadius: 10 }}
            >
              <Maximize2 size={16} /> ফুলস্ক্রিন টিভি বোর্ড খুলুন
            </a>
          </div>

          {displayedDoctorsList.length === 0 ? (
            <div style={{ padding: '32px', background: 'var(--admin-card-bg)', borderRadius: 12, border: '1px dashed var(--admin-border)', width: '100%', textAlign: 'center', color: 'var(--admin-text-muted)' }}>
              {isDoctorOnly ? (
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>
                    নির্বাচিত তারিখে ({formatDateBn(selectedDate)} - {selectedDayBn}) আপনার কোনো সক্রিয় চেম্বার শিডিউল নেই।
                  </div>
                  <button
                    type="button"
                    onClick={() => setChamberFilterMode('all')}
                    style={{
                      marginTop: 10,
                      background: '#00B875',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 8,
                      padding: '6px 14px',
                      fontWeight: 800,
                      fontSize: 12,
                      cursor: 'pointer'
                    }}
                  >
                    সকল দিনের শিডিউল দেখুন ({toBn(dedupedList.length)} টি)
                  </button>
                </div>
              ) : (
                'এই হাসপাতালে নির্বাচিত তারিখে কোনো সক্রিয় চেম্বার শিডিউল পাওয়া যায়নি।'
              )}
            </div>
          ) : (
            <div className="sdm-overview-grid" style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: 20
            }}>
            {displayedDoctorsList.map((dq) => {
              const serving = dq.currently_serving
              const waitingCount = dq.statistics?.total_waiting || 0
              const isServing = !!serving
              const chamberDay = dq.chamber?.day || ''
              const chamberDayBn = getDayNameBn(chamberDay)
              const isTodaySession = chamberDay.toLowerCase() === selectedDayOfWeek.toLowerCase() || dq.is_scheduled_today

              return (
                <div
                  key={dq.chamber?.id}
                  className="admin-card"
                  style={{
                    padding: '20px',
                    borderTop: isServing ? '4px solid #00B875' : (isTodaySession ? '4px solid #3B82F6' : '4px solid #94A3B8'),
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 16
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <h4 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: 'var(--admin-text)' }}>
                          {isDoctorOnly 
                            ? getChamberDisplayName(dq) 
                            : (dq.doctor?.name || dq.doctor?.name_bn)}
                        </h4>
                        <div style={{ fontSize: 12, color: '#00B875', fontWeight: 700, marginTop: 2 }}>
                          {isDoctorOnly ? `${chamberDayBn} • ${formatTime12h(dq.chamber?.start_time)} - ${formatTime12h(dq.chamber?.end_time)}` : (dq.doctor?.specialty?.name_bn || dq.doctor?.specialty?.name || 'বিশেষজ্ঞ')}
                        </div>
                      </div>
                      {dq.chamber?.room_number && (
                        <span style={{ fontSize: 12, fontWeight: 800, padding: '4px 10px', borderRadius: 8, background: '#0F172A', color: '#38BDF8' }}>
                          রুম {toBn(dq.chamber.room_number)}
                        </span>
                      )}
                    </div>

                    {/* Live Serial Box or Break Box */}
                    {dq.chamber?.is_on_break ? (
                      <div style={{
                        margin: '16px 0',
                        padding: '16px',
                        borderRadius: 12,
                        background: '#FEF3C7',
                        border: '1.5px solid #F59E0B',
                        textAlign: 'center'
                      }}>
                        <div style={{ fontSize: 11, fontWeight: 800, color: '#B45309', textTransform: 'uppercase' }}>
                          ⏸️ সাময়িক বিরতি চলছে
                        </div>
                        <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#92400E', margin: '4px 0' }}>
                          {dq.chamber.break_reason || 'সেশন বিরতি'}
                        </div>
                        {dq.chamber.break_resume_time && (
                          <div style={{ fontSize: 12, fontWeight: 700, color: '#B45309' }}>
                            সময়: {dq.chamber.break_resume_time}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div style={{
                        margin: '16px 0',
                        padding: '16px',
                        borderRadius: 12,
                        background: isServing ? 'rgba(0, 184, 117, 0.08)' : 'var(--admin-bg)',
                        border: isServing ? '1.5px solid rgba(0, 184, 117, 0.3)' : '1px solid var(--admin-border)',
                        textAlign: 'center'
                      }}>
                        <div style={{ fontSize: 11, fontWeight: 800, color: isServing ? '#00B875' : 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
                          {isServing ? 'বর্তমান সিরিয়াল' : (isTodaySession ? 'সেশন স্ট্যাটাস' : `শিডিউল: ${chamberDayBn}`)}
                        </div>
                        <div style={{ fontSize: '2.5rem', fontWeight: 900, color: isServing ? '#00B875' : 'var(--admin-text-muted)', margin: '4px 0', fontFamily: 'monospace' }}>
                          {isServing ? formatSerial3(serving.serial_number) : (isTodaySession ? 'বিশ্রামে' : 'অফ-ডে')}
                        </div>
                        {serving && (
                          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--admin-text)' }}>
                            {serving.patient_name}
                          </div>
                        )}
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--admin-text-muted)', fontWeight: 600 }}>
                      <span>অপেক্ষমাণ: <strong style={{ color: '#F59E0B' }}>{toBn(waitingCount)} জন</strong></span>
                      <span>সম্পন্ন: <strong style={{ color: '#10B981' }}>{toBn(dq.statistics?.total_completed || 0)} জন</strong></span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, paddingTop: 12, borderTop: '1px solid var(--admin-border)' }}>
                    <button
                      onClick={() => {
                        setSelectedChamberId(dq.chamber?.id?.toString())
                        setViewMode('controller')
                      }}
                      className="admin-btn admin-btn-sm admin-btn-primary"
                      style={{ flex: 1, borderRadius: 8, fontSize: 12 }}
                    >
                      সিরিয়াল পরিচালনা
                    </button>
                    <button
                      onClick={() => handleOpenBreakModal(dq)}
                      className="admin-btn admin-btn-sm"
                      style={{
                        borderRadius: 8,
                        fontSize: 12,
                        background: dq.chamber?.is_on_break ? '#FEF3C7' : 'var(--admin-bg)',
                        color: dq.chamber?.is_on_break ? '#92400E' : 'var(--admin-text)',
                        border: dq.chamber?.is_on_break ? '1px solid #F59E0B' : '1px solid var(--admin-border)',
                        padding: '0 10px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4
                      }}
                      title="বিরতি ও নোটিশ কন্ট্রোল"
                    >
                      <Coffee size={13} />
                    </button>
                    {dq.chamber?.display_token && (
                      <a
                        href={`${window.location.origin}/display/${dq.chamber.display_token}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="admin-btn admin-btn-sm admin-btn-outline"
                        style={{ borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 10px', textDecoration: 'none' }}
                        title="টিভি স্ক্রিন"
                      >
                        <Tv size={14} />
                      </a>
                    )}
                  </div>
                </div>
              )
            })}
            </div>
          )}
        </div>
      )}

      {/* ── Session Break & Notice Modal ── */}
      {showBreakModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) handleCloseBreakModalSmooth()
            }}
            className={`sdm-modal-backdrop ${isClosingBreakModal ? 'break-modal-backdrop-out' : 'break-modal-backdrop-in'}`}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0,0,0,0.65)',
              backdropFilter: 'blur(5px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
              padding: '16px'
            }}
          >
            <div
              className={`sdm-modal-sheet ${isClosingBreakModal ? 'break-modal-content-out' : 'break-modal-content-in'}`}
              style={{
                background: 'var(--admin-card-bg)',
                width: '100%',
                maxWidth: 540,
                maxHeight: '92vh',
                borderRadius: 20,
                border: '1px solid var(--admin-border)',
                boxShadow: '0 25px 60px rgba(0,0,0,0.35)',
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden'
              }}
            >
            {/* Modal Sticky Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '16px 22px',
              borderBottom: '1px solid var(--admin-border)',
              background: 'var(--admin-card-bg)',
              flexShrink: 0
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: 'rgba(245, 158, 11, 0.15)',
                  color: '#F59E0B',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Coffee size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: 'var(--admin-text)' }}>
                    সেশন সাময়িক বিরতি ও নোটিশ কন্ট্রোল
                  </h3>
                  <p style={{ margin: 0, fontSize: 11, color: 'var(--admin-text-muted)', fontWeight: 600 }}>
                    টিভি ডিসপ্লে বোর্ডে বিরতির কারণ ও সম্ভাব্য সময় দেখান
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseBreakModalSmooth}
                style={{
                  background: 'var(--admin-bg)',
                  border: '1px solid var(--admin-border)',
                  borderRadius: '50%',
                  width: 30,
                  height: 30,
                  color: 'var(--admin-text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div style={{
              padding: '16px 22px',
              overflowY: 'auto',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              gap: 14
            }}>
              {/* If Currently on Break: Top Active Banner */}
              {(breakTargetChamber?.chamber?.is_on_break || currentChamberQueue?.chamber?.is_on_break) && (
                <div className="sdm-modal-active-break" style={{
                  background: 'linear-gradient(135deg, #FEF3C7 0%, #FFFBEB 100%)',
                  border: '1.5px solid #F59E0B',
                  borderRadius: 12,
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#F59E0B', display: 'inline-block' }} className="pulse-anim" />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#92400E' }}>
                        বর্তমানে সেশন বিরতি লাইভ রয়েছে
                      </div>
                      <div style={{ fontSize: 11, color: '#B45309', fontWeight: 600 }}>
                        কারণ: {breakTargetChamber?.chamber?.break_reason || currentChamberQueue?.chamber?.break_reason} ({breakTargetChamber?.chamber?.break_resume_time || currentChamberQueue?.chamber?.break_resume_time})
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleEndBreak(breakTargetChamber?.chamber?.id || currentChamberQueue?.chamber?.id)}
                    disabled={isEndingBreak}
                    className="admin-btn admin-btn-sm"
                    style={{
                      background: '#059669',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 8,
                      fontWeight: 800,
                      fontSize: 12,
                      padding: '7px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      cursor: isEndingBreak ? 'not-allowed' : 'pointer',
                      flexShrink: 0,
                      opacity: isEndingBreak ? 0.75 : 1
                    }}
                  >
                    {isEndingBreak ? (
                      <>
                        <RefreshCw size={13} className="spin-anim" /> সেশন চালু হচ্ছে...
                      </>
                    ) : (
                      <>
                        <PlayCircle size={14} /> বিরতি শেষ করুন
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Selected Doctor & Chamber Info */}
              <div style={{
                background: 'var(--admin-bg)',
                padding: '10px 14px',
                borderRadius: 12,
                border: '1px solid var(--admin-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--admin-text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                    ডাক্তার ও চেম্বার:
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--admin-text)', marginTop: 2 }}>
                    {breakTargetChamber?.doctor?.name || breakTargetChamber?.doctor?.name_bn || currentChamberQueue?.doctor?.name || currentChamberQueue?.doctor?.name_bn} 
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#00B875', marginLeft: 8 }}>
                      ({breakTargetChamber?.chamber?.hospital_name || currentHospital?.name || 'হাসপাতাল চেম্বার'})
                    </span>
                  </div>
                </div>
                {breakTargetChamber?.chamber?.room_number && (
                  <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 6, background: '#0F172A', color: '#38BDF8' }}>
                    রুম {toBn(breakTargetChamber.chamber.room_number)}
                  </span>
                )}
              </div>

              {/* Presets: Reason Selection */}
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 800, color: 'var(--admin-text)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.3px' }}>
                  ১. বিরতির কারণ নির্বাচন করুন (Break Reason)
                </label>
                <div className="sdm-break-reason-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                  {[
                    { label: '🕌 নামাজের বিরতি', value: 'নামাজের বিরতি' },
                    { label: '🍽️ লাঞ্চ বিরতি', value: 'লাঞ্চ বিরতি' },
                    { label: '🏥 অপারেশন থিয়েটার', value: 'অপারেশন থিয়েটার (OT)' },
                    { label: '☕ চা / নাস্তা বিরতি', value: 'চা বিরতি' },
                    { label: '🚨 জরুরি রোগী / কল', value: 'জরুরি কল' },
                    { label: '✍️ সাধারণ বিরতি', value: 'সাময়িক বিরতি' },
                  ].map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setBreakReason(item.value)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: 10,
                        border: breakReason === item.value ? '2px solid #00B875' : '1px solid var(--admin-border)',
                        background: breakReason === item.value ? 'rgba(0, 184, 117, 0.1)' : 'var(--admin-bg)',
                        color: breakReason === item.value ? '#00B875' : 'var(--admin-text)',
                        fontWeight: breakReason === item.value ? 800 : 600,
                        fontSize: 12,
                        textAlign: 'left',
                        cursor: 'pointer',
                        transition: 'all 0.15s'
                      }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Presets: Estimated Resume Time */}
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 800, color: 'var(--admin-text)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.3px' }}>
                  ২. আনুমানিক ফেরার / শুরু হওয়ার সময় (Estimated Return Time)
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                  {['১০ মিনিট পর', '১৫ মিনিট পর', '২০ মিনিট পর', '৩০ মিনিট পর', '৪৫ মিনিট পর', '১ ঘণ্টা পর'].map((time) => (
                    <button
                      key={time}
                      type="button"
                      onClick={() => setBreakResumeTime(time)}
                      style={{
                        padding: '5px 10px',
                        borderRadius: 8,
                        border: breakResumeTime === time ? '1.5px solid #F59E0B' : '1px solid var(--admin-border)',
                        background: breakResumeTime === time ? '#FEF3C7' : 'var(--admin-bg)',
                        color: breakResumeTime === time ? '#92400E' : 'var(--admin-text)',
                        fontWeight: breakResumeTime === time ? 800 : 600,
                        fontSize: 11,
                        cursor: 'pointer'
                      }}
                    >
                      {time}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="বা নির্দিষ্ট সময় লিখুন (যেমন: ০২:৩০ PM বা ২০ মিনিট)"
                  value={breakResumeTime}
                  onChange={(e) => setBreakResumeTime(e.target.value)}
                  className="admin-form-input"
                  style={{ width: '100%', height: 36, fontSize: 12, borderRadius: 8 }}
                />
              </div>

              {/* Custom Message Field */}
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 800, color: 'var(--admin-text)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.3px' }}>
                  ৩. অতিরিক্ত বার্তা / নোটিশ (ঐচ্ছিক)
                </label>
                <textarea
                  rows={2}
                  placeholder="যেমন: জরুরি অপারেশনের জন্য সেশন সাময়িক বন্ধ রয়েছে। অনুগ্রহ করে অপেক্ষা করুন।"
                  value={breakCustomMessage}
                  onChange={(e) => setBreakCustomMessage(e.target.value)}
                  className="admin-form-input"
                  style={{ width: '100%', fontSize: 12, borderRadius: 8, padding: '8px 12px' }}
                />
              </div>
            </div>

            {/* Modal Clean Sticky Footer */}
            <div className="sdm-modal-footer" style={{
              display: 'flex',
              gap: 10,
              justifyContent: 'flex-end',
              alignItems: 'center',
              padding: '14px 22px',
              borderTop: '1px solid var(--admin-border)',
              background: 'var(--admin-bg)',
              flexShrink: 0
            }}>
              <button
                type="button"
                onClick={handleCloseBreakModalSmooth}
                className="admin-btn admin-btn-outline"
                style={{ height: 40, padding: '0 18px', borderRadius: 10, fontSize: 13, fontWeight: 700 }}
              >
                বাতিল
              </button>

              <button
                type="button"
                onClick={handleSaveBreak}
                disabled={isSavingBreak}
                className="admin-btn"
                style={{
                  background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
                  color: '#fff',
                  border: 'none',
                  height: 40,
                  padding: '0 20px',
                  borderRadius: 10,
                  fontWeight: 800,
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  boxShadow: '0 4px 14px rgba(245,158,11,0.3)',
                  cursor: isSavingBreak ? 'not-allowed' : 'pointer',
                  opacity: isSavingBreak ? 0.75 : 1
                }}
              >
                {isSavingBreak ? (
                  <>
                    <RefreshCw size={15} className="spin-anim" /> ঘোষণা হচ্ছে...
                  </>
                ) : (
                  <>
                    <Radio size={15} /> বিরতি ঘোষণা ও টিভিতে দেখান
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── QR Code & Share Display Modal ── */}
      {showQrModal && (
        <div
          className="sdm-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowQrModal(false)
          }}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px',
            overflowY: 'auto'
          }}
        >
          <div className="sdm-qr-sheet" style={{
            background: 'var(--admin-card-bg)',
            width: '100%',
            maxWidth: 440,
            maxHeight: 'calc(100vh - 32px)',
            borderRadius: 20,
            padding: 24,
            border: '1px solid var(--admin-border)',
            boxShadow: '0 25px 60px rgba(0,0,0,0.4)',
            textAlign: 'center',
            overflowY: 'auto',
            margin: 'auto'
          }}>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--admin-text)' }}>
              {qrModalData.title}
            </h3>
            <p style={{ fontSize: 13, color: 'var(--admin-text-muted)', margin: '8px 0 16px' }}>
              স্মার্ট টিভি, অ্যান্ড্রয়েড টিভি অথবা ট্যাবলেটে ডিসপ্লে বোর্ড খুলতে নিচের কিউআর কোড স্ক্যান করুন।
            </p>

            {/* QR Image */}
            <div style={{
              background: '#fff',
              padding: 14,
              borderRadius: 16,
              display: 'inline-block',
              border: '2px solid #E2E8F0',
              marginBottom: 16
            }}>
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrModalData.url)}`}
                alt="Display QR Code"
                style={{ width: 170, height: 170, display: 'block' }}
              />
            </div>

            {/* URL Copy box */}
            <div style={{
              display: 'flex',
              gap: 8,
              background: 'var(--admin-bg)',
              padding: 6,
              borderRadius: 10,
              border: '1px solid var(--admin-border)',
              marginBottom: 16
            }}>
              <input
                type="text"
                readOnly
                value={qrModalData.url}
                style={{ flex: 1, border: 'none', background: 'transparent', outline: 'none', fontSize: 12, padding: '0 8px', color: 'var(--admin-text)' }}
              />
              <button
                onClick={() => copyToClipboard(qrModalData.url)}
                className="admin-btn admin-btn-sm admin-btn-primary"
                style={{ borderRadius: 8 }}
              >
                <Copy size={13} /> কপি
              </button>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <a
                href={qrModalData.url}
                target="_blank"
                rel="noopener noreferrer"
                className="admin-btn admin-btn-primary"
                style={{ flex: 1, height: 42, borderRadius: 10, textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 13 }}
              >
                <ExternalLink size={15} /> সরাসরি খুলুন
              </a>
              <button
                onClick={() => setShowQrModal(false)}
                className="admin-btn admin-btn-outline"
                style={{ height: 42, padding: '0 20px', borderRadius: 10, fontSize: 13 }}
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes pulseGlow {
          0% { opacity: 0.6; transform: scale(0.96); }
          50% { opacity: 1; transform: scale(1.04); }
          100% { opacity: 0.6; transform: scale(0.96); }
        }
        .pulse-anim { animation: pulseGlow 2s infinite ease-in-out; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
        .spin-anim { animation: spin 1s linear infinite; }
      `}} />
    </div>
  )
}
