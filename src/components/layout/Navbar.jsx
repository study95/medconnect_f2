import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { Navbar, Nav, NavDropdown, Container, Button } from 'react-bootstrap'
import { useAuth } from '../../context/AuthContext'
import { getColor, getInitials } from '../../utils/avatar'
import { 
  LayoutGrid, User, LogOut, Calendar, Phone, Mail, ChevronDown, ChevronUp, 
  CalendarCheck, LogIn, UserPlus, Stethoscope, Building2, 
  ShieldCheck, FileText, HelpCircle, Home, Menu, X,
  Bell, Search, ChevronRight, ArrowRight, Activity, Headphones, Hourglass, Droplet, Store, Ambulance, Briefcase, Sparkles
} from 'lucide-react'
import NotificationDropdown from './NotificationDropdown'
import GuestNotificationPrompt from './GuestNotificationPrompt'
import { getContent, useSiteSettings } from '../../utils/contentService'
import { getMediaUrl } from '../../utils/mediaUtils'
import { useTypewriter } from '../../hooks/useTypewriter'
import SearchTypeaheadDropdown from '../common/SearchTypeaheadDropdown'

const NAV_DOCTOR_SEARCH_PHRASES = [
  'ডাক্তার, বিশেষজ্ঞতা বা হাসপাতাল খুঁজুন...',
  'ডাক্তারের নাম লিখুন... (যেমন: ডাঃ শফিকুল ইসলাম)',
  'বিশেষজ্ঞতা দিয়ে খুঁজুন... (যেমন: মেডিসিন, হৃদরোগ)',
  'হাসপাতাল লিখুন... (যেমন: স্কয়ার, পপুলার)',
  'এলাকা বা শহর দিয়ে খুঁজুন... (যেমন: ধানমন্ডি, সিলেট)'
]

const NAV_HOSPITAL_SEARCH_PHRASES = [
  'হাসপাতাল বা ক্লিনিক খুঁজুন...',
  'হাসপাতালের নাম লিখুন... (যেমন: অ্যাপোলো, ঢাকা মেডিকেল)',
  'ধরন লিখুন... (যেমন: ডায়াগনস্টিক, ক্লিনিক, ট্রমা)',
  'এলাকা দিয়ে খুঁজুন... (যেমন: উত্তরা, সিলেট সদর)'
]

function AppNavbar() {
  const { 
    user, isLoggedIn, isStaff, isAdmin, isDoctor, isManager, isAgent, isPatient,
    isPendingDoctor, isPendingHospital, isPendingVerification, logout 
  } = useAuth()
  const site = useSiteSettings()
  const siteLogo = site?.logo_url ? getMediaUrl(site.logo_url, '/doctorBookletLogo.png') : '/doctorBookletLogo.png'
  const siteName = site?.name || 'Doctor Booklet'
  const rawUserPhoto =
    user?.photo ||
    user?.profile_pic ||
    user?.doctor?.photo ||
    user?.hospital?.logo_url ||
    user?.hospital?.photo_url ||
    user?.hospital?.photo ||
    user?.agent?.photo ||
    null
  const userAvatarUrl = isLoggedIn && rawUserPhoto ? getMediaUrl(rawUserPhoto, '') : ''
  const [avatarImgError, setAvatarImgError] = useState(false)
  useEffect(() => {
    setAvatarImgError(false)
  }, [userAvatarUrl])
  const navigate = useNavigate()
  const location = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const isDetailPath = (prefix) => {
    if (!location.pathname.startsWith(prefix + '/')) return false
    if (location.pathname === prefix || location.pathname.startsWith(prefix + '/view/')) return false
    const segments = location.pathname.replace(new RegExp(`^${prefix}/`), '').split('/').filter(Boolean)
    if (segments.length >= 3) return true
    if (segments.length === 1) {
      const s = segments[0]
      return /^\d+$/.test(s) || (s.length === 26 && /^[0-9A-HJ-KM-NP-TV-Z]+$/i.test(s)) || /^(DR-|HP-)/i.test(s)
    }
    return false
  }
  const isHospitalDetailPage = isDetailPath('/hospitals')
  const isDoctorDetailPage = isDetailPath('/doctors')
  const isDetailPage = isHospitalDetailPage || isDoctorDetailPage
  const isDoctorsPage = location.pathname === '/doctors' || location.pathname.startsWith('/doctors/')
  const isHospitalsPage = location.pathname === '/hospitals' || location.pathname.startsWith('/hospitals/')
  const isDoctorListing = isDoctorsPage && !isDoctorDetailPage
  const isHospitalListing = isHospitalsPage && !isHospitalDetailPage
  const isSearchableListing = isDoctorListing || isHospitalListing

  const [searchParams, setSearchParams] = useSearchParams()
  const [navSearchText, setNavSearchText] = useState('')
  const [navSearching, setNavSearching] = useState(false)
  const [isTypeaheadOpen, setIsTypeaheadOpen] = useState(false)

  useEffect(() => {
    const handleLoading = (e) => {
      setNavSearching(Boolean(e.detail))
    }
    window.addEventListener('listing-search-loading', handleLoading)
    return () => window.removeEventListener('listing-search-loading', handleLoading)
  }, [])

  const searchPhrases = isHospitalListing ? NAV_HOSPITAL_SEARCH_PHRASES : NAV_DOCTOR_SEARCH_PHRASES
  const animatedPlaceholder = useTypewriter(searchPhrases, 70, 35, 1800)

  useEffect(() => {
    if (isSearchableListing) {
      setNavSearchText(searchParams.get('search') || '')
    } else {
      setNavSearchText('')
    }
  }, [searchParams, isSearchableListing])

  // Synchronize search text in real time with the listing page's search input
  const hadPageQueryRef = useRef(false)

  useEffect(() => {
    const handlePageOpen = (e) => {
      hadPageQueryRef.current = Boolean(e.detail)
    }
    window.addEventListener('listing-typeahead-active', handlePageOpen)
    return () => window.removeEventListener('listing-typeahead-active', handlePageOpen)
  }, [])

  useEffect(() => {
    if (scrolled && hadPageQueryRef.current && navSearchText.trim().length >= 2) {
      setIsTypeaheadOpen(true)
    } else if (!scrolled) {
      setIsTypeaheadOpen(false)
    }
  }, [scrolled, navSearchText])

  useEffect(() => {
    const handleSyncFromPage = (e) => {
      if (typeof e.detail === 'string') {
        setNavSearchText(e.detail)
      }
    }
    window.addEventListener('sync-listing-search', handleSyncFromPage)
    if (isSearchableListing) {
      window.dispatchEvent(new CustomEvent('request-listing-search'))
    }
    return () => window.removeEventListener('sync-listing-search', handleSyncFromPage)
  }, [isSearchableListing, scrolled])

  const handleNavSearchChange = (val) => {
    setNavSearchText(val)
    window.dispatchEvent(new CustomEvent('sync-nav-search', { detail: val }))
  }

  const handleNavSearchSubmit = (e) => {
    if (e && e.preventDefault) e.preventDefault()
    setIsTypeaheadOpen(false)
    setNavSearching(true)
    const q = navSearchText.trim()
    const next = new URLSearchParams(searchParams)
    if (q) {
      next.set('search', q)
    } else {
      next.delete('search')
    }
    setSearchParams(next)
    window.dispatchEvent(new CustomEvent('submit-listing-search', { detail: q }))
    setTimeout(() => setNavSearching(false), 700)
  }

  const handleNavClearSearch = () => {
    setNavSearchText('')
    setIsTypeaheadOpen(false)
    window.dispatchEvent(new CustomEvent('sync-nav-search', { detail: '' }))
    window.dispatchEvent(new CustomEvent('submit-listing-search', { detail: '' }))
    const next = new URLSearchParams(searchParams)
    next.delete('search')
    setSearchParams(next)
  }

  const handleNavSelectSearchAll = (q, category) => {
    setIsTypeaheadOpen(false)
    if (category === 'hospital' && !isHospitalListing) {
      navigate(`/hospitals?search=${encodeURIComponent(q)}`)
    } else if (category === 'doctor' && !isDoctorListing) {
      navigate(`/doctors?search=${encodeURIComponent(q)}`)
    } else {
      setNavSearchText(q)
      setNavSearching(true)
      const next = new URLSearchParams(searchParams)
      if (q) {
        next.set('search', q)
      } else {
        next.delete('search')
      }
      setSearchParams(next)
      window.dispatchEvent(new CustomEvent('sync-nav-search', { detail: q }))
      window.dispatchEvent(new CustomEvent('submit-listing-search', { detail: q }))
      setTimeout(() => setNavSearching(false), 700)
    }
  }
  const isAuthPage = location.pathname.startsWith('/login') ||
                     location.pathname === '/agent/login' ||
                     location.pathname === '/agent-login' ||
                     (location.pathname === '/register' || location.pathname.startsWith('/register/')) ||
                     location.pathname.startsWith('/pending-verification') ||
                     location.pathname.startsWith('/forgot-password') ||
                     location.pathname.startsWith('/reset-password')

  const authRedirectState = isAuthPage ? undefined : { from: location }


  useEffect(() => {
    if (expanded) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [expanded])

  const [topbarVisible, setTopbarVisible] = useState(true)
  const [mobileHeaderVisible, setMobileHeaderVisible] = useState(true)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [servicesMenuOpen, setServicesMenuOpen] = useState(false)
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false)
  const userMenuRef = useRef(null)
  const servicesMenuRef = useRef(null)
  const servicesMegaPanelRef = useRef(null)
  const servicesCloseTimerRef = useRef(null)
  const lastScrollYRef = useRef(0)

  const isServicesRouteActive = (pathname) => (
    pathname === '/pharmacies' || pathname.startsWith('/pharmacies/') || pathname === '/pharmacy-register' ||
    pathname === '/blood-donors' || pathname.startsWith('/blood-donors/') ||
    pathname === '/ambulances' || pathname.startsWith('/ambulances/') || pathname === '/ambulance-register' ||
    pathname === '/services' || pathname.startsWith('/services/') ||
    pathname === '/specialties' || pathname.startsWith('/specialties/') ||
    pathname === '/packages' || pathname.startsWith('/packages/') || pathname === '/pricing'
  )
  const isAnyServiceActive = isServicesRouteActive(location.pathname)

  const openServicesMenu = () => {
    if (servicesCloseTimerRef.current) {
      clearTimeout(servicesCloseTimerRef.current)
      servicesCloseTimerRef.current = null
    }
    setServicesMenuOpen(true)
  }

  const scheduleCloseServicesMenu = () => {
    if (servicesCloseTimerRef.current) clearTimeout(servicesCloseTimerRef.current)
    servicesCloseTimerRef.current = setTimeout(() => {
      setServicesMenuOpen(false)
      servicesCloseTimerRef.current = null
    }, 160)
  }

  useEffect(() => {
    setMobileHeaderVisible(true)
    setTopbarVisible(true)
    setScrolled(false)
    setServicesMenuOpen(false)
    setMobileServicesOpen(isServicesRouteActive(location.pathname))
  }, [location.pathname])

  useEffect(() => {
    if (isSearchableListing && scrolled) {
      setServicesMenuOpen(false)
    }
  }, [isSearchableListing, scrolled])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false)
      }
      const clickedInsideServicesTrigger = servicesMenuRef.current?.contains(e.target)
      const clickedInsideServicesPanel = servicesMegaPanelRef.current?.contains(e.target)
      if (!clickedInsideServicesTrigger && !clickedInsideServicesPanel) {
        setServicesMenuOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setServicesMenuOpen(false)
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
      if (servicesCloseTimerRef.current) clearTimeout(servicesCloseTimerRef.current)
    }
  }, [])

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY
      const deltaY = currentScrollY - lastScrollYRef.current

      if (isSearchableListing) {
        // Desktop zero-duplicate smart handoff:
        // Only reveal the sticky navbar search bar once the page's own desktop search bar
        // has scrolled behind the navbar (prevents two search bars appearing simultaneously).
        if (currentScrollY <= 10) {
          setTopbarVisible(true)
          setScrolled(false)
        } else {
          const pageSearchEl = document.querySelector('.doc-desktop-search, .hosp-desktop-search')
          const rect = pageSearchEl ? pageSearchEl.getBoundingClientRect() : null
          if (rect && rect.height > 0) {
            const zoomRaw = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--site-zoom'))
            const siteZoom = Number.isFinite(zoomRaw) && zoomRaw > 0 ? zoomRaw : 1
            const scrolledNavBottom = 66 * siteZoom
            if (rect.bottom <= scrolledNavBottom + 4) {
              setTopbarVisible(false)
              setScrolled(true)
            } else if (rect.bottom >= scrolledNavBottom + 14) {
              setTopbarVisible(true)
              setScrolled(false)
            }
          } else if (currentScrollY <= 140) {
            setTopbarVisible(true)
            setScrolled(false)
          } else {
            setTopbarVisible(false)
            setScrolled(true)
          }
        }

        // Mobile header: hide when scrolling down, reveal when scrolling up
        if (currentScrollY <= 20) {
          setMobileHeaderVisible(true)
        } else if (deltaY > 6 && currentScrollY > 60) {
          setMobileHeaderVisible(false)
        } else if (deltaY < -18) {
          setMobileHeaderVisible(true)
        }
      } else if (isDetailPage) {
        setTopbarVisible(true)
        setScrolled(false)
        setMobileHeaderVisible(true)
      } else {
        // On all other pages (Home, About, Services, Contact, etc.)
        setTopbarVisible(true)
        setScrolled(currentScrollY > 20)
        setMobileHeaderVisible(true)
      }

      lastScrollYRef.current = currentScrollY
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [isSearchableListing, isDetailPage])

  const closeMenu = () => setExpanded(false)

  // Drawer Touch Refs for Edge-Swipe to Open and Swipe to Close
  const drawerRef = useRef(null)
  const backdropRef = useRef(null)
  const isEdgeSwipingRef = useRef(false)
  const isCloseSwipingRef = useRef(false)
  const touchStartXRef = useRef(0)
  const touchStartYRef = useRef(0)
  const currentDragOffsetRef = useRef(0)

  // ── RIGHT EDGE SWIPE-TO-OPEN & SWIPE-TO-CLOSE GESTURE ──
  useEffect(() => {
    const drawer = drawerRef.current
    const backdrop = backdropRef.current
    if (!drawer) return

    const getDrawerWidth = () => Math.min(window.innerWidth * 0.86, 330)

    // 1. Edge-swipe to open (when closed)
    const handleWindowTouchStart = (e) => {
      if (expanded) return
      if (e.touches.length !== 1) return
      const touch = e.touches[0]
      // Trigger only within 28px of right viewport edge
      if (touch.clientX < window.innerWidth - 28) return

      touchStartXRef.current = touch.clientX
      touchStartYRef.current = touch.clientY
      isEdgeSwipingRef.current = true
      currentDragOffsetRef.current = 0
    }

    const handleWindowTouchMove = (e) => {
      if (!isEdgeSwipingRef.current || expanded) return
      const touch = e.touches[0]
      const deltaX = touch.clientX - touchStartXRef.current // negative when moving left
      const deltaY = touch.clientY - touchStartYRef.current

      // If user is mostly scrolling vertically, abort edge swipe
      if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaX) < 14) {
        isEdgeSwipingRef.current = false
        return
      }

      if (deltaX < -8) {
        if (e.cancelable) e.preventDefault()
        const drawerW = getDrawerWidth()
        const offset = Math.max(0, drawerW + deltaX)
        currentDragOffsetRef.current = deltaX

        drawer.style.transition = 'none'
        drawer.style.transform = `translateX(${offset}px)`

        if (backdrop) {
          const progress = Math.min(1, Math.max(0, (drawerW - offset) / drawerW))
          backdrop.style.transition = 'none'
          backdrop.style.visibility = 'visible'
          backdrop.style.opacity = String(progress)
        }
      }
    }

    const handleWindowTouchEnd = () => {
      if (!isEdgeSwipingRef.current || expanded) return
      isEdgeSwipingRef.current = false
      const dragDistance = -currentDragOffsetRef.current

      if (dragDistance >= 55) {
        // Snap open
        drawer.style.transition = 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)'
        drawer.style.transform = 'translateX(0)'
        if (backdrop) {
          backdrop.style.transition = 'all 0.28s ease'
          backdrop.style.opacity = '1'
        }
        setTimeout(() => {
          setExpanded(true)
          drawer.style.transform = ''
          drawer.style.transition = ''
          if (backdrop) {
            backdrop.style.opacity = ''
            backdrop.style.visibility = ''
            backdrop.style.transition = ''
          }
        }, 280)
      } else {
        // Snap closed
        drawer.style.transition = 'transform 0.22s ease'
        drawer.style.transform = 'translateX(100%)'
        if (backdrop) {
          backdrop.style.transition = 'all 0.22s ease'
          backdrop.style.opacity = '0'
        }
        setTimeout(() => {
          drawer.style.transform = ''
          drawer.style.transition = ''
          if (backdrop) {
            backdrop.style.visibility = 'hidden'
            backdrop.style.opacity = ''
            backdrop.style.transition = ''
          }
        }, 220)
      }
    }

    // 2. Swipe to close (when open)
    const handleDrawerTouchStart = (e) => {
      if (!expanded) return
      if (e.touches.length !== 1) return
      const touch = e.touches[0]
      touchStartXRef.current = touch.clientX
      touchStartYRef.current = touch.clientY
      isCloseSwipingRef.current = true
      currentDragOffsetRef.current = 0
    }

    const handleDrawerTouchMove = (e) => {
      if (!isCloseSwipingRef.current || !expanded) return
      const touch = e.touches[0]
      const deltaX = touch.clientX - touchStartXRef.current // positive when moving right
      const deltaY = touch.clientY - touchStartYRef.current

      if (deltaX > 10 && deltaX > Math.abs(deltaY) * 1.2) {
        const drawerW = getDrawerWidth()
        currentDragOffsetRef.current = deltaX

        drawer.style.transition = 'none'
        drawer.style.transform = `translateX(${deltaX}px)`

        if (backdrop) {
          const progress = Math.max(0, 1 - deltaX / drawerW)
          backdrop.style.transition = 'none'
          backdrop.style.opacity = String(progress)
        }
      }
    }

    const handleDrawerTouchEnd = () => {
      if (!isCloseSwipingRef.current || !expanded) return
      isCloseSwipingRef.current = false
      const dragDistance = currentDragOffsetRef.current

      if (dragDistance >= 60) {
        // Snap close
        drawer.style.transition = 'transform 0.24s ease'
        drawer.style.transform = 'translateX(100%)'
        if (backdrop) {
          backdrop.style.transition = 'all 0.24s ease'
          backdrop.style.opacity = '0'
        }
        setTimeout(() => {
          closeMenu()
          drawer.style.transform = ''
          drawer.style.transition = ''
          if (backdrop) {
            backdrop.style.opacity = ''
            backdrop.style.visibility = ''
            backdrop.style.transition = ''
          }
        }, 240)
      } else {
        // Snap back open
        drawer.style.transition = 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
        drawer.style.transform = 'translateX(0)'
        if (backdrop) {
          backdrop.style.transition = 'all 0.2s ease'
          backdrop.style.opacity = '1'
        }
        setTimeout(() => {
          drawer.style.transform = ''
          drawer.style.transition = ''
          if (backdrop) {
            backdrop.style.opacity = ''
            backdrop.style.transition = ''
          }
        }, 200)
      }
    }

    window.addEventListener('touchstart', handleWindowTouchStart, { passive: true })
    window.addEventListener('touchmove', handleWindowTouchMove, { passive: false })
    window.addEventListener('touchend', handleWindowTouchEnd, { passive: true })

    drawer.addEventListener('touchstart', handleDrawerTouchStart, { passive: true })
    drawer.addEventListener('touchmove', handleDrawerTouchMove, { passive: true })
    drawer.addEventListener('touchend', handleDrawerTouchEnd, { passive: true })

    return () => {
      window.removeEventListener('touchstart', handleWindowTouchStart)
      window.removeEventListener('touchmove', handleWindowTouchMove)
      window.removeEventListener('touchend', handleWindowTouchEnd)

      drawer.removeEventListener('touchstart', handleDrawerTouchStart)
      drawer.removeEventListener('touchmove', handleDrawerTouchMove)
      drawer.removeEventListener('touchend', handleDrawerTouchEnd)
    }
  }, [expanded])

  const handleLogout = () => {
    closeMenu()
    logout()
    navigate('/')
  }

  const getUserTypeLabel = () => {
    if (isAdmin) return 'অ্যাডমিনিস্ট্রেটর'
    if (isDoctor) return 'ডাক্তার'
    if (isManager) return 'হাসপাতাল ম্যানেজার'
    if (isAgent) return 'এজেন্ট'
    if (isPendingDoctor) return 'ডাক্তার (যাচাইকরণাধীন)'
    if (isPendingHospital) return 'হাসপাতাল (যাচাইকরণাধীন)'
    if (isPatient) return 'রোগী'
    return 'ব্যবহারকারী'
  }

  const getAdminLinkLabel = () => {
    if (isAdmin) return 'অ্যাডমিন প্যানেল'
    if (isDoctor) return 'ডাক্তার প্যানেল'
    if (isManager) return 'হাসপাতাল প্যানেল'
    if (isAgent) return 'ড্যাশবোর্ড'
    return 'ম্যানেজমেন্ট প্যানেল'
  }

  const getNotificationsPath = () => {
    if (isAdmin) return '/admin/notifications'
    if (isDoctor) return '/doctor/notifications'
    if (isManager) return '/hospital/notifications'
    if (isAgent) return '/agent/notifications'
    return '/notifications'
  }

  const getDashboardPath = () => {
    if (isAdmin) return '/admin/dashboard'
    if (isDoctor) return '/doctor/dashboard'
    if (isManager) return '/hospital/dashboard'
    if (isAgent) return '/agent'
    return '/admin/dashboard'
  }

  const SERVICE_DROPDOWN_ITEMS = [
    {
      label: 'ফার্মেসি',
      desc: 'নিকটস্থ যাচাইকৃত ফার্মেসি খুঁজুন',
      path: '/pharmacies',
      matchPaths: ['/pharmacies', '/pharmacy-register'],
      icon: <Store size={17} strokeWidth={2.1} />,
      color: '#059669',
      bg: '#ECFDF5',
    },
    {
      label: 'রক্তদাতা',
      desc: 'জরুরি রক্তদাতা নেটওয়ার্ক ও নিবন্ধন',
      path: '/blood-donors',
      matchPaths: ['/blood-donors'],
      icon: <Droplet size={17} strokeWidth={2.1} />,
      color: '#E11D48',
      bg: '#FFF1F2',
    },
    {
      label: 'অ্যাম্বুলেন্স',
      desc: '২৪/৭ জরুরি অ্যাম্বুলেন্স হটলাইন',
      path: '/ambulances',
      matchPaths: ['/ambulances'],
      icon: <Ambulance size={17} strokeWidth={2.1} />,
      color: '#DC2626',
      bg: '#FEF2F2',
    },
    {
      label: 'ই-সেবা',
      desc: 'ডিজিটাল প্ল্যাটফর্ম ও স্মার্ট সুবিধাসমূহ',
      path: '/services',
      matchPaths: ['/services'],
      icon: <Activity size={17} strokeWidth={2.1} />,
      color: '#0284C7',
      bg: '#F0F9FF',
    },
    {
      label: 'প্যাকেজ ও মূল্য',
      desc: 'ডাক্তার ও হাসপাতাল সাবস্ক্রিপশন প্ল্যান',
      path: '/packages',
      matchPaths: ['/packages', '/pricing'],
      icon: <Sparkles size={17} strokeWidth={2.1} />,
      color: '#D97706',
      bg: '#FFFBEB',
    },
  ]

  const MEGA_DIRECTORY_ITEMS = SERVICE_DROPDOWN_ITEMS.slice(0, 3)

  const MEGA_PLATFORM_ITEMS = [
    ...SERVICE_DROPDOWN_ITEMS.slice(3),
    {
      label: 'বিশেষজ্ঞতা তালিকা',
      desc: 'রোগ অনুযায়ী সঠিক বিশেষজ্ঞ বিভাগ খুঁজুন',
      path: '/specialties',
      matchPaths: ['/specialties'],
      icon: <Stethoscope size={17} strokeWidth={2.1} />,
      color: '#7C3AED',
      bg: '#F5F3FF',
    },
  ]

  const MEGA_COMMUNITY_LINKS = [
    {
      label: 'রক্তদাতা হিসেবে নিবন্ধন করুন',
      sub: 'জরুরি মুহূর্তে জীবন বাঁচাতে যুক্ত হোন',
      path: '/blood-donors/register',
      color: '#E11D48',
      bg: '#FFF1F2',
      icon: <Droplet size={15} strokeWidth={2.2} />,
    },
    {
      label: 'আপনার ফার্মেসি তালিকাভুক্ত করুন',
      sub: 'ডিজিটাল ফার্মেসি ডিরেক্টরিতে যুক্ত হোন',
      path: '/pharmacy-register',
      color: '#059669',
      bg: '#ECFDF5',
      icon: <Store size={15} strokeWidth={2.2} />,
    },
    {
      label: 'অ্যাম্বুলেন্স সার্ভিস যুক্ত করুন',
      sub: '২৪/৭ জরুরি সেবা নেটওয়ার্কে নিবন্ধন',
      path: '/ambulance-register',
      color: '#DC2626',
      bg: '#FEF2F2',
      icon: <Ambulance size={15} strokeWidth={2.2} />,
    },
  ]

  const isServiceItemActive = (item) =>
    item.matchPaths.some(p => location.pathname === p || location.pathname.startsWith(p + '/'))

  const NAV_LINKS = [
    { label: 'হোম', path: '/', Icon: Home },
    { label: 'ডাক্তার', path: '/doctors', Icon: Stethoscope },
    { label: 'হাসপাতাল', path: '/hospitals', Icon: Building2 },
    { label: 'সেবাসমূহ', isServicesDropdown: true, Icon: LayoutGrid },
    { label: 'যোগাযোগ', path: '/contact', Icon: Headphones },
  ]

  const MOBILE_NAV_LINKS = [
    { label: 'হোম', path: '/', icon: <Home size={15} />, iconBg: '#ECFDF5', iconColor: '#059669' },
    { label: 'ডাক্তার', path: '/doctors', icon: <Stethoscope size={15} />, iconBg: '#EFF6FF', iconColor: '#2563EB' },
    { label: 'হাসপাতাল', path: '/hospitals', icon: <Building2 size={15} />, iconBg: '#F5F3FF', iconColor: '#7C3AED' },
    { label: 'সেবাসমূহ', isServicesDropdown: true, icon: <LayoutGrid size={15} />, iconBg: '#FFF7ED', iconColor: '#EA580C' },
    { label: 'যোগাযোগ', path: '/contact', icon: <Headphones size={15} />, iconBg: '#F0F9FF', iconColor: '#0284C7' },
  ]

  return (
    <>
      <style>{`
        :root {
          --header-height: ${isAuthPage ? '0px' : (scrolled ? '102px' : '104px')};
          --sticky-top: ${topbarVisible ? '134px' : '98px'};
        }
        .page-wrapper {
          padding-top: var(--header-height) !important;
        }
        @media (max-width: 991px) {
          :root {
            --header-height: ${isAuthPage || isDetailPage ? '0px !important' : '58px !important'};
            --sticky-top: ${isAuthPage || isDetailPage ? '0px !important' : (mobileHeaderVisible ? '58px !important' : '0px !important')};
            --mobile-search-top: ${isAuthPage || isDetailPage ? '0px !important' : (mobileHeaderVisible ? '58px !important' : '0px !important')};
          }
          .page-wrapper {
            padding-top: var(--header-height) !important;
          }
          .hospital-detail-page {
            padding-top: 48px !important;
          }
          .doctor-detail-page {
            padding-top: 50px !important;
          }
          body:has(.doctor-detail-page) header.fixed-top,
          body:has(.hospital-detail-page) header.fixed-top {
            display: none !important;
          }
          header.fixed-top {
            transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1);
          }
          header.fixed-top.mobile-header-hidden {
            transform: translateY(-100%);
          }
        }

        .db-topbar {
          background: linear-gradient(90deg, #00B875 0%, #009E64 50%, #008754 100%);
          color: #FFFFFF;
          font-size: 12.5px;
          font-weight: 500;
          height: 36px;
          display: flex;
          align-items: center;
          border-bottom: 1px solid rgba(255, 255, 255, 0.2);
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
          font-family: 'Hind Siliguri', 'Noto Sans Bengali', sans-serif;
          transition: margin-top 0.16s ease-out, opacity 0.14s ease-out;
          position: relative;
          z-index: 1060;
        }

        .db-topbar.topbar-hidden {
          margin-top: -36px;
          opacity: 0;
          pointer-events: none;
        }

        .db-topbar-link {
          color: rgba(255, 255, 255, 0.92);
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 12.5px;
          font-weight: 600;
          transition: all 0.2s ease;
        }
        .db-topbar-link:hover {
          color: #FFFFFF;
          opacity: 1;
          transform: translateY(-0.5px);
          text-shadow: 0 0 8px rgba(255, 255, 255, 0.4);
        }

        .db-topbar-auth-btn {
          background-color: rgba(255, 255, 255, 0.18);
          color: #FFFFFF;
          border: 1px solid rgba(255, 255, 255, 0.38);
          backdrop-filter: blur(4px);
          padding: 3px 14px;
          border-radius: 99px;
          font-size: 12px;
          font-weight: 700;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: all 0.2s ease;
        }
        .db-topbar-auth-btn:hover {
          background-color: #FFFFFF;
          color: #00803D;
          border-color: #FFFFFF;
          box-shadow: 0 3px 12px rgba(0, 0, 0, 0.15);
          transform: translateY(-1px);
        }

        /* MAIN NAVBAR (Glassmorphism & Crisp Border) */
        .db-main-header {
          background: rgba(255, 255, 255, 0.96);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          box-shadow: ${scrolled ? '0 8px 25px rgba(0,0,0,0.06)' : '0 2px 12px rgba(0,0,0,0.02)'};
          border-bottom: 1px solid rgba(226, 232, 240, 0.85);
          height: ${scrolled ? '66px' : '68px'};
          transition: box-shadow 0.18s ease, height 0.16s ease, border-color 0.18s ease;
          display: flex;
          align-items: center;
        }

        .db-nav-item {
          color: #334155;
          font-size: 14.5px;
          font-weight: 700;
          padding: 7px 15px !important;
          border-radius: 99px;
          border: 1px solid transparent;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          position: relative;
          transition: all 0.2s ease;
          font-family: 'Hind Siliguri', 'Noto Sans Bengali', sans-serif;
        }
        .db-nav-item:hover {
          color: #008754;
          background-color: rgba(0, 184, 117, 0.08);
        }
        .db-nav-icon {
          color: #64748B;
          flex-shrink: 0;
          transition: color 0.2s ease;
        }
        .db-nav-item:hover .db-nav-icon,
        .db-nav-item.active-item .db-nav-icon,
        .db-services-trigger.is-open .db-nav-icon {
          color: #009E64;
        }
        .db-nav-item.active-item {
          background-color: #ECFDF5 !important;
          color: #008754 !important;
          border-color: #C6F6E2 !important;
          font-weight: 800;
        }

        /* SERVICES MEGA MENU (GITHUB-STYLE FULL-WIDTH DESKTOP) */
        .db-services-dropdown-wrap {
          position: relative;
          display: inline-flex;
          align-items: center;
          padding: 15px 0;
          margin: -15px 0;
        }
        .db-services-trigger {
          background: transparent;
          border: 1px solid transparent;
          cursor: pointer;
          outline: none;
        }
        .db-services-trigger.is-open {
          color: #008754;
          background-color: #ECFDF5;
          border-color: #C6F6E2;
        }
        .db-services-chevron {
          transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
          display: inline-flex;
          align-items: center;
        }
        .db-services-trigger.is-open .db-services-chevron {
          transform: rotate(180deg);
        }
        .db-mega-shell {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          width: 100%;
          z-index: 1055;
        }
        .db-mega-backdrop {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 100vh;
          background: rgba(15, 23, 42, 0.30);
          animation: dbMegaFadeIn 0.15s ease-out;
          z-index: 1;
        }
        @keyframes dbMegaFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .db-mega-surface {
          position: relative;
          z-index: 2;
          width: 100%;
          background: #FFFFFF;
          border-top: 1px solid #E2E8F0;
          border-bottom: 1px solid #CBD5E1;
          box-shadow: 0 22px 44px -12px rgba(15, 23, 42, 0.16), 0 6px 16px -4px rgba(15, 23, 42, 0.08);
          animation: dbMegaFadeIn 0.15s ease-out;
          font-family: 'Hind Siliguri', 'Noto Sans Bengali', sans-serif;
          -webkit-font-smoothing: auto;
          text-rendering: optimizeLegibility;
        }
        .db-mega-grid {
          display: grid;
          grid-template-columns: 1.12fr 1.12fr 1fr;
          gap: 28px;
          padding: 26px 0 24px;
          align-items: start;
        }
        .db-mega-col {
          display: flex;
          flex-direction: column;
          gap: 4px;
          padding-right: 22px;
          border-right: 1px solid #E2E8F0;
        }
        .db-mega-col-heading {
          font-size: 13px;
          font-weight: 700;
          letter-spacing: 0.01em;
          color: #334155;
          padding: 0 12px 10px;
          display: flex;
          align-items: center;
          gap: 7px;
        }
        .db-mega-col-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #00B875;
          flex-shrink: 0;
        }
        .db-mega-item {
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 11px 12px;
          border-radius: 12px;
          text-decoration: none;
          color: #0F172A;
          border: 1px solid transparent;
          transition: background-color 0.15s ease, border-color 0.15s ease;
        }
        .db-mega-item:hover {
          background-color: #F8FAFC;
          border-color: #CBD5E1;
          color: #0F172A;
        }
        .db-mega-item.is-active {
          background-color: #ECFDF5;
          border-color: #A7F3D0;
        }
        .db-mega-icon {
          width: 42px;
          height: 42px;
          border-radius: 11px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .db-mega-title {
          font-size: 15.5px;
          font-weight: 700;
          color: #0F172A;
          line-height: 1.3;
        }
        .db-mega-item.is-active .db-mega-title,
        .db-mega-item:hover .db-mega-title {
          color: #008754;
        }
        .db-mega-desc {
          font-size: 13px;
          font-weight: 500;
          color: #475569;
          line-height: 1.4;
          margin-top: 2px;
        }
        .db-mega-arrow {
          color: #64748B;
          flex-shrink: 0;
          opacity: 0.75;
          transition: transform 0.15s ease, color 0.15s ease, opacity 0.15s ease;
        }
        .db-mega-item:hover .db-mega-arrow,
        .db-mega-item.is-active .db-mega-arrow {
          color: #008754;
          opacity: 1;
          transform: translateX(3px);
        }
        .db-mega-rail {
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 14px;
          padding: 16px 16px 14px;
          display: flex;
          flex-direction: column;
          gap: 7px;
        }
        .db-mega-rail-title {
          font-size: 13px;
          font-weight: 700;
          color: #1E293B;
          padding: 0 4px 6px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .db-mega-rail-badge {
          font-size: 11px;
          font-weight: 700;
          color: #047857;
          background: #D1FAE5;
          padding: 2px 9px;
          border-radius: 99px;
        }
        .db-mega-rail-link {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 9px 11px;
          border-radius: 10px;
          text-decoration: none;
          color: #0F172A;
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          transition: background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
        }
        .db-mega-rail-link:hover {
          background: #FFFFFF;
          border-color: #00B875;
          color: #008754;
          box-shadow: 0 3px 10px rgba(15, 23, 42, 0.06);
        }
        .db-mega-rail-icon {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .db-mega-rail-footer {
          margin-top: 4px;
          padding-top: 10px;
          border-top: 1px solid #E2E8F0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          text-decoration: none;
          color: #008754;
          font-size: 13.5px;
          font-weight: 700;
          padding-left: 4px;
          padding-right: 4px;
          transition: color 0.15s ease;
        }
        .db-mega-rail-footer:hover {
          color: #006B42;
        }
        .db-mega-bottom-bar {
          background: #F8FAFC;
          border-top: 1px solid #E2E8F0;
          padding: 12px 0;
        }
        .db-mega-bottom-inner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
        }
        .db-mega-trust-note {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-size: 13px;
          font-weight: 600;
          color: #334155;
        }
        .db-mega-quick-links {
          display: inline-flex;
          align-items: center;
          gap: 20px;
        }
        .db-mega-quick-link {
          font-size: 13px;
          font-weight: 700;
          color: #1E293B;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          transition: color 0.15s ease;
        }
        .db-mega-quick-link:hover {
          color: #008754;
        }

        /* SERVICES ACCORDION (MOBILE DRAWER) */
        .mobile-services-submenu {
          display: flex;
          flex-direction: column;
          gap: 1px;
          padding: 4px 8px 6px 14px;
          background: #FAFBFD;
          border-top: 1px solid #F1F5F9;
        }
        .mobile-services-subitem {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 7px 8px;
          border-radius: 9px;
          text-decoration: none;
          color: #1E293B;
          font-size: 13px;
          font-weight: 600;
          transition: background-color 0.14s ease, color 0.14s ease;
          font-family: 'Hind Siliguri', 'Noto Sans Bengali', sans-serif;
        }
        .mobile-services-subitem:hover,
        .mobile-services-subitem.active {
          background-color: #ECFDF5;
          color: #00803D;
        }
        .mobile-services-subicon {
          width: 26px;
          height: 26px;
          border-radius: 7px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .db-btn-primary {
          background: linear-gradient(135deg, #00B875 0%, #00966D 100%);
          color: #ffffff;
          border: 1px solid #34D399;
          padding: 9px 20px;
          border-radius: 12px;
          font-size: 14px;
          font-weight: 800;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          transition: all 0.25s ease;
          box-shadow: 0 4px 14px rgba(0, 184, 117, 0.28);
          font-family: 'Hind Siliguri', 'Noto Sans Bengali', sans-serif;
        }
        .db-btn-primary:hover {
          background: linear-gradient(135deg, #059669 0%, #047857 100%);
          color: #ffffff;
          transform: translateY(-2px);
          box-shadow: 0 8px 22px rgba(0, 184, 117, 0.45);
        }

        .db-nav-search-btn {
          background: #00B875;
          color: white;
          border: none;
          border-radius: 99px;
          padding: 5px 16px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          font-family: 'Hind Siliguri', sans-serif;
          transition: all 0.15s ease;
          box-shadow: 0 2px 6px rgba(0, 184, 117, 0.3);
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .db-nav-search-btn:hover {
          background: #009E64 !important;
          transform: translateY(-1px);
          box-shadow: 0 4px 10px rgba(0, 184, 117, 0.4) !important;
        }
        .db-nav-search-btn:active {
          transform: scale(0.94) !important;
          background: #008754 !important;
        }
        .db-nav-search-btn:disabled {
          opacity: 0.8 !important;
          cursor: not-allowed !important;
          transform: none !important;
        }

        .db-btn-outline {
          background-color: #ffffff;
          color: #00B875;
          border: 1.5px solid #00B875;
          padding: 8px 18px;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 700;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          transition: all 0.2s ease;
          font-family: 'Hind Siliguri', 'Noto Sans Bengali', sans-serif;
        }
        .db-btn-outline:hover {
          background-color: rgba(0, 184, 117, 0.08);
          color: #00B875;
          border-color: #00B875;
          transform: translateY(-1px);
        }

        /* Custom Dropdown Styling */
        #topbar-user-dropdown + .dropdown-menu,
        .dropdown-menu {
          border-radius: 14px !important;
          border: 1px solid #E2E8F0 !important;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08) !important;
          padding: 0 !important;
          overflow: hidden !important;
          min-width: 210px !important;
        }

        .user-dropdown-item,
        .dropdown-menu .dropdown-item {
          font-size: 13.5px !important;
          font-weight: 500 !important;
          color: #1E293B !important;
          padding: 9px 14px !important;
          border-radius: 8px !important;
          display: flex !important;
          align-items: center !important;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1) !important;
          margin-bottom: 2px !important;
          font-family: 'Hind Siliguri', 'Noto Sans Bengali', sans-serif !important;
        }

        /* Hover: Dream Green */
        .user-dropdown-item:hover,
        .dropdown-menu .dropdown-item:hover {
          background-color: #E8F8F2 !important; /* Dream Green */
          color: #008A58 !important;
          transform: translateX(2px) !important;
        }
        .user-dropdown-item:hover svg,
        .dropdown-menu .dropdown-item:hover svg {
          color: #00B875 !important;
        }

        /* Selected / Active / Focused: Solid Green */
        .user-dropdown-item:active,
        .user-dropdown-item.active,
        .user-dropdown-item:focus,
        .dropdown-menu .dropdown-item:active,
        .dropdown-menu .dropdown-item.active,
        .dropdown-menu .dropdown-item:focus {
          background-color: #00B875 !important; /* Green */
          background-image: linear-gradient(135deg, #00B875 0%, #00966D 100%) !important;
          color: #FFFFFF !important;
          box-shadow: 0 2px 8px rgba(0, 184, 117, 0.25) !important;
        }
        .user-dropdown-item:active svg,
        .user-dropdown-item.active svg,
        .user-dropdown-item:focus svg,
        .dropdown-menu .dropdown-item:active svg,
        .dropdown-menu .dropdown-item.active svg,
        .dropdown-menu .dropdown-item:focus svg {
          color: #FFFFFF !important;
        }

        /* Logout Item */
        .user-dropdown-logout {
          color: #EF4444 !important;
          font-size: 13.5px !important;
          font-weight: 500 !important;
          padding: 9px 14px !important;
          border-radius: 8px !important;
          display: flex !important;
          align-items: center !important;
          transition: all 0.2s ease !important;
          font-family: 'Hind Siliguri', 'Noto Sans Bengali', sans-serif !important;
        }
        .user-dropdown-logout:hover {
          background-color: #FEF2F2 !important;
          color: #DC2626 !important;
          transform: translateX(2px) !important;
        }
        .user-dropdown-logout:active,
        .user-dropdown-logout:focus {
          background-color: #EF4444 !important;
          color: #FFFFFF !important;
        }

        /* Mobile Drawer - Refined Native App Drawer (Grouped Cards + Pinned Header/Footer + Subtle Left Curve) */
        @media (max-width: 991px) {
          .mobile-drawer {
            position: fixed;
            top: 0;
            right: 0;
            left: auto;
            width: 85%;
            max-width: 326px;
            min-width: 278px;
            height: 100vh;
            height: 100dvh;
            background: #F5F7F9;
            border-radius: 12px 0 0 12px;
            z-index: 2000;
            transform: translateX(100%);
            transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1);
            padding: 0;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            box-shadow: -8px 0 30px rgba(15, 23, 42, 0.2);
            font-family: 'Hind Siliguri', 'Noto Sans Bengali', sans-serif;
            -webkit-font-smoothing: antialiased;
            user-select: none;
            -webkit-user-select: none;
            -webkit-tap-highlight-color: transparent;
          }
          .mobile-drawer.open {
            transform: translateX(0);
          }
          .drawer-backdrop {
            position: fixed;
            inset: 0;
            width: 100vw;
            height: 100vh;
            height: 100dvh;
            background: rgba(15, 23, 42, 0.52);
            z-index: 1999;
            opacity: 0;
            visibility: hidden;
            transition: opacity 0.26s ease, visibility 0.26s ease;
          }
          .drawer-backdrop.show {
            opacity: 1;
            visibility: visible;
          }

          /* Zone 1: Pinned White Header */
          .mobile-drawer-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: calc(11px + env(safe-area-inset-top, 0px)) 14px 11px 15px;
            background: #FFFFFF;
            border-bottom: 1px solid #ECEFF3;
            flex-shrink: 0;
          }
          .mobile-drawer-close-btn {
            width: 32px;
            height: 32px;
            border-radius: 50%;
            background: #F1F5F9;
            border: none;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #475569;
            cursor: pointer;
            transition: transform 0.14s ease, background-color 0.14s ease;
          }
          .mobile-drawer-close-btn:active {
            transform: scale(0.9);
            background: #E2E8F0;
            color: #0F172A;
          }

          /* Zone 2: Scrollable Body (Hidden Scrollbar) */
          .mobile-drawer-scroll {
            flex: 1 1 auto;
            overflow-y: auto;
            overscroll-behavior: contain;
            -webkit-overflow-scrolling: touch;
            padding: 12px 12px 14px;
            display: flex;
            flex-direction: column;
            gap: 11px;
            scrollbar-width: none;
          }
          .mobile-drawer-scroll::-webkit-scrollbar {
            display: none;
          }

          /* Clickable Profile Card */
          .mobile-drawer-user-card {
            background: #FFFFFF;
            border: 1px solid #E9EEF2;
            border-radius: 13px;
            padding: 10px 12px;
            display: flex;
            align-items: center;
            gap: 11px;
            text-decoration: none;
            transition: transform 0.14s ease, background-color 0.14s ease;
          }
          .mobile-drawer-user-card:active {
            transform: scale(0.985);
            background: #F8FAFC;
          }
          .mobile-drawer-user-avatar {
            width: 40px;
            height: 40px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #FFFFFF;
            font-weight: 700;
            font-size: 14px;
            flex-shrink: 0;
            overflow: hidden;
          }
          .mobile-drawer-user-info {
            display: flex;
            flex-direction: column;
            overflow: hidden;
            min-width: 0;
            flex: 1;
          }
          .mobile-drawer-user-name {
            font-size: 14.5px;
            font-weight: 700;
            color: #0F172A;
            line-height: 1.25;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .mobile-drawer-role-pill {
            display: inline-flex;
            align-items: center;
            width: fit-content;
            margin-top: 2px;
            padding: 1px 8px;
            border-radius: 999px;
            background: #ECFDF5;
            color: #047857;
            font-size: 11px;
            font-weight: 600;
            line-height: 1.35;
          }

          /* Quick Shortcuts Row (Zero Text Truncation) */
          .mobile-drawer-quick-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
          }
          .mobile-drawer-quick-grid.single {
            grid-template-columns: 1fr;
          }
          .mobile-drawer-quick-chip {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 7px;
            padding: 8.5px 8px;
            background: #FFFFFF;
            border: 1px solid #E9EEF2;
            border-radius: 12px;
            text-decoration: none;
            color: #0F172A;
            font-size: 12.5px;
            font-weight: 600;
            white-space: nowrap;
            transition: transform 0.14s ease, background-color 0.14s ease, border-color 0.14s ease;
          }
          .mobile-drawer-quick-chip:active {
            transform: scale(0.97);
            background: #ECFDF5;
            border-color: #A7F3D0;
          }
          .mobile-drawer-quick-icon {
            width: 26px;
            height: 26px;
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }

          /* Guest Welcome Card */
          .mobile-drawer-guest-card {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 12px;
            border-radius: 13px;
            background: #FFFFFF;
            border: 1px solid #D1FAE5;
            text-decoration: none;
            transition: transform 0.14s ease, background-color 0.14s ease;
          }
          .mobile-drawer-guest-card:active {
            transform: scale(0.985);
            background: #F0FDF4;
          }

          /* Grouped White Card Sections (iOS Inset Hairline Style) */
          .mobile-drawer-section {
            display: flex;
            flex-direction: column;
            gap: 5px;
          }
          .mobile-drawer-section-title {
            font-size: 11px;
            font-weight: 600;
            letter-spacing: 0.25px;
            color: #64748B;
            padding: 0 6px;
          }
          .mobile-drawer-card {
            background: #FFFFFF;
            border: 1px solid #E9EEF2;
            border-radius: 13px;
            overflow: hidden;
          }
          .mobile-drawer-row-wrap {
            position: relative;
          }
          .mobile-drawer-row-wrap + .mobile-drawer-row-wrap::before {
            content: '';
            position: absolute;
            top: 0;
            left: 50px;
            right: 12px;
            height: 1px;
            background: #F1F5F9;
            pointer-events: none;
          }

          .mobile-drawer-nav-item {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 9px 11px;
            color: #1E293B;
            font-weight: 600;
            font-size: 13.5px;
            text-decoration: none;
            transition: background-color 0.14s ease, color 0.14s ease;
            background: #FFFFFF;
            width: 100%;
            border: none;
            text-align: left;
            cursor: pointer;
          }
          .mobile-drawer-nav-item:active {
            background: #F8FAFC;
          }
          .mobile-drawer-nav-item.active {
            background: #ECFDF5 !important;
            color: #00803D !important;
            font-weight: 700;
          }
          .mobile-drawer-item-icon {
            width: 28px;
            height: 28px;
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            transition: all 0.15s ease;
          }
          .mobile-drawer-nav-item.active .mobile-drawer-item-icon {
            background: #00B875 !important;
            color: #FFFFFF !important;
          }
          .mobile-drawer-item-arrow {
            margin-left: auto;
            color: #CBD5E1;
            flex-shrink: 0;
            transition: transform 0.18s ease, color 0.15s ease;
          }
          .mobile-drawer-nav-item.active .mobile-drawer-item-arrow {
            color: #00803D;
          }

          /* Slim 1-Line Helpline Card */
          .mobile-drawer-helpline-card {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            background: #ECFDF5;
            border: 1px solid #BBF7D0;
            border-radius: 13px;
            padding: 9px 11px;
            text-decoration: none;
            transition: transform 0.14s ease, background-color 0.14s ease;
          }
          .mobile-drawer-helpline-card:active {
            transform: scale(0.985);
            background: #DCFCE7;
          }
          .helpline-pulse-box {
            width: 28px;
            height: 28px;
            border-radius: 8px;
            background: #00B875;
            color: #FFFFFF;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .helpline-title {
            font-size: 10.8px;
            font-weight: 600;
            color: #047857;
            line-height: 1.2;
          }
          .helpline-number-text {
            font-size: 13px;
            font-weight: 700;
            color: #064E3B;
            line-height: 1.25;
          }
          .helpline-badge {
            background: #008053;
            color: #FFFFFF;
            font-size: 11px;
            font-weight: 600;
            padding: 4px 10px;
            border-radius: 999px;
            white-space: nowrap;
            flex-shrink: 0;
          }

          /* Zone 3: Pinned White Footer */
          .mobile-drawer-footer {
            background: #FFFFFF;
            border-top: 1px solid #ECEFF3;
            padding: 10px 12px calc(12px + env(safe-area-inset-bottom, 0px));
            flex-shrink: 0;
          }
          .mobile-drawer-login-btn {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 7px;
            width: 100%;
            height: 42px;
            border-radius: 11px;
            background: #00B875;
            color: #FFFFFF !important;
            font-size: 14px;
            font-weight: 700;
            text-decoration: none;
            box-shadow: 0 4px 12px rgba(0, 184, 117, 0.25);
            transition: transform 0.14s ease, background-color 0.14s ease;
          }
          .mobile-drawer-login-btn:active {
            transform: scale(0.98);
            background: #059669;
          }
          .mobile-drawer-logout-btn {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 7px;
            width: 100%;
            height: 40px;
            border-radius: 11px;
            background: #FEF2F2;
            border: 1px solid #FECACA;
            color: #DC2626;
            font-size: 13.5px;
            font-weight: 600;
            cursor: pointer;
            transition: transform 0.14s ease, background-color 0.14s ease;
          }
          .mobile-drawer-logout-btn:active {
            transform: scale(0.98);
            background: #FEE2E2;
          }
        }
      `}</style>

      <header
        className={`fixed-top ${isAuthPage ? 'd-lg-none' : ''} ${isDetailPage ? 'd-none d-lg-block' : ''} ${!mobileHeaderVisible && isSearchableListing && !expanded ? 'mobile-header-hidden' : ''}`}
        style={{ zIndex: 1050, top: 0, position: 'fixed', left: 0, right: 0 }}
      >
        
        {/* DESKTOP TOP HEADER (DARK GREEN BAR) */}
        <div className={`db-topbar d-none d-lg-flex ${!topbarVisible ? 'topbar-hidden' : ''}`}>
          <Container className="d-flex justify-content-between align-items-center">
            {/* Left Info */}
            <div className="d-flex align-items-center gap-3">
              <a href="tel:09613868438" className="db-topbar-link">
                <Phone size={14} strokeWidth={2.2} />
                <span>09613868438</span>
              </a>
              <span style={{ opacity: 0.35, fontSize: 13 }}>|</span>
              <a href="mailto:info@doctorbooklet.com.bd" className="db-topbar-link">
                <Mail size={14} strokeWidth={2.2} />
                <span>info@doctorbooklet.com.bd</span>
              </a>
            </div>

            {/* Right Quick Links & Auth */}
            <div className="d-flex align-items-center" style={{ gap: '20px' }}>
              <Link to="/legal" className="db-topbar-link">
                <ShieldCheck size={14} strokeWidth={2.2} />
                <span>শর্তাবলী ও নীতিমালা</span>
              </Link>

              <Link to="/about" className="db-topbar-link">
                <FileText size={14} strokeWidth={2.2} />
                <span>আমাদের সম্পর্কে</span>
              </Link>

              <Link to="/packages" className="db-topbar-link">
                <Sparkles size={14} strokeWidth={2.2} />
                <span>প্যাকেজ ও মূল্য</span>
              </Link>

              <Link to="/support" className="db-topbar-link">
                <HelpCircle size={14} strokeWidth={2.2} />
                <span>সহায়তা কেন্দ্র</span>
              </Link>

              <Link to="/careers" className="db-topbar-link">
                <Briefcase size={14} strokeWidth={2.2} />
                <span>ক্যারিয়ার সুযোগ</span>
              </Link>

              {isLoggedIn && (
                <NotificationDropdown targetPath={getNotificationsPath()} iconColor="#ffffff" variant="topbar" />
              )}

              {isLoggedIn ? (
                <div ref={userMenuRef} style={{ position: 'relative' }}>
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen(prev => !prev)}
                    className="db-topbar-auth-btn"
                    style={{
                      cursor: 'pointer',
                      border: '1px solid rgba(255, 255, 255, 0.38)',
                      background: userMenuOpen ? '#FFFFFF' : 'rgba(255, 255, 255, 0.18)',
                      color: userMenuOpen ? '#00803D' : '#FFFFFF',
                      boxShadow: userMenuOpen ? '0 2px 10px rgba(0,0,0,0.15)' : 'none'
                    }}
                  >
                    <User size={14} strokeWidth={2.2} />
                    <span>{user?.name || 'প্রোফাইল'}</span>
                    <ChevronDown size={13} style={{ transform: userMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }} />
                  </button>

                  {userMenuOpen && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 'calc(100% + 8px)',
                        right: 0,
                        width: 230,
                        background: '#FFFFFF',
                        borderRadius: 14,
                        boxShadow: '0 12px 36px rgba(0, 0, 0, 0.18), 0 2px 6px rgba(0, 0, 0, 0.06)',
                        border: '1px solid #E2E8F0',
                        overflow: 'hidden',
                        zIndex: 9999,
                        animation: 'fadeInMenu 0.18s ease-out'
                      }}
                    >
                      <div style={{ padding: '14px 18px', background: 'linear-gradient(135deg, #003820 0%, #005A34 100%)', color: 'white' }}>
                        <div style={{ fontWeight: 800, fontSize: 14.5 }}>{user?.name}</div>
                        <div style={{ fontSize: 11.5, opacity: 0.9, marginTop: 3, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span>{getUserTypeLabel()}</span>
                          {isAgent && (user?.agent?.agent_code || user?.agent_code || user?.agent?.public_id || user?.public_id) && (
                            <span style={{ background: 'rgba(255,255,255,0.22)', padding: '1px 6px', borderRadius: 4, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.3px' }}>
                              {user?.agent?.agent_code || user?.agent_code || user?.agent?.public_id || user?.public_id}
                            </span>
                          )}
                        </div>
                      </div>
                      <div style={{ padding: '6px' }}>
                        {isPendingVerification ? (
                          <Link to="/pending-verification" onClick={() => setUserMenuOpen(false)} className="user-dropdown-item" style={{ color: '#D97706', fontWeight: 700 }}>
                            <Hourglass size={15} className="me-2 text-warning" /> আবেদনের অবস্থা ও ভেরিফিকেশন
                          </Link>
                        ) : isAgent ? (
                          <>
                            <Link to="/agent" onClick={() => setUserMenuOpen(false)} className="user-dropdown-item">
                              <LayoutGrid size={15} className="me-2 text-success" /> ড্যাশবোর্ড
                            </Link>
                            <Link to="/profile" onClick={() => setUserMenuOpen(false)} className="user-dropdown-item">
                              <User size={15} className="me-2" /> প্রোফাইল আপডেট
                            </Link>
                          </>
                        ) : (
                          <>
                            <Link to="/profile" onClick={() => setUserMenuOpen(false)} className="user-dropdown-item">
                              <User size={15} className="me-2" /> প্রোফাইল
                            </Link>
                            <Link to="/blood-donors/register" onClick={() => setUserMenuOpen(false)} className="user-dropdown-item">
                              <Droplet size={15} className="me-2 text-danger" /> রক্তদাতা প্রোফাইল
                            </Link>
                            <Link to="/pharmacy-register" onClick={() => setUserMenuOpen(false)} className="user-dropdown-item">
                              <Store size={15} className="me-2 text-success" /> আমার ফার্মেসি
                            </Link>
                            <Link to="/ambulance-register" onClick={() => setUserMenuOpen(false)} className="user-dropdown-item">
                              <Ambulance size={15} className="me-2 text-danger" /> আমার অ্যাম্বুলেন্স
                            </Link>
                            {!isDoctor && !isManager && (
                              <Link to="/my-appointments" onClick={() => setUserMenuOpen(false)} className="user-dropdown-item">
                                <Calendar size={15} className="me-2" /> আমার অ্যাপয়েন্টমেন্ট
                              </Link>
                            )}
                            {isStaff && (
                              <Link to={getDashboardPath()} onClick={() => setUserMenuOpen(false)} className="user-dropdown-item">
                                <LayoutGrid size={15} className="me-2" /> {getAdminLinkLabel()}
                              </Link>
                            )}
                          </>
                        )}
                        <div style={{ height: 1, background: '#E2E8F0', margin: '4px 0' }} />
                        <button
                          type="button"
                          onClick={() => {
                            setUserMenuOpen(false)
                            handleLogout()
                          }}
                          className="user-dropdown-logout"
                          style={{ width: '100%', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer' }}
                        >
                          <LogOut size={15} className="me-2" /> সাইন আউট
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to="/login"
                  state={authRedirectState}
                  onClick={() => {
                    if (!isAuthPage) {
                      try {
                        sessionStorage.setItem('post_login_return_url', location.pathname + location.search + location.hash)
                      } catch {}
                    }
                  }}
                  className="db-topbar-auth-btn"
                >
                  <User size={14} strokeWidth={2.2} />
                  <span>লগইন / রেজিস্টার</span>
                </Link>
              )}
            </div>
          </Container>
        </div>

        {/* DESKTOP MAIN NAVIGATION HEADER (WHITE BAR) */}
        <div className="db-main-header d-none d-lg-flex" style={{ position: 'relative' }}>
          <Container className="d-flex justify-content-between align-items-center">
            {/* Logo */}
            <Link to="/" className="d-flex align-items-center text-decoration-none">
              <img 
                src={siteLogo} 
                alt={siteName} 
                onError={(e) => { e.target.src = '/doctorBookletLogo.png' }}
                style={{ 
                  height: '46px', 
                  width: 'auto', 
                  objectFit: 'contain'
                }} 
              />
            </Link>

            {/* Menu Items or Sticky Listing Search Bar */}
            {isSearchableListing && scrolled ? (
              <div style={{ position: 'relative', width: '100%', maxWidth: 480, margin: '0 auto' }}>
                <form
                  onSubmit={handleNavSearchSubmit}
                  className="db-nav-search-bar"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    background: '#F8FAFC',
                    border: '1.5px solid #00B875',
                    borderRadius: 99,
                    padding: '4px 8px 4px 14px',
                    width: '100%',
                    maxWidth: 480,
                    margin: '0 auto',
                    transition: 'all 0.25s ease',
                    boxShadow: '0 2px 10px rgba(0, 184, 117, 0.12)'
                  }}
                >
                  <Search size={17} color="#00B875" style={{ flexShrink: 0 }} />
                  <input
                    type="text"
                    value={navSearchText}
                    onChange={e => {
                      handleNavSearchChange(e.target.value)
                      setIsTypeaheadOpen(true)
                    }}
                    onFocus={() => setIsTypeaheadOpen(true)}
                    placeholder={animatedPlaceholder || (isHospitalListing ? "হাসপাতাল বা ক্লিনিক খুঁজুন..." : "ডাক্তার, বিশেষজ্ঞতা বা হাসপাতাল খুঁজুন...")}
                    style={{
                      flex: 1,
                      border: 'none',
                      outline: 'none',
                      background: 'transparent',
                      fontSize: 13.5,
                      fontWeight: 500,
                      color: '#0F172A',
                      fontFamily: "'Hind Siliguri', 'Inter', sans-serif"
                    }}
                  />
                  {navSearchText && (
                    <button
                      type="button"
                      onClick={handleNavClearSearch}
                      style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: 2, display: 'flex', alignItems: 'center' }}
                      title="মুছুন"
                    >
                      <X size={15} />
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={navSearching}
                    className="db-nav-search-btn"
                  >
                    {navSearching ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status" style={{ width: 12, height: 12, borderWidth: 2 }} />
                        <span>খোঁজা হচ্ছে...</span>
                      </>
                    ) : (
                      <span>খুঁজুন</span>
                    )}
                  </button>
                </form>

                <SearchTypeaheadDropdown
                  query={navSearchText}
                  isOpen={isTypeaheadOpen}
                  onClose={() => setIsTypeaheadOpen(false)}
                  onSelectSearchAll={handleNavSelectSearchAll}
                  type={isHospitalListing ? 'hospital' : (isDoctorListing ? 'doctor' : 'all')}
                />
              </div>
            ) : (
              <Nav className="mx-auto d-flex align-items-center" style={{ gap: '8px' }}>
                {NAV_LINKS.map(item => {
                  if (item.isServicesDropdown) {
                    return (
                      <div
                        key="services-dropdown"
                        ref={servicesMenuRef}
                        className="db-services-dropdown-wrap"
                        onMouseEnter={openServicesMenu}
                        onMouseLeave={scheduleCloseServicesMenu}
                      >
                        <button
                          type="button"
                          onClick={() => setServicesMenuOpen(prev => !prev)}
                          aria-expanded={servicesMenuOpen}
                          aria-haspopup="menu"
                          className={`db-nav-item db-services-trigger ${isAnyServiceActive ? 'active-item' : ''} ${servicesMenuOpen ? 'is-open' : ''}`}
                        >
                          {item.Icon && <item.Icon size={16} strokeWidth={2.1} className="db-nav-icon" />}
                          <span>{item.label}</span>
                          <span className="db-services-chevron">
                            <ChevronDown size={15} strokeWidth={2.4} />
                          </span>
                        </button>
                      </div>
                    )
                  }

                  const isActive = location.pathname === item.path
                  const NavIcon = item.Icon
                  return (
                    <Nav.Link
                      key={item.path}
                      as={Link}
                      to={item.path}
                      className={`db-nav-item ${isActive ? 'active-item' : ''}`}
                    >
                      {NavIcon && <NavIcon size={16} strokeWidth={2.1} className="db-nav-icon" />}
                      <span>{item.label}</span>
                    </Nav.Link>
                  )
                })}
              </Nav>
            )}

            {/* Action Buttons */}
            <div className="d-flex align-items-center" style={{ gap: '14px' }}>
              <Link to="/quick-appointment" className="db-btn-primary">
                <CalendarCheck size={18} strokeWidth={2.2} />
                <span>অ্যাপয়েন্টমেন্ট বুক করুন</span>
              </Link>
            </div>
          </Container>
        </div>

        {/* GITHUB-STYLE FULL-WIDTH SERVICES MEGA MENU (Mounted outside backdrop-filter header for razor-sharp ClearType text) */}
        {servicesMenuOpen && !(isSearchableListing && scrolled) && (
          <div className="db-mega-shell d-none d-lg-block" role="menu" aria-label="সেবাসমূহ মেগা মেনু">
              <div
                className="db-mega-backdrop"
                onClick={() => setServicesMenuOpen(false)}
                aria-hidden="true"
              />
              <div
                ref={servicesMegaPanelRef}
                className="db-mega-surface"
                onMouseEnter={openServicesMenu}
                onMouseLeave={scheduleCloseServicesMenu}
              >
                <Container>
                  <div className="db-mega-grid">
                    {/* Column 1: Emergency & Care Directory */}
                    <div className="db-mega-col">
                      <div className="db-mega-col-heading">
                        <span className="db-mega-col-dot" />
                        <span>জরুরি ও স্বাস্থ্য ডিরেক্টরি</span>
                      </div>
                      {MEGA_DIRECTORY_ITEMS.map(sub => {
                        const subActive = isServiceItemActive(sub)
                        return (
                          <Link
                            key={sub.path}
                            to={sub.path}
                            role="menuitem"
                            onClick={() => setServicesMenuOpen(false)}
                            className={`db-mega-item ${subActive ? 'is-active' : ''}`}
                          >
                            <div
                              className="db-mega-icon"
                              style={{ backgroundColor: sub.bg, color: sub.color }}
                            >
                              {sub.icon}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div className="db-mega-title">{sub.label}</div>
                              <div className="db-mega-desc">{sub.desc}</div>
                            </div>
                            <ChevronRight size={15} className="db-mega-arrow" />
                          </Link>
                        )
                      })}
                    </div>

                    {/* Column 2: Digital Platform & Plans */}
                    <div className="db-mega-col">
                      <div className="db-mega-col-heading">
                        <span className="db-mega-col-dot" style={{ background: '#0284C7' }} />
                        <span>ডিজিটাল প্ল্যাটফর্ম ও প্ল্যান</span>
                      </div>
                      {MEGA_PLATFORM_ITEMS.map(sub => {
                        const subActive = isServiceItemActive(sub)
                        return (
                          <Link
                            key={sub.path}
                            to={sub.path}
                            role="menuitem"
                            onClick={() => setServicesMenuOpen(false)}
                            className={`db-mega-item ${subActive ? 'is-active' : ''}`}
                          >
                            <div
                              className="db-mega-icon"
                              style={{ backgroundColor: sub.bg, color: sub.color }}
                            >
                              {sub.icon}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div className="db-mega-title">{sub.label}</div>
                              <div className="db-mega-desc">{sub.desc}</div>
                            </div>
                            <ChevronRight size={15} className="db-mega-arrow" />
                          </Link>
                        )
                      })}
                    </div>

                    {/* Column 3: Community Registration Highlight Rail */}
                    <div className="db-mega-rail">
                      <div className="db-mega-rail-title">
                        <span>কমিউনিটিতে যুক্ত হোন</span>
                        <span className="db-mega-rail-badge">ফ্রি নিবন্ধন</span>
                      </div>
                      {MEGA_COMMUNITY_LINKS.map(item => (
                        <Link
                          key={item.path}
                          to={item.path}
                          role="menuitem"
                          onClick={() => setServicesMenuOpen(false)}
                          className="db-mega-rail-link"
                        >
                          <div
                            className="db-mega-rail-icon"
                            style={{ backgroundColor: item.bg, color: item.color }}
                          >
                            {item.icon}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A', lineHeight: 1.3 }}>
                              {item.label}
                            </div>
                            <div style={{ fontSize: 12.5, color: '#475569', fontWeight: 500, marginTop: 2, lineHeight: 1.35 }}>
                              {item.sub}
                            </div>
                          </div>
                          <ChevronRight size={14} color="#94A3B8" style={{ flexShrink: 0 }} />
                        </Link>
                      ))}
                      <Link
                        to="/support"
                        role="menuitem"
                        onClick={() => setServicesMenuOpen(false)}
                        className="db-mega-rail-footer"
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <HelpCircle size={15} />
                          সহায়তা কেন্দ্র ও টিকেট ট্র্যাকিং
                        </span>
                        <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                </Container>

                {/* Subtle Enterprise Bottom Utility Strip */}
                <div className="db-mega-bottom-bar">
                  <Container>
                    <div className="db-mega-bottom-inner">
                      <div className="db-mega-trust-note">
                        <ShieldCheck size={15} color="#00B875" />
                        <span>ডাক্তার বুকলেট — যাচাইকৃত ডিজিটাল স্বাস্থ্যসেবা নেটওয়ার্ক</span>
                      </div>
                      <div className="db-mega-quick-links">
                        <Link
                          to="/doctors"
                          onClick={() => setServicesMenuOpen(false)}
                          className="db-mega-quick-link"
                        >
                          <span>সকল ডাক্তার</span>
                          <ArrowRight size={13} />
                        </Link>
                        <Link
                          to="/hospitals"
                          onClick={() => setServicesMenuOpen(false)}
                          className="db-mega-quick-link"
                        >
                          <span>সকল হাসপাতাল</span>
                          <ArrowRight size={13} />
                        </Link>
                        <Link
                          to="/careers/agent"
                          onClick={() => setServicesMenuOpen(false)}
                          className="db-mega-quick-link"
                        >
                          <span>এজেন্ট হিসেবে যোগ দিন</span>
                          <ArrowRight size={13} />
                        </Link>
                      </div>
                    </div>
                  </Container>
                </div>
              </div>
            </div>
          )}

        {/* MOBILE HEADER (<992px) */}
        <div className="d-lg-none" style={{
          background: scrolled ? 'rgba(255, 255, 255, 0.96)' : 'rgba(255, 255, 255, 0.88)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: scrolled ? '1px solid #E2E8F0' : '1px solid rgba(0, 184, 117, 0.08)',
          boxShadow: scrolled ? '0 2px 10px rgba(0,0,0,0.05)' : 'none',
          padding: '0',
          position: 'relative',
          height: '58px',
          display: 'flex',
          alignItems: 'center',
          boxSizing: 'border-box',
          transition: 'all 0.25s ease'
        }}>
          <Container className="d-flex justify-content-between align-items-center" style={{ height: '100%' }}>
            {/* Logo */}
            <Link to="/" className="d-flex align-items-center text-decoration-none">
              <img 
                src={siteLogo} 
                alt={siteName} 
                onError={(e) => { e.target.src = '/doctorBookletLogo.png' }}
                style={{ height: '38px', width: 'auto', objectFit: 'contain' }} 
              />
            </Link>

            {/* Mobile Actions & Menu Toggle */}
            <div className="d-flex align-items-center gap-2">
              {isLoggedIn ? (
                <NotificationDropdown targetPath={getNotificationsPath()} iconColor="#003820" />
              ) : (
                <GuestNotificationPrompt iconColor="#003820" />
              )}
              <button 
                type="button"
                onClick={() => setExpanded(!expanded)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#003820',
                  padding: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                aria-label="Toggle Navigation"
              >
                {expanded ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </Container>
        </div>

        {/* MOBILE DRAWER - Refined Native App Drawer (Grouped White Cards + Pinned Header/Footer + Subtle Left Curve) */}
        <div ref={backdropRef} className={`drawer-backdrop ${expanded ? 'show' : ''} d-lg-none`} onClick={closeMenu} />
        <div ref={drawerRef} className={`mobile-drawer ${expanded ? 'open' : ''} d-lg-none`}>
          {/* Zone 1: Pinned White Header */}
          <div className="mobile-drawer-header">
            <Link to="/" onClick={closeMenu} className="d-flex align-items-center text-decoration-none">
              <img
                src={siteLogo}
                alt={siteName}
                onError={(e) => { e.target.src = '/doctorBookletLogo.png' }}
                style={{ height: '27px', width: 'auto', objectFit: 'contain' }}
              />
            </Link>
            <button onClick={closeMenu} className="mobile-drawer-close-btn" aria-label="Close menu">
              <X size={17} />
            </button>
          </div>

          {/* Zone 2: Scrollable Grouped-Cards Body */}
          <div className="mobile-drawer-scroll">
            {/* Clickable Profile Card + Quick Shortcuts */}
            {isLoggedIn ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Link
                  to={isPendingVerification ? '/pending-verification' : isAgent ? '/agent' : '/profile'}
                  onClick={closeMenu}
                  className="mobile-drawer-user-card"
                >
                  <div
                    className="mobile-drawer-user-avatar"
                    style={
                      userAvatarUrl && !avatarImgError
                        ? { background: '#F1F5F9', border: '1.5px solid rgba(15, 23, 42, 0.08)' }
                        : { background: getColor(user?.name) }
                    }
                  >
                    {userAvatarUrl && !avatarImgError ? (
                      <img
                        src={userAvatarUrl}
                        alt={user?.name || 'Profile'}
                        onError={() => setAvatarImgError(true)}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          objectPosition: 'center top',
                          display: 'block'
                        }}
                      />
                    ) : (
                      getInitials(user?.name)
                    )}
                  </div>
                  <div className="mobile-drawer-user-info">
                    <div className="mobile-drawer-user-name">{user?.name}</div>
                    <span className="mobile-drawer-role-pill">{getUserTypeLabel()}</span>
                  </div>
                  <ChevronRight size={16} color="#94A3B8" style={{ flexShrink: 0 }} />
                </Link>

                {isPendingVerification ? (
                  <div className="mobile-drawer-quick-grid single">
                    <Link to="/pending-verification" onClick={closeMenu} className="mobile-drawer-quick-chip">
                      <span className="mobile-drawer-quick-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>
                        <Hourglass size={14} />
                      </span>
                      <span style={{ color: '#B45309' }}>আবেদনের অবস্থা ও ভেরিফিকেশন</span>
                    </Link>
                  </div>
                ) : isAgent ? (
                  <div className="mobile-drawer-quick-grid">
                    <Link to="/agent" onClick={closeMenu} className="mobile-drawer-quick-chip">
                      <span className="mobile-drawer-quick-icon" style={{ background: '#ECFDF5', color: '#059669' }}>
                        <LayoutGrid size={14} />
                      </span>
                      <span>ড্যাশবোর্ড</span>
                    </Link>
                    <Link to="/profile" onClick={closeMenu} className="mobile-drawer-quick-chip">
                      <span className="mobile-drawer-quick-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
                        <User size={14} />
                      </span>
                      <span>প্রোফাইল</span>
                    </Link>
                  </div>
                ) : (
                  <div className={`mobile-drawer-quick-grid ${(!isStaff && (isDoctor || isManager)) ? 'single' : ''}`}>
                    {isStaff ? (
                      <Link to={getDashboardPath()} onClick={closeMenu} className="mobile-drawer-quick-chip">
                        <span className="mobile-drawer-quick-icon" style={{ background: '#ECFDF5', color: '#059669' }}>
                          <LayoutGrid size={14} />
                        </span>
                        <span>ড্যাশবোর্ড</span>
                      </Link>
                    ) : !isDoctor && !isManager ? (
                      <Link to="/my-appointments" onClick={closeMenu} className="mobile-drawer-quick-chip">
                        <span className="mobile-drawer-quick-icon" style={{ background: '#ECFDF5', color: '#059669' }}>
                          <Calendar size={14} />
                        </span>
                        <span>অ্যাপয়েন্টমেন্ট</span>
                      </Link>
                    ) : null}
                    <Link to="/profile" onClick={closeMenu} className="mobile-drawer-quick-chip">
                      <span className="mobile-drawer-quick-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
                        <User size={14} />
                      </span>
                      <span>প্রোফাইল</span>
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                state={authRedirectState}
                onClick={() => {
                  closeMenu()
                  if (!isAuthPage) {
                    try {
                      sessionStorage.setItem('post_login_return_url', location.pathname + location.search + location.hash)
                    } catch {}
                  }
                }}
                className="mobile-drawer-guest-card"
              >
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  background: '#ECFDF5',
                  color: '#00803D',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <User size={18} />
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0F172A', lineHeight: 1.25 }}>
                    অ্যাকাউন্টে লগইন করুন
                  </div>
                  <div style={{ fontSize: 11.5, color: '#64748B', lineHeight: 1.3, marginTop: 1 }}>
                    সিরিয়াল ও বুকিং আপডেট পেতে
                  </div>
                </div>
                <ChevronRight size={16} color="#059669" style={{ flexShrink: 0 }} />
              </Link>
            )}

            {/* Grouped Card 1: Main Menu */}
            <div className="mobile-drawer-section">
              <div className="mobile-drawer-section-title">প্রধান মেনু</div>
              <div className="mobile-drawer-card">
                {MOBILE_NAV_LINKS.map(item => {
                  if (item.isServicesDropdown) {
                    return (
                      <div key="mobile-services-dropdown" className="mobile-drawer-row-wrap">
                        <button
                          type="button"
                          onClick={() => setMobileServicesOpen(prev => !prev)}
                          aria-expanded={mobileServicesOpen}
                          className={`mobile-drawer-nav-item ${isAnyServiceActive ? 'active' : ''}`}
                        >
                          <div
                            className="mobile-drawer-item-icon"
                            style={{ background: item.iconBg, color: item.iconColor }}
                          >
                            {item.icon}
                          </div>
                          <span>{item.label}</span>
                          <ChevronDown
                            size={15}
                            className="mobile-drawer-item-arrow"
                            style={{
                              transform: mobileServicesOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                            }}
                          />
                        </button>

                        {mobileServicesOpen && (
                          <div className="mobile-services-submenu">
                            {SERVICE_DROPDOWN_ITEMS.map(sub => {
                              const subActive = isServiceItemActive(sub)
                              return (
                                <Link
                                  key={sub.path}
                                  to={sub.path}
                                  onClick={closeMenu}
                                  className={`mobile-services-subitem ${subActive ? 'active' : ''}`}
                                >
                                  <div
                                    className="mobile-services-subicon"
                                    style={{ backgroundColor: sub.bg, color: sub.color }}
                                  >
                                    {sub.icon}
                                  </div>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div>{sub.label}</div>
                                    <div style={{ fontSize: 11, fontWeight: 500, color: '#64748B' }}>{sub.desc}</div>
                                  </div>
                                  <ChevronRight size={14} color={subActive ? '#00803D' : '#CBD5E1'} />
                                </Link>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  }

                  const isActive = location.pathname === item.path
                  return (
                    <div key={item.path} className="mobile-drawer-row-wrap">
                      <Link
                        to={item.path}
                        onClick={closeMenu}
                        className={`mobile-drawer-nav-item ${isActive ? 'active' : ''}`}
                      >
                        <div
                          className="mobile-drawer-item-icon"
                          style={{ background: item.iconBg, color: item.iconColor }}
                        >
                          {item.icon}
                        </div>
                        <span>{item.label}</span>
                        <ChevronRight size={15} className="mobile-drawer-item-arrow" />
                      </Link>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Grouped Card 2: User Services */}
            {isLoggedIn && !isPendingVerification && !isAgent && (
              <div className="mobile-drawer-section">
                <div className="mobile-drawer-section-title">আমার সেবা</div>
                <div className="mobile-drawer-card">
                  <div className="mobile-drawer-row-wrap">
                    <Link
                      to="/blood-donors/register"
                      onClick={closeMenu}
                      className={`mobile-drawer-nav-item ${location.pathname === '/blood-donors/register' ? 'active' : ''}`}
                    >
                      <div className="mobile-drawer-item-icon" style={{ background: '#FEF2F2', color: '#DC2626' }}>
                        <Droplet size={15} />
                      </div>
                      <span>রক্তদাতা প্রোফাইল</span>
                      <ChevronRight size={15} className="mobile-drawer-item-arrow" />
                    </Link>
                  </div>
                  <div className="mobile-drawer-row-wrap">
                    <Link
                      to="/pharmacy-register"
                      onClick={closeMenu}
                      className={`mobile-drawer-nav-item ${location.pathname === '/pharmacy-register' ? 'active' : ''}`}
                    >
                      <div className="mobile-drawer-item-icon" style={{ background: '#ECFDF5', color: '#059669' }}>
                        <Store size={15} />
                      </div>
                      <span>আমার ফার্মেসি</span>
                      <ChevronRight size={15} className="mobile-drawer-item-arrow" />
                    </Link>
                  </div>
                  <div className="mobile-drawer-row-wrap">
                    <Link
                      to="/ambulance-register"
                      onClick={closeMenu}
                      className={`mobile-drawer-nav-item ${location.pathname === '/ambulance-register' ? 'active' : ''}`}
                    >
                      <div className="mobile-drawer-item-icon" style={{ background: '#FFF1F2', color: '#E11D48' }}>
                        <Ambulance size={15} />
                      </div>
                      <span>আমার অ্যাম্বুলেন্স</span>
                      <ChevronRight size={15} className="mobile-drawer-item-arrow" />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* Grouped Card 3: Support & Information */}
            <div className="mobile-drawer-section">
              <div className="mobile-drawer-section-title">সহায়তা ও তথ্য</div>
              <div className="mobile-drawer-card">
                <div className="mobile-drawer-row-wrap">
                  <Link to="/packages" onClick={closeMenu} className={`mobile-drawer-nav-item ${location.pathname === '/packages' ? 'active' : ''}`}>
                    <div className="mobile-drawer-item-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>
                      <Sparkles size={15} />
                    </div>
                    <span>প্যাকেজ ও মূল্য</span>
                    <ChevronRight size={15} className="mobile-drawer-item-arrow" />
                  </Link>
                </div>
                <div className="mobile-drawer-row-wrap">
                  <Link to="/support" onClick={closeMenu} className={`mobile-drawer-nav-item ${location.pathname === '/support' ? 'active' : ''}`}>
                    <div className="mobile-drawer-item-icon" style={{ background: '#FFF7ED', color: '#EA580C' }}>
                      <HelpCircle size={15} />
                    </div>
                    <span>সহায়তা কেন্দ্র</span>
                    <ChevronRight size={15} className="mobile-drawer-item-arrow" />
                  </Link>
                </div>
                <div className="mobile-drawer-row-wrap">
                  <Link to="/about" onClick={closeMenu} className={`mobile-drawer-nav-item ${location.pathname === '/about' ? 'active' : ''}`}>
                    <div className="mobile-drawer-item-icon" style={{ background: '#F0F9FF', color: '#0284C7' }}>
                      <FileText size={15} />
                    </div>
                    <span>আমাদের সম্পর্কে</span>
                    <ChevronRight size={15} className="mobile-drawer-item-arrow" />
                  </Link>
                </div>
                <div className="mobile-drawer-row-wrap">
                  <Link to="/careers" onClick={closeMenu} className={`mobile-drawer-nav-item ${location.pathname === '/careers' ? 'active' : ''}`}>
                    <div className="mobile-drawer-item-icon" style={{ background: '#ECFDF5', color: '#059669' }}>
                      <Briefcase size={15} />
                    </div>
                    <span>ক্যারিয়ার সুযোগ</span>
                    <ChevronRight size={15} className="mobile-drawer-item-arrow" />
                  </Link>
                </div>
                <div className="mobile-drawer-row-wrap">
                  <Link to="/legal" onClick={closeMenu} className={`mobile-drawer-nav-item ${location.pathname === '/legal' ? 'active' : ''}`}>
                    <div className="mobile-drawer-item-icon" style={{ background: '#F0FDF4', color: '#00803D' }}>
                      <ShieldCheck size={15} />
                    </div>
                    <span>শর্তাবলী ও নীতিমালা</span>
                    <ChevronRight size={15} className="mobile-drawer-item-arrow" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Compact 1-Line Helpline Strip */}
            <a href="tel:09613868438" className="mobile-drawer-helpline-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                <div className="helpline-pulse-box">
                  <Phone size={14} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div className="helpline-title">২৪/৭ জরুরি হেল্পলাইন</div>
                  <div className="helpline-number-text">০৯৬১৩৮৬৮৪৩৮</div>
                </div>
              </div>
              <span className="helpline-badge">কল করুন</span>
            </a>
          </div>

          {/* Zone 3: Pinned White Footer */}
          <div className="mobile-drawer-footer">
            {isLoggedIn ? (
              <button onClick={handleLogout} className="mobile-drawer-logout-btn">
                <LogOut size={16} />
                <span>সাইন আউট</span>
              </button>
            ) : (
              <Link
                to="/login"
                state={authRedirectState}
                onClick={() => {
                  closeMenu()
                  if (!isAuthPage) {
                    try {
                      sessionStorage.setItem('post_login_return_url', location.pathname + location.search + location.hash)
                    } catch {}
                  }
                }}
                className="mobile-drawer-login-btn"
              >
                <User size={16} />
                <span>লগইন / রেজিস্টার</span>
              </Link>
            )}
          </div>
        </div>
      </header>
    </>
  )
}

export default AppNavbar
