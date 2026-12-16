import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { Container, Row, Col } from 'react-bootstrap'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import BreadcrumbHUD from '../components/common/BreadcrumbHUD'
import HeroBottomWave from '../components/common/HeroBottomWave'
import useTabSwipe from '../hooks/useTabSwipe'
import {
  IconSearch, IconArrowRight, IconCheck, IconClock, IconShieldCheck,
  IconBuildingHospital, IconStethoscope, IconHeart, IconFileText,
  IconUsers, IconActivity, IconHeadset, IconPhoneCall, IconExternalLink,
  IconAlertCircle, IconSparkles, IconDeviceMobile, IconDeviceDesktop,
  IconLock, IconBell, IconQrcode, IconCalendar, IconChevronRight,
  IconCircleCheck, IconPrinter, IconChecklist, IconX
} from '@tabler/icons-react'

export default function ServicesPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const validRoles = useMemo(() => ['patient', 'doctor', 'hospital', 'legal'], [])
  const initialRole = searchParams.get('tab') || searchParams.get('role')
  const [activeRole, setActiveRole] = useState(validRoles.includes(initialRole) ? initialRole : 'patient')
  const [tabAnimDir, setTabAnimDir] = useState('')
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 992 : false
  )
  const [showLegalDocModal, setShowLegalDocModal] = useState(false)
  const [selectedLegalDoc, setSelectedLegalDoc] = useState(null)

  const activeRoleRef = useRef(activeRole)
  const tabsContainerRef = useRef(null)
  const tabRefs = useRef({})
  const contentTopRef = useRef(null)

  useEffect(() => {
    activeRoleRef.current = activeRole
  }, [activeRole])

  useEffect(() => {
    const handleResize = () => {
      setIsMobileViewport(window.innerWidth < 992)
    }
    window.addEventListener('resize', handleResize, { passive: true })
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Lock body scroll & support Escape key when Legal Detail popup is open
  useEffect(() => {
    if (!showLegalDocModal) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowLegalDocModal(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [showLegalDocModal])

  const scrollToActiveTab = useCallback((roleKey, behavior = 'smooth') => {
    const container = tabsContainerRef.current
    const activeBtn = tabRefs.current[roleKey]
    if (container && activeBtn) {
      const scrollTarget = activeBtn.offsetLeft - (container.clientWidth / 2) + (activeBtn.clientWidth / 2)
      container.scrollTo({
        left: Math.max(0, scrollTarget),
        behavior
      })
    }
  }, [])

  // Smoothly center the active tab in mobile view once per activeRole change
  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      scrollToActiveTab(activeRole, 'smooth')
    })
    return () => cancelAnimationFrame(rafId)
  }, [activeRole, scrollToActiveTab])

  // Sync only when URL query param changes externally (never bounce back on local state update)
  useEffect(() => {
    const tab = searchParams.get('tab') || searchParams.get('role')
    if (tab && validRoles.includes(tab) && tab !== activeRoleRef.current) {
      activeRoleRef.current = tab
      setActiveRole(tab)
    }
  }, [searchParams, validRoles])

  const handleRoleChange = useCallback((role, scrollSection = false, explicitDir = '') => {
    if (!role || !validRoles.includes(role)) return

    const currentRole = activeRoleRef.current
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 992
    if (isMobile && role !== currentRole) {
      let dir = explicitDir
      if (!dir) {
        const currIdx = validRoles.indexOf(currentRole)
        const nextIdx = validRoles.indexOf(role)
        if (currIdx !== -1 && nextIdx !== -1) {
          dir = nextIdx > currIdx ? 'left' : 'right'
        }
      }
      setTabAnimDir(dir)
    } else if (!isMobile) {
      setTabAnimDir('')
    }

    activeRoleRef.current = role
    setActiveRole(role)
    setSearchParams({ tab: role }, { replace: true })

    const tabsSection = document.getElementById('services-role-tabs')
    const contentAnchor = contentTopRef.current

    if (isMobile) {
      // Measure non-sticky content anchor right below the sticky tabs bar for true scroll position
      const headerHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-height'), 10) || 58
      const stickyBarHeight = tabsSection ? tabsSection.offsetHeight : 56
      if (contentAnchor) {
        const targetY = Math.max(
          0,
          contentAnchor.getBoundingClientRect().top + window.pageYOffset - headerHeight - stickyBarHeight
        )
        if (scrollSection || window.pageYOffset > targetY + 8) {
          window.scrollTo({ top: targetY, behavior: scrollSection ? 'smooth' : 'auto' })
        }
      }
      return
    }

    if (scrollSection && tabsSection) {
      const yOffset = -106 // account for fixed navbar height (102px + 4px breathing room)
      const y = tabsSection.getBoundingClientRect().top + window.pageYOffset + yOffset
      window.scrollTo({ top: y, behavior: 'smooth' })
    }
  }, [validRoles, setSearchParams])

  const tabSwipeHandlers = useTabSwipe({
    enabled: isMobileViewport && !showLegalDocModal,
    tabs: validRoles,
    activeTab: activeRole,
    onChangeTab: (nextRole, dir) => handleRoleChange(nextRole, false, dir),
  })

  // ─── 1. SERVICES FOR PATIENTS ──────────────────────────────────────────────
  const patientServices = [
    {
      id: 'patient-serial',
      icon: <IconCalendar size={24} color="#00B875" />,
      tag: 'সহজ বুকিং',
      title: 'অনলাইনে ডাক্তারের সিরিয়াল',
      desc: 'লাইন ছাড়াই ঘরে বসে পছন্দের ডাক্তার ও সময়সূচি দেখে সিরিয়াল বুক করুন।',
      benefits: [
        'পছন্দমতো তারিখ ও স্লট নির্বাচন',
        'নিশ্চিত সিরিয়ালসহ এসএমএস কনফার্মেশন',
        'সহজেই বুকিং পরিবর্তন বা বাতিল'
      ],
      actionText: 'ডাক্তার খুঁজুন',
      actionLink: '/doctors'
    },
    {
      id: 'patient-live-queue',
      icon: <IconClock size={24} color="#0EA5E9" />,
      tag: 'সময় সাশ্রয়',
      title: 'লাইভ সিরিয়াল ট্র্যাকিং',
      desc: 'চেম্বারে কত নম্বর সিরিয়াল চলছে তা মোবাইলেই দেখে সময়মতো পৌঁছান।',
      benefits: [
        'মোবাইলেই রিয়েল-টাইম সিরিয়াল আপডেট',
        'দীর্ঘ অপেক্ষার ঝামেলা থেকে মুক্তি',
        'সময় পরিবর্তনে তাৎক্ষণিক নোটিফিকেশন'
      ],
      actionText: 'দ্রুত বুকিং দেখুন',
      actionLink: '/quick-appointment'
    },
    {
      id: 'patient-health-vault',
      icon: <IconLock size={24} color="#6366F1" />,
      tag: 'সুরক্ষিত রেকর্ড',
      title: 'ডিজিটাল প্রেসক্রিপশন ও হেলথ রেকর্ড',
      desc: 'আপনার সব প্রেসক্রিপশন ও রিপোর্ট প্রোফাইলে নিরাপদে সংরক্ষিত থাকবে।',
      benefits: [
        'যেকোনো সময় প্রেসক্রিপশন ডাউনলোড',
        'পরবর্তী ভিজিটে এক ক্লিকে পূর্বের তথ্য',
        'এনক্রিপ্টেড ও নিরাপদ ডেটা সংরক্ষণ'
      ],
      actionText: 'আমার প্রোফাইল',
      actionLink: '/profile'
    },
    {
      id: 'patient-directory',
      icon: <IconBuildingHospital size={24} color="#D97706" />,
      tag: 'যাচাইকৃত তথ্য',
      title: 'হাসপাতাল ও ডাক্তার ডিরেক্টরি',
      desc: 'যাচাইকৃত ডাক্তার ও হাসপাতালের ফি, ঠিকানা ও সেবার সঠিক তথ্য জানুন।',
      benefits: [
        'বিএমডিসি যাচাইকৃত ডাক্তারের তালিকা',
        'জেলা ও উপজেলা অনুযায়ী হাসপাতাল খোঁজা',
        'সরাসরি ঠিকানা ও ম্যাপ লোকেশন'
      ],
      actionText: 'হাসপাতাল দেখুন',
      actionLink: '/hospitals'
    }
  ]

  // ─── 2. SERVICES FOR DOCTORS ───────────────────────────────────────────────
  const doctorServices = [
    {
      id: 'doc-rx',
      icon: <IconFileText size={24} color="#00B875" />,
      tag: 'দ্রুত প্রেসক্রিপশন',
      title: 'স্মার্ট ই-প্রেসক্রিপশন সফটওয়্যার',
      desc: 'এক ক্লিকে ওষুধ, ডোজ ও পরামর্শ যুক্ত করে দ্রুত স্পষ্ট প্রেসক্রিপশন লিখুন।',
      benefits: [
        'ব্র্যান্ড ও জেনেরিক নামে দ্রুত ড্রাগ সিলেক্ট',
        'প্যাড হেডারসহ তাৎক্ষণিক স্পষ্ট প্রিন্ট',
        'রোগীর পূর্বের ভিজিট ইতিহাস এক নজরে'
      ],
      actionText: 'ডাক্তার হিসেবে যুক্ত হোন',
      actionLink: '/register/doctor'
    },
    {
      id: 'doc-queue-caller',
      icon: <IconBell size={24} color="#0EA5E9" />,
      tag: 'চেম্বার অটোমেশন',
      title: 'লাইভ পেশেন্ট কলিং ও কিউ কন্ট্রোল',
      desc: 'পিসি বা মোবাইল থেকে এক ক্লিকে পরবর্তী রোগীকে কল করুন ওয়েটিং ডিসপ্লেতে।',
      benefits: [
        'এক ক্লিকে পরবর্তী রোগী কলিং ও সিঙ্ক',
        'অনুপস্থিত রোগী স্কিপ ও পরে দেখার সুবিধা',
        'প্রতিদিনের রোগী দেখার স্বচ্ছ হিসাব'
      ],
      actionText: 'চেম্বার শুরু করুন',
      actionLink: '/register/doctor'
    },
    {
      id: 'doc-slots',
      icon: <IconCalendar size={24} color="#6366F1" />,
      tag: 'শিডিউল নিয়ন্ত্রণ',
      title: 'মাল্টি-চেম্বার শিডিউল ও ছুটির নোটিশ',
      desc: 'একাধিক চেম্বারের সময়সূচি এক জায়গা থেকে পরিচালনা ও ছুটির আপডেট দিন।',
      benefits: [
        'প্রতিটি চেম্বারের আলাদা দিন ও সময় সেট',
        'ছুটি বা জরুরি কাজে বুকিং স্থগিত রাখা',
        'রোগীদের কাছে স্বয়ংক্রিয় এসএমএস নোটিশ'
      ],
      actionText: 'অ্যাকাউন্ট খুলুন',
      actionLink: '/register/doctor'
    }
  ]

  // ─── 3. SERVICES FOR HOSPITALS ─────────────────────────────────────────────
  const hospitalServices = [
    {
      id: 'hosp-display',
      icon: <IconDeviceDesktop size={24} color="#00B875" />,
      tag: 'ডিসপ্লে বোর্ড',
      title: 'স্মার্ট ওপিডি টিভি ডিসপ্লে সফটওয়্যার',
      desc: 'ওয়েটিং লাউঞ্জের যেকোনো স্মার্ট টিভিতে লাইভ সিরিয়াল দেখিয়ে ভিড় কমান।',
      benefits: [
        'সাধারণ স্মার্ট টিভির ব্রাউজারেই চালু',
        'আলাদা দামি হার্ডওয়্যারের প্রয়োজন নেই',
        'রিয়েল-টাইম অটোমেটিক স্ক্রিন আপডেট'
      ],
      actionText: 'হাসপাতাল যুক্ত করুন',
      actionLink: '/register/hospital'
    },
    {
      id: 'hosp-roster',
      icon: <IconBuildingHospital size={24} color="#0EA5E9" />,
      tag: 'সেন্ট্রাল ম্যানেজমেন্ট',
      title: 'সেন্ট্রাল ওপিডি ও ডাক্তার ডিরেক্টরি',
      desc: 'সব বিভাগের ডাক্তারদের রোস্টার ও বুকিং একটি ড্যাশবোর্ড থেকে পরিচালনা করুন।',
      benefits: [
        'সব বিভাগ ও ডাক্তারের সমন্বিত তালিকা',
        'কাউন্টার ও অনলাইন দুই মাধ্যমেই বুকিং',
        'দৈনিক রোগী ও উপস্থিতি ট্র্যাকিং'
      ],
      actionText: 'নিবন্ধন করুন',
      actionLink: '/register/hospital'
    },
    {
      id: 'hosp-branding',
      icon: <IconSparkles size={24} color="#D97706" />,
      tag: 'ডিজিটাল উপস্থিতি',
      title: 'ভেরিফায়েড হাসপাতাল প্রোফাইল',
      desc: 'হাসপাতালের সেবা, বেড, অ্যাম্বুলেন্স ও লোকেশন রোগীদের কাছে তুলে ধরুন।',
      benefits: [
        'অফিসিয়াল ভেরিফায়েড প্রোফাইল ব্যাজ',
        'সরাসরি হটলাইন ও গুগল ম্যাপ সংযুক্তি',
        'রোগীদের আস্থা ও দৃশ্যমানতা বৃদ্ধি'
      ],
      actionText: 'যোগাযোগ করুন',
      actionLink: '/contact'
    }
  ]

  // ─── 4. PLATFORM LEGAL SAFEGUARDS & POLICIES ────────────────────────────────
  const legalDocuments = [
    {
      id: 'doc-intermediary',
      title: 'প্ল্যাটফর্মের আইনি অবস্থান ও দায়িত্বসীমা',
      category: 'আইনি অবস্থান',
      updated: 'অক্টোবর ২০২৬',
      summary: 'Doctor Booklet একটি স্বাস্থ্যসেবা প্রযুক্তি মাধ্যম; সরাসরি চিকিৎসা বা ল্যাব টেস্ট পরিচালনা করে না।',
      points: [
        'সকল চিকিৎসা পরামর্শ বিএমডিসি সনদপ্রাপ্ত চিকিৎসকের নিজস্ব এখতিয়ারভুক্ত।',
        'ল্যাব ও টেস্ট অনুমোদিত হাসপাতাল বা ডায়াগনস্টিকের তত্ত্বাবধানে সম্পন্ন হয়।',
        'প্ল্যাটফর্ম কেবল রোগী, ডাক্তার ও হাসপাতালের সমন্বয়কারী মাধ্যম।'
      ]
    },
    {
      id: 'doc-privacy',
      title: 'ডেটা সুরক্ষা ও গোপনীয়তা নীতিমালা',
      category: 'তথ্য নিরাপত্তা',
      updated: 'অক্টোবর ২০২৬',
      summary: 'রোগীর প্রেসক্রিপশন ও ব্যক্তিগত তথ্য ২৫৬-বিট এনক্রিপশনে নিরাপদে সংরক্ষিত থাকে।',
      points: [
        'অনুমোদন ছাড়া কোনো ব্যক্তিগত তথ্য তৃতীয় পক্ষের কাছে দেওয়া হয় না।',
        'চিকিৎসক কেবল রোগীর সম্মতিতে পূর্ববর্তী রেকর্ড দেখতে পারেন।',
        'রোগী যেকোনো সময় নিজের তথ্য ডাউনলোড বা নিয়ন্ত্রণ করতে পারেন।'
      ]
    },
    {
      id: 'doc-sla',
      title: 'সেবার মানদণ্ড ও কারিগরি সহায়তা',
      category: 'সেবা মানদণ্ড',
      updated: 'অক্টোবর ২০২৬',
      summary: 'সফটওয়্যার সার্বক্ষণিক সচল রাখা ও যেকোনো কারিগরি সমস্যার দ্রুত সমাধানের অঙ্গীকার।',
      points: [
        '৯৯.৯% সিস্টেম আপটাইম ও নিয়মিত ক্লাউড ব্যাকআপ।',
        'বুকিং বা ওটিপি সমস্যায় দ্রুত কাস্টমার সাপোর্ট।',
        'প্রতিদিন সকাল ৯টা–রাত ১০টা হেল্পলাইন ও ইমেইল সহায়তা।'
      ]
    }
  ]

  return (
    <div style={{ background: '#F8FAFC', minHeight: '100vh', fontFamily: "'Hind Siliguri', 'Inter', sans-serif" }}>

      {/* ─── CUSTOM STYLES FOR HERO & CONTRAST & MOBILE ──────────────────────────── */}
      <style>{`
        .services-hero-section {
          background: linear-gradient(135deg, #009B63 0%, #059669 52%, #0D9488 100%);
          padding: 124px 0 92px; /* Full clearance for desktop fixed navbar (114px) + bottom wave */
          position: relative;
          overflow: hidden;
          color: #FFFFFF;
        }
        .services-breadcrumb-wrapper {
          margin-bottom: 6px;
          position: relative;
          z-index: 10;
        }
        .services-sticky-tabs {
          position: sticky;
          top: var(--header-height, 102px);
          z-index: 30;
          background: #FFFFFF;
          border-bottom: 1px solid #E2E8F0;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03);
        }
        .services-hero-grid {
          position: absolute;
          inset: 0;
          background-image: radial-gradient(rgba(255, 255, 255, 0.22) 1.25px, transparent 1.25px);
          background-size: 28px 28px;
          mask-image: radial-gradient(ellipse 82% 68% at 50% 35%, #000 35%, transparent 95%);
          -webkit-mask-image: radial-gradient(ellipse 82% 68% at 50% 35%, #000 35%, transparent 95%);
          pointer-events: none;
        }
        .services-hero-glow-1 {
          position: absolute;
          top: -120px;
          right: 5%;
          width: 480px;
          height: 480px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(167, 243, 208, 0.28) 0%, transparent 70%);
          filter: blur(50px);
          pointer-events: none;
        }
        .services-hero-glow-2 {
          position: absolute;
          top: 15%;
          left: -90px;
          width: 440px;
          height: 440px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, transparent 70%);
          filter: blur(55px);
          pointer-events: none;
        }
        .services-hero-title {
          color: #FFFFFF !important;
          font-weight: 900 !important;
          text-shadow: 0 2px 14px rgba(0, 0, 0, 0.14);
        }
        .services-hero-highlight {
          color: #FEF08A !important;
          display: inline-block;
          font-weight: 900;
        }
        .services-hero-subtitle {
          color: rgba(255, 255, 255, 0.94) !important;
        }
        .services-bottom-cta {
          background: linear-gradient(135deg, #009B63 0%, #059669 52%, #0D9488 100%) !important;
          border-top: none !important;
          position: relative;
          overflow: hidden;
        }
        .services-bottom-cta h3 {
          color: #FFFFFF !important;
          text-shadow: 0 2px 12px rgba(0, 0, 0, 0.16) !important;
        }
        .services-bottom-cta p {
          color: rgba(255, 255, 255, 0.92) !important;
        }

        /* ── RESPONSIVE MOBILE OPTIMIZATIONS ── */
        @media (max-width: 991px) {
          .services-hero-section {
            padding: 86px 0 60px !important; /* Full clearance for mobile fixed navbar + wave */
          }
          .services-sticky-tabs {
            top: var(--header-height, 58px) !important;
          }
          .services-quick-card {
            margin-top: 16px !important;
          }
        }

        @media (max-width: 768px) {
          .services-hero-section {
            padding: 82px 0 30px !important; /* Generous breathing room: breadcrumb will never be cut off */
          }
          .services-breadcrumb-wrapper {
            margin-bottom: 8px !important;
          }
          .services-hero-grid {
            display: none !important; /* Hide background grid on mobile to eliminate visual text clutter */
          }
          .services-hero-title {
            font-size: 21px !important;
            line-height: 1.36 !important;
            margin-bottom: 10px !important;
          }
          .services-hero-highlight {
            display: inline !important;
          }
          .services-hero-subtitle {
            font-size: 13px !important;
            line-height: 1.62 !important;
            color: #E2E8F0 !important;
            margin-bottom: 16px !important;
          }
          .services-pill-badge {
            font-size: 11px !important;
            padding: 4px 12px !important;
            margin-bottom: 10px !important;
          }
          .services-feature-grid {
            display: grid !important;
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 8px !important;
            margin-bottom: 4px !important;
          }
          .services-feature-chip {
            padding: 8px 10px !important;
            font-size: 11.5px !important;
            border-radius: 9px !important;
            background: rgba(255, 255, 255, 0.08) !important;
            border: 1px solid rgba(255, 255, 255, 0.14) !important;
            justify-content: flex-start !important;
            box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15) !important;
          }
          .services-quick-card {
            padding: 14px 16px !important;
            border-radius: 14px !important;
            margin-top: 14px !important;
            background: rgba(255, 255, 255, 0.07) !important;
            border: 1px solid rgba(52, 211, 153, 0.25) !important;
          }
          .services-tabs-scroll {
            padding: 8px 2px !important;
            gap: 8px !important;
            scrollbar-width: none !important;
            -ms-overflow-style: none !important;
            -webkit-overflow-scrolling: touch !important;
          }
          .services-tabs-scroll::-webkit-scrollbar {
            display: none !important;
          }
          .services-role-btn {
            padding: 7px 14px !important;
            font-size: 13px !important;
            border-radius: 99px !important;
            gap: 6px !important;
            flex-shrink: 0 !important;
            transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease !important;
          }
          .services-role-btn-active {
            font-weight: 700 !important;
            box-shadow: 0 3px 10px rgba(0, 184, 117, 0.22) !important;
          }
          .services-main-container {
            padding-top: 20px !important;
            padding-bottom: 38px !important;
          }
          .services-section-title {
            font-size: 19px !important;
            line-height: 1.35 !important;
            margin-bottom: 6px !important;
          }
          .services-section-desc {
            font-size: 13px !important;
            line-height: 1.5 !important;
            margin-bottom: 16px !important;
          }
          .services-card-item {
            padding: 18px 15px !important;
            border-radius: 14px !important;
          }
          .services-card-icon-box {
            width: 42px !important;
            height: 42px !important;
            border-radius: 8px !important;
          }
          .services-card-title {
            font-size: 16px !important;
            margin-bottom: 8px !important;
          }
          .services-card-desc {
            font-size: 13px !important;
            line-height: 1.5 !important;
            margin-bottom: 14px !important;
          }
          .services-benefits-box {
            padding: 10px 12px !important;
            margin-bottom: 16px !important;
            gap: 6px !important;
          }
          .services-benefits-text {
            font-size: 12px !important;
          }
          .services-action-btn {
            padding: 10px 14px !important;
            font-size: 13px !important;
            border-radius: 8px !important;
            min-height: 42px !important;
            width: 100% !important;
            justify-content: center !important;
          }
          .services-disclaimer-box {
            flex-direction: column !important;
            padding: 14px 16px !important;
            gap: 10px !important;
            margin-top: 20px !important;
          }
          .services-bottom-cta {
            padding: 36px 0 calc(96px + env(safe-area-inset-bottom, 16px)) !important;
            text-align: center !important;
          }
          .services-bottom-cta-header {
            flex-direction: column !important;
            text-align: center !important;
            align-items: center !important;
            gap: 10px !important;
          }
          .services-bottom-cta-header h3 {
            font-size: 18px !important;
          }
          .services-bottom-cta-buttons {
            flex-direction: column !important;
            width: 100% !important;
            gap: 8px !important;
            margin-top: 14px !important;
          }
          .services-bottom-cta-buttons a {
            width: 100% !important;
            justify-content: center !important;
            padding: 11px 16px !important;
          }
        }

        @media (max-width: 420px) {
          .services-feature-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 6px !important;
          }
          .services-feature-chip {
            padding: 7px 8px !important;
            font-size: 11px !important;
          }
        }

        @keyframes servicesTabSlideFromRight {
          from { opacity: 0; transform: translateX(14px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes servicesTabSlideFromLeft {
          from { opacity: 0; transform: translateX(-14px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .services-swipe-region {
          overflow-x: clip;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }
        .services-tab-panel-anim.swipe-in-left {
          animation: servicesTabSlideFromRight 0.2s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .services-tab-panel-anim.swipe-in-right {
          animation: servicesTabSlideFromLeft 0.2s cubic-bezier(0.22, 1, 0.36, 1);
        }

        /* ── CENTERED LEGAL DETAIL POPUP ── */
        @keyframes servicesLegalBackdropIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes servicesLegalPopIn {
          from { opacity: 0; transform: scale(0.95) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .services-legal-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 9999;
          background: rgba(15, 23, 42, 0.56);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          animation: servicesLegalBackdropIn 0.18s ease-out;
        }
        .services-legal-modal-card {
          width: 100%;
          max-width: 520px;
          max-height: min(84dvh, 580px);
          background: #FFFFFF;
          border-radius: 20px;
          border: 1px solid #E2E8F0;
          box-shadow: 0 24px 60px rgba(15, 23, 42, 0.24);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          font-family: 'Hind Siliguri', 'Inter', sans-serif;
          -webkit-font-smoothing: antialiased;
          animation: servicesLegalPopIn 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .services-legal-modal-close {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          border: none;
          background: #F1F5F9;
          color: #475569;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
          transition: background-color 0.15s ease, color 0.15s ease;
        }
        .services-legal-modal-close:hover {
          background: #E2E8F0;
          color: #0F172A;
        }
        .services-legal-modal-body {
          padding: 18px 20px;
          overflow-y: auto;
          flex: 1 1 auto;
          overscroll-behavior: contain;
        }
        @media (max-width: 576px) {
          .services-legal-modal-backdrop {
            padding: 14px;
          }
          .services-legal-modal-card {
            border-radius: 18px;
            max-height: 82dvh;
          }
          .services-legal-modal-body {
            padding: 14px 16px;
          }
        }
      `}</style>

      {/* ─── HERO SECTION ──────────────────────────────────────────────────────── */}
      <section className="services-hero-section">
        {/* Ambient Grid & Glows */}
        <div className="services-hero-grid" />
        <div className="services-hero-glow-1" />
        <div className="services-hero-glow-2" />

        {/* Dedicated Breadcrumb Container with Clean Top Spacing */}
        <div className="services-breadcrumb-wrapper">
          <BreadcrumbHUD
            variant="light"
            links={[
              { label: 'হোম', href: '/' },
              { label: 'আমাদের ই-সেবাসমূহ' }
            ]}
          />
        </div>

        <Container style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
          <Row className="align-items-center g-4">
            <Col lg={8}>
              {/* Green Pill Badge */}
              <div className="services-pill-badge" style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: 'rgba(255, 255, 255, 0.12)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                border: '1px solid rgba(255, 255, 255, 0.22)',
                padding: '6px 16px',
                borderRadius: 99,
                marginBottom: 14,
                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.15)'
              }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#00FFB0', boxShadow: '0 0 12px #00FFB0', display: 'inline-block' }} />
                <span style={{ fontSize: 12.5, fontWeight: 800, color: '#ECFDF5', letterSpacing: '0.4px' }}>
                  ডিজিটাল স্বাস্থ্যসেবা সমন্বয়কারী প্রযুক্তি মাধ্যম
                </span>
              </div>

              {/* Main Headline with Explicit White Contrast & Mint Highlight */}
              <h1 className="services-hero-title" style={{
                fontSize: 'clamp(26px, 3.8vw, 42px)',
                fontWeight: 900,
                lineHeight: 1.3,
                letterSpacing: '-0.3px',
                marginBottom: 14,
                color: '#FFFFFF'
              }}>
                <span>স্বাস্থ্যসেবা ব্যবস্থাপনায় আপনার নির্ভরযোগ্য </span>
                <span className="services-hero-highlight">
                  ডিজিটাল প্রযুক্তি অংশীদার
                </span>
              </h1>

              {/* Honest, Clear Subtitle */}
              <p className="services-hero-subtitle" style={{
                fontSize: 'clamp(14px, 1.3vw, 16px)',
                color: 'rgba(255, 255, 255, 0.92)',
                lineHeight: 1.68,
                maxWidth: 680,
                marginBottom: 20,
                fontWeight: 500
              }}>
                Doctor Booklet কোনো হাসপাতাল বা ডায়াগনস্টিক ল্যাব নয়; এটি একটি নিরাপদ তথ্যপ্রযুক্তি প্ল্যাটফর্ম—যা রোগী, বিএমডিসি সনদপ্রাপ্ত বিশেষজ্ঞ চিকিৎসক এবং হাসপাতালের মধ্যে দ্রুত, ঝামেলামুক্ত ও আধুনিক সমন্বয় গড়ে তোলে।
              </p>

              {/* Core Feature Badges: Clean 2x2 Symmetric Mobile Grid */}
              <div className="services-feature-grid" style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {[
                  { label: 'সহজ অনলাইন সিরিয়াল', icon: <IconCalendar size={15} color="#00FFB0" /> },
                  { label: 'লাইভ সিরিয়াল ট্র্যাকিং', icon: <IconClock size={15} color="#38BDF8" /> },
                  { label: 'স্মার্ট ই-প্রেসক্রিপশন', icon: <IconFileText size={15} color="#FCD34D" /> },
                  { label: 'এনক্রিপ্টেড হেলথ রেকর্ড', icon: <IconLock size={15} color="#A7F3D0" /> }
                ].map((item, idx) => (
                  <div key={idx} className="services-feature-chip" style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255, 255, 255, 0.18)',
                    padding: '7px 14px',
                    borderRadius: 8,
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
                  }}>
                    {item.icon}
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            </Col>

            {/* Quick Action Box with Glassmorphism */}
            <Col lg={4}>
              <div className="services-quick-card" style={{
                background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.05) 100%)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                border: '1.5px solid rgba(52, 211, 153, 0.35)',
                borderRadius: 18,
                padding: '24px 22px',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <div style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: 'rgba(0, 255, 176, 0.2)',
                    border: '1px solid rgba(0, 255, 176, 0.4)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <IconShieldCheck size={22} color="#00FFB0" />
                  </div>
                  <div>
                    <span style={{ fontSize: 14.5, fontWeight: 900, color: '#FFFFFF', display: 'block', textShadow: '0 1px 4px rgba(0,0,0,0.3)' }}>
                      স্বচ্ছতা ও আইনি অঙ্গীকার
                    </span>
                    <span style={{ fontSize: 11, color: '#A7F3D0', fontWeight: 600 }}>
                      Safe Harbor Policy
                    </span>
                  </div>
                </div>
                <p style={{ fontSize: 13, color: 'rgba(255, 255, 255, 0.88)', lineHeight: 1.6, marginBottom: 18 }}>
                  Doctor Booklet তথ্যপ্রযুক্তি আইন অনুযায়ী একটি নিরপেক্ষ ইন্টারমিডিয়ারি। আমরা কোনো চিকিৎসা পরামর্শ দেই না; চিকিৎসকের সঙ্গে রোগীকে নির্বিঘ্নে যুক্ত করি।
                </p>
                <button
                  onClick={() => handleRoleChange('legal', true)}
                  style={{
                    width: '100%',
                    background: 'linear-gradient(135deg, #00B875 0%, #009E64 100%)',
                    border: 'none',
                    color: '#FFFFFF',
                    padding: '12px 16px',
                    borderRadius: 10,
                    fontSize: 13.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    boxShadow: '0 6px 18px rgba(0, 184, 117, 0.35)',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <IconFileText size={17} color="#FFFFFF" />
                  <span>আইনি দায়মুক্তি ও নীতিমালা পড়ুন</span>
                </button>
              </div>
            </Col>
          </Row>
        </Container>
        <HeroBottomWave fill="#FFFFFF" />
      </section>

      {/* ─── ROLE SELECTOR TABS ────────────────────────────────────────────────── */}
      <section className="services-sticky-tabs" id="services-role-tabs" data-no-tab-swipe="true">
        <Container>
          <div
            ref={tabsContainerRef}
            className="services-tabs-scroll"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              overflowX: 'auto',
              padding: '12px 0',
              position: 'relative'
            }}
          >
            {[
              { key: 'patient', label: 'রোগী', icon: <IconUsers size={16} /> },
              { key: 'doctor', label: 'ডাক্তার', icon: <IconStethoscope size={16} /> },
              { key: 'hospital', label: 'হাসপাতাল', icon: <IconBuildingHospital size={16} /> },
              { key: 'legal', label: 'নীতিমালা', icon: <IconShieldCheck size={16} /> }
            ].map((tab) => {
              const isActive = activeRole === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  ref={el => (tabRefs.current[tab.key] = el)}
                  className={`services-role-btn ${isActive ? 'services-role-btn-active' : ''}`}
                  onClick={() => handleRoleChange(tab.key)}
                  style={{
                    padding: '9px 18px',
                    borderRadius: 99,
                    fontSize: 14,
                    fontWeight: isActive ? 700 : 600,
                    cursor: 'pointer',
                    border: `1.5px solid ${isActive ? '#00B875' : '#E2E8F0'}`,
                    background: isActive ? '#00B875' : '#F8FAFC',
                    color: isActive ? '#FFFFFF' : '#334155',
                    boxShadow: isActive ? '0 3px 10px rgba(0, 184, 117, 0.24)' : 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    whiteSpace: 'nowrap',
                    lineHeight: 1.25,
                    transition: 'background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease',
                    flexShrink: 0
                  }}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>
        </Container>
      </section>

      {/* ─── MAIN SERVICES CONTENT ──────────────────────────────────────────────── */}
      <div ref={contentTopRef} className="services-swipe-region" {...tabSwipeHandlers}>
      <Container className="services-main-container" style={{ paddingTop: 36, paddingBottom: 60 }}>
        <div
          key={isMobileViewport ? `services-panel-${activeRole}` : 'services-desktop-panel'}
          className={isMobileViewport && tabAnimDir ? `services-tab-panel-anim swipe-in-${tabAnimDir}` : ''}
        >

        {/* ─── 1. PATIENTS VIEW ────────────────────────────────────────────────── */}
        {activeRole === 'patient' && (
          <div>
            <div style={{ marginBottom: 20 }}>
              <h2 className="services-section-title" style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', margin: '0 0 6px' }}>
                রোগী ও পরিবারের সেবা
              </h2>
              <p className="services-section-desc" style={{ fontSize: 14, color: '#64748B', maxWidth: 640, margin: 0 }}>
                ঘরে বসেই সিরিয়াল বুকিং, লাইভ ট্র্যাকিং ও ডিজিটাল হেলথ রেকর্ড।
              </p>
            </div>

            <Row className="g-3 g-md-4">
              {patientServices.map(item => (
                <Col key={item.id} xs={12} md={6}>
                  <div className="services-card-item" style={{
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 14,
                    padding: '22px',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)'
                  }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                        <div className="services-card-icon-box" style={{
                          width: 44,
                          height: 44,
                          borderRadius: 10,
                          background: '#F0FDF4',
                          border: '1px solid #DCFCE7',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {item.icon}
                        </div>
                        <span style={{
                          fontSize: 11.5,
                          fontWeight: 600,
                          background: '#DCFCE7',
                          color: '#166534',
                          padding: '3px 10px',
                          borderRadius: 99
                        }}>
                          {item.tag}
                        </span>
                      </div>

                      <h3 className="services-card-title" style={{ fontSize: 17, fontWeight: 700, color: '#0F172A', marginBottom: 8 }}>
                        {item.title}
                      </h3>
                      <p className="services-card-desc" style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.55, marginBottom: 14 }}>
                        {item.desc}
                      </p>

                      <div className="services-benefits-box" style={{
                        background: '#F8FAFC',
                        borderRadius: 10,
                        padding: '12px 14px',
                        marginBottom: 18,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 7
                      }}>
                        {item.benefits.map((b, idx) => (
                          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#334155' }}>
                            <IconCircleCheck size={16} color="#00B875" style={{ flexShrink: 0 }} />
                            <span className="services-benefits-text">{b}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <Link
                      to={item.actionLink}
                      className="services-action-btn"
                      style={{
                        background: '#00B875',
                        color: '#FFFFFF',
                        padding: '10px 16px',
                        borderRadius: 10,
                        fontSize: 13.5,
                        fontWeight: 700,
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6
                      }}
                    >
                      <span>{item.actionText}</span>
                      <IconArrowRight size={16} />
                    </Link>
                  </div>
                </Col>
              ))}
            </Row>
          </div>
        )}

        {/* ─── 2. DOCTORS VIEW ─────────────────────────────────────────────────── */}
        {activeRole === 'doctor' && (
          <div>
            <div style={{ marginBottom: 20 }}>
              <h2 className="services-section-title" style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', margin: '0 0 6px' }}>
                ডাক্তারদের চেম্বার সেবা
              </h2>
              <p className="services-section-desc" style={{ fontSize: 14, color: '#64748B', maxWidth: 640, margin: 0 }}>
                দ্রুত ই-প্রেসক্রিপশন, লাইভ পেশেন্ট কলিং ও মাল্টি-চেম্বার শিডিউল ব্যবস্থাপনা।
              </p>
            </div>

            <Row className="g-3 g-md-4">
              {doctorServices.map(item => (
                <Col key={item.id} xs={12} md={4}>
                  <div className="services-card-item" style={{
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 14,
                    padding: '22px',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)'
                  }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                        <div className="services-card-icon-box" style={{
                          width: 44,
                          height: 44,
                          borderRadius: 10,
                          background: '#F0F9FF',
                          border: '1px solid #E0F2FE',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {item.icon}
                        </div>
                        <span style={{
                          fontSize: 11.5,
                          fontWeight: 600,
                          background: '#E0F2FE',
                          color: '#0369A1',
                          padding: '3px 10px',
                          borderRadius: 99
                        }}>
                          {item.tag}
                        </span>
                      </div>

                      <h3 className="services-card-title" style={{ fontSize: 17, fontWeight: 700, color: '#0F172A', marginBottom: 8 }}>
                        {item.title}
                      </h3>
                      <p className="services-card-desc" style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.55, marginBottom: 14 }}>
                        {item.desc}
                      </p>

                      <div className="services-benefits-box" style={{
                        background: '#F8FAFC',
                        borderRadius: 10,
                        padding: '12px 14px',
                        marginBottom: 18,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 7
                      }}>
                        {item.benefits.map((b, idx) => (
                          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#334155' }}>
                            <IconCircleCheck size={16} color="#0EA5E9" style={{ flexShrink: 0 }} />
                            <span className="services-benefits-text">{b}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <Link
                      to={item.actionLink}
                      className="services-action-btn"
                      style={{
                        background: '#0EA5E9',
                        color: '#FFFFFF',
                        padding: '10px 16px',
                        borderRadius: 10,
                        fontSize: 13.5,
                        fontWeight: 700,
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6
                      }}
                    >
                      <span>{item.actionText}</span>
                      <IconArrowRight size={16} />
                    </Link>
                  </div>
                </Col>
              ))}
            </Row>
          </div>
        )}

        {/* ─── 3. HOSPITALS VIEW ───────────────────────────────────────────────── */}
        {activeRole === 'hospital' && (
          <div>
            <div style={{ marginBottom: 20 }}>
              <h2 className="services-section-title" style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', margin: '0 0 6px' }}>
                হাসপাতাল ও ক্লিনিক সেবা
              </h2>
              <p className="services-section-desc" style={{ fontSize: 14, color: '#64748B', maxWidth: 640, margin: 0 }}>
                স্মার্ট টিভি ওপিডি ডিসপ্লে, সেন্ট্রাল ডাক্তার ডিরেক্টরি ও ভেরিফায়েড প্রোফাইল।
              </p>
            </div>

            <Row className="g-3 g-md-4">
              {hospitalServices.map(item => (
                <Col key={item.id} xs={12} md={4}>
                  <div className="services-card-item" style={{
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 14,
                    padding: '22px',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)'
                  }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                        <div className="services-card-icon-box" style={{
                          width: 44,
                          height: 44,
                          borderRadius: 10,
                          background: '#EEF2FF',
                          border: '1px solid #E0E7FF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {item.icon}
                        </div>
                        <span style={{
                          fontSize: 11.5,
                          fontWeight: 600,
                          background: '#E0E7FF',
                          color: '#3730A3',
                          padding: '3px 10px',
                          borderRadius: 99
                        }}>
                          {item.tag}
                        </span>
                      </div>

                      <h3 className="services-card-title" style={{ fontSize: 17, fontWeight: 700, color: '#0F172A', marginBottom: 8 }}>
                        {item.title}
                      </h3>
                      <p className="services-card-desc" style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.55, marginBottom: 14 }}>
                        {item.desc}
                      </p>

                      <div className="services-benefits-box" style={{
                        background: '#F8FAFC',
                        borderRadius: 10,
                        padding: '12px 14px',
                        marginBottom: 18,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 7
                      }}>
                        {item.benefits.map((b, idx) => (
                          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#334155' }}>
                            <IconCircleCheck size={16} color="#6366F1" style={{ flexShrink: 0 }} />
                            <span className="services-benefits-text">{b}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <Link
                      to={item.actionLink}
                      className="services-action-btn"
                      style={{
                        background: '#6366F1',
                        color: '#FFFFFF',
                        padding: '10px 16px',
                        borderRadius: 10,
                        fontSize: 13.5,
                        fontWeight: 700,
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6
                      }}
                    >
                      <span>{item.actionText}</span>
                      <IconArrowRight size={16} />
                    </Link>
                  </div>
                </Col>
              ))}
            </Row>
          </div>
        )}

        {/* ─── 4. LEGAL SAFEGUARDS VIEW ────────────────────────────────────────── */}
        {activeRole === 'legal' && (
          <div>
            <div style={{ marginBottom: 20 }}>
              <h2 className="services-section-title" style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', margin: '0 0 6px' }}>
                আইনি নীতিমালা ও সুরক্ষা
              </h2>
              <p className="services-section-desc" style={{ fontSize: 14, color: '#64748B', maxWidth: 640, margin: 0 }}>
                প্ল্যাটফর্মের আইনি অবস্থান, ডেটা সুরক্ষা ও সেবার মানদণ্ড।
              </p>
            </div>

            <Row className="g-3 g-md-4">
              {legalDocuments.map(doc => (
                <Col key={doc.id} xs={12} md={4}>
                  <div className="services-card-item" style={{
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 14,
                    padding: '22px',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)'
                  }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <span style={{ fontSize: 11.5, fontWeight: 600, background: '#FEF3C7', color: '#92400E', padding: '3px 10px', borderRadius: 99 }}>
                          {doc.category}
                        </span>
                      </div>

                      <h3 className="services-card-title" style={{ fontSize: 16.5, fontWeight: 700, color: '#0F172A', marginBottom: 8, lineHeight: 1.4 }}>
                        {doc.title}
                      </h3>

                      <p className="services-card-desc" style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.55, marginBottom: 14 }}>
                        {doc.summary}
                      </p>

                      <div className="services-benefits-box" style={{
                        background: '#F8FAFC',
                        borderRadius: 10,
                        padding: '12px 14px',
                        marginBottom: 18,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 7
                      }}>
                        {doc.points.map((p, idx) => (
                          <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12.5, color: '#334155', lineHeight: 1.45 }}>
                            <IconCheck size={14} color="#D97706" style={{ flexShrink: 0, marginTop: 3 }} stroke={2.5} />
                            <span className="services-benefits-text">{p}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      className="services-action-btn"
                      onClick={() => {
                        setSelectedLegalDoc(doc)
                        setShowLegalDocModal(true)
                      }}
                      style={{
                        background: '#F8FAFC',
                        border: '1px solid #CBD5E1',
                        color: '#334155',
                        padding: '10px 14px',
                        borderRadius: 10,
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6
                      }}
                    >
                      <IconFileText size={15} />
                      <span>বিস্তারিত পড়ুন</span>
                    </button>
                  </div>
                </Col>
              ))}
            </Row>

            {/* Prominent Legal Disclaimer Callout */}
            <div className="services-disclaimer-box" style={{
              marginTop: 24,
              background: '#FFFBEB',
              border: '1px solid #FDE68A',
              borderRadius: 12,
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 14
            }}>
              <IconAlertCircle size={24} color="#D97706" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <h4 style={{ fontSize: 15, fontWeight: 700, color: '#92400E', margin: '0 0 4px' }}>
                  মেডিকেল ডিসক্লেইমার
                </h4>
                <p style={{ fontSize: 13, color: '#78350F', lineHeight: 1.55, margin: 0 }}>
                  Doctor Booklet কোনো জরুরি চিকিৎসা (Emergency/ICU) প্রদানকারী প্রতিষ্ঠান নয়। জীবনহানির ঝুঁকি বা জরুরি অবস্থায় সরাসরি নিকটস্থ হাসপাতালের জরুরি বিভাগে যোগাযোগ করুন।
                </p>
              </div>
            </div>
          </div>
        )}

        </div>
      </Container>
      </div>

      {/* ─── LEGAL DETAIL CENTERED POPUP ───────────────────────────────────────── */}
      {showLegalDocModal && selectedLegalDoc && typeof document !== 'undefined' && createPortal(
        <div
          className="services-legal-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="services-legal-modal-title"
          onClick={() => setShowLegalDocModal(false)}
        >
          <div
            className="services-legal-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{
              padding: '16px 20px 14px',
              borderBottom: '1px solid #F1F5F9',
              background: '#FAFAFA',
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 12,
              flexShrink: 0
            }}>
              <div style={{ minWidth: 0 }}>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 11.5,
                  fontWeight: 600,
                  background: '#ECFDF5',
                  color: '#047857',
                  border: '1px solid #A7F3D0',
                  padding: '2px 10px',
                  borderRadius: 99,
                  marginBottom: 8
                }}>
                  <IconShieldCheck size={13} />
                  <span>{selectedLegalDoc.category}</span>
                </span>
                <h3
                  id="services-legal-modal-title"
                  style={{
                    fontSize: 17,
                    fontWeight: 700,
                    color: '#0F172A',
                    margin: 0,
                    lineHeight: 1.35
                  }}
                >
                  {selectedLegalDoc.title}
                </h3>
              </div>
              <button
                type="button"
                className="services-legal-modal-close"
                aria-label="বন্ধ করুন"
                onClick={() => setShowLegalDocModal(false)}
              >
                <IconX size={18} />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="services-legal-modal-body">
              <div style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: 12,
                padding: '12px 14px',
                fontSize: 13.5,
                color: '#334155',
                lineHeight: 1.6,
                marginBottom: 16
              }}>
                {selectedLegalDoc.summary}
              </div>

              <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0F172A', marginBottom: 10 }}>
                মূল বিষয়সমূহ
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {selectedLegalDoc.points.map((p, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: 10,
                      padding: '10px 12px',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10
                    }}
                  >
                    <div style={{
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      background: '#DCFCE7',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: 2
                    }}>
                      <IconCheck size={12} color="#15803D" stroke={2.8} />
                    </div>
                    <div style={{ fontSize: 13, color: '#334155', lineHeight: 1.5 }}>
                      {p}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div style={{
              padding: '12px 18px',
              borderTop: '1px solid #F1F5F9',
              background: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 10,
              flexShrink: 0
            }}>
              <button
                type="button"
                onClick={() => setShowLegalDocModal(false)}
                style={{
                  padding: '9px 16px',
                  borderRadius: 10,
                  border: '1px solid #E2E8F0',
                  background: '#F8FAFC',
                  color: '#334155',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                বন্ধ করুন
              </button>
              <Link
                to="/legal"
                onClick={() => setShowLegalDocModal(false)}
                style={{
                  padding: '9px 16px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#00B875',
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 700,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  whiteSpace: 'nowrap',
                  boxShadow: '0 4px 12px rgba(0, 184, 117, 0.25)'
                }}
              >
                <span>সম্পূর্ণ নীতিমালা</span>
                <IconArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ─── BOTTOM ONBOARDING & SUPPORT STRIP ──────────────────────────────────── */}
      <section className="services-bottom-cta" style={{
        padding: '48px 0',
        color: '#FFFFFF'
      }}>
        {/* Subtle Wave in Bottom */}
        <div style={{ position: 'absolute', inset: 0, opacity: 0.16, pointerEvents: 'none', overflow: 'hidden' }}>
          <svg width="100%" height="100%" viewBox="0 0 1440 200" fill="none" preserveAspectRatio="none">
            <path d="M-100 120 C300 200, 700 40, 1100 110 C1300 150, 1500 80, 1600 100" stroke="rgba(52, 211, 153, 0.5)" strokeWidth="1.5" fill="none" />
          </svg>
        </div>

        <Container style={{ position: 'relative', zIndex: 2 }}>
          <Row className="align-items-center g-4">
            <Col lg={8}>
              <div className="services-bottom-cta-header" style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 10 }}>
                <div style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: 'rgba(0, 255, 176, 0.18)',
                  border: '1.5px solid rgba(0, 255, 176, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 20px rgba(0, 255, 176, 0.25)'
                }}>
                  <IconHeadset size={26} color="#00FFB0" />
                </div>
                <div>
                  <h3 style={{ fontSize: 22, fontWeight: 900, color: '#FFFFFF', margin: 0, letterSpacing: '-0.3px', textShadow: '0 2px 10px rgba(0, 0, 0, 0.3)' }}>
                    আমাদের সেবা বা প্রযুক্তি সংক্রান্ত কোনো প্রশ্ন আছে?
                  </h3>
                  <span style={{ fontSize: 12, color: '#A7F3D0', fontWeight: 600 }}>২৪/৭ সার্বক্ষণিক কাস্টমার কেয়ার ও সাপোর্ট</span>
                </div>
              </div>
              <p style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.9)', margin: 0, maxWidth: 640, lineHeight: 1.6 }}>
                রোগী, ডাক্তার কিংবা হাসপাতাল—যেকোনো সহায়তা বা প্ল্যাটফর্ম সংক্রান্ত তথ্যের জন্য আমাদের সাপোর্ট টিম সপ্তাহে ৭ দিনই সক্রিয় রয়েছে।
              </p>
            </Col>

            <Col lg={4} className="text-lg-end">
              <div className="services-bottom-cta-buttons" style={{ display: 'flex', gap: 10, justifyContent: 'lg-end' }}>
                <Link
                  to="/contact"
                  style={{
                    background: '#00B875',
                    color: '#FFFFFF',
                    padding: '12px 22px',
                    borderRadius: 10,
                    fontSize: 14,
                    fontWeight: 800,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    boxShadow: '0 6px 20px rgba(0, 184, 117, 0.35)'
                  }}
                >
                  <span>যোগাযোগ করুন</span>
                  <IconArrowRight size={17} />
                </Link>

                <Link
                  to="/legal"
                  style={{
                    background: 'rgba(255, 255, 255, 0.12)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255, 255, 255, 0.25)',
                    color: '#FFFFFF',
                    padding: '12px 20px',
                    borderRadius: 10,
                    fontSize: 14,
                    fontWeight: 700,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <span>সকল ডকুমেন্টস</span>
                </Link>
              </div>
            </Col>
          </Row>
        </Container>
      </section>

    </div>
  )
}
