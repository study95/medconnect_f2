import { useState, useEffect, useMemo } from 'react'
import { Container, Row, Col } from 'react-bootstrap'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import DoctorCard from '../components/common/DoctorCard'
import HospitalCard from '../components/common/HospitalCard'
import PatientLiveQueueSummaryCard from '../components/queue/PatientLiveQueueSummaryCard'
import { getMyProfile, updateMyProfile } from '../api/authApi'
import { getAppointments } from '../api/appointmentApi'
import useLocations from '../hooks/useLocations'
import useSpecialties from '../hooks/useSpecialties'
import { calculateAge, BLOOD_GROUPS, GENDERS } from '../utils/dateUtils'
import { getColor, getInitials } from '../utils/avatar'
import BreadcrumbHUD from '../components/common/BreadcrumbHUD'
import { 
  IconUser, IconMail, IconPhone, IconBriefcase, IconCalendar, 
  IconDroplet, IconStethoscope, IconBuildingHospital, IconBuildingStore, IconAmbulance,
  IconMapPin, IconEdit, IconLogout, IconX, IconCamera, 
  IconHeart, IconShieldCheck, IconCheck, IconSparkles,
  IconArrowRight, IconArrowLeft, IconActivity, IconBookmark, IconChevronDown, IconChevronUp, IconChevronRight,
  IconTicket, IconRefresh, IconLayoutGrid, IconCopy, IconAlertTriangle
} from '@tabler/icons-react'
import axiosInstance from '../api/axiosInstance'
import { getMediaUrl } from '../utils/mediaUtils'
import '../styles/auth.css'

const enToBn = { '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪', '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯' }
const toBnNum = (str) => str !== null && str !== undefined ? String(str).replace(/\d/g, d => enToBn[d] || d) : ''

const GENDER_BN = {
  male: 'পুরুষ',
  female: 'নারী',
  other: 'অন্যান্য',
  Male: 'পুরুষ',
  Female: 'নারী',
  Other: 'অন্যান্য'
}

function ProfilePage() {
  const { 
    user, userType, logout, fetchCurrentUser, isDoctor, isAdmin, isManager, isPatient, isAgent,
    isPendingVerification, loading: authLoading 
  } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { favoriteDoctors, favoriteHospitals } = useFavorites()

  // Redirect pending doctor or hospital applicants directly to the dedicated pending verification page
  useEffect(() => {
    if (!authLoading && isPendingVerification) {
      navigate('/pending-verification', { replace: true })
    }
  }, [authLoading, isPendingVerification, navigate])

  const initialTab = searchParams.get('tab') === 'favorites' ? 'favorites' : 'profile'
  const [mainTab, setMainTab] = useState(initialTab)
  const [favSubTab, setFavSubTab] = useState('doctors')

    // Mobile Sub-Page Screen State: null (main menu) | 'profile' | 'fav_doctors' | 'fav_hospitals'
  const [mobileSubView, setMobileSubView] = useState(searchParams.get('tab') === 'favorites' ? 'fav_doctors' : null)

  // Support ticket tracker state (mobile profile sub-page)
  const [profileTrackId, setProfileTrackId] = useState('')
  const [profileTrackResult, setProfileTrackResult] = useState(null)
  const [profileTrackError, setProfileTrackError] = useState('')
  const [profileTrackLoading, setProfileTrackLoading] = useState(false)
  const [showTrackerBox, setShowTrackerBox] = useState(false)

  const [appointments, setAppointments] = useState([])
  const [loadingAppointments, setLoadingAppointments] = useState(false)

  // Computed today's active appointment for live queue summary
  const activeTodayAppt = useMemo(() => {
    if (!isPatient && userType !== 'patient') return null
    if (!appointments || !Array.isArray(appointments)) return null
    const dNow = new Date()
    const today = `${dNow.getFullYear()}-${String(dNow.getMonth() + 1).padStart(2, '0')}-${String(dNow.getDate()).padStart(2, '0')}`
    return appointments.find(appt => {
      const rawDate = appt.appointment_date || appt.date || ''
      const str = String(rawDate).trim()
      let apptDate = str
      if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) {
        const d = new Date(str)
        if (!isNaN(d.getTime())) {
          apptDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
        } else {
          apptDate = str.split('T')[0].trim()
        }
      }
      const status = (appt.status || appt.queue_status || '').toLowerCase()
      const isCancelled = status === 'cancelled' || status === 'canceled'
      const isCompleted = status === 'completed'
      return apptDate === today && !isCancelled && !isCompleted
    })
  }, [appointments, isPatient, userType])

  useEffect(() => {
    if (searchParams.get('tab') === 'favorites') {
      setMainTab('favorites')
      setMobileSubView('fav_doctors')
    }
  }, [searchParams])

  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [profileData, setProfileData] = useState(null)
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('')
  const [saveErrorMsg, setSaveErrorMsg] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  // Auto-dismiss save success and error messages
  useEffect(() => {
    if (!saveSuccessMsg) return
    const timer = setTimeout(() => {
      setSaveSuccessMsg('')
    }, 4500)
    return () => clearTimeout(timer)
  }, [saveSuccessMsg])

  useEffect(() => {
    if (!saveErrorMsg) return
    const timer = setTimeout(() => {
      setSaveErrorMsg('')
    }, 6000)
    return () => clearTimeout(timer)
  }, [saveErrorMsg])

  const [form, setForm] = useState({
    name: '', email: '', mobile: '', occupation: '',
    date_of_birth: '', gender: '', blood_group: '',
    division_id: '', district_id: '', upazila_id: '', union_id: '',
    bmdc_number: '', nid: '',
    specialty: '', degree: '', workplace: '', fee: '', experience: '', bio: '',
    hospital_name: '', address: ''
  })
  const [photo, setPhoto] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(() => user?.photo || user?.agent?.photo || null)

  const {
    divisions, districts, upazilas, unions,
    setSelectedDivision, setSelectedDistrict, setSelectedUpazila, setSelectedUnion, setAllLocations,
    loadingDivisions, loadingDistricts, loadingUpazilas, loadingUnions
  } = useLocations()

  const { specialties, loading: loadingSpecialties } = useSpecialties()

  const ageInfo = calculateAge(form.date_of_birth)

  // Mobile support ticket form state
  const [ticketForm, setTicketForm] = useState({
    name: '',
    contact: '',
    category: 'অ্যাপয়েন্টমেন্ট সমস্যা',
    priority: 'সাধারণ',
    subject: '',
    message: ''
  })
  const [ticketSubmitting, setTicketSubmitting] = useState(false)
  const [submittedTicket, setSubmittedTicket] = useState(null)
  const [contactWarning, setContactWarning] = useState('')
  const [contactSuccess, setContactSuccess] = useState('')
  const [contactChecking, setContactChecking] = useState(false)
  const [copiedTicketId, setCopiedTicketId] = useState(false)
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false)
  const [priorityDropdownOpen, setPriorityDropdownOpen] = useState(false)
  const [supportView, setSupportView] = useState(null) // null=landing, 'new_ticket', 'tracking', 'list'
  const [userTickets, setUserTickets] = useState([])
  const [loadingUserTickets, setLoadingUserTickets] = useState(false)
  const [userTicketsError, setUserTicketsError] = useState('') // null=landing, 'new_ticket', 'tracking', 'list'

  // Mobile Sequential Navigation (Step 1: Main Menu -> Step 2: Sub-view -> Step 3: Support View)
  const openMobileSubView = (view) => {
    setMobileSubView(view)
    setSupportView(null)
    setEditing(false)
    window.history.pushState({ mobileSubView: view, supportView: null }, '')
  }

  const openSupportView = (subView) => {
    setSupportView(subView)
    window.history.pushState({ mobileSubView: 'support', supportView: subView }, '')
  }

  const handleMobileBack = () => {
    if (window.history.state?.mobileSubView) {
      window.history.back()
    } else {
      if (supportView) {
        setSupportView(null)
      } else if (mobileSubView) {
        setMobileSubView(null)
      }
    }
  }

  const handleMobileHome = () => {
    setMobileSubView(null)
    setSupportView(null)
    setEditing(false)
    if (window.history.state?.supportView) {
      window.history.go(-2)
    } else if (window.history.state?.mobileSubView) {
      window.history.go(-1)
    }
  }

  useEffect(() => {
    const handlePopState = (e) => {
      const state = e.state
      if (state && state.mobileSubView) {
        setMobileSubView(state.mobileSubView)
        setSupportView(state.supportView || null)
        if (state.mobileSubView !== 'profile') {
          setEditing(false)
        }
      } else {
        setMobileSubView(null)
        setSupportView(null)
        setEditing(false)
      }
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const getMobileHeaderTitle = () => {
    if (mobileSubView === 'profile') return 'প্রোফাইল বিবরণ'
    if (mobileSubView === 'fav_doctors') return 'পছন্দের ডাক্তার'
    if (mobileSubView === 'fav_hospitals') return 'পছন্দের হাসপাতাল'
    if (mobileSubView === 'support') {
      if (supportView === 'new_ticket') return 'নতুন টিকিট / অভিযোগ'
      if (supportView === 'list') return 'জমা দেওয়া টিকিট লিস্ট'
      if (supportView === 'tracking') return 'টিকিট ট্র্যাকিং'
      return 'সাপোর্ট / অভিযোগ পোর্টাল'
    }
    return ''
  }

  const lockedTicketName = (form.name || user?.name || '').trim()
  const lockedTicketContact = (form.mobile || form.email || user?.phone || user?.mobile || user?.email || '').trim()

  useEffect(() => {
    if (lockedTicketName || lockedTicketContact) {
      setTicketForm(prev => ({
        ...prev,
        name: lockedTicketName || prev.name,
        contact: lockedTicketContact || prev.contact
      }))
    }
  }, [lockedTicketName, lockedTicketContact])

  const checkContactRegistration = async (contactVal) => {
    if (!contactVal || contactVal.trim().length < 3) {
      setContactWarning('')
      setContactSuccess('')
      return
    }
    setContactChecking(true)
    try {
      const res = await axiosInstance.post('/services/check-contact', { contact: contactVal.trim() })
      if (res.data?.registered) {
        setContactWarning('')
        setContactSuccess(`নিবন্ধিত অ্যাকাউন্ট: ${res.data.name || 'সক্রিয় ব্যবহারকারী'}`)
      } else {
        setContactSuccess('')
        setContactWarning(res.data?.message || 'এই মোবাইল নম্বর বা ইমেইলটি সিস্টেমে নিবন্ধিত নেই।')
      }
    } catch {
      // ignore
    } finally {
      setContactChecking(false)
    }
  }

  const handleSupportTicketSubmit = async (e) => {
    e.preventDefault()
    const finalName = (lockedTicketName || ticketForm.name || '').trim()
    const finalContact = (lockedTicketContact || ticketForm.contact || '').trim()
    if (!finalName || !finalContact || !ticketForm.subject || !ticketForm.message) return
    setTicketSubmitting(true)
    setContactWarning('')

    try {
      const payload = {
        name: finalName,
        contact: finalContact,
        category: ticketForm.category,
        priority: ticketForm.priority,
        subject: ticketForm.subject.trim(),
        message: ticketForm.message.trim(),
      }
      
      const res = await axiosInstance.post('/services', payload)
      const ticketId = res.data?.ticket_number || ('TID-' + Math.floor(100000 + Math.random() * 900000))
      
      const newTicket = {
        id: ticketId,
        ...ticketForm,
        status: 'অপেক্ষমাণ (Pending)',
        date: new Date().toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' }),
        estimatedTime: '২ ঘণ্টা'
      }
      
      setSubmittedTicket(newTicket)
      setTicketForm({
        name: lockedTicketName,
        contact: lockedTicketContact,
        category: 'অ্যাপয়েন্টমেন্ট সমস্যা',
        priority: 'সাধারণ',
        subject: '',
        message: ''
      })
      setContactWarning('')
      setContactSuccess('')
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'টিকিট সাবমিট করা সম্ভব হয়নি।'
      setContactWarning(errorMsg)
    } finally {
      setTicketSubmitting(false)
    }
  }

  const handleCopyTicketId = (text) => {
    navigator.clipboard.writeText(text)
    setCopiedTicketId(true)
    setTimeout(() => setCopiedTicketId(false), 2000)
  }

  const loadUserTickets = async () => {
    const contactVal = form.mobile || form.email || user?.phone || user?.email || user?.mobile || ''
    const userIdVal = user?.id || null
    setLoadingUserTickets(true)
    setUserTicketsError('')
    try {
      const res = await axiosInstance.post('/services/my-tickets', {
        contact: contactVal,
        user_id: userIdVal
      })
      const list = Array.isArray(res.data?.data) ? res.data.data : []
      setUserTickets(list)
    } catch (err) {
      setUserTicketsError(err.response?.data?.message || 'টিকিট তালিকা লোড করা যায়নি।')
    } finally {
      setLoadingUserTickets(false)
    }
  }

  const handleTrackTicket = async () => {
    if (!profileTrackId || !profileTrackId.trim()) return
    setProfileTrackLoading(true)
    setProfileTrackError('')
    setProfileTrackResult(null)
    try {
      const cleanId = profileTrackId.trim()
      const res = await axiosInstance.get(`/services/track/${cleanId}`)
      if (res.data && res.data.data) {
        setProfileTrackResult(res.data.data)
      } else if (res.data) {
        setProfileTrackResult(res.data)
      }
    } catch (err) {
      setProfileTrackError(err.response?.data?.message || 'টিকিট খুঁজে পাওয়া যায়নি। আইডিটি সঠিক কিনা যাচাই করুন।')
    } finally {
      setProfileTrackLoading(false)
    }
  }

  useEffect(() => {
    loadProfile()
    loadAppointmentsList()
  }, [])

  const loadAppointmentsList = async () => {
    setLoadingAppointments(true)
    try {
      const res = await getAppointments()
      let raw = res.data
      if (raw && raw.data) raw = raw.data
      if (raw && raw.data) raw = raw.data
      if (raw && raw.appointments) raw = raw.appointments
      if (raw && raw.items) raw = raw.items

      const serverList = Array.isArray(raw) ? raw : []
      setAppointments(serverList)
    } catch (err) {
      setAppointments([])
    } finally {
      setLoadingAppointments(false)
    }
  }

  const loadProfile = async () => {
    setLoading(true)
    try {
      const res = await getMyProfile()
      const data = res.data?.data || res.data
      setProfileData(data)

      const doc = data?.doctor || {}
      const hosp = data?.hospital || {}
      const pat = data?.patient || {}
      const agt = data?.agent || {}
      const regType = data?.registration_type

      const divId = regType === 'doctor' ? doc.division_id : regType === 'hospital' ? hosp.division_id : pat.division_id
      const distId = regType === 'doctor' ? doc.district_id : regType === 'hospital' ? hosp.district_id : pat.district_id
      const upzId = regType === 'doctor' ? doc.upazila_id : regType === 'hospital' ? hosp.upazila_id : pat.upazila_id
      const uniId = regType === 'doctor' ? doc.union_id : regType === 'hospital' ? hosp.union_id : pat.union_id

      setForm({
        name: data?.name || '',
        email: data?.email || '',
        mobile: data?.phone || '',
        occupation: pat?.occupation || (isAgent ? 'ফিল্ড পার্টনার / এজেন্ট' : ''),
        date_of_birth: pat?.date_of_birth || '',
        gender: pat?.gender || '',
        blood_group: pat?.blood_group || '',
        division_id: divId ? String(divId) : '',
        district_id: distId ? String(distId) : '',
        upazila_id: upzId ? String(upzId) : '',
        union_id: uniId ? String(uniId) : '',
        bmdc_number: doc?.bmdc || '',
        nid: doc?.nid || agt?.nid_number || '',
        specialty: doc?.specialty?.name_bn || doc?.specialty?.name || '',
        specialty_id: doc?.specialty_id || '',
        degree: doc?.degree || '',
        workplace: doc?.workplace || '',
        fee: doc?.fee || '',
        experience: doc?.experience || '',
        bio: doc?.bio || '',
        hospital_name: hosp?.name || '',
        address: hosp?.address || '',
      })

      const photoUrl = data?.photo || agt?.photo || doc?.photo || hosp?.photo || pat?.photo || user?.photo || user?.agent?.photo
      if (photoUrl) setPhotoPreview(photoUrl)

      setAllLocations({
        division_id: divId ? String(divId) : '',
        district_id: distId ? String(distId) : '',
        upazila_id: upzId ? String(upzId) : '',
        union_id: uniId ? String(uniId) : '',
      })
    } catch (err) {
      if (user) {
        setProfileData(user)
        setForm({ name: user.name || '', email: user.email || '', mobile: user.phone || '', occupation: '', date_of_birth: '', gender: '', blood_group: '', division_id: '', district_id: '', upazila_id: '', union_id: '', bmdc_number: '', nid: '', specialty: '', specialty_id: '', degree: '', workplace: '', fee: '', experience: '', bio: '', hospital_name: '', address: '' })
      }
    } finally {
      setLoading(false)
    }
  }

  const clearFieldError = (field) => {
    setFieldErrors(prev => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const focusProfileField = (fieldName) => {
    if (!fieldName || typeof document === 'undefined') return false
    const candidates = Array.from(document.querySelectorAll(`[data-profile-field="${fieldName}"]`))
    const target = candidates.find(el => el.offsetParent !== null) || candidates[0]
    if (!target) return false
    target.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setTimeout(() => {
      try { target.focus({ preventScroll: true }) } catch {}
    }, 280)
    return true
  }

  const fieldErrorStyle = (fieldName) => (
    fieldErrors[fieldName]
      ? { border: '1.5px solid #EF4444', boxShadow: '0 0 0 3px rgba(239, 68, 68, 0.12)' }
      : {}
  )

  const renderFieldError = (fieldName) => (
    fieldErrors[fieldName] ? (
      <div style={{ color: '#DC2626', fontSize: 12, fontWeight: 600, marginTop: 4 }}>
        {fieldErrors[fieldName]}
      </div>
    ) : null
  )

  const handleChange = (e) => {
    clearFieldError(e.target.name)
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSpecialtyChange = (e) => {
    const val = e.target.value
    clearFieldError('specialty_id')
    const spec = specialties.find(s => String(s.id) === String(val))
    setForm({
      ...form,
      specialty_id: val,
      specialty: spec ? (spec.name || spec.name_bn || spec.title) : ''
    })
  }

  const handleDivisionChange = (e) => {
    const val = e.target.value
    clearFieldError('division_id')
    setForm({ ...form, division_id: val, district_id: '', upazila_id: '', union_id: '' })
    setSelectedDivision(val)
  }

  const handleDistrictChange = (e) => {
    const val = e.target.value
    clearFieldError('district_id')
    setForm({ ...form, district_id: val, upazila_id: '', union_id: '' })
    setSelectedDistrict(val)
  }

  const handleUpazilaChange = (e) => {
    const val = e.target.value
    clearFieldError('upazila_id')
    setForm({ ...form, upazila_id: val, union_id: '' })
    setSelectedUpazila(val)
  }

  const handleUnionChange = (e) => {
    const val = e.target.value
    setForm({ ...form, union_id: val })
    setSelectedUnion(val)
  }

  const MAX_PROFILE_PHOTO_BYTES = 5 * 1024 * 1024 // 5MB (matches backend validation)
  const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      setSaveErrorMsg('শুধুমাত্র JPG, PNG, WEBP বা GIF ফরম্যাটের ছবি আপলোড করা যাবে।')
      e.target.value = ''
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    if (file.size > MAX_PROFILE_PHOTO_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1)
      setSaveErrorMsg(`ছবির সাইজ ${sizeMb} MB — সর্বোচ্চ ৫ MB দিন।`)
      e.target.value = ''
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    setSaveErrorMsg('')
    setPhoto(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  const handleSave = async () => {
    setSaveSuccessMsg('')
    setSaveErrorMsg('')

    const requiredChecks = [
      { key: 'name', val: String(form.name || '').trim(), msg: 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।' },
      { key: 'date_of_birth', val: String(form.date_of_birth || '').trim(), msg: 'অনুগ্রহ করে জন্ম তারিখ নির্বাচন করুন।' },
      { key: 'gender', val: String(form.gender || '').trim(), msg: 'অনুগ্রহ করে লিঙ্গ নির্বাচন করুন।' },
      { key: 'blood_group', val: String(form.blood_group || '').trim(), msg: 'অনুগ্রহ করে রক্তের গ্রুপ নির্বাচন করুন।' },
      { key: 'division_id', val: String(form.division_id || '').trim(), msg: 'অনুগ্রহ করে বিভাগ নির্বাচন করুন।' },
      { key: 'district_id', val: String(form.district_id || '').trim(), msg: 'অনুগ্রহ করে জেলা নির্বাচন করুন।' },
      { key: 'upazila_id', val: String(form.upazila_id || '').trim(), msg: 'অনুগ্রহ করে উপজেলা / থানা নির্বাচন করুন।' },
      ...(isDoctorUser ? [
        { key: 'specialty_id', val: String(form.specialty_id || '').trim(), msg: 'অনুগ্রহ করে বিশেষজ্ঞতা নির্বাচন করুন।' },
        { key: 'degree', val: String(form.degree || '').trim(), msg: 'অনুগ্রহ করে ডিগ্রি / শিক্ষাগত যোগ্যতা লিখুন।' },
        { key: 'workplace', val: String(form.workplace || '').trim(), msg: 'অনুগ্রহ করে কর্মস্থল / চেম্বার লিখুন।' },
      ] : []),
    ]

    const newErrors = {}
    for (const check of requiredChecks) {
      if (!check.val) {
        newErrors[check.key] = check.msg
      }
    }

    if (Object.keys(newErrors).length > 0) {
      const firstKey = Object.keys(newErrors)[0]
      setFieldErrors(newErrors)
      setSaveErrorMsg(newErrors[firstKey])
      if (!focusProfileField(firstKey)) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
      return
    }

    setFieldErrors({})

    setSaving(true)
    try {
      const formData = new FormData()
      const nullableLocationKeys = new Set(['division_id', 'district_id', 'upazila_id', 'union_id'])
      Object.keys(form).forEach(key => {
        if (nullableLocationKeys.has(key)) {
          formData.append(key, form[key] ?? '')
          return
        }
        if (form[key] !== '' && form[key] !== null && form[key] !== undefined) formData.append(key, form[key])
      })
      if (photo) formData.append('photo', photo)

      await updateMyProfile(formData)

      setSaveSuccessMsg('প্রোফাইল সফলভাবে আপডেট করা হয়েছে!')
      setFieldErrors({})
      setPhoto(null)
      setEditing(false)
      await fetchCurrentUser()
      await loadProfile()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      const status = err.response?.status
      let msg = err.response?.data?.message || err.response?.data?.error
      let firstErrField = null

      if (status === 413) {
        const sizeMb = photo ? `${(photo.size / (1024 * 1024)).toFixed(1)} MB` : 'বেশি'
        msg = `ছবির সাইজ ${sizeMb} — সর্বোচ্চ ১ MB দিন।`
      } else if (status === 422 && err.response?.data?.errors) {
        const serverErrors = {}
        Object.entries(err.response.data.errors).forEach(([k, v]) => {
          if (Array.isArray(v) && v[0]) serverErrors[k] = v[0]
        })
        if (Object.keys(serverErrors).length > 0) {
          firstErrField = Object.keys(serverErrors)[0]
          setFieldErrors(serverErrors)
          msg = serverErrors[firstErrField]
        }
      } else if (status === 429) {
        msg = 'অতিরিক্ত অনুরোধের কারণে সাময়িকভাবে সীমাবদ্ধ করা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।'
      } else if (!err.response) {
        msg = 'সার্ভারের সাথে সংযোগ করা যায়নি। আপনার ইন্টারনেট সংযোগ চেক করে আবার চেষ্টা করুন।'
      }

      setSaveErrorMsg(msg || 'প্রোফাইল আপডেট করতে ব্যর্থ হয়েছে')
      if (!firstErrField || !focusProfileField(firstErrField)) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = () => { logout(); navigate('/') }

  const isDoctorUser = userType === 'doctor' || isDoctor
  const displayName = form.name || user?.name || 'ব্যবহারকারী'

  // Location Names (respect parent-child hierarchy so stale child names never show)
  const currentDivName = form.division_id ? (divisions.find(d => String(d.id) === String(form.division_id))?.name || '') : ''
  const currentDistName = form.division_id && form.district_id ? (districts.find(d => String(d.id) === String(form.district_id))?.name || '') : ''
  const currentUpzName = form.district_id && form.upazila_id ? (upazilas.find(u => String(u.id) === String(form.upazila_id))?.name || '') : ''
  const currentUniName = form.upazila_id && form.union_id ? (unions.find(u => String(u.id) === String(form.union_id))?.name || '') : ''

  const fullAddress = [currentUniName, currentUpzName, currentDistName, currentDivName].filter(Boolean).join(', ')

  const registrationNumber = isDoctorUser
    ? (form.bmdc_number ? `BMDC: ${form.bmdc_number}` : (profileData?.doctor?.public_id || profileData?.public_id || user?.public_id || `DR-${user?.id || '1024'}`))
    : isManager
      ? (profileData?.hospital?.public_id || profileData?.hospital?.id || profileData?.public_id || user?.public_id || `HP-${user?.id || '2048'}`)
      : isAgent
        ? (profileData?.agent?.agent_code || profileData?.agent?.public_id || user?.agent?.agent_code || user?.agent?.public_id || `AGT-${user?.id || '1001'}`)
        : (profileData?.patient?.public_id || profileData?.public_id || user?.public_id || `PT-${user?.id || '8941'}`)

  const displayAddress = fullAddress || (isAgent 
    ? (profileData?.agent?.agent_code || user?.agent?.agent_code ? `আইডি: ${profileData?.agent?.agent_code || user?.agent?.agent_code}` : 'ফিল্ড পার্টনার')
    : 'মিরপুর, ঢাকা, বাংলাদেশ')

  if (loading) {
    return (
      <div className="page-wrapper" style={{ background: '#F8FAFC', minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="text-center" style={{ padding: '60px 40px', background: 'white', borderRadius: 24, boxShadow: '0 20px 50px rgba(0,0,0,0.06)', border: '1px solid #E2E8F0' }}>
          <div className="spinner-border" style={{ width: 48, height: 48, color: '#00B875' }} />
          <p style={{ marginTop: 20, fontWeight: 700, color: '#475569', fontSize: 16 }}>আপনার অ্যাকাউন্ট প্রোফাইল লোড হচ্ছে...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="page-wrapper" style={{ background: '#F6F9FC', minHeight: '100vh', paddingBottom: 90 }}>
      {/* ── DESKTOP HEADER & CONTENT (SHOWN ON MEDIUM AND LARGER SCREENS) ── */}
      <div className="d-none d-md-block">
        {/* EXECUTIVE HERO HEADER */}
        <div style={{ 
          background: 'linear-gradient(135deg, #013A28 0%, #064E3B 50%, #00B875 100%)', 
          padding: '52px 0 44px', 
          color: 'white',
          boxShadow: '0 12px 36px rgba(0, 56, 32, 0.25)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* Subtle Ambient Shapes */}
          <div style={{ position: 'absolute', top: -120, right: -80, width: 420, height: 420, background: 'radial-gradient(circle, rgba(0, 184, 117, 0.2) 0%, rgba(0,0,0,0) 70%)', borderRadius: '50%', pointerEvents: 'none' }} />

          <Container>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 24 }}>
              {/* User Profile Title Info */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                <div style={{ position: 'relative' }}>
                  <div style={{
                    width: 96, height: 96, borderRadius: 28,
                    background: photoPreview ? 'transparent' : getColor(displayName),
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 38, fontWeight: 800, color: 'white',
                    overflow: 'hidden', border: '3.5px solid rgba(255,255,255,0.85)',
                    boxShadow: '0 12px 30px rgba(0,0,0,0.25)'
                  }}>
                    {photoPreview ? (
                      <img src={getMediaUrl(photoPreview)} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      getInitials(displayName)
                    )}
                  </div>
                  {editing && (
                    <label style={{
                      position: 'absolute', bottom: -4, right: -4,
                      width: 34, height: 34, borderRadius: '50%', background: '#00B875',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.3)', border: '2px solid white'
                    }} title="ছবি আপলোড করুন">
                      <IconCamera size={17} color="white" />
                      <input type="file" accept="image/*" onChange={handlePhotoChange} style={{ display: 'none' }} />
                    </label>
                  )}
                </div>

                <div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(10px)', padding: '4px 14px', borderRadius: 99, fontSize: 12.5, fontWeight: 800, marginBottom: 8, border: '1px solid rgba(255,255,255,0.2)', color: '#DCFCE7' }}>
                    <IconSparkles size={14} color="#34D399" />
                    <span>{isAdmin ? 'সিস্টেম এডমিন' : (isDoctorUser ? 'ডাক্তার অ্যাকাউন্ট' : (isManager ? 'হাসপাতাল পোর্টাল' : (isAgent ? 'ফিল্ড পার্টনার (এজেন্ট)' : (isPendingVerification ? 'ডাক্তার (যাচাইকরণাধীন)' : 'রোগী প্রোফাইল'))))}</span>
                  </div>
                  <h1 style={{ fontSize: 'clamp(24px, 3.2vw, 34px)', fontWeight: 900, margin: 0, letterSpacing: '-0.5px', fontFamily: "'Hind Siliguri', sans-serif", color: '#FFFFFF' }}>
                    {displayName}
                  </h1>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 6, flexWrap: 'wrap', fontSize: 13.5, color: 'rgba(255,255,255,0.85)', fontWeight: 600 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <IconMail size={15} style={{ opacity: 0.8 }} /> {form.email || user?.email || 'N/A'}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <IconPhone size={15} style={{ opacity: 0.8 }} /> {toBnNum(form.mobile || user?.phone) || 'N/A'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Tab Pill Buttons */}
              <div style={{ 
                display: 'flex', 
                background: 'rgba(0, 0, 0, 0.25)', 
                backdropFilter: 'blur(16px)',
                padding: 6, 
                borderRadius: 16, 
                border: '1px solid rgba(255, 255, 255, 0.18)',
                boxShadow: '0 10px 28px rgba(0,0,0,0.18)'
              }}>
                <button
                  onClick={() => { setMainTab('profile'); setSearchParams({ tab: 'profile' }); }}
                  style={{
                    padding: '11px 24px',
                    borderRadius: 12,
                    fontWeight: 800,
                    fontSize: 14,
                    border: 'none',
                    background: mainTab === 'profile' ? '#ffffff' : 'transparent',
                    color: mainTab === 'profile' ? '#064E3B' : 'rgba(255,255,255,0.85)',
                    cursor: 'pointer',
                    transition: 'all 0.25s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    boxShadow: mainTab === 'profile' ? '0 4px 14px rgba(0,0,0,0.12)' : 'none'
                  }}
                >
                  <IconUser size={18} />
                  প্রোফাইল বিবরণ
                </button>
                <button
                  onClick={() => { setMainTab('favorites'); setSearchParams({ tab: 'favorites' }); }}
                  style={{
                    padding: '11px 24px',
                    borderRadius: 12,
                    fontWeight: 800,
                    fontSize: 14,
                    border: 'none',
                    background: mainTab === 'favorites' ? '#00B875' : 'transparent',
                    color: 'white',
                    cursor: 'pointer',
                    transition: 'all 0.25s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    boxShadow: mainTab === 'favorites' ? '0 4px 14px rgba(0,184,117,0.35)' : 'none'
                  }}
                >
                  <IconHeart size={18} />
                  পছন্দের তালিকা ({toBnNum(favoriteDoctors.length + favoriteHospitals.length)})
                </button>
              </div>
            </div>
          </Container>
        </div>

        {/* DESKTOP MAIN CONTENT AREA */}
        <Container style={{ marginTop: 32 }}>
          {saveSuccessMsg && (
            <div style={{
              background: '#ECFDF5',
              border: '1.5px solid #A7F3D0',
              color: '#065F46',
              padding: '14px 20px',
              borderRadius: 14,
              fontWeight: 700,
              fontSize: 14.5,
              marginBottom: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              boxShadow: '0 4px 14px rgba(16,185,129,0.08)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <IconCheck size={20} color="#10B981" />
                <span>{saveSuccessMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setSaveSuccessMsg('')}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#059669',
                  cursor: 'pointer',
                  padding: 4,
                  display: 'flex',
                  alignItems: 'center',
                  borderRadius: 6
                }}
                title="বন্ধ করুন"
              >
                <IconX size={18} />
              </button>
            </div>
          )}

          {saveErrorMsg && (
            <div style={{
              background: '#FEF2F2',
              border: '1.5px solid #FECACA',
              color: '#991B1B',
              padding: '14px 20px',
              borderRadius: 14,
              fontWeight: 700,
              fontSize: 14.5,
              marginBottom: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <IconX size={20} color="#EF4444" />
                <span>{saveErrorMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setSaveErrorMsg('')}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#DC2626',
                  cursor: 'pointer',
                  padding: 4,
                  display: 'flex',
                  alignItems: 'center',
                  borderRadius: 6
                }}
                title="বন্ধ করুন"
              >
                <IconX size={18} />
              </button>
            </div>
          )}

          {mainTab === 'favorites' ? (
            <div style={{ background: 'white', borderRadius: 24, border: '1px solid #E2E8F0', padding: '36px 30px', boxShadow: '0 10px 35px rgba(0,0,0,0.03)' }}>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginBottom: 36 }}>
                <button
                  onClick={() => setFavSubTab('doctors')}
                  style={{
                    padding: '12px 28px',
                    borderRadius: 14,
                    fontWeight: 800,
                    fontSize: 15,
                    border: `2px solid ${favSubTab === 'doctors' ? '#00B875' : '#E2E8F0'}`,
                    background: favSubTab === 'doctors' ? '#F0FDF4' : 'white',
                    color: favSubTab === 'doctors' ? '#064E3B' : '#64748B',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    boxShadow: favSubTab === 'doctors' ? '0 4px 14px rgba(0,184,117,0.1)' : 'none'
                  }}
                >
                  <IconStethoscope size={20} />
                    পছন্দের ডাক্তার ({toBnNum(favoriteDoctors.length)})
                </button>
                <button
                  onClick={() => setFavSubTab('hospitals')}
                  style={{
                    padding: '12px 28px',
                    borderRadius: 14,
                    fontWeight: 800,
                    fontSize: 15,
                    border: `2px solid ${favSubTab === 'hospitals' ? '#00B875' : '#E2E8F0'}`,
                    background: favSubTab === 'hospitals' ? '#F0FDF4' : 'white',
                    color: favSubTab === 'hospitals' ? '#064E3B' : '#64748B',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    boxShadow: favSubTab === 'hospitals' ? '0 4px 14px rgba(0,184,117,0.1)' : 'none'
                  }}
                >
                  <IconBuildingHospital size={20} />
                  সেভ করা হাসপাতাল ({toBnNum(favoriteHospitals.length)})
                </button>
              </div>

              {favSubTab === 'doctors' && (
                favoriteDoctors.length > 0 ? (
                  <Row className="g-4">
                    {favoriteDoctors.map((doc, idx) => (
                      <Col key={doc.id || idx} md={6} lg={6}>
                        <DoctorCard doctor={doc} showBookingButton={true} />
                      </Col>
                    ))}
                  </Row>
                ) : (
                  <div style={{ textAlign: 'center', padding: '64px 20px', background: '#F8FAFC', borderRadius: 20, border: '2px dashed #CBD5E1' }}>
                    <div style={{ width: 68, height: 68, background: '#E2E8F0', borderRadius: '50%', color: '#64748B', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 18 }}>
                      <IconBookmark size={34} />
                    </div>
                    <h5 style={{ fontWeight: 800, color: '#0F172A', fontSize: 19, marginBottom: 8 }}>কোনো পছন্দের ডাক্তার সেভ করা নেই</h5>
                    <p style={{ color: '#64748B', fontSize: 14.5, marginBottom: 24, maxWidth: 440, margin: '0 auto 24px' }}>
                      আপনি ডাক্তার খুঁজুন পৃষ্ঠা থেকে আপনার পছন্দের যেকোনো ডাক্তার বুকমার্ক করে রাখতে পারেন।
                    </p>
                    <button onClick={() => navigate('/doctors')} style={{ background: '#00B875', color: 'white', border: 'none', padding: '13px 32px', borderRadius: 12, fontWeight: 800, fontSize: 14.5, cursor: 'pointer', boxShadow: '0 6px 16px rgba(0,184,117,0.2)' }}>
                      ডাক্তার খুঁজুন →
                    </button>
                  </div>
                )
              )}

              {favSubTab === 'hospitals' && (
                favoriteHospitals.length > 0 ? (
                  <Row className="g-4">
                    {favoriteHospitals.map((hosp, idx) => (
                      <Col key={hosp.id || idx} md={6} lg={6}>
                        <HospitalCard hospital={hosp} viewMode="grid" />
                      </Col>
                    ))}
                  </Row>
                ) : (
                  <div style={{ textAlign: 'center', padding: '64px 20px', background: '#F8FAFC', borderRadius: 20, border: '2px dashed #CBD5E1' }}>
                    <div style={{ width: 68, height: 68, background: '#E2E8F0', borderRadius: '50%', color: '#64748B', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 18 }}>
                      <IconBuildingHospital size={34} />
                    </div>
                    <h5 style={{ fontWeight: 800, color: '#0F172A', fontSize: 19, marginBottom: 8 }}>কোনো পছন্দের হাসপাতাল সেভ করা নেই</h5>
                    <p style={{ color: '#64748B', fontSize: 14.5, marginBottom: 24, maxWidth: 440, margin: '0 auto 24px' }}>
                      হাসপাতাল খুঁজুন পৃষ্ঠা থেকে আপনার নিকটস্থ সেরা চিকিৎসা প্রতিষ্ঠান সেভ করে রাখুন।
                    </p>
                    <button onClick={() => navigate('/hospitals')} style={{ background: '#00B875', color: 'white', border: 'none', padding: '13px 32px', borderRadius: 12, fontWeight: 800, fontSize: 14.5, cursor: 'pointer', boxShadow: '0 6px 16px rgba(0,184,117,0.2)' }}>
                      হাসপাতাল খুঁজুন →
                    </button>
                  </div>
                )
              )}
            </div>
          ) : (
            /* DESKTOP MAIN PROFILE VIEW & EDIT */
            <Row className="g-4">
              <Col lg={4}>
                <div style={{ background: 'white', borderRadius: 24, border: '1px solid #E2E8F0', padding: '32px 24px', textAlign: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.03)', position: 'sticky', top: 100 }}>
                  <div style={{ position: 'relative', display: 'inline-block', marginBottom: 20 }}>
                    <div style={{
                      width: 112, height: 112, borderRadius: '50%',
                      background: photoPreview ? 'transparent' : getColor(displayName),
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 44, fontWeight: 800, color: 'white', margin: '0 auto',
                      overflow: 'hidden', border: '4px solid #F1F5F9',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.1)'
                    }}>
                      {photoPreview ? (
                        <img src={getMediaUrl(photoPreview)} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        getInitials(displayName)
                      )}
                    </div>
                    {editing && (
                      <label style={{
                        position: 'absolute', bottom: 2, right: 2,
                        width: 36, height: 36, borderRadius: '50%', background: '#00B875',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.25)', border: '2px solid white'
                      }} title="ছবি পরিবর্তন করুন">
                        <IconCamera size={18} color="white" />
                        <input type="file" accept="image/*" onChange={handlePhotoChange} style={{ display: 'none' }} />
                      </label>
                    )}
                  </div>

                  <h4 style={{ fontWeight: 900, color: '#0F172A', fontSize: 21, marginBottom: 6 }}>{displayName}</h4>
                  
                  <div style={{ marginBottom: 18 }}>
                    <span style={{
                      fontSize: 13,
                      background: '#F0FDF4',
                      color: '#064E3B',
                      padding: '6px 18px', borderRadius: 99, fontWeight: 800,
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      border: '1px solid #DCFCE7'
                    }}>
                      {isAdmin ? '🛡️ সিস্টেম অ্যাডমিনিস্ট্রেটর' : (isDoctorUser ? '👨‍⚕️ নিবন্ধিত ডাক্তার' : (isManager ? '🏥 হাসপাতাল ম্যানেজার' : (isPendingVerification ? '⏳ যাচাইকরণাধীন' : '👤 নিবন্ধিত রোগী')))}
                    </span>
                  </div>

                  <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '14px', border: '1px solid #E2E8F0', marginBottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                    <IconShieldCheck size={20} color="#00B875" />
                    <span style={{ fontSize: 13.5, fontWeight: 800, color: '#334155' }}>আইডি: {registrationNumber}</span>
                  </div>

                  {!editing ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <button
                        onClick={() => setEditing(true)}
                        style={{
                          width: '100%', padding: '13px', borderRadius: 12,
                          background: '#00B875', border: 'none', color: 'white',
                          fontWeight: 800, fontSize: 14.5, cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                          boxShadow: '0 4px 14px rgba(0, 184, 117, 0.25)', transition: '0.2s'
                        }}
                      >
                        <IconEdit size={18} />
                        তথ্য সংশোধন করুন
                      </button>
                      
                      <button
                        onClick={() => navigate('/my-appointments')}
                        style={{
                          width: '100%', padding: '13px', borderRadius: 12,
                          background: '#F8FAFC', border: '1.5px solid #E2E8F0', color: '#1E293B',
                          fontWeight: 800, fontSize: 14.5, cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                          transition: '0.2s'
                        }}
                      >
                        <IconCalendar size={18} color="#00B875" />
                        আমার অ্যাপয়েন্টমেন্ট
                      </button>

                      <button
                        onClick={() => navigate('/blood-donors/register')}
                        style={{
                          width: '100%', padding: '13px', borderRadius: 12,
                          background: '#FFF1F2', border: '1.5px solid #FECDD3', color: '#E11D48',
                          fontWeight: 800, fontSize: 14.5, cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                          transition: '0.2s', marginTop: 6
                        }}
                      >
                        <IconDroplet size={18} color="#E11D48" />
                        রক্তদাতা প্রোফাইল ও রক্তদান
                      </button>

                      <button
                        onClick={() => navigate('/pharmacy-register')}
                        style={{
                          width: '100%', padding: '13px', borderRadius: 12,
                          background: '#ECFDF5', border: '1.5px solid #A7F3D0', color: '#065F46',
                          fontWeight: 800, fontSize: 14.5, cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                          transition: '0.2s', marginTop: 6
                        }}
                      >
                        <IconBuildingStore size={18} color="#059669" />
                        ফার্মেসি প্রোফাইল ও ওষুধ সেবা
                      </button>

                      <button
                        onClick={() => navigate('/ambulance-register')}
                        style={{
                          width: '100%', padding: '13px', borderRadius: 12,
                          background: '#FEF2F2', border: '1.5px solid #FECACA', color: '#991B1B',
                          fontWeight: 800, fontSize: 14.5, cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                          transition: '0.2s', marginTop: 6
                        }}
                      >
                        <IconAmbulance size={18} color="#DC2626" />
                        অ্যাম্বুলেন্স প্রোফাইল ও জরুরি সেবা
                      </button>

                      <button
                        onClick={handleLogout}
                        style={{
                          width: '100%', padding: '13px', borderRadius: 12,
                          background: '#FEF2F2', border: '1.5px solid #FCA5A5', color: '#DC2626',
                          fontWeight: 800, fontSize: 14.5, cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                          marginTop: 4, transition: '0.2s'
                        }}
                      >
                        <IconLogout size={18} />
                        লগআউট করুন
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => { setEditing(false); loadProfile(); }}
                      style={{
                        width: '100%', padding: '13px', borderRadius: 12,
                        background: '#F1F5F9', border: '1.5px solid #CBD5E1', color: '#475569',
                        fontWeight: 800, fontSize: 14.5, cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
                      }}
                    >
                      <IconX size={18} />
                      সংশোধন বাতিল করুন
                    </button>
                  )}
                </div>
              </Col>

              <Col lg={8}>
                {!editing ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                    {/* Card 1: Personal Information */}
                    <div style={{ background: 'white', borderRadius: 24, border: '1px solid #E2E8F0', padding: '30px 28px', boxShadow: '0 10px 30px rgba(0,0,0,0.03)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22, paddingBottom: 16, borderBottom: '1.5px solid #F1F5F9' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{ width: 40, height: 40, borderRadius: 12, background: '#F0FDF4', color: '#00B875', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <IconUser size={22} />
                          </div>
                          <h5 style={{ fontWeight: 900, color: '#0F172A', margin: 0, fontSize: 19 }}>ব্যক্তিগত তথ্য</h5>
                        </div>
                        <button
                          onClick={() => setEditing(true)}
                          style={{
                            background: '#F0FDF4', color: '#00B875', border: '1px solid #DCFCE7',
                            padding: '8px 16px', borderRadius: 10, fontWeight: 800, fontSize: 13.5,
                            cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6
                          }}
                        >
                          <IconEdit size={16} />
                          তথ্য সংশোধন করুন
                        </button>
                      </div>

                      <Row className="g-3">
                        <Col md={6}>
                          <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '16px 18px', border: '1px solid #F1F5F9' }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748B', marginBottom: 3 }}>পূর্ণ নাম</div>
                            <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>{form.name || 'দেওয়া নেই'}</div>
                          </div>
                        </Col>
                        <Col md={6}>
                          <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '16px 18px', border: '1px solid #F1F5F9' }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748B', marginBottom: 3 }}>মোবাইল নম্বর</div>
                            <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>{toBnNum(form.mobile) || 'দেওয়া নেই'}</div>
                          </div>
                        </Col>
                        <Col md={6}>
                          <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '16px 18px', border: '1px solid #F1F5F9' }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748B', marginBottom: 3 }}>ইমেইল ঠিকানা</div>
                            <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A', wordBreak: 'break-all' }}>{form.email || 'দেওয়া নেই'}</div>
                          </div>
                        </Col>
                        {!isDoctorUser && (
                          <Col md={6}>
                            <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '16px 18px', border: '1px solid #F1F5F9' }}>
                              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748B', marginBottom: 3 }}>পেশা</div>
                              <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>{form.occupation || 'দেওয়া নেই'}</div>
                            </div>
                          </Col>
                        )}
                        <Col md={6}>
                          <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '16px 18px', border: '1px solid #F1F5F9' }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748B', marginBottom: 3 }}>জন্ম তারিখ ও বয়স</div>
                            <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>
                              {form.date_of_birth ? `${toBnNum(form.date_of_birth)} ${ageInfo?.ageText ? `(${ageInfo.ageText})` : ''}` : 'দেওয়া নেই'}
                            </div>
                          </div>
                        </Col>
                        <Col md={6}>
                          <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '16px 18px', border: '1px solid #F1F5F9' }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748B', marginBottom: 3 }}>লিঙ্গ</div>
                            <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>{GENDER_BN[form.gender] || form.gender || 'দেওয়া নেই'}</div>
                          </div>
                        </Col>
                        <Col md={6}>
                          <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '16px 18px', border: '1px solid #F1F5F9' }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748B', marginBottom: 3 }}>রক্তের গ্রুপ</div>
                            <div style={{ fontSize: 15.5, fontWeight: 800, color: '#EF4444' }}>{form.blood_group || 'দেওয়া নেই'}</div>
                          </div>
                        </Col>
                        <Col md={6}>
                          <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '16px 18px', border: '1px solid #F1F5F9' }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748B', marginBottom: 3 }}>আইডি / রেজিস্ট্রেশন নম্বর</div>
                            <div style={{ fontSize: 15.5, fontWeight: 800, color: '#00B875' }}>{registrationNumber}</div>
                          </div>
                        </Col>
                      </Row>
                    </div>

                    {/* Card 2: Address & Location */}
                    <div style={{ background: 'white', borderRadius: 24, border: '1px solid #E2E8F0', padding: '30px 28px', boxShadow: '0 10px 30px rgba(0,0,0,0.03)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22, paddingBottom: 16, borderBottom: '1.5px solid #F1F5F9' }}>
                        <div style={{ width: 40, height: 40, borderRadius: 12, background: '#EFF6FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <IconMapPin size={22} />
                        </div>
                        <h5 style={{ fontWeight: 900, color: '#0F172A', margin: 0, fontSize: 19 }}>ঠিকানা ও অবস্থান</h5>
                      </div>

                      <Row className="g-3">
                        <Col md={6}>
                          <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '16px 18px', border: '1px solid #F1F5F9' }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748B', marginBottom: 3 }}>বিভাগ</div>
                            <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>{currentDivName || 'দেওয়া নেই'}</div>
                          </div>
                        </Col>
                        <Col md={6}>
                          <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '16px 18px', border: '1px solid #F1F5F9' }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748B', marginBottom: 3 }}>জেলা</div>
                            <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>{currentDistName || 'দেওয়া নেই'}</div>
                          </div>
                        </Col>
                        <Col md={6}>
                          <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '16px 18px', border: '1px solid #F1F5F9' }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748B', marginBottom: 3 }}>উপজেলা / থানা</div>
                            <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>{currentUpzName || 'দেওয়া নেই'}</div>
                          </div>
                        </Col>
                        <Col md={6}>
                          <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '16px 18px', border: '1px solid #F1F5F9' }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748B', marginBottom: 3 }}>ইউনিয়ন / এলাকা</div>
                            <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>{currentUniName || 'দেওয়া নেই'}</div>
                          </div>
                        </Col>
                        <Col md={12}>
                          <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '16px 18px', border: '1px solid #F1F5F9' }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748B', marginBottom: 3 }}>সম্পূর্ণ ঠিকানা</div>
                            <div style={{ fontSize: 15.5, fontWeight: 800, color: '#00B875' }}>{fullAddress || 'দেওয়া নেই'}</div>
                          </div>
                        </Col>
                      </Row>
                    </div>

                    {/* Card 3: Doctor specific details if doctor user */}
                    {isDoctorUser && (
                      <div style={{ background: 'white', borderRadius: 24, border: '1px solid #E2E8F0', padding: '30px 28px', boxShadow: '0 10px 30px rgba(0,0,0,0.03)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22, paddingBottom: 16, borderBottom: '1.5px solid #F1F5F9' }}>
                          <div style={{ width: 40, height: 40, borderRadius: 12, background: '#F0FDF4', color: '#00B875', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <IconStethoscope size={22} />
                          </div>
                          <h5 style={{ fontWeight: 900, color: '#0F172A', margin: 0, fontSize: 19 }}>পেশাগত তথ্য</h5>
                        </div>
                        <Row className="g-3">
                          <Col md={6}>
                            <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '16px 18px', border: '1px solid #F1F5F9' }}>
                              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748B', marginBottom: 3 }}>বিশেষজ্ঞতা</div>
                              <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>{form.specialty || 'দেওয়া নেই'}</div>
                            </div>
                          </Col>
                          <Col md={6}>
                            <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '16px 18px', border: '1px solid #F1F5F9' }}>
                              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748B', marginBottom: 3 }}>ডিগ্রি / শিক্ষাগত যোগ্যতা</div>
                              <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>{form.degree || 'দেওয়া নেই'}</div>
                            </div>
                          </Col>
                          <Col md={6}>
                            <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '16px 18px', border: '1px solid #F1F5F9' }}>
                              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748B', marginBottom: 3 }}>কর্মস্থল / চেম্বার</div>
                              <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>{form.workplace || 'দেওয়া নেই'}</div>
                            </div>
                          </Col>
                          <Col md={6}>
                            <div style={{ background: '#F8FAFC', borderRadius: 14, padding: '16px 18px', border: '1px solid #F1F5F9' }}>
                              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748B', marginBottom: 3 }}>পরামর্শ ফি</div>
                              <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>{form.fee ? `৳ ${toBnNum(form.fee)}` : 'দেওয়া নেই'}</div>
                            </div>
                          </Col>
                        </Row>
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ background: 'white', borderRadius: 24, border: '1px solid #E2E8F0', padding: '32px 30px', boxShadow: '0 10px 35px rgba(0,0,0,0.03)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, paddingBottom: 16, borderBottom: '1.5px solid #F1F5F9' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 42, height: 42, borderRadius: 12, background: '#F0FDF4', color: '#00B875', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <IconEdit size={22} />
                        </div>
                        <div>
                          <h5 style={{ fontWeight: 900, color: '#0F172A', margin: 0, fontSize: 20 }}>প্রোফাইল তথ্য সংশোধন</h5>
                          <span style={{ fontSize: 13, color: '#64748B', fontWeight: 600 }}>আপনার সঠিক তথ্য প্রদান করে প্রোফাইল আপডেট করুন</span>
                        </div>
                      </div>
                      <button
                        onClick={() => { setEditing(false); loadProfile(); }}
                        style={{
                          background: '#F1F5F9', border: '1px solid #E2E8F0', color: '#475569',
                          padding: '8px 16px', borderRadius: 10, fontWeight: 800, fontSize: 13.5,
                          cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6
                        }}
                      >
                        <IconX size={16} />
                        বাতিল
                      </button>
                    </div>

                    {/* SECTION 1: Personal & Account Info */}
                    <div style={{ marginBottom: 28 }}>
                      <h6 style={{ fontSize: 15, fontWeight: 900, color: '#0F172A', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#00B875' }}></span>
                        ব্যক্তিগত তথ্য
                      </h6>

                      <Row className="g-3">
                        <Col md={6}>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>পূর্ণ নাম <span style={{ color: '#EF4444' }}>*</span></label>
                          <input data-profile-field="name" className="form-control" name="name" value={form.name} onChange={handleChange} placeholder="আপনার নাম লিখুন" style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14, ...fieldErrorStyle('name') }} />
                          {renderFieldError('name')}
                        </Col>
                        <Col md={6}>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>ইমেইল ঠিকানা</label>
                          <input data-profile-field="email" className="form-control" name="email" value={form.email} onChange={handleChange} placeholder="example@domain.com" style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14, ...fieldErrorStyle('email') }} />
                          {renderFieldError('email')}
                        </Col>
                        <Col md={6}>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>মোবাইল নম্বর (পরিবর্তনযোগ্য নয়)</label>
                          <input className="form-control" name="mobile" value={form.mobile} disabled readOnly style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14, background: '#F1F5F9', color: '#64748B', cursor: 'not-allowed' }} />
                        </Col>
                        {!isDoctorUser && (
                          <Col md={6}>
                            <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>পেশা</label>
                            <input data-profile-field="occupation" className="form-control" name="occupation" value={form.occupation} onChange={handleChange} placeholder="আপনার পেশা লিখুন (যেমন: চাকরিজীবী, ছাত্র)" style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14 }} />
                          </Col>
                        )}
                        <Col md={6}>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>
                            জন্ম তারিখ <span style={{ color: '#EF4444' }}>*</span> {ageInfo?.ageText && <span style={{ color: '#00B875', fontWeight: 800, marginLeft: 6 }}>({ageInfo.ageText})</span>}
                          </label>
                          <input data-profile-field="date_of_birth" className="form-control" name="date_of_birth" type="date" value={form.date_of_birth} onChange={handleChange} style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14, ...fieldErrorStyle('date_of_birth') }} />
                          {renderFieldError('date_of_birth')}
                        </Col>
                        <Col md={6}>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>লিঙ্গ <span style={{ color: '#EF4444' }}>*</span></label>
                          <select data-profile-field="gender" className="form-select" name="gender" value={form.gender} onChange={handleChange} style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14, ...fieldErrorStyle('gender') }}>
                            <option value="">লিঙ্গ নির্বাচন করুন</option>
                            <option value="male">পুরুষ (Male)</option>
                            <option value="female">নারী (Female)</option>
                            <option value="other">অন্যান্য (Other)</option>
                          </select>
                          {renderFieldError('gender')}
                        </Col>
                        <Col md={6}>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>রক্তের গ্রুপ <span style={{ color: '#EF4444' }}>*</span></label>
                          <select data-profile-field="blood_group" className="form-select" name="blood_group" value={form.blood_group} onChange={handleChange} style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14, ...fieldErrorStyle('blood_group') }}>
                            <option value="">রক্তের গ্রুপ নির্বাচন করুন</option>
                            {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
                          </select>
                          {renderFieldError('blood_group')}
                        </Col>
                      </Row>
                    </div>

                    {/* SECTION 2: Location & Address */}
                    <div style={{ marginBottom: 28, paddingTop: 20, borderTop: '1.5px solid #F1F5F9' }}>
                      <h6 style={{ fontSize: 15, fontWeight: 900, color: '#0F172A', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#2563EB' }}></span>
                        ঠিকানা ও অবস্থান (Location)
                      </h6>

                      <Row className="g-3">
                        <Col md={6}>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>বিভাগ (Division) <span style={{ color: '#EF4444' }}>*</span></label>
                          <select data-profile-field="division_id" name="division_id" className="form-select" value={form.division_id} onChange={handleDivisionChange} disabled={loadingDivisions} style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14, ...fieldErrorStyle('division_id') }}>
                            <option value="">{loadingDivisions ? 'লোড হচ্ছে...' : 'বিভাগ নির্বাচন করুন'}</option>
                            {divisions.map(d => <option key={d.id} value={d.id}>{d.name || d.bangla_name}</option>)}
                          </select>
                          {renderFieldError('division_id')}
                        </Col>
                        <Col md={6}>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>জেলা (District) <span style={{ color: '#EF4444' }}>*</span></label>
                          <select data-profile-field="district_id" name="district_id" className="form-select" value={form.district_id} onChange={handleDistrictChange} disabled={!form.division_id || loadingDistricts} style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14, background: !form.division_id ? '#F1F5F9' : 'white', ...fieldErrorStyle('district_id') }}>
                            <option value="">{loadingDistricts ? 'লোড হচ্ছে...' : 'জেলা নির্বাচন করুন'}</option>
                            {districts.map(d => <option key={d.id} value={d.id}>{d.name || d.bangla_name}</option>)}
                          </select>
                          {renderFieldError('district_id')}
                        </Col>
                        <Col md={6}>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>উপজেলা / থানা (Upazila) <span style={{ color: '#EF4444' }}>*</span></label>
                          <select data-profile-field="upazila_id" name="upazila_id" className="form-select" value={form.upazila_id} onChange={handleUpazilaChange} disabled={!form.district_id || loadingUpazilas} style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14, background: !form.district_id ? '#F1F5F9' : 'white', ...fieldErrorStyle('upazila_id') }}>
                            <option value="">{loadingUpazilas ? 'লোড হচ্ছে...' : 'উপজেলা নির্বাচন করুন'}</option>
                            {upazilas.map(u => <option key={u.id} value={u.id}>{u.name || u.bangla_name}</option>)}
                          </select>
                          {renderFieldError('upazila_id')}
                        </Col>
                        <Col md={6}>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>ইউনিয়ন / এলাকা (Union)</label>
                          <select data-profile-field="union_id" name="union_id" className="form-select" value={form.union_id} onChange={handleUnionChange} disabled={!form.upazila_id || loadingUnions} style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14, background: !form.upazila_id ? '#F1F5F9' : 'white' }}>
                            <option value="">{loadingUnions ? 'লোড হচ্ছে...' : 'ইউনিয়ন নির্বাচন করুন'}</option>
                            {unions.map(u => <option key={u.id} value={u.id}>{u.name || u.bangla_name}</option>)}
                          </select>
                        </Col>
                      </Row>
                    </div>

                    {/* SECTION 3: Doctor specific fields if Doctor */}
                    {isDoctorUser && (
                      <div style={{ marginBottom: 28, paddingTop: 20, borderTop: '1.5px solid #F1F5F9' }}>
                        <h6 style={{ fontSize: 15, fontWeight: 900, color: '#0F172A', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#00B875' }}></span>
                          পেশাগত তথ্য (Professional Details)
                        </h6>

                        <Row className="g-3">
                          <Col md={6}>
                            <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>বিশেষজ্ঞতা (Specialty) <span style={{ color: '#EF4444' }}>*</span></label>
                            <select
                              data-profile-field="specialty_id"
                              className="form-select"
                              name="specialty_id"
                              value={form.specialty_id}
                              onChange={handleSpecialtyChange}
                              disabled={loadingSpecialties}
                              style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14, ...fieldErrorStyle('specialty_id') }}
                            >
                              <option value="">{loadingSpecialties ? 'লোড হচ্ছে...' : 'বিশেষজ্ঞতা নির্বাচন করুন'}</option>
                              {specialties.map(s => (
                                <option key={s.id} value={s.id}>
                                  {s.name || s.name_bn || s.title}
                                </option>
                              ))}
                            </select>
                            {renderFieldError('specialty_id')}
                          </Col>
                          <Col md={6}>
                            <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>ডিগ্রি / শিক্ষাগত যোগ্যতা <span style={{ color: '#EF4444' }}>*</span></label>
                            <input data-profile-field="degree" className="form-control" name="degree" value={form.degree} onChange={handleChange} placeholder="যেমন: MBBS, FCPS" style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14, ...fieldErrorStyle('degree') }} />
                            {renderFieldError('degree')}
                          </Col>
                          <Col md={6}>
                            <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>কর্মস্থল / হাসপাতাল <span style={{ color: '#EF4444' }}>*</span></label>
                            <input data-profile-field="workplace" className="form-control" name="workplace" value={form.workplace} onChange={handleChange} placeholder="বর্তমান কর্মস্থল লিখুন" style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14, ...fieldErrorStyle('workplace') }} />
                            {renderFieldError('workplace')}
                          </Col>
                          <Col md={6}>
                            <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>পরামর্শ ফি (৳)</label>
                            <input className="form-control" name="fee" type="number" value={form.fee} onChange={handleChange} placeholder="যেমন: 500" style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14 }} />
                          </Col>
                          <Col md={6}>
                            <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>অভিজ্ঞতা (বছরে)</label>
                            <input className="form-control" name="experience" value={form.experience} onChange={handleChange} placeholder="যেমন: 8" style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14 }} />
                          </Col>
                          <Col md={6}>
                            <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>বিএমডিসি নম্বর (পরিবর্তনযোগ্য নয়)</label>
                            <input className="form-control" name="bmdc_number" value={form.bmdc_number} disabled readOnly style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14, background: '#F1F5F9', color: '#64748B', cursor: 'not-allowed' }} />
                          </Col>
                          <Col md={12}>
                            <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>সংক্ষিপ্ত বিবরণ (Bio)</label>
                            <textarea className="form-control" name="bio" rows={3} value={form.bio} onChange={handleChange} placeholder="ডাক্তার সম্পর্কে সংক্ষিপ্ত পরিচিতি লিখুন..." style={{ padding: '11px 14px', borderRadius: 12, border: '1.5px solid #CBD5E1', fontSize: 14 }} />
                          </Col>
                        </Row>
                      </div>
                    )}

                    {/* Save & Cancel Action Buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 32, paddingTop: 20, borderTop: '1.5px solid #F1F5F9' }}>
                      <button
                        onClick={handleSave}
                        disabled={saving}
                        style={{
                          background: '#00B875', color: 'white', border: 'none',
                          padding: '13px 32px', borderRadius: 12, fontWeight: 800, fontSize: 15,
                          cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8,
                          boxShadow: '0 4px 14px rgba(0, 184, 117, 0.25)', transition: 'all 0.2s ease'
                        }}
                      >
                        {saving ? (
                          <>
                            <div className="spinner-border spinner-border-sm" style={{ width: 16, height: 16, borderWidth: 2 }} />
                            <span>সংরক্ষণ করা হচ্ছে...</span>
                          </>
                        ) : (
                          <>
                            <IconCheck size={18} />
                            <span>পরিবর্তন সংরক্ষণ করুন</span>
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => { setEditing(false); loadProfile(); }}
                        disabled={saving}
                        style={{
                          background: '#F1F5F9', border: '1.5px solid #CBD5E1', color: '#475569',
                          padding: '13px 24px', borderRadius: 12, fontWeight: 800, fontSize: 15,
                          cursor: 'pointer', transition: 'all 0.2s ease'
                        }}
                      >
                        বাতিল করুন
                      </button>
                    </div>
                  </div>
                )}
              </Col>
            </Row>
          )}
        </Container>
      </div>

      {/* ── MOBILE VIEW DESIGN (CLEAN LISTING MENU + DEDICATED FULL SCREEN SUB-PAGES) ── */}
      <div className="d-block d-md-none" style={{ paddingTop: 16 }}>
        <Container>
          
          {mobileSubView === null ? (
            /* MAIN MOBILE MENU HUB */
            <>
              {/* Mobile Top Profile Card (Pure Crisp White Native App Surface + Soft Accent Harmony) */}
              <div style={{
                background: '#FFFFFF',
                border: '1px solid rgba(15, 23, 42, 0.06)',
                borderRadius: 20,
                marginBottom: 14,
                boxShadow: '0 6px 20px -6px rgba(15, 23, 42, 0.07), 0 1px 3px rgba(15, 23, 42, 0.03)',
                position: 'relative',
                overflow: 'hidden'
              }}>
                {/* Ultra-subtle soft ambient glow in top-right */}
                <div style={{
                  position: 'absolute',
                  top: -36,
                  right: -28,
                  width: 140,
                  height: 140,
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, rgba(16, 185, 129, 0.09) 0%, rgba(16, 185, 129, 0) 70%)',
                  pointerEvents: 'none'
                }} />

                {/* Profile Identity Row */}
                <div style={{ padding: '16px 15px 14px 15px', position: 'relative', zIndex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
                    {/* Clean Rounded Avatar */}
                    <div style={{ flexShrink: 0 }}>
                      <div style={{
                        width: 74, height: 74, borderRadius: 18,
                        background: photoPreview ? '#F8FAFC' : getColor(displayName),
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 26, fontWeight: 800, color: 'white',
                        overflow: 'hidden', border: '2px solid #E2E8F0',
                        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)'
                      }}>
                        {photoPreview ? (
                          <img src={getMediaUrl(photoPreview)} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          getInitials(displayName)
                        )}
                      </div>
                    </div>

                    {/* Name, Address & Role */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                        <h3 style={{ fontWeight: 800, fontSize: 16.5, margin: 0, color: '#0F172A', lineHeight: 1.25, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {displayName}
                        </h3>
                        <button
                          type="button"
                          onClick={() => openMobileSubView('profile')}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3.5,
                            background: '#F8FAFC',
                            color: '#334155',
                            border: '1px solid #E2E8F0',
                            borderRadius: 999,
                            padding: '4px 10px',
                            fontSize: 11,
                            fontWeight: 700,
                            fontFamily: "'Hind Siliguri', sans-serif",
                            cursor: 'pointer',
                            flexShrink: 0
                          }}
                        >
                          <IconEdit size={12.5} color="#059669" stroke={2.2} />
                          <span>এডিট</span>
                        </button>
                      </div>

                      <div style={{
                        fontSize: 11.8,
                        color: '#64748B',
                        fontWeight: 500,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        marginTop: 2,
                        marginBottom: 6,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>
                        <IconMapPin size={12.5} color="#059669" style={{ flexShrink: 0 }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {displayAddress}
                        </span>
                      </div>

                      <span style={{
                        fontSize: 10.5,
                        background: '#ECFDF5',
                        color: '#047857',
                        padding: '2px 9px',
                        borderRadius: 999,
                        fontWeight: 700,
                        border: '1px solid #D1FAE5',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                        lineHeight: 1.3
                      }}>
                        <IconShieldCheck size={11.5} stroke={2.3} />
                        {isAdmin ? 'সিস্টেম এডমিন' : (isDoctorUser ? 'ডাক্তার' : (isManager ? 'হাসপাতাল' : (isAgent ? 'ফিল্ড পার্টনার' : (isPendingVerification ? 'যাচাইকরণাধীন' : 'রোগী'))))}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Clean 3-Column Quick Stats Strip (Non-Agent) */}
                {!isAgent && (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    borderTop: '1px solid #F1F5F9',
                    background: '#FFFFFF'
                  }}>
                    <button
                      type="button"
                      onClick={() => navigate('/my-appointments')}
                      style={{
                        appearance: 'none',
                        background: 'transparent',
                        border: 'none',
                        borderRight: '1px solid #F1F5F9',
                        padding: '10px 4px',
                        textAlign: 'center',
                        cursor: 'pointer',
                        fontFamily: "'Hind Siliguri', sans-serif"
                      }}
                    >
                      <div style={{ fontSize: 15, fontWeight: 800, color: '#059669', lineHeight: 1.15 }}>
                        {toBnNum(appointments.length)}
                      </div>
                      <div style={{ fontSize: 10.5, fontWeight: 600, color: '#64748B', marginTop: 2 }}>
                        অ্যাপয়েন্টমেন্ট
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => openMobileSubView('fav_doctors')}
                      style={{
                        appearance: 'none',
                        background: 'transparent',
                        border: 'none',
                        borderRight: '1px solid #F1F5F9',
                        padding: '10px 4px',
                        textAlign: 'center',
                        cursor: 'pointer',
                        fontFamily: "'Hind Siliguri', sans-serif"
                      }}
                    >
                      <div style={{ fontSize: 15, fontWeight: 800, color: '#E11D48', lineHeight: 1.15 }}>
                        {toBnNum(favoriteDoctors.length)}
                      </div>
                      <div style={{ fontSize: 10.5, fontWeight: 600, color: '#64748B', marginTop: 2 }}>
                        পছন্দের ডাক্তার
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => openMobileSubView('fav_hospitals')}
                      style={{
                        appearance: 'none',
                        background: 'transparent',
                        border: 'none',
                        padding: '10px 4px',
                        textAlign: 'center',
                        cursor: 'pointer',
                        fontFamily: "'Hind Siliguri', sans-serif"
                      }}
                    >
                      <div style={{ fontSize: 15, fontWeight: 800, color: '#7C3AED', lineHeight: 1.15 }}>
                        {toBnNum(favoriteHospitals.length)}
                      </div>
                      <div style={{ fontSize: 10.5, fontWeight: 600, color: '#64748B', marginTop: 2 }}>
                        হাসপাতাল
                      </div>
                    </button>
                  </div>
                )}
              </div>

              {/* Mobile Active Today Live Queue Summary Card */}
              {!isAgent && (
                <div style={{ marginBottom: 14 }}>
                  <PatientLiveQueueSummaryCard appointment={activeTodayAppt} />
                </div>
              )}

              {/* GROUPED NATIVE APP PROFILE MENU */}
              <style>{`
                .mob-prof-groups,
                .mob-prof-groups * {
                  user-select: none;
                  -webkit-user-select: none;
                  -webkit-touch-callout: none;
                  -webkit-tap-highlight-color: transparent;
                }
                .mob-prof-group-label {
                  font-size: 11.8px;
                  font-weight: 700;
                  color: #64748B;
                  padding: 0 6px 6px 6px;
                  font-family: 'Hind Siliguri', sans-serif;
                  letter-spacing: 0.01em;
                }
                .mob-prof-card {
                  background: #FFFFFF;
                  border-radius: 18px;
                  border: 1px solid rgba(15, 23, 42, 0.06);
                  box-shadow: 0 6px 20px -6px rgba(15, 23, 42, 0.07), 0 1px 3px rgba(15, 23, 42, 0.03);
                  overflow: hidden;
                }
                .mob-prof-row {
                  width: 100%;
                  appearance: none;
                  -webkit-appearance: none;
                  background: transparent;
                  border: none;
                  padding: 11px 13px;
                  display: flex;
                  align-items: center;
                  justify-content: space-between;
                  gap: 10px;
                  cursor: pointer;
                  text-align: left;
                  position: relative;
                  transition: background-color 0.14s ease;
                  font-family: 'Hind Siliguri', sans-serif;
                }
                .mob-prof-row:active {
                  background: #F8FAFC;
                }
                .mob-prof-row + .mob-prof-row::before {
                  content: '';
                  position: absolute;
                  top: 0;
                  left: 60px;
                  right: 14px;
                  height: 1px;
                  background: #F1F5F9;
                }
                .mob-prof-row-left {
                  display: flex;
                  align-items: center;
                  gap: 11px;
                  min-width: 0;
                  flex: 1;
                }
                .mob-prof-squircle {
                  width: 36px;
                  height: 36px;
                  border-radius: 11px;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  flex-shrink: 0;
                  box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.85);
                }
                .mob-prof-row-title {
                  font-size: 13.8px;
                  font-weight: 600;
                  color: #1E293B;
                  line-height: 1.25;
                  white-space: nowrap;
                  overflow: hidden;
                  text-overflow: ellipsis;
                  -webkit-font-smoothing: antialiased;
                }
                .mob-prof-row-sub {
                  font-size: 11.2px;
                  font-weight: 500;
                  color: #64748B;
                  line-height: 1.2;
                  margin-top: 1px;
                  white-space: nowrap;
                  overflow: hidden;
                  text-overflow: ellipsis;
                }
                .mob-prof-row-right {
                  display: flex;
                  align-items: center;
                  gap: 6px;
                  flex-shrink: 0;
                }
                .mob-prof-count-pill {
                  background: #F1F5F9;
                  color: #334155;
                  font-size: 11.5px;
                  font-weight: 700;
                  min-width: 22px;
                  height: 22px;
                  padding: 0 7px;
                  border-radius: 999px;
                  display: inline-flex;
                  align-items: center;
                  justify-content: center;
                }
                .mob-prof-count-pill.emerald {
                  background: #ECFDF5;
                  color: #059669;
                }
              `}</style>

              <div className="mob-prof-groups" style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 16 }}>
                {isAgent ? (
                  <>
                    {/* Agent Group 1: Workspace & Onboarding */}
                    <div>
                      <div className="mob-prof-group-label">এজেন্ট ওয়ার্কস্পেস</div>
                      <div className="mob-prof-card">
                        <button type="button" className="mob-prof-row" onClick={() => navigate('/agent')}>
                          <div className="mob-prof-row-left">
                            <div className="mob-prof-squircle" style={{ background: 'linear-gradient(145deg, #ECFDF5 0%, #A7F3D0 100%)', color: '#059669' }}>
                              <IconLayoutGrid size={19} stroke={2.1} />
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div className="mob-prof-row-title">এজেন্ট ওয়ার্কস্পেস ও ড্যাশবোর্ড</div>
                              <div className="mob-prof-row-sub">কমিশন ওয়ালেট, অনবোর্ডিং ও পরিসংখ্যান</div>
                            </div>
                          </div>
                          <div className="mob-prof-row-right">
                            <IconChevronRight size={17} color="#94A3B8" stroke={2.1} />
                          </div>
                        </button>

                        <button type="button" className="mob-prof-row" onClick={() => navigate('/agent/onboard/doctor')}>
                          <div className="mob-prof-row-left">
                            <div className="mob-prof-squircle" style={{ background: 'linear-gradient(145deg, #EFF6FF 0%, #BFDBFE 100%)', color: '#2563EB' }}>
                              <IconStethoscope size={19} stroke={2.1} />
                            </div>
                            <div className="mob-prof-row-title">নতুন ডাক্তার অনবোর্ডিং</div>
                          </div>
                          <div className="mob-prof-row-right">
                            <IconChevronRight size={17} color="#94A3B8" stroke={2.1} />
                          </div>
                        </button>

                        <button type="button" className="mob-prof-row" onClick={() => navigate('/agent/onboard/hospital')}>
                          <div className="mob-prof-row-left">
                            <div className="mob-prof-squircle" style={{ background: 'linear-gradient(145deg, #F5F3FF 0%, #DDD6FE 100%)', color: '#7C3AED' }}>
                              <IconBuildingHospital size={19} stroke={2.1} />
                            </div>
                            <div className="mob-prof-row-title">নতুন হাসপাতাল অনবোর্ডিং</div>
                          </div>
                          <div className="mob-prof-row-right">
                            <IconChevronRight size={17} color="#94A3B8" stroke={2.1} />
                          </div>
                        </button>

                        <button type="button" className="mob-prof-row" onClick={() => navigate('/agent/tracker')}>
                          <div className="mob-prof-row-left">
                            <div className="mob-prof-squircle" style={{ background: 'linear-gradient(145deg, #FFFBEB 0%, #FDE68A 100%)', color: '#D97706' }}>
                              <IconBookmark size={19} stroke={2.1} />
                            </div>
                            <div className="mob-prof-row-title">আমার অনবোর্ডিং সাবমিশনসমূহ</div>
                          </div>
                          <div className="mob-prof-row-right">
                            <IconChevronRight size={17} color="#94A3B8" stroke={2.1} />
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Agent Group 2: Account & Support */}
                    <div>
                      <div className="mob-prof-group-label">অ্যাকাউন্ট ও সহায়তা</div>
                      <div className="mob-prof-card">
                        <button type="button" className="mob-prof-row" onClick={() => openMobileSubView('profile')}>
                          <div className="mob-prof-row-left">
                            <div className="mob-prof-squircle" style={{ background: 'linear-gradient(145deg, #ECFDF5 0%, #A7F3D0 100%)', color: '#059669' }}>
                              <IconUser size={19} stroke={2.1} />
                            </div>
                            <div className="mob-prof-row-title">প্রোফাইল তথ্য ও বিবরণ</div>
                          </div>
                          <div className="mob-prof-row-right">
                            <IconChevronRight size={17} color="#94A3B8" stroke={2.1} />
                          </div>
                        </button>

                        <button type="button" className="mob-prof-row" onClick={() => openMobileSubView('support')}>
                          <div className="mob-prof-row-left">
                            <div className="mob-prof-squircle" style={{ background: 'linear-gradient(145deg, #FFFBEB 0%, #FDE68A 100%)', color: '#D97706' }}>
                              <IconTicket size={19} stroke={2.1} />
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div className="mob-prof-row-title">সাপোর্ট / অভিযোগ পোর্টাল</div>
                              <div className="mob-prof-row-sub">টিকিট ট্র্যাক ও জমা দিন</div>
                            </div>
                          </div>
                          <div className="mob-prof-row-right">
                            <IconChevronRight size={17} color="#94A3B8" stroke={2.1} />
                          </div>
                        </button>

                        <button type="button" className="mob-prof-row" onClick={logout}>
                          <div className="mob-prof-row-left">
                            <div className="mob-prof-squircle" style={{ background: 'linear-gradient(145deg, #FEF2F2 0%, #FECACA 100%)', color: '#DC2626' }}>
                              <IconLogout size={19} stroke={2.1} />
                            </div>
                            <div className="mob-prof-row-title" style={{ color: '#DC2626' }}>লগআউট</div>
                          </div>
                          <div className="mob-prof-row-right">
                            <IconChevronRight size={17} color="#FCA5A5" stroke={2.1} />
                          </div>
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Group 1: My Account */}
                    <div>
                      <div className="mob-prof-group-label">আমার অ্যাকাউন্ট</div>
                      <div className="mob-prof-card">
                        {(isAdmin || isDoctor || isManager) && (
                          <button type="button" className="mob-prof-row" onClick={() => navigate('/dashboard')}>
                            <div className="mob-prof-row-left">
                              <div className="mob-prof-squircle" style={{ background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)', color: '#FFFFFF' }}>
                                <IconLayoutGrid size={19} stroke={2.1} />
                              </div>
                              <div className="mob-prof-row-title" style={{ color: '#065F46', fontWeight: 700 }}>
                                {isAdmin ? 'অ্যাডমিন প্যানেল' : (isDoctor ? 'ডাক্তার প্যানেল' : 'হাসপাতাল প্যানেল')}
                              </div>
                            </div>
                            <div className="mob-prof-row-right">
                              <IconChevronRight size={17} color="#059669" stroke={2.2} />
                            </div>
                          </button>
                        )}

                        <button type="button" className="mob-prof-row" onClick={() => openMobileSubView('profile')}>
                          <div className="mob-prof-row-left">
                            <div className="mob-prof-squircle" style={{ background: 'linear-gradient(145deg, #ECFDF5 0%, #A7F3D0 100%)', color: '#059669' }}>
                              <IconUser size={19} stroke={2.1} />
                            </div>
                            <div className="mob-prof-row-title">প্রোফাইল তথ্য ও বিবরণ</div>
                          </div>
                          <div className="mob-prof-row-right">
                            <IconChevronRight size={17} color="#94A3B8" stroke={2.1} />
                          </div>
                        </button>

                        <button type="button" className="mob-prof-row" onClick={() => navigate('/my-appointments')}>
                          <div className="mob-prof-row-left">
                            <div className="mob-prof-squircle" style={{ background: 'linear-gradient(145deg, #EFF6FF 0%, #BFDBFE 100%)', color: '#2563EB' }}>
                              <IconCalendar size={19} stroke={2.1} />
                            </div>
                            <div className="mob-prof-row-title">আমার অ্যাপয়েন্টমেন্টসমূহ</div>
                          </div>
                          <div className="mob-prof-row-right">
                            <span className="mob-prof-count-pill emerald">{toBnNum(appointments.length)}</span>
                            <IconChevronRight size={17} color="#94A3B8" stroke={2.1} />
                          </div>
                        </button>

                        <button type="button" className="mob-prof-row" onClick={() => openMobileSubView('fav_doctors')}>
                          <div className="mob-prof-row-left">
                            <div className="mob-prof-squircle" style={{ background: 'linear-gradient(145deg, #FFF1F2 0%, #FECDD3 100%)', color: '#E11D48' }}>
                              <IconStethoscope size={19} stroke={2.1} />
                            </div>
                            <div className="mob-prof-row-title">পছন্দের ডাক্তার</div>
                          </div>
                          <div className="mob-prof-row-right">
                            <span className="mob-prof-count-pill">{toBnNum(favoriteDoctors.length)}</span>
                            <IconChevronRight size={17} color="#94A3B8" stroke={2.1} />
                          </div>
                        </button>

                        <button type="button" className="mob-prof-row" onClick={() => openMobileSubView('fav_hospitals')}>
                          <div className="mob-prof-row-left">
                            <div className="mob-prof-squircle" style={{ background: 'linear-gradient(145deg, #F5F3FF 0%, #DDD6FE 100%)', color: '#7C3AED' }}>
                              <IconBuildingHospital size={19} stroke={2.1} />
                            </div>
                            <div className="mob-prof-row-title">পছন্দের হাসপাতাল</div>
                          </div>
                          <div className="mob-prof-row-right">
                            <span className="mob-prof-count-pill">{toBnNum(favoriteHospitals.length)}</span>
                            <IconChevronRight size={17} color="#94A3B8" stroke={2.1} />
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Group 2: Emergency & Partner Service Profiles */}
                    <div>
                      <div className="mob-prof-group-label">জরুরি ও সেবা প্রোফাইল</div>
                      <div className="mob-prof-card">
                        <button type="button" className="mob-prof-row" onClick={() => navigate('/blood-donors/register')}>
                          <div className="mob-prof-row-left">
                            <div className="mob-prof-squircle" style={{ background: 'linear-gradient(145deg, #FFF1F2 0%, #FECDD3 100%)', color: '#E11D48' }}>
                              <IconDroplet size={19} stroke={2.1} />
                            </div>
                            <div className="mob-prof-row-title">রক্তদাতা প্রোফাইল ও রক্তদান</div>
                          </div>
                          <div className="mob-prof-row-right">
                            <IconChevronRight size={17} color="#94A3B8" stroke={2.1} />
                          </div>
                        </button>

                        <button type="button" className="mob-prof-row" onClick={() => navigate('/pharmacy-register')}>
                          <div className="mob-prof-row-left">
                            <div className="mob-prof-squircle" style={{ background: 'linear-gradient(145deg, #F0FDFA 0%, #99F6E4 100%)', color: '#0D9488' }}>
                              <IconBuildingStore size={19} stroke={2.1} />
                            </div>
                            <div className="mob-prof-row-title">ফার্মেসি প্রোফাইল ও ওষুধ সেবা</div>
                          </div>
                          <div className="mob-prof-row-right">
                            <IconChevronRight size={17} color="#94A3B8" stroke={2.1} />
                          </div>
                        </button>

                        <button type="button" className="mob-prof-row" onClick={() => navigate('/ambulance-register')}>
                          <div className="mob-prof-row-left">
                            <div className="mob-prof-squircle" style={{ background: 'linear-gradient(145deg, #FEF2F2 0%, #FECACA 100%)', color: '#DC2626' }}>
                              <IconAmbulance size={19} stroke={2.1} />
                            </div>
                            <div className="mob-prof-row-title">অ্যাম্বুলেন্স প্রোফাইল ও জরুরি সেবা</div>
                          </div>
                          <div className="mob-prof-row-right">
                            <IconChevronRight size={17} color="#94A3B8" stroke={2.1} />
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Group 3: Support & Session */}
                    <div>
                      <div className="mob-prof-group-label">সহায়তা ও সেটিংস</div>
                      <div className="mob-prof-card">
                        <button type="button" className="mob-prof-row" onClick={() => openMobileSubView('support')}>
                          <div className="mob-prof-row-left">
                            <div className="mob-prof-squircle" style={{ background: 'linear-gradient(145deg, #FFFBEB 0%, #FDE68A 100%)', color: '#D97706' }}>
                              <IconTicket size={19} stroke={2.1} />
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div className="mob-prof-row-title">সাপোর্ট / অভিযোগ পোর্টাল</div>
                              <div className="mob-prof-row-sub">টিকিট ট্র্যাক ও জমা দিন</div>
                            </div>
                          </div>
                          <div className="mob-prof-row-right">
                            <IconChevronRight size={17} color="#94A3B8" stroke={2.1} />
                          </div>
                        </button>

                        <button type="button" className="mob-prof-row" onClick={logout}>
                          <div className="mob-prof-row-left">
                            <div className="mob-prof-squircle" style={{ background: 'linear-gradient(145deg, #FEF2F2 0%, #FECACA 100%)', color: '#DC2626' }}>
                              <IconLogout size={19} stroke={2.1} />
                            </div>
                            <div className="mob-prof-row-title" style={{ color: '#DC2626' }}>লগআউট</div>
                          </div>
                          <div className="mob-prof-row-right">
                            <IconChevronRight size={17} color="#FCA5A5" stroke={2.1} />
                          </div>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            /* DEDICATED FULL MOBILE SUB-PAGE SCREEN */
            <div style={{ paddingBottom: 16 }}>
              {/* Shared Native App Sub-Page Styles */}
              <style>{`
                .mob-sub-surface,
                .mob-sub-surface * {
                  user-select: none;
                  -webkit-user-select: none;
                  -webkit-touch-callout: none;
                  -webkit-tap-highlight-color: transparent;
                }
                .mob-sub-surface input,
                .mob-sub-surface textarea {
                  user-select: text;
                  -webkit-user-select: text;
                }
                .mob-sub-card {
                  background: #FFFFFF;
                  border-radius: 18px;
                  border: 1px solid rgba(15, 23, 42, 0.06);
                  box-shadow: 0 6px 20px -6px rgba(15, 23, 42, 0.07), 0 1px 3px rgba(15, 23, 42, 0.03);
                  overflow: hidden;
                }
                .mob-sub-row {
                  width: 100%;
                  appearance: none;
                  -webkit-appearance: none;
                  background: transparent;
                  border: none;
                  padding: 12px 14px;
                  display: flex;
                  align-items: center;
                  justify-content: space-between;
                  gap: 11px;
                  cursor: pointer;
                  text-align: left;
                  position: relative;
                  transition: background-color 0.14s ease;
                  font-family: 'Hind Siliguri', sans-serif;
                }
                .mob-sub-row:active {
                  background: #F8FAFC;
                }
                .mob-sub-row + .mob-sub-row::before {
                  content: '';
                  position: absolute;
                  top: 0;
                  left: 62px;
                  right: 14px;
                  height: 1px;
                  background: #F1F5F9;
                }
                .mob-sub-squircle {
                  width: 38px;
                  height: 38px;
                  border-radius: 12px;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  flex-shrink: 0;
                  box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.85);
                }
                .mob-sub-input {
                  width: 100%;
                  padding: 11px 13px;
                  border-radius: 12px;
                  border: 1px solid #E2E8F0;
                  outline: none;
                  font-size: 13.5px;
                  font-weight: 500;
                  color: #0F172A;
                  background: #FFFFFF;
                  font-family: 'Hind Siliguri', 'Plus Jakarta Sans', sans-serif;
                  box-sizing: border-box;
                  transition: border-color 0.18s ease, box-shadow 0.18s ease;
                }
                .mob-sub-input:focus {
                  border-color: #059669;
                  box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.1);
                }
                .mob-sub-label {
                  font-size: 12.5px;
                  font-weight: 700;
                  color: #334155;
                  font-family: 'Hind Siliguri', sans-serif;
                }
              `}</style>

              {/* Sleek Mobile Navigation Bar (Active Sub-Page) */}
              <div className="mob-sub-surface" style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                background: '#FFFFFF',
                padding: '10px 12px',
                borderRadius: 18,
                border: '1px solid rgba(15, 23, 42, 0.06)',
                boxShadow: '0 6px 20px -6px rgba(15, 23, 42, 0.07), 0 1px 3px rgba(15, 23, 42, 0.03)',
                marginBottom: 14
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <button
                    type="button"
                    onClick={handleMobileBack}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 12,
                      background: 'linear-gradient(145deg, #ECFDF5 0%, #D1FAE5 100%)',
                      color: '#059669',
                      border: '1px solid rgba(5, 150, 105, 0.14)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      flexShrink: 0,
                      transition: 'transform 0.15s ease'
                    }}
                    title="পেছনে ফিরে যান"
                  >
                    <IconArrowLeft size={18} strokeWidth={2.3} />
                  </button>
                  <div style={{ minWidth: 0 }}>
                    <h5 style={{ margin: 0, fontWeight: 700, fontSize: 15, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontFamily: "'Hind Siliguri', sans-serif" }}>
                      {getMobileHeaderTitle()}
                    </h5>
                    <div style={{ fontSize: 11, color: '#64748B', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4, marginTop: 1, fontFamily: "'Hind Siliguri', sans-serif" }}>
                      <span>প্রোফাইল</span>
                      {mobileSubView === 'support' && <span>› সাপোর্ট</span>}
                      {supportView && <span>› {supportView === 'new_ticket' ? 'নতুন টিকিট' : supportView === 'tracking' ? 'ট্র্যাকিং' : 'তালিকা'}</span>}
                    </div>
                  </div>
                </div>

                {supportView && (
                  <button
                    type="button"
                    onClick={handleMobileHome}
                    style={{
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderRadius: 999,
                      padding: '5px 11px',
                      fontSize: 11.2,
                      fontWeight: 700,
                      color: '#475569',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      fontFamily: "'Hind Siliguri', sans-serif"
                    }}
                  >
                    মূল মেনু
                  </button>
                )}
              </div>

              {/* ── SUB-PAGE 1: PROFILE DETAILS & EDIT ── */}
              {mobileSubView === 'profile' && (
                <>
                  {saveSuccessMsg && (
                    <div style={{
                      background: '#ECFDF5',
                      border: '1.5px solid #A7F3D0',
                      color: '#065F46',
                      padding: '12px 16px',
                      borderRadius: 10,
                      fontWeight: 700,
                      fontSize: 13.5,
                      marginBottom: 16,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      boxShadow: '0 4px 14px rgba(16,185,129,0.08)'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <IconCheck size={18} color="#10B981" />
                        <span>{saveSuccessMsg}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSaveSuccessMsg('')}
                        style={{ background: 'transparent', border: 'none', color: '#059669', cursor: 'pointer', padding: 2 }}
                        title="বন্ধ করুন"
                      >
                        <IconX size={16} />
                      </button>
                    </div>
                  )}

                  {saveErrorMsg && (
                    <div style={{
                      background: '#FEF2F2',
                      border: '1.5px solid #FECACA',
                      color: '#991B1B',
                      padding: '12px 16px',
                      borderRadius: 10,
                      fontWeight: 700,
                      fontSize: 13.5,
                      marginBottom: 16,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <IconX size={18} color="#EF4444" />
                        <span>{saveErrorMsg}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSaveErrorMsg('')}
                        style={{ background: 'transparent', border: 'none', color: '#DC2626', cursor: 'pointer', padding: 2 }}
                        title="বন্ধ করুন"
                      >
                        <IconX size={16} />
                      </button>
                    </div>
                  )}

                <div style={{ background: 'white', borderRadius: 5, border: '1.5px solid #E2E8F0', padding: '20px 18px', position: 'relative', boxShadow: '0 8px 25px rgba(0,0,0,0.04)' }}>
                  
                  {/* EDIT ICON AT TOP RIGHT OF PROFILE CARD */}
                  <button
                    onClick={() => setEditing(!editing)}
                    style={{
                      position: 'absolute',
                      top: 14,
                      right: 14,
                      width: 36,
                      height: 36,
                      borderRadius: 5,
                      background: editing ? '#EF4444' : '#F0FDF4',
                      color: editing ? 'white' : '#00B875',
                      border: editing ? 'none' : '1px solid #DCFCE7',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      boxShadow: '0 4px 12px rgba(0,184,117,0.15)',
                      zIndex: 5
                    }}
                    title={editing ? 'বাতিল' : 'তথ্য সংশোধন করুন'}
                  >
                    {editing ? <IconX size={18} /> : <IconEdit size={18} />}
                  </button>

                  {!editing ? (
                    <div>
                      {/* Avatar & Main Info */}
                      <div style={{ textAlign: 'center', marginBottom: 18 }}>
                        <div style={{
                          width: 86, height: 86, borderRadius: 5,
                          background: photoPreview ? 'transparent' : getColor(displayName),
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 34, fontWeight: 800, color: 'white', margin: '0 auto 12px',
                          overflow: 'hidden', border: '3px solid #F0FDF4',
                          boxShadow: '0 6px 20px rgba(0,0,0,0.1)'
                        }}>
                          {photoPreview ? (
                            <img src={getMediaUrl(photoPreview)} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            getInitials(displayName)
                          )}
                        </div>
                        
                        <h4 style={{ fontWeight: 900, color: '#0F172A', fontSize: 20, margin: '0 0 4px' }}>{displayName}</h4>
                        
                        {/* ADDRESS */}
                        <div style={{
                          fontSize: 12.5,
                          color: '#059669',
                          fontWeight: 700,
                          margin: '0 auto 10px',
                          textAlign: 'center',
                          lineHeight: 1.5,
                          maxWidth: '100%',
                          padding: '0 12px',
                          wordBreak: 'break-word'
                        }}>
                          <IconMapPin size={15} style={{ display: 'inline-block', verticalAlign: '-2.5px', marginRight: 4, color: '#059669' }} />
                          <span>{displayAddress}</span>
                        </div>

                        {/* REGISTRATION NUMBER */}
                        <div style={{ fontSize: 12.5, color: '#64748B', fontWeight: 800, background: '#F8FAFC', padding: '4px 14px', borderRadius: 5, display: 'inline-block', border: '1px solid #E2E8F0' }}>
                          🆔 {isAgent ? 'এজেন্ট কোড' : 'রেজিস্ট্রেশন / আইডি'}: <span style={{ color: '#00B875' }}>{registrationNumber}</span>
                        </div>
                      </div>

                      <div style={{ height: 1, background: '#E2E8F0', margin: '18px 0' }} />

                      {/* Details Grid */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: 5, border: '1px solid #F1F5F9' }}>
                          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748B', marginBottom: 2 }}>মোবাইল নম্বর</div>
                          <div style={{ fontSize: 14.5, fontWeight: 800, color: '#0F172A' }}>{toBnNum(form.mobile) || 'দেওয়া নেই'}</div>
                        </div>

                        <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: 5, border: '1px solid #F1F5F9' }}>
                          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748B', marginBottom: 2 }}>ইমেইল ঠিকানা</div>
                          <div style={{ fontSize: 14.5, fontWeight: 800, color: '#0F172A', wordBreak: 'break-all' }}>{form.email || 'দেওয়া নেই'}</div>
                        </div>

                        {isPatient && (
                          <Row className="g-2">
                            <Col xs={6}>
                              <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: 5, border: '1px solid #F1F5F9' }}>
                                <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748B', marginBottom: 2 }}>লিঙ্গ</div>
                                <div style={{ fontSize: 14.5, fontWeight: 800, color: '#0F172A' }}>{GENDER_BN[form.gender] || form.gender || 'দেওয়া নেই'}</div>
                              </div>
                            </Col>

                            <Col xs={6}>
                              <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: 5, border: '1px solid #F1F5F9' }}>
                                <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748B', marginBottom: 2 }}>রক্তের গ্রুপ</div>
                                <div style={{ fontSize: 14.5, fontWeight: 800, color: '#EF4444' }}>{form.blood_group || 'দেওয়া নেই'}</div>
                              </div>
                            </Col>
                          </Row>
                        )}

                        {isAgent && (
                          <div style={{ background: '#F0FDF4', padding: '12px 14px', borderRadius: 5, border: '1px solid #DCFCE7' }}>
                            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#047857', marginBottom: 2 }}>অ্যাকাউন্ট স্ট্যাটাস</div>
                            <div style={{ fontSize: 14, fontWeight: 800, color: '#00803D' }}>সক্রিয় ফিল্ড পার্টনার (Active)</div>
                          </div>
                        )}
                      </div>

                      {/* RED LOGOUT BUTTON */}
                      <button
                        onClick={handleLogout}
                        style={{
                          width: '100%',
                          padding: '13px',
                          borderRadius: 5,
                          background: 'linear-gradient(135deg, #DC2626, #EF4444)',
                          color: 'white',
                          border: 'none',
                          fontWeight: 800,
                          fontSize: 14.5,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 8,
                          boxShadow: '0 6px 18px rgba(220,38,38,0.22)',
                          marginTop: 20
                        }}
                      >
                        <IconLogout size={18} />
                        লগআউট করুন
                      </button>
                    </div>
                  ) : (
                    /* EDIT FORM (ALL PATIENT TABLE & LOCATION FIELDS) */
                    <div>
                      <h5 style={{ fontWeight: 900, color: '#0F172A', fontSize: 18, marginBottom: 18 }}>
                        ✏️ তথ্য আপডেট করুন
                      </h5>

                      {/* PROFILE PICTURE CHANGE UPLOAD BOX */}
                      <div style={{ textAlign: 'center', marginBottom: 20, background: '#F8FAFC', padding: '16px 14px', borderRadius: 5, border: '1.5px dashed #CBD5E1' }}>
                        <div style={{ position: 'relative', display: 'inline-block', marginBottom: 10 }}>
                          <div style={{
                            width: 86, height: 86, borderRadius: 5,
                            background: photoPreview ? 'transparent' : getColor(displayName),
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 34, fontWeight: 800, color: 'white', margin: '0 auto',
                            overflow: 'hidden', border: '3px solid #00B875',
                            boxShadow: '0 6px 18px rgba(0,184,117,0.15)'
                          }}>
                            {photoPreview ? (
                              <img src={getMediaUrl(photoPreview)} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              getInitials(displayName)
                            )}
                          </div>
                        </div>

                        <div>
                          <label style={{
                            background: '#00B875',
                            color: 'white',
                            padding: '8px 20px',
                            borderRadius: 5,
                            fontSize: 13,
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            boxShadow: '0 4px 12px rgba(0,184,117,0.2)'
                          }}>
                            <IconCamera size={16} />
                            ছবি পরিবর্তন করুন
                            <input type="file" accept="image/*" onChange={handlePhotoChange} style={{ display: 'none' }} />
                          </label>
                          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 6 }}>নতুন প্রোফাইল ছবি গ্যালারি থেকে সিলেক্ট করুন</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>পূর্ণ নাম <span style={{ color: '#EF4444' }}>*</span></label>
                          <input data-profile-field="name" className="form-control" name="name" value={form.name} onChange={handleChange} placeholder="আপনার নাম লিখুন" style={{ padding: '11px 14px', borderRadius: 5, fontSize: 14, ...fieldErrorStyle('name') }} />
                          {renderFieldError('name')}
                        </div>

                        <div>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>মোবাইল নম্বর (পরিবর্তনযোগ্য নয়)</label>
                          <input className="form-control" name="mobile" value={form.mobile} disabled readOnly style={{ padding: '11px 14px', borderRadius: 5, fontSize: 14, background: '#F1F5F9', color: '#64748B', cursor: 'not-allowed' }} />
                        </div>

                        <div>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>ইমেইল ঠিকানা</label>
                          <input data-profile-field="email" className="form-control" name="email" value={form.email} onChange={handleChange} placeholder="example@domain.com" style={{ padding: '11px 14px', borderRadius: 5, fontSize: 14, ...fieldErrorStyle('email') }} />
                          {renderFieldError('email')}
                        </div>

                        {!isDoctorUser && (
                          <div>
                            <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>পেশা</label>
                            <input data-profile-field="occupation" className="form-control" name="occupation" value={form.occupation} onChange={handleChange} placeholder="আপনার পেশা লিখুন" style={{ padding: '11px 14px', borderRadius: 5, fontSize: 14 }} />
                          </div>
                        )}

                        <div>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>জন্ম তারিখ <span style={{ color: '#EF4444' }}>*</span></label>
                          <input data-profile-field="date_of_birth" className="form-control" name="date_of_birth" type="date" value={form.date_of_birth} onChange={handleChange} style={{ padding: '11px 14px', borderRadius: 5, fontSize: 14, ...fieldErrorStyle('date_of_birth') }} />
                          {renderFieldError('date_of_birth')}
                        </div>

                        <div>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>লিঙ্গ <span style={{ color: '#EF4444' }}>*</span></label>
                          <select data-profile-field="gender" className="form-select" name="gender" value={form.gender} onChange={handleChange} style={{ padding: '11px 14px', borderRadius: 5, fontSize: 14, ...fieldErrorStyle('gender') }}>
                            <option value="">লিঙ্গ নির্বাচন করুন</option>
                            <option value="male">পুরুষ</option>
                            <option value="female">নারী</option>
                            <option value="other">অন্যান্য</option>
                          </select>
                          {renderFieldError('gender')}
                        </div>

                        <div>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>রক্তের গ্রুপ <span style={{ color: '#EF4444' }}>*</span></label>
                          <select data-profile-field="blood_group" className="form-select" name="blood_group" value={form.blood_group} onChange={handleChange} style={{ padding: '11px 14px', borderRadius: 5, fontSize: 14, ...fieldErrorStyle('blood_group') }}>
                            <option value="">রক্তের গ্রুপ নির্বাচন করুন</option>
                            {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
                          </select>
                          {renderFieldError('blood_group')}
                        </div>

                        <div>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>বিভাগ <span style={{ color: '#EF4444' }}>*</span></label>
                          <select data-profile-field="division_id" name="division_id" className="form-select" value={form.division_id} onChange={handleDivisionChange} disabled={loadingDivisions} style={{ padding: '11px 14px', borderRadius: 5, fontSize: 14, ...fieldErrorStyle('division_id') }}>
                            <option value="">{loadingDivisions ? 'লোড হচ্ছে...' : 'বিভাগ নির্বাচন করুন'}</option>
                            {divisions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                          </select>
                          {renderFieldError('division_id')}
                        </div>

                        <div>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>জেলা <span style={{ color: '#EF4444' }}>*</span></label>
                          <select data-profile-field="district_id" name="district_id" className="form-select" value={form.district_id} onChange={handleDistrictChange} disabled={!form.division_id || loadingDistricts} style={{ padding: '11px 14px', borderRadius: 5, fontSize: 14, ...fieldErrorStyle('district_id') }}>
                            <option value="">{loadingDistricts ? 'লোড হচ্ছে...' : 'জেলা নির্বাচন করুন'}</option>
                            {districts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                          </select>
                          {renderFieldError('district_id')}
                        </div>

                        <div>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>উপজেলা / থানা <span style={{ color: '#EF4444' }}>*</span></label>
                          <select data-profile-field="upazila_id" name="upazila_id" className="form-select" value={form.upazila_id} onChange={handleUpazilaChange} disabled={!form.district_id || loadingUpazilas} style={{ padding: '11px 14px', borderRadius: 5, fontSize: 14, ...fieldErrorStyle('upazila_id') }}>
                            <option value="">{loadingUpazilas ? 'লোড হচ্ছে...' : 'উপজেলা নির্বাচন করুন'}</option>
                            {upazilas.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                          </select>
                          {renderFieldError('upazila_id')}
                        </div>

                        <div>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>ইউনিয়ন / এলাকা</label>
                          <select data-profile-field="union_id" name="union_id" className="form-select" value={form.union_id} onChange={handleUnionChange} disabled={!form.upazila_id || loadingUnions} style={{ padding: '11px 14px', borderRadius: 5, fontSize: 14 }}>
                            <option value="">{loadingUnions ? 'লোড হচ্ছে...' : 'ইউনিয়ন নির্বাচন করুন'}</option>
                            {unions.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                          </select>
                        </div>

                        {isDoctorUser && (
                          <>
                            <div>
                              <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>বিশেষজ্ঞতা (Specialty) <span style={{ color: '#EF4444' }}>*</span></label>
                              <select
                                data-profile-field="specialty_id"
                                className="form-select"
                                name="specialty_id"
                                value={form.specialty_id}
                                onChange={handleSpecialtyChange}
                                disabled={loadingSpecialties}
                                style={{ padding: '11px 14px', borderRadius: 5, fontSize: 14, ...fieldErrorStyle('specialty_id') }}
                              >
                                <option value="">{loadingSpecialties ? 'লোড হচ্ছে...' : 'বিশেষজ্ঞতা নির্বাচন করুন'}</option>
                                {specialties.map(s => (
                                  <option key={s.id} value={s.id}>
                                    {s.name || s.name_bn || s.title}
                                  </option>
                                ))}
                              </select>
                              {renderFieldError('specialty_id')}
                            </div>

                            <div>
                              <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>ডিগ্রি / শিক্ষাগত যোগ্যতা <span style={{ color: '#EF4444' }}>*</span></label>
                              <input data-profile-field="degree" className="form-control" name="degree" value={form.degree} onChange={handleChange} placeholder="MBBS, FCPS..." style={{ padding: '11px 14px', borderRadius: 5, fontSize: 14, ...fieldErrorStyle('degree') }} />
                              {renderFieldError('degree')}
                            </div>

                            <div>
                              <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>কর্মস্থল / চেম্বার <span style={{ color: '#EF4444' }}>*</span></label>
                              <input data-profile-field="workplace" className="form-control" name="workplace" value={form.workplace} onChange={handleChange} placeholder="চেম্বার বা কর্মস্থল লিখুন" style={{ padding: '11px 14px', borderRadius: 14, fontSize: 14, ...fieldErrorStyle('workplace') }} />
                              {renderFieldError('workplace')}
                            </div>

                            <div>
                              <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>কনসাল্টেশন ফি (৳)</label>
                              <input className="form-control" name="fee" type="number" value={form.fee} onChange={handleChange} placeholder="ফি লিখুন..." style={{ padding: '11px 14px', borderRadius: 14, fontSize: 14 }} />
                            </div>

                            <div>
                              <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>অভিজ্ঞতা (বছর)</label>
                              <input className="form-control" name="experience" value={form.experience} onChange={handleChange} placeholder="অভিজ্ঞতার বছর লিখুন" style={{ padding: '11px 14px', borderRadius: 14, fontSize: 14 }} />
                            </div>

                            <div>
                              <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>প্রফেশনাল বিবরণ (Bio)</label>
                              <textarea className="form-control" name="bio" rows={3} value={form.bio} onChange={handleChange} placeholder="আপনার সম্পর্কে সংক্ষিপ্ত বিবরণ লিখুন..." style={{ padding: '11px 14px', borderRadius: 14, fontSize: 14 }} />
                            </div>
                          </>
                        )}

                        <div style={{ display: 'flex', gap: 10, marginTop: 14, paddingTop: 14, borderTop: '1px solid #F1F5F9' }}>
                          <button
                            onClick={handleSave}
                            disabled={saving}
                            style={{
                              flex: 1,
                              background: '#00B875', color: 'white', border: 'none',
                              padding: '12px', borderRadius: 14, fontWeight: 800, fontSize: 14,
                              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                              boxShadow: '0 4px 12px rgba(0, 184, 117, 0.2)'
                            }}
                          >
                            {saving ? 'সংরক্ষণ হচ্ছে...' : 'পরিবর্তন সংরক্ষণ করুন'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                </>
              )}

              {/* â”€â”€ SUB-PAGE 2: SAVED DOCTORS â”€â”€ */}
              {mobileSubView === 'fav_doctors' && (
                <div style={{ background: 'white', borderRadius: 24, border: '1.5px solid #E2E8F0', padding: '24px 20px', boxShadow: '0 8px 25px rgba(0,0,0,0.04)' }}>
                  <h5 style={{ fontWeight: 900, color: '#0F172A', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8, fontSize: 18 }}>
                    <IconHeart size={22} color="#EF4444" />
                    পছন্দের ডাক্তার ({toBnNum(favoriteDoctors.length)})
                  </h5>

                  {favoriteDoctors.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      {favoriteDoctors.map((doc, idx) => (
                        <DoctorCard key={doc.id || idx} doctor={doc} showBookingButton={true} />
                      ))}
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '48px 16px', background: '#FAFAFA', borderRadius: 20, border: '1.5px dashed #CBD5E1' }}>
                      <IconBookmark size={44} color="#94A3B8" style={{ marginBottom: 12 }} />
                      <h6 style={{ fontWeight: 800, color: '#0F172A', marginBottom: 6, fontSize: 16 }}>কোনো পছন্দের ডাক্তার সেভ করা নেই</h6>
                      <button onClick={() => navigate('/doctors')} style={{ background: '#00B875', color: 'white', border: 'none', padding: '12px 24px', borderRadius: 14, fontWeight: 800, fontSize: 14, cursor: 'pointer', marginTop: 14 }}>
                        ডাক্তার খুঁজুন →
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* SUB-PAGE 4: SUPPORT TICKET PORTAL (Matching Main Profile Flagship Design) */}
              {mobileSubView === 'support' && (
                <div className="mob-sub-surface" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

                  {/* ── LANDING PAGE ── */}
                  {supportView === null && (
                    <div>
                      <div style={{ fontSize: 11.8, fontWeight: 700, color: '#64748B', padding: '0 6px 6px 6px', fontFamily: "'Hind Siliguri', sans-serif" }}>
                        সাপোর্ট অপশনসমূহ
                      </div>
                      <div className="mob-sub-card">
                        {/* Row 1: Ticket List */}
                        <button type="button" className="mob-sub-row" onClick={() => openSupportView('list')}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                            <div className="mob-sub-squircle" style={{ background: 'linear-gradient(145deg, #EFF6FF 0%, #BFDBFE 100%)', color: '#2563EB' }}>
                              <IconBookmark size={19} stroke={2.1} />
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 600, fontSize: 14, color: '#1E293B', lineHeight: 1.25 }}>জমা দেওয়া টিকিট লিস্ট</div>
                              <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 500, marginTop: 1 }}>পূর্ববর্তী সকল টিকিট দেখুন</div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                            {userTickets.length > 0 && (
                              <span style={{ background: '#EFF6FF', color: '#2563EB', fontSize: 11, fontWeight: 700, minWidth: 22, height: 22, padding: '0 7px', borderRadius: 999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                                {toBnNum(userTickets.length)}
                              </span>
                            )}
                            <IconChevronRight size={17} color="#94A3B8" stroke={2.1} />
                          </div>
                        </button>

                        {/* Row 2: New Ticket */}
                        <button type="button" className="mob-sub-row" onClick={() => openSupportView('new_ticket')}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                            <div className="mob-sub-squircle" style={{ background: 'linear-gradient(145deg, #ECFDF5 0%, #A7F3D0 100%)', color: '#059669' }}>
                              <IconTicket size={19} stroke={2.1} />
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 600, fontSize: 14, color: '#1E293B', lineHeight: 1.25 }}>নতুন টিকিট / অভিযোগ</div>
                              <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 500, marginTop: 1 }}>নতুন সমস্যা বা মতামত জমা দিন</div>
                            </div>
                          </div>
                          <IconChevronRight size={17} color="#94A3B8" stroke={2.1} />
                        </button>

                        {/* Row 3: Track Ticket */}
                        <button type="button" className="mob-sub-row" onClick={() => openSupportView('tracking')}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                            <div className="mob-sub-squircle" style={{ background: 'linear-gradient(145deg, #FFFBEB 0%, #FDE68A 100%)', color: '#D97706' }}>
                              <IconActivity size={19} stroke={2.1} />
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 600, fontSize: 14, color: '#1E293B', lineHeight: 1.25 }}>টিকিট ট্র্যাকিং</div>
                              <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 500, marginTop: 1 }}>টিকিট আইডি দিয়ে লাইভ স্ট্যাটাস দেখুন</div>
                            </div>
                          </div>
                          <IconChevronRight size={17} color="#94A3B8" stroke={2.1} />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* ── NEW TICKET FORM ── */}
                  {supportView === 'new_ticket' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

                      {/* Success Card */}
                      {submittedTicket && (
                        <div className="mob-sub-card" style={{ padding: '24px 18px 20px', textAlign: 'center', borderColor: '#A7F3D0' }}>
                          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg, #00B875, #059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', boxShadow: '0 8px 22px rgba(5, 150, 105, 0.28)' }}>
                            <IconCheck size={32} color="white" strokeWidth={3} />
                          </div>
                          <div style={{ fontSize: 18, fontWeight: 800, color: '#064E3B', marginBottom: 4, fontFamily: "'Hind Siliguri', sans-serif" }}>টিকিট সফলভাবে জমা হয়েছে!</div>
                          <div style={{ fontSize: 13, color: '#475569', fontWeight: 500, marginBottom: 16, lineHeight: 1.5, fontFamily: "'Hind Siliguri', sans-serif" }}>আমাদের টিম শীঘ্রই আপনার সাথে যোগাযোগ করবে।</div>
                          <div style={{ background: '#F4FDF9', borderRadius: 14, border: '1px dashed #6EE7B7', padding: '12px 14px', marginBottom: 16, textAlign: 'left' }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', marginBottom: 5 }}>আপনার টিকিট আইডি</div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                              <div style={{ fontSize: 19, fontWeight: 800, fontFamily: 'monospace', color: '#059669', letterSpacing: '0.05em' }}>{submittedTicket.id}</div>
                              <button type="button" onClick={() => handleCopyTicketId(submittedTicket.id)} style={{ background: '#059669', border: 'none', borderRadius: 999, padding: '6px 12px', fontSize: 12, fontWeight: 700, color: 'white', display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0 }}>
                                <IconCopy size={13} />
                                {copiedTicketId ? 'কপি হয়েছে' : 'আইডি কপি'}
                              </button>
                            </div>
                            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4, borderTop: '1px solid #D1FAE5', paddingTop: 9, fontSize: 12.2, color: '#475569' }}>
                              <div><strong style={{ color: '#1E293B' }}>বিষয়:</strong> {submittedTicket.subject}</div>
                              <div><strong style={{ color: '#1E293B' }}>ক্যাটাগরি:</strong> {submittedTicket.category}</div>
                              <div><strong style={{ color: '#1E293B' }}>জরুরি মাত্রা:</strong> {submittedTicket.priority}</div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <button type="button" onClick={() => { openSupportView('tracking'); setProfileTrackId(submittedTicket.id); }} style={{ width: '100%', height: 44, borderRadius: 12, background: 'linear-gradient(135deg, #00B875 0%, #059669 100%)', color: 'white', border: 'none', fontWeight: 700, fontSize: 14, cursor: 'pointer', boxShadow: '0 4px 14px rgba(5, 150, 105, 0.25)', fontFamily: "'Hind Siliguri', sans-serif" }}>
                              টিকিট স্ট্যাটাস দেখুন
                            </button>
                            <button type="button" onClick={() => setSubmittedTicket(null)} style={{ width: '100%', height: 42, borderRadius: 12, background: '#F8FAFC', color: '#475569', border: '1px solid #E2E8F0', fontWeight: 600, fontSize: 13.5, cursor: 'pointer', fontFamily: "'Hind Siliguri', sans-serif" }}>
                              আরেকটি টিকিট জমা দিন
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Form */}
                      {!submittedTicket && (
                        <div className="mob-sub-card">
                          <div style={{
                            padding: '12px 15px',
                            background: 'linear-gradient(135deg, #FFFFFF 0%, #F4FDF9 100%)',
                            borderBottom: '1px solid #F1F5F9',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10
                          }}>
                            <div className="mob-sub-squircle" style={{ width: 34, height: 34, borderRadius: 10, background: 'linear-gradient(145deg, #ECFDF5 0%, #A7F3D0 100%)', color: '#059669' }}>
                              <IconTicket size={18} stroke={2.1} />
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A', lineHeight: 1.2, fontFamily: "'Hind Siliguri', sans-serif" }}>সমস্যার তথ্য দিন</div>
                              <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 500, fontFamily: "'Hind Siliguri', sans-serif" }}>আমাদের সাপোর্ট টিম দ্রুত সমাধান করবে</div>
                            </div>
                          </div>

                          <form onSubmit={handleSupportTicketSubmit} style={{ padding: '14px 15px 16px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                              {/* Name */}
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                                  <label className="mob-sub-label" style={{ margin: 0 }}>আপনার নাম <span style={{ color: '#EF4444' }}>*</span></label>
                                  {lockedTicketName && (
                                    <span style={{ fontSize: 10.5, fontWeight: 700, color: '#059669', background: '#ECFDF5', padding: '1.5px 7px', borderRadius: 999, border: '1px solid #A7F3D0' }}>
                                      অটো-ফিল্ড
                                    </span>
                                  )}
                                </div>
                                <input
                                  required
                                  readOnly={Boolean(lockedTicketName)}
                                  value={lockedTicketName || ticketForm.name}
                                  onChange={e => { if (!lockedTicketName) setTicketForm({ ...ticketForm, name: e.target.value }) }}
                                  placeholder="উদাঃ সাকিব হাসান"
                                  className="mob-sub-input"
                                  style={{
                                    color: lockedTicketName ? '#475569' : '#0F172A',
                                    background: lockedTicketName ? '#F8FAFC' : '#FFFFFF',
                                    cursor: lockedTicketName ? 'not-allowed' : 'text',
                                  }}
                                />
                              </div>

                              {/* Contact */}
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                                  <label className="mob-sub-label" style={{ margin: 0 }}>মোবাইল নম্বর / ইমেইল <span style={{ color: '#EF4444' }}>*</span></label>
                                  {lockedTicketContact && (
                                    <span style={{ fontSize: 10.5, fontWeight: 700, color: '#059669', background: '#ECFDF5', padding: '1.5px 7px', borderRadius: 999, border: '1px solid #A7F3D0' }}>
                                      অটো-ফিল্ড
                                    </span>
                                  )}
                                </div>
                                <div style={{ position: 'relative' }}>
                                  <input
                                    required
                                    readOnly={Boolean(lockedTicketContact)}
                                    value={lockedTicketContact || ticketForm.contact}
                                    onChange={e => {
                                      if (lockedTicketContact) return
                                      setTicketForm({ ...ticketForm, contact: e.target.value })
                                      if (contactWarning) setContactWarning('')
                                      if (contactSuccess) setContactSuccess('')
                                    }}
                                    onBlur={e => { if (!lockedTicketContact) checkContactRegistration(e.target.value) }}
                                    placeholder="017XXXXXXXX / email@example.com"
                                    className="mob-sub-input"
                                    style={{
                                      borderColor: contactWarning ? '#EF4444' : contactSuccess ? '#10B981' : '#E2E8F0',
                                      color: lockedTicketContact ? '#475569' : '#0F172A',
                                      background: lockedTicketContact ? '#F8FAFC' : (contactWarning ? '#FEF2F2' : contactSuccess ? '#F0FDF4' : '#FFFFFF'),
                                      cursor: lockedTicketContact ? 'not-allowed' : 'text',
                                    }}
                                  />
                                  {contactChecking && (<div style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 11.5, color: '#64748B' }}>যাচাই হচ্ছে...</div>)}
                                </div>
                                {contactSuccess && (<div style={{ marginTop: 5, fontSize: 12, color: '#059669', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}><IconCheck size={14} /> {contactSuccess}</div>)}
                              </div>

                              {/* Category */}
                              <div style={{ position: 'relative' }}>
                                <label className="mob-sub-label" style={{ display: 'block', marginBottom: 5 }}>সমস্যার ক্যাটাগরি <span style={{ color: '#EF4444' }}>*</span></label>
                                <div
                                  onClick={() => { setCategoryDropdownOpen(!categoryDropdownOpen); setPriorityDropdownOpen(false); }}
                                  style={{
                                    width: '100%', padding: '11px 13px', borderRadius: 12,
                                    border: categoryDropdownOpen ? '1px solid #059669' : '1px solid #E2E8F0',
                                    background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                    fontSize: 13.5, fontWeight: 600, color: '#1E293B', cursor: 'pointer',
                                    boxShadow: categoryDropdownOpen ? '0 0 0 3px rgba(5,150,105,0.1)' : 'none',
                                    boxSizing: 'border-box', fontFamily: "'Hind Siliguri', sans-serif"
                                  }}
                                >
                                  <span>{ticketForm.category || 'অ্যাপয়েন্টমেন্ট সমস্যা'}</span>
                                  <IconChevronDown size={17} color="#64748B" style={{ transform: categoryDropdownOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease', flexShrink: 0 }} />
                                </div>
                                {categoryDropdownOpen && (
                                  <div style={{ position: 'absolute', top: 'calc(100% + 5px)', left: 0, right: 0, background: '#FFFFFF', borderRadius: 14, border: '1px solid #E2E8F0', boxShadow: '0 10px 24px rgba(15,23,42,0.12)', zIndex: 60, overflow: 'hidden' }}>
                                    {['অ্যাপয়েন্টমেন্ট সমস্যা', 'পেমেন্ট ও রিফান্ড', 'ভিডিও কল সমস্যা', 'ডাক্তার সম্পর্কিত তথ্য', 'অন্যান্য জিজ্ঞাসা'].map((cat, idx, arr) => {
                                      const isSelected = ticketForm.category === cat;
                                      return (<div key={cat} onClick={() => { setTicketForm({ ...ticketForm, category: cat }); setCategoryDropdownOpen(false); }} style={{ padding: '10px 14px', fontSize: 13.5, fontWeight: isSelected ? 700 : 500, color: isSelected ? '#059669' : '#1E293B', background: isSelected ? '#ECFDF5' : '#FFFFFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: idx !== arr.length - 1 ? '1px solid #F1F5F9' : 'none', fontFamily: "'Hind Siliguri', sans-serif" }}><span>{cat}</span>{isSelected && <IconCheck size={15} color="#059669" />}</div>);
                                    })}
                                  </div>
                                )}
                              </div>

                              {/* Priority */}
                              <div style={{ position: 'relative' }}>
                                <label className="mob-sub-label" style={{ display: 'block', marginBottom: 5 }}>জরুরি মাত্রা (Priority) <span style={{ color: '#EF4444' }}>*</span></label>
                                <div
                                  onClick={() => { setPriorityDropdownOpen(!priorityDropdownOpen); setCategoryDropdownOpen(false); }}
                                  style={{
                                    width: '100%', padding: '11px 13px', borderRadius: 12,
                                    border: priorityDropdownOpen ? '1px solid #059669' : '1px solid #E2E8F0',
                                    background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                    fontSize: 13.5, fontWeight: 600, color: '#1E293B', cursor: 'pointer',
                                    boxShadow: priorityDropdownOpen ? '0 0 0 3px rgba(5,150,105,0.1)' : 'none',
                                    boxSizing: 'border-box', fontFamily: "'Hind Siliguri', sans-serif"
                                  }}
                                >
                                  <span>{ticketForm.priority === 'অত্যন্ত জরুরী' ? 'অত্যন্ত জরুরী (Critical)' : ticketForm.priority === 'জরুরী' ? 'জরুরী (High Priority)' : 'সাধারণ (Normal)'}</span>
                                  <IconChevronDown size={17} color="#64748B" style={{ transform: priorityDropdownOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease', flexShrink: 0 }} />
                                </div>
                                {priorityDropdownOpen && (
                                  <div style={{ position: 'absolute', top: 'calc(100% + 5px)', left: 0, right: 0, background: '#FFFFFF', borderRadius: 14, border: '1px solid #E2E8F0', boxShadow: '0 10px 24px rgba(15,23,42,0.12)', zIndex: 60, overflow: 'hidden' }}>
                                    {[{ value: 'সাধারণ', label: 'সাধারণ (Normal)' }, { value: 'জরুরী', label: 'জরুরী (High Priority)' }, { value: 'অত্যন্ত জরুরী', label: 'অত্যন্ত জরুরী (Critical)' }].map((p, idx, arr) => {
                                      const isSelected = ticketForm.priority === p.value;
                                      return (<div key={p.value} onClick={() => { setTicketForm({ ...ticketForm, priority: p.value }); setPriorityDropdownOpen(false); }} style={{ padding: '10px 14px', fontSize: 13.5, fontWeight: isSelected ? 700 : 500, color: isSelected ? '#059669' : '#1E293B', background: isSelected ? '#ECFDF5' : '#FFFFFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: idx !== arr.length - 1 ? '1px solid #F1F5F9' : 'none', fontFamily: "'Hind Siliguri', sans-serif" }}><span>{p.label}</span>{isSelected && <IconCheck size={15} color="#059669" />}</div>);
                                    })}
                                  </div>
                                )}
                              </div>

                              {/* Subject */}
                              <div>
                                <label className="mob-sub-label" style={{ display: 'block', marginBottom: 5 }}>বিষয়ের শিরোনাম <span style={{ color: '#EF4444' }}>*</span></label>
                                <input required value={ticketForm.subject} onChange={e => setTicketForm({ ...ticketForm, subject: e.target.value })} placeholder="উদাঃ বিকাশ পেমেন্ট সম্পন্ন কিন্তু স্লট কনফার্ম হয়নি" className="mob-sub-input" />
                              </div>

                              {/* Message */}
                              <div>
                                <label className="mob-sub-label" style={{ display: 'block', marginBottom: 5 }}>সমস্যার বিস্তারিত বিবরণ <span style={{ color: '#EF4444' }}>*</span></label>
                                <textarea required rows={4} value={ticketForm.message} onChange={e => setTicketForm({ ...ticketForm, message: e.target.value })} placeholder="আপনার সমস্যাটি বিস্তারিত লিখুন..." className="mob-sub-input" style={{ lineHeight: 1.5, resize: 'vertical' }} />
                              </div>

                              {contactWarning && (<div style={{ padding: '10px 12px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 12, color: '#991B1B', fontSize: 12.5, fontWeight: 600 }}>⚠️ {contactWarning}</div>)}

                              <button type="submit" disabled={ticketSubmitting} style={{ width: '100%', height: 46, borderRadius: 13, background: 'linear-gradient(135deg, #00B875 0%, #059669 100%)', color: 'white', border: 'none', fontWeight: 700, fontSize: 14.5, cursor: ticketSubmitting ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, boxShadow: '0 6px 16px rgba(5, 150, 105, 0.26)', marginTop: 2, fontFamily: "'Hind Siliguri', sans-serif" }}>
                                <IconTicket size={18} />
                                {ticketSubmitting ? 'জমা হচ্ছে...' : 'টিকিট সাবমিট করুন'}
                              </button>
                            </div>
                          </form>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── TRACKING VIEW ── */}
                  {supportView === 'tracking' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div className="mob-sub-card">
                        <div style={{
                          padding: '13px 15px',
                          background: 'linear-gradient(135deg, #FFFFFF 0%, #FFFDF5 100%)',
                          borderBottom: '1px solid #F1F5F9',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 11
                        }}>
                          <div className="mob-sub-squircle" style={{ background: 'linear-gradient(145deg, #FFFBEB 0%, #FDE68A 100%)', color: '#D97706' }}>
                            <IconActivity size={19} stroke={2.1} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 14.5, color: '#0F172A', lineHeight: 1.2, fontFamily: "'Hind Siliguri', sans-serif" }}>টিকিট ট্র্যাকিং</div>
                            <div style={{ fontSize: 11.8, color: '#64748B', fontWeight: 500, fontFamily: "'Hind Siliguri', sans-serif" }}>টিকিট আইডি দিয়ে লাইভ স্ট্যাটাস জানুন</div>
                          </div>
                        </div>

                        <div style={{ padding: '14px 15px 16px' }}>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
                            <div style={{ flex: 1, position: 'relative' }}>
                              <input
                                value={profileTrackId}
                                onChange={e => {
                                  setProfileTrackId(e.target.value.toUpperCase());
                                  if (profileTrackError) setProfileTrackError('');
                                }}
                                placeholder="TID-XXXXXX"
                                className="mob-sub-input"
                                style={{
                                  height: 44,
                                  padding: '0 34px 0 13px',
                                  fontWeight: 700,
                                  fontFamily: 'monospace',
                                  letterSpacing: '0.04em'
                                }}
                              />
                              {profileTrackId && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setProfileTrackId('');
                                    setProfileTrackResult(null);
                                    setProfileTrackError('');
                                  }}
                                  style={{
                                    position: 'absolute',
                                    right: 10,
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    background: '#F1F5F9',
                                    border: 'none',
                                    borderRadius: '50%',
                                    width: 22,
                                    height: 22,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    color: '#64748B'
                                  }}
                                >
                                  <IconX size={12} />
                                </button>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={handleTrackTicket}
                              disabled={profileTrackLoading || !profileTrackId.trim()}
                              style={{
                                height: 44,
                                minWidth: 96,
                                padding: '0 14px',
                                borderRadius: 12,
                                background: 'linear-gradient(135deg, #00B875 0%, #059669 100%)',
                                color: 'white',
                                border: 'none',
                                fontWeight: 700,
                                fontSize: 13.5,
                                cursor: (profileTrackLoading || !profileTrackId.trim()) ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 5,
                                whiteSpace: 'nowrap',
                                flexShrink: 0,
                                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                                opacity: (profileTrackLoading || !profileTrackId.trim()) ? 0.65 : 1,
                                fontFamily: "'Hind Siliguri', sans-serif"
                              }}
                            >
                              {profileTrackLoading ? (
                                <>
                                  <div className="spinner-border spinner-border-sm" style={{ width: 13, height: 13, borderWidth: 2 }} />
                                  <span>খুঁজছি...</span>
                                </>
                              ) : (
                                <>
                                  <IconRefresh size={15} />
                                  <span>খুঁজুন</span>
                                </>
                              )}
                            </button>
                          </div>

                          {profileTrackError && (
                            <div style={{ marginTop: 12, padding: '10px 12px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 12, color: '#991B1B', fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <span>⚠️ {profileTrackError}</span>
                              <button type="button" onClick={() => setProfileTrackError('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#991B1B' }}>
                                <IconX size={14} />
                              </button>
                            </div>
                          )}

                          {/* Result Output Card */}
                          {profileTrackResult && (
                            <div style={{
                              marginTop: 14,
                              padding: '14px',
                              background: '#F8FAFC',
                              borderRadius: 14,
                              border: '1px solid #E2E8F0',
                              position: 'relative'
                            }}>
                              <button
                                type="button"
                                onClick={() => setProfileTrackResult(null)}
                                style={{
                                  position: 'absolute',
                                  top: 10,
                                  right: 10,
                                  width: 26,
                                  height: 26,
                                  borderRadius: '50%',
                                  background: '#E2E8F0',
                                  border: 'none',
                                  color: '#475569',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer'
                                }}
                                title="বন্ধ করুন"
                              >
                                <IconX size={14} />
                              </button>

                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10, paddingRight: 30 }}>
                                <span style={{
                                  background: profileTrackResult.status === 'সমাধান হয়েছে' || profileTrackResult.status === 'resolved' ? '#DCFCE7' : '#FEF3C7',
                                  color: profileTrackResult.status === 'সমাধান হয়েছে' || profileTrackResult.status === 'resolved' ? '#15803D' : '#B45309',
                                  fontWeight: 700,
                                  padding: '3px 10px',
                                  borderRadius: 999,
                                  fontSize: 11.5
                                }}>
                                  {profileTrackResult.status || 'অপেক্ষমাণ (Pending)'}
                                </span>
                                <span style={{
                                  background: '#EFF6FF',
                                  color: '#1D4ED8',
                                  fontWeight: 600,
                                  padding: '3px 10px',
                                  borderRadius: 999,
                                  fontSize: 11.2
                                }}>
                                  অগ্রাধিকার: {profileTrackResult.priority || 'সাধারণ'}
                                </span>
                              </div>

                              <div style={{ fontSize: 14, fontWeight: 700, color: '#1E293B', marginBottom: 3 }}>
                                <span style={{ color: '#64748B', fontWeight: 600 }}>বিষয়:</span> {profileTrackResult.subject}
                              </div>
                              <div style={{ fontSize: 12, color: '#64748B', marginBottom: profileTrackResult.note ? 10 : 0 }}>
                                তারিখ: {profileTrackResult.date || 'আজ'}
                              </div>

                              {profileTrackResult.note && (
                                <div style={{ marginTop: 10, padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1FAE5', borderRadius: 11, fontSize: 12.5, color: '#0F172A', fontWeight: 500, lineHeight: 1.5 }}>
                                  <div style={{ fontSize: 10.5, fontWeight: 800, color: '#059669', marginBottom: 2 }}>সাপোর্ট নোট</div>
                                  {profileTrackResult.note}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── TICKET LIST VIEW ── */}
                  {supportView === 'list' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {/* Header Card */}
                      <div className="mob-sub-card" style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                          <div className="mob-sub-squircle" style={{ background: 'linear-gradient(145deg, #EFF6FF 0%, #BFDBFE 100%)', color: '#2563EB' }}>
                            <IconBookmark size={19} stroke={2.1} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 14.5, color: '#0F172A', lineHeight: 1.2, fontFamily: "'Hind Siliguri', sans-serif" }}>আমার টিকিটসমূহ</div>
                            <div style={{ fontSize: 11.8, color: '#64748B', fontWeight: 500, fontFamily: "'Hind Siliguri', sans-serif" }}>
                              মোট {toBnNum(userTickets.length)}টি টিকিট
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={loadUserTickets}
                          disabled={loadingUserTickets}
                          style={{
                            padding: '6px 12px',
                            borderRadius: 999,
                            background: '#F8FAFC',
                            border: '1px solid #E2E8F0',
                            color: '#475569',
                            fontWeight: 700,
                            fontSize: 12,
                            cursor: loadingUserTickets ? 'not-allowed' : 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            fontFamily: "'Hind Siliguri', sans-serif"
                          }}
                        >
                          <IconRefresh size={13} className={loadingUserTickets ? 'spinner-border spinner-border-sm' : ''} />
                          <span>রিফ্রেশ</span>
                        </button>
                      </div>

                      {/* Loading State */}
                      {loadingUserTickets && (
                        <div className="mob-sub-card" style={{ textAlign: 'center', padding: '32px 16px' }}>
                          <div className="spinner-border text-success" style={{ width: 28, height: 28, borderWidth: 2.5, marginBottom: 10 }} />
                          <div style={{ fontSize: 13.5, fontWeight: 600, color: '#64748B' }}>টিকিট লোড হচ্ছে...</div>
                        </div>
                      )}

                      {/* Error State */}
                      {!loadingUserTickets && userTicketsError && (
                        <div style={{ padding: '12px 14px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 14, color: '#991B1B', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                          <span>⚠️ {userTicketsError}</span>
                          <button type="button" onClick={loadUserTickets} style={{ background: '#DC2626', color: 'white', border: 'none', padding: '5px 10px', borderRadius: 999, fontSize: 11.5, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>আবার চেষ্টা করুন</button>
                        </div>
                      )}

                      {/* Cards List */}
                      {!loadingUserTickets && !userTicketsError && userTickets.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {userTickets.map((t, idx) => {
                            const isResolved = t.status === 'resolved' || t.status === 'সমাধান হয়েছে';
                            const isProcessing = t.status === 'processing' || t.status === 'প্রক্রিয়াধীন';
                            const isClosed = t.status === 'closed' || t.status === 'বাতিল';

                            const statusBg = isResolved ? '#DCFCE7' : isProcessing ? '#EFF6FF' : isClosed ? '#F1F5F9' : '#FEF3C7';
                            const statusColor = isResolved ? '#15803D' : isProcessing ? '#1D4ED8' : isClosed ? '#475569' : '#B45309';
                            const statusLabel = isResolved ? 'সমাধান হয়েছে' : isProcessing ? 'প্রক্রিয়াধীন' : isClosed ? 'বন্ধ/বাতিল' : 'অপেক্ষমাণ';

                            return (
                              <div key={t.id || idx} className="mob-sub-card" style={{ padding: '13px 14px', display: 'flex', flexDirection: 'column', gap: 9 }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                    <span style={{ fontSize: 12, fontWeight: 800, fontFamily: 'monospace', color: '#059669', background: '#ECFDF5', padding: '3px 9px', borderRadius: 8, border: '1px solid #A7F3D0' }}>
                                      {t.ticket_number || ('TID-' + t.id)}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyTicketId(t.ticket_number || ('TID-' + t.id))}
                                      style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 7, width: 24, height: 24, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', cursor: 'pointer' }}
                                      title="আইডি কপি করুন"
                                    >
                                      <IconCopy size={13} />
                                    </button>
                                  </div>

                                  <div style={{ display: 'flex', gap: 5 }}>
                                    <span style={{ background: statusBg, color: statusColor, fontWeight: 700, padding: '2.5px 9px', borderRadius: 999, fontSize: 11 }}>
                                      {statusLabel}
                                    </span>
                                    {t.priority && (
                                      <span style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', color: '#64748B', fontWeight: 600, padding: '2.5px 8px', borderRadius: 999, fontSize: 10.8 }}>
                                        {t.priority}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div>
                                  <div style={{ fontWeight: 700, fontSize: 14, color: '#0F172A', lineHeight: 1.3, marginBottom: 2, fontFamily: "'Hind Siliguri', sans-serif" }}>
                                    {t.subject}
                                  </div>
                                  <div style={{ fontSize: 12, color: '#059669', fontWeight: 600, fontFamily: "'Hind Siliguri', sans-serif" }}>
                                    {t.category || 'সাধারণ'}
                                  </div>
                                </div>

                                {t.message && (
                                  <div style={{ fontSize: 12.5, color: '#475569', background: '#F8FAFC', padding: '9px 11px', borderRadius: 10, border: '1px solid #F1F5F9', lineHeight: 1.45 }}>
                                    {t.message}
                                  </div>
                                )}

                                {t.admin_note && (
                                  <div style={{ padding: '9px 11px', background: '#F4FDF9', border: '1px solid #A7F3D0', borderRadius: 10, fontSize: 12.5, color: '#064E3B', fontWeight: 500, lineHeight: 1.45 }}>
                                    <div style={{ fontSize: 10.5, fontWeight: 800, color: '#059669', marginBottom: 2 }}>✓ সাপোর্ট টিম নোট</div>
                                    {t.admin_note}
                                  </div>
                                )}

                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid #F1F5F9' }}>
                                  <span style={{ fontSize: 11.5, color: '#94A3B8', fontWeight: 500 }}>
                                    {t.created_at ? new Date(t.created_at).toLocaleDateString('bn-BD', { year: 'numeric', month: 'short', day: 'numeric' }) : 'আজ'}
                                  </span>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setProfileTrackId(t.ticket_number || ('TID-' + t.id));
                                      openSupportView('tracking');
                                    }}
                                    style={{
                                      background: '#ECFDF5',
                                      color: '#059669',
                                      border: '1px solid #A7F3D0',
                                      padding: '5px 11px',
                                      borderRadius: 999,
                                      fontWeight: 700,
                                      fontSize: 11.8,
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 4,
                                      fontFamily: "'Hind Siliguri', sans-serif"
                                    }}
                                  >
                                    <IconActivity size={13} />
                                    <span>ট্র্যাক করুন</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Empty State */}
                      {!loadingUserTickets && !userTicketsError && userTickets.length === 0 && (
                        <div className="mob-sub-card" style={{ textAlign: 'center', padding: '32px 18px' }}>
                          <div className="mob-sub-squircle" style={{ width: 52, height: 52, borderRadius: 16, background: 'linear-gradient(145deg, #ECFDF5 0%, #D1FAE5 100%)', color: '#059669', margin: '0 auto 12px' }}>
                            <IconTicket size={25} stroke={2} />
                          </div>
                          <div style={{ fontWeight: 700, fontSize: 15, color: '#0F172A', marginBottom: 4, fontFamily: "'Hind Siliguri', sans-serif" }}>কোনো টিকিট পাওয়া যায়নি</div>
                          <div style={{ fontSize: 12.2, color: '#64748B', fontWeight: 500, marginBottom: 16, fontFamily: "'Hind Siliguri', sans-serif" }}>আপনি এখনো কোনো সাপোর্ট টিকিট জমা দেননি।</div>
                          <button
                            type="button"
                            onClick={() => openSupportView('new_ticket')}
                            style={{
                              padding: '10px 20px',
                              borderRadius: 999,
                              background: 'linear-gradient(135deg, #00B875 0%, #059669 100%)',
                              color: 'white',
                              border: 'none',
                              fontWeight: 700,
                              fontSize: 13.5,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                              fontFamily: "'Hind Siliguri', sans-serif"
                            }}
                          >
                            <IconTicket size={16} />
                            <span>নতুন টিকিট জমা দিন</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                </div>
              )}

              {/* ── SUB-PAGE 3: SAVED HOSPITALS ── */}
              {mobileSubView === 'fav_hospitals' && (
                <div style={{ background: 'white', borderRadius: 24, border: '1.5px solid #E2E8F0', padding: '24px 20px', boxShadow: '0 8px 25px rgba(0,0,0,0.04)' }}>
                  <h5 style={{ fontWeight: 900, color: '#0F172A', fontSize: 18, marginBottom: 20 }}>
                    🏥 পছন্দের হাসপাতাল তালিকা ({toBnNum(favoriteHospitals.length)})
                  </h5>

                  {favoriteHospitals.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      {favoriteHospitals.map((hosp, idx) => (
                        <HospitalCard key={hosp.id || idx} hospital={hosp} />
                      ))}
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '48px 16px', background: '#FAFAFA', borderRadius: 20, border: '1.5px dashed #CBD5E1' }}>
                      <IconBuildingHospital size={44} color="#94A3B8" style={{ marginBottom: 12 }} />
                      <h6 style={{ fontWeight: 800, color: '#0F172A', marginBottom: 6, fontSize: 16 }}>কোনো পছন্দের হাসপাতাল সেভ করা নেই</h6>
                      <button onClick={() => navigate('/hospitals')} style={{ background: '#00B875', color: 'white', border: 'none', padding: '12px 24px', borderRadius: 14, fontWeight: 800, fontSize: 14, cursor: 'pointer', marginTop: 14 }}>
                        হাসপাতাল খুঁজুন →
                      </button>
                    </div>
                  )}
                </div>
              )}

            </div>
          )}

        </Container>
      </div>
    </div>
  )
}

export default ProfilePage
