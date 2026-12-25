import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useParams, useNavigate } from 'react-router-dom'
import { Container, Row, Col, Nav, Modal } from 'react-bootstrap'
import { useQueryClient } from '@tanstack/react-query'
import useHospitalDetail from '../hooks/useHospitalDetail'
import { getDoctors } from '../api/doctorApi'
import DoctorCard from '../components/common/DoctorCard'
import CompactHospitalCard from '../components/common/CompactHospitalCard'
import '../components/common/doctorDiscovery.css'
import useHospitalRelated from '../hooks/useHospitalRelated'
import { HospitalDetailSkeleton, DoctorCardSkeleton } from '../components/common/Skeletons'
import BreadcrumbHUD from '../components/common/BreadcrumbHUD'
import { ReviewList, ReviewReplyModal, ReviewReportModal, ReviewFormModal } from '../components/reviews'
import { useDeleteReview, useHospitalReviews, DEFAULT_PUBLIC_REVIEW_PARAMS } from '../features/reviews/useReviews'
import { calculateRatingSummary } from '../features/reviews/mappers'
import { useDialog } from '../hooks/useDialog'
import { DIALOG_MESSAGES, DIALOG_BUTTONS } from '../utils/dialogMessages'
import SeoHead from '../components/common/SeoHead'
import NotFoundEntityState from '../components/common/NotFoundEntityState'
import { buildHospitalSchema } from '../utils/schemaBuilder'
import { getMediaUrl, DEFAULT_HOSPITAL_IMAGE } from '../utils/mediaUtils'
import { safeHttpUrl } from '../utils/sanitizeHtml'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../context/ThemeContext'
import { useFavorites } from '../context/FavoritesContext'
import { useAuth } from '../context/AuthContext'
import useShare from '../hooks/useShare'
import useTabSwipe from '../hooks/useTabSwipe'
import { useBottomSheetGestures, animateBottomSheetClose } from '../hooks/useBottomSheetGestures'
import ShareModal from '../components/common/ShareModal'
import ImageLightbox from '../components/common/ImageLightbox'
import VerifiedBadge from '../components/common/VerifiedBadge'
import useUserLocation from '../hooks/useUserLocation'
import { addRecentlyViewedHospital } from '../utils/recentlyViewedHospitals'
import { calculateDistance, formatDistance, getGoogleMapsDirectionsUrl } from '../utils/geoUtils'
import { 
  IconHeart, IconShare, IconCircleCheckFilled, IconMapPin, IconClock, 
  IconPhone, IconWorld, IconStar, IconUsers, IconBed, 
  IconAmbulance, IconStethoscope, IconMicroscope,
  IconChevronRight, IconPhoto,
  IconCalendarEvent, IconCheck,
  IconScissors, IconEye, IconBuildingHospital, IconSend, IconLayoutGrid, IconActivity, IconPlus, IconX, IconSearch, IconMail, IconCompass, IconBrandLinkedin, IconBrandX, IconBrandYoutube, IconBrandFacebook,
  IconNavigation, IconArrowLeft, IconArrowRight, IconZoomIn
} from '@tabler/icons-react'

const DEMO_BANNER = DEFAULT_HOSPITAL_IMAGE

const enToBnDigits = { '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪', '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯' }
const toBengaliNumber = (str) => (str !== null && str !== undefined && str !== '') ? String(str).replace(/\d/g, d => enToBnDigits[d] || d) : ''

function HospitalDetailPage() {
  const { district, upazila, slug, id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { isHospitalFavorite, toggleFavoriteHospital } = useFavorites()
  const { user } = useAuth() || {}
  const { triggerShare, shareModalOpen, shareData, closeShareModal } = useShare()
  const { t, i18n } = useTranslation()
  const language = i18n.language
  const { theme } = useTheme()

  const handleBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1)
    } else {
      const savedQuery = sessionStorage.getItem('hospitals_filter_query')
      navigate(savedQuery ? `/hospitals?${savedQuery}` : '/hospitals')
    }
  }

  const [deptModalOpen, setDeptModalOpen] = useState(false)
  const [isDeptSheetExpanded, setIsDeptSheetExpanded] = useState(false)
  const isDeptSheetExpandedRef = useRef(false)
  const lastDeptDragEndTimeRef = useRef(0)
  const deptSheetRef = useRef(null)
  const deptOverlayRef = useRef(null)
  const deptBodyRef = useRef(null)

  useEffect(() => {
    isDeptSheetExpandedRef.current = isDeptSheetExpanded
  }, [isDeptSheetExpanded])

  const closeDeptModal = useCallback(() => {
    animateBottomSheetClose({
      sheetRef: deptSheetRef,
      overlayRef: deptOverlayRef,
      onDone: () => {
        setDeptModalOpen(false)
        setIsDeptSheetExpanded(false)
        isDeptSheetExpandedRef.current = false
        setDeptSearchQuery('')
      },
    })
  }, [])

  // ── YOUTUBE-STYLE 2-STAGE SNAP & SCROLL-AWARE FORCE-DISMISS GESTURES FOR ALL DEPARTMENTS DRAWER ──
  useBottomSheetGestures({
    isOpen: deptModalOpen,
    sheetRef: deptSheetRef,
    overlayRef: deptOverlayRef,
    bodyRef: deptBodyRef,
    isExpandedRef: isDeptSheetExpandedRef,
    setIsExpanded: setIsDeptSheetExpanded,
    lastDragEndTimeRef: lastDeptDragEndTimeRef,
    onClose: closeDeptModal,
    handleSelectors: ['.hosp-dept-drag-zone', '.hosp-dept-header'],
    excludeSelectors: ['.hosp-dept-header button'],
  })

  // Review Module Modal States
  const [selectedReviewForReply, setSelectedReviewForReply] = useState(null)
  const [selectedReviewForReport, setSelectedReviewForReport] = useState(null)
  const [selectedReviewForEdit, setSelectedReviewForEdit] = useState(null)
  const [isWriteReviewOpen, setIsWriteReviewOpen] = useState(false)
  const [isMobileHeaderScrolled, setIsMobileHeaderScrolled] = useState(false)

  useEffect(() => {
    let rafId = null
    const onScroll = () => {
      if (rafId) return
      rafId = requestAnimationFrame(() => {
        rafId = null
        setIsMobileHeaderScrolled(window.scrollY > 180)
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [])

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
          message: DIALOG_MESSAGES.ERROR.message,
        })
      }
    }
  }
  const [deptSearchQuery, setDeptSearchQuery] = useState('')

  const { hospital, loading: loadingHeader, error: errorHeader, refetch: refetchHospital } = useHospitalDetail({ district, upazila, slug, id })
  const { location: userLocation } = useUserLocation()

  useEffect(() => {
    if (!loadingHeader && !errorHeader && hospital && (hospital.id || hospital.public_id || hospital.slug)) {
      addRecentlyViewedHospital(hospital)
    }
  }, [loadingHeader, errorHeader, hospital?.id, hospital?.public_id, hospital?.slug])

  const effectiveDistance = useMemo(() => {
    if (hospital?.distance_km !== undefined && hospital?.distance_km !== null) return hospital.distance_km
    if (userLocation?.latitude && userLocation?.longitude && hospital?.latitude && hospital?.longitude) {
      return calculateDistance(userLocation.latitude, userLocation.longitude, hospital.latitude, hospital.longitude)
    }
    return null
  }, [hospital?.distance_km, hospital?.latitude, hospital?.longitude, userLocation])

  const distanceText = effectiveDistance !== null ? formatDistance(effectiveDistance, { locale: 'bn' }) : null

  const hospitalIdentifier = hospital?.slug || slug || hospital?.public_id || hospital?.id || id
  const {
    doctors: relatedDoctors,
    totalDoctorsCount,
    hasMoreDoctors,
    relatedHospitals,
    loading: loadingRelated,
  } = useHospitalRelated(hospitalIdentifier)
  const displayDoctors = relatedDoctors || []
  const effectiveDoctorsCount = Math.max(
    Number(totalDoctorsCount || 0),
    Number(hospital?.doctors_count || hospital?.doctor_count || 0),
    displayDoctors.length
  )
  const hasMoreHospitalDoctors = Boolean(hasMoreDoctors) || effectiveDoctorsCount > 4

  const prefetchHospitalDoctors = useCallback(() => {
    const hId = hospital?.id || hospital?.public_id || id
    if (!hId) return
    const filters = { hospital_id: String(hId), sort: 'relevance' }
    queryClient.prefetchInfiniteQuery({
      queryKey: ['doctors-infinite', filters],
      queryFn: async ({ pageParam = 1 }) => {
        const res = await getDoctors({ ...filters, page: pageParam, per_page: 6 })
        const raw = res.data
        if (raw?.data && Array.isArray(raw.data)) {
          return {
            doctors: raw.data,
            currentPage: raw.current_page || raw.meta?.current_page || pageParam,
            lastPage:    raw.last_page    || raw.meta?.last_page    || 1,
            total:       raw.total        || raw.meta?.total        || raw.data.length,
          }
        }
        return { doctors: Array.isArray(raw) ? raw : [], currentPage: 1, lastPage: 1, total: Array.isArray(raw) ? raw.length : 0 }
      },
      initialPageParam: 1,
      staleTime: 5 * 60 * 1000,
    })
  }, [hospital?.id, hospital?.public_id, id, queryClient])

  const hospitalDbId = hospital?.id || hospital?.public_id || id
  // Shares exact same Query Key as ReviewList Page 1 -> zero duplicate network request
  const { data: reviewsData } = useHospitalReviews(hospitalDbId, DEFAULT_PUBLIC_REVIEW_PARAMS, { enabled: Boolean(hospitalDbId) })

  const hospitalReviewsList = useMemo(() => {
    if (!reviewsData) return Array.isArray(hospital?.reviews) ? hospital.reviews : []
    return Array.isArray(reviewsData) ? reviewsData : (reviewsData.data || [])
  }, [reviewsData, hospital?.reviews])

  const userHospitalReview = useMemo(() => {
    if (reviewsData?.my_review) return reviewsData.my_review
    if (!user || !hospitalReviewsList.length) return null
    const uId = user.id || user.user_id
    return hospitalReviewsList.find(r => (r.user_id && String(r.user_id) === String(uId)) || (r.reviewer?.id && String(r.reviewer?.id) === String(uId))) || null
  }, [reviewsData?.my_review, user, hospitalReviewsList])

  const ratingSummary = useMemo(() => {
    if (reviewsData?.summary && typeof reviewsData.summary.total === 'number') {
      return {
        total: Number(reviewsData.summary.total) || 0,
        average: Number(reviewsData.summary.average) || 0,
      }
    }
    return calculateRatingSummary(hospitalReviewsList)
  }, [reviewsData?.summary, hospitalReviewsList])

  const averageRating = useMemo(() => {
    if (reviewsData?.summary && typeof reviewsData.summary.total === 'number') {
      const avg = Number(reviewsData.summary.average) || 0
      return reviewsData.summary.total > 0 && avg > 0 ? avg.toFixed(1) : '0.0'
    }
    if (ratingSummary.total > 0 && ratingSummary.average > 0) {
      return ratingSummary.average.toFixed(1)
    }
    if (hospital?.rating_avg && Number(hospital.rating_avg) > 0) {
      return Number(hospital.rating_avg).toFixed(1)
    }
    return '0.0'
  }, [reviewsData?.summary, ratingSummary, hospital?.rating_avg])

  const totalReviewsCount = useMemo(() => {
    if (reviewsData?.summary && typeof reviewsData.summary.total === 'number') {
      return Number(reviewsData.summary.total) || 0
    }
    if (reviewsData?.meta?.total !== undefined && reviewsData?.meta?.total !== null) {
      return Number(reviewsData.meta.total) || 0
    }
    if (hospital?.rating_count || hospital?.review_count || hospital?.reviews_count) {
      return Number(hospital.rating_count || hospital.review_count || hospital.reviews_count)
    }
    return ratingSummary.total || 0
  }, [reviewsData?.summary, reviewsData?.meta?.total, ratingSummary, hospital?.rating_count, hospital?.review_count, hospital?.reviews_count])

  // Pure presentation data derived directly from backend contract + client-side doctor specialties fallback
  const rawDepartments = hospital?.departments || []
  
  // Dynamic departments synthesized from all available doctors if backend list is empty
  const departments = useMemo(() => {
    if (Array.isArray(rawDepartments) && rawDepartments.length > 0) {
      return rawDepartments
    }
    if (Array.isArray(displayDoctors) && displayDoctors.length > 0) {
      const specMap = new Map()
      displayDoctors.forEach(doc => {
        const specName = doc.specialty?.name_bn || doc.specialty?.bangla_name || doc.specialty_name || doc.specialty?.name
        const specId = doc.specialty?.id || doc.specialty_id || specName
        if (specName && !specMap.has(specId)) {
          specMap.set(specId, {
            id: specId,
            specialty_id: doc.specialty?.id || doc.specialty_id || (/^\d+$/.test(String(specId)) ? specId : ''),
            slug: doc.specialty?.slug,
            name: specName,
            name_en: doc.specialty?.name || specName,
            sub: 'বিশেষায়িত চিকিৎসা বিভাগ',
            doctors_count: 1
          })
        } else if (specName && specMap.has(specId)) {
          const item = specMap.get(specId)
          item.doctors_count = (item.doctors_count || 1) + 1
        }
      })
      return Array.from(specMap.values())
    }
    return []
  }, [rawDepartments, displayDoctors])

  const facilities = hospital?.facilities || []
  const photos = hospital?.photos || []
  const badges = hospital?.badges || []
  const stats = hospital?.stats || null
  const facts = hospital?.facts || []
  const socialLinks = useMemo(() => {
    if (Array.isArray(hospital?.social_links) && hospital.social_links.length > 0) {
      return hospital.social_links
    }
    const links = []
    if (hospital?.facebook_url) links.push({ platform: 'facebook', url: hospital.facebook_url })
    if (hospital?.youtube_url) links.push({ platform: 'youtube', url: hospital.youtube_url })
    if (hospital?.twitter_url || hospital?.x_url) links.push({ platform: 'x', url: hospital?.twitter_url || hospital?.x_url })
    if (hospital?.linkedin_url) links.push({ platform: 'linkedin', url: hospital.linkedin_url })
    return links
  }, [hospital?.social_links, hospital?.facebook_url, hospital?.youtube_url, hospital?.twitter_url, hospital?.x_url, hospital?.linkedin_url])

  // UI-only search filter for departments modal
  const filteredDepartments = useMemo(() => {
    if (!deptSearchQuery.trim()) return departments
    const q = deptSearchQuery.toLowerCase()
    return departments.filter(d => 
      (d.name && d.name.toLowerCase().includes(q)) || 
      (d.sub && d.sub.toLowerCase().includes(q))
    )
  }, [deptSearchQuery, departments])

  // UI icon mapper for facilities based on backend semantic icon identifier
  const getFacilityIcon = (iconKey) => {
    switch (iconKey) {
      case 'ambulance': return <IconAmbulance size={24} />
      case 'activity': return <IconActivity size={24} />
      case 'bed': return <IconBed size={24} />
      case 'microscope': return <IconMicroscope size={24} />
      case 'building-hospital': return <IconBuildingHospital size={24} />
      default: return <IconCheck size={24} />
    }
  }

  // UI icon mapper for facts based on backend semantic type identifier
  const getFactIcon = (type) => {
    switch (type) {
      case 'type': return <IconBuildingHospital size={18} />
      case 'beds': return <IconBed size={18} />
      case 'emergency': return <IconPhone size={18} />
      case 'diagnostic': return <IconMicroscope size={18} />
      default: return <IconCheck size={18} />
    }
  }

  // UI icon mapper for social platforms based on backend semantic platform identifier
  const getSocialIcon = (platform) => {
    switch (platform) {
      case 'facebook': return <IconBrandFacebook size={22} />
      case 'youtube': return <IconBrandYoutube size={22} />
      case 'x': return <IconBrandX size={20} />
      case 'linkedin': return <IconBrandLinkedin size={22} />
      default: return <IconWorld size={20} />
    }
  }

  // UI styling mapper for social platforms
  const getSocialStyle = (platform) => {
    switch (platform) {
      case 'facebook': return { bg: '#1877F2', shadow: 'rgba(24, 119, 242, 0.25)', hoverShadow: 'rgba(24, 119, 242, 0.4)' }
      case 'youtube': return { bg: '#FF0000', shadow: 'rgba(255, 0, 0, 0.25)', hoverShadow: 'rgba(255, 0, 0, 0.4)' }
      case 'x': return { bg: '#000000', shadow: 'rgba(0, 0, 0, 0.25)', hoverShadow: 'rgba(0, 0, 0, 0.4)' }
      case 'linkedin': return { bg: '#0A66C2', shadow: 'rgba(10, 102, 194, 0.25)', hoverShadow: 'rgba(10, 102, 194, 0.4)' }
      default: return { bg: '#007A65', shadow: 'rgba(0, 122, 101, 0.25)', hoverShadow: 'rgba(0, 122, 101, 0.4)' }
    }
  }

  const [activeTab, setActiveTab] = useState('summary')
  const [tabAnimDir, setTabAnimDir] = useState('')
  const [lightboxIndex, setLightboxIndex] = useState(null)
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 992 : false
  )
  const activeTabRef = useRef('summary')
  const tabContainerRef = useRef(null)
  const mainContentTopRef = useRef(null)
  const isProgrammaticScroll = useRef(false)
  const scrollTimeout = useRef(null)

  useEffect(() => {
    const handleResize = () => {
      setIsMobileViewport(window.innerWidth < 992)
    }
    window.addEventListener('resize', handleResize, { passive: true })
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const visibleTabs = useMemo(() => {
    const list = [
      { key: 'summary', label: 'ওভারভিউ', icon: <IconLayoutGrid size={17} /> }
    ]
    if (departments.length > 0) {
      list.push({ key: 'department', label: 'বিভাগ সমূহ', icon: <IconStethoscope size={17} /> })
    }
    if (facilities.length > 0) {
      list.push({ key: 'facilities', label: 'সুবিধা সমূহ', icon: <IconStar size={17} /> })
    }
    list.push({ key: 'doctors', label: 'ডাক্তার', icon: <IconUsers size={17} /> })
    if (photos.length > 0) {
      list.push({ key: 'gallery', label: 'গ্যালারি', icon: <IconPhoto size={17} /> })
    }
    list.push({ key: 'reviews', label: 'রিভিউ', icon: <IconStar size={17} /> })
    return list
  }, [departments.length, facilities.length, photos.length])

  const visibleTabKeys = useMemo(() => visibleTabs.map((t) => t.key), [visibleTabs])

  const handleSetActiveTab = useCallback((tab) => {
    if (activeTabRef.current !== tab) {
      activeTabRef.current = tab
      setActiveTab(tab)
    }
  }, [])

  useEffect(() => {
    if (visibleTabKeys.length > 0 && !visibleTabKeys.includes(activeTab)) {
      handleSetActiveTab('summary')
    }
  }, [visibleTabKeys, activeTab, handleSetActiveTab])

  const selectMobileTab = useCallback((nextKey, explicitDir = '') => {
    if (!nextKey || !visibleTabKeys.includes(nextKey)) return
    const currentKey = activeTabRef.current
    if (currentKey === nextKey) return

    let dir = explicitDir
    if (!dir) {
      const currIdx = visibleTabKeys.indexOf(currentKey)
      const nextIdx = visibleTabKeys.indexOf(nextKey)
      if (currIdx !== -1 && nextIdx !== -1) {
        dir = nextIdx > currIdx ? 'left' : 'right'
      }
    }

    setTabAnimDir(dir)
    handleSetActiveTab(nextKey)

    const anchor = mainContentTopRef.current
    if (anchor) {
      // Mobile: Style A top app bar (~58px) + sticky tab bar (~58px) + breathing room (~16px)
      const tabBarEl = document.querySelector('.sticky-tab-bar')
      const stickyOffset = tabBarEl
        ? Math.max(128, Math.ceil(tabBarEl.getBoundingClientRect().bottom) + 14)
        : 132
      const targetTop = anchor.getBoundingClientRect().top + window.pageYOffset - stickyOffset
      if (window.pageYOffset > targetTop + 8) {
        window.scrollTo({
          top: Math.max(0, targetTop),
          behavior: 'smooth'
        })
      }
    }
  }, [visibleTabKeys, handleSetActiveTab])

  const tabSwipeHandlers = useTabSwipe({
    enabled: isMobileViewport,
    tabs: visibleTabKeys,
    activeTab,
    onChangeTab: (nextKey, dir) => selectMobileTab(nextKey, dir),
  })

  const scrollToSection = (sectionId) => {
    if (window.innerWidth < 992) {
      selectMobileTab(sectionId)
      return
    }

    const element = document.getElementById(sectionId);
    if (element) {
      isProgrammaticScroll.current = true;
      handleSetActiveTab(sectionId);

      // Desktop: fixed top header (104px) + sticky tab bar (~56px) + comfortable breathing room (15px) = 175px
      const offset = 175;
      const elementPosition = element.getBoundingClientRect().top + window.pageYOffset;
      const offsetPosition = elementPosition - offset;

      window.scrollTo({
        top: Math.max(0, offsetPosition),
        behavior: 'smooth'
      });

      if (scrollTimeout.current) {
        clearTimeout(scrollTimeout.current);
      }

      scrollTimeout.current = setTimeout(() => {
        isProgrammaticScroll.current = false;
      }, 800);
    }
  };

  useEffect(() => {
    let rafId = null;

    const handleScroll = () => {
      // On mobile (<992px), tabs behave as independent swipeable panels; disable scroll-spy
      if (window.innerWidth < 992 || isProgrammaticScroll.current) return;

      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        if (window.innerWidth < 992 || isProgrammaticScroll.current) return;

        const sections = ['summary', 'department', 'facilities', 'doctors', 'gallery', 'reviews'];
        // Desktop: 104px fixed header + 56px tab bar + buffer = 175px
        const offset = 175;

        let currentActive = 'summary';

        for (const id of sections) {
          const el = document.getElementById(id);
          if (el) {
            const rect = el.getBoundingClientRect();
            if (rect.top <= offset) {
              currentActive = id;
            }
          }
        }

        handleSetActiveTab(currentActive);
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) cancelAnimationFrame(rafId);
      if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
    };
  }, [handleSetActiveTab]);

  // Canonical SEO URL redirect: if navigated via legacy numeric ID or bare ULID (/hospitals/:id), update URL to canonical SEO route
  useEffect(() => {
    if (id && hospital?.slug && hospital?.district_slug && hospital?.upazila_slug) {
      navigate(`/hospitals/${hospital.district_slug}/${hospital.upazila_slug}/${hospital.slug}`, { replace: true })
    }
  }, [id, hospital?.slug, hospital?.district_slug, hospital?.upazila_slug, navigate])

  useEffect(() => {
    if (!activeTab) return;
    if (window.innerWidth >= 992 && isProgrammaticScroll.current) return;
    const container = tabContainerRef.current;
    if (!container) return;

    const activeEl = container.querySelector('.nav-link.active') ||
                     container.querySelector(`[data-rb-event-key="${activeTab}"]`) ||
                     container.querySelector(`[data-key="${activeTab}"]`);
    if (!activeEl) return;

    const parentItem = activeEl.closest('.nav-item') || activeEl;
    const containerWidth = container.offsetWidth;
    const activeWidth = parentItem.offsetWidth;
    const activeLeft = parentItem.offsetLeft;

    if (window.innerWidth < 992) {
      // On mobile, smoothly center the active tab pill so neighboring tabs stay visible as swipe cues
      const centeredScrollLeft = activeLeft - (containerWidth - activeWidth) / 2;
      container.scrollTo({
        left: Math.max(0, centeredScrollLeft),
        behavior: 'smooth'
      });
      return;
    }

    // Desktop: check if the tab is already comfortably visible within container bounds
    const isVisible = (activeLeft >= container.scrollLeft + 8) &&
                      (activeLeft + activeWidth <= container.scrollLeft + containerWidth - 8);

    // ONLY scroll horizontally if the tab is actually hidden or clipped
    if (!isVisible) {
      const targetScrollLeft = activeLeft < container.scrollLeft
        ? activeLeft - 16
        : activeLeft + activeWidth - containerWidth + 16;

      container.scrollTo({
        left: Math.max(0, targetScrollLeft),
        behavior: 'smooth'
      });
    }
  }, [activeTab]);

  const canonicalPath = `/hospitals/${hospital?.district_slug || district || 'bangladesh'}/${hospital?.upazila_slug || upazila || 'general'}/${hospital?.slug || slug || hospital?.id}`

  const getHospitalSchemaType = (type) => {
    const t = String(type || '').toLowerCase()
    if (t.includes('clinic') || t.includes('diagnostic')) return 'MedicalClinic'
    if (t.includes('chamber') || t.includes('group')) return 'PhysicianGroup'
    if (t.includes('business') || t.includes('pharmacy')) return 'MedicalBusiness'
    return 'Hospital'
  }

  const structuredSchema = useMemo(() => {
    return buildHospitalSchema(hospital)
  }, [hospital])

  if (loadingHeader && !hospital) return (
    <div className="page-wrapper" style={{ background: '#F8FAFB', minHeight: '100vh' }}>
       <Container className="py-5">
         <HospitalDetailSkeleton />
       </Container>
    </div>
  )

  if (errorHeader || !hospital) return (
    <div className="page-wrapper">
      <SeoHead
        title="হাসপাতাল পাওয়া যায়নি — Doctor Booklet"
        description="অনুরোধকৃত হাসপাতালের তথ্য খুঁজে পাওয়া যায়নি বা এটি নিষ্ক্রিয় রয়েছে।"
        noIndex={true}
      />
      <NotFoundEntityState
        type="hospital"
        title="হাসপাতাল পাওয়া যায়নি"
        message={errorHeader || 'অনুরোধকৃত হাসপাতালের প্রোফাইলটি বর্তমানে সক্রিয় নেই অথবা লিংকটি পরিবর্তিত হয়েছে।'}
        onRetry={() => refetchHospital && refetchHospital()}
      />
    </div>
  )

  const primaryGreen = '#00B875'
  const textColor = '#1E293B'
  const mutedColor = '#64748B'
  const borderColor = '#E2E8F0'

  return (
    <div className="page-wrapper hospital-detail-page" style={{ background: '#F8FAFB', minHeight: '100vh', paddingBottom: 60, fontFamily: "'Hind Siliguri', sans-serif" }}>
      <SeoHead
        title={`${hospital?.name || 'হাসপাতাল'} — বিস্তারিত ও ডাক্তার তালিকা | Doctor Booklet`}
        description={`${hospital?.name} - ${hospital?.address || 'বাংলাদেশ'}। বিশেষজ্ঞ ডাক্তারদের তালিকা, ওপিডি সিরিয়াল ও ইমার্জেন্সি সেবা।`}
        canonicalUrl={`${window.location.origin}${canonicalPath}`}
        ogImage={hospital?.photo_url ? getMediaUrl(hospital.photo_url) : (hospital?.banner_url ? getMediaUrl(hospital.banner_url) : DEMO_BANNER)}
        ogType="business.business"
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
          height: 56,
          padding: '0 14px',
          gap: 10,
          zIndex: 1060,
          background: isMobileHeaderScrolled ? 'rgba(255, 255, 255, 0.96)' : '#FFFFFF',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: isMobileHeaderScrolled ? '1px solid #E2E8F0' : '1px solid #F1F5F9',
          boxShadow: isMobileHeaderScrolled ? '0 4px 20px rgba(15, 23, 42, 0.06)' : 'none',
          transition: 'background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease',
          transform: 'translateZ(0)',
          WebkitTransform: 'translateZ(0)',
          boxSizing: 'border-box'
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
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#0F172A',
            cursor: 'pointer',
            flexShrink: 0,
            transition: 'background-color 0.15s ease'
          }}
        >
          <IconArrowLeft size={19} stroke={2.2} />
        </button>

        {/* Center-Left: Spacious Native App Title (Transitions to Hospital Name on Scroll) */}
        <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
          {isMobileHeaderScrolled && hospital?.name ? (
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
                {hospital.name}
              </span>
              {(hospital?.district?.name || hospital?.hospital_type) && (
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
                  {hospital?.district?.name || hospital?.hospital_type}
                </span>
              )}
            </div>
          ) : (
            <h2
              style={{
                fontSize: 16,
                fontWeight: 800,
                color: '#0F172A',
                margin: 0,
                lineHeight: 1.2,
                letterSpacing: '-0.01em',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              হাসপাতাল প্রোফাইল
            </h2>
          )}
        </div>

        {/* Right Action Icons: Favorite + Share */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {/* Favorite */}
          <button
            type="button"
            onClick={() => hospital && toggleFavoriteHospital(hospital)}
            aria-label="পছন্দ তালিকা"
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: hospital && isHospitalFavorite(hospital.id) ? '#FEE2E2' : '#F1F5F9',
              border: 'none',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: hospital && isHospitalFavorite(hospital.id) ? '#EF4444' : '#334155',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <IconHeart
              size={18}
              stroke={2}
              fill={hospital && isHospitalFavorite(hospital.id) ? '#EF4444' : 'none'}
              color={hospital && isHospitalFavorite(hospital.id) ? '#EF4444' : '#334155'}
            />
          </button>

          {/* Share */}
          <button
            type="button"
            onClick={() => hospital && triggerShare({
              title: hospital.name,
              text: (hospital.address || 'হাসপাতাল') + ' | Doctor Booklet',
              url: window.location.href,
              image: hospital.logo_url || hospital.photo_url || hospital.banner_url || DEMO_BANNER,
              card: {
                type: 'hospital',
                name: hospital.name,
                subtitle: hospital.hospital_type || hospital.type || 'হাসপাতাল ও ডায়াগনস্টিক',
                location: hospital.address || hospital.district?.name || '',
                hotline: hospital.hotline || hospital.phone || '',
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
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#059669',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <IconShare size={18} stroke={2} />
          </button>
        </div>
      </div>
      
      {/* 1. Breadcrumbs (Desktop Only — Seamless on page background) */}
      <div className="d-none d-lg-block" style={{ background: 'transparent', padding: '16px 0 12px' }}>
        <Container>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700 }}>
            <span style={{ color: primaryGreen, cursor: 'pointer' }} onClick={() => navigate('/')}>হোম</span>
            <IconChevronRight size={14} color={mutedColor} />
            <span style={{ color: primaryGreen, cursor: 'pointer' }} onClick={() => {
              const savedQuery = sessionStorage.getItem('hospitals_filter_query')
              navigate(savedQuery ? `/hospitals?${savedQuery}` : '/hospitals')
            }}>হাসপাতাল</span>
            <IconChevronRight size={14} color={mutedColor} />
            {hospital?.district?.name && (
              <>
                <span style={{ color: primaryGreen, cursor: 'pointer' }} onClick={() => navigate(`/hospitals?district_id=${hospital.district.id}`)}>{hospital.district.name}</span>
                <IconChevronRight size={14} color={mutedColor} />
              </>
            )}
            {hospital?.upazila?.name && (
              <>
                <span style={{ color: primaryGreen, cursor: 'pointer' }} onClick={() => navigate(`/hospitals?upazila_id=${hospital.upazila.id}`)}>{hospital.upazila.name}</span>
                <IconChevronRight size={14} color={mutedColor} />
              </>
            )}
            <span style={{ color: mutedColor }}>{hospital?.name}</span>
          </div>
        </Container>
      </div>

      {/* 2. Desktop Hero Banner (Desktop Only — Clean Contained Rounded Hero) */}
      <section className="hospital-hero-banner d-none d-lg-block" style={{ position: 'relative', marginBottom: 0 }}>
        <Container>
          {/* Cover Photo Container */}
          <div
            role="img"
            aria-label={`${hospital?.name} — কভার ফটো`}
            style={{
              position: 'relative',
              width: '100%',
              minHeight: 380,
              height: 'clamp(360px, 36vw, 430px)',
              background: '#0F172A',
              borderRadius: 18,
              overflow: 'hidden',
              border: '1px solid #E2E8F0',
              boxShadow: '0 8px 28px rgba(15, 23, 42, 0.08)',
              display: 'flex',
              alignItems: 'flex-end'
            }}
          >
          {/* Background Image */}
          <img
            src={hospital?.banner_url || hospital?.photo_url || DEMO_BANNER}
            alt={`${hospital?.name || 'হাসপাতাল'} Cover`}
            loading="eager"
            decoding="async"
            onError={(e) => { e.target.src = DEMO_BANNER }}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center 38%'
            }}
          />

          {/* Contrast Gradient Overlay */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to top, rgba(0,0,0,0.58) 0%, rgba(0,0,0,0.20) 45%, rgba(0,0,0,0.05) 100%)',
              pointerEvents: 'none'
            }}
          />

          {/* Floating Share Button (Top-Right) */}
          <button
            type="button"
            aria-label="শেয়ার করুন"
            onClick={() => hospital && triggerShare({
              title: hospital.name,
              text: (hospital.address || 'হাসপাতাল') + ' | Doctor Booklet',
              url: window.location.href,
              image: hospital.logo_url || hospital.photo_url || hospital.banner_url || DEMO_BANNER,
              card: {
                type: 'hospital',
                name: hospital.name,
                subtitle: hospital.hospital_type || hospital.type || 'হাসপাতাল ও ডায়াগনস্টিক',
                location: hospital.address || hospital.district?.name || '',
                hotline: hospital.hotline || hospital.phone || '',
              }
            })}
            style={{
              position: 'absolute',
              top: 18,
              right: 20,
              zIndex: 15,
              height: 36,
              padding: '0 14px',
              borderRadius: 10,
              border: '1px solid rgba(255,255,255,0.25)',
              background: 'rgba(0,0,0,0.35)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              color: 'white',
              fontWeight: 700,
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              cursor: 'pointer',
              transition: 'background 0.2s'
            }}
          >
            <IconShare size={15} /> শেয়ার
          </button>

          {/* Hero Bottom Content: Floating Info Card + Action Buttons Row */}
          <div style={{ position: 'relative', zIndex: 10, width: '100%', padding: '20px 24px' }}>
              <div
                className="hero-bottom-row"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  gap: 16
                }}
              >

                {/* ── Floating White Info Card ── */}
                <div
                  className="hero-info-card"
                  style={{
                    background: '#FFFFFF',
                    borderRadius: 20,
                    padding: '16px 20px 14px 20px',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.14), 0 2px 8px rgba(0,0,0,0.06)',
                    flex: '1 1 auto',
                    maxWidth: 580,
                    minWidth: 0
                  }}
                >
                  {/* Card Top Section: Logo + Title + Subtitle + Rating + Favorite Button */}
                  <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                    
                    {/* Logo Box */}
                    <div
                      style={{
                        width: 76,
                        height: 76,
                        minWidth: 76,
                        borderRadius: 14,
                        background: '#F8FAFC',
                        border: '1.5px solid #E2E8F0',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: (hospital?.logo_url || hospital?.photo_url) ? 4 : 8,
                        flexShrink: 0
                      }}
                    >
                      <img
                        src={getMediaUrl(hospital?.logo_url || hospital?.photo_url, DEFAULT_HOSPITAL_IMAGE)}
                        alt={hospital?.name || 'Hospital Logo'}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = DEFAULT_HOSPITAL_IMAGE;
                        }}
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    </div>

                    {/* Hospital Name, Verified Badge, Subtitle, Rating */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 2 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', minWidth: 0 }}>
                          <h1
                            style={{
                              fontSize: 'clamp(16px, 2vw, 22px)',
                              fontWeight: 900,
                              color: '#1E293B',
                              margin: 0,
                              lineHeight: 1.2
                            }}
                          >
                            {hospital?.name || 'হাসপাতাল'}
                          </h1>
                          {(hospital?.is_active || hospital?.license_number || hospital?.top_10_hospital === 'yes') && (
                            <VerifiedBadge size={21} title="যাচাইকৃত প্রতিষ্ঠান" />
                          )}
                        </div>

                        {/* Favorite Heart Icon Button on Right Side of Hospital Name */}
                        <button
                          type="button"
                          aria-label={hospital && isHospitalFavorite(hospital.id) ? 'সংরক্ষিত' : 'সংরক্ষণ করুন'}
                          onClick={() => hospital && toggleFavoriteHospital(hospital)}
                          style={{
                            width: 36,
                            height: 36,
                            minWidth: 36,
                            borderRadius: 10,
                            border: `1.5px solid ${hospital && isHospitalFavorite(hospital.id) ? '#FECDD3' : '#E2E8F0'}`,
                            background: hospital && isHospitalFavorite(hospital.id) ? '#FEF2F2' : '#F8FAFC',
                            color: hospital && isHospitalFavorite(hospital.id) ? '#EF4444' : '#64748B',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            flexShrink: 0,
                            transition: 'all 0.2s ease',
                            padding: 0
                          }}
                          title={hospital && isHospitalFavorite(hospital.id) ? 'সংরক্ষিত' : 'সংরক্ষণ করুন'}
                        >
                          <IconHeart
                            size={19}
                            fill={hospital && isHospitalFavorite(hospital.id) ? '#EF4444' : 'none'}
                            color={hospital && isHospitalFavorite(hospital.id) ? '#EF4444' : '#64748B'}
                          />
                        </button>
                      </div>

                      <p style={{ fontSize: 13, fontWeight: 700, color: '#64748B', margin: '2px 0 5px 0' }}>
                        {hospital?.hospital_type || hospital?.type || (hospital?.district?.name ? `${hospital.district.name}-এর চিকিৎসা প্রতিষ্ঠান` : 'আধুনিক হাসপাতাল ও ডায়াগনস্টিক')}
                      </p>

                      {/* Rating & Dynamic Registration Badge */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <IconStar size={15} color="#F59E0B" fill="#F59E0B" />
                          <span style={{ fontSize: 14, fontWeight: 900, color: '#1E293B' }}>{averageRating}</span>
                          <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>({totalReviewsCount} রিভিউ)</span>
                        </div>
                        {badges.length > 0 && badges.map((badge, bIdx) => (
                          <div
                            key={bIdx}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              background: badge.type === 'top_10' ? '#FEF3C7' : '#E6F8F3',
                              color: badge.type === 'top_10' ? '#B45309' : '#008A74',
                              borderRadius: 6,
                              padding: '2px 8px',
                              fontSize: 11,
                              fontWeight: 800,
                              letterSpacing: '0.2px'
                            }}
                          >
                            {badge.type === 'top_10' ? (
                              <IconStar size={12} color="#D97706" />
                            ) : (
                              <IconCircleCheckFilled size={12} color="#00A88C" />
                            )}
                            {badge.label}
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>

                  {/* Card Divider Line */}
                  <div style={{ height: 1, background: '#F1F5F9', margin: '10px 0 8px 0' }} />

                  {/* Card Bottom Meta: Location, Phone, Website (Single Compact Line) */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      flexWrap: 'wrap',
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#64748B'
                    }}
                  >
                    {/* Location */}
                    {hospital?.address && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0, flex: '1 1 auto', overflow: 'hidden' }}>
                        <IconMapPin size={14} color="#00A88C" style={{ flexShrink: 0 }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }} title={hospital.address}>
                          {hospital.address}
                        </span>
                      </div>
                    )}

                    {/* Distance from current user */}
                    {distanceText && (
                      <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        background: '#ECFDF5',
                        color: '#059669',
                        border: '1px solid #A7F3D0',
                        borderRadius: 20,
                        padding: '2px 8px',
                        fontSize: 11.5,
                        fontWeight: 700,
                        flexShrink: 0,
                        fontFamily: "'Hind Siliguri', sans-serif"
                      }}>
                        <IconNavigation size={12} color="#059669" />
                        <span>{distanceText} (সরল দূরত্ব)</span>
                      </div>
                    )}

                    {/* Phone */}
                    {hospital?.phone && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0, whiteSpace: 'nowrap' }}>
                        <IconPhone size={14} color="#00A88C" style={{ flexShrink: 0 }} />
                        <a href={`tel:${hospital.phone}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                          {hospital.phone}
                        </a>
                      </div>
                    )}

                    {/* Website */}
                    {(hospital?.url || hospital?.website) && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0, whiteSpace: 'nowrap' }}>
                        <IconWorld size={14} color="#00A88C" style={{ flexShrink: 0 }} />
                        <a
                          href={(hospital.url || hospital.website).startsWith('http') ? (hospital.url || hospital.website) : `https://${hospital.url || hospital.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: '#334155', textDecoration: 'none', whiteSpace: 'nowrap' }}
                        >
                          {(hospital.url || hospital.website).replace(/^https?:\/\//i, '').replace(/\/$/, '')}
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                {/* ── 4 Action Buttons Row (One Row on Desktop Beside Card) ── */}
                <div
                  className="hero-action-btns"
                  style={{
                    display: 'flex',
                    gap: 8,
                    alignItems: 'center',
                    flexShrink: 0
                  }}
                >
                  {/* 1. Appointment */}
                  <button
                    type="button"
                    aria-label="অ্যাপয়েন্টমেন্ট নিন"
                    onClick={() => { const hId = hospital?.id || hospital?.public_id || id; const hName = hospital?.name || hospital?.name_bn || ''; navigate(`/doctors?hospital_id=${hId}${hName ? `&hospital_name=${encodeURIComponent(hName)}` : ''}`); }}
                    className="hero-btn-primary"
                    style={{
                      height: 44,
                      padding: '0 16px',
                      borderRadius: 12,
                      border: 'none',
                      background: '#00B875',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      fontSize: 13.5,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      cursor: 'pointer',
                      boxShadow: '0 4px 14px rgba(0, 184, 117, 0.35)',
                      whiteSpace: 'nowrap',
                      transition: 'transform 0.15s, background 0.15s'
                    }}
                  >
                    <IconCalendarEvent size={17} />
                    অ্যাপয়েন্টমেন্ট নিন
                  </button>

                  {/* 2. Call */}
                  <a
                    href={`tel:${hospital?.phone || ''}`}
                    aria-label="কল করুন"
                    className="hero-btn-secondary"
                    style={{
                      height: 44,
                      padding: '0 14px',
                      borderRadius: 12,
                      border: '1.5px solid #E2E8F0',
                      background: '#FFFFFF',
                      color: '#1E293B',
                      fontWeight: 800,
                      fontSize: 13.5,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      textDecoration: 'none',
                      whiteSpace: 'nowrap',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.07)',
                      transition: 'all 0.15s'
                    }}
                  >
                    <IconPhone size={16} color="#00A88C" />
                    কল করুন
                  </a>

                  {/* 3. Direction */}
                  <a
                    href={getGoogleMapsDirectionsUrl(hospital?.latitude, hospital?.longitude, hospital?.address || hospital?.name || '', userLocation?.latitude, userLocation?.longitude)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="দিক নির্দেশনা"
                    className="hero-btn-secondary"
                    style={{
                      height: 44,
                      padding: '0 14px',
                      borderRadius: 12,
                      border: '1.5px solid #E2E8F0',
                      background: '#FFFFFF',
                      color: '#1E293B',
                      fontWeight: 800,
                      fontSize: 13.5,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      textDecoration: 'none',
                      whiteSpace: 'nowrap',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.07)',
                      transition: 'all 0.15s'
                    }}
                  >
                    <IconSend size={16} color="#00A88C" />
                    দিক নির্দেশনা
                  </a>

                  {/* 4. Share (Mobile & Desktop 4th Slot) */}
                  <button
                    type="button"
                    aria-label="শেয়ার করুন"
                    onClick={() => hospital && triggerShare({
                      title: hospital.name,
                      text: (hospital.address || 'হাসপাতাল') + ' | Doctor Booklet',
                      url: window.location.href,
                      image: hospital.logo_url || hospital.photo_url || DEMO_BANNER,
                      card: {
                        type: 'hospital',
                        name: hospital.name,
                        subtitle: hospital.hospital_type || hospital.type || 'হাসপাতাল ও ডায়াগনস্টিক',
                        location: hospital.address || hospital.district?.name || '',
                        hotline: hospital.hotline || hospital.phone || '',
                      }
                    })}
                    className="hero-btn-secondary"
                    style={{
                      height: 44,
                      padding: '0 14px',
                      borderRadius: 12,
                      border: '1.5px solid #E2E8F0',
                      background: '#FFFFFF',
                      color: '#1E293B',
                      fontWeight: 800,
                      fontSize: 13.5,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.07)',
                      transition: 'all 0.15s'
                    }}
                  >
                    <IconShare size={16} color="#00A88C" />
                    শেয়ার
                  </button>

                  </div>

              </div>
          </div>
          </div>
        </Container>
      </section>

      {/* 2. Mobile Hero Banner (App Style Curved Sheet — Matching Image 2) */}
      <section className="hospital-hero-mobile d-block d-lg-none" style={{ position: 'relative', marginBottom: 12 }}>
        {/* Cover Photo Container */}
        <div
          role="img"
          aria-label={`${hospital?.name} — কভার ফটো`}
          style={{
            position: 'relative',
            width: '100%',
            height: 230,
            background: '#0F172A',
            overflow: 'hidden'
          }}
        >
          {/* Background Image */}
          <img
            src={hospital?.banner_url || hospital?.photo_url || DEMO_BANNER}
            alt={`${hospital?.name || 'হাসপাতাল'} Cover`}
            loading="eager"
            decoding="async"
            onError={(e) => { e.target.src = DEMO_BANNER }}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center top'
            }}
          />

          {/* Contrast Gradient Overlay */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.1) 40%, rgba(0,0,0,0.5) 100%)',
              pointerEvents: 'none'
            }}
          />
        </div>

        {/* White Curved Sheet Card */}
        <div
          style={{
            position: 'relative',
            marginTop: -20,
            borderTopLeftRadius: 18,
            borderTopRightRadius: 18,
            background: '#FFFFFF',
            zIndex: 15,
            padding: '0 16px 20px 16px',
            boxShadow: '0 -4px 16px rgba(0,0,0,0.04)'
          }}
        >
          {/* Header row inside sheet: Overlapping Logo (Left) */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: 10
            }}
          >
            {/* Overlapping Logo */}
            <div style={{ position: 'relative', marginTop: -36 }}>
              <div
                style={{
                  width: 74,
                  height: 74,
                  borderRadius: 16,
                  background: '#FFFFFF',
                  border: '2.5px solid #FFFFFF',
                  boxShadow: '0 6px 18px rgba(0,0,0,0.12)',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: (hospital?.logo_url || hospital?.photo_url) ? 4 : 8
                }}
              >
                <img
                  src={getMediaUrl(hospital?.logo_url || hospital?.photo_url, DEFAULT_HOSPITAL_IMAGE)}
                  alt={hospital?.name || 'Hospital Logo'}
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = DEFAULT_HOSPITAL_IMAGE;
                  }}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              </div>
            </div>
          </div>

          {/* Hospital Title & Subtitle */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <h1
                style={{
                  fontSize: 21,
                  fontWeight: 900,
                  color: '#1E293B',
                  margin: 0,
                  lineHeight: 1.25
                }}
              >
                {hospital?.name || 'হাসপাতাল'}
              </h1>
              {(hospital?.is_active || hospital?.license_number || hospital?.top_10_hospital === 'yes') && (
                <VerifiedBadge size={20} title="যাচাইকৃত প্রতিষ্ঠান" />
              )}
            </div>
            <p style={{ fontSize: 13, fontWeight: 700, color: '#64748B', margin: '3px 0 0 0' }}>
              {hospital?.hospital_type || hospital?.type || (hospital?.district?.name ? `${hospital.district.name}-এর চিকিৎসা প্রতিষ্ঠান` : 'আধুনিক হাসপাতাল ও ডায়াগনস্টিক')}
            </p>
          </div>

          {/* Rating & Dynamic Badges */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <IconStar size={15} color="#F59E0B" fill="#F59E0B" />
              <span style={{ fontSize: 14, fontWeight: 900, color: '#1E293B' }}>{averageRating}</span>
              <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>({totalReviewsCount}টি রিভিউ)</span>
            </div>
            {badges.length > 0 && badges.map((badge, bIdx) => (
              <div
                key={bIdx}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  background: badge.type === 'top_10' ? '#FEF3C7' : '#E6F8F3',
                  color: badge.type === 'top_10' ? '#B45309' : '#008A74',
                  borderRadius: 20,
                  padding: '3px 10px',
                  fontSize: 11,
                  fontWeight: 800
                }}
              >
                {badge.type === 'top_10' ? (
                  <IconStar size={12} color="#D97706" />
                ) : (
                  <IconCircleCheckFilled size={12} color="#00A88C" />
                )}
                {badge.label}
              </div>
            ))}
            {distanceText && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  background: '#ECFDF5',
                  color: '#059669',
                  border: '1px solid #A7F3D0',
                  borderRadius: 20,
                  padding: '3px 10px',
                  fontSize: 11,
                  fontWeight: 800
                }}
              >
                <IconNavigation size={12} color="#059669" />
                <span>{distanceText} দূরে</span>
              </div>
            )}
          </div>

          {/* Address Line with Map Button */}
          {hospital?.address && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '8px 0',
                borderTop: '1px solid #F1F5F9',
                borderBottom: '1px solid #F1F5F9',
                margin: '10px 0 14px 0'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, overflow: 'hidden' }}>
                <IconMapPin size={17} color="#00A88C" style={{ flexShrink: 0 }} />
                <span style={{ fontSize: 12.5, fontWeight: 600, color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {hospital.address}
                </span>
              </div>
              <a
                href={getGoogleMapsDirectionsUrl(hospital?.latitude, hospital?.longitude, hospital?.address || hospital?.name || '', userLocation?.latitude, userLocation?.longitude)}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  background: '#E6F8F3',
                  color: '#008A74',
                  border: '1px solid #A7F3D0',
                  borderRadius: 20,
                  padding: '3px 10px',
                  fontSize: 11.5,
                  fontWeight: 700,
                  textDecoration: 'none',
                  flexShrink: 0,
                  whiteSpace: 'nowrap'
                }}
              >
                <IconMapPin size={13} color="#008A74" />
                <span>ম্যাপ দেখুন</span>
              </a>
            </div>
          )}

          {/* 4 Circular Action Buttons (Matching Image 1) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, margin: '14px 0 16px 0' }}>
            {/* 1. কল করুন */}
            <a
              href={`tel:${hospital?.phone || ''}`}
              aria-label="কল করুন"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                textDecoration: 'none',
                color: '#1E293B'
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  background: '#E6F8F3',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#00A88C',
                  boxShadow: '0 2px 6px rgba(0, 168, 140, 0.12)'
                }}
              >
                <IconPhone size={22} stroke={2} />
              </div>
              <span style={{ fontSize: 11.5, fontWeight: 800, textAlign: 'center', whiteSpace: 'nowrap' }}>
                কল করুন
              </span>
            </a>

            {/* 2. দিক নির্দেশনা */}
            <a
              href={getGoogleMapsDirectionsUrl(hospital?.latitude, hospital?.longitude, hospital?.address || hospital?.name || '', userLocation?.latitude, userLocation?.longitude)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="দিক নির্দেশনা"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                textDecoration: 'none',
                color: '#1E293B'
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  background: '#EFF6FF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#3B82F6',
                  boxShadow: '0 2px 6px rgba(59, 130, 246, 0.12)'
                }}
              >
                <IconSend size={22} stroke={2} />
              </div>
              <span style={{ fontSize: 11.5, fontWeight: 800, textAlign: 'center', whiteSpace: 'nowrap' }}>
                দিক নির্দেশনা
              </span>
            </a>

            {/* 3. সংরক্ষণ করুন */}
            <button
              type="button"
              aria-label="সংরক্ষণ করুন"
              onClick={() => hospital && toggleFavoriteHospital(hospital)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                color: '#1E293B',
                fontFamily: 'inherit'
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  background: hospital && isHospitalFavorite(hospital.id) ? '#FEE2E2' : '#FEF2F2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#EF4444',
                  boxShadow: '0 2px 6px rgba(239, 68, 68, 0.12)'
                }}
              >
                <IconHeart
                  size={22}
                  fill={hospital && isHospitalFavorite(hospital.id) ? '#EF4444' : 'none'}
                  color="#EF4444"
                  stroke={2}
                />
              </div>
              <span style={{ fontSize: 11.5, fontWeight: 800, textAlign: 'center', whiteSpace: 'nowrap' }}>
                সংরক্ষণ করুন
              </span>
            </button>

            {/* 4. শেয়ার করুন */}
            <button
              type="button"
              aria-label="শেয়ার করুন"
              onClick={() => hospital && triggerShare({
                title: hospital.name,
                text: (hospital.address || 'হাসপাতাল') + ' | Doctor Booklet',
                url: window.location.href,
                image: hospital.logo_url || hospital.photo_url || hospital.banner_url || DEMO_BANNER,
                card: {
                  type: 'hospital',
                  name: hospital.name,
                  subtitle: hospital.hospital_type || hospital.type || 'হাসপাতাল ও ডায়াগনস্টিক',
                  location: hospital.address || hospital.district?.name || '',
                  hotline: hospital.hotline || hospital.phone || '',
                }
              })}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                color: '#1E293B',
                fontFamily: 'inherit'
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  background: '#EEF2FF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#6366F1',
                  boxShadow: '0 2px 6px rgba(99, 102, 241, 0.12)'
                }}
              >
                <IconShare size={21} stroke={2} />
              </div>
              <span style={{ fontSize: 11.5, fontWeight: 800, textAlign: 'center', whiteSpace: 'nowrap' }}>
                শেয়ার করুন
              </span>
            </button>
          </div>

          {/* 2x2 Key Highlights Grid (Matching Image 1) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, margin: '14px 0 6px 0' }}>
            {/* Box 1: Doctors */}
            <div
              style={{
                background: '#F8FAFC',
                border: '1px solid #F1F5F9',
                borderRadius: 14,
                padding: '10px 12px',
                display: 'flex',
                alignItems: 'center',
                gap: 10
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: '#E0F2FE',
                  color: '#0284C7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <IconUsers size={18} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 14.5, fontWeight: 900, color: '#1E293B', lineHeight: 1.1 }}>
                  {effectiveDoctorsCount > 0 ? `${effectiveDoctorsCount}+` : (stats?.doctors?.available ? `${stats.doctors.count}+` : '২+')}
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  বিশেষজ্ঞ ডাক্তার
                </div>
              </div>
            </div>

            {/* Box 2: 24/7 Emergency */}
            <div
              style={{
                background: '#F8FAFC',
                border: '1px solid #F1F5F9',
                borderRadius: 14,
                padding: '10px 12px',
                display: 'flex',
                alignItems: 'center',
                gap: 10
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: '#EDE9FE',
                  color: '#7C3AED',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <IconClock size={18} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 14.5, fontWeight: 900, color: '#1E293B', lineHeight: 1.1 }}>
                  ২৪/৭
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  জরুরি সেবা
                </div>
              </div>
            </div>

            {/* Box 3: Hospital Type */}
            <div
              style={{
                background: '#F8FAFC',
                border: '1px solid #F1F5F9',
                borderRadius: 14,
                padding: '10px 12px',
                display: 'flex',
                alignItems: 'center',
                gap: 10
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: '#E6F8F3',
                  color: '#008A74',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <IconBuildingHospital size={18} />
              </div>
              <div style={{ minWidth: 0, overflow: 'hidden' }}>
                <div style={{ fontSize: 13, fontWeight: 900, color: '#1E293B', lineHeight: 1.1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {hospital?.hospital_type || hospital?.type || 'Private Hospital'}
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', marginTop: 2 }}>
                  হাসপাতাল
                </div>
              </div>
            </div>

            {/* Box 4: Rating */}
            <div
              style={{
                background: '#F8FAFC',
                border: '1px solid #F1F5F9',
                borderRadius: 14,
                padding: '10px 12px',
                display: 'flex',
                alignItems: 'center',
                gap: 10
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: '#FEF3C7',
                  color: '#D97706',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <IconStar size={18} fill="#D97706" />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 14.5, fontWeight: 900, color: '#1E293B', lineHeight: 1.1 }}>
                  {averageRating}
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', marginTop: 2, whiteSpace: 'nowrap' }}>
                  রেটিং ({totalReviewsCount})
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Navigation Tabs */}
      <div className="sticky-tab-bar" data-no-tab-swipe="true" style={{ background: '#FFFFFF', borderBottom: `1px solid #E2E8F0` }}>
        <Container>
          <Nav
            ref={tabContainerRef}
            className="flex-nowrap overflow-auto w-100"
            activeKey={activeTab}
            onSelect={(k) => scrollToSection(k)}
            style={{
              display: 'flex',
              alignItems: 'center',
              width: '100%',
              gap: 14,
              padding: '12px 0',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none'
            }}
          >
            {visibleTabs.map(tab => {
              const isActive = activeTab === tab.key;
              return (
                <Nav.Item key={tab.key} style={{ flex: '0 0 auto' }}>
                  <Nav.Link
                    eventKey={tab.key}
                    style={{
                      padding: '9px 22px',
                      fontSize: 14,
                      fontWeight: isActive ? 800 : 600,
                      color: isActive ? '#FFFFFF' : '#475569',
                      background: isActive ? '#00B875' : '#F8FAFC',
                      border: `1.5px solid ${isActive ? '#00B875' : '#E2E8F0'}`,
                      borderRadius: 12,
                      boxShadow: isActive ? '0 3px 12px rgba(0, 184, 117, 0.3)' : 'none',
                      transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      whiteSpace: 'nowrap',
                      lineHeight: 1.25,
                      fontFamily: "'Hind Siliguri', sans-serif"
                    }}
                  >
                    {tab.icon} {tab.label}
                  </Nav.Link>
                </Nav.Item>
              );
            })}
          </Nav>
        </Container>
      </div>

      {/* 4. Main Content (LG=8 for Content, LG=4 for Sidebar) */}
      <div
        ref={mainContentTopRef}
        className="hosp-main-content-area"
        {...tabSwipeHandlers}
        style={{
          background: "#F8FAFC",
          minHeight: isMobileViewport ? "55vh" : "100vh",
          paddingTop: isMobileViewport ? 18 : 32,
          paddingBottom: isMobileViewport ? 36 : 60
        }}
      ><Container>
        <Row className={isMobileViewport ? "g-3" : "g-5"}>
          {/* Main Content Column (Desktop: All Sections Stacked; Mobile: Active Swipeable Tab Panel) */}
          <Col lg={8}>
            <div
              key={isMobileViewport ? `hosp-mobile-tab-${activeTab}` : 'hosp-desktop-all'}
              className={`d-flex flex-column ${isMobileViewport && tabAnimDir ? `hosp-tab-panel-anim swipe-in-${tabAnimDir}` : ''}`}
              style={{ gap: isMobileViewport ? '16px' : '24px' }}
            >
              
              {/* 1. Top Key Stats Bar (Desktop Only - Doctors, Beds, Departments, Emergency) */}
              <Row className="g-3 d-none d-lg-flex">
                <Col xs={6} md={3}>
                  <div style={{
                    background: '#FFFFFF',
                    borderRadius: 18,
                    padding: '16px 14px',
                    border: `1.5px solid #E2E8F0`,
                    boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    height: '100%'
                  }}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: '#E6F8F3',
                      color: primaryGreen,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <IconUsers size={22} />
                    </div>
                    <div>
                      <h4 style={{ fontSize: 'clamp(17px, 1.5vw, 21px)', fontWeight: 950, color: textColor, margin: 0, lineHeight: 1.1 }}>
                        {effectiveDoctorsCount > 0 ? `${effectiveDoctorsCount}+` : (stats?.doctors?.available ? `${stats.doctors.count}+` : 'উপলব্ধ')}
                      </h4>
                      <p style={{ fontSize: 12, fontWeight: 700, color: mutedColor, margin: '3px 0 0 0' }}>
                        বিশেষজ্ঞ ডাক্তার
                      </p>
                    </div>
                  </div>
                </Col>

                <Col xs={6} md={3}>
                  <div style={{
                    background: '#FFFFFF',
                    borderRadius: 18,
                    padding: '16px 14px',
                    border: `1.5px solid #E2E8F0`,
                    boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    height: '100%'
                  }}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: '#E6F8F3',
                      color: primaryGreen,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <IconBed size={22} />
                    </div>
                    <div>
                      <h4 style={{ fontSize: 'clamp(17px, 1.5vw, 21px)', fontWeight: 950, color: textColor, margin: 0, lineHeight: 1.1 }}>
                        {stats?.beds?.available ? `${stats.beds.count}+` : (hospital?.bed_count ? `${hospital.bed_count}+` : 'উপলব্ধ')}
                      </h4>
                      <p style={{ fontSize: 12, fontWeight: 700, color: mutedColor, margin: '3px 0 0 0' }}>
                        বেড সুবিধা
                      </p>
                    </div>
                  </div>
                </Col>

                <Col xs={6} md={3}>
                  <div style={{
                    background: '#FFFFFF',
                    borderRadius: 18,
                    padding: '16px 14px',
                    border: `1.5px solid #E2E8F0`,
                    boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    height: '100%'
                  }}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: '#E6F8F3',
                      color: primaryGreen,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <IconBuildingHospital size={22} />
                    </div>
                    <div>
                      <h4 style={{ fontSize: 'clamp(17px, 1.5vw, 21px)', fontWeight: 950, color: textColor, margin: 0, lineHeight: 1.1 }}>
                        {stats?.departments?.available ? `${stats.departments.count}+` : (departments.length > 0 ? `${departments.length}+` : 'উপলব্ধ')}
                      </h4>
                      <p style={{ fontSize: 12, fontWeight: 700, color: mutedColor, margin: '3px 0 0 0' }}>
                        বিভাগ সমূহ
                      </p>
                    </div>
                  </div>
                </Col>

                <Col xs={6} md={3}>
                  <div style={{
                    background: '#FFFFFF',
                    borderRadius: 18,
                    padding: '16px 14px',
                    border: `1.5px solid #E2E8F0`,
                    boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    height: '100%'
                  }}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: '#E6F8F3',
                      color: primaryGreen,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <IconClock size={22} />
                    </div>
                    <div>
                      <h4 style={{ fontSize: 'clamp(17px, 1.5vw, 21px)', fontWeight: 950, color: textColor, margin: 0, lineHeight: 1.1 }}>
                        {stats?.emergency?.is_24_7 ? '২৪/৭' : 'সার্বক্ষণিক'}
                      </h4>
                      <p style={{ fontSize: 12, fontWeight: 700, color: mutedColor, margin: '3px 0 0 0' }}>
                        জরুরি সেবা
                      </p>
                    </div>
                  </div>
                </Col>
              </Row>

              {/* 2. About Section (Card Design) */}
              {(!isMobileViewport || activeTab === 'summary') && (
              <div 
                id="summary" 
                className="scroll-section"
                style={{
                  background: '#FFFFFF',
                  borderRadius: 20,
                  padding: '28px 24px',
                  border: `1.5px solid #E2E8F0`,
                  boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
                }}
              >
                <h3 style={{ fontSize: 20, fontWeight: 950, color: textColor, marginBottom: 14 }}>
                  হাসপাতাল সম্পর্কে
                </h3>
                <p style={{ color: '#334155', fontSize: 15, lineHeight: 1.8, margin: 0, textAlign: 'justify' }}>
                  {hospital?.about_summary || hospital?.about || hospital?.bio || `${hospital?.name || 'এই হাসপাতাল'} একটি আধুনিক চিকিৎসা প্রতিষ্ঠান।`}
                </p>

                {/* Key Facts Summary Bar (Prepared by backend) */}
                {facts && facts.length > 0 && (
                  <div style={{
                    marginTop: 20,
                    paddingTop: 18,
                    borderTop: '1px solid #F1F5F9',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                    gap: 16
                  }}>
                    {facts.map((fact, idx) => (
                      <div key={fact.type || idx} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 0' }}>
                        <div style={{ width: 36, height: 36, borderRadius: 10, background: '#E6F8F3', color: primaryGreen, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          {getFactIcon(fact.type)}
                        </div>
                        <div>
                          <p style={{ fontSize: 11, fontWeight: 700, color: mutedColor, margin: 0 }}>{fact.label}</p>
                          <p style={{ fontSize: 14, fontWeight: 950, color: textColor, margin: '2px 0 0 0' }}>
                            {fact.value}
                          </p>
                        </div>
                      </div>
                    ))}
                    {distanceText && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 0' }}>
                        <div style={{ width: 36, height: 36, borderRadius: 10, background: '#E6F8F3', color: primaryGreen, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <IconNavigation size={18} />
                        </div>
                        <div>
                          <p style={{ fontSize: 11, fontWeight: 700, color: mutedColor, margin: 0 }}>আপনার অবস্থান থেকে দূরত্ব</p>
                          <p style={{ fontSize: 14, fontWeight: 950, color: textColor, margin: '2px 0 0 0' }}>
                            {distanceText}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
              )}

              {/* 3. Departments Section (Card Design - Render only if departments exist) */}
              {departments.length > 0 && (!isMobileViewport || activeTab === 'department') && (
                <div 
                  id="department" 
                  className="scroll-section"
                  style={{
                    background: '#FFFFFF',
                    borderRadius: 20,
                    padding: '28px 24px',
                    border: `1.5px solid #E2E8F0`,
                    boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
                  }}
                >
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <h3 style={{ fontSize: 'clamp(17px, 3.8vw, 20px)', fontWeight: 950, color: textColor, margin: 0, whiteSpace: 'nowrap' }}>
                        আমাদের বিভাগসমূহ
                      </h3>
                      {departments.length > 7 && (
                        <button
                          type="button"
                          onClick={() => setDeptModalOpen(true)}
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
                    <p style={{ fontSize: 12.5, color: mutedColor, margin: 0, fontWeight: 600 }}>
                      মোট {departments.length}টি বিশেষায়িত চিকিৎসা বিভাগ
                    </p>
                  </div>

                  <Row className="g-3">
                    {departments.slice(0, departments.length > 8 ? 7 : 8).map((dept, idx) => (
                      <Col key={dept.id || idx} xs={6} md={4} lg={3}>
                        <div 
                          onClick={() => {
                            const hId = hospital?.id || hospital?.public_id || id;
                            const hName = hospital?.name || hospital?.name_bn || '';
                            const sId = dept.specialty_id || (/^\d+$/.test(String(dept.id)) ? dept.id : '');
                            const specParam = sId ? `&specialty_id=${sId}` : (dept.slug ? `&specialty=${encodeURIComponent(dept.slug)}` : '');
                            const deptParam = dept.name_en ? `&department=${encodeURIComponent(dept.name_en)}` : (dept.name ? `&department=${encodeURIComponent(dept.name)}` : '');
                            navigate(`/doctors?hospital_id=${hId}${specParam}${deptParam}${hName ? `&hospital_name=${encodeURIComponent(hName)}` : ''}`)
                          }}
                          style={{ 
                            padding: '14px 14px 12px', 
                            borderRadius: 14, 
                            border: `1.5px solid #E2E8F0`, 
                            background: '#FFFFFF', 
                            color: textColor, 
                            height: '100%',
                            display: 'flex', 
                            flexDirection: 'column', 
                            justifyContent: 'space-between',
                            gap: 12, 
                            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)', 
                            cursor: 'pointer',
                            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03)'
                          }} 
                          onMouseEnter={e => {
                            e.currentTarget.style.borderColor = primaryGreen
                            e.currentTarget.style.transform = 'translateY(-2px)'
                            e.currentTarget.style.boxShadow = '0 6px 16px rgba(0, 184, 117, 0.12)'
                          }} 
                          onMouseLeave={e => {
                            e.currentTarget.style.borderColor = '#E2E8F0'
                            e.currentTarget.style.transform = 'translateY(0)'
                            e.currentTarget.style.boxShadow = '0 2px 6px rgba(15, 23, 42, 0.03)'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ 
                              width: 38, 
                              height: 38, 
                              borderRadius: 10, 
                              background: '#E8F8F0', 
                              color: primaryGreen, 
                              display: 'flex', 
                              alignItems: 'center', 
                              justifyContent: 'center',
                              border: '1px solid #A7F3D0'
                            }}>
                              <IconStethoscope size={20} stroke={2.2} />
                            </div>
                            <span style={{
                              fontSize: 11,
                              fontWeight: 700,
                              color: '#00803D',
                              background: '#E8F8F0',
                              border: '1px solid #D1FAE5',
                              padding: '2px 7px',
                              borderRadius: 6
                            }}>
                              {dept.doctors_count ? `${toBengaliNumber(dept.doctors_count)} জন` : 'বিভাগ'}
                            </span>
                          </div>
                          <div>
                            <p style={{ fontSize: 14, fontWeight: 900, margin: 0, color: textColor, lineHeight: 1.3, fontFamily: "'Hind Siliguri', sans-serif" }}>
                              {dept.name}
                            </p>
                            <p style={{ fontSize: 11.5, fontWeight: 500, color: mutedColor, margin: '3px 0 0 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {dept.sub || 'বিশেষায়িত সেবা'}
                            </p>
                          </div>
                        </div>
                      </Col>
                    ))}

                    {departments.length > 8 && (
                      <Col xs={6} md={4} lg={3}>
                        <div 
                          onClick={() => setDeptModalOpen(true)}
                          style={{ 
                            padding: '18px 14px', 
                            borderRadius: 14, 
                            border: `2px dashed #00B875`, 
                            background: '#F0FDF4', 
                            color: textColor, 
                            height: '100%',
                            display: 'flex', 
                            flexDirection: 'column', 
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 8, 
                            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)', 
                            cursor: 'pointer',
                            textAlign: 'center'
                          }} 
                          onMouseEnter={e => {
                            e.currentTarget.style.transform = 'translateY(-2px)'
                            e.currentTarget.style.background = '#DCFCE7'
                          }} 
                          onMouseLeave={e => {
                            e.currentTarget.style.transform = 'translateY(0)'
                            e.currentTarget.style.background = '#F0FDF4'
                          }}
                        >
                          <div style={{ 
                            width: 38, 
                            height: 38, 
                            borderRadius: 10, 
                            background: '#00B875', 
                            color: '#FFFFFF',
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center',
                            boxShadow: '0 3px 8px rgba(0,184,117,0.3)'
                          }}>
                            <IconPlus size={22} stroke={2.5} />
                          </div>
                          <div>
                            <p style={{ fontSize: 14, fontWeight: 900, color: '#007A65', margin: 0 }}>
                              +{departments.length - 7}টি বিভাগ
                            </p>
                            <p style={{ fontSize: 11.5, fontWeight: 700, color: '#00B875', margin: '2px 0 0 0' }}>
                              সকল বিভাগ দেখুন
                            </p>
                          </div>
                        </div>
                      </Col>
                    )}
                  </Row>
                </div>
              )}

              {/* 4. Facilities Section (Card Design - Render only if facilities exist) */}
              {facilities.length > 0 && (!isMobileViewport || activeTab === 'facilities') && (
                <div 
                  id="facilities" 
                  className="scroll-section"
                  style={{
                    background: '#FFFFFF',
                    borderRadius: 20,
                    padding: '28px 24px',
                    border: `1.5px solid #E2E8F0`,
                    boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
                  }}
                >
                  <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
                    <div>
                      <h3 style={{ fontSize: 20, fontWeight: 950, color: textColor, margin: '0 0 4px 0' }}>
                        আমাদের সুবিধাসমূহ
                      </h3>
                      <p style={{ fontSize: 13, color: mutedColor, margin: 0, fontWeight: 600 }}>
                        হাসপাতালে সার্বক্ষণিক উপলব্ধ চিকিৎসা ও জরুরি সেবা
                      </p>
                    </div>
                  </div>
                  <Row className="g-3">
                    {facilities.map((facility, idx) => (
                      <Col key={facility.id || idx} xs={12} sm={6} md={4}>
                        <div style={{ 
                          padding: '16px 14px', 
                          borderRadius: 14, 
                          border: `1.5px solid #F1F5F9`, 
                          background: '#FAFAFA', 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: 12,
                          transition: 'all 0.2s ease',
                          height: '100%'
                        }}>
                          <div style={{ color: primaryGreen, flexShrink: 0 }}>
                            {getFacilityIcon(facility.icon || facility.id)}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <p style={{ fontSize: 14.5, fontWeight: 800, color: textColor, margin: 0, lineHeight: 1.3 }}>{facility.name}</p>
                            {facility.sub && (
                              <p style={{ fontSize: 11.5, fontWeight: 600, color: mutedColor, margin: '2px 0 0 0' }}>{facility.sub}</p>
                            )}
                            {facility.contact && (
                              <a href={`tel:${facility.contact}`} style={{ fontSize: 12, fontWeight: 800, color: primaryGreen, textDecoration: 'none', display: 'inline-block', marginTop: 2 }}>
                                হটলাইন: {facility.contact}
                              </a>
                            )}
                          </div>
                        </div>
                      </Col>
                    ))}
                  </Row>
                </div>
              )}

              {/* 5. Popular / Specialist Doctors Section (Card Design) */}
              {(!isMobileViewport || activeTab === 'doctors') && (
              <div 
                id="doctors" 
                className="scroll-section"
                style={{
                  background: '#FFFFFF',
                  borderRadius: 20,
                  padding: '28px 24px',
                  border: `1.5px solid #E2E8F0`,
                  boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
                }}
              >
                <div style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <h3 style={{ fontSize: 'clamp(17px, 3.8vw, 20px)', fontWeight: 950, color: textColor, margin: 0, whiteSpace: 'nowrap' }}>
                      আমাদের বিশেষজ্ঞ ডাক্তার সমূহ
                    </h3>
                  </div>
                  <p style={{
                    fontSize: 12.5,
                    color: mutedColor,
                    margin: 0,
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    এই হাসপাতালে কর্মরত অভিজ্ঞ বিশেষজ্ঞ চিকিৎসকবৃন্দ
                  </p>
                </div>

                {loadingRelated && displayDoctors.length === 0 ? (
                  <Row className="g-3">
                    {[0, 1, 2, 3].map((idx) => (
                      <Col key={idx} xs={12} sm={6}>
                        <DoctorCardSkeleton />
                      </Col>
                    ))}
                  </Row>
                ) : displayDoctors && displayDoctors.length > 0 ? (
                  <>
                    <Row className="g-3">
                      {displayDoctors.slice(0, 4).map((doc, idx) => (
                        <Col key={doc.id || idx} xs={12} sm={6}>
                          <DoctorCard doctor={doc} viewMode="grid" userLocation={userLocation} />
                        </Col>
                      ))}
                    </Row>

                    {hasMoreHospitalDoctors && (hospital?.id || hospital?.public_id || id) && (
                      <div style={{ marginTop: 18, display: 'flex', justifyContent: 'center' }}>
                        <button
                          type="button"
                          onMouseEnter={prefetchHospitalDoctors}
                          onFocus={prefetchHospitalDoctors}
                          onClick={() => {
                            const hId = hospital?.id || hospital?.public_id || id
                            const hName = hospital?.name || hospital?.name_bn || ''
                            navigate(`/doctors?hospital_id=${hId}${hName ? `&hospital_name=${encodeURIComponent(hName)}` : ''}`)
                          }}
                          style={{
                            width: '100%',
                            maxWidth: 360,
                            height: 44,
                            padding: '0 20px',
                            borderRadius: 12,
                            border: '1.5px solid #A7F3D0',
                            background: '#E6F8F3',
                            color: '#007A65',
                            fontWeight: 800,
                            fontSize: 14,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 8,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                            transition: 'all 0.2s ease',
                            boxShadow: '0 2px 6px rgba(0, 122, 101, 0.08)',
                          }}
                          onMouseOver={(e) => {
                            e.currentTarget.style.background = '#D1FAE5'
                            e.currentTarget.style.borderColor = '#6EE7B7'
                            e.currentTarget.style.transform = 'translateY(-1px)'
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.background = '#E6F8F3'
                            e.currentTarget.style.borderColor = '#A7F3D0'
                            e.currentTarget.style.transform = 'translateY(0)'
                          }}
                        >
                          <span>
                            সকল ডাক্তার দেখুন
                            {effectiveDoctorsCount > 4 ? ` (মোট ${toBengaliNumber(effectiveDoctorsCount)} জন)` : ''}
                          </span>
                          <IconArrowRight size={17} stroke={2.4} style={{ flexShrink: 0 }} />
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-4 bg-light rounded-4 border">
                    <p style={{ color: mutedColor, margin: 0, fontWeight: 600 }}>এই মুহূর্তে কোনো ডাক্তারের তথ্য পাওয়া যায়নি</p>
                  </div>
                )}
              </div>
              )}

              {/* 6. Gallery Section (Card Design - Rendered only when real photos exist) */}
              {photos.length > 0 && (!isMobileViewport || activeTab === 'gallery') && (
                <div 
                  id="gallery" 
                  className="scroll-section"
                  style={{
                    background: '#FFFFFF',
                    borderRadius: 20,
                    padding: '28px 24px',
                    border: `1.5px solid #E2E8F0`,
                    boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
                  }}
                >
                  <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
                    <h3 style={{ fontSize: 20, fontWeight: 950, color: textColor, margin: 0 }}>
                      গ্যালারি
                    </h3>
                    <span style={{ fontSize: 13, fontWeight: 700, color: primaryGreen }}>
                      {photos.length}টি ছবি
                    </span>
                  </div>
                  <Row className="g-3">
                    {photos.map((img, idx) => (
                      <Col key={idx} xs={6} md={photos.length === 1 ? 12 : 6}>
                        <button
                          type="button"
                          onClick={() => setLightboxIndex(idx)}
                          aria-label={`${hospital?.name || 'Hospital'} ছবি ${idx + 1} বড় করে দেখুন`}
                          className="hosp-gallery-thumb"
                          style={{
                            position: 'relative',
                            display: 'block',
                            width: '100%',
                            padding: 0,
                            border: `1px solid ${borderColor}`,
                            borderRadius: 14,
                            overflow: 'hidden',
                            background: '#F8FAFC',
                            cursor: 'zoom-in',
                            aspectRatio: '16/9',
                          }}
                        >
                          <img
                            src={img}
                            alt={`${hospital?.name || 'Hospital'} ${idx + 1}`}
                            loading="lazy"
                            decoding="async"
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              display: 'block',
                              transition: 'transform 0.28s ease',
                            }}
                          />
                          <span
                            style={{
                              position: 'absolute',
                              right: 8,
                              bottom: 8,
                              width: 28,
                              height: 28,
                              borderRadius: '50%',
                              background: 'rgba(15, 23, 42, 0.58)',
                              color: '#FFFFFF',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              backdropFilter: 'blur(4px)',
                              pointerEvents: 'none',
                            }}
                          >
                            <IconZoomIn size={15} stroke={2.2} />
                          </span>
                        </button>
                      </Col>
                    ))}
                  </Row>
                </div>
              )}

              {/* 7. Reviews Section (Card Design) */}
              {(!isMobileViewport || activeTab === 'reviews') && (
              <div 
                id="reviews" 
                className="scroll-section"
              >
                <ReviewList
                  hospitalId={hospital?.id || hospital?.public_id || id}
                  title="হাসপাতাল রিভিউ ও রোগীর মতামত"
                  currentUser={user}
                  isLoggedIn={Boolean(user)}
                  hasReviewed={Boolean(userHospitalReview)}
                  canWrite={Boolean(user)}
                  onReply={(rev) => setSelectedReviewForReply(rev)}
                  onReport={(rev) => setSelectedReviewForReport(rev)}
                  onEdit={(rev) => setSelectedReviewForEdit((rev && (rev.id || rev.public_id) ? rev : null) || userHospitalReview)}
                  onDelete={handleDeleteReview}
                  onLoginClick={() => navigate('/login', { state: { from: window.location.pathname } })}
                  onWriteReview={() => {
                    if (!user) {
                      navigate('/login', { state: { from: window.location.pathname } })
                      return
                    }
                    if (userHospitalReview) {
                      setSelectedReviewForEdit(userHospitalReview)
                    } else {
                      setIsWriteReviewOpen(true)
                    }
                  }}
                />
              </div>
              )}


            </div>
          </Col>

          {/* Sidebar Column (Desktop: always visible; Mobile: shown on Overview tab) */}
          {(!isMobileViewport || activeTab === 'summary') && (
          <Col lg={4}>
            <div className={`sticky-sidebar d-flex flex-column gap-3 ${isMobileViewport && tabAnimDir ? `hosp-tab-panel-anim swipe-in-${tabAnimDir}` : ''}`}>
              
              {/* 0. Appointment CTA Card (অ্যাপয়েন্টমেন্ট নিন - Desktop Only) */}
              <div 
                className="d-none d-lg-block"
                style={{
                  background: '#007A65',
                borderRadius: 20,
                padding: '24px 20px',
                boxShadow: '0 8px 24px rgba(0, 122, 101, 0.25)',
                textAlign: 'center',
                color: '#FFFFFF'
              }}>
                <h3 style={{ fontSize: 20, fontWeight: 950, margin: '0 0 6px 0', color: '#FFFFFF' }}>
                  অ্যাপয়েন্টমেন্ট নিন
                </h3>
                <p style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255, 255, 255, 0.85)', margin: '0 0 18px 0' }}>
                  সহজেই অনলাইনে অ্যাপয়েন্টমেন্ট নিন
                </p>

                <button
                  type="button"
                  onClick={() => { const hId = hospital?.id || hospital?.public_id || id; const hName = hospital?.name || hospital?.name_bn || ''; navigate(`/doctors?hospital_id=${hId}${hName ? `&hospital_name=${encodeURIComponent(hName)}` : ''}`); }}
                  style={{
                    width: '100%',
                    padding: '13px 18px',
                    borderRadius: 12,
                    border: 'none',
                    background: '#FFFFFF',
                    color: '#007A65',
                    fontWeight: 900,
                    fontSize: 15,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
                    transition: 'all 0.2s ease',
                    fontFamily: 'inherit'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.transform = 'scale(1.02)'
                    e.currentTarget.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.12)'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.transform = 'scale(1)'
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.08)'
                  }}
                >
                  <IconCalendarEvent size={20} color="#007A65" />
                  <span>অ্যাপয়েন্টমেন্ট নিন</span>
                </button>
              </div>
              
              {/* 1. Contact Sidebar Card (যোগাযোগ) */}
              {(hospital?.phone || hospital?.official_email || hospital?.email || hospital?.url || hospital?.website || hospital?.address) && (
                <div style={{ background: '#FFFFFF', borderRadius: 20, padding: '22px 24px', border: `1.5px solid ${borderColor}`, boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
                  <h3 style={{ fontSize: 18, fontWeight: 950, color: textColor, marginBottom: 18 }}>যোগাযোগ</h3>
                  <div className="d-flex flex-column gap-3">
                    {/* Phone */}
                    {hospital?.phone && (
                      <div className="d-flex align-items-center gap-3">
                        <div style={{ color: primaryGreen, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <IconPhone size={20} />
                        </div>
                        <a 
                          href={`tel:${hospital.phone}`} 
                          style={{ fontSize: 14.5, fontWeight: 800, color: textColor, textDecoration: 'none', margin: 0 }}
                        >
                          {hospital.phone}
                        </a>
                      </div>
                    )}

                    {/* Email */}
                    {(hospital?.official_email || hospital?.email) && (
                      <div className="d-flex align-items-center gap-3">
                        <div style={{ color: primaryGreen, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <IconMail size={20} />
                        </div>
                        <a 
                          href={`mailto:${hospital.official_email || hospital.email}`} 
                          style={{ fontSize: 14.5, fontWeight: 800, color: textColor, textDecoration: 'none', margin: 0, wordBreak: 'break-all' }}
                        >
                          {hospital.official_email || hospital.email}
                        </a>
                      </div>
                    )}

                    {/* Website */}
                    {(hospital?.url || hospital?.website) && (
                      <div className="d-flex align-items-center gap-3">
                        <div style={{ color: primaryGreen, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <IconWorld size={20} />
                        </div>
                        <a 
                          href={(hospital.url || hospital.website).startsWith('http') ? (hospital.url || hospital.website) : `https://${hospital.url || hospital.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontSize: 14.5, fontWeight: 800, color: textColor, textDecoration: 'none', margin: 0, wordBreak: 'break-all' }}
                        >
                          {(hospital.url || hospital.website).replace(/^https?:\/\//, '')}
                        </a>
                      </div>
                    )}

                    {/* Address */}
                    {hospital?.address && (
                      <div className="d-flex align-items-center gap-3">
                        <div style={{ color: primaryGreen, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <IconMapPin size={20} />
                        </div>
                        <p style={{ fontSize: 14.5, fontWeight: 800, color: textColor, margin: 0 }}>
                          {hospital.address}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 2. Emergency Services Card (জরুরি সেবা) */}
              {(hospital?.hotline || hospital?.emergency_phone || hospital?.ambulance_number) && (
                <div style={{ 
                  background: 'linear-gradient(135deg, #FFF1F2 0%, #FFE4E6 100%)', 
                  borderRadius: 20, 
                  padding: '22px 24px', 
                  border: '1.5px solid #FECDD3',
                  boxShadow: '0 4px 14px rgba(239, 68, 68, 0.08)'
                }}>
                  <h3 style={{ fontSize: 18, fontWeight: 950, color: '#E11D48', marginBottom: 4 }}>
                    জরুরি সেবা
                  </h3>
                  <p style={{ fontSize: 13, color: '#64748B', fontWeight: 700, margin: '0 0 16px 0' }}>
                    24/7 আমাদের জরুরি সেবা চালু আছে
                  </p>
                  
                  <a 
                    href={`tel:${hospital?.hotline || hospital?.emergency_phone || hospital?.ambulance_number}`}
                    style={{
                      background: '#FFFFFF',
                      borderRadius: 12,
                      border: '1.5px solid #FDA4AF',
                      padding: '12px 18px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 10,
                      color: '#E11D48',
                      fontWeight: 900,
                      fontSize: 16,
                      textDecoration: 'none',
                      boxShadow: '0 2px 8px rgba(225, 29, 72, 0.1)',
                      transition: 'all 0.2s ease',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.background = '#E11D48'
                      e.currentTarget.style.color = '#FFFFFF'
                      e.currentTarget.style.transform = 'scale(1.02)'
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = '#FFFFFF'
                      e.currentTarget.style.color = '#E11D48'
                      e.currentTarget.style.transform = 'scale(1)'
                    }}
                  >
                    <IconPhone size={20} color="currentColor" />
                    <span>{hospital?.hotline || hospital?.emergency_phone || hospital?.ambulance_number}</span>
                  </a>
                </div>
              )}

              {/* 3. Our Location Card (আমাদের অবস্থান) */}
              {(hospital?.address || hospital?.name) && (
                <div style={{ background: '#FFFFFF', borderRadius: 20, padding: '22px 24px', border: `1.5px solid ${borderColor}`, boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
                  <h3 style={{ fontSize: 18, fontWeight: 950, color: textColor, marginBottom: 16 }}>
                    আমাদের অবস্থান
                  </h3>
                  
                  {/* Map Preview Container */}
                  <div 
                    style={{ 
                      position: 'relative', 
                      width: '100%', 
                      height: 160, 
                      borderRadius: 14, 
                      overflow: 'hidden', 
                      background: '#E2E8F0',
                      marginBottom: 14,
                      border: '1px solid #CBD5E1'
                    }}
                  >
                    {/* Stylized Map Background Pattern */}
                    <div 
                      style={{
                        position: 'absolute',
                        inset: 0,
                        backgroundImage: 'radial-gradient(#CBD5E1 1.5px, transparent 1.5px), radial-gradient(#94A3B8 1.5px, #F1F5F9 1.5px)',
                        backgroundSize: '24px 24px',
                        backgroundPosition: '0 0, 12px 12px',
                        opacity: 0.8
                      }}
                    />
                    {/* Visual Map Roads/Grid Lines */}
                    <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.4 }} xmlns="http://www.w3.org/2000/svg">
                      <line x1="0" y1="30" x2="300" y2="160" stroke="#94A3B8" strokeWidth="6" />
                      <line x1="80" y1="0" x2="220" y2="160" stroke="#00B875" strokeWidth="4" />
                      <line x1="0" y1="110" x2="300" y2="70" stroke="#60A5FA" strokeWidth="4" />
                      <circle cx="150" cy="80" r="45" fill="#E6F8F3" opacity="0.6" />
                    </svg>

                    {/* Center Location Pin Badge */}
                    <div 
                      style={{ 
                        position: 'absolute', 
                        top: '50%', 
                        left: '50%', 
                        transform: 'translate(-50%, -60%)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        zIndex: 2
                      }}
                    >
                      <div style={{
                        width: 42,
                        height: 42,
                        borderRadius: '50%',
                        background: '#00B875',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 4px 12px rgba(0, 184, 117, 0.4)',
                        border: '2.5px solid #FFFFFF'
                      }}>
                        <IconMapPin size={22} />
                      </div>
                      <div style={{
                        background: '#FFFFFF',
                        color: '#1E293B',
                        fontSize: 11.5,
                        fontWeight: 800,
                        padding: '2px 10px',
                        borderRadius: 8,
                        boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                        marginTop: 4,
                        whiteSpace: 'nowrap',
                        border: '1px solid #E2E8F0'
                      }}>
                        {hospital?.address ? hospital.address.split(',')[0] : (hospital?.name || 'হাসপাতাল')}
                      </div>
                    </div>
                  </div>

                  <p style={{ fontSize: 14, fontWeight: 800, color: textColor, textAlign: 'center', margin: '0 0 14px 0' }}>
                    {hospital?.address || hospital?.name}
                  </p>

                  {/* Direction Button */}
                  <a 
                    href={getGoogleMapsDirectionsUrl(hospital?.latitude, hospital?.longitude, [hospital?.name, hospital?.address].filter(Boolean).join(', '), userLocation?.latitude, userLocation?.longitude)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      background: '#FFFFFF',
                      borderRadius: 12,
                      border: '1.5px solid #E2E8F0',
                      padding: '11px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      color: textColor,
                      fontWeight: 800,
                      fontSize: 14,
                      textDecoration: 'none',
                      transition: 'all 0.2s ease',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.borderColor = primaryGreen
                      e.currentTarget.style.color = primaryGreen
                      e.currentTarget.style.background = '#F0FDF4'
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.borderColor = '#E2E8F0'
                      e.currentTarget.style.color = textColor
                      e.currentTarget.style.background = '#FFFFFF'
                    }}
                  >
                    <IconCompass size={18} color={primaryGreen} />
                    <span>দিক নির্দেশনা দেখুন</span>
                  </a>
                </div>
              )}

              {/* 4. Social Media Card (সামাজিক মাধ্যমে) */}
              {socialLinks.length > 0 && (
                <div style={{ background: '#FFFFFF', borderRadius: 20, padding: '22px 24px', border: `1.5px solid ${borderColor}`, boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
                  <h3 style={{ fontSize: 18, fontWeight: 950, color: textColor, marginBottom: 18 }}>
                    সামাজিক মাধ্যমে
                  </h3>
                  
                  <div className="d-flex align-items-center justify-content-start gap-3 flex-wrap">
                    {socialLinks.map((item, idx) => {
                      const safeUrl = safeHttpUrl(item.url)
                      if (!safeUrl) return null
                      const style = getSocialStyle(item.platform)
                      return (
                        <a 
                          key={item.platform || idx}
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={item.platform}
                          style={{
                            width: 46,
                            height: 46,
                            borderRadius: '50%',
                            background: style.bg,
                            color: '#FFFFFF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            textDecoration: 'none',
                            boxShadow: `0 4px 10px ${style.shadow}`,
                            transition: 'transform 0.2s, box-shadow 0.2s'
                          }}
                          onMouseEnter={e => {
                            e.currentTarget.style.transform = 'translateY(-3px)'
                            e.currentTarget.style.boxShadow = `0 6px 14px ${style.hoverShadow}`
                          }}
                          onMouseLeave={e => {
                            e.currentTarget.style.transform = 'translateY(0)'
                            e.currentTarget.style.boxShadow = `0 4px 10px ${style.shadow}`
                          }}
                        >
                          {getSocialIcon(item.platform)}
                        </a>
                      )
                    })}
                  </div>
                </div>
              )}

            </div>
          </Col>
          )}
        </Row>
      </Container></div>

      {/* 5. Related Hospitals Section (Internal Linking SEO Discovery) */}
      {relatedHospitals && relatedHospitals.length > 0 && (
        <Container className="pb-4">
          <div className="pt-3 pt-lg-4 border-top">
            <div className="mb-3 mb-lg-4">
              <div className="d-flex justify-content-between align-items-center gap-2" style={{ marginBottom: 4 }}>
                <h3 style={{ fontSize: 'clamp(17px, 3.8vw, 22px)', fontWeight: 950, color: textColor, margin: 0 }}>
                  সম্পর্কিত অন্যান্য হাসপাতাল
                </h3>
                {hospital?.district?.slug && (
                  <button
                    type="button"
                    onClick={() => navigate(`/hospitals/${hospital.district_slug || hospital.district?.slug}`)}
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
                    সব হাসপাতাল
                  </button>
                )}
              </div>
              <p style={{
                fontSize: 12.5,
                color: mutedColor,
                margin: 0,
                fontWeight: 600,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                {hospital?.district?.name || 'এই এলাকার'} অন্যান্য হাসপাতাল ও ডায়াগনস্টিক
              </p>
            </div>

            <div className="doc-compact-grid">
              {relatedHospitals.slice(0, 4).map((hosp, idx) => (
                <CompactHospitalCard key={hosp.id || idx} hospital={hosp} userLocation={userLocation} />
              ))}
            </div>
          </div>
        </Container>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap');
        .nav-link:hover { color: #00B875 !important; }

        /* Hide horizontal scrollbar for tab navigation container */
        .sticky-tab-bar .nav::-webkit-scrollbar {
          display: none !important;
        }
        .sticky-tab-bar .nav {
          -ms-overflow-style: none !important;
          scrollbar-width: none !important;
        }

        
        .sticky-tab-bar {
          position: -webkit-sticky;
          position: sticky;
          top: 104px;
          z-index: 1020;
          background: #FFFFFF;
          border-bottom: 1px solid #E2E8F0;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
        }

        .sticky-tab-bar .nav-link {
          border-radius: 12px !important;
          border-bottom: 1.5px solid #E2E8F0 !important;
          text-decoration: none !important;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1) !important;
        }

        .sticky-tab-bar .nav-link:hover {
          background: #FFFFFF !important;
          color: #00B875 !important;
          border-color: #00B875 !important;
          box-shadow: 0 2px 8px rgba(0, 184, 117, 0.15) !important;
          transform: translateY(-1px);
        }

        .sticky-tab-bar .nav-link.active,
        .sticky-tab-bar .nav-link.active:hover {
          background: #00B875 !important;
          color: #FFFFFF !important;
          border-color: #00B875 !important;
          box-shadow: 0 3px 12px rgba(0, 184, 117, 0.3) !important;
          transform: none !important;
        }

        /* Hero Responsive Row */
        @media (min-width: 992px) {
          .sticky-tab-bar .nav {
            gap: 14px !important;
            padding: 12px 0 !important;
          }
          .sticky-tab-bar .nav-link {
            padding: 9px 22px !important;
            font-size: 14px !important;
          }
          .hero-bottom-row {
            flex-direction: row !important;
            flex-wrap: nowrap !important;
            align-items: flex-end !important;
            justify-content: space-between !important;
          }
          .hero-info-card {
            flex: 1 1 auto !important;
            max-width: 580px !important;
            min-width: 0 !important;
          }
          .hero-action-btns {
            flex-shrink: 0 !important;
            flex-wrap: nowrap !important;
            margin-left: auto !important;
          }
          .sticky-tab-bar {
            top: 104px !important;
          }
        }

        @media (max-width: 991px) {
          .db-topbar, .db-main-header, .navbar, footer {
            display: none !important;
          }
          .sticky-tab-bar {
            position: -webkit-sticky !important;
            position: sticky !important;
            top: 58px !important;
            z-index: 1040 !important;
            background: #FFFFFF !important;
            border-bottom: 1px solid #E2E8F0 !important;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04) !important;
            contain: layout paint;
          }
          .sticky-mobile-tabs::-webkit-scrollbar {
            display: none !important;
          }
          .sticky-mobile-tabs {
            -ms-overflow-style: none !important;
            scrollbar-width: none !important;
          }
          .sticky-tab-bar .container {
            padding-left: 0 !important;
            padding-right: 0 !important;
            max-width: 100% !important;
          }
          .sticky-tab-bar .nav {
            display: flex !important;
            flex-wrap: nowrap !important;
            overflow-x: auto !important;
            -webkit-overflow-scrolling: touch !important;
            gap: 8px !important;
            padding: 10px 12px !important;
            width: 100% !important;
            justify-content: flex-start !important;
            align-items: center !important;
          }
          .sticky-tab-bar .nav-item {
            flex: 0 0 auto !important;
            width: auto !important;
          }
          .sticky-tab-bar .nav-link {
            padding: 7px 16px !important;
            font-size: 13px !important;
            white-space: nowrap !important;
            display: inline-flex !important;
            align-items: center !important;
            gap: 6px !important;
            border-radius: 9999px !important;
          }
          .hospital-detail-page,
          .page-wrapper {
            padding-top: 54px !important;
            padding-bottom: 92px !important;
          }
        }

        @media (min-width: 992px) {
          .sticky-sidebar {
            position: sticky;
            top: 180px;
            align-self: start;
          }
        }

        /* ── All Departments 2-Stage Responsive Bottom Sheet (YouTube-style solid sheet) ── */
        @keyframes deptBackdropDimIn {
          from { background-color: rgba(15, 23, 42, 0); }
          to { background-color: rgba(15, 23, 42, 0.55); }
        }

        .hosp-dept-drawer-backdrop {
          position: fixed;
          inset: 0;
          background-color: rgba(15, 23, 42, 0.55);
          z-index: 99999;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          animation: deptBackdropDimIn 0.24s ease-out;
          touch-action: none;
          overscroll-behavior: none;
          overscroll-behavior-y: none;
        }

        .hosp-dept-drawer {
          background: #FFFFFF;
          width: 100%;
          max-width: 520px;
          height: 70vh;
          height: 70dvh;
          max-height: 72dvh;
          border-radius: 18px 18px 0 0;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          box-shadow: 0 -12px 48px rgba(0, 0, 0, 0.28);
          animation: deptSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          position: relative;
          transition: height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1);
          overscroll-behavior: none;
          overscroll-behavior-y: none;
        }

        .hosp-dept-drawer.is-expanded {
          height: 92vh !important;
          height: 92dvh !important;
          max-height: 94dvh !important;
        }

        .hosp-dept-drag-zone {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px 0 6px 0;
          cursor: grab;
          touch-action: none;
          user-select: none;
          background: #FAFAFA;
          flex-shrink: 0;
        }

        .hosp-dept-drag-bar {
          width: 44px;
          height: 4.5px;
          border-radius: 999px;
          background: #CBD5E1;
        }

        @media (min-width: 992px) {
          .hosp-dept-drawer-backdrop {
            align-items: center !important;
            padding: 24px !important;
          }
          .hosp-dept-drawer {
            border-radius: 20px !important;
            max-width: 820px !important;
            height: auto !important;
            max-height: 82vh !important;
            animation: deptFadeIn 0.2s ease !important;
          }
        }

        @keyframes deptFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes deptSlideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }

        @keyframes hospTabSlideFromRight {
          from { opacity: 0; transform: translateX(18px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes hospTabSlideFromLeft {
          from { opacity: 0; transform: translateX(-18px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .hosp-main-content-area {
          overflow-x: clip;
        }
        .hosp-tab-panel-anim.swipe-in-left {
          animation: hospTabSlideFromRight 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .hosp-tab-panel-anim.swipe-in-right {
          animation: hospTabSlideFromLeft 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }
      ` }} />

      {/* All Departments Responsive 2-Stage Bottom Sheet / Modal */}
      {deptModalOpen && typeof document !== 'undefined' && createPortal(
        <div
          ref={deptOverlayRef}
          className="hosp-dept-drawer-backdrop"
          onClick={closeDeptModal}
        >
          <div
            ref={deptSheetRef}
            className={`hosp-dept-drawer ${isDeptSheetExpanded ? 'is-expanded' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Drag Indicator Handle Bar (Swipe down to dismiss, tap to expand/collapse) */}
            <div
              className="hosp-dept-drag-zone d-lg-none"
              onClick={() => {
                if (Date.now() - lastDeptDragEndTimeRef.current < 250) return
                const next = !isDeptSheetExpandedRef.current
                setIsDeptSheetExpanded(next)
                isDeptSheetExpandedRef.current = next
                if (deptSheetRef.current) {
                  deptSheetRef.current.style.transition = 'height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1)'
                  deptSheetRef.current.style.height = next ? '92dvh' : '70dvh'
                  deptSheetRef.current.style.maxHeight = next ? '92dvh' : '70dvh'
                }
              }}
            >
              <div className="hosp-dept-drag-bar" />
            </div>

            {/* Header */}
            <div
              className="hosp-dept-header"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 22px 14px',
                borderBottom: '1px solid #F1F5F9',
                background: '#FAFAFA',
                flexShrink: 0
              }}
            >
              <div>
                <div style={{ fontSize: 18, fontWeight: 950, color: textColor, display: 'flex', alignItems: 'center', gap: 10, fontFamily: "'Hind Siliguri', sans-serif" }}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: '#E6F8F3', color: primaryGreen, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <IconStethoscope size={20} />
                  </div>
                  আমাদের সকল ডিপার্টমেন্ট সমূহ
                </div>
                <p style={{ fontSize: 12.5, color: mutedColor, margin: '4px 0 0 0', fontWeight: 600, fontFamily: "'Hind Siliguri', sans-serif" }}>
                  {hospital?.name || 'হাসপাতাল'}-এর মোট {stats?.departments?.count ?? departments.length}টি বিশেষায়িত বিভাগ
                </p>
              </div>
              <button
                type="button"
                onClick={closeDeptModal}
                style={{
                  background: '#F1F5F9',
                  border: 'none',
                  borderRadius: '50%',
                  width: 34,
                  height: 34,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748B',
                  cursor: 'pointer',
                  transition: 'background 0.15s ease'
                }}
                title="বন্ধ করুন"
              >
                <IconX size={18} />
              </button>
            </div>

            {/* Search Box */}
            <div style={{ padding: '12px 20px 8px', background: '#FFFFFF', borderBottom: '1px solid #F1F5F9', flexShrink: 0 }}>
              <div style={{ position: 'relative' }}>
                <IconSearch size={18} color="#94A3B8" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="ডিপার্টমেন্টের নাম দিয়ে খুঁজুন..."
                  value={deptSearchQuery}
                  onChange={(e) => setDeptSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 14px 10px 40px',
                    borderRadius: 12,
                    border: '1.5px solid #E2E8F0',
                    fontSize: 14,
                    fontWeight: 600,
                    outline: 'none',
                    transition: 'border-color 0.2s',
                    fontFamily: 'inherit'
                  }}
                  onFocus={(e) => e.target.style.borderColor = primaryGreen}
                  onBlur={(e) => e.target.style.borderColor = '#E2E8F0'}
                />
                {deptSearchQuery && (
                  <button
                    onClick={() => setDeptSearchQuery('')}
                    style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'transparent', color: '#94A3B8', cursor: 'pointer' }}
                  >
                    <IconX size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* Department Grid in Modal */}
            <div ref={deptBodyRef} style={{ padding: '16px 20px 24px', flex: 1, overflowY: 'auto', WebkitOverflowScrolling: 'touch' }}>
              <Row className="g-3">
                {filteredDepartments.map((dept, idx) => (
                  <Col key={dept.id || idx} xs={12} sm={6} md={4}>
                    <div
                      onClick={() => {
                        closeDeptModal()
                        const hId = hospital?.id || hospital?.public_id || id;
                        const hName = hospital?.name || hospital?.name_bn || '';
                        const sId = dept.specialty_id || (/^\d+$/.test(String(dept.id)) ? dept.id : '');
                        const specParam = sId ? `&specialty_id=${sId}` : (dept.slug ? `&specialty=${encodeURIComponent(dept.slug)}` : '');
                        const deptParam = dept.name_en ? `&department=${encodeURIComponent(dept.name_en)}` : (dept.name ? `&department=${encodeURIComponent(dept.name)}` : '');
                        navigate(`/doctors?hospital_id=${hId}${specParam}${deptParam}${hName ? `&hospital_name=${encodeURIComponent(hName)}` : ''}`)
                      }}
                      style={{
                        padding: '14px 16px',
                        borderRadius: 14,
                        border: `1.5px solid #F1F5F9`,
                        background: '#FFFFFF',
                        color: textColor,
                        height: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 14,
                        transition: 'all 0.2s ease',
                        cursor: 'pointer',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.borderColor = primaryGreen
                        e.currentTarget.style.background = '#F0FDF4'
                        e.currentTarget.style.transform = 'translateY(-2px)'
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.borderColor = '#F1F5F9'
                        e.currentTarget.style.background = '#FFFFFF'
                        e.currentTarget.style.transform = 'translateY(0)'
                      }}
                    >
                      <div style={{
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        background: '#E6F8F3',
                        color: primaryGreen,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        {dept.icon}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontSize: 15, fontWeight: 900, margin: 0, color: textColor }}>{dept.name}</p>
                        <p style={{ fontSize: 12, fontWeight: 600, color: mutedColor, margin: '2px 0 0 0' }}>{dept.sub}</p>
                      </div>
                    </div>
                  </Col>
                ))}
                {filteredDepartments.length === 0 && (
                  <Col xs={12}>
                    <div className="text-center py-4" style={{ color: mutedColor }}>
                      <p style={{ margin: 0, fontWeight: 600 }}>কোনো ডিপার্টমেন্ট পাওয়া যায়নি</p>
                    </div>
                  </Col>
                )}
              </Row>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Review Modals */}
      <ReviewReplyModal
        show={Boolean(selectedReviewForReply)}
        onHide={() => setSelectedReviewForReply(null)}
        review={selectedReviewForReply}
        responderType="hospital"
        responderId={hospital?.id || hospital?.public_id}
      />

      <ReviewReportModal
        show={Boolean(selectedReviewForReport)}
        onHide={() => setSelectedReviewForReport(null)}
        review={selectedReviewForReport}
      />

      <ReviewFormModal
        show={isWriteReviewOpen || Boolean(selectedReviewForEdit)}
        onHide={() => {
          setIsWriteReviewOpen(false)
          setSelectedReviewForEdit(null)
        }}
        reviewType="hospital"
        hospital={hospital}
        existingReview={selectedReviewForEdit}
        onSuccess={() => {
          setIsWriteReviewOpen(false)
          setSelectedReviewForEdit(null)
        }}
      />

      <ShareModal show={shareModalOpen} onHide={closeShareModal} shareData={shareData} />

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
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          {/* Left: Hotline Call Capsule (or Directions pill when hotline unavailable) */}
          {(() => {
            const effectiveHotline = hospital?.hotline;
            return effectiveHotline ? (
              <a
                href={`tel:${effectiveHotline}`}
                aria-label={`হটলাইনে কল করুন: ${effectiveHotline}`}
                style={{
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '0 12px',
                  height: 46,
                  minWidth: 0,
                  maxWidth: '46%',
                  background: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  borderRadius: 14,
                  boxSizing: 'border-box',
                  flexShrink: 1
                }}
              >
                <span style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: '#FFFFFF',
                  color: '#059669',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 1px 4px rgba(5, 150, 105, 0.14)'
                }}>
                  <IconPhone size={15} stroke={2.2} />
                </span>
                <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <span style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: '#059669',
                    lineHeight: 1.1,
                    marginBottom: 1,
                    display: 'block'
                  }}>
                    হটলাইন
                  </span>
                  <span style={{
                    fontSize: 12.5,
                    fontWeight: 800,
                    color: '#0F172A',
                    lineHeight: 1.15,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    display: 'block'
                  }}>
                    {effectiveHotline}
                  </span>
                </div>
              </a>
            ) : (
              <a
                href={getGoogleMapsDirectionsUrl(hospital?.latitude, hospital?.longitude, hospital?.address || hospital?.name || '', userLocation?.latitude, userLocation?.longitude)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="দিকনির্দেশনা দেখুন"
                style={{
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '0 14px',
                  height: 46,
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: 14,
                  color: '#0F172A',
                  fontSize: 13,
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  boxSizing: 'border-box'
                }}
              >
                <IconMapPin size={17} stroke={2.2} color="#059669" />
                <span>লোকেশন</span>
              </a>
            );
          })()}

          {/* Right: Primary Appointment Button */}
          <button
            type="button"
            aria-label="অ্যাপয়েন্টমেন্ট নিন"
            onClick={() => {
              const hId = hospital?.id || hospital?.public_id || id;
              const hName = hospital?.name || hospital?.name_bn || '';
              navigate(`/doctors?hospital_id=${hId}${hName ? `&hospital_name=${encodeURIComponent(hName)}` : ''}`);
            }}
            style={{
              flex: 1,
              height: 46,
              background: 'linear-gradient(135deg, #00B875 0%, #059669 100%)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: 14,
              padding: '0 16px',
              fontSize: 14.5,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              boxShadow: '0 6px 18px -3px rgba(0, 184, 117, 0.42)',
              fontFamily: 'inherit',
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            <IconCalendarEvent size={18} stroke={2.2} color="#FFFFFF" />
            <span>অ্যাপয়েন্টমেন্ট নিন</span>
          </button>
        </div>
      </div>
      <ImageLightbox
        images={photos}
        initialIndex={lightboxIndex ?? 0}
        isOpen={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
        title={hospital?.name || hospital?.name_bn || ''}
      />
    </div>
  )
}

export default HospitalDetailPage
