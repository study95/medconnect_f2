import { useState, useMemo, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Container, Row, Col, Nav } from 'react-bootstrap'
import { useAuth } from '../context/AuthContext'
import { useTranslation } from 'react-i18next'
import { DoctorDetailSkeleton } from '../components/common/Skeletons'
import DoctorCard from '../components/common/DoctorCard'
import useDoctorDetail from '../hooks/useDoctorDetail'
import useDoctorRelated from '../hooks/useDoctorRelated'
import { useFavorites } from '../context/FavoritesContext'
import useShare from '../hooks/useShare'
import useTabSwipe from '../hooks/useTabSwipe'
import ShareModal from '../components/common/ShareModal'

import ErrorBoundary from '../components/common/ErrorBoundary'
import { useQuery } from '@tanstack/react-query'
import { getAppointments } from '../api/appointmentApi'
import { ReviewList, ReviewReplyModal, ReviewReportModal, ReviewFormModal } from '../components/reviews'
import { useDeleteReview, useDoctorReviews, DEFAULT_PUBLIC_REVIEW_PARAMS } from '../features/reviews/useReviews'
import { getReviewErrorMessage, calculateRatingSummary } from '../features/reviews/mappers'
import { useDialog } from '../hooks/useDialog'
import { DIALOG_MESSAGES, DIALOG_BUTTONS } from '../utils/dialogMessages'
import SeoHead from '../components/common/SeoHead'
import NotFoundEntityState from '../components/common/NotFoundEntityState'
import { buildPhysicianSchema } from '../utils/schemaBuilder'
import { translateMetadata } from '../utils/translationUtils'
import { getMediaUrl, DEFAULT_DOCTOR_AVATAR } from '../utils/mediaUtils'
import OptimizedImage from '../components/common/OptimizedImage'
import VerifiedBadge from '../components/common/VerifiedBadge'
import TelemedicineBadgeButton from '../components/common/TelemedicineBadgeButton'
import useUserLocation from '../hooks/useUserLocation'
import { calculateDistance, formatDistance, getGoogleMapsDirectionsUrl } from '../utils/geoUtils'
import { addRecentlyViewedDoctor } from '../utils/recentlyViewedDoctors'
import { 
  IconHeart, IconShare, IconMapPin, IconClock, 
  IconBriefcase, IconStar, 
  IconSchool, IconUsers, IconCheck, IconChevronRight,
  IconCalendarEvent, IconSparkles, 
  IconBuildingHospital, IconShieldCheck, IconUser, IconArrowLeft,
  IconNavigation, IconCurrentLocation, IconLoader2
} from '@tabler/icons-react'

const DEMO_AVATAR = DEFAULT_DOCTOR_AVATAR

const enToBn = {'0':'০','1':'১','2':'২','3':'৩','4':'৪','5':'৫','6':'৬','7':'৭','8':'৮','9':'৯'};
const toBnNum = (str) => (str !== null && str !== undefined && str !== '') ? String(str).replace(/\d/g, d => enToBn[d]) : '';

function DoctorDetailPageContent() {
  const { district, upazila, slug, id } = useParams()
  const navigate = useNavigate()
  const handleBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1)
    } else {
      const savedQuery = sessionStorage.getItem('doctors_filter_query')
      navigate(savedQuery ? `/doctors?${savedQuery}` : '/doctors')
    }
  }
  const { t, i18n } = useTranslation()
  const language = i18n?.language || 'bn'
  const { user, isLoggedIn } = useAuth() || {}

  const { location: userLocation, loading: locationLoading, requestLocation, hasLocation } = useUserLocation()

  const { doctor, chambers, groupedChambers: rawGroupedChambers, loading, isBackgroundFetching, error, refetch } = useDoctorDetail({ district, upazila, slug, id })
  const doctorIdentifier = doctor?.slug || slug || doctor?.public_id || doctor?.id || id
  const { relatedDoctors, totalCount: relatedTotalCount, loading: loadingRelated } = useDoctorRelated(doctorIdentifier)
  const [showAllRelated, setShowAllRelated] = useState(false)
  const favoritesContext = useFavorites() || {}
  const isDoctorFavorite = favoritesContext.isDoctorFavorite || (() => false)
  const toggleFavoriteDoctor = favoritesContext.toggleFavoriteDoctor || (() => {})

  const shareContext = useShare() || {}
  const triggerShare = shareContext.triggerShare || (() => {})
  const shareModalOpen = shareContext.shareModalOpen || false
  const shareData = shareContext.shareData || null
  const closeShareModal = shareContext.closeShareModal || (() => {})

  // Active tab state: 'about', 'chamber', 'experience', 'reviews'
  const [activeTab, setActiveTab] = useState('about')
  const [tabAnimDir, setTabAnimDir] = useState('')
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 992 : false
  )
  const [isMobileHeaderScrolled, setIsMobileHeaderScrolled] = useState(false)

  const mobileTabKeys = useMemo(() => ['about', 'chamber', 'reviews'], [])

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 992
      setIsMobileViewport(mobile)
      if (mobile) {
        setActiveTab((prev) => (prev === 'experience' ? 'about' : prev))
      }
    }
    window.addEventListener('resize', handleResize, { passive: true })
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    let rafId = null
    const onScroll = () => {
      if (rafId) return
      rafId = requestAnimationFrame(() => {
        rafId = null
        setIsMobileHeaderScrolled(window.scrollY > 90)
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [])

  // Record this doctor in user's recently viewed history once loaded
  useEffect(() => {
    if (!loading && !error && doctor && (doctor.id || doctor.public_id || doctor.slug)) {
      addRecentlyViewedDoctor(doctor)
    }
  }, [loading, error, doctor?.id, doctor?.public_id, doctor?.slug])

  // Canonical SEO URL redirect:
  // Redirects legacy ID routes (/doctors/:id), or fixes invalid URLs while preserving valid contextual chamber routes without bouncing.
  useEffect(() => {
    if (!doctor?.slug) return

    const canonicalTarget = doctor.canonical_url || `/doctors/${doctor.district_slug || 'bangladesh'}/${doctor.upazila_slug || 'general'}/${doctor.slug}`
    const normalizedCanonical = canonicalTarget.startsWith('/') ? canonicalTarget : `/${canonicalTarget}`

    // 1. If navigated via legacy /doctors/:id route, redirect to canonical SEO URL
    if (id && !slug) {
      if (window.location.pathname !== normalizedCanonical) {
        navigate(normalizedCanonical, { replace: true })
      }
      return
    }

    // 2. If on a 3-part slug route (/doctors/:district/:upazila/:slug)
    if (district && upazila && slug) {
      if (window.location.pathname === normalizedCanonical) return

      // Allow staying on any active chamber's valid location without bouncing
      const matchesAnyChamber = Array.isArray(chambers) && chambers.some(c => {
        const cDist = c.district?.slug || c.hospital?.district?.slug
        const cUpa = c.upazila?.slug || c.hospital?.upazila?.slug
        const distMatch = !cDist || cDist === district || district === 'bangladesh'
        const upaMatch = !cUpa || cUpa === upazila || upazila === 'general'
        return distMatch && upaMatch
      })

      if (matchesAnyChamber) return

      // Check if matches doctor profile location
      const profileDist = doctor.district?.slug || doctor.district_slug
      const profileUpa = doctor.upazila?.slug || doctor.upazila_slug
      if (
        (profileDist === district || district === 'bangladesh') &&
        (profileUpa === upazila || upazila === 'general')
      ) {
        return
      }

      // If the URL does not match any valid chamber or profile, safely normalize to canonical
      if (window.location.pathname !== normalizedCanonical) {
        navigate(normalizedCanonical, { replace: true })
      }
    }
  }, [id, district, upazila, slug, doctor?.slug, doctor?.canonical_url, doctor?.district_slug, doctor?.upazila_slug, chambers, navigate])

  // Review Module Modal States
  const [selectedReviewForReply, setSelectedReviewForReply] = useState(null)
  const [selectedReviewForReport, setSelectedReviewForReport] = useState(null)
  const [selectedReviewForEdit, setSelectedReviewForEdit] = useState(null)
  const [selectedAppointmentForReview, setSelectedAppointmentForReview] = useState(null)

  // Query patient appointments to detect review eligibility for this doctor
  const { data: userAppointmentsData } = useQuery({
    queryKey: ['my-appointments', user?.id],
    queryFn: async () => {
      const res = await getAppointments()
      return Array.isArray(res.data) ? res.data : res.data?.data || []
    },
    enabled: Boolean(isLoggedIn && user?.id),
    staleTime: 1000 * 60 * 2,
  })

  const userAppointments = useMemo(() => {
    return Array.isArray(userAppointmentsData) ? userAppointmentsData : []
  }, [userAppointmentsData])

  const eligibleAppointment = useMemo(() => {
    if (!isLoggedIn || !doctor) return null
    const docId = String(doctor.id)
    const docPublicId = String(doctor.public_id || '')

    const found = userAppointments.filter((a) => {
      const matchDoc =
        String(a.doctor_id) === docId ||
        String(a.doctor?.id) === docId ||
        String(a.doctor?.public_id) === docPublicId
      return matchDoc && a.status !== 'cancelled'
    })

    return found.length > 0 ? found[0] : null
  }, [isLoggedIn, doctor, userAppointments])

  const userExistingReview = useMemo(() => {
    if (!eligibleAppointment) return null
    return (
      eligibleAppointment.doctor_review ||
      eligibleAppointment.review ||
      (eligibleAppointment.has_review ? eligibleAppointment.review : null)
    )
  }, [eligibleAppointment])

  const { confirm, showSuccess, showError } = useDialog()
  const deleteReviewMutation = useDeleteReview()

  const handleDeleteReview = async (rev) => {
    const isConfirmed = await confirm({
      title: DIALOG_MESSAGES.REVIEW_DELETE_CONFIRM.title,
      message: DIALOG_MESSAGES.REVIEW_DELETE_CONFIRM.message,
      confirmText: DIALOG_BUTTONS.DELETE,
      cancelText: DIALOG_BUTTONS.CANCEL,
      variant: 'danger',
    })

    if (isConfirmed) {
      try {
        await deleteReviewMutation.mutateAsync(rev.public_id || rev.id)
        showSuccess({
          title: DIALOG_MESSAGES.REVIEW_DELETE_SUCCESS.title,
          message: DIALOG_MESSAGES.REVIEW_DELETE_SUCCESS.message,
        })
      } catch (err) {
        showError({
          title: DIALOG_MESSAGES.ERROR.title,
          message: getReviewErrorMessage(err),
        })
      }
    }
  }

  const doctorDbId = doctor?.id || doctor?.public_id || id
  // Shares exact same Query Key as ReviewList Page 1 -> zero duplicate network request
  const { data: reviewsData } = useDoctorReviews(doctorDbId, DEFAULT_PUBLIC_REVIEW_PARAMS, { enabled: Boolean(doctorDbId) })

  const doctorReviewsList = useMemo(() => {
    if (!reviewsData) return Array.isArray(doctor?.reviews) ? doctor.reviews : []
    return Array.isArray(reviewsData) ? reviewsData : (reviewsData.data || [])
  }, [reviewsData, doctor?.reviews])

  const effectiveUserExistingReview = useMemo(() => {
    return userExistingReview || reviewsData?.my_review || null
  }, [userExistingReview, reviewsData?.my_review])

  const ratingSummary = useMemo(() => {
    if (reviewsData?.summary && typeof reviewsData.summary.total === 'number') {
      return {
        total: Number(reviewsData.summary.total) || 0,
        average: Number(reviewsData.summary.average) || 0,
      }
    }
    return calculateRatingSummary(doctorReviewsList)
  }, [reviewsData?.summary, doctorReviewsList])

  const averageRating = useMemo(() => {
    if (reviewsData?.summary && typeof reviewsData.summary.total === 'number') {
      const avg = Number(reviewsData.summary.average) || 0
      return reviewsData.summary.total > 0 && avg > 0 ? avg.toFixed(1) : '0.0'
    }
    if (ratingSummary.total > 0 && ratingSummary.average > 0) {
      return ratingSummary.average.toFixed(1)
    }
    if (doctor?.rating_avg && Number(doctor.rating_avg) > 0) {
      return Number(doctor.rating_avg).toFixed(1)
    }
    return '0.0'
  }, [reviewsData?.summary, ratingSummary, doctor?.rating_avg])

  const totalReviewsCount = useMemo(() => {
    if (reviewsData?.summary && typeof reviewsData.summary.total === 'number') {
      return Number(reviewsData.summary.total) || 0
    }
    if (reviewsData?.meta?.total !== undefined && reviewsData?.meta?.total !== null) {
      return Number(reviewsData.meta.total) || 0
    }
    if (doctor?.rating_count || doctor?.reviews_count) {
      return Number(doctor.rating_count || doctor.reviews_count)
    }
    return ratingSummary.total || 0
  }, [reviewsData?.summary, reviewsData?.meta?.total, ratingSummary, doctor?.rating_count, doctor?.reviews_count])

  // Total experience label from backend SSOT
  const totalExpLabel = doctor?.total_experience?.label_bn || doctor?.stats?.experience?.label_bn || (doctor?.experience ? `${toBnNum(doctor.experience)}+ বছর` : 'অভিজ্ঞ')

  // Short format for highlight stats box (e.g. "2 Years +")
  const formattedExperience = useMemo(() => {
    const rawYears = doctor?.total_experience?.years ?? doctor?.experience
    if (rawYears !== undefined && rawYears !== null && rawYears !== '') {
      return `${rawYears} Years +`
    }
    if (typeof doctor?.total_experience?.label === 'string') {
      const match = doctor.total_experience.label.match(/(\d+)/)
      if (match) {
        return `${match[1]} Years +`
      }
    }
    return 'Experienced'
  }, [doctor?.total_experience, doctor?.experience])

  const handleTabChange = useCallback((tabKey, explicitDir = '') => {
    if (!tabKey || tabKey === activeTab) return

    let dir = explicitDir
    if (!dir && window.innerWidth < 992) {
      const currIdx = mobileTabKeys.indexOf(activeTab)
      const nextIdx = mobileTabKeys.indexOf(tabKey)
      if (currIdx !== -1 && nextIdx !== -1) {
        dir = nextIdx > currIdx ? 'left' : 'right'
      }
    }

    setTabAnimDir(window.innerWidth < 992 ? dir : '')
    setActiveTab(tabKey)
    // On desktop, the right card sits right below the top breadcrumb.
    // Never scroll to a half-offset that slices the breadcrumb under the fixed navbar:
    // if already near the top, keep position; if scrolled far down, scroll cleanly to top (0).
    if (window.innerWidth >= 992) {
      if (window.scrollY > 120) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
      return
    }

    // Mobile: only scroll back up to top of right card if user had scrolled past it
    const rightCard = document.querySelector('.right-main-card')
    if (rightCard) {
      const offset = 76
      const elementPosition = rightCard.getBoundingClientRect().top + window.scrollY
      const offsetPosition = Math.max(0, elementPosition - offset)

      if (window.scrollY > offsetPosition + 8) {
        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        })
      }
    }
  }, [activeTab, mobileTabKeys])

  const tabSwipeHandlers = useTabSwipe({
    enabled: isMobileViewport,
    tabs: mobileTabKeys,
    activeTab,
    onChangeTab: (nextKey, dir) => handleTabChange(nextKey, dir),
  })

  const handleBook = (chamberId = null) => {
    const doctorIdentifier = doctor?.slug || slug || doctor?.public_id || doctor?.id || id
    let path = `/book-appointment/${doctorIdentifier}`
    if (chamberId !== null && chamberId !== undefined && chamberId !== '') {
      path += `?chamberId=${chamberId}`
    }
    navigate(path)
  }

  // Pre-grouped and pre-sorted chambers delivered directly by backend SSOT
  const groupedChambers = useMemo(() => {
    if (Array.isArray(doctor?.grouped_chambers) && doctor.grouped_chambers.length > 0) {
      return doctor.grouped_chambers
    }
    if (Array.isArray(rawGroupedChambers) && rawGroupedChambers.length > 0) {
      return rawGroupedChambers
    }
    return []
  }, [doctor?.grouped_chambers, rawGroupedChambers])

  // Identify index of the closest chamber for the user
  const closestChamberIndex = useMemo(() => {
    if (!userLocation?.latitude || !userLocation?.longitude || !groupedChambers.length) return -1
    let min = Infinity
    let minIdx = -1
    groupedChambers.forEach((g, idx) => {
      const lat = g.latitude || g.hospital?.latitude || g.schedules?.[0]?.latitude || g.schedules?.[0]?.hospital?.latitude || null
      const lng = g.longitude || g.hospital?.longitude || g.schedules?.[0]?.longitude || g.schedules?.[0]?.hospital?.longitude || null
      const dist = g.distance_km ?? (
        lat && lng ? calculateDistance(userLocation.latitude, userLocation.longitude, lat, lng) : null
      )
      if (dist !== null && dist < min) {
        min = dist
        minIdx = idx
      }
    })
    return (min !== Infinity && groupedChambers.length > 1) ? minIdx : -1
  }, [userLocation, groupedChambers])

  const lowestFee = doctor?.fees?.consultation ?? doctor?.fees?.min ?? doctor?.fee ?? 0

  const structuredSchema = useMemo(() => {
    return buildPhysicianSchema(doctor, doctor?.reviews || [])
  }, [doctor])

  if (loading && !doctor) return (
    <div className="page-wrapper" style={{ background: '#F8FAFC', minHeight: '100vh' }}>
       <Container className="py-5">
         <DoctorDetailSkeleton />
       </Container>
    </div>
  )

  if (error || !doctor) return (
    <div className="page-wrapper">
      <SeoHead
        title="ডাক্তার পাওয়া যায়নি — Doctor Booklet"
        description="অনুরোধকৃত ডাক্তারের তথ্য খুঁজে পাওয়া যায়নি বা এটি নিষ্ক্রিয় রয়েছে।"
        noIndex={true}
      />
      <NotFoundEntityState
        type="doctor"
        title="ডাক্তার পাওয়া যায়নি"
        message={error || 'অনুরোধকৃত ডাক্তারের প্রোফাইলটি বর্তমানে সক্রিয় নেই অথবা লিংকটি পরিবর্তিত হয়েছে।'}
        onRetry={() => refetch && refetch()}
      />
    </div>
  )

  const specialtyName = language === 'bn'
    ? (doctor?.specialty?.name_bn || translateMetadata(doctor?.specialty?.name || doctor?.specialty_name || (t ? t('general_physician') : 'সাধারণ চিকিৎসক'), language, t))
    : (doctor?.specialty?.name || translateMetadata(doctor?.specialty?.name || doctor?.specialty_name || (t ? t('general_physician') : 'General Physician'), language, t))

  // Design tokens aligned with main website brand green
  const primaryGreen = '#00B875'
  const lightGreenBg = '#D1FAE5'
  const darkTextColor = '#1A1D2E'
  const mutedTextColor = '#6B7280'
  const cardBorderColor = '#E5EAF0'
  const isFav = doctor ? isDoctorFavorite(doctor.id) : false

  const canonicalPath = doctor?.canonical_url || `/doctors/${doctor?.district_slug || district || 'bangladesh'}/${doctor?.upazila_slug || upazila || 'general'}/${doctor?.slug || slug || doctor?.id}`
  const doctorOgImage = doctor?.photo ? getMediaUrl(doctor.photo) : (doctor?.photo_url ? getMediaUrl(doctor.photo_url) : DEMO_AVATAR)

  return (
    <div className="page-wrapper doctor-detail-page" style={{ background: '#F8FAFC', minHeight: '100vh', fontFamily: "'Hind Siliguri', 'Noto Sans Bengali', sans-serif" }}>
      <SeoHead
        title={`${doctor?.name || 'ডাক্তার প্রোফাইল'} — ${doctor?.specialty?.name_bn || doctor?.specialty?.name || 'বিশেষজ্ঞ'} | Doctor Booklet`}
        description={`${doctor?.name} (${doctor?.degree || 'MBBS'}) - ${doctor?.specialty?.name_bn || doctor?.specialty?.name || 'বিশেষজ্ঞ চিকিৎসা'}। চেম্বার ও অ্যাপয়েন্টমেন্টের তথ্য।`}
        canonicalUrl={`${window.location.origin}${canonicalPath}`}
        ogImage={doctorOgImage}
        ogType="profile"
        schemaData={structuredSchema}
      />
      
      {/* MOBILE APP BAR TOP HEADER (STYLE A — SOFT ROUNDED-SQUARE NATIVE APP BAR) */}
      <div 
        className="d-flex d-lg-none align-items-center" 
        style={{ 
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 1060, 
          height: 56,
          padding: '0 14px',
          gap: 10,
          background: isMobileHeaderScrolled ? 'rgba(255, 255, 255, 0.96)' : '#FFFFFF',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: isMobileHeaderScrolled ? '1px solid #E2E8F0' : '1px solid #F1F5F9',
          boxShadow: isMobileHeaderScrolled ? '0 4px 20px rgba(15, 23, 42, 0.06)' : 'none',
          transition: 'background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease',
          transform: 'translateZ(0)',
          WebkitTransform: 'translateZ(0)'
        }}
      >
        {/* Left: Back Button */}
        <button 
          type="button"
          onClick={handleBack} 
          aria-label="ফিরে যান"
          style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            background: '#F1F5F9',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            color: '#0F172A',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            transition: 'background-color 0.15s ease'
          }}
        >
          <IconArrowLeft size={19} stroke={2.2} />
        </button>

        {/* Center-Left: Spacious Native App Title (Transitions to Doctor Name on Scroll) */}
        <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
          {isMobileHeaderScrolled && doctor?.name ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0 }}>
              <span
                style={{
                  fontSize: 15,
                  fontWeight: 800,
                  color: '#0F172A',
                  lineHeight: 1.2,
                  maxWidth: '100%',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  display: 'block'
                }}
              >
                {doctor.name}
              </span>
              {specialtyName && (
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: '#059669',
                    lineHeight: 1.25,
                    maxWidth: '100%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    display: 'block'
                  }}
                >
                  {specialtyName}
                </span>
              )}
            </div>
          ) : (
            <h1
              style={{
                fontSize: 16,
                fontWeight: 800,
                color: '#0F172A',
                margin: 0,
                lineHeight: 1.2,
                letterSpacing: '-0.01em',
                fontFamily: 'inherit',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              ডাক্তার প্রোফাইল
            </h1>
          )}
        </div>

        {/* Right Actions: Favorite + Share */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {/* Favorite Button */}
          <button 
            type="button"
            onClick={() => doctor && toggleFavoriteDoctor(doctor)}
            aria-label={isFav ? "পছন্দ তালিকা থেকে সরান" : "পছন্দ তালিকায় যুক্ত করুন"}
            style={{ 
              width: 38, 
              height: 38,
              borderRadius: 12,
              background: isFav ? '#FEE2E2' : '#F1F5F9',
              border: 'none',
              padding: 0, 
              cursor: 'pointer', 
              color: isFav ? '#EF4444' : '#334155', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              transition: 'all 0.15s ease'
            }}
          >
            <IconHeart 
              size={18} 
              stroke={2}
              fill={isFav ? '#EF4444' : 'none'} 
              color={isFav ? '#EF4444' : '#334155'}
            />
          </button>

          {/* Share Button */}
          <button 
            type="button"
            onClick={() => doctor && triggerShare({
              title: doctor.name,
              text: `${specialtyName} | Doctor Booklet`,
              url: window.location.href,
              image: doctor.photo ? getMediaUrl(doctor.photo) : DEMO_AVATAR,
              card: {
                type: 'doctor',
                name: doctor.name,
                subtitle: specialtyName,
                degree: doctor.degree || '',
                location: doctor.workplace || doctor.hospital?.name || doctor.district?.name || '',
                fee: doctor.fee || chambers?.[0]?.fee || '',
              }
            })}
            aria-label="শেয়ার করুন"
            style={{ 
              width: 38, 
              height: 38,
              borderRadius: 12,
              background: '#ECFDF5',
              border: 'none',
              padding: 0, 
              cursor: 'pointer', 
              color: '#059669', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              transition: 'all 0.15s ease'
            }}
          >
            <IconShare size={18} stroke={2} />
          </button>
        </div>
      </div>

      {/* Spacer for fixed mobile app header (56px) so top doctor info is never cut off */}
      <div className="d-block d-lg-none" style={{ height: 56, width: '100%', flexShrink: 0 }} aria-hidden="true" />

      {/* 1. Top Breadcrumb Line (Desktop Only — Seamless on page background) */}
      <div className="doc-detail-breadcrumb d-none d-lg-block" style={{ background: 'transparent', padding: '16px 0 6px' }}>
        <Container>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700 }}>
            <span style={{ color: primaryGreen, cursor: 'pointer' }} onClick={() => navigate('/')}>হোম</span>
            <IconChevronRight size={14} color={mutedTextColor} />
            <span style={{ color: primaryGreen, cursor: 'pointer' }} onClick={() => {
              const savedQuery = sessionStorage.getItem('doctors_filter_query')
              navigate(savedQuery ? `/doctors?${savedQuery}` : '/doctors')
            }}>ডাক্তার নির্দেশিকা</span>
            <IconChevronRight size={14} color={mutedTextColor} />
            {doctor?.district?.name && (
              <>
                <span style={{ color: primaryGreen, cursor: 'pointer' }} onClick={() => navigate(`/doctors?district_id=${doctor.district.id}`)}>{doctor.district.name}</span>
                <IconChevronRight size={14} color={mutedTextColor} />
              </>
            )}
            {doctor?.upazila?.name && (
              <>
                <span style={{ color: primaryGreen, cursor: 'pointer' }} onClick={() => navigate(`/doctors?upazila_id=${doctor.upazila.id}`)}>{doctor.upazila.name}</span>
                <IconChevronRight size={14} color={mutedTextColor} />
              </>
            )}
            <span style={{ color: mutedTextColor }}>{doctor?.name}</span>
          </div>
        </Container>
      </div>

      {/* 2. Main Page Center Container (Left & Right Split) */}
      <Container className="py-0 pt-lg-3 pb-lg-5 doc-detail-container">

        {/* MOBILE COMPACT DOCTOR PROFILE CARD (SHOWS ON MOBILE ONLY — MATCHING IMAGE 2 EXACTLY) */}
        <div className="d-block d-lg-none bg-white p-3 mb-2 doc-detail-mobile-card-inner">
          <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', marginBottom: 14 }}>
            {/* Square Avatar with Appointment Badge Tag */}
            <div style={{ position: 'relative', width: 90, height: 98, flexShrink: 0, borderRadius: 12, overflow: 'hidden', background: '#F1F5F9' }}>
              <OptimizedImage
                src={getMediaUrl(doctor?.photo || doctor?.photo_url || doctor?.image || doctor?.avatar)}
                fallback={DEFAULT_DOCTOR_AVATAR}
                alt={doctor?.name || 'Doctor'}
                width="90"
                height="98"
                objectPosition="top center"
                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }}
              />
              <div style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                background: '#00B875',
                color: 'white',
                fontSize: 10.5,
                fontWeight: 800,
                textAlign: 'center',
                padding: '2px 0'
              }}>
                Appointment
              </div>
            </div>

            {/* Info Column */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <h2 style={{ fontSize: 17, fontWeight: 900, color: darkTextColor, margin: '0 0 3px 0', lineHeight: 1.3, display: 'flex', alignItems: 'center', gap: 5 }}>
                <span>{doctor?.name}</span>
                <VerifiedBadge size={18} title="ভেরিফায়েড চিকিৎসক" />
              </h2>
              <div style={{ fontSize: 12, fontWeight: 600, color: mutedTextColor, marginBottom: 8, lineHeight: 1.4 }}>
                {doctor?.degree || 'MBBS, MCPS (Gynae & Obs), MS (Gynae & Obs), FCPS (Gynae & Obs)'}
              </div>

              {/* Specialty Ribbon Tag + Live Telemedicine Video Icon */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{
                  background: '#00B875',
                  color: 'white',
                  padding: '3px 10px 3px 8px',
                  borderRadius: '4px 2px 2px 4px',
                  clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 50%, calc(100% - 6px) 100%, 0 100%)',
                  fontSize: 11,
                  fontWeight: 800,
                  display: 'inline-block',
                  maxWidth: '100%',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}>
                  {specialtyName}
                </span>
                <TelemedicineBadgeButton doctor={doctor} size="sm" showProfileAction={false} />
              </div>
            </div>
          </div>

          {/* 3 Stats Columns with Vertical Dotted/Light Dividers (Matching Image 2) */}
          <div style={{
            borderTop: '1px solid #F1F5F9',
            borderBottom: '1px solid #F1F5F9',
            padding: '10px 0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 12
          }}>
            <div style={{ textAlign: 'center', flex: 1, borderRight: '1px solid #E2E8F0', padding: '0 4px' }}>
              <span style={{ fontSize: 10, fontWeight: 600, color: mutedTextColor, display: 'block', marginBottom: 2 }}>Total Experience</span>
              <span style={{ fontSize: 14.5, fontWeight: 900, color: darkTextColor }}>
                {formattedExperience}
              </span>
            </div>
            <div style={{ textAlign: 'center', flex: 1, borderRight: '1px solid #E2E8F0', padding: '0 4px' }}>
              <span style={{ fontSize: 10, fontWeight: 600, color: mutedTextColor, display: 'block', marginBottom: 2 }}>BMDC Number</span>
              <span style={{ fontSize: 14.5, fontWeight: 900, color: darkTextColor }}>
                {doctor?.bmdc_number || doctor?.bmdc || doctor?.bmdc_no || 'তথ্য নেই'}
              </span>
            </div>
            <div style={{ textAlign: 'center', flex: 1, padding: '0 4px' }}>
              <span style={{ fontSize: 10, fontWeight: 600, color: mutedTextColor, display: 'block', marginBottom: 2 }}>Total Rating</span>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
                <IconStar size={14} color="#F59E0B" fill="#F59E0B" />
                <span style={{ fontSize: 14.5, fontWeight: 900, color: darkTextColor }}>{averageRating}</span>
                <span style={{ fontSize: 11, fontWeight: 600, color: mutedTextColor }}>({totalReviewsCount})</span>
              </div>
            </div>
          </div>

          {/* Working Location Row */}
          <div style={{ fontSize: 11, color: mutedTextColor, fontWeight: 600 }}>
            কর্মরত আছেন
            <div style={{ fontSize: 13, fontWeight: 800, color: darkTextColor, marginTop: 2 }}>
              {doctor?.workplace_bn || doctor?.workplace || doctor?.hospital?.name || groupedChambers?.[0]?.chamber_name || groupedChambers?.[0]?.hospital_name || 'তথ্য উপলব্ধ নয়'}
            </div>
          </div>
        </div>

        <Row className="g-4 align-items-start">

          {/* ================= LEFT SIDE PROFILE SIDEBAR (DESKTOP ONLY) ================= */}
          <Col lg={4} xl={4} className="d-none d-lg-block">
            <div className="left-profile-card" style={{
              background: '#FFFFFF',
              borderRadius: 20,
              border: `1px solid ${cardBorderColor}`,
              padding: '24px',
              boxShadow: '0 8px 30px rgba(0, 0, 0, 0.03)',
              position: 'sticky',
              top: 90,
              zIndex: 10
            }}>
              
              {/* RECTANGULAR DOCTOR IMAGE (CLEAN) */}
              <div style={{ position: 'relative', width: '100%', borderRadius: 16, overflow: 'hidden', marginBottom: 20, background: '#F1F5F9' }}>
                <OptimizedImage 
                  src={getMediaUrl(doctor?.photo || doctor?.photo_url || doctor?.image || doctor?.avatar)} 
                  fallback={DEFAULT_DOCTOR_AVATAR}
                  alt={doctor?.name || 'Doctor'}
                  eager={true}
                  objectPosition="top center"
                  style={{
                    width: '100%',
                    aspectRatio: '1/1',
                    objectFit: 'cover',
                    objectPosition: 'top center',
                    borderRadius: 16,
                    display: 'block'
                  }}
                />
              </div>

              {/* Doctor Name + Inline Verified Badge */}
              <h2 style={{
                fontSize: 21,
                fontWeight: 800,
                color: darkTextColor,
                textAlign: 'center',
                marginBottom: 10,
                letterSpacing: '-0.01em',
                lineHeight: 1.3,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                flexWrap: 'wrap',
              }}>
                <span>{doctor?.name}</span>
                <VerifiedBadge size={22} title="ভেরিফায়েড চিকিৎসক" />
              </h2>

              {/* Specialty Green Pill Badge + Live Telemedicine Video Icon */}
              <div className="d-flex flex-wrap justify-content-center align-items-center gap-2 mb-2">
                <div style={{
                  background: lightGreenBg,
                  color: primaryGreen,
                  padding: '6px 16px',
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 900,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6
                }}>
                  <IconShieldCheck size={16} />
                  {specialtyName}
                </div>
                <TelemedicineBadgeButton doctor={doctor} size="md" showProfileAction={false} />
              </div>

              {/* Degree */}
              <p style={{
                fontSize: 14,
                fontWeight: 700,
                color: mutedTextColor,
                textAlign: 'center',
                marginBottom: 20
              }}>
                {doctor?.degree_summary_bn || doctor?.degree_summary || doctor?.degree || ''}
              </p>

              {/* PIC 2 STYLE HORIZONTAL STATS BAR (Visit Fee | Rating | Patients) */}
              <div style={{
                background: '#FFFFFF',
                borderRadius: 16,
                border: `1px solid ${cardBorderColor}`,
                padding: '14px 10px',
                marginBottom: 20,
                boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
              }}>
                <Row className="g-0 text-center align-items-center">
                  {/* Column 1: Visit Fee */}
                  <Col xs={4} style={{ borderRight: `1px solid ${cardBorderColor}`, padding: '0 4px' }}>
                    <span style={{ fontSize: 12, fontWeight: 800, color: mutedTextColor, display: 'block', marginBottom: 2 }}>
                      ভিজিট ফি
                    </span>
                    <span style={{ fontSize: 18, fontWeight: 950, color: primaryGreen }}>
                      {doctor?.fees?.formatted_bn
                        ? (String(doctor.fees.formatted_bn).includes('৳') ? doctor.fees.formatted_bn : `৳${doctor.fees.formatted_bn}`)
                        : (lowestFee ? `৳${toBnNum(lowestFee)}` : 'ফি উল্লেখ নেই')}
                    </span>
                  </Col>

                  {/* Column 2: Rating & Reviews */}
                  <Col xs={4} style={{ borderRight: `1px solid ${cardBorderColor}`, padding: '0 4px' }}>
                    <div className="d-flex align-items-center justify-content-center gap-1 mb-1">
                      <IconStar size={16} color="#F59E0B" fill="#F59E0B" />
                      <span style={{ fontSize: 16, fontWeight: 950, color: darkTextColor }}>
                        {averageRating}
                      </span>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: mutedTextColor, display: 'block' }}>
                      ({totalReviewsCount} রিভিউ)
                    </span>
                  </Col>

                  {/* Column 3: Patients Count */}
                  <Col xs={4} style={{ padding: '0 4px' }}>
                    <div className="d-flex align-items-center justify-content-center gap-1 mb-1">
                      <IconUsers size={16} color="#3B82F6" />
                      <span style={{ fontSize: 15, fontWeight: 950, color: darkTextColor }}>
                        {doctor?.stats?.patients?.count ? toBnNum(doctor.stats.patients.count) : (totalReviewsCount > 0 ? toBnNum(totalReviewsCount) : '০')}
                      </span>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: mutedTextColor, display: 'block' }}>
                      রোগী
                    </span>
                  </Col>
                </Row>
              </div>

              {/* Total Experience Highlight Badge */}
              <div className="d-flex align-items-center justify-content-between mb-4" style={{
                background: lightGreenBg,
                padding: '10px 16px',
                borderRadius: 12,
                border: '1px solid #B4EBE3'
              }}>
                <div className="d-flex align-items-center gap-2">
                  <IconCalendarEvent size={18} color={primaryGreen} />
                  <span style={{ fontSize: 13, fontWeight: 800, color: '#007A65' }}>অভিজ্ঞতা</span>
                </div>
                <span style={{ fontSize: 14, fontWeight: 950, color: primaryGreen }}>
                  {totalExpLabel}
                </span>
              </div>

              {/* Share Profile Outline Button */}
              <button 
                onClick={() => doctor && triggerShare({
                  title: doctor.name,
                  text: `${specialtyName} | Doctor Booklet`,
                  url: window.location.href,
                  image: doctor.photo ? getMediaUrl(doctor.photo) : DEMO_AVATAR,
                  card: {
                    type: 'doctor',
                    name: doctor.name,
                    subtitle: specialtyName,
                    degree: doctor.degree || '',
                    location: doctor.workplace || doctor.hospital?.name || doctor.district?.name || '',
                    fee: doctor.fee || chambers?.[0]?.fee || '',
                  }
                })}
                className="btn-share-profile mb-2"
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: 12,
                  border: `1.5px solid ${primaryGreen}`,
                  background: 'white',
                  color: primaryGreen,
                  fontWeight: 900,
                  fontSize: 14,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  fontFamily: 'inherit'
                }}
              >
                <IconShare size={18} /> প্রোফাইল শেয়ার করুন
              </button>

              {/* Secondary Actions (Book & Favorite) */}
              <div className="d-flex gap-2">
                <button 
                  onClick={() => handleBook()}
                  className="btn-book-now flex-grow-1"
                  style={{
                    padding: '12px',
                    borderRadius: 12,
                    border: 'none',
                    background: primaryGreen,
                    color: 'white',
                    fontWeight: 950,
                    fontSize: 14,
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(0,168,140,0.2)',
                    fontFamily: 'inherit'
                  }}
                >
                  অ্যাপয়েন্টমেন্ট নিন
                </button>

                <button 
                  onClick={() => doctor && toggleFavoriteDoctor(doctor)}
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 12,
                    border: `1px solid ${isFav ? '#EF4444' : cardBorderColor}`,
                    background: isFav ? '#FEF2F2' : 'white',
                    color: isFav ? '#EF4444' : darkTextColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    flexShrink: 0
                  }}
                  title={isFav ? 'সংরক্ষিত' : 'সংরক্ষণ করুন'}
                >
                  <IconHeart 
                    size={20} 
                    fill={isFav ? '#EF4444' : 'none'} 
                    color={isFav ? '#EF4444' : darkTextColor} 
                  />
                </button>
              </div>

            </div>
          </Col>

          {/* ================= RIGHT SIDE CONTENT PANEL ================= */}
          <Col lg={8} xl={8}>
            <div className="right-main-card" style={{
              background: '#FFFFFF',
              borderRadius: 20,
              border: `1px solid ${cardBorderColor}`,
              padding: '24px 28px',
              boxShadow: '0 8px 30px rgba(0, 0, 0, 0.03)'
            }}>
              
              {/* Top Menu Tabs (Inside Right Box Top — Pill Container Design) */}
              <div className="top-menu-tabs-wrapper" data-no-tab-swipe="true" style={{
                background: '#F1F5F9',
                borderRadius: 99,
                padding: '4px',
                marginBottom: 20,
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
              }}>
                <Nav className="flex-nowrap align-items-center justify-content-between" activeKey={activeTab} onSelect={(k) => handleTabChange(k)} style={{ gap: 4 }}>
                  {[
                    { 
                      key: 'about', 
                      desktopLabel: 'ডাক্তার সম্পর্কে', 
                      mobileLabel: 'ডাক্তার সম্পর্কে', 
                      icon: <IconUser size={16} />, 
                      showOnMobile: true 
                    },
                    { 
                      key: 'chamber', 
                      desktopLabel: 'চেম্বার ও সময়সূচি', 
                      mobileLabel: 'চেম্বার', 
                      icon: <IconBuildingHospital size={16} />, 
                      showOnMobile: true 
                    },
                    { 
                      key: 'experience', 
                      desktopLabel: 'অভিজ্ঞতা', 
                      mobileLabel: 'অভিজ্ঞতা', 
                      icon: <IconBriefcase size={16} />, 
                      showOnMobile: false 
                    },
                    { 
                      key: 'reviews', 
                      desktopLabel: 'রিভিউ', 
                      mobileLabel: 'রিভিউ', 
                      icon: <IconStar size={16} />, 
                      showOnMobile: true 
                    }
                  ].map(tab => {
                    const isActive = activeTab === tab.key
                    return (
                      <Nav.Item key={tab.key} className={tab.showOnMobile ? '' : 'd-none d-lg-block'} style={{ flex: 1, textAlign: 'center' }}>
                        <Nav.Link 
                          eventKey={tab.key}
                          style={{ 
                            padding: '9px 12px',
                            fontSize: 13.5,
                            lineHeight: 1.2,
                            fontWeight: isActive ? 800 : 600,
                            color: isActive ? primaryGreen : '#64748B',
                            borderRadius: 99,
                            transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                            background: isActive ? '#FFFFFF' : 'transparent',
                            boxShadow: isActive ? '0 2px 10px rgba(0, 0, 0, 0.08)' : 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            whiteSpace: 'nowrap',
                            border: 'none',
                            fontFamily: 'inherit',
                            width: '100%'
                          }}
                        >
                          <span className="tab-icon-wrap">{tab.icon}</span>
                          <span className="tab-text-label-desktop">{tab.desktopLabel}</span>
                          <span className="tab-text-label-mobile">{tab.mobileLabel}</span>
                        </Nav.Link>
                      </Nav.Item>
                    )
                  })}
                </Nav>
              </div>

              {/* Body Content: Shows ONLY Selected Menu Item Data at the Top! */}
              <div
                className="tab-content-container"
                {...tabSwipeHandlers}
                style={isMobileViewport ? { minHeight: '42vh', overflowX: 'clip' } : undefined}
              >

                {/* 1. About Doctor Section (Includes Experience on Mobile) */}
                {activeTab === 'about' && (
                  <div id="section-about" className={`tab-body-section ${isMobileViewport && tabAnimDir ? `doc-swipe-in-${tabAnimDir}` : 'animate-tab-view'}`}>
                    <div className="d-flex align-items-center gap-2 mb-3">
                      <IconUser size={22} color={primaryGreen} />
                      <h3 style={{ fontSize: 19, fontWeight: 950, color: darkTextColor, margin: 0 }}>
                        ডাক্তার সম্পর্কে
                      </h3>
                    </div>

                    <p style={{ color: '#374151', fontSize: 15, lineHeight: 1.8, marginBottom: 24, textAlign: 'justify', whiteSpace: 'pre-line' }}>
                      {doctor?.bio || doctor?.summary || (doctor?.name ? `ডাঃ ${doctor.name} একজন দক্ষ ও অভিজ্ঞ বিশেষজ্ঞ চিকিৎসক।` : '')}
                    </p>

                    {/* বিশেষ দক্ষতা */}
                    {Array.isArray(doctor?.expertise) && doctor.expertise.length > 0 && (
                      <div style={{
                        background: lightGreenBg,
                        borderRadius: 16,
                        padding: '20px',
                        border: '1px solid #B4EBE3',
                        marginBottom: 24
                      }}>
                        <div className="d-flex align-items-center gap-2 mb-3">
                          <IconSparkles size={20} color={primaryGreen} />
                          <h4 style={{ fontSize: 16, fontWeight: 950, color: '#007A65', margin: 0 }}>
                            বিশেষ দক্ষতা:
                          </h4>
                        </div>
                        <div className="d-flex flex-wrap gap-2">
                          {doctor.expertise.map((skill, idx) => (
                            <span key={idx} style={{
                              padding: '6px 14px',
                              borderRadius: 8,
                              background: 'white',
                              color: '#007A65',
                              fontSize: 13,
                              fontWeight: 800,
                              border: '1px solid #80DFD1',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6
                            }}>
                              <IconCheck size={15} color={primaryGreen} /> {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Educational background */}
                    {(() => {
                      const degreeList = (Array.isArray(doctor?.degrees_bn) && doctor.degrees_bn.length > 0)
                        ? doctor.degrees_bn
                        : (Array.isArray(doctor?.degrees) && doctor.degrees.length > 0
                            ? doctor.degrees
                            : (doctor?.degree ? [doctor.degree] : []))
                      if (degreeList.length === 0) return null

                      return (
                        <div style={{ marginBottom: 24 }}>
                          <h4 style={{ fontSize: 15, fontWeight: 900, color: darkTextColor, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                            <IconSchool size={18} color={primaryGreen} /> শিক্ষাগত যোগ্যতা ও সনদ
                          </h4>
                          <div className="d-flex flex-column gap-2">
                            {degreeList.map((edu, i) => (
                              <div key={i} className="d-flex align-items-center gap-2" style={{ padding: '10px 14px', background: '#F8FAFC', borderRadius: 10, border: `1px solid ${cardBorderColor}` }}>
                                <IconCheck size={16} color={primaryGreen} />
                                <span style={{ fontSize: 14, fontWeight: 800, color: '#334155' }}>{edu}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )
                    })()}

                    {/* Experience Section (Inside Doctor Info / About) */}
                    <div className="pt-3 border-top">
                      <div className="d-flex align-items-center gap-2 mb-3">
                        <IconBriefcase size={20} color={primaryGreen} />
                        <h4 style={{ fontSize: 16, fontWeight: 950, color: darkTextColor, margin: 0 }}>
                          অভিজ্ঞতা ও কর্মজীবন
                        </h4>
                      </div>

                      <div className="d-flex flex-column gap-3">
                        {Array.isArray(doctor?.experiences) && doctor.experiences.length > 0 ? (
                          doctor.experiences.map((exp, idx) => {
                            const isPresent = Boolean(
                              exp?.is_current ||
                              exp?.currently_working ||
                              (typeof exp?.period === 'string' && /present|বর্তমান/i.test(exp.period)) ||
                              (typeof exp?.end_date === 'string' && /present|বর্তমান/i.test(exp.end_date)) ||
                              (typeof exp?.to_date === 'string' && /present|বর্তমান/i.test(exp.to_date))
                            )

                            return (
                              <div
                                key={exp.id || idx}
                                style={{
                                  padding: '16px 18px',
                                  background: isPresent ? '#F0FDF4' : '#F8FAFC',
                                  borderRadius: 14,
                                  border: isPresent ? '1.5px solid #00B875' : `1px solid ${cardBorderColor}`,
                                  boxShadow: isPresent ? '0 4px 14px rgba(0, 184, 117, 0.08)' : 'none',
                                  position: 'relative',
                                  display: 'flex',
                                  alignItems: 'flex-start',
                                  gap: 12
                                }}
                              >
                                {isPresent && (
                                  <div
                                    style={{
                                      position: 'absolute',
                                      top: '-10px',
                                      right: '16px',
                                      background: '#00B875',
                                      color: '#FFFFFF',
                                      fontSize: '10.5px',
                                      fontWeight: 700,
                                      padding: '2px 8px',
                                      borderRadius: '6px',
                                      boxShadow: '0 2px 6px rgba(0, 184, 117, 0.25)',
                                      fontFamily: "'Hind Siliguri', sans-serif"
                                    }}
                                  >
                                    বর্তমানে কর্মরত আছেন
                                  </div>
                                )}

                                <div style={{
                                  width: 38,
                                  height: 38,
                                  borderRadius: 10,
                                  background: isPresent ? '#FFFFFF' : lightGreenBg,
                                  border: isPresent ? '1px solid #A7F3D0' : 'none',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0,
                                  marginTop: 2,
                                  color: primaryGreen
                                }}>
                                  <IconBriefcase size={18} />
                                </div>

                                <div className="flex-grow-1">
                                  <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-1">
                                    <h5 style={{ fontSize: 15, fontWeight: 700, color: darkTextColor, margin: 0 }}>
                                      {exp.designation || 'Specialist Doctor'}
                                    </h5>
                                    {exp.duration && (
                                      <span style={{ fontSize: 11.5, fontWeight: 600, color: primaryGreen, background: isPresent ? '#DCFCE7' : lightGreenBg, padding: '2px 8px', borderRadius: 20 }}>
                                        {exp.duration}
                                      </span>
                                    )}
                                  </div>
                                  <div style={{ fontSize: 13.5, fontWeight: 600, color: primaryGreen, margin: '0 0 4px' }}>
                                    {exp.hospital_name || 'Hospital / Institute'}
                                  </div>
                                  {exp.department && (
                                    <div style={{ margin: '0 0 6px 0' }}>
                                      <span style={{
                                        background: '#00B875',
                                        color: 'white',
                                        fontSize: 11,
                                        fontWeight: 600,
                                        padding: '2px 8px',
                                        borderRadius: 4,
                                        display: 'inline-block',
                                        fontFamily: "'Hind Siliguri', sans-serif"
                                      }}>
                                        {exp.department}
                                      </span>
                                    </div>
                                  )}
                                  <div className="d-flex align-items-center gap-3 flex-wrap text-muted" style={{ fontSize: 12, fontWeight: 500 }}>
                                    {exp.period && <span>📅 {exp.period}</span>}
                                    {exp.address && <span>📍 {exp.address}</span>}
                                  </div>
                                </div>
                              </div>
                            )
                          })
                        ) : (
                          <div style={{ padding: '14px', background: '#F8FAFC', borderRadius: 12, border: `1px dashed ${cardBorderColor}`, color: '#64748B', fontSize: 13.5, fontWeight: 600, textAlign: 'center' }}>
                            {totalExpLabel ? `${totalExpLabel} চিকিৎসা অভিজ্ঞতা` : 'অভিজ্ঞতার বিস্তারিত তথ্য এখনো যুক্ত করা হয়নি।'}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. Chamber & Visiting Hour Section (GROUPED BY HOSPITAL) */}
                {activeTab === 'chamber' && (
                  <div id="section-chamber" className={`tab-body-section ${isMobileViewport && tabAnimDir ? `doc-swipe-in-${tabAnimDir}` : 'animate-tab-view'}`}>
                    <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
                      <div className="d-flex align-items-center gap-2">
                        <IconBuildingHospital size={22} color={primaryGreen} />
                        <h3 style={{ fontSize: 19, fontWeight: 950, color: darkTextColor, margin: 0 }}>
                          চেম্বার ও সাক্ষাতের সময়সূচি
                        </h3>
                      </div>
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        {groupedChambers.length > 0 && (
                          <span style={{ fontSize: 12.5, fontWeight: 800, color: '#007A65', background: lightGreenBg, padding: '4px 12px', borderRadius: 20, border: '1px solid #A7F3D0' }}>
                            {groupedChambers.length}টি চেম্বার লোকেশন
                          </span>
                        )}
                        {!hasLocation ? (
                          <button
                            type="button"
                            onClick={requestLocation}
                            disabled={locationLoading}
                            style={{
                              background: '#ECFDF5',
                              color: '#059669',
                              border: '1px solid #A7F3D0',
                              borderRadius: 20,
                              padding: '4px 12px',
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              fontFamily: "'Hind Siliguri', sans-serif"
                            }}
                          >
                            {locationLoading ? <IconLoader2 size={13} className="animate-spin" /> : <IconCurrentLocation size={13} />}
                            <span>আমার থেকে দূরত্ব জানুন</span>
                          </button>
                        ) : (
                          <span style={{
                            fontSize: 12,
                            fontWeight: 700,
                            color: '#059669',
                            background: '#ECFDF5',
                            padding: '4px 12px',
                            borderRadius: 20,
                            border: '1px solid #A7F3D0',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            fontFamily: "'Hind Siliguri', sans-serif"
                          }}>
                            <IconNavigation size={13} />
                            <span>আপনার অবস্থান সক্রিয়</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="d-flex flex-column gap-3">
                      {groupedChambers.map((group, idx) => {
                        const isClosest = idx === closestChamberIndex
                        const chamberLat = group.latitude || group.hospital?.latitude || group.schedules?.[0]?.latitude || group.schedules?.[0]?.hospital?.latitude || null
                        const chamberLng = group.longitude || group.hospital?.longitude || group.schedules?.[0]?.longitude || group.schedules?.[0]?.hospital?.longitude || null
                        const distanceKm = group.distance_km ?? (
                          userLocation?.latitude && userLocation?.longitude && chamberLat && chamberLng
                            ? calculateDistance(userLocation.latitude, userLocation.longitude, chamberLat, chamberLng)
                            : null
                        )
                        const directionsUrl = chamberLat && chamberLng
                          ? getGoogleMapsDirectionsUrl(chamberLat, chamberLng, userLocation, group.chamber_name || group.name || group.hospital_name)
                          : null

                        return (
                        <div 
                          key={group.hospitalId || idx}
                          style={{
                            position: 'relative',
                            marginTop: isClosest ? 10 : 0,
                            padding: '20px 22px',
                            borderRadius: 16,
                            background: '#FFFFFF',
                            border: isClosest ? '1.5px solid #00B875' : `1.5px solid ${cardBorderColor}`,
                            boxShadow: isClosest ? '0 4px 16px rgba(0, 184, 117, 0.08)' : '0 2px 12px rgba(0,0,0,0.03)',
                            transition: 'all 0.25s ease'
                          }}
                        >
                          {/* Closest Badge: Top-Right floating pill matching "আজ খোলা" style */}
                          {isClosest && (
                            <div
                              style={{
                                position: 'absolute',
                                top: '-11px',
                                right: '14px',
                                background: '#059669',
                                color: '#FFFFFF',
                                fontSize: '11.5px',
                                fontWeight: 600,
                                lineHeight: 1.3,
                                padding: '3px 10px',
                                borderRadius: '999px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                boxShadow: '0 2px 6px rgba(5, 150, 105, 0.28)',
                                letterSpacing: '0.01em',
                                whiteSpace: 'nowrap',
                                WebkitFontSmoothing: 'antialiased',
                                zIndex: 2
                              }}
                            >
                              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#A7F3D0', display: 'inline-block', flexShrink: 0 }} />
                              <span>নিকটতম</span>
                            </div>
                          )}
                          {/* Hospital Header */}
                          <div className="d-flex align-items-start justify-content-between flex-wrap gap-2 mb-3">
                            <div className="d-flex align-items-start gap-3">
                              <div style={{
                                width: 44,
                                height: 44,
                                borderRadius: 12,
                                background: '#E8F8F2',
                                color: primaryGreen,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                border: '1px solid #A7F3D0'
                              }}>
                                <IconBuildingHospital size={22} />
                              </div>
                              <div>
                                <h4 style={{ fontSize: 16.5, fontWeight: 900, color: darkTextColor, margin: '0 0 4px 0' }}>
                                  {group.chamber_name || group.name || group.hospital_name || group.hospitalName || 'চেম্বার'}
                                </h4>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: mutedTextColor, fontSize: 13, fontWeight: 600 }}>
                                  <IconMapPin size={14} color={primaryGreen} style={{ flexShrink: 0 }} />
                                  <span>{group.address}</span>
                                </div>
                              </div>
                            </div>

                            <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'nowrap' }}>
                              {distanceKm !== null && (
                                <span style={{
                                  flex: 1.2,
                                  background: '#ECFDF5',
                                  color: '#059669',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  padding: '5px 6px',
                                  borderRadius: 8,
                                  border: '1px solid #A7F3D0',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: 3,
                                  whiteSpace: 'nowrap'
                                }}>
                                  <IconNavigation size={11} color="#059669" style={{ flexShrink: 0 }} />
                                  <span>{formatDistance(distanceKm)} দূরে</span>
                                </span>
                              )}
                              {directionsUrl && (
                                <a
                                  href={directionsUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    flex: 1,
                                    background: '#F0F9FF',
                                    color: '#0284C7',
                                    fontSize: 11,
                                    fontWeight: 700,
                                    padding: '5px 6px',
                                    borderRadius: 8,
                                    border: '1px solid #BAE6FD',
                                    textDecoration: 'none',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 3,
                                    whiteSpace: 'nowrap'
                                  }}
                                  title="গুগল ম্যাপে দিকনির্দেশনা দেখুন"
                                >
                                  <IconNavigation size={11} style={{ flexShrink: 0 }} />
                                  <span>দিকনির্দেশনা</span>
                                </a>
                              )}
                              {group.is_personal && (
                                <span style={{
                                  flex: 1,
                                  background: '#EFF6FF',
                                  color: '#1D4ED8',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  padding: '5px 6px',
                                  borderRadius: 8,
                                  border: '1px solid #DBEAFE',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  whiteSpace: 'nowrap'
                                }}>
                                  ব্যক্তিগত চেম্বার
                                </span>
                              )}
                              {group.schedules.length > 1 && (
                                <span style={{
                                  flex: 1,
                                  background: '#F1F5F9',
                                  color: '#334155',
                                  fontSize: 11,
                                  fontWeight: 800,
                                  padding: '5px 6px',
                                  borderRadius: 8,
                                  border: '1px solid #E2E8F0',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  whiteSpace: 'nowrap'
                                }}>
                                  {group.schedules.length}টি সময়সূচি
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Visiting Schedules list */}
                          <div className="d-flex flex-column gap-2">
                            {group.schedules.map((sch, sIdx) => {
                              const rawFeeBn = sch?.fee_formatted_bn || (sch?.fee ? toBnNum(sch.fee) : (doctor?.fee ? toBnNum(doctor.fee) : ''))
                              const feeDisplay = rawFeeBn ? (String(rawFeeBn).includes('৳') ? String(rawFeeBn) : `৳${rawFeeBn}`) : ''
                              const dayBn = sch?.day_bn || sch?.day || (sch?.day ? translateMetadata(sch.day, language, t) : 'সাপ্তাহিক দিন')
                              const timeDisplay = sch?.formatted_time || (sch?.start_time ? `${sch.start_time} - ${sch.end_time}` : '')
                              
                              // Check if this schedule is for today
                              const todayDayEn = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(new Date()).toLowerCase()
                              const dayEnFromBnMap = {
                                'শনিবার': 'saturday', 'রবিবার': 'sunday', 'রবি': 'sunday', 'সোমবার': 'monday', 'সোম': 'monday',
                                'মঙ্গলবার': 'tuesday', 'মঙ্গল': 'tuesday', 'বুধবার': 'wednesday', 'বুধ': 'wednesday',
                                'বৃহস্পতিবার': 'thursday', 'বৃহস্পতি': 'thursday', 'শুক্রবার': 'friday', 'শুক্র': 'friday'
                              }
                              const schDayRaw = (sch?.day || '').trim().toLowerCase()
                              const schDayBnClean = (sch?.day_bn || '').trim()
                              const isToday = sch?.is_today === true ||
                                schDayRaw === todayDayEn ||
                                dayEnFromBnMap[schDayBnClean] === todayDayEn ||
                                dayEnFromBnMap[schDayRaw] === todayDayEn

                              return (
                                <div
                                  key={sch?.id || sIdx}
                                  className={`doc-schedule-card ${isToday ? 'is-today-card' : ''}`}
                                  style={{
                                    position: 'relative',
                                    ...(isToday ? {
                                      background: '#F0FDF4',
                                      borderColor: '#86EFAC',
                                      boxShadow: '0 4px 14px rgba(16, 185, 129, 0.08)'
                                    } : {})
                                  }}
                                >
                                  {/* Responsive Today Badge: Left-top on desktop, Right-top on mobile */}
                                  {isToday && (
                                    <div
                                      className="doc-today-badge"
                                      style={{
                                        position: 'absolute',
                                        top: '-11px',
                                        background: '#059669',
                                        color: '#FFFFFF',
                                        fontSize: '11.5px',
                                        fontWeight: 600,
                                        lineHeight: 1.3,
                                        padding: '3px 10px',
                                        borderRadius: '999px',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '5px',
                                        boxShadow: '0 2px 6px rgba(5, 150, 105, 0.28)',
                                        fontFamily: "'Hind Siliguri', sans-serif",
                                        letterSpacing: '0.01em',
                                        whiteSpace: 'nowrap',
                                        WebkitFontSmoothing: 'antialiased',
                                        zIndex: 2
                                      }}
                                    >
                                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#A7F3D0', display: 'inline-block', flexShrink: 0 }} />
                                      <span>আজ খোলা</span>
                                    </div>
                                  )}

                                  {/* Top / Left Group: Day + Time + Desktop Fee */}
                                  <div className="doc-schedule-left">
                                    {/* Day Badge */}
                                    <span className="doc-schedule-day" style={isToday ? { borderColor: '#86EFAC', color: '#047857' } : {}}>
                                      <IconCalendarEvent size={14} color={primaryGreen} />
                                      <span>{dayBn}</span>
                                    </span>

                                    {/* Time */}
                                    {timeDisplay && (
                                      <div className="doc-schedule-time">
                                        <IconClock size={14} color={primaryGreen} />
                                        <span>
                                          {timeDisplay}
                                        </span>
                                      </div>
                                    )}

                                    {/* Fee Tag on Desktop */}
                                    {feeDisplay && (
                                      <span className="doc-schedule-fee d-none d-sm-inline-flex">
                                        {feeDisplay} ফি
                                      </span>
                                    )}
                                  </div>

                                  {/* Bottom / Right Group: Mobile Fee + Booking Button */}
                                  <div className="doc-schedule-right">
                                    {/* Fee Tag on Mobile */}
                                    {feeDisplay ? (
                                      <span className="doc-schedule-fee d-inline-flex d-sm-none">
                                        {feeDisplay} ফি
                                      </span>
                                    ) : <div className="d-sm-none" />}

                                    {/* Booking Button */}
                                    <button 
                                      type="button"
                                      onClick={() => handleBook(sch?.id)}
                                      className="doc-schedule-btn"
                                    >
                                      <IconCalendarEvent size={15} color="white" />
                                      <span>অ্যাপয়েন্টমেন্ট নিন</span>
                                    </button>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )})}
                      {groupedChambers.length === 0 && (
                        isBackgroundFetching ? (
                          <div className="d-flex flex-column gap-3">
                            {[1, 2].map((n) => (
                              <div key={n} style={{ padding: '20px 22px', borderRadius: 16, background: '#FFFFFF', border: `1.5px solid ${cardBorderColor}` }}>
                                <div className="d-flex gap-3 align-items-center mb-3">
                                  <div style={{ width: 44, height: 44, borderRadius: 12, background: '#F1F5F9' }} className="placeholder-glow">
                                    <span className="placeholder w-100 h-100" style={{ borderRadius: 12 }} />
                                  </div>
                                  <div className="flex-grow-1 placeholder-glow">
                                    <span className="placeholder col-6 mb-1" />
                                    <span className="placeholder col-4 d-block" />
                                  </div>
                                </div>
                                <div className="placeholder-glow">
                                  <span className="placeholder col-12" style={{ height: 38, borderRadius: 8 }} />
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div style={{ textAlign: 'center', padding: '36px 20px', background: '#F8FAFC', borderRadius: 16, border: '1px dashed #CBD5E1', color: '#64748B' }}>
                            <IconBuildingHospital size={32} color="#94A3B8" style={{ marginBottom: 8 }} />
                            <p style={{ margin: 0, fontWeight: 700, fontSize: 14 }}>ডাক্তারের কোনো চেম্বার তথ্য পাওয়া যায়নি</p>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}

                {/* 3. Experience Section */}
                {activeTab === 'experience' && (
                  <div id="section-experience" className="tab-body-section animate-tab-view">
                    <div className="d-flex align-items-center gap-2 mb-3">
                      <IconBriefcase size={22} color={primaryGreen} />
                      <h3 style={{ fontSize: 19, fontWeight: 950, color: darkTextColor, margin: 0 }}>
                        Experience
                      </h3>
                    </div>

                    <div className="d-flex flex-column gap-3">
                      {Array.isArray(doctor?.experiences) && doctor.experiences.length > 0 ? (
                        doctor.experiences.map((exp, idx) => {
                          const isPresent = Boolean(
                            exp?.is_current ||
                            exp?.currently_working ||
                            (typeof exp?.period === 'string' && /present|বর্তমান/i.test(exp.period)) ||
                            (typeof exp?.end_date === 'string' && /present|বর্তমান/i.test(exp.end_date)) ||
                            (typeof exp?.to_date === 'string' && /present|বর্তমান/i.test(exp.to_date))
                          )

                          return (
                            <div
                              key={exp.id || idx}
                              style={{
                                padding: '18px 20px 16px',
                                background: isPresent ? '#F0FDF4' : '#F8FAFC',
                                borderRadius: 16,
                                border: isPresent ? '1.5px solid #00B875' : `1px solid ${cardBorderColor}`,
                                boxShadow: isPresent ? '0 4px 14px rgba(0, 184, 117, 0.08)' : 'none',
                                position: 'relative',
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: 14
                              }}
                            >
                              {/* Top Right Floating Badge (Exact same style as 'প্রস্তাবিত') */}
                              {isPresent && (
                                <div
                                  style={{
                                    position: 'absolute',
                                    top: '-10px',
                                    right: '20px',
                                    background: '#00B875',
                                    color: '#FFFFFF',
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    padding: '2px 10px',
                                    borderRadius: '6px',
                                    boxShadow: '0 2px 6px rgba(0, 184, 117, 0.25)',
                                    fontFamily: "'Hind Siliguri', sans-serif"
                                  }}
                                >
                                  বর্তমানে কর্মরত আছেন
                                </div>
                              )}

                              <div style={{
                                width: 40,
                                height: 40,
                                borderRadius: 12,
                                background: isPresent ? '#FFFFFF' : lightGreenBg,
                                border: isPresent ? '1px solid #A7F3D0' : 'none',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                marginTop: 2,
                                color: primaryGreen
                              }}>
                                <IconBriefcase size={20} />
                              </div>

                              <div className="flex-grow-1">
                                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-1">
                                  <h5 style={{ fontSize: 16, fontWeight: 600, color: darkTextColor, margin: 0 }}>
                                    {exp.designation || 'Specialist Doctor'}
                                  </h5>
                                  {exp.duration && (
                                    <span style={{ fontSize: 12, fontWeight: 500, color: primaryGreen, background: isPresent ? '#DCFCE7' : lightGreenBg, padding: '3px 10px', borderRadius: 20 }}>
                                      {exp.duration}
                                    </span>
                                  )}
                                </div>
                                <div style={{ fontSize: 14, fontWeight: 500, color: primaryGreen, margin: '0 0 4px' }}>
                                  {exp.hospital_name || 'Hospital / Institute'}
                                </div>
                                {exp.department && (
                                  <div style={{ margin: '0 0 6px 0' }}>
                                    <span style={{
                                      background: '#00B875',
                                      color: 'white',
                                      fontSize: 11.5,
                                      fontWeight: 400,
                                      padding: '2px 8px',
                                      borderRadius: 4,
                                      display: 'inline-block',
                                      fontFamily: "'Hind Siliguri', sans-serif"
                                    }}>
                                      {exp.department}
                                    </span>
                                  </div>
                                )}
                                <div className="d-flex align-items-center gap-3 flex-wrap text-muted" style={{ fontSize: 12.5, fontWeight: 400 }}>
                                  {exp.period && <span>📅 {exp.period}</span>}
                                  {exp.address && <span>📍 {exp.address}</span>}
                                </div>
                              </div>
                            </div>
                          )
                        })
                      ) : (
                        <div style={{ padding: '24px', textAlign: 'center', background: '#F8FAFC', borderRadius: 12, border: `1px solid ${cardBorderColor}` }}>
                          <span style={{ fontSize: 14, fontWeight: 600, color: mutedTextColor }}>
                            অভিজ্ঞতার বিস্তারিত তথ্য এখনো যুক্ত করা হয়নি।
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 4. Patient Reviews Section */}
                {activeTab === 'reviews' && (
                  <div id="section-reviews" className={`tab-body-section ${isMobileViewport && tabAnimDir ? `doc-swipe-in-${tabAnimDir}` : 'animate-tab-view'}`}>
                    <ReviewList
                      doctorId={doctor?.id || doctor?.public_id || id}
                      title="রোগীর মতামত ও রিভিউ"
                      currentUser={user}
                      isLoggedIn={Boolean(isLoggedIn)}
                      isEligible={Boolean(eligibleAppointment)}
                      hasReviewed={Boolean(effectiveUserExistingReview)}
                      onWriteReview={() => {
                        if (!isLoggedIn) {
                          navigate('/login', { state: { from: window.location.pathname } })
                          return
                        }
                        if (effectiveUserExistingReview) {
                          setSelectedReviewForEdit(effectiveUserExistingReview)
                        } else if (eligibleAppointment) {
                          setSelectedAppointmentForReview(eligibleAppointment)
                        }
                      }}
                      onLoginClick={() => navigate('/login', { state: { from: window.location.pathname } })}
                      onReply={(rev) => setSelectedReviewForReply(rev)}
                      onReport={(rev) => setSelectedReviewForReport(rev)}
                      onEdit={(rev) => setSelectedReviewForEdit((rev && (rev.id || rev.public_id) ? rev : null) || effectiveUserExistingReview)}
                      onDelete={handleDeleteReview}
                    />
                  </div>
                )}

              </div>
            </div>
          </Col>
        </Row>

        {/* ================= RELATED DOCTORS (INTERNAL LINKING SEO DISCOVERY) ================= */}
        {relatedDoctors && relatedDoctors.length > 0 && (
          <section className="doc-detail-related-section mt-4 mt-lg-5 pt-3 pt-lg-4 border-top">
            <div className="mb-3 mb-lg-4">
              <div className="d-flex justify-content-between align-items-center gap-2" style={{ marginBottom: 4 }}>
                <h3 style={{ fontSize: 'clamp(17px, 3.8vw, 20px)', fontWeight: 900, color: darkTextColor, margin: 0, display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span>সম্পর্কিত বিশেষজ্ঞ ডাক্তারগণ</span>
                  {relatedDoctors.length > 0 && (
                    <span style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: primaryGreen,
                      background: 'rgba(0, 184, 117, 0.1)',
                      padding: '2px 8px',
                      borderRadius: 12,
                      display: 'inline-flex',
                      alignItems: 'center'
                    }}>
                      {toBnNum(relatedTotalCount || relatedDoctors.length)} জন
                    </span>
                  )}
                </h3>

                {doctor?.specialty?.slug && (
                  <button
                    type="button"
                    onClick={() => navigate(`/specialties/${doctor.specialty.slug}`)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: primaryGreen,
                      fontWeight: 800,
                      fontSize: 13.5,
                      textDecoration: 'underline',
                      textUnderlineOffset: 3,
                      cursor: 'pointer',
                      padding: 0,
                      whiteSpace: 'nowrap',
                      flexShrink: 0
                    }}
                  >
                    সব দেখুন
                  </button>
                )}
              </div>

              <p style={{
                fontSize: 12.5,
                color: mutedTextColor,
                margin: 0,
                fontWeight: 600,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                {specialtyName} বিভাগের অন্যান্য বিশেষজ্ঞ ডাক্তার
              </p>
            </div>

            <Row className="g-3 g-md-4">
              {(showAllRelated ? relatedDoctors : relatedDoctors.slice(0, 3)).map((relDoc, idx) => (
                <Col key={relDoc.id || idx} xs={12} sm={6} md={6} lg={4} xl={4}>
                  <DoctorCard doctor={relDoc} viewMode="grid" userLocation={userLocation} />
                </Col>
              ))}
            </Row>

            {relatedDoctors.length > 3 && (
              <div className="d-flex justify-content-center mt-4">
                <button
                  type="button"
                  onClick={() => setShowAllRelated(prev => !prev)}
                  style={{
                    background: '#FFFFFF',
                    border: '1.5px solid #E2E8F0',
                    borderRadius: 10,
                    color: '#334155',
                    fontWeight: 700,
                    fontSize: 14,
                    padding: '9px 24px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    cursor: 'pointer',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = primaryGreen
                    e.currentTarget.style.color = primaryGreen
                    e.currentTarget.style.background = 'rgba(0, 184, 117, 0.04)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#E2E8F0'
                    e.currentTarget.style.color = '#334155'
                    e.currentTarget.style.background = '#FFFFFF'
                  }}
                >
                  {showAllRelated ? 'কম দেখুন' : `আরও ${toBnNum(relatedDoctors.length - 3)} জন দেখুন`}
                </button>
              </div>
            )}
          </section>
        )}
      </Container>

      {/* STICKY MOBILE BOTTOM DOCK (OPTION 1 — NATIVE APP DOCK) */}
      <div className="d-block d-lg-none" style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 1050,
        background: 'rgba(255, 255, 255, 0.96)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderTop: '1px solid rgba(226, 232, 240, 0.95)',
        borderRadius: '18px 18px 0 0',
        padding: '10px 16px calc(10px + env(safe-area-inset-bottom, 0px))',
        boxShadow: '0 -8px 28px rgba(15, 23, 42, 0.08)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
          <div style={{ minWidth: 0 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#64748B', display: 'block', lineHeight: 1.15, marginBottom: 2 }}>
              চেম্বার ফি
            </span>
            {doctor?.fees?.formatted_bn || lowestFee ? (
              <span style={{ fontSize: 19, fontWeight: 900, color: '#0F172A', lineHeight: 1.15, letterSpacing: '-0.02em', display: 'block' }}>
                {doctor?.fees?.formatted_bn
                  ? (String(doctor.fees.formatted_bn).includes('৳') ? doctor.fees.formatted_bn : `৳${doctor.fees.formatted_bn}`)
                  : `৳${toBnNum(lowestFee)}`}
              </span>
            ) : (
              <span style={{ fontSize: 13.5, fontWeight: 700, color: '#64748B' }}>ফি উল্লেখ নেই</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => handleBook()}
            style={{
              flex: 1,
              maxWidth: 230,
              height: 46,
              background: 'linear-gradient(135deg, #00B875 0%, #059669 100%)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: 14,
              padding: '0 18px',
              fontSize: 14.5,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              boxShadow: '0 6px 18px -3px rgba(0, 184, 117, 0.42)',
              fontFamily: 'inherit',
              whiteSpace: 'nowrap',
              cursor: 'pointer'
            }}
          >
            <IconCalendarEvent size={18} stroke={2.2} color="#FFFFFF" />
            <span>অ্যাপয়েন্টমেন্ট নিন</span>
          </button>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .doc-schedule-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 12px 16px;
          border-radius: 12px;
          background: #FAFBFD;
          border: 1px solid #EEF1F6;
          transition: all 0.2s ease;
        }
        .doc-schedule-card:hover {
          border-color: #CBD5E1;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03);
        }
        .doc-schedule-left {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .doc-schedule-day {
          background: #FFFFFF;
          color: #0F172A;
          border: 1.5px solid #CBD5E1;
          border-radius: 8px;
          padding: 4px 10px;
          font-size: 12.5px;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          flex-shrink: 0;
        }
        .doc-schedule-time {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          color: #334155;
          font-size: 13px;
          font-weight: 700;
        }
        .doc-schedule-fee {
          background: #E8F8F2;
          color: #00B875;
          border-radius: 6px;
          padding: 4px 10px;
          font-size: 12px;
          font-weight: 800;
          border: 1px solid #A7F3D0;
          align-items: center;
        }
        .doc-schedule-right {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }
        .doc-schedule-btn {
          padding: 8px 18px;
          border-radius: 10px;
          border: none;
          background: #00B875;
          color: white;
          font-size: 13px;
          font-weight: 900;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          box-shadow: 0 2px 8px rgba(0, 184, 117, 0.25);
          transition: all 0.2s ease;
          font-family: inherit;
          white-space: nowrap;
        }
        .doc-schedule-btn:hover {
          background: #059669;
          transform: translateY(-1px);
        }

        .doc-today-badge {
          left: 16px;
          right: auto;
        }

        @media (max-width: 576px) {
          .doc-today-badge {
            left: auto;
            right: 14px;
          }
          .doc-schedule-card {
            flex-direction: column;
            align-items: stretch;
            gap: 10px;
            padding: 12px 14px;
          }
          .doc-schedule-left {
            flex-wrap: nowrap;
            justify-content: space-between;
            width: 100%;
            gap: 6px;
          }
          .doc-schedule-day {
            padding: 3px 8px;
            font-size: 11.5px;
            gap: 4px;
            flex-shrink: 0;
            white-space: nowrap;
          }
          .doc-schedule-time {
            font-size: 11.8px;
            gap: 4px;
            white-space: nowrap;
            min-width: 0;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .doc-schedule-right {
            justify-content: space-between;
            width: 100%;
            padding-top: 6px;
            border-top: 1px dashed #E2E8F0;
          }
        }

        @keyframes fadeInTab {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes docTabSlideFromRight {
          from { opacity: 0; transform: translateX(18px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes docTabSlideFromLeft {
          from { opacity: 0; transform: translateX(-18px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .animate-tab-view {
          animation: fadeInTab 0.3s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }
        .doc-swipe-in-left {
          animation: docTabSlideFromRight 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .doc-swipe-in-right {
          animation: docTabSlideFromLeft 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .tab-icon-wrap {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-right: 6px;
          flex-shrink: 0;
        }
        .tab-text-label-desktop {
          display: inline;
          white-space: nowrap;
        }
        .tab-text-label-mobile {
          display: none;
        }

        .btn-share-profile:hover {
          background: #D1FAE5 !important;
        }
        .btn-book-now:hover {
          background: #009E64 !important;
        }

        @media (max-width: 991px) {
          .db-topbar, .db-main-header, .navbar, .doc-detail-breadcrumb, footer {
            display: none !important;
          }
          .page-wrapper {
            padding-top: 0 !important;
          }
          .doc-detail-container {
            padding-top: 0 !important;
            padding-left: 0 !important;
            padding-right: 0 !important;
            padding-bottom: 85px !important;
          }
          .doc-detail-mobile-card-inner {
            border-radius: 0 !important;
            border-left: none !important;
            border-right: none !important;
            margin-bottom: 8px !important;
          }
          .right-main-card {
            padding: 16px 14px !important;
            border-radius: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }
          .top-menu-tabs-wrapper {
            margin: 0 0 16px 0 !important;
            padding: 4px !important;
            background: #F1F5F9 !important;
            border-radius: 99px !important;
          }
          .top-menu-tabs-wrapper .nav {
            gap: 4px !important;
            justify-content: space-between !important;
            width: 100% !important;
          }
          .top-menu-tabs-wrapper .nav-item {
            flex: 1 1 0px !important;
            min-width: 0 !important;
            text-align: center !important;
          }
          .top-menu-tabs-wrapper .nav-link {
            font-size: 13px !important;
            font-weight: 700 !important;
            padding: 8px 4px !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            border-radius: 99px !important;
            text-align: center !important;
            width: 100% !important;
          }
          .tab-icon-wrap {
            display: none !important;
          }
          .tab-text-label-desktop {
            display: none !important;
          }
          .tab-text-label-mobile {
            display: inline !important;
            overflow: visible !important;
            text-overflow: clip !important;
            white-space: nowrap !important;
            font-size: 13px !important;
            text-align: center !important;
          }
          .doc-detail-related-section {
            padding-left: 14px !important;
            padding-right: 14px !important;
            margin-top: 24px !important;
            margin-bottom: 24px !important;
          }
          .doc-detail-related-section .row {
            margin-left: 0 !important;
            margin-right: 0 !important;
          }
          .doc-detail-related-section [class*="col-"] {
            padding-left: 0 !important;
            padding-right: 0 !important;
          }
        }
      ` }} />

      {/* Review Modals */}
      <ReviewReplyModal
        show={Boolean(selectedReviewForReply)}
        onHide={() => setSelectedReviewForReply(null)}
        review={selectedReviewForReply}
        responderType="doctor"
        responderId={doctor?.id || doctor?.public_id}
      />

      <ReviewReportModal
        show={Boolean(selectedReviewForReport)}
        onHide={() => setSelectedReviewForReport(null)}
        review={selectedReviewForReport}
      />

      <ReviewFormModal
        show={Boolean(selectedReviewForEdit || selectedAppointmentForReview)}
        onHide={() => {
          setSelectedReviewForEdit(null)
          setSelectedAppointmentForReview(null)
        }}
        reviewType="doctor"
        doctor={doctor}
        appointment={selectedAppointmentForReview || eligibleAppointment}
        existingReview={selectedReviewForEdit}
      />

      <ShareModal show={shareModalOpen} onHide={closeShareModal} shareData={shareData} />
    </div>
  )
}

// Wrap with ErrorBoundary to catch any UI errors gracefully
export default function DoctorDetailPage() {
  return (
    <ErrorBoundary>
      <DoctorDetailPageContent />
    </ErrorBoundary>
  )
}
