import React, { useState, useEffect, useRef } from 'react'
import { Container, Row, Col, Spinner, Modal } from 'react-bootstrap'
import { useNavigate, Link } from 'react-router-dom'
import BreadcrumbHUD from '../components/common/BreadcrumbHUD'
import HeroBottomWave from '../components/common/HeroBottomWave'
import {
  IconAmbulance, IconUser, IconPhone, IconMapPin, IconClock, IconShieldCheck,
  IconAlertCircle, IconCheck, IconCircleCheck, IconLock, IconArrowRight,
  IconArrowLeft, IconEdit, IconBuildingHospital, IconSnowflake, IconWind,
  IconHeartRateMonitor, IconNotes, IconSparkles
} from '@tabler/icons-react'
import { useAuth } from '../context/AuthContext'
import { getMyAmbulance, saveMyAmbulance } from '../api/ambulanceApi'
import { getDivisions, getDistricts, getUpazilas } from '../api/locationApi'

const enToBn = { '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪', '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯' }
const toBn = (str) => (str !== null && str !== undefined && str !== '' ? String(str).replace(/\d/g, d => enToBn[d] || d) : '')

const AMBULANCE_TYPES = [
  {
    id: 'basic',
    label: 'সাধারণ (BLS)',
    sub: 'বেসিক লাইফ সাপোর্ট',
    color: '#0284C7',
    bg: '#E0F2FE',
    icon: <IconAmbulance size={22} />
  },
  {
    id: 'icu',
    label: 'আইসিইউ (ALS)',
    sub: 'ভেন্টিলেটর ও মনিটর সহ',
    color: '#DC2626',
    bg: '#FEE2E2',
    icon: <IconHeartRateMonitor size={22} />
  },
  {
    id: 'ac',
    label: 'এসি অ্যাম্বুলেন্স',
    sub: 'শীতাতপ নিয়ন্ত্রিত কেবিন',
    color: '#059669',
    bg: '#ECFDF5',
    icon: <IconWind size={22} />
  },
  {
    id: 'freezer',
    label: 'ফ্রিজার ভ্যান',
    sub: 'লাশবাহী ফ্রিজার অ্যাম্বুলেন্স',
    color: '#7C3AED',
    bg: '#EDE9FE',
    icon: <IconSnowflake size={22} />
  },
  {
    id: 'hospital',
    label: 'হাসপাতাল ফ্লিট',
    sub: 'হাসপাতালের নিজস্ব অ্যাম্বুলেন্স',
    color: '#D97706',
    bg: '#FEF3C7',
    icon: <IconBuildingHospital size={22} />
  },
]

const FEATURE_OPTIONS = [
  { id: '24_7', label: '২৪/৭ জরুরি সার্ভিস' },
  { id: 'oxygen', label: 'সার্বক্ষণিক অক্সিজেন' },
  { id: 'icu', label: 'আইসিইউ সাপোর্ট' },
  { id: 'ac', label: 'এসি কেবিন' },
  { id: 'freezer', label: 'ফ্রিজার সুবিধা' },
]

const sanitizeBdPhone = (val = '') => {
  const bnMap = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' }
  let clean = String(val).replace(/[০-৯]/g, d => bnMap[d] || d).replace(/\D/g, '')
  if (clean.startsWith('8801') && clean.length >= 13) {
    clean = clean.slice(2, 13)
  }
  return clean.slice(0, 11)
}

const extractList = (res) => {
  const payload = res?.data?.data ?? res?.data
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  return []
}

export default function AmbulanceRegisterPage() {
  const navigate = useNavigate()
  const { user, isLoggedIn, loading: authLoading } = useAuth()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [isExisting, setIsExisting] = useState(false)
  const [isEditMode, setIsEditMode] = useState(true)
  const [ambulanceData, setAmbulanceData] = useState(null)

  // Form Fields
  const [serviceName, setServiceName] = useState('')
  const [ambulanceType, setAmbulanceType] = useState('basic')
  const [phone, setPhone] = useState('')
  const [altPhone, setAltPhone] = useState('')
  const [contactPerson, setContactPerson] = useState('')

  // Location Cascade States
  const [divisionId, setDivisionId] = useState('')
  const [districtId, setDistrictId] = useState('')
  const [upazilaId, setUpazilaId] = useState('')
  const [standAddress, setStandAddress] = useState('')

  // Features & Notes
  const [features, setFeatures] = useState(['24_7', 'oxygen'])
  const [notes, setNotes] = useState('')

  // Location Option Arrays
  const [divisions, setDivisions] = useState([])
  const [allDistricts, setAllDistricts] = useState([])
  const [districts, setDistricts] = useState([])
  const [upazilas, setUpazilas] = useState([])

  // Feedback & Validation States
  const [fieldErrors, setFieldErrors] = useState({})
  const [generalError, setGeneralError] = useState('')
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')

  const initialLoadedRef = useRef(false)

  const clearError = (field) => {
    setFieldErrors(prev => {
      if (!prev[field]) return prev
      const copy = { ...prev }
      delete copy[field]
      return copy
    })
  }

  const scrollToFirstError = (errors) => {
    const fieldOrder = ['ambulance_type', 'service_name', 'phone', 'alt_phone', 'contact_person', 'division_id', 'district_id', 'upazila_id', 'stand_address']
    const errorKeys = Object.keys(errors)
    const firstKey = fieldOrder.find(k => errorKeys.includes(k)) || errorKeys[0]
    if (!firstKey) return

    setTimeout(() => {
      const el = document.getElementById(`field-${firstKey}`)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        el.classList.add('field-highlight-error')
        setTimeout(() => el.classList.remove('field-highlight-error'), 2400)
        const focusable = el.querySelector('input, select, textarea')
        if (focusable) {
          try { focusable.focus({ preventScroll: true }) } catch {}
        }
      }
    }, 100)
  }

  // Load Divisions & All Districts on mount
  useEffect(() => {
    getDivisions().then(res => setDivisions(extractList(res))).catch(() => setDivisions([]))
    getDistricts().then(res => setAllDistricts(extractList(res))).catch(() => setAllDistricts([]))
  }, [])

  // Cascade: Division -> Districts (or show all districts when division not picked)
  useEffect(() => {
    if (!divisionId) {
      setDistricts(Array.isArray(allDistricts) ? allDistricts : [])
      return
    }
    getDistricts({ division_id: divisionId })
      .then(res => setDistricts(extractList(res)))
      .catch(() => setDistricts([]))
  }, [divisionId, allDistricts])

  // Cascade: District -> Upazilas
  useEffect(() => {
    if (!districtId) {
      setUpazilas([])
      return
    }
    getUpazilas({ district_id: districtId })
      .then(res => setUpazilas(extractList(res)))
      .catch(() => setUpazilas([]))
  }, [districtId])

  const populateFormFromAmbulance = (a) => {
    if (!a) return
    setIsExisting(true)
    setAmbulanceData(a)
    setServiceName(a.service_name || '')
    setAmbulanceType(a.ambulance_type || 'basic')
    setPhone(sanitizeBdPhone(a.phone || user?.phone || user?.mobile || ''))
    setAltPhone(sanitizeBdPhone(a.alt_phone || ''))
    setContactPerson(a.contact_person || user?.name || '')
    setDivisionId(a.division_id ? String(a.division_id) : '')
    setDistrictId(a.district_id ? String(a.district_id) : '')
    setUpazilaId(a.upazila_id ? String(a.upazila_id) : '')
    setStandAddress(a.stand_address || '')
    setFeatures(Array.isArray(a.features) ? a.features : [])
    setNotes(a.notes || '')
  }

  // Load current user's ambulance profile
  useEffect(() => {
    if (authLoading) return
    if (!isLoggedIn) {
      setLoading(false)
      return
    }

    if (initialLoadedRef.current) return
    initialLoadedRef.current = true

    getMyAmbulance()
      .then(res => {
        if (res.data?.success && res.data?.registered && res.data?.data) {
          populateFormFromAmbulance(res.data.data)
          setIsEditMode(false)
        } else {
          setIsEditMode(true)
          if (user?.name) setContactPerson(user.name)
          if (user?.phone || user?.mobile) setPhone(sanitizeBdPhone(user.phone || user.mobile))
        }
      })
      .catch(() => {
        if (user?.name) setContactPerson(user.name)
        if (user?.phone || user?.mobile) setPhone(sanitizeBdPhone(user.phone || user.mobile))
      })
      .finally(() => setLoading(false))
  }, [authLoading, isLoggedIn, user])

  const toggleFeature = (featureId) => {
    setFeatures(prev => (
      prev.includes(featureId) ? prev.filter(id => id !== featureId) : [...prev, featureId]
    ))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFieldErrors({})
    setGeneralError('')

    const clientErrors = {}
    if (!serviceName.trim()) {
      clientErrors.service_name = 'অনুগ্রহ করে অ্যাম্বুলেন্স বা প্রতিষ্ঠানের নাম লিখুন।'
    } else if (serviceName.trim().length < 3) {
      clientErrors.service_name = 'প্রতিষ্ঠানের নাম কমপক্ষে ৩ অক্ষরের হতে হবে।'
    }

    const cleanPhone = sanitizeBdPhone(phone)
    if (!cleanPhone || !/^01[3-9]\d{8}$/.test(cleanPhone)) {
      clientErrors.phone = 'আপনার অ্যাকাউন্টে সঠিক ১১ ডিজিটের মোবাইল নম্বর যুক্ত নেই। প্রোফাইল থেকে আপডেট করুন।'
    }

    const cleanAlt = sanitizeBdPhone(altPhone)
    if (altPhone.trim() && !/^01[3-9]\d{8}$/.test(cleanAlt)) {
      clientErrors.alt_phone = 'সঠিক ১১ ডিজিটের বাংলাদেশী বিকল্প মোবাইল নম্বর দিন (যেমনঃ 017XXXXXXXX)।'
    }

    if (!districtId) {
      clientErrors.district_id = 'অনুগ্রহ করে জেলা নির্বাচন করুন।'
    }

    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      scrollToFirstError(clientErrors)
      return
    }

    setSaving(true)
    try {
      const payload = {
        service_name: serviceName.trim(),
        ambulance_type: ambulanceType,
        phone: cleanPhone,
        alt_phone: cleanAlt || null,
        contact_person: contactPerson.trim() || user?.name || 'প্রতিনিধি',
        division_id: divisionId ? Number(divisionId) : null,
        district_id: Number(districtId),
        upazila_id: upazilaId ? Number(upazilaId) : null,
        stand_address: standAddress.trim() || null,
        features,
        notes: notes.trim() || null,
      }

      const res = await saveMyAmbulance(payload)
      if (res.data?.success) {
        setIsExisting(true)
        setAmbulanceData(res.data.data)
        populateFormFromAmbulance(res.data.data)
        setIsEditMode(false)
        setSuccessMessage(res.data.message || 'অ্যাম্বুলেন্সের তথ্য সফলভাবে সংরক্ষিত হয়েছে!')
        setShowSuccessModal(true)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    } catch (err) {
      if (err.response?.status === 422) {
        const serverErrors = err.response?.data?.errors || {}
        const normalized = {}
        for (const [k, v] of Object.entries(serverErrors)) {
          normalized[k] = Array.isArray(v) ? v[0] : String(v)
        }
        if (Object.keys(normalized).length > 0) {
          setFieldErrors(normalized)
          scrollToFirstError(normalized)
        } else {
          setGeneralError(err.response?.data?.message || 'তথ্য যাচাইয়ে ত্রুটি হয়েছে। অনুগ্রহ করে পুনরায় পরীক্ষা করুন।')
        }
      } else {
        setGeneralError(err.response?.data?.message || 'সংরক্ষণ ব্যর্থ হয়েছে। অনুগ্রহ করে ইন্টারনেট সংযোগ পরীক্ষা করুন।')
      }
    } finally {
      setSaving(false)
    }
  }

  const getTypeInfo = (typeId) => AMBULANCE_TYPES.find(t => t.id === typeId) || AMBULANCE_TYPES[0]

  const getLocationDisplay = (a) => {
    if (!a) return 'নির্ধারিত এলাকা'
    const parts = [
      a.upazila?.bangla_name || a.upazila?.name,
      a.district?.bangla_name || a.district?.name,
      a.division?.bangla_name || a.division?.name,
    ].filter(Boolean)
    return parts.join(', ') || 'নির্ধারিত এলাকা'
  }

  if (authLoading || loading) {
    return (
      <div style={{ minHeight: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#F8FAFC' }}>
        <Spinner animation="border" style={{ color: '#DC2626', width: 42, height: 42 }} />
        <p style={{ marginTop: 14, color: '#64748B', fontSize: 14, fontWeight: 600, fontFamily: "'Hind Siliguri', sans-serif" }}>
          আপনার অ্যাম্বুলেন্স প্রোফাইল লোড হচ্ছে...
        </p>
      </div>
    )
  }

  const currentTypeObj = getTypeInfo(ambulanceData?.ambulance_type || ambulanceType)

  return (
    <div className="page-wrapper amb-register-wrapper">
      <style>{`
        .amb-register-wrapper {
          background: #F8FAFC;
          min-height: 100vh;
          padding-top: var(--header-height, 58px) !important;
          padding-bottom: 110px;
          font-family: 'Hind Siliguri', sans-serif;
        }
        .amb-reg-hero {
          position: relative;
          z-index: 1;
          overflow: hidden;
          background-color: #DC2626;
          background-image:
            radial-gradient(rgba(255, 255, 255, 0.22) 1.25px, transparent 1.25px),
            linear-gradient(135deg, #DC2626 0%, #E11D48 54%, #F43F5E 100%);
          background-size: 28px 28px, 100% 100%;
          color: #FFFFFF;
          padding: 36px 0 92px;
        }
        .amb-reg-card {
          background: #FFFFFF;
          border-radius: 22px;
          border: 1px solid #E2E8F0;
          box-shadow: 0 14px 36px -10px rgba(15, 23, 42, 0.08);
          padding: 28px 30px;
        }
        .amb-section-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #FEF2F2;
          color: #B91C1C;
          border: 1px solid #FECACA;
          padding: 6px 14px;
          border-radius: 999px;
          font-size: 13.5px;
          font-weight: 800;
          margin-bottom: 18px;
        }
        .amb-form-label {
          display: block;
          font-size: 13px;
          font-weight: 700;
          color: #1E293B;
          margin-bottom: 6px;
        }
        .amb-input-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }
        .amb-left-icon {
          position: absolute;
          left: 14px;
          color: #94A3B8;
          pointer-events: none;
          display: inline-flex;
          align-items: center;
        }
        .amb-form-control {
          width: 100%;
          height: 46px;
          padding: 10px 14px;
          border-radius: 12px;
          border: 1.5px solid #CBD5E1;
          background: #FFFFFF;
          color: #0F172A;
          font-size: 14px;
          font-weight: 500;
          outline: none;
          transition: all 0.2s ease;
          font-family: 'Hind Siliguri', sans-serif;
        }
        .amb-input-wrap .amb-form-control {
          padding-left: 42px;
        }
        .amb-form-control:focus {
          border-color: #DC2626;
          box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.12);
        }
        .amb-form-control.has-error {
          border-color: #EF4444;
          background: #FEF2F2;
        }
        .amb-field-error {
          margin-top: 5px;
          font-size: 12px;
          font-weight: 700;
          color: #DC2626;
          display: flex;
          align-items: center;
          gap: 5px;
        }
        .amb-type-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
        }
        .amb-type-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 13px 14px;
          border-radius: 14px;
          border: 1.5px solid #E2E8F0;
          background: #FFFFFF;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .amb-type-item:hover {
          border-color: #FCA5A5;
          background: #FFFBFB;
        }
        .amb-type-item.active {
          border-color: #DC2626;
          background: #FEF2F2;
          box-shadow: 0 4px 12px rgba(220, 38, 38, 0.12);
        }
        .field-highlight-error {
          animation: ambPulseErr 0.7s ease-in-out 2;
        }
        @keyframes ambPulseErr {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }
        @media (max-width: 767px) {
          .amb-reg-hero {
            padding: 24px 0 44px;
          }
          .amb-reg-card {
            padding: 18px 16px;
            border-radius: 18px;
          }
          .amb-type-grid {
            grid-template-columns: repeat(2, 1fr);
            gap: 8px;
          }
          .amb-type-item {
            padding: 10px;
            gap: 8px;
          }
        }
      `}</style>

      {/* ── HERO HEADER ── */}
      <div className="amb-reg-hero">
        <Container>
          <div style={{ marginBottom: 10 }} className="d-none d-sm-block">
            <BreadcrumbHUD
              links={[
                { label: 'হোম', path: '/' },
                { label: 'অ্যাম্বুলেন্স', path: '/ambulances' },
                { label: isExisting ? 'আমার অ্যাম্বুলেন্স' : 'অ্যাম্বুলেন্স নিবন্ধন' }
              ]}
              variant="light"
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.28)', padding: '4px 12px', borderRadius: 99, fontSize: 12, fontWeight: 700, marginBottom: 10 }}>
                <IconSparkles size={14} color="#FCA5A5" />
                <span>জরুরি অ্যাম্বুলেন্স নেটওয়ার্ক</span>
              </div>
              <h1 style={{ fontSize: 'clamp(22px, 3.6vw, 32px)', fontWeight: 900, margin: '0 0 6px 0', color: '#FFFFFF', lineHeight: 1.25 }}>
                {isExisting ? 'আমার অ্যাম্বুলেন্স প্রোফাইল' : 'অ্যাম্বুলেন্স তালিকাভুক্ত করুন'}
              </h1>
              <p style={{ margin: 0, fontSize: 14, color: '#FECACA', maxWidth: 620, lineHeight: 1.55 }}>
                {isExisting
                  ? 'আপনার নিবন্ধিত অ্যাম্বুলেন্সের অনুমোদন স্ট্যাটাস দেখুন এবং যেকোনো সময় তথ্য হালনাগাদ করুন।'
                  : 'জরুরি রোগী স্থানান্তরে আপনার অ্যাম্বুলেন্স ডিরেক্টরিতে যুক্ত করুন। যাচাই শেষে রোগীরা সরাসরি কল করতে পারবেন।'}
              </p>
            </div>

            <Link
              to="/ambulances"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                background: 'rgba(255,255,255,0.16)',
                color: '#FFFFFF',
                border: '1px solid rgba(255,255,255,0.32)',
                padding: '9px 16px',
                borderRadius: 12,
                fontSize: 13,
                fontWeight: 700,
                textDecoration: 'none'
              }}
            >
              <IconArrowLeft size={16} />
              <span>অ্যাম্বুলেন্স তালিকা</span>
            </Link>
          </div>
        </Container>
        <HeroBottomWave fill="#F8FAFC" />
      </div>

      <Container style={{ marginTop: -34, maxWidth: 940, position: 'relative', zIndex: 2 }}>
        {/* ── STATUS BANNER (IF EXISTING) ── */}
        {isExisting && ambulanceData && (
          <div style={{ marginBottom: 18 }}>
            {ambulanceData.status === 'approved' && (
              <div style={{
                background: '#ECFDF5',
                border: '1.5px solid #A7F3D0',
                borderRadius: 16,
                padding: '14px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: '#10B981', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <IconCircleCheck size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: 14.5, fontWeight: 800, color: '#065F46' }}>
                      আপনার অ্যাম্বুলেন্স অনুমোদিত ও লাইভ রয়েছে!
                    </div>
                    <div style={{ fontSize: 12.5, color: '#047857' }}>
                      রোগীরা এখন অ্যাম্বুলেন্স ডিরেক্টরিতে আপনার সার্ভিসটি খুঁজে সরাসরি কল করতে পারছেন।
                    </div>
                  </div>
                </div>
                <Link
                  to="/ambulances"
                  style={{
                    background: '#059669',
                    color: '#FFFFFF',
                    padding: '7px 14px',
                    borderRadius: 10,
                    fontSize: 12.5,
                    fontWeight: 700,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                >
                  <span>ডিরেক্টরিতে দেখুন</span>
                  <IconArrowRight size={14} />
                </Link>
              </div>
            )}

            {ambulanceData.status === 'pending' && (
              <div style={{
                background: '#FFFBEB',
                border: '1.5px solid #FDE68A',
                borderRadius: 16,
                padding: '14px 18px',
                display: 'flex',
                alignItems: 'center',
                gap: 12
              }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: '#F59E0B', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <IconClock size={22} />
                </div>
                <div>
                  <div style={{ fontSize: 14.5, fontWeight: 800, color: '#92400E' }}>
                    আবেদনটি অ্যাডমিন যাচাইকরণের অপেক্ষায় রয়েছে (Pending)
                  </div>
                  <div style={{ fontSize: 12.5, color: '#B45309' }}>
                    তথ্য যাচাই সম্পন্ন হলেই আপনার অ্যাম্বুলেন্সটি পাবলিক ডিরেক্টরিতে প্রকাশিত হবে। চাইলে এখনো তথ্য সংশোধন করতে পারবেন।
                  </div>
                </div>
              </div>
            )}

            {ambulanceData.status === 'rejected' && (
              <div style={{
                background: '#FEF2F2',
                border: '1.5px solid #FECACA',
                borderRadius: 16,
                padding: '14px 18px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12
              }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: '#DC2626', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <IconAlertCircle size={22} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14.5, fontWeight: 800, color: '#991B1B' }}>
                    আবেদনটি সংশোধনের জন্য বাতিল করা হয়েছে
                  </div>
                  {ambulanceData.rejection_reason && (
                    <div style={{ fontSize: 13, color: '#B91C1C', marginTop: 3, fontWeight: 600 }}>
                      কারণ: {ambulanceData.rejection_reason}
                    </div>
                  )}
                  <div style={{ fontSize: 12, color: '#7F1D1D', marginTop: 4 }}>
                    তথ্য সংশোধন করে পুনরায় জমা দিলে অ্যাডমিন আবার পর্যালোচনা করবেন।
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── VIEW SUMMARY MODE (MATCHING PHARMACY REGISTER VIEW MODE) ── */}
        {!isEditMode && isExisting && ambulanceData ? (
          <div className="amb-reg-card" style={{ padding: 0, overflow: 'hidden' }}>
            {/* Top Crimson Profile Banner */}
            <div style={{
              background: 'linear-gradient(135deg, #7F1D1D 0%, #B91C1C 55%, #DC2626 100%)',
              padding: '24px 26px',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 16
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, minWidth: 0 }}>
                <div style={{
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  background: 'rgba(255,255,255,0.16)',
                  border: '1.5px solid rgba(255,255,255,0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  color: '#FFFFFF'
                }}>
                  <IconAmbulance size={32} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 4 }}>
                    <h2 style={{ margin: 0, fontSize: 21, fontWeight: 900, color: '#FFFFFF' }}>
                      {ambulanceData.service_name}
                    </h2>
                    <span style={{
                      background: 'rgba(255,255,255,0.18)',
                      border: '1px solid rgba(255,255,255,0.35)',
                      color: '#FFFFFF',
                      fontSize: 11.5,
                      fontWeight: 800,
                      padding: '2px 10px',
                      borderRadius: 999
                    }}>
                      {currentTypeObj.label}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.92)', fontWeight: 600 }}>
                    প্রতিনিধি / চালক: <strong>{ambulanceData.contact_person}</strong>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.88)', marginTop: 3 }}>
                    জরুরি হটলাইন: <strong>{toBn(ambulanceData.phone)}</strong>
                    {ambulanceData.alt_phone ? ` • বিকল্প: ${toBn(ambulanceData.alt_phone)}` : ''}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsEditMode(true)
                  window.scrollTo({ top: 140, behavior: 'smooth' })
                }}
                style={{
                  background: '#FFFFFF',
                  color: '#991B1B',
                  border: 'none',
                  padding: '10px 18px',
                  borderRadius: 12,
                  fontWeight: 800,
                  fontSize: 13.5,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  cursor: 'pointer',
                  boxShadow: '0 6px 18px rgba(0,0,0,0.16)'
                }}
              >
                <IconEdit size={16} />
                <span>তথ্য আপডেট করুন</span>
              </button>
            </div>

            {/* Summary Body Cards */}
            <div style={{ padding: '24px 26px' }}>
              <Row className="g-3">
                <Col md={6}>
                  <div style={{ background: '#F8FAFC', borderRadius: 16, border: '1px solid #E2E8F0', padding: '18px 20px', height: '100%' }}>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: '#B91C1C', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                      <IconMapPin size={17} />
                      <span>স্ট্যান্ড ও এলাকা</span>
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                      {getLocationDisplay(ambulanceData)}
                    </div>
                    {ambulanceData.stand_address && (
                      <div style={{ fontSize: 13, color: '#475569', lineHeight: 1.5 }}>
                        <strong>স্ট্যান্ডের ঠিকানা:</strong> {ambulanceData.stand_address}
                      </div>
                    )}
                  </div>
                </Col>

                <Col md={6}>
                  <div style={{ background: '#F8FAFC', borderRadius: 16, border: '1px solid #E2E8F0', padding: '18px 20px', height: '100%' }}>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: '#B91C1C', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                      <IconShieldCheck size={17} />
                      <span>উপলব্ধ সুবিধাসমূহ</span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: ambulanceData.notes ? 10 : 0 }}>
                      {(ambulanceData.features && ambulanceData.features.length > 0) ? (
                        ambulanceData.features.map(fId => {
                          const fObj = FEATURE_OPTIONS.find(o => o.id === fId)
                          return (
                            <span key={fId} style={{
                              background: '#FEF2F2',
                              color: '#991B1B',
                              border: '1px solid #FECACA',
                              padding: '4px 10px',
                              borderRadius: 99,
                              fontSize: 12,
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4
                            }}>
                              <IconCheck size={13} />
                              <span>{fObj?.label || fId}</span>
                            </span>
                          )
                        })
                      ) : (
                        <span style={{ fontSize: 12.5, color: '#64748B' }}>কোনো বিশেষ সুবিধা নির্বাচন করা হয়নি</span>
                      )}
                    </div>
                    {ambulanceData.notes && (
                      <div style={{ fontSize: 12.5, color: '#475569', marginTop: 8, paddingTop: 8, borderTop: '1px dashed #CBD5E1' }}>
                        <strong>অতিরিক্ত নোট:</strong> {ambulanceData.notes}
                      </div>
                    )}
                  </div>
                </Col>
              </Row>
            </div>
          </div>
        ) : (
          /* ── REGISTER / EDIT FORM MODE ── */
          <form onSubmit={handleSubmit} className="amb-reg-card" noValidate>
            {isExisting && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 22, paddingBottom: 14, borderBottom: '1px solid #F1F5F9' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0F172A' }}>
                    অ্যাম্বুলেন্সের তথ্য হালনাগাদ করুন
                  </h4>
                  <div style={{ fontSize: 12.5, color: '#64748B' }}>
                    প্রয়োজনীয় তথ্য পরিবর্তন করে নিচের আপডেট বাটনে ক্লিক করুন।
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    populateFormFromAmbulance(ambulanceData)
                    setFieldErrors({})
                    setGeneralError('')
                    setIsEditMode(false)
                  }}
                  style={{
                    background: '#F1F5F9',
                    color: '#334155',
                    border: '1px solid #CBD5E1',
                    borderRadius: 10,
                    padding: '7px 14px',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                >
                  <IconArrowLeft size={15} />
                  <span>প্রোফাইলে ফিরুন</span>
                </button>
              </div>
            )}

            {generalError && (
              <div style={{
                background: '#FEF2F2',
                border: '1.5px solid #FECACA',
                color: '#B91C1C',
                borderRadius: 12,
                padding: '12px 15px',
                marginBottom: 20,
                fontSize: 13.5,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}>
                <IconAlertCircle size={18} style={{ flexShrink: 0 }} />
                <span>{generalError}</span>
              </div>
            )}

            {/* ── ১. অ্যাম্বুলেন্স ও যোগাযোগের তথ্য ── */}
            <div style={{ marginBottom: 30 }}>
              <div className="amb-section-pill">
                <IconAmbulance size={18} />
                <span>১. অ্যাম্বুলেন্স ও যোগাযোগের তথ্য</span>
              </div>

              {/* Ambulance Type Selector */}
              <div id="field-ambulance_type" style={{ marginBottom: 20 }}>
                <label className="amb-form-label">
                  অ্যাম্বুলেন্সের ধরন নির্বাচন করুন <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <div className="amb-type-grid">
                  {AMBULANCE_TYPES.map(t => {
                    const isActive = ambulanceType === t.id
                    return (
                      <div
                        key={t.id}
                        className={`amb-type-item ${isActive ? 'active' : ''}`}
                        onClick={() => setAmbulanceType(t.id)}
                      >
                        <div style={{
                          width: 40,
                          height: 40,
                          borderRadius: 11,
                          background: isActive ? '#DC2626' : t.bg,
                          color: isActive ? '#FFFFFF' : t.color,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          {t.icon}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13.5, fontWeight: 800, color: isActive ? '#991B1B' : '#0F172A', lineHeight: 1.25 }}>
                            {t.label}
                          </div>
                          <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                            {t.sub}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <Row className="g-3">
                <Col md={12} id="field-service_name">
                  <label className="amb-form-label">
                    অ্যাম্বুলেন্স বা প্রতিষ্ঠানের নাম <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <div className="amb-input-wrap">
                    <span className="amb-left-icon"><IconAmbulance size={18} /></span>
                    <input
                      type="text"
                      value={serviceName}
                      onChange={e => { setServiceName(e.target.value); clearError('service_name') }}
                      placeholder="যেমন: আল-মদিনা অ্যাম্বুলেন্স সার্ভিস অথবা গ্রীন লাইফ অ্যাম্বুলেন্স"
                      className={`amb-form-control ${fieldErrors.service_name ? 'has-error' : ''}`}
                    />
                  </div>
                  {fieldErrors.service_name && (
                    <div className="amb-field-error"><IconAlertCircle size={14} /><span>{fieldErrors.service_name}</span></div>
                  )}
                </Col>

                <Col md={4} id="field-phone">
                  <label className="amb-form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span>জরুরি হটলাইন নম্বর <span style={{ color: '#DC2626' }}>*</span></span>
                    <span style={{ fontSize: 11, color: '#059669', display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 700 }}>
                      <IconLock size={12} /> যাচাইকৃত
                    </span>
                  </label>
                  <div className="amb-input-wrap">
                    <span className="amb-left-icon"><IconPhone size={17} /></span>
                    <input
                      type="tel"
                      value={phone}
                      readOnly
                      className={`amb-form-control ${fieldErrors.phone ? 'has-error' : ''}`}
                      style={{ background: '#F8FAFC', color: '#334155', fontWeight: 700, cursor: 'not-allowed' }}
                    />
                  </div>
                  <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>
                    অ্যাকাউন্টের নিবন্ধিত নম্বরটি নিরাপত্তার স্বার্থে লক করা।
                  </div>
                  {fieldErrors.phone && (
                    <div className="amb-field-error"><IconAlertCircle size={14} /><span>{fieldErrors.phone}</span></div>
                  )}
                </Col>

                <Col md={4} id="field-alt_phone">
                  <label className="amb-form-label">বিকল্প মোবাইল নম্বর (ঐচ্ছিক)</label>
                  <div className="amb-input-wrap">
                    <span className="amb-left-icon"><IconPhone size={17} /></span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      value={altPhone}
                      onChange={e => { setAltPhone(sanitizeBdPhone(e.target.value)); clearError('alt_phone') }}
                      placeholder="চালক বা সহকারীর নম্বর (017XXXXXXXX)"
                      className={`amb-form-control ${fieldErrors.alt_phone ? 'has-error' : ''}`}
                    />
                  </div>
                  {fieldErrors.alt_phone && (
                    <div className="amb-field-error"><IconAlertCircle size={14} /><span>{fieldErrors.alt_phone}</span></div>
                  )}
                </Col>

                <Col md={4} id="field-contact_person">
                  <label className="amb-form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span>প্রতিনিধি / চালকের নাম <span style={{ color: '#DC2626' }}>*</span></span>
                    <span style={{ fontSize: 11, color: '#059669', display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 700 }}>
                      <IconLock size={12} /> যাচাইকৃত
                    </span>
                  </label>
                  <div className="amb-input-wrap">
                    <span className="amb-left-icon"><IconUser size={17} /></span>
                    <input
                      type="text"
                      value={contactPerson}
                      readOnly
                      className="amb-form-control"
                      style={{ background: '#F8FAFC', color: '#334155', fontWeight: 700, cursor: 'not-allowed' }}
                    />
                  </div>
                </Col>
              </Row>
            </div>

            {/* ── ২. এলাকা ও স্ট্যান্ডের ঠিকানা ── */}
            <div style={{ marginBottom: 30, paddingTop: 22, borderTop: '1px solid #F1F5F9' }}>
              <div className="amb-section-pill">
                <IconMapPin size={18} />
                <span>২. এলাকা ও স্ট্যান্ডের ঠিকানা</span>
              </div>

              <Row className="g-3">
                <Col md={4} id="field-division_id">
                  <label className="amb-form-label">বিভাগ (ঐচ্ছিক)</label>
                  <select
                    value={divisionId}
                    onChange={e => {
                      setDivisionId(e.target.value)
                      setDistrictId('')
                      setUpazilaId('')
                      clearError('division_id')
                    }}
                    className="amb-form-control"
                  >
                    <option value="">বিভাগ নির্বাচন করুন</option>
                    {divisions.map(d => (
                      <option key={d.id} value={d.id}>{d.bangla_name || d.name}</option>
                    ))}
                  </select>
                </Col>

                <Col md={4} id="field-district_id">
                  <label className="amb-form-label">
                    জেলা <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <select
                    value={districtId}
                    onChange={e => {
                      setDistrictId(e.target.value)
                      setUpazilaId('')
                      clearError('district_id')
                    }}
                    className={`amb-form-control ${fieldErrors.district_id ? 'has-error' : ''}`}
                  >
                    <option value="">জেলা নির্বাচন করুন</option>
                    {districts.map(d => (
                      <option key={d.id} value={d.id}>{d.bangla_name || d.name}</option>
                    ))}
                  </select>
                  {fieldErrors.district_id && (
                    <div className="amb-field-error"><IconAlertCircle size={14} /><span>{fieldErrors.district_id}</span></div>
                  )}
                </Col>

                <Col md={4} id="field-upazila_id">
                  <label className="amb-form-label">উপজেলা / থানা (ঐচ্ছিক)</label>
                  <select
                    value={upazilaId}
                    onChange={e => setUpazilaId(e.target.value)}
                    disabled={!districtId}
                    className="amb-form-control"
                    style={!districtId ? { background: '#F1F5F9', color: '#94A3B8', cursor: 'not-allowed' } : undefined}
                  >
                    <option value="">উপজেলা নির্বাচন করুন</option>
                    {upazilas.map(u => (
                      <option key={u.id} value={u.id}>{u.bangla_name || u.name}</option>
                    ))}
                  </select>
                </Col>

                <Col md={12} id="field-stand_address">
                  <label className="amb-form-label">অ্যাম্বুলেন্সের মূল স্ট্যান্ড বা হাসপাতালের ঠিকানা (ঐচ্ছিক)</label>
                  <div className="amb-input-wrap">
                    <span className="amb-left-icon"><IconMapPin size={17} /></span>
                    <input
                      type="text"
                      value={standAddress}
                      onChange={e => setStandAddress(e.target.value)}
                      placeholder="যেমন: সদর হাসপাতাল গেট, কলেজ রোড অথবা ঢাকা মেডিকেল মোড়"
                      className="amb-form-control"
                    />
                  </div>
                </Col>
              </Row>
            </div>

            {/* ── ৩. সুবিধাসমূহ ও অতিরিক্ত নোট ── */}
            <div style={{ marginBottom: 28, paddingTop: 22, borderTop: '1px solid #F1F5F9' }}>
              <div className="amb-section-pill">
                <IconShieldCheck size={18} />
                <span>৩. উপলব্ধ সুবিধাসমূহ ও নোট</span>
              </div>

              <div style={{ marginBottom: 18 }}>
                <label className="amb-form-label">অ্যাম্বুলেন্সে থাকা সুবিধাসমূহ নির্বাচন করুন</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {FEATURE_OPTIONS.map(f => {
                    const checked = features.includes(f.id)
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => toggleFeature(f.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '8px 14px',
                          borderRadius: 999,
                          fontSize: 13,
                          fontWeight: 700,
                          cursor: 'pointer',
                          border: checked ? '1.5px solid #DC2626' : '1.5px solid #CBD5E1',
                          background: checked ? '#FEF2F2' : '#FFFFFF',
                          color: checked ? '#991B1B' : '#475569',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <span>{checked ? '✓' : '+'}</span>
                        <span>{f.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div id="field-notes">
                <label className="amb-form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <IconNotes size={16} color="#64748B" />
                  <span>অতিরিক্ত তথ্য / সেবার বিবরণ (ঐচ্ছিক)</span>
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  maxLength={500}
                  placeholder="যেমন: দেশের যেকোনো জেলায় দ্রুত সার্ভিস, প্রশিক্ষিত নার্স/সহকারী সুবিধা ইত্যাদি..."
                  className="amb-form-control"
                  style={{ height: 'auto', padding: '12px 14px', resize: 'vertical' }}
                />
              </div>
            </div>

            {/* ── SUBMIT ACTION BAR ── */}
            <div style={{
              paddingTop: 18,
              borderTop: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              flexWrap: 'wrap',
              gap: 12
            }}>
              {isExisting && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    populateFormFromAmbulance(ambulanceData)
                    setFieldErrors({})
                    setGeneralError('')
                    setIsEditMode(false)
                  }}
                  style={{
                    background: '#F1F5F9',
                    color: '#334155',
                    border: '1px solid #CBD5E1',
                    borderRadius: 12,
                    padding: '11px 20px',
                    fontSize: 14,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  বাতিল
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                style={{
                  background: 'linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: 12,
                  padding: '12px 26px',
                  fontSize: 14.5,
                  fontWeight: 800,
                  cursor: saving ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  boxShadow: '0 6px 18px rgba(220, 38, 38, 0.28)'
                }}
              >
                {saving ? (
                  <>
                    <Spinner size="sm" animation="border" />
                    <span>সংরক্ষণ হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <span>{isExisting ? 'তথ্য আপডেট করুন' : 'তালিকাভুক্তির আবেদন জমা দিন'}</span>
                    <IconArrowRight size={17} />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </Container>

      {/* ── SUCCESS MODAL ── */}
      <Modal show={showSuccessModal} onHide={() => setShowSuccessModal(false)} centered>
        <Modal.Body style={{ padding: '30px 26px', textAlign: 'center', fontFamily: "'Hind Siliguri', sans-serif" }}>
          <div style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            background: '#ECFDF5',
            color: '#059669',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 14
          }}>
            <IconCircleCheck size={38} />
          </div>
          <h4 style={{ fontWeight: 900, color: '#0F172A', marginBottom: 8 }}>সফলভাবে সংরক্ষিত হয়েছে!</h4>
          <p style={{ fontSize: 14, color: '#475569', lineHeight: 1.6, marginBottom: 22 }}>
            {successMessage}
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setShowSuccessModal(false)}
              style={{
                background: '#DC2626',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: 10,
                padding: '9px 18px',
                fontWeight: 700,
                fontSize: 13.5,
                cursor: 'pointer'
              }}
            >
              আমার প্রোফাইল দেখুন
            </button>
            <button
              type="button"
              onClick={() => {
                setShowSuccessModal(false)
                navigate('/ambulances')
              }}
              style={{
                background: '#F1F5F9',
                color: '#334155',
                border: '1px solid #CBD5E1',
                borderRadius: 10,
                padding: '9px 18px',
                fontWeight: 700,
                fontSize: 13.5,
                cursor: 'pointer'
              }}
            >
              অ্যাম্বুলেন্স তালিকা
            </button>
          </div>
        </Modal.Body>
      </Modal>
    </div>
  )
}
