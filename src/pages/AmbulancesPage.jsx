import React, { useState, useEffect, useRef } from 'react'
import { Container, Row, Col, Spinner, Form, Modal } from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import AuthPromptModal from '../components/common/AuthPromptModal'
import BreadcrumbHUD from '../components/common/BreadcrumbHUD'
import {
  IconAmbulance, IconPhone, IconMapPin, IconSearch, IconBuildingHospital,
  IconShieldCheck, IconClock, IconAlertTriangle, IconX, IconExternalLink,
  IconFilter, IconChevronDown, IconCheck, IconBed, IconActivity,
  IconStethoscope, IconMicroscope, IconInfoCircle, IconMail, IconArrowRight,
  IconChecks, IconChevronLeft, IconChevronRight, IconPlus, IconUser, IconSparkles, IconCircleCheck,
  IconLock, IconCopy
} from '@tabler/icons-react'
import { getAmbulances, getCommunityAmbulances } from '../api/ambulanceApi'
import { getHospitalById } from '../api/hospitalApi'
import { getHospitalUrl } from '../utils/identifierHelper'
import { getDivisions, getDistricts, getUpazilas } from '../api/locationApi'
import axiosInstance from '../api/axiosInstance'

const enToBn = { '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪', '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯' }
const toBn = (str) => str !== null && str !== undefined && str !== '' ? String(str).replace(/\d/g, d => enToBn[d] || d) : ''

const AMBULANCE_TYPES = {
  basic: { label: 'সাধারণ (BLS)', color: '#0284c7', bg: '#E0F2FE' },
  icu: { label: 'আইসিইউ (ALS)', color: '#DC2626', bg: '#FEE2E2' },
  ac: { label: 'এসি অ্যাম্বুলেন্স', color: '#059669', bg: '#ECFDF5' },
  freezer: { label: 'ফ্রিজার ভ্যান', color: '#7C3AED', bg: '#EDE9FE' },
  hospital: { label: 'হাসপাতাল ফ্লিট', color: '#D97706', bg: '#FEF3C7' }
}

const FEATURE_MAP = {
  '24_7': '২৪/৭ সার্ভিস',
  'oxygen': 'অক্সিজেন সুবিধা',
  'icu': 'আইসিইউ সাপোর্ট',
  'ac': 'এসি কেবিন',
  'freezer': 'ফ্রিজার সুবিধা'
}

/* ── SKELETON SHIMMER LOADER (Matching Blood & Pharmacy High-Perf Standard) ── */
function AmbulanceSkeletonGrid({ count = 6 }) {
  const items = Array.from({ length: count }, (_, i) => i)
  return (
    <Row className="g-4">
      {items.map(i => (
        <Col key={i} lg={4} md={6}>
          <div className="ambulance-card" style={{ pointerEvents: 'none', userSelect: 'none' }}>
            <div>
              {/* Identity Row Shimmer */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="ambulance-skeleton-box" style={{ width: 44, height: 44, borderRadius: 10, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="ambulance-skeleton-box" style={{ width: '75%', height: 16, marginBottom: 8 }} />
                  <div className="ambulance-skeleton-box" style={{ width: '42%', height: 12 }} />
                </div>
              </div>

              {/* Hotline Shimmer Box */}
              <div className="ambulance-skeleton-box" style={{ height: 60, borderRadius: 10, margin: '14px 0 10px' }} />

              {/* Location Shimmer */}
              <div className="ambulance-skeleton-box" style={{ width: '70%', height: 13, marginBottom: 14 }} />
            </div>

            {/* Bottom Actions Shimmer */}
            <div style={{ paddingTop: 12, borderTop: '1px solid #F1F5F9', display: 'flex', gap: 8 }}>
              <div className="ambulance-skeleton-box" style={{ flex: 1, height: 38, borderRadius: 10 }} />
              <div className="ambulance-skeleton-box" style={{ width: 96, height: 38, borderRadius: 10 }} />
            </div>
          </div>
        </Col>
      ))}
    </Row>
  )
}

export default function AmbulancesPage() {
  const [loading, setLoading] = useState(true)
  const [sourceFilter, setSourceFilter] = useState('all') // 'all' | 'hospital' | 'community'
  const [hospitalCount, setHospitalCount] = useState(0)
  const [communityCount, setCommunityCount] = useState(0)
  const [ambulances, setAmbulances] = useState([])
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 })

  // Filters
  const [searchTerm, setSearchTerm] = useState('')
  const [divisionId, setDivisionId] = useState('')
  const [districtId, setDistrictId] = useState('')
  const [upazilaId, setUpazilaId] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  // Dynamic Reception & Hospital Profile Modal State
  const [selectedHospital, setSelectedHospital] = useState(null)
  const [hospitalProfile, setHospitalProfile] = useState(null)
  const [loadingProfile, setLoadingProfile] = useState(false)
  const [showReceptionModal, setShowReceptionModal] = useState(false)
  const [profileCache, setProfileCache] = useState({})

  const openReceptionModal = async (hospital) => {
    setSelectedHospital(hospital)
    setShowReceptionModal(true)

    // Check if profile already cached
    if (profileCache[hospital.id]) {
      setHospitalProfile(profileCache[hospital.id])
      return
    }

    setLoadingProfile(true)
    setHospitalProfile(null)
    try {
      const res = await getHospitalById(hospital.id)
      const data = res.data?.data || res.data
      if (data) {
        setHospitalProfile(data)
        setProfileCache(prev => ({ ...prev, [hospital.id]: data }))
      }
    } catch (err) {
      console.error('Failed to load full hospital profile:', err)
    } finally {
      setLoadingProfile(false)
    }
  }

  const closeReceptionModal = () => {
    setShowReceptionModal(false)
    setSelectedHospital(null)
    setHospitalProfile(null)
  }

  // ── Auth Guard for Dedicated /ambulance-register Page (Matching Pharmacy Pattern) ──
  const { isLoggedIn } = useAuth()
  const navigate = useNavigate()
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [altPhoneModal, setAltPhoneModal] = useState(null)
  const [altPhoneTab, setAltPhoneTab] = useState('alt') // 'alt' | 'main'
  const [copiedAltPhone, setCopiedAltPhone] = useState(false)

  const handleCopyAltPhone = (num) => {
    if (!num) return
    try {
      navigator.clipboard?.writeText(num)
      setCopiedAltPhone(true)
      setTimeout(() => setCopiedAltPhone(false), 2000)
    } catch {}
  }

  const handleAddAmbulanceClick = () => {
    if (isLoggedIn) {
      navigate('/ambulance-register')
    } else {
      setShowAuthModal(true)
    }
  }

  // Animated Typing Placeholder Effect
  const placeholderTexts = [
    'যেমনঃ সিটি কেয়ার হাসপাতাল...',
    'যেমনঃ ঢাকা মেডিকেল কলেজ হাসপাতাল...',
    'যেমনঃ এভারকেয়ার অ্যাম্বুলেন্স...',
    'যেমনঃ স্কয়ার হাসপাতাল অ্যাম্বুলেন্স...',
    'যেমনঃ ল্যাবএইড কার্ডিয়াক অ্যাম্বুলেন্স...',
    'যেমনঃ ধানমন্ডি, মিরপুর বা উত্তরা...'
  ]
  const [placeholderIndex, setPlaceholderIndex] = useState(0)
  const [subIndex, setSubIndex] = useState(0)
  const [isDeleting, setIsDeleting] = useState(false)
  const [currentPlaceholder, setCurrentPlaceholder] = useState('')

  useEffect(() => {
    const currentWord = placeholderTexts[placeholderIndex]
    const speed = isDeleting ? 28 : 65

    const timer = setTimeout(() => {
      if (!isDeleting && subIndex < currentWord.length) {
        setCurrentPlaceholder(currentWord.substring(0, subIndex + 1))
        setSubIndex(prev => prev + 1)
      } else if (!isDeleting && subIndex === currentWord.length) {
        setTimeout(() => setIsDeleting(true), 1700)
      } else if (isDeleting && subIndex > 0) {
        setCurrentPlaceholder(currentWord.substring(0, subIndex - 1))
        setSubIndex(prev => prev - 1)
      } else if (isDeleting && subIndex === 0) {
        setIsDeleting(false)
        setPlaceholderIndex(prev => (prev + 1) % placeholderTexts.length)
      }
    }, speed)

    return () => clearTimeout(timer)
  }, [subIndex, isDeleting, placeholderIndex])

  // Locations state
  const [divisions, setDivisions] = useState([])
  const [districts, setDistricts] = useState([])
  const [upazilas, setUpazilas] = useState([])

  // Load Divisions
  useEffect(() => {
    getDivisions().then(res => setDivisions(res.data?.data || [])).catch(() => {})
  }, [])

  // Cascade Locations
  useEffect(() => {
    if (!divisionId) { setDistricts([]); setDistrictId(''); setUpazilaId(''); return }
    getDistricts({ division_id: divisionId }).then(res => setDistricts(res.data?.data || [])).catch(() => {})
    setDistrictId('')
    setUpazilas([])
    setUpazilaId('')
  }, [divisionId])

  useEffect(() => {
    if (!districtId) { setUpazilas([]); setUpazilaId(''); return }
    getUpazilas({ district_id: districtId }).then(res => setUpazilas(res.data?.data || [])).catch(() => {})
    setUpazilaId('')
  }, [districtId])

  const fetchAmbulances = async (page = 1, targetSource = sourceFilter) => {
    setLoading(true)
    try {
      const params = {
        page,
        per_page: 20,
        search: searchTerm.trim() || undefined,
        division_id: divisionId || undefined,
        district_id: districtId || undefined,
        upazila_id: upazilaId || undefined,
      }

      if (targetSource === 'all') {
        const [hRes, cRes] = await Promise.allSettled([
          getAmbulances(params),
          getCommunityAmbulances(params)
        ])

        const hItems = (hRes.status === 'fulfilled' && hRes.value.data?.success)
          ? (hRes.value.data.data || []).map(item => ({ ...item, _source: 'hospital' }))
          : []
        const cItems = (cRes.status === 'fulfilled' && cRes.value.data?.success)
          ? (cRes.value.data.data || []).map(item => ({ ...item, _source: 'community' }))
          : []

        const hTotal = (hRes.status === 'fulfilled' && hRes.value.data?.success) ? (hRes.value.data.meta?.total || hItems.length) : 0
        const cTotal = (cRes.status === 'fulfilled' && cRes.value.data?.success) ? (cRes.value.data.meta?.total || cItems.length) : 0

        setHospitalCount(hTotal)
        setCommunityCount(cTotal)

        // Community verified ambulances + hospital fleet combined
        const combined = [...cItems, ...hItems]
        setAmbulances(combined)
        setPagination({
          current_page: 1,
          last_page: 1,
          total: hTotal + cTotal
        })
      } else if (targetSource === 'hospital') {
        const res = await getAmbulances(params)
        if (res.data?.success) {
          const items = (res.data.data || []).map(item => ({ ...item, _source: 'hospital' }))
          setAmbulances(items)
          const total = res.data.meta?.total || items.length
          setHospitalCount(total)
          setPagination({
            current_page: res.data.meta?.current_page || 1,
            last_page: res.data.meta?.last_page || 1,
            total: total
          })
        } else {
          setAmbulances([])
        }
      } else if (targetSource === 'community') {
        const res = await getCommunityAmbulances(params)
        if (res.data?.success) {
          const items = (res.data.data || []).map(item => ({ ...item, _source: 'community' }))
          setAmbulances(items)
          const total = res.data.meta?.total || items.length
          setCommunityCount(total)
          setPagination({
            current_page: res.data.meta?.current_page || 1,
            last_page: res.data.meta?.last_page || 1,
            total: total
          })
        } else {
          setAmbulances([])
        }
      }
    } catch (err) {
      console.error('Failed to load ambulances', err)
      setAmbulances([])
    } finally {
      setLoading(false)
    }
  }

  const fetchCounts = async () => {
    try {
      const countParams = {
        page: 1,
        per_page: 1,
        search: searchTerm.trim() || undefined,
        division_id: divisionId || undefined,
        district_id: districtId || undefined,
        upazila_id: upazilaId || undefined,
      }
      const [hRes, cRes] = await Promise.allSettled([
        getAmbulances(countParams),
        getCommunityAmbulances(countParams)
      ])
      if (hRes.status === 'fulfilled' && hRes.value.data?.success) {
        setHospitalCount(hRes.value.data.meta?.total || 0)
      }
      if (cRes.status === 'fulfilled' && cRes.value.data?.success) {
        setCommunityCount(cRes.value.data.meta?.total || 0)
      }
    } catch (err) {
      // silent
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAmbulances(1, sourceFilter)
      fetchCounts()
    }, 300)
    return () => clearTimeout(timer)
  }, [searchTerm, divisionId, districtId, upazilaId, sourceFilter])

  const resetFilters = () => {
    setSearchTerm('')
    setDivisionId('')
    setDistrictId('')
    setUpazilaId('')
    setSourceFilter('all')
  }

  const activeLocationCount = [divisionId, districtId, upazilaId, sourceFilter !== 'all' ? sourceFilter : null].filter(Boolean).length
  const hasActiveFilters = Boolean(searchTerm || divisionId || districtId || upazilaId || sourceFilter !== 'all')

  return (
    <div style={{ backgroundColor: '#F8FAFC', minHeight: '100vh', paddingBottom: 110 }}>
      <style>{`
        .ambulance-hero-wrapper {
          position: relative;
          overflow: hidden;
          background-color: #4C0519;
          background-image:
            radial-gradient(rgba(254, 205, 211, 0.15) 1.5px, transparent 1.5px),
            linear-gradient(135deg, #4C0519 0%, #881337 32%, #B91C1C 68%, #DC2626 100%);
          background-size: 26px 26px, 100% 100%;
          color: #FFFFFF;
          padding: 124px 0 68px;
          border-bottom: 4px solid #EF4444;
          box-shadow: 0 14px 40px rgba(136, 19, 55, 0.35);
        }
        .ambulance-hero-title-wrap {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 8px;
        }
        .ambulance-hero-icon-box {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          background: #FFFFFF;
          color: #DC2626;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.22);
          border: 2px solid rgba(255, 255, 255, 0.9);
          flex-shrink: 0;
        }
        .ambulance-hero-title {
          font-size: clamp(22px, 3.8vw, 36px);
          font-weight: 900;
          color: #FFFFFF !important;
          letter-spacing: -0.5px;
          margin: 0;
          line-height: 1.25;
          text-shadow: 0 2px 14px rgba(0, 0, 0, 0.65);
          font-family: 'Hind Siliguri', sans-serif;
        }
        /* ── SEARCH & FILTER CONSOLE ── */
        .ambulance-filter-card {
          background: #FFFFFF;
          border-radius: 20px;
          padding: 18px 24px;
          box-shadow: 0 16px 40px -8px rgba(15, 23, 42, 0.11), 0 4px 14px rgba(15, 23, 42, 0.04);
          border: 1.5px solid #E2E8F0;
          margin-bottom: 28px;
          position: relative;
        }
        .ambulance-search-action-row {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: nowrap;
          width: 100%;
        }
        .ambulance-console-title {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 15px;
          font-weight: 800;
          color: #0F172A;
          font-family: 'Hind Siliguri', sans-serif;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .ambulance-console-icon {
          width: 38px;
          height: 38px;
          border-radius: 12px;
          background: #FEF2F2;
          border: 1px solid #FECACA;
          color: #DC2626;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .ambulance-main-search-wrap {
          position: relative;
          flex: 1 1 auto;
          min-width: 0;
          display: flex;
          align-items: center;
        }
        .ambulance-main-search-input {
          width: 100%;
          height: 48px;
          padding: 10px 42px 10px 44px;
          border-radius: 14px;
          border: 1.5px solid #CBD5E1;
          font-size: 14px;
          color: #0F172A;
          background: #F8FAFC;
          outline: none;
          transition: all 0.2s ease;
          font-family: 'Hind Siliguri', sans-serif;
          font-weight: 600;
        }
        .ambulance-main-search-input:focus {
          border-color: #DC2626;
          background: #FFFFFF;
          box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.12);
        }
        .ambulance-filter-toggle-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          height: 48px;
          padding: 0 20px;
          border-radius: 14px;
          border: 1.5px solid #CBD5E1;
          background: #F8FAFC;
          color: #334155;
          font-size: 13.5px;
          font-weight: 800;
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: 'Hind Siliguri', sans-serif;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .ambulance-filter-toggle-btn:hover {
          border-color: #DC2626;
          color: #DC2626;
          background: #FEF2F2;
        }
        .ambulance-filter-toggle-btn.is-open {
          border-color: #DC2626;
          background: #FEF2F2;
          color: #B91C1C;
          box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.12);
        }
        .ambulance-filter-toggle-btn.has-active {
          border-color: #DC2626;
          background: #FEF2F2;
          color: #B91C1C;
        }
        .ambulance-filter-badge {
          background: #DC2626;
          color: #FFFFFF;
          border-radius: 99px;
          padding: 1px 7px;
          font-size: 11px;
          font-weight: 800;
          line-height: 1.3;
        }
        .ambulance-collapsible-panel {
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 16px;
          padding: 16px 20px;
          margin-top: 14px;
          animation: filterSlideDown 0.22s ease-out;
        }
        @keyframes filterSlideDown {
          from {
            opacity: 0;
            transform: translateY(-8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .ambulance-filter-label {
          font-size: 12.5px;
          font-weight: 800;
          color: #334155;
          margin-bottom: 6px;
          display: block;
          font-family: 'Hind Siliguri', sans-serif;
        }
        .ambulance-filter-select {
          border-radius: 12px !important;
          font-size: 13.5px !important;
          height: 44px !important;
          border: 1.5px solid #CBD5E1 !important;
          background-color: #FFFFFF !important;
          color: #0F172A !important;
          font-weight: 600 !important;
          font-family: 'Hind Siliguri', sans-serif !important;
          transition: all 0.2s ease !important;
        }
        .ambulance-filter-select:focus {
          border-color: #DC2626 !important;
          background-color: #FFFFFF !important;
          box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.12) !important;
        }

        /* ── SOURCE BADGES & FILTER PILLS ── */
        .ambulance-source-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 11px;
          font-weight: 700;
          padding: 2px 7px;
          border-radius: 6px;
          font-family: 'Hind Siliguri', sans-serif;
          flex-shrink: 0;
        }
        .ambulance-source-badge.hospital {
          background: #EFF6FF;
          color: #1D4ED8;
          border: 1px solid #BFDBFE;
        }
        .ambulance-source-badge.community {
          background: #FEF2F2;
          color: #B91C1C;
          border: 1px solid #FECACA;
        }

        .ambulance-source-filter-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 14px;
          border-radius: 99px;
          font-size: 13px;
          font-weight: 700;
          border: 1.5px solid #E2E8F0;
          background: #FFFFFF;
          color: #475569;
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: 'Hind Siliguri', sans-serif;
        }
        .ambulance-source-filter-pill:hover {
          border-color: #DC2626;
          color: #DC2626;
          background: #FFF5F5;
        }
        .ambulance-source-filter-pill.active {
          background: #DC2626;
          border-color: #DC2626;
          color: #FFFFFF;
          box-shadow: 0 4px 12px rgba(220, 38, 38, 0.25);
        }
        .ambulance-source-filter-pill .ambulance-pill-count {
          font-size: 11px;
          font-weight: 800;
          padding: 1px 7px;
          border-radius: 12px;
          background: rgba(0, 0, 0, 0.08);
        }
        .ambulance-source-filter-pill.active .ambulance-pill-count {
          background: rgba(255, 255, 255, 0.25);
          color: #FFFFFF;
        }

        /* ── RECEPTION MODAL STYLING ── */
        .reception-modal-wrap {
          padding-left: 14px !important;
          padding-right: 14px !important;
        }
        .reception-modal-dialog {
          max-width: 420px !important;
          width: 100% !important;
          margin: 1rem auto !important;
        }
        .reception-modal-content {
          border-radius: 18px !important;
          border: 1px solid #E2E8F0 !important;
          box-shadow: 0 20px 45px -10px rgba(15, 23, 42, 0.22) !important;
          overflow: hidden !important;
          background: #FFFFFF !important;
          font-family: 'Hind Siliguri', sans-serif !important;
        }
        .reception-modal-body {
          padding: 14px 16px;
          max-height: 72vh;
          overflow-y: auto;
          scrollbar-width: thin;
        }
        .reception-modal-body::-webkit-scrollbar {
          width: 4px;
        }
        .reception-modal-body::-webkit-scrollbar-thumb {
          background: #CBD5E1;
          border-radius: 99px;
        }
        /* ── AMBULANCE CARD CLEAN & MINIMAL DESIGN ── */
        .ambulance-card {
          background: #FFFFFF;
          border-radius: 16px;
          border: 1.5px solid #E2E8F0;
          padding: 18px 20px;
          height: 100%;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
          transition: all 0.22s ease;
        }
        .ambulance-card:hover {
          transform: translateY(-3px);
          border-color: #CBD5E1;
          box-shadow: 0 10px 24px -4px rgba(15, 23, 42, 0.08);
        }
        .ambulance-card-avatar {
          width: 44px;
          height: 44px;
          border-radius: 10px;
          background: #FEF2F2;
          border: 1px solid #FECACA;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #DC2626;
          flex-shrink: 0;
          overflow: hidden;
        }
        .ambulance-hotline-row {
          margin: 14px 0 10px;
          padding: 10px 14px;
          background: #FEF2F2;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .ambulance-hotline-label {
          font-size: 11.5px;
          color: #991B1B;
          font-weight: 700;
          font-family: 'Hind Siliguri', sans-serif;
          margin-bottom: 2px;
        }
        .ambulance-hotline-number {
          font-size: 19px;
          font-weight: 900;
          color: #DC2626;
          letter-spacing: 0.8px;
          line-height: 1.2;
          font-family: 'Inter', sans-serif;
        }
        .ambulance-location-row {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12.5px;
          color: #64748B;
          margin-bottom: 14px;
          font-family: 'Hind Siliguri', sans-serif;
        }
        .ambulance-call-btn-primary {
          flex: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          background: #DC2626;
          color: #FFFFFF !important;
          padding: 9px 14px;
          border-radius: 10px;
          font-size: 13.5px;
          font-weight: 700;
          text-decoration: none;
          transition: all 0.2s ease;
          font-family: 'Hind Siliguri', sans-serif;
          white-space: nowrap;
        }
        .ambulance-call-btn-primary:hover {
          background: #B91C1C;
          transform: translateY(-1px);
        }
        .ambulance-reception-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          background: #FFFFFF;
          color: #334155 !important;
          padding: 9px 13px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 700;
          text-decoration: none;
          border: 1.5px solid #CBD5E1;
          transition: all 0.2s ease;
          font-family: 'Hind Siliguri', sans-serif;
          white-space: nowrap;
          cursor: pointer;
        }
        .ambulance-reception-btn:hover {
          background: #F8FAFC;
          border-color: #94A3B8;
          color: #0F172A !important;
          transform: translateY(-1px);
        }
        @keyframes ambulanceSkeletonPulse {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .ambulance-skeleton-box {
          background: linear-gradient(90deg, #F1F5F9 25%, #E2E8F0 50%, #F1F5F9 75%);
          background-size: 200% 100%;
          animation: ambulanceSkeletonPulse 1.5s ease-in-out infinite;
          border-radius: 8px;
        }
        @keyframes sirenPulseRed {
          0%, 100% { opacity: 0.35; transform: scale(1); }
          50% { opacity: 0.65; transform: scale(1.15); }
        }
        @keyframes sirenPulseBlue {
          0%, 100% { opacity: 0.25; transform: scale(1.15); }
          50% { opacity: 0.55; transform: scale(1); }
        }
        .ambulance-glow-red {
          position: absolute;
          top: -70px;
          left: -40px;
          width: 420px;
          height: 420px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(239, 68, 68, 0.4) 0%, transparent 70%);
          animation: sirenPulseRed 3.5s infinite ease-in-out;
          pointer-events: none;
        }
        .ambulance-glow-blue {
          position: absolute;
          bottom: -60px;
          right: 5%;
          width: 380px;
          height: 380px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, transparent 70%);
          animation: sirenPulseBlue 3.5s infinite ease-in-out;
          pointer-events: none;
        }
        .ambulance-hero-watermark {
          position: absolute;
          right: 18%;
          top: 6%;
          width: 280px;
          height: 280px;
          opacity: 0.05;
          pointer-events: none;
          color: #FFFFFF;
          transform: rotate(-10deg);
        }
        .ambulance-hero-badge {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          background: rgba(255, 255, 255, 0.14);
          border: 1px solid rgba(255, 255, 255, 0.28);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          padding: 6px 16px;
          border-radius: 99px;
          font-size: 13px;
          font-weight: 800;
          color: #FFFFFF;
          margin-bottom: 14px;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.15);
        }
        @keyframes beaconFlash {
          0%, 100% { background: #EF4444; box-shadow: 0 0 10px #EF4444; }
          50% { background: #38BDF8; box-shadow: 0 0 10px #38BDF8; }
        }
        .ambulance-beacon-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          animation: beaconFlash 1.6s infinite ease-in-out;
          display: inline-block;
          flex-shrink: 0;
        }
        .ambulance-trust-strip {
          display: flex;
          flex-wrap: nowrap;
          align-items: center;
          gap: 10px;
          margin-top: 20px;
        }
        .ambulance-trust-pill {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.2);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          padding: 5px 13px;
          border-radius: 20px;
          font-size: 12.5px;
          color: #FFFFFF;
          font-weight: 700;
          font-family: 'Hind Siliguri', sans-serif;
          white-space: nowrap;
        }
        .trust-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          display: inline-block;
          flex-shrink: 0;
        }
        .trust-dot.red { background: #F87171; box-shadow: 0 0 6px #F87171; }
        .trust-dot.blue { background: #38BDF8; box-shadow: 0 0 6px #38BDF8; }
        .trust-dot.green { background: #34D399; box-shadow: 0 0 6px #34D399; }
        .trust-dot.amber { background: #FBBF24; box-shadow: 0 0 6px #FBBF24; }

        /* ── HERO ADD AMBULANCE BUTTON ── */
        .ambulance-hero-cta-strip {
          margin-top: 16px;
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .ambulance-hero-add-btn {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          background: #FFFFFF;
          color: #991B1B;
          border: 1.5px solid rgba(255, 255, 255, 0.95);
          padding: 8px 20px;
          border-radius: 999px;
          font-weight: 800;
          font-size: 14.5px;
          font-family: 'Hind Siliguri', sans-serif;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.25), 0 0 0 3px rgba(255, 255, 255, 0.2);
          cursor: pointer;
          transition: all 0.22s cubic-bezier(0.4, 0, 0.2, 1);
          text-decoration: none;
        }
        .ambulance-hero-add-btn:hover {
          background: #FFF1F2;
          color: #7F1D1D;
          transform: translateY(-2px);
          box-shadow: 0 8px 25px rgba(0, 0, 0, 0.35), 0 0 0 4px rgba(255, 255, 255, 0.3);
        }
        .ambulance-btn-pulse-icon {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: #FEE2E2;
          color: #DC2626;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: transform 0.2s ease;
        }
        .ambulance-hero-add-btn:hover .ambulance-btn-pulse-icon {
          transform: rotate(90deg);
        }
        .ambulance-hero-add-hint {
          font-size: 13px;
          color: #FECDD3;
          font-weight: 600;
          font-family: 'Hind Siliguri', sans-serif;
        }

        /* ── ADD AMBULANCE MODAL ── */
        .ambulance-add-modal-dialog {
          max-width: 540px !important;
          margin: 1.75rem auto;
        }
        .ambulance-add-modal-content {
          border-radius: 24px !important;
          border: none !important;
          overflow: hidden !important;
          box-shadow: 0 25px 60px -15px rgba(153, 27, 27, 0.35) !important;
        }
        .ambulance-add-modal-header {
          background: linear-gradient(135deg, #991B1B 0%, #7F1D1D 60%, #450A0A 100%);
          padding: 20px 22px 18px;
          color: #FFFFFF;
          display: flex;
          align-items: center;
          justify-content: space-between;
          position: relative;
        }
        .ambulance-add-modal-body {
          padding: 22px;
          background: #FFFFFF;
          max-height: 80vh;
          overflow-y: auto;
        }
        .ambulance-type-selector {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 8px;
          margin-bottom: 14px;
        }
        .ambulance-type-btn {
          padding: 10px 12px;
          border-radius: 12px;
          border: 1.5px solid #E2E8F0;
          background: #F8FAFC;
          font-size: 12px;
          font-weight: 700;
          color: #475569;
          text-align: left;
          cursor: pointer;
          transition: all 0.18s ease;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .ambulance-type-btn.active {
          border-color: #EF4444;
          background: #FEF2F2;
          color: #991B1B;
          box-shadow: 0 2px 8px rgba(239, 68, 68, 0.15);
        }
        .ambulance-form-label {
          font-size: 13px;
          font-weight: 700;
          color: #334155;
          margin-bottom: 5px;
          display: block;
        }
        .ambulance-form-input {
          border-radius: 10px;
          border: 1.5px solid #E2E8F0;
          padding: 9px 13px;
          font-size: 13.5px;
          transition: border-color 0.18s ease;
        }
        .ambulance-form-input:focus {
          border-color: #EF4444;
          box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.12);
        }
        .ambulance-form-input.is-invalid {
          border-color: #EF4444 !important;
          background-color: #FEF2F2 !important;
          box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.15) !important;
        }
        .ambulance-inline-error {
          display: flex;
          align-items: center;
          gap: 5px;
          color: #DC2626;
          font-size: 11.5px;
          font-weight: 700;
          margin-top: 4px;
          line-height: 1.3;
          animation: errorFadeIn 0.2s ease-in-out;
        }
        @keyframes errorFadeIn {
          from { opacity: 0; transform: translateY(-3px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* ── EMERGENCY 999 CARD ── */
        .ambulance-emergency-card {
          background: rgba(255, 255, 255, 0.12);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border: 1.5px solid rgba(255, 255, 255, 0.28);
          border-radius: 22px;
          padding: 18px 22px;
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.28);
          text-align: center;
          display: inline-block;
          width: 100%;
          max-width: 280px;
        }
        .emergency-card-header {
          display: flex;
          align-items: center;
          justifyContent: space-between;
          gap: 10px;
          margin-bottom: 10px;
        }
        .emergency-live-tag {
          background: #DC2626;
          color: #FFFFFF;
          font-size: 11px;
          font-weight: 900;
          padding: 2px 9px;
          border-radius: 99px;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          letter-spacing: 0.3px;
        }
        .emergency-live-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #FFFFFF;
          box-shadow: 0 0 6px #FFFFFF;
          animation: beaconFlash 1.6s infinite ease-in-out;
        }
        .emergency-tollfree-text {
          color: #FECACA;
          font-size: 11.5px;
          font-weight: 700;
        }
        .emergency-call-btn {
          background: linear-gradient(135deg, #FFFFFF 0%, #FFF1F2 100%);
          color: #DC2626;
          border: 2px solid rgba(255, 255, 255, 0.9);
          border-radius: 14px;
          padding: 8px 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          text-decoration: none;
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.22);
          transition: all 0.2s ease;
          margin-bottom: 8px;
        }
        .emergency-call-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 26px rgba(0, 0, 0, 0.32);
          color: #B91C1C;
        }
        .emergency-call-icon {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: #FEF2F2;
          color: #DC2626;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .emergency-call-number {
          font-size: 26px;
          font-weight: 900;
          letter-spacing: 2px;
          color: #DC2626;
          line-height: 1;
        }
        .emergency-call-label {
          font-size: 11px;
          font-weight: 800;
          background: #DC2626;
          color: #FFFFFF;
          padding: 3px 8px;
          border-radius: 6px;
          flex-shrink: 0;
        }
        .emergency-card-footer {
          font-size: 11.5px;
          color: #FECACA;
          font-weight: 600;
        }

        .ambulance-content-container {
          margin-top: -32px;
          position: relative;
          z-index: 10;
        }

        @media (max-width: 991px) {
          .ambulance-hero-wrapper {
            padding: 82px 0 38px !important; /* 58px mobile navbar + 24px top spacing */
          }
          .ambulance-emergency-card {
            max-width: 100% !important;
            margin-top: 14px !important;
          }
        }
        @media (max-width: 767px) {
          .ambulance-content-container {
            margin-top: -16px !important;
          }
          .ambulance-hero-wrapper {
            padding: 76px 0 28px !important; /* 58px mobile navbar + 18px top spacing */
          }
          .ambulance-hero-badge {
            font-size: 11px !important;
            padding: 3px 10px !important;
            margin-bottom: 8px !important;
            gap: 6px !important;
          }
          .ambulance-hero-title-wrap {
            gap: 8px !important;
            margin-bottom: 6px !important;
            flex-wrap: nowrap !important;
            width: 100% !important;
          }
          .ambulance-hero-icon-box {
            width: 28px !important;
            height: 28px !important;
            border-radius: 8px !important;
            border-width: 1.5px !important;
            flex-shrink: 0 !important;
          }
          .ambulance-hero-icon-box svg {
            width: 16px !important;
            height: 16px !important;
          }
          .ambulance-hero-title {
            font-size: clamp(13.5px, 4.2vw, 17px) !important;
            white-space: nowrap !important;
            line-height: 1.2 !important;
            letter-spacing: -0.4px !important;
          }
          .ambulance-hero-watermark {
            display: none !important;
          }
          .ambulance-filter-card {
            padding: 10px 12px !important;
            border-radius: 14px !important;
            margin-bottom: 16px !important;
          }
          .ambulance-search-action-row {
            flex-wrap: nowrap !important;
            gap: 8px !important;
            width: 100% !important;
          }
          .ambulance-main-search-wrap {
            min-width: 0 !important;
            flex: 1 1 auto !important;
          }
          .ambulance-main-search-input {
            height: 42px !important;
            padding: 6px 30px 6px 34px !important;
            font-size: 13px !important;
            border-radius: 10px !important;
            width: 100% !important;
          }
          .ambulance-filter-toggle-btn {
            height: 42px !important;
            padding: 0 10px !important;
            font-size: 12px !important;
            border-radius: 10px !important;
            gap: 4px !important;
            flex-shrink: 0 !important;
            white-space: nowrap !important;
          }
          .ambulance-card {
            padding: 14px 15px !important;
            border-radius: 14px !important;
          }
          .ambulance-card-avatar {
            width: 40px !important;
            height: 40px !important;
            border-radius: 9px !important;
          }
          .ambulance-hotline-row {
            margin: 10px 0 8px !important;
            padding: 8px 11px !important;
            border-radius: 9px !important;
          }
          .ambulance-hotline-number {
            font-size: 17px !important;
          }
          .ambulance-location-row {
            font-size: 11.5px !important;
            margin-bottom: 10px !important;
          }
          .ambulance-call-btn-primary {
            padding: 8px 12px !important;
            font-size: 12.5px !important;
            border-radius: 10px !important;
          }
          .ambulance-reception-btn {
            padding: 8px 11px !important;
            font-size: 12px !important;
            border-radius: 10px !important;
          }
        }
        @media (max-width: 576px) {
          .ambulance-trust-strip {
            gap: 5px !important;
          }
          .ambulance-trust-pill {
            font-size: 10.5px !important;
            padding: 3px 8px !important;
          }
        }
      `}</style>

      {/* ── EMERGENCY HERO ── */}
      <div className="ambulance-hero-wrapper">
        <div className="ambulance-glow-red" />
        <div className="ambulance-glow-blue" />
        <div className="ambulance-hero-watermark">
          <IconAmbulance size={280} stroke={1} />
        </div>

        <Container style={{ position: 'relative', zIndex: 1 }}>
          <div className="d-none d-sm-block">
            <BreadcrumbHUD
              links={[
                { label: 'হোম', path: '/' },
                { label: 'হাসপাতাল অ্যাম্বুলেন্স' }
              ]}
              variant="light"
            />
          </div>

          <Row className="align-items-center mt-0 mt-md-2 g-3 g-lg-4">
            <Col lg={8} xl={8}>
              <div className="ambulance-hero-badge">
                <span className="ambulance-beacon-dot" />
                <IconClock size={15} color="#FECDD3" />
                <span className="d-none d-sm-inline">২৪ ঘণ্টা জরুরি অ্যাম্বুলেন্স সার্ভিস ও হটলাইন নম্বর</span>
                <span className="d-inline d-sm-none">২৪/৭ জরুরি হটলাইন</span>
              </div>

              <div className="ambulance-hero-title-wrap">
                <div className="ambulance-hero-icon-box">
                  <IconAmbulance size={24} stroke={2.3} />
                </div>
                <h1 className="ambulance-hero-title">
                  হাসপাতাল জরুরি অ্যাম্বুলেন্স ডিরেক্টরি
                </h1>
              </div>

              <p
                className="d-none d-md-block"
                style={{
                  fontSize: 15.5,
                  color: '#FFFFFF',
                  maxWidth: 680,
                  margin: 0,
                  lineHeight: 1.65,
                  fontWeight: 600,
                  fontFamily: "'Hind Siliguri', sans-serif",
                  textShadow: '0 1px 6px rgba(0,0,0,0.5)'
                }}
              >
                যেকোনো জরুরি স্বাস্থ্য সংকটে অথবা রোগী দ্রুত হাসপাতালে স্থানান্তরে সরাসরি হাসপাতালের নিজস্ব অ্যাম্বুলেন্স হটলাইনে কল করুন।
              </p>
              <p
                className="d-block d-md-none"
                style={{
                  fontSize: 12.5,
                  color: '#FECDD3',
                  margin: '0 0 10px',
                  lineHeight: 1.45,
                  fontWeight: 600,
                  fontFamily: "'Hind Siliguri', sans-serif"
                }}
              >
                রোগী দ্রুত স্থানান্তরে সরাসরি হাসপাতালের অ্যাম্বুলেন্সে কল করুন।
              </p>

              {/* Emergency Feature Trust Strip - 3 Badges in One Row */}
              <div className="ambulance-trust-strip d-none d-lg-flex">
                <span className="ambulance-trust-pill">
                  <span className="trust-dot red" /> আইসিইউ (ICU) ও লাইফ সাপোর্ট
                </span>
                <span className="ambulance-trust-pill">
                  <span className="trust-dot blue" /> সার্বক্ষণিক অক্সিজেন সুবিধা
                </span>
                <span className="ambulance-trust-pill">
                  <span className="trust-dot green" /> অনুমোদিত হাসপাতাল হটলাইন
                </span>
              </div>

              {/* ── Direct Ambulance Add CTA Button ── */}
              <div className="ambulance-hero-cta-strip">
                <button
                  type="button"
                  className="ambulance-hero-add-btn"
                  onClick={handleAddAmbulanceClick}
                  title="আপনার অ্যাম্বুলেন্স সার্ভিস তালিকাভুক্ত করুন"
                >
                  <span className="ambulance-btn-pulse-icon">
                    <IconPlus size={16} stroke={3} />
                  </span>
                  <span>অ্যাম্বুলেন্স যুক্ত করুন</span>
                </button>

                <span className="ambulance-hero-add-hint d-none d-sm-inline">
                  🚑 আপনার অ্যাম্বুলেন্স বা হাসপাতাল সেবা বিনামূল্যে ডিরেক্টরিতে যুক্ত করুন
                </span>
              </div>

              {/* Sleek Mobile 999 Bar */}
              <div
                className="d-flex d-lg-none align-items-center justify-content-between"
                style={{
                  background: 'rgba(255, 255, 255, 0.14)',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  borderRadius: 12,
                  padding: '7px 12px',
                  marginTop: 6
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#FFFFFF', fontSize: 12, fontWeight: 700 }}>
                  <span className="emergency-live-dot" style={{ width: 6, height: 6 }} />
                  <span>জাতীয় জরুরি সেবা (টোল ফ্রি):</span>
                </div>
                <a
                  href="tel:999"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    background: '#FFFFFF',
                    color: '#DC2626',
                    padding: '3px 10px',
                    borderRadius: 99,
                    fontSize: 12,
                    fontWeight: 900,
                    textDecoration: 'none',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
                  }}
                >
                  <IconPhone size={13} stroke={2.5} />
                  <span>৯৯৯ কল ↗</span>
                </a>
              </div>
            </Col>

            <Col lg={4} xl={4} className="text-lg-end d-none d-lg-block">
              <div className="ambulance-emergency-card">
                <div className="emergency-card-header">
                  <span className="emergency-live-tag">
                    <span className="emergency-live-dot" />
                    জরুরি হটলাইন
                  </span>
                  <span className="emergency-tollfree-text">টোল ফ্রি</span>
                </div>

                <a
                  href="tel:999"
                  className="emergency-call-btn"
                  title="জাতীয় জরুরি সেবা ৯৯৯ এ কল করুন"
                >
                  <div className="emergency-call-icon">
                    <IconPhone size={18} stroke={2.5} />
                  </div>
                  <div className="emergency-call-number">৯৯৯</div>
                  <span className="emergency-call-label">কল করুন ↗</span>
                </a>

                <div className="emergency-card-footer">
                  জাতীয় জরুরি সেবা • অ্যাম্বুলেন্স ও পুলিশ
                </div>
              </div>
            </Col>
          </Row>
        </Container>
      </div>

      <Container className="ambulance-content-container">
        {/* ── SEARCH & FILTER CONSOLE ── */}
        <div className="ambulance-filter-card">
          {/* Main Top Row: Title badge (left), Centered Adjustable Search Bar with Typing Mode, Filter Toggle Button (right) */}
          <div className="ambulance-search-action-row">
            {/* Left Title Label */}
            <div className="ambulance-console-title d-none d-lg-flex">
              <div className="ambulance-console-icon">
                <IconAmbulance size={20} stroke={2.2} />
              </div>
              <span>অ্যাম্বুলেন্স অনুসন্ধান</span>
            </div>

            {/* Middle Adjustable Search Bar with Live Typing Placeholder */}
            <div className="ambulance-main-search-wrap">
              <IconSearch size={19} style={{ position: 'absolute', left: 16, color: '#DC2626', pointerEvents: 'none' }} />
              <input
                type="text"
                placeholder={searchTerm ? '' : currentPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="ambulance-main-search-input"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  style={{
                    position: 'absolute',
                    right: 14,
                    background: '#F1F5F9',
                    border: 'none',
                    borderRadius: '50%',
                    width: 24,
                    height: 24,
                    color: '#64748B',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                  title="মুছে ফেলুন"
                >
                  <IconX size={14} />
                </button>
              )}
            </div>

            {/* Right Filter Toggle Button */}
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className={`ambulance-filter-toggle-btn ${showFilters ? 'is-open' : ''} ${activeLocationCount > 0 ? 'has-active' : ''}`}
            >
              <IconFilter size={18} />
              <span>ফিল্টার</span>
              {activeLocationCount > 0 && (
                <span className="ambulance-filter-badge">{toBn(activeLocationCount)}</span>
              )}
              <IconChevronDown
                size={16}
                style={{
                  transform: showFilters ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.25s ease'
                }}
              />
            </button>
          </div>

          {/* Collapsible Location Filter Panel (Opens underneath on filter click) */}
          {showFilters && (
            <div className="ambulance-collapsible-panel">
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
                flexWrap: 'wrap',
                gap: 8
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: '#334155' }}>
                  <IconMapPin size={16} color="#DC2626" />
                  <span>এলাকাভিত্তিক হাসপাতাল ফিল্টার:</span>
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '4px 11px',
                      borderRadius: 12,
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#DC2626',
                      background: '#FFFFFF',
                      border: '1px solid #FECACA',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      fontFamily: "'Hind Siliguri', sans-serif"
                    }}
                  >
                    <IconX size={13} />
                    <span>ফিল্টার মুছুন</span>
                  </button>
                )}
              </div>

              {/* Category / Source Type Filter */}
              <div style={{ marginBottom: 16 }}>
                <label className="ambulance-filter-label" style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <IconAmbulance size={16} color="#DC2626" />
                  <span>অ্যাম্বুলেন্সের ধরন / উৎস ফিল্টার:</span>
                </label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setSourceFilter('all')}
                    className={`ambulance-source-filter-pill ${sourceFilter === 'all' ? 'active' : ''}`}
                  >
                    <span>সকল অ্যাম্বুলেন্স</span>
                    <span className="ambulance-pill-count">{toBn(hospitalCount + communityCount)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSourceFilter('hospital')}
                    className={`ambulance-source-filter-pill ${sourceFilter === 'hospital' ? 'active' : ''}`}
                  >
                    <IconBuildingHospital size={15} />
                    <span>হাসপাতাল অ্যাম্বুলেন্স</span>
                    <span className="ambulance-pill-count">{toBn(hospitalCount)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSourceFilter('community')}
                    className={`ambulance-source-filter-pill ${sourceFilter === 'community' ? 'active' : ''}`}
                  >
                    <IconAmbulance size={15} />
                    <span>স্বতন্ত্র / অন-কল অ্যাম্বুলেন্স</span>
                    <span className="ambulance-pill-count">{toBn(communityCount)}</span>
                  </button>
                </div>
              </div>

              <Row className="g-3">
                <Col md={4}>
                  <label className="ambulance-filter-label">বিভাগ</label>
                  <Form.Select
                    value={divisionId}
                    onChange={(e) => setDivisionId(e.target.value)}
                    className="ambulance-filter-select"
                  >
                    <option value="">সকল বিভাগ</option>
                    {divisions.map(d => (
                      <option key={d.id} value={d.id}>{d.bangla_name || d.name}</option>
                    ))}
                  </Form.Select>
                </Col>

                <Col md={4}>
                  <label className="ambulance-filter-label">জেলা</label>
                  <Form.Select
                    value={districtId}
                    onChange={(e) => setDistrictId(e.target.value)}
                    disabled={!divisionId}
                    className="ambulance-filter-select"
                  >
                    <option value="">সকল জেলা</option>
                    {districts.map(d => (
                      <option key={d.id} value={d.id}>{d.bangla_name || d.name}</option>
                    ))}
                  </Form.Select>
                </Col>

                <Col md={4}>
                  <label className="ambulance-filter-label">উপজেলা / থানা</label>
                  <Form.Select
                    value={upazilaId}
                    onChange={(e) => setUpazilaId(e.target.value)}
                    disabled={!districtId}
                    className="ambulance-filter-select"
                  >
                    <option value="">সকল উপজেলা</option>
                    {upazilas.map(u => (
                      <option key={u.id} value={u.id}>{u.bangla_name || u.name}</option>
                    ))}
                  </Form.Select>
                </Col>
              </Row>
            </div>
          )}
        </div>

        {/* ── RESULTS HEADER ── */}
        <div style={{ marginBottom: 16 }}>
          <div style={{
            fontSize: 'clamp(13px, 3.5vw, 15px)',
            fontWeight: 700,
            color: '#334155',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            {sourceFilter === 'all' ? (
              <>মোট <span style={{ color: '#DC2626', fontWeight: 900 }}>{toBn(pagination.total)}</span> টি জরুরি অ্যাম্বুলেন্স সেবা পাওয়া গেছে<span className="d-none d-sm-inline"> (হাসপাতাল ও স্বতন্ত্র)</span></>
            ) : sourceFilter === 'hospital' ? (
              <>মোট <span style={{ color: '#DC2626', fontWeight: 900 }}>{toBn(pagination.total)}</span> টি হাসপাতাল অ্যাম্বুলেন্স<span className="d-none d-sm-inline"> সেবা রয়েছে</span></>
            ) : (
              <>মোট <span style={{ color: '#DC2626', fontWeight: 900 }}>{toBn(pagination.total)}</span> টি স্বতন্ত্র অ্যাম্বুলেন্স<span className="d-none d-sm-inline"> সেবা রয়েছে</span></>
            )}
          </div>
        </div>

        {/* ── AMBULANCE CARDS (With High-Performance Shimmer Skeleton) ── */}
        {loading ? (
          <AmbulanceSkeletonGrid count={6} />
        ) : ambulances.length === 0 ? (
          <div style={{
            background: '#FFFFFF',
            borderRadius: 20,
            padding: '50px 24px',
            textAlign: 'center',
            border: '1px dashed #CBD5E1'
          }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#FEF2F2', color: '#DC2626', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
              <IconAmbulance size={32} />
            </div>
            <h4 style={{ fontWeight: 800, color: '#1E293B', marginBottom: 8 }}>কোনো অ্যাম্বুলেন্স পাওয়া যায়নি</h4>
            <p style={{ color: '#64748B', fontSize: 14, maxWidth: 440, margin: '0 auto 20px' }}>
              {sourceFilter === 'all'
                ? 'আপনার অনুসন্ধানকৃত এলাকায় বর্তমানে কোনো জরুরি অ্যাম্বুলেন্স পাওয়া যায়নি। এলাকা পরিবর্তন করে বা ফিল্টার রিসেট করে চেষ্টা করুন।'
                : sourceFilter === 'hospital'
                  ? 'আপনার অনুসন্ধানকৃত এলাকায় বর্তমানে কোনো হাসপাতালের নিজস্ব অ্যাম্বুলেন্স তালিকাভুক্ত নেই। এলাকা পরিবর্তন করে চেষ্টা করুন।'
                  : 'আপনার অনুসন্ধানকৃত এলাকায় বর্তমানে কোনো অনুমোদিত স্বতন্ত্র অ্যাম্বুলেন্স পাওয়া যায়নি। এলাকা পরিবর্তন করে চেষ্টা করুন।'
              }
            </p>
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                style={{
                  background: '#DC2626',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '9px 20px',
                  borderRadius: 10,
                  fontWeight: 700,
                  fontSize: 13.5
                }}
              >
                ফিল্টার রিসেট করুন
              </button>
            )}
          </div>
        ) : (
          <Row className="g-4">
            {ambulances.map(item => {
              const isHospital = item._source !== 'community' && !item.service_name

              if (isHospital) {
                const hospital = item
                const locationParts = [
                  hospital.upazila?.bangla_name || hospital.upazila?.name_bn || hospital.upazila?.name,
                  hospital.district?.bangla_name || hospital.district?.name_bn || hospital.district?.name,
                ].filter(Boolean).join(', ')

                const hotlineNum = hospital.ambulance_number || hospital.ambulance_phone || hospital.phone

                return (
                  <Col key={`hosp-${hospital.id}`} lg={4} md={6}>
                    <div className="ambulance-card">
                      <div>
                        {/* Hospital Identity Row (Clean & Direct) */}
                        <Link
                          to={getHospitalUrl(hospital)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            textDecoration: 'none',
                            color: 'inherit'
                          }}
                          title="হাসপাতালের প্রোফাইল দেখুন"
                        >
                          <div className="ambulance-card-avatar">
                            {hospital.logo_url ? (
                              <img src={hospital.logo_url} alt={hospital.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              <IconBuildingHospital size={24} stroke={1.8} />
                            )}
                          </div>

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                              <h3 style={{
                                fontSize: 16.5,
                                fontWeight: 800,
                                color: '#0F172A',
                                margin: 0,
                                lineHeight: 1.3,
                                fontFamily: "'Hind Siliguri', sans-serif",
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap'
                              }}
                              title={hospital.name_bn || hospital.name}
                              >
                                {hospital.name_bn || hospital.name}
                              </h3>
                              <span
                                style={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: '50%',
                                  background: '#10B981',
                                  display: 'inline-block',
                                  flexShrink: 0
                                }}
                                title="সচল প্রতিষ্ঠান"
                              />
                            </div>

                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              marginTop: 4,
                              flexWrap: 'wrap'
                            }}>
                              <span className="ambulance-source-badge hospital">
                                <IconBuildingHospital size={12} stroke={2} /> হাসপাতাল সার্ভিস
                              </span>
                              <span style={{
                                fontSize: 12,
                                fontWeight: 600,
                                color: '#64748B'
                              }}>
                                {hospital.hospital_type ? (hospital.hospital_type.toLowerCase() === 'private' ? 'বেসরকারি হাসপাতাল' : hospital.hospital_type.toLowerCase() === 'government' ? 'সরকারি হাসপাতাল' : hospital.hospital_type) : 'সাধারণ হাসপাতাল'}
                              </span>
                            </div>
                          </div>
                        </Link>

                        {/* Clean Ambulance Hotline Row */}
                        {hotlineNum && (
                          <div className="ambulance-hotline-row">
                            <div>
                              <div className="ambulance-hotline-label">
                                জরুরি অ্যাম্বুলেন্স হটলাইন:
                              </div>
                              <div className="ambulance-hotline-number">
                                {hotlineNum}
                              </div>
                            </div>
                            <IconAmbulance size={22} color="#DC2626" stroke={2} style={{ opacity: 0.85 }} />
                          </div>
                        )}

                        {/* Simple Location Text */}
                        <div className="ambulance-location-row">
                          <IconMapPin size={15} style={{ flexShrink: 0, color: '#DC2626' }} />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {hospital.address ? `${hospital.address}, ` : ''}
                            <strong style={{ color: '#1E293B' }}>{locationParts || 'বাংলাদেশ'}</strong>
                          </span>
                        </div>
                      </div>

                      {/* Bottom Action Buttons Row */}
                      <div style={{ paddingTop: 12, borderTop: '1px solid #F1F5F9' }}>
                        <div style={{ display: 'flex', gap: 8 }}>
                          {hotlineNum && (
                            <a
                              href={`tel:${hotlineNum}`}
                              className="ambulance-call-btn-primary"
                              title="সরাসরি অ্যাম্বুলেন্সে কল করুন"
                            >
                              <IconPhone size={16} stroke={2.4} />
                              <span>অ্যাম্বুলেন্সে কল দিন</span>
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => openReceptionModal(hospital)}
                            className="ambulance-reception-btn"
                            title="হাসপাতালের তথ্য ও রিসেপশন"
                          >
                            <IconBuildingHospital size={15} stroke={2} />
                            <span>রিসেপশন</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </Col>
                )
              }

              // Community / Independent Ambulance Card
              const amb = item
              const locationParts = [
                amb.upazila?.bangla_name || amb.upazila?.name_bn || amb.upazila?.name,
                amb.district?.bangla_name || amb.district?.name_bn || amb.district?.name,
              ].filter(Boolean).join(', ')

              return (
                <Col key={`comm-${amb.id}`} lg={4} md={6}>
                  <div className="ambulance-card">
                    <div>
                      {/* Community Ambulance Identity Row */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div className="ambulance-card-avatar" style={{ background: '#FEF2F2', borderColor: '#FECACA', color: '#DC2626' }}>
                          <IconAmbulance size={24} stroke={1.8} />
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                            <h3 style={{
                              fontSize: 16.5,
                              fontWeight: 800,
                              color: '#0F172A',
                              margin: 0,
                              lineHeight: 1.3,
                              fontFamily: "'Hind Siliguri', sans-serif",
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                            title={amb.service_name}
                            >
                              {amb.service_name}
                            </h3>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3,
                                fontSize: 11,
                                fontWeight: 700,
                                color: '#059669',
                                background: '#ECFDF5',
                                border: '1px solid #A7F3D0',
                                padding: '2px 7px',
                                borderRadius: 12,
                                flexShrink: 0
                              }}
                              title="কর্তৃপক্ষ কর্তৃক অনুমোদিত"
                            >
                              <IconCircleCheck size={12} stroke={2.5} /> অনুমোদিত
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                            <span className="ambulance-source-badge community">
                              <IconAmbulance size={12} stroke={2} /> স্বতন্ত্র অ্যাম্বুলেন্স
                            </span>
                            <span style={{
                              fontSize: 11.5,
                              fontWeight: 700,
                              color: AMBULANCE_TYPES[amb.ambulance_type]?.color || '#0284c7',
                              background: AMBULANCE_TYPES[amb.ambulance_type]?.bg || '#E0F2FE',
                              padding: '2px 8px',
                              borderRadius: 6
                            }}>
                              {AMBULANCE_TYPES[amb.ambulance_type]?.label || 'জরুরি অ্যাম্বুলেন্স'}
                            </span>
                            {amb.contact_person && (
                              <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                • প্রতিনিধি: {amb.contact_person}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Clean Ambulance Hotline Row */}
                      {amb.phone && (
                        <div className="ambulance-hotline-row">
                          <div>
                            <div className="ambulance-hotline-label">
                              জরুরি অ্যাম্বুলেন্স হটলাইন:
                            </div>
                            <div className="ambulance-hotline-number">
                              {amb.phone}
                            </div>
                          </div>
                          <IconAmbulance size={22} color="#DC2626" stroke={2} style={{ opacity: 0.85 }} />
                        </div>
                      )}

                      {/* Simple Location Text */}
                      <div className="ambulance-location-row">
                        <IconMapPin size={15} style={{ flexShrink: 0, color: '#DC2626' }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={amb.stand_address || locationParts}>
                          {amb.stand_address ? `${amb.stand_address}, ` : ''}
                          <strong style={{ color: '#1E293B' }}>{locationParts || 'বাংলাদেশ'}</strong>
                        </span>
                      </div>

                      {/* Features Badges */}
                      {Array.isArray(amb.features) && amb.features.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '8px 0 4px' }}>
                          {amb.features.map(f => (
                            <span key={f} style={{
                              fontSize: 11,
                              fontWeight: 600,
                              color: '#475569',
                              background: '#F1F5F9',
                              border: '1px solid #E2E8F0',
                              padding: '2px 8px',
                              borderRadius: 12
                            }}>
                              {FEATURE_MAP[f] || f}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Bottom Action Buttons Row */}
                    <div style={{ paddingTop: 12, borderTop: '1px solid #F1F5F9' }}>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {amb.phone && (
                          <a
                            href={`tel:${amb.phone}`}
                            className="ambulance-call-btn-primary"
                            style={{ flex: 1, textDecoration: 'none' }}
                            title="সরাসরি অ্যাম্বুলেন্সে কল করুন"
                          >
                            <IconPhone size={16} stroke={2.4} />
                            <span>অ্যাম্বুলেন্সে কল দিন</span>
                          </a>
                        )}

                        {amb.alt_phone && (
                          <button
                            type="button"
                            onClick={() => {
                              setAltPhoneModal(amb)
                              setAltPhoneTab('alt')
                              setCopiedAltPhone(false)
                            }}
                            className="ambulance-reception-btn"
                            title="বিকল্প নম্বর দেখুন"
                          >
                            <IconPhone size={15} stroke={2} />
                            <span>বিকল্প নম্বর</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </Col>
              )
            })}
          </Row>
        )}

        {/* ── PAGINATION CONTROLS (Matching Pharmacy & Blood Page High-End Standard) ── */}
        {!loading && pagination.last_page > 1 ? (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            marginTop: 32,
            padding: '12px 18px',
            background: '#FFFFFF',
            borderRadius: 16,
            border: '1.5px solid #E2E8F0',
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
          }}>
            {/* Left: Bengali page info */}
            <div style={{ fontSize: 13, color: '#64748B', fontWeight: 600 }}>
              পৃষ্ঠা <strong style={{ color: '#0F172A' }}>{toBn(pagination.current_page)}</strong> / <strong style={{ color: '#0F172A' }}>{toBn(pagination.last_page)}</strong>
              <span style={{ margin: '0 6px', color: '#CBD5E1' }}>•</span>
              মোট <strong style={{ color: '#DC2626' }}>{toBn(pagination.total)}</strong> টি
            </div>

            {/* Right: Modern Page Navigation Controls */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                disabled={pagination.current_page <= 1}
                onClick={() => {
                  fetchAmbulances(pagination.current_page - 1, sourceFilter)
                  window.scrollTo({ top: 300, behavior: 'smooth' })
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: '1.5px solid #E2E8F0',
                  background: pagination.current_page <= 1 ? '#F8FAFC' : '#FFFFFF',
                  color: pagination.current_page <= 1 ? '#94A3B8' : '#334155',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: pagination.current_page <= 1 ? 'not-allowed' : 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <IconChevronLeft size={16} />
                <span className="d-none d-sm-inline">পূর্ববর্তী</span>
              </button>

              {Array.from({ length: pagination.last_page }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  type="button"
                  onClick={() => {
                    fetchAmbulances(page, sourceFilter)
                    window.scrollTo({ top: 300, behavior: 'smooth' })
                  }}
                  style={{
                    minWidth: 34,
                    height: 34,
                    padding: '0 8px',
                    borderRadius: 8,
                    border: `1.5px solid ${pagination.current_page === page ? '#DC2626' : '#E2E8F0'}`,
                    background: pagination.current_page === page ? '#DC2626' : '#FFFFFF',
                    color: pagination.current_page === page ? '#FFFFFF' : '#334155',
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: 'pointer',
                    boxShadow: pagination.current_page === page ? '0 2px 6px rgba(220, 38, 38, 0.25)' : 'none',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {toBn(page)}
                </button>
              ))}

              <button
                type="button"
                disabled={pagination.current_page >= pagination.last_page}
                onClick={() => {
                  fetchAmbulances(pagination.current_page + 1, sourceFilter)
                  window.scrollTo({ top: 300, behavior: 'smooth' })
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: '1.5px solid #E2E8F0',
                  background: pagination.current_page >= pagination.last_page ? '#F8FAFC' : '#FFFFFF',
                  color: pagination.current_page >= pagination.last_page ? '#94A3B8' : '#334155',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: pagination.current_page >= pagination.last_page ? 'not-allowed' : 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <span className="d-none d-sm-inline">পরবর্তী</span>
                <IconChevronRight size={16} />
              </button>
            </div>
          </div>
        ) : !loading && pagination.total > 0 ? (
          <div style={{
            textAlign: 'center',
            marginTop: 28,
            padding: '12px 20px',
            color: '#64748B',
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            background: '#FFFFFF',
            borderRadius: 14,
            border: '1px solid #E2E8F0',
            boxShadow: '0 1px 4px rgba(0,0,0,0.02)',
            width: 'fit-content',
            margin: '28px auto 0'
          }}>
            <IconChecks size={16} color="#DC2626" />
            <span>সকল {sourceFilter === 'all' ? 'জরুরি' : sourceFilter === 'hospital' ? 'হাসপাতাল' : 'অনুমোদিত স্বতন্ত্র'} অ্যাম্বুলেন্স প্রদর্শিত হয়েছে ({toBn(pagination.total)} টি)</span>
          </div>
        ) : null}

      {/* ── COMPACT DYNAMIC RECEPTION MODAL ── */}
      <Modal
        show={showReceptionModal}
        onHide={closeReceptionModal}
        centered
        className="reception-modal-wrap"
        dialogClassName="reception-modal-dialog"
        contentClassName="reception-modal-content"
      >
        {selectedHospital && (() => {
          const hosp = selectedHospital
          const profile = hospitalProfile

          // Prioritize Hot Number (Hotline) over registration phone
          const hotNumber = profile?.hotline || hosp.hotline || profile?.emergency_phone || hosp.emergency_phone || profile?.phone || hosp.phone
          const ambulanceContact = profile?.ambulance_number || hosp.ambulance_number || hosp.ambulance_phone

          const locString = [
            profile?.upazila?.bangla_name || hosp.upazila?.bangla_name || hosp.upazila?.name_bn || hosp.upazila?.name,
            profile?.district?.bangla_name || hosp.district?.bangla_name || hosp.district?.name_bn || hosp.district?.name,
          ].filter(Boolean).join(', ')

          // Dynamic Capacity & Stats (From Image 2 fields)
          const resDocs = Number(profile?.reserved_doctor_number) || 0
          const visDocs = Number(profile?.visited_doctor_number) || 0
          const docCount = (resDocs + visDocs) > 0 ? (resDocs + visDocs) : (Number(profile?.doctors_count) || 0)

          const nurseCount = Number(profile?.nurse_number) || 0
          const icuBeds = Number(profile?.ICU_number) || (Number(profile?.icu_beds) || 0)
          const ccuBeds = Number(profile?.CCU_number) || (Number(profile?.ccu_beds) || 0)
          const hduBeds = Number(profile?.HDU_number) || (Number(profile?.hdu_beds) || 0)
          const cabins = Number(profile?.Cabin_number) || (Number(profile?.cabin_count) || 0)
          const totalBeds = (icuBeds + ccuBeds + hduBeds + cabins) > 0 ? (icuBeds + ccuBeds + hduBeds + cabins) : (Number(profile?.bed_count) || 0)

          return (
            <div style={{ background: '#FFFFFF', borderRadius: 18, overflow: 'hidden' }}>
              {/* Slim & Balanced Header */}
              <div style={{
                background: '#FFFFFF',
                padding: '14px 16px',
                borderBottom: '1px solid #F1F5F9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                  <div style={{
                    width: 40,
                    height: 40,
                    borderRadius: 11,
                    background: '#FEF2F2',
                    border: '1.5px solid #FECACA',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#DC2626',
                    flexShrink: 0,
                    overflow: 'hidden'
                  }}>
                    {hosp.logo_url ? (
                      <img src={hosp.logo_url} alt={hosp.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <IconBuildingHospital size={22} stroke={1.8} />
                    )}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <h4 style={{
                      margin: 0,
                      fontSize: 15.5,
                      fontWeight: 800,
                      color: '#0F172A',
                      lineHeight: 1.25,
                      fontFamily: "'Hind Siliguri', sans-serif",
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {profile?.name_bn || hosp.name_bn || profile?.name || hosp.name}
                    </h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 3, minWidth: 0 }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                        color: '#64748B',
                        fontSize: 12,
                        fontWeight: 600,
                        minWidth: 0,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        <IconMapPin size={13} color="#DC2626" style={{ flexShrink: 0 }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {locString || hosp.address || 'বাংলাদেশ'}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeReceptionModal}
                  style={{
                    background: '#F1F5F9',
                    border: 'none',
                    borderRadius: '50%',
                    width: 30,
                    height: 30,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#64748B',
                    cursor: 'pointer',
                    flexShrink: 0,
                    transition: 'all 0.2s ease'
                  }}
                  title="বন্ধ করুন"
                >
                  <IconX size={15} />
                </button>
              </div>

              {/* Body */}
              <div className="reception-modal-body">
                {loadingProfile && (
                  <div style={{ textAlign: 'center', padding: '2px 0 8px' }}>
                    <Spinner animation="border" size="sm" style={{ color: '#059669', width: 14, height: 14 }} />
                    <span style={{ fontSize: 11.5, color: '#64748B', marginLeft: 6, fontWeight: 600 }}>
                      বিস্তারিত তথ্য লোড হচ্ছে...
                    </span>
                  </div>
                )}

                {/* 1. Reception Hotline Card (Slim, zero collision) */}
                {hotNumber && (
                  <div style={{
                    background: 'linear-gradient(135deg, #ECFDF5 0%, #F0FDF4 100%)',
                    border: '1px solid #A7F3D0',
                    borderRadius: 12,
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    marginBottom: 10
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0, flex: 1 }}>
                      <div style={{
                        width: 34,
                        height: 34,
                        borderRadius: 9,
                        background: '#059669',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        <IconPhone size={17} stroke={2.4} />
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          color: '#047857',
                          lineHeight: 1.2,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          হটলাইন (রিসেপশন)
                        </div>
                        <div style={{
                          fontSize: 'clamp(14.5px, 4vw, 17px)',
                          fontWeight: 900,
                          color: '#064E3B',
                          letterSpacing: '0.01em',
                          lineHeight: 1.25,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {hotNumber}
                        </div>
                      </div>
                    </div>
                    <a
                      href={`tel:${hotNumber}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 36,
                        height: 36,
                        background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                        color: '#FFFFFF',
                        borderRadius: 10,
                        textDecoration: 'none',
                        boxShadow: '0 3px 8px rgba(5, 150, 105, 0.25)',
                        flexShrink: 0
                      }}
                      title="রিসেপশনে কল দিন"
                      aria-label="রিসেপশনে কল দিন"
                    >
                      <IconPhone size={17} stroke={2.4} />
                    </a>
                  </div>
                )}

                {/* 2. Ambulance Hotline Card (Slim, zero collision) */}
                {ambulanceContact && (
                  <div style={{
                    background: 'linear-gradient(135deg, #FEF2F2 0%, #FFF1F2 100%)',
                    border: '1px solid #FECACA',
                    borderRadius: 12,
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    marginBottom: 12
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0, flex: 1 }}>
                      <div style={{
                        width: 34,
                        height: 34,
                        borderRadius: 9,
                        background: '#DC2626',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        <IconAmbulance size={17} stroke={2.2} />
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          color: '#991B1B',
                          lineHeight: 1.2,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          জরুরি অ্যাম্বুলেন্স হটলাইন
                        </div>
                        <div style={{
                          fontSize: 'clamp(14.5px, 4vw, 17px)',
                          fontWeight: 900,
                          color: '#B91C1C',
                          letterSpacing: '0.01em',
                          lineHeight: 1.25,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {ambulanceContact}
                        </div>
                      </div>
                    </div>
                    <a
                      href={`tel:${ambulanceContact}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 36,
                        height: 36,
                        background: 'linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)',
                        color: '#FFFFFF',
                        borderRadius: 10,
                        textDecoration: 'none',
                        boxShadow: '0 3px 8px rgba(220, 38, 38, 0.25)',
                        flexShrink: 0
                      }}
                      title="অ্যাম্বুলেন্সে কল দিন"
                      aria-label="অ্যাম্বুলেন্সে কল দিন"
                    >
                      <IconPhone size={17} stroke={2.4} />
                    </a>
                  </div>
                )}

                {/* 3. Slim Facility Capacity & Stats Grid */}
                <div style={{ marginBottom: 12 }}>
                  <div style={{
                    fontSize: 12,
                    fontWeight: 800,
                    color: '#334155',
                    marginBottom: 8,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5
                  }}>
                    <IconActivity size={14} color="#2563EB" />
                    <span>হাসপাতালের সক্ষমতা ও সুবিধা</span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                    {/* ICU Beds */}
                    <div style={{
                      background: '#FEF2F2',
                      border: '1px solid #FECACA',
                      borderRadius: 10,
                      padding: '8px 10px'
                    }}>
                      <div style={{ fontSize: 11, color: '#991B1B', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                        <span>🏥</span>
                        <span>আইসিইউ বেড</span>
                      </div>
                      <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0F172A', lineHeight: 1.3 }}>
                        {icuBeds > 0 ? `${toBn(icuBeds)} টি বেড` : 'জরুরি সুবিধা প্রস্তুত'}
                      </div>
                      {ccuBeds > 0 && (
                        <div style={{ fontSize: 10.5, color: '#DC2626', fontWeight: 700 }}>
                          সিসিইউ: {toBn(ccuBeds)} টি
                        </div>
                      )}
                    </div>

                    {/* Cabins / Beds */}
                    <div style={{
                      background: '#EFF6FF',
                      border: '1px solid #BFDBFE',
                      borderRadius: 10,
                      padding: '8px 10px'
                    }}>
                      <div style={{ fontSize: 11, color: '#1E40AF', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                        <span>🏠</span>
                        <span>কেবিন ও বেড</span>
                      </div>
                      <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0F172A', lineHeight: 1.3 }}>
                        {cabins > 0 ? `${toBn(cabins)} টি কেবিন` : (totalBeds > 0 ? `${toBn(totalBeds)} টি বেড` : 'ইনডোর বেড সুবিধা')}
                      </div>
                      {hduBeds > 0 && (
                        <div style={{ fontSize: 10.5, color: '#1D4ED8', fontWeight: 700 }}>
                          এইচডিইউ: {toBn(hduBeds)} টি
                        </div>
                      )}
                    </div>

                    {/* Doctors */}
                    <div style={{
                      background: '#ECFDF5',
                      border: '1px solid #A7F3D0',
                      borderRadius: 10,
                      padding: '8px 10px'
                    }}>
                      <div style={{ fontSize: 11, color: '#065F46', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                        <span>👨‍⚕️</span>
                        <span>চিকিৎসক ও নার্স</span>
                      </div>
                      <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0F172A', lineHeight: 1.3 }}>
                        {docCount > 0 ? `${toBn(docCount)} জন ডাক্তার` : 'অন-কল চিকিৎসক'}
                      </div>
                      {nurseCount > 0 && (
                        <div style={{ fontSize: 10.5, color: '#047857', fontWeight: 700 }}>
                          নার্স: {toBn(nurseCount)} জন
                        </div>
                      )}
                    </div>

                    {/* Emergency */}
                    <div style={{
                      background: '#FFFBEB',
                      border: '1px solid #FDE68A',
                      borderRadius: 10,
                      padding: '8px 10px'
                    }}>
                      <div style={{ fontSize: 11, color: '#92400E', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                        <span>⚡</span>
                        <span>জরুরি চিকিৎসা</span>
                      </div>
                      <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0F172A', lineHeight: 1.3 }}>
                        ২৪/৭ ইমার্জেন্সি
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. View Full Profile Link Button (Single Row) */}
                <Link
                  to={getHospitalUrl(profile || hosp)}
                  onClick={closeReceptionModal}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    width: '100%',
                    background: '#F8FAFC',
                    border: '1.5px solid #CBD5E1',
                    color: '#1E293B',
                    padding: '9px 14px',
                    borderRadius: 11,
                    fontSize: 12.5,
                    fontWeight: 800,
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.2s ease',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#F1F5F9';
                    e.currentTarget.style.borderColor = '#94A3B8';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#F8FAFC';
                    e.currentTarget.style.borderColor = '#CBD5E1';
                  }}
                >
                  <IconBuildingHospital size={15} stroke={2} color="#059669" style={{ flexShrink: 0 }} />
                  <span>হাসপাতালের পূর্ণাঙ্গ প্রোফাইল দেখুন</span>
                  <IconArrowRight size={14} style={{ flexShrink: 0 }} />
                </Link>
              </div>
            </div>
          )
        })()}
      </Modal>

      {/* ── COMPACT CENTER POP-UP FOR ALTERNATE PHONE NUMBER ── */}
      <Modal
        show={Boolean(altPhoneModal)}
        onHide={() => setAltPhoneModal(null)}
        centered
        size="sm"
      >
        {altPhoneModal && (() => {
          const hasMainPhone = Boolean(altPhoneModal.phone)
          const isMain = hasMainPhone && altPhoneTab === 'main'
          const activeNumber = isMain ? altPhoneModal.phone : altPhoneModal.alt_phone
          const activeLabel = isMain ? 'জরুরি হটলাইন (মূল নম্বর)' : 'বিকল্প মোবাইল নম্বর'

          return (
            <div style={{
              padding: '20px',
              borderRadius: 16,
              background: '#FFFFFF',
              fontFamily: "'Hind Siliguri', sans-serif",
              position: 'relative'
            }}>
              <button
                type="button"
                onClick={() => setAltPhoneModal(null)}
                aria-label="বন্ধ করুন"
                style={{
                  position: 'absolute',
                  top: 12,
                  right: 12,
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  border: 'none',
                  background: '#F1F5F9',
                  color: '#64748B',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <IconX size={15} />
              </button>

              <div style={{ textAlign: 'center', marginBottom: 12 }}>
                <div style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: '#FEF2F2',
                  color: '#DC2626',
                  border: '1px solid #FECACA',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 8
                }}>
                  <IconPhone size={22} />
                </div>
                <h6 style={{ fontWeight: 800, color: '#0F172A', fontSize: 15.5, margin: '0 0 2px 0' }}>
                  {altPhoneModal.service_name}
                </h6>
                <div style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>
                  জরুরি যোগাযোগ নম্বর
                  {altPhoneModal.contact_person ? ` • ${altPhoneModal.contact_person}` : ''}
                </div>
              </div>

              {/* Compact Sliding / Moving Toggle Switch (বিকল্প নম্বর ⇄ মূল নম্বর) */}
              {hasMainPhone && (
                <div style={{
                  position: 'relative',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  background: '#F1F5F9',
                  borderRadius: 999,
                  padding: 3,
                  marginBottom: 12,
                  border: '1px solid #E2E8F0'
                }}>
                  {/* Moving Pill Highlight */}
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      top: 3,
                      bottom: 3,
                      left: 3,
                      width: 'calc(50% - 3px)',
                      borderRadius: 999,
                      background: 'linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)',
                      boxShadow: '0 2px 8px rgba(220, 38, 38, 0.28)',
                      transform: isMain ? 'translateX(100%)' : 'translateX(0%)',
                      transition: 'transform 0.26s cubic-bezier(0.22, 1, 0.36, 1)',
                      pointerEvents: 'none'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setAltPhoneTab('alt')
                      setCopiedAltPhone(false)
                    }}
                    style={{
                      position: 'relative',
                      zIndex: 1,
                      border: 'none',
                      background: 'transparent',
                      padding: '6px 8px',
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 800,
                      color: !isMain ? '#FFFFFF' : '#475569',
                      cursor: 'pointer',
                      transition: 'color 0.2s ease'
                    }}
                  >
                    বিকল্প নম্বর
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAltPhoneTab('main')
                      setCopiedAltPhone(false)
                    }}
                    style={{
                      position: 'relative',
                      zIndex: 1,
                      border: 'none',
                      background: 'transparent',
                      padding: '6px 8px',
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 800,
                      color: isMain ? '#FFFFFF' : '#475569',
                      cursor: 'pointer',
                      transition: 'color 0.2s ease'
                    }}
                  >
                    মূল নম্বর
                  </button>
                </div>
              )}

              <div style={{
                background: '#FEF2F2',
                border: '1.5px solid #FECACA',
                borderRadius: 12,
                padding: '12px 14px',
                textAlign: 'center',
                marginBottom: 14,
                transition: 'all 0.2s ease'
              }}>
                <div style={{ fontSize: 11, color: '#991B1B', fontWeight: 700, marginBottom: 2 }}>
                  {activeLabel}
                </div>
                <div style={{
                  fontSize: 21,
                  fontWeight: 900,
                  color: '#B91C1C',
                  letterSpacing: '0.03em'
                }}>
                  {activeNumber}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => handleCopyAltPhone(activeNumber)}
                  style={{
                    flex: 1,
                    height: 38,
                    borderRadius: 10,
                    border: copiedAltPhone ? '1.5px solid #10B981' : '1.5px solid #CBD5E1',
                    background: copiedAltPhone ? '#ECFDF5' : '#FFFFFF',
                    color: copiedAltPhone ? '#059669' : '#334155',
                    fontSize: 12.5,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    cursor: 'pointer'
                  }}
                >
                  {copiedAltPhone ? <IconCheck size={15} /> : <IconCopy size={15} />}
                  <span>{copiedAltPhone ? 'কপি হয়েছে' : 'কপি করুন'}</span>
                </button>

                <a
                  href={`tel:${activeNumber}`}
                  style={{
                    flex: 1,
                    height: 38,
                    borderRadius: 10,
                    border: 'none',
                    background: 'linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)',
                    color: '#FFFFFF',
                    fontSize: 12.5,
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    textDecoration: 'none',
                    boxShadow: '0 4px 10px rgba(220, 38, 38, 0.24)'
                  }}
                >
                  <IconPhone size={15} />
                  <span>কল করুন</span>
                </a>
              </div>
            </div>
          )
        })()}
      </Modal>

      {/* ── AUTH PROMPT CENTER POP-UP MODAL FOR AMBULANCE ── */}
      <AuthPromptModal
        show={showAuthModal}
        onHide={() => setShowAuthModal(false)}
        targetUrl="/ambulance-register"
        type="ambulance"
      />
      </Container>
    </div>
  )
}
