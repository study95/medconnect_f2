import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { Container, Row, Col } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import HeroBottomWave from '../../components/common/HeroBottomWave'
import BreadcrumbHUD from '../../components/common/BreadcrumbHUD'
import PublicPackagesSection from '../../components/common/PublicPackagesSection'
import useTabSwipe from '../../hooks/useTabSwipe'
import { 
  Building2, Users, Calendar, Clock, Tv, FileText, 
  ShieldCheck, ArrowRight, Sparkles, TrendingUp, CheckCircle2,
  Laptop, Activity, 
  Award, Database, Shield, Check,
  UserCheck, Stethoscope, HeartPulse, Plus, Minus
} from 'lucide-react'

export default function HospitalInfoPage() {
  const tabKeys = useMemo(() => ['roster', 'display', 'frontdesk', 'analytics'], [])
  const [activeTab, setActiveTab] = useState('roster')
  const [tabAnimDir, setTabAnimDir] = useState('')
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 992 : false
  )
  const tabNavRef = useRef(null)
  const tabBtnRefs = useRef({})

  useEffect(() => {
    const onResize = () => setIsMobileViewport(window.innerWidth < 992)
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      const container = tabNavRef.current
      const btn = tabBtnRefs.current[activeTab]
      if (container && btn && container.scrollWidth > container.clientWidth) {
        const targetLeft = btn.offsetLeft - (container.clientWidth - btn.clientWidth) / 2
        container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' })
      }
    })
    return () => cancelAnimationFrame(rafId)
  }, [activeTab])

  const handleSelectTab = useCallback((nextKey, explicitDir = '') => {
    if (!nextKey || nextKey === activeTab) return
    let dir = explicitDir
    if (!dir) {
      const currIdx = tabKeys.indexOf(activeTab)
      const nextIdx = tabKeys.indexOf(nextKey)
      if (currIdx !== -1 && nextIdx !== -1) {
        dir = nextIdx > currIdx ? 'left' : 'right'
      }
    }
    setTabAnimDir(dir)
    setActiveTab(nextKey)
  }, [activeTab, tabKeys])

  const tabSwipeHandlers = useTabSwipe({
    enabled: isMobileViewport,
    tabs: tabKeys,
    activeTab,
    onChangeTab: (nextKey, dir) => handleSelectTab(nextKey, dir),
  })

  // 6 Core Hospital Benefits (Short, punchy & non-repetitive)
  const hospitalServices = [
    {
      id: 'roster',
      icon: <Users size={24} />,
      badge: 'ওপিডি রোস্টার',
      title: 'মাল্টি-ডিপার্টমেন্ট ও কনসালট্যান্ট শিডিউলিং',
      desc: 'হাসপাতালের সকল স্থায়ী ও ভিজিটিং চিকিৎসকদের ওপিডি রোস্টার ও শিফট কেন্দ্রীয়ভাবে পরিচালনা করুন।',
      tags: ['🕒 শিফট রোস্টার', '👨‍⚕️ কনসালট্যান্ট কন্ট্রোল'],
      color: '#00B875',
      bg: '#F0FDF4',
      border: '#DCFCE7'
    },
    {
      id: 'display',
      icon: <Tv size={24} />,
      badge: 'লাউঞ্জ কিউ',
      title: 'স্মার্ট টিভি ডিসপ্লে নেটওয়ার্ক',
      desc: 'ওপিডি লাউঞ্জে কোনো ডিভাইস ছাড়া যেকোনো স্মার্ট টিভিতে ডিপার্টমেন্টভিত্তিক লাইভ কিউ ডিসপ্লে চালান।',
      tags: ['📺 মাল্টি-চেম্বার কিউ', '🔔 স্বয়ংক্রিয় কল'],
      color: '#2563EB',
      bg: '#EFF6FF',
      border: '#DBEAFE'
    },
    {
      id: 'frontdesk',
      icon: <UserCheck size={24} />,
      badge: 'ফ্রন্টডেস্ক',
      title: 'কাউন্টার ও ক্যাশ কালেকশন',
      desc: 'রিসেপশনিস্ট ও ক্যাশিয়ারদের আলাদা অপারেটর এক্সেস দিয়ে দ্রুত সিরিয়াল ও স্বচ্ছ ক্যাশ হিসাব রাখুন।',
      tags: ['💳 ক্যাশ রিকনসিলিয়েশন', '🎫 ডিজিটাল টোকেন'],
      color: '#7C3AED',
      bg: '#F5F3FF',
      border: '#EDE9FE'
    },
    {
      id: 'facilities',
      icon: <HeartPulse size={24} />,
      badge: 'সার্ভিস প্রোফাইল',
      title: 'জরুরি সেবা ও আইসিইউ প্রোফাইল',
      desc: '২৪/৭ জরুরি বিভাগ, অ্যাম্বুলেন্স, আইসিইউ এবং ডায়াগনস্টিক প্যাকেজ রোগীদের সামনে তুলে ধরুন।',
      tags: ['🚑 ওয়ান-ট্যাপ ডায়ালিং', '🧪 প্যাথলজি প্যাকেজ'],
      color: '#0D9488',
      bg: '#F0FDFA',
      border: '#CCFBF1'
    },
    {
      id: 'analytics',
      icon: <TrendingUp size={24} />,
      badge: 'ফাইন্যান্স',
      title: 'ওপিডি রেভিনিউ ও অ্যানালিটিক্স',
      desc: 'ডিপার্টমেন্ট ও ডাক্তারভিত্তিক দৈনিক রোগী সংখ্যা ও আয় কালেকশনের গ্রাফিকাল স্টেটমেন্ট।',
      tags: ['📊 পিক-আওয়ার অ্যানালাইসিস', '📑 এক্সেল/পিডিএফ স্টেটমেন্ট'],
      color: '#D97706',
      bg: '#FFFBEB',
      border: '#FEF3C7'
    },
    {
      id: 'branding',
      icon: <Award size={24} />,
      badge: 'ডিজিটাল ব্রান্ডিং',
      title: 'ভেরিফাইড হসপিটাল পেজ',
      desc: 'লোকাল সার্চে হাসপাতালের সকল সুযোগ-সুবিধা ও চিকিৎসকদের নির্ভরযোগ্য ব্র্যান্ড উপস্থিতি।',
      tags: ['🏥 অফিসিয়াল প্রোফাইল', '⭐ রোগী রিভিউ'],
      color: '#E11D48',
      bg: '#FFF1F2',
      border: '#FFE4E6'
    }
  ]

  // Interactive Tab Showcase Data (Concise)
  const tabShowcases = {
    roster: {
      tag: 'সেন্ট্রাল রোস্টার',
      title: 'সকল ওপিডি শিফট একটি ড্যাশবোর্ডে',
      desc: 'মেডিসিন, সার্জারি, গাইনি সহ প্রতিটি ডিপার্টমেন্টের ডাক্তারদের দৈনিক শিফট ও রোগী কোটা সহজে নিয়ন্ত্রণ করুন।',
      tags: ['ডিপার্টমেন্ট অনুযায়ী স্লট', 'জরুরি ছুটিতে অটো-অফ', 'বাল্ক এসএমএস রিমাইন্ডার'],
      badgeColor: '#00B875',
      mockupBg: '#064E3B',
      mockupTitle: 'সেন্ট্রাল ওপিডি প্যানেল',
      mockupSub: '৮টি ওপিডি ডিপার্টমেন্ট সক্রিয়',
      mockupValue: 'মোট ডাক্তার: ৪২ জন'
    },
    display: {
      tag: 'টিভি নেটওয়ার্ক',
      title: 'ওয়েটিং লাউঞ্জে শোরগোল বন্ধ করুন',
      desc: 'যেকোনো সাধারণ স্মার্ট টিভি ব্রাউজারে লিংক ওপেন করলেই বিভিন্ন ফ্লোরের ডাক্তারদের চলমান সিরিয়াল লাইভ দেখা যায়।',
      tags: ['ফ্লোর অনুযায়ী ডিসপ্লে', 'ভয়েস ও অডিও কল', 'মোবাইলে লাইভ আপডেট'],
      badgeColor: '#2563EB',
      mockupBg: '#1E3A8A',
      mockupTitle: 'লাউঞ্জ টিভি ডিসপ্লে',
      mockupSub: 'ওপিডি ফ্লোর ২ (চেম্বার ১-৬)',
      mockupValue: 'কিউ সক্রিয়'
    },
    frontdesk: {
      tag: 'কাউন্টার ম্যানেজমেন্ট',
      title: 'ফ্রন্টডেস্ক কর্মীদের সুরক্ষিত এক্সেস',
      desc: 'রিসেপশনিস্টরা দ্রুত সরাসরি আসা ও ফোনে বুক করা রোগীদের সিরিয়াল এন্ট্রি ও টোকেন প্রিন্ট দিতে পারবেন।',
      tags: ['ওয়াক-ইন এন্ট্রি', 'শিফট ক্যাশ কালেকশন', 'মেডিকেল ডেটা গোপন'],
      badgeColor: '#7C3AED',
      mockupBg: '#4C1D95',
      mockupTitle: 'কাউন্টার ফ্রন্টডেস্ক',
      mockupSub: 'শিফট ক্যাশ কালেকশন',
      mockupValue: '৳ ২৪,৫০০ রিকনসিল্ড'
    },
    analytics: {
      tag: 'হাসপাতাল রিপোর্ট',
      title: 'স্বচ্ছ আর্থিক ও ওপিডি অ্যানালিটিক্স',
      desc: 'হাসপাতালের পিক আওয়ার ও রোগী ট্রাফিকের হিসাব দেখে স্টাফ ও রোস্টার অপ্টিমাইজেশন করুন সহজেই।',
      tags: ['ডাক্তারভিত্তিক ভিজিট রিপোর্ট', 'হাসপাতাল ফি শেয়ারিং', '১-ক্লিকে এক্সেল ডাউনলোড'],
      badgeColor: '#0D9488',
      mockupBg: '#134E4A',
      mockupTitle: 'রেভিনিউ ড্যাশবোর্ড',
      mockupSub: 'মাসিক ওপিডি বৃদ্ধি +২৮%',
      mockupValue: 'পূর্ণ স্টেটমেন্ট'
    }
  }

  // 3 Simple Steps
  const steps = [
    {
      num: '১',
      title: 'হাসপাতাল রেজিস্ট্রেশন',
      desc: 'হাসপাতালের লাইসেন্স ও প্রাথমিক তথ্য দিয়ে প্রোফাইল খুলুন।'
    },
    {
      num: '২',
      title: 'ডাক্তার ও ওপিডি রোস্টার যুক্ত',
      desc: 'চিকিৎসকদের তালিকা ও শিফট সময়সূচী সেটআপ করুন।'
    },
    {
      num: '৩',
      title: 'কাউন্টার ও ডিসপ্লে সক্রিয়',
      desc: 'ফ্রন্টডেস্ক অপারেটর ও স্মার্ট টিভি কিউ বোর্ড চালু করুন।'
    }
  ]

  return (
    <div className="page-wrapper hospital-info-page" style={{ background: '#F8FAFC', minHeight: '100vh', overflowX: 'hidden', fontFamily: "'Hind Siliguri', 'Inter', sans-serif" }}>
      
      {/* ── RESPONSIVE COMPACT STYLING ── */}
      <style>{`
        .hospital-hero-section {
          position: relative;
          background: linear-gradient(135deg, #009B63 0%, #059669 52%, #0D9488 100%);
          padding: 0 0 92px;
          color: #FFFFFF;
          overflow: hidden;
          -webkit-font-smoothing: antialiased;
        }
        .hospital-hero-grid {
          position: absolute;
          inset: 0;
          background-image: radial-gradient(rgba(255, 255, 255, 0.17) 1.2px, transparent 1.2px);
          background-size: 26px 26px;
          mask-image: radial-gradient(ellipse 84% 70% at 50% 35%, #000 35%, transparent 95%);
          -webkit-mask-image: radial-gradient(ellipse 84% 70% at 50% 35%, #000 35%, transparent 95%);
          pointer-events: none;
        }
        .hospital-hero-glow-1 {
          position: absolute;
          top: -100px;
          left: -70px;
          width: 360px;
          height: 360px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(167, 243, 208, 0.28) 0%, transparent 68%);
          pointer-events: none;
        }
        .hospital-hero-glow-2 {
          position: absolute;
          bottom: -110px;
          right: -60px;
          width: 380px;
          height: 380px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, transparent 68%);
          pointer-events: none;
        }
        .hospital-hero-content {
          padding-top: 14px;
          position: relative;
          z-index: 2;
        }
        .hospital-hero-badge {
          background: rgba(255, 255, 255, 0.14);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          padding: 5px 14px;
          border-radius: 999px;
          font-size: 12.5px;
          font-weight: 600;
          margin-bottom: 14px;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          border: 1px solid rgba(255, 255, 255, 0.26);
          color: #ECFDF5;
        }
        .hospital-hero-title {
          font-size: clamp(23px, 3.6vw, 42px);
          font-weight: 700;
          line-height: 1.28;
          margin: 0 auto 12px;
          max-width: 800px;
          letter-spacing: -0.01em;
          color: #FFFFFF !important;
        }
        .hospital-hero-title-accent {
          color: #FEF08A;
          display: inline;
        }
        .hospital-hero-desc {
          font-size: clamp(13.5px, 1.4vw, 16px);
          line-height: 1.65;
          color: rgba(236, 253, 245, 0.94);
          max-width: 640px;
          margin: 0 auto 24px;
          font-weight: 400;
        }
        .hospital-hero-actions {
          display: flex;
          gap: 12px;
          justify-content: center;
          align-items: center;
          flex-wrap: wrap;
          margin-bottom: 22px;
        }
        .hospital-hero-cta-btn {
          background: #FFFFFF;
          color: #047857;
          padding: 12px 24px;
          border-radius: 12px;
          font-weight: 700;
          font-size: 14.5px;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          box-shadow: 0 10px 24px rgba(2, 44, 34, 0.22);
          transition: transform 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
          border: 1px solid rgba(255, 255, 255, 0.9);
        }
        .hospital-hero-cta-btn:hover {
          background: #ECFDF5;
          color: #065F46;
          transform: translateY(-2px);
          box-shadow: 0 14px 28px rgba(2, 44, 34, 0.26);
        }
        .hospital-hero-secondary-btn {
          background: rgba(255, 255, 255, 0.14);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          color: #FFFFFF;
          padding: 12px 22px;
          border-radius: 12px;
          font-weight: 600;
          font-size: 14.5px;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border: 1.5px solid rgba(255, 255, 255, 0.34);
          transition: transform 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;
        }
        .hospital-hero-secondary-btn:hover {
          background: rgba(255, 255, 255, 0.22);
          border-color: rgba(255, 255, 255, 0.55);
          color: #FFFFFF;
          transform: translateY(-2px);
        }
        .hospital-hero-trust-row {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .hospital-hero-trust-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 12px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: #ECFDF5;
          font-size: 12.5px;
          font-weight: 600;
          line-height: 1.25;
        }

        /* Trust Bar */
        .hospital-trust-bar {
          margin-top: -30px;
          position: relative;
          z-index: 10;
        }
        .hospital-trust-card {
          background: #FFFFFF;
          border-radius: 18px;
          padding: 18px 20px;
          box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
          border: 1px solid #E2E8F0;
          display: flex;
          align-items: center;
          justify-content: space-around;
          flex-wrap: wrap;
          gap: 16px;
        }
        .hospital-stat-item {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .hospital-stat-icon-wrap {
          width: 40px;
          height: 40px;
          border-radius: 11px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .hospital-stat-val {
          font-size: 19px;
          font-weight: 700;
          color: #0F172A;
          line-height: 1.15;
        }
        .hospital-stat-lbl {
          font-size: 12px;
          color: #64748B;
          font-weight: 600;
        }

        /* Service Cards (Compact Bento) */
        .hospital-services-section {
          padding: 60px 0 50px;
        }
        .hospital-service-card {
          background: white;
          border-radius: 20px;
          padding: 24px 20px;
          border: 1px solid #E2E8F0;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.02);
          height: 100%;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          transition: all 0.25s ease;
        }
        .hospital-service-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 28px rgba(0, 184, 117, 0.1);
          border-color: #A7F3D0;
        }
        .hospital-service-icon-box {
          width: 46px;
          height: 46px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .hospital-service-title {
          font-size: 17px;
          font-weight: 850;
          color: #0F172A;
          margin-bottom: 8px;
          line-height: 1.3;
        }
        .hospital-service-desc {
          font-size: 13.5px;
          color: #64748B;
          line-height: 1.55;
          margin-bottom: 14px;
        }
        .hospital-service-tags {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        .hospital-service-tag-pill {
          font-size: 11.5px;
          font-weight: 750;
          padding: 4px 10px;
          border-radius: 99px;
          background: #F8FAFC;
          color: #475569;
          border: 1px solid #E2E8F0;
        }

        /* Tabs Showcase */
        .hospital-tab-section {
          padding: 55px 0;
          background: white;
          border-top: 1px solid #E2E8F0;
          border-bottom: 1px solid #E2E8F0;
        }
        .hospital-tab-nav {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          background: #F1F5F9;
          padding: 5px;
          border-radius: 16px;
          border: 1px solid #E2E8F0;
          width: fit-content;
          max-width: 100%;
        }
        .hospital-tab-btn {
          padding: 9px 16px;
          border-radius: 12px;
          border: none;
          background: transparent;
          color: #475569;
          font-weight: 600;
          font-size: 13.5px;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 7px;
          transition: background-color 0.2s ease, color 0.2s ease;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .hospital-tab-btn.active {
          background: #00B875;
          color: white;
          font-weight: 700;
          box-shadow: 0 4px 12px rgba(0, 184, 117, 0.25);
        }
        .hospital-tab-nav::-webkit-scrollbar {
          display: none;
        }
        .hospital-tab-box {
          background: #F8FAFC;
          border-radius: 24px;
          border: 1px solid #E2E8F0;
          padding: clamp(20px, 3.5vw, 36px);
          overflow: hidden;
          -webkit-font-smoothing: antialiased;
        }
        @keyframes hospInfoSlideFromRight {
          from { opacity: 0; transform: translateX(16px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes hospInfoSlideFromLeft {
          from { opacity: 0; transform: translateX(-16px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .hospital-tab-anim.swipe-in-left {
          animation: hospInfoSlideFromRight 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .hospital-tab-anim.swipe-in-right {
          animation: hospInfoSlideFromLeft 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .hospital-tab-content-title {
          font-size: clamp(19px, 2.2vw, 24px);
          font-weight: 700;
          color: #0F172A;
          margin-bottom: 10px;
          line-height: 1.35;
        }
        .hospital-tab-content-desc {
          color: #475569;
          font-size: 14px;
          line-height: 1.6;
          margin-bottom: 18px;
        }
        .hospital-mockup-card {
          border-radius: 18px;
          padding: 22px 18px;
          color: white;
          box-shadow: 0 14px 30px rgba(0, 0, 0, 0.12);
        }

        /* Steps Section */
        .hospital-steps-section {
          padding: 56px 0 12px;
          -webkit-font-smoothing: antialiased;
        }
        .hospital-steps-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 12px;
          border-radius: 999px;
          background: #ECFDF5;
          border: 1px solid #A7F3D0;
          color: #047857;
          font-size: 12px;
          font-weight: 600;
          margin-bottom: 10px;
        }
        .hospital-steps-heading {
          font-size: clamp(20px, 2.6vw, 28px);
          font-weight: 700;
          color: #0F172A;
          margin: 0 0 8px;
          line-height: 1.3;
        }
        .hospital-steps-sub {
          color: #64748B;
          font-size: 14px;
          line-height: 1.55;
          max-width: 460px;
          margin: 0 auto;
        }
        .hospital-steps-grid {
          position: relative;
        }
        .hospital-step-card {
          position: relative;
          background: #FFFFFF;
          border-radius: 18px;
          padding: 22px 20px;
          border: 1px solid #E2E8F0;
          box-shadow: 0 4px 16px rgba(15, 23, 42, 0.035);
          height: 100%;
          display: flex;
          flex-direction: column;
          transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
        }
        .hospital-step-card:hover {
          transform: translateY(-3px);
          border-color: #A7F3D0;
          box-shadow: 0 12px 26px rgba(0, 184, 117, 0.09);
        }
        .hospital-step-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 14px;
        }
        .hospital-step-num {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          background: linear-gradient(135deg, #00B875 0%, #059669 100%);
          color: #FFFFFF;
          font-size: 17px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 6px 14px rgba(0, 184, 117, 0.24);
        }
        .hospital-step-pill {
          font-size: 11.5px;
          font-weight: 600;
          color: #047857;
          background: #ECFDF5;
          border: 1px solid #D1FAE5;
          padding: 3px 10px;
          border-radius: 999px;
        }
        .hospital-step-body {
          min-width: 0;
          flex: 1;
        }
        .hospital-step-title {
          font-size: 16px;
          font-weight: 700;
          color: #0F172A;
          margin: 0 0 6px;
          line-height: 1.35;
        }
        .hospital-step-desc {
          font-size: 13.5px;
          color: #64748B;
          line-height: 1.55;
          margin: 0;
        }
        @media (max-width: 768px) {
          .hospital-steps-heading {
            font-size: 20px !important;
          }
          .hospital-steps-sub {
            font-size: 13px !important;
          }
          .hospital-step-card {
            flex-direction: row !important;
            align-items: flex-start !important;
            gap: 14px !important;
            padding: 16px !important;
            border-radius: 16px !important;
          }
          .hospital-step-top {
            margin-bottom: 0 !important;
          }
          .hospital-step-pill {
            display: none !important;
          }
          .hospital-step-num {
            width: 38px !important;
            height: 38px !important;
            border-radius: 11px !important;
            font-size: 16px !important;
            margin-top: 1px;
          }
          .hospital-step-title {
            font-size: 15px !important;
            margin-bottom: 4px !important;
          }
          .hospital-step-desc {
            font-size: 12.8px !important;
            line-height: 1.5 !important;
          }
        }

        /* Security Section (Soft Mint Clean Card) */
        .hospital-security-section {
          padding: 48px 0;
          background: #F8FAFC;
        }
        .hospital-security-card {
          background: linear-gradient(135deg, #ECFDF5 0%, #F0FDF4 50%, #E6FFFA 100%);
          border: 1.5px solid #A7F3D0;
          border-radius: 22px;
          padding: clamp(20px, 3.5vw, 34px);
          box-shadow: 0 8px 24px rgba(0, 184, 117, 0.06);
        }
        .hospital-security-inner {
          display: flex;
          align-items: center;
          gap: 22px;
        }
        .hospital-lock-icon-box {
          width: 62px;
          height: 62px;
          border-radius: 18px;
          background: #FFFFFF;
          color: #00B875;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid #34D399;
          box-shadow: 0 6px 16px rgba(0, 184, 117, 0.12);
          flex-shrink: 0;
        }
        .hospital-security-title {
          font-size: clamp(18px, 2.2vw, 22px);
          font-weight: 950;
          margin-bottom: 8px;
          color: #064E3B;
        }
        .hospital-security-desc {
          color: #334155;
          font-size: 13.5px;
          line-height: 1.55;
          margin: 0 0 12px 0;
        }
        .hospital-security-badges {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .hospital-security-pill {
          background: #FFFFFF;
          border: 1px solid #A7F3D0;
          padding: 4px 12px;
          border-radius: 99px;
          font-size: 12px;
          font-weight: 750;
          color: #065F46;
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }

        /* Bottom CTA */
        .hospital-bottom-cta {
          padding: 70px 0;
          background: linear-gradient(145deg, #022C22 0%, #064E3B 100%);
          color: white;
          text-align: center;
        }
        .hospital-bottom-cta-title {
          font-weight: 950 !important;
          font-size: clamp(22px, 3.2vw, 34px);
          margin-bottom: 10px;
          color: white;
        }
        .hospital-bottom-cta-desc {
          color: rgba(255, 255, 255, 0.85);
          font-size: 15px;
          max-width: 580px;
          margin: 0 auto 26px;
        }

        /* ── RESPONSIVE MOBILE TWEAKS (max-width: 768px) ── */
        @media (max-width: 768px) {
          .hospital-hero-section {
            padding: 20px 0 64px !important;
          }
          .hospital-hero-content {
            padding-top: 0 !important;
          }
          .hospital-hero-badge {
            font-size: 11.5px !important;
            padding: 4px 12px !important;
            margin-bottom: 10px !important;
          }
          .hospital-hero-title {
            font-size: 22px !important;
            line-height: 1.32 !important;
            margin-bottom: 10px !important;
          }
          .hospital-hero-desc {
            font-size: 13px !important;
            line-height: 1.58 !important;
            margin-bottom: 18px !important;
          }
          .hospital-hero-actions {
            flex-direction: column !important;
            gap: 9px !important;
            margin-bottom: 16px !important;
          }
          .hospital-hero-cta-btn,
          .hospital-hero-secondary-btn {
            width: 100% !important;
            padding: 11px 16px !important;
            font-size: 13.5px !important;
            justify-content: center !important;
          }
          .hospital-hero-trust-row {
            gap: 6px !important;
          }
          .hospital-hero-trust-pill {
            font-size: 11.2px !important;
            padding: 4px 10px !important;
          }
          .hospital-trust-bar {
            margin-top: -24px !important;
          }
          .hospital-trust-card {
            display: grid !important;
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 8px !important;
            padding: 10px !important;
            border-radius: 16px !important;
          }
          .hospital-stat-item {
            padding: 10px 8px !important;
            background: #F8FAFC !important;
            border: 1px solid #F1F5F9 !important;
            border-radius: 12px !important;
            gap: 8px !important;
          }
          .hospital-stat-icon-wrap {
            width: 34px !important;
            height: 34px !important;
            border-radius: 9px !important;
          }
          .hospital-stat-val {
            font-size: 15.5px !important;
          }
          .hospital-stat-lbl {
            font-size: 10.5px !important;
            line-height: 1.25 !important;
          }
          .hospital-services-section {
            padding: 30px 0 !important;
          }
          .hospital-service-card {
            padding: 16px !important;
          }
          .hospital-tab-section {
            padding: 30px 0 !important;
          }
          .hospital-tab-nav {
            overflow-x: auto !important;
            justify-content: flex-start !important;
            scrollbar-width: none !important;
          }
          .hospital-tab-box {
            padding: 20px 16px !important;
            border-radius: 18px !important;
          }
          .hospital-tab-cta {
            width: 100% !important;
            justify-content: center !important;
            padding: 11px 18px !important;
          }
          .hospital-steps-section {
            padding: 30px 0 0 !important;
          }
          .hospital-security-section {
            padding: 26px 0 !important;
          }
          .hospital-security-card {
            padding: 18px 12px !important;
            text-align: center !important;
          }
          .hospital-security-inner {
            flex-direction: column !important;
            align-items: center !important;
            gap: 12px !important;
          }
          .hospital-security-badges {
            justify-content: center !important;
          }
          .hospital-bottom-cta {
            padding: 40px 0 85px !important;
          }
        }
      `}</style>

      {/* ── 1. HERO SECTION ── */}
      <section className="hospital-hero-section">
        <div className="hospital-hero-grid" />
        <div className="hospital-hero-glow-1" />
        <div className="hospital-hero-glow-2" />

        <BreadcrumbHUD
          variant="light"
          links={[
            { label: 'হোম', href: '/' },
            { label: 'হাসপাতাল পার্টনার' },
          ]}
        />

        <Container className="hospital-hero-content">
          <Row className="justify-content-center text-center">
            <Col lg={10} md={12}>
              <div className="hospital-hero-badge">
                <Sparkles size={14} color="#A7F3D0" />
                <span>হাসপাতাল ও ক্লিনিকের স্মার্ট ওপিডি পোর্টাল</span>
              </div>

              <h1 className="hospital-hero-title">
                হাসপাতালের ওপিডি ম্যানেজমেন্ট{' '}
                <br className="d-none d-sm-inline" />
                <span className="hospital-hero-title-accent">সম্পূর্ণ স্বয়ংক্রিয় ও পেপারলেস</span>
              </h1>

              <p className="hospital-hero-desc">
                ডাক্তার রোস্টার, লাউঞ্জে স্মার্ট টিভি কিউ ডিসপ্লে, ফ্রন্টডেস্ক ক্যাশ ট্র্যাকিং ও ডিজিটাল প্রোফাইল—সবকিছু একটি কেন্দ্রীয় পোর্টালে।
              </p>

              <div className="hospital-hero-actions">
                <Link to="/register/hospital" className="hospital-hero-cta-btn">
                  <Building2 size={17} />
                  <span>হাসপাতাল পার্টনার হোন (ফ্রি)</span>
                  <ArrowRight size={16} />
                </Link>

                <Link to="/login/hospital" className="hospital-hero-secondary-btn">
                  <Laptop size={16} />
                  <span>হাসপাতাল প্যানেল লগইন</span>
                </Link>
              </div>

              <div className="hospital-hero-trust-row">
                <span className="hospital-hero-trust-pill"><CheckCircle2 size={13} color="#A7F3D0" /> কোনো হার্ডওয়্যার খরচ নেই</span>
                <span className="hospital-hero-trust-pill"><CheckCircle2 size={13} color="#A7F3D0" /> মাল্টি-অপারেটর কাউন্টার</span>
                <span className="hospital-hero-trust-pill"><CheckCircle2 size={13} color="#A7F3D0" /> ২৪/৭ সাপোর্ট</span>
              </div>
            </Col>
          </Row>
        </Container>
        <HeroBottomWave fill="#F8FAFC" />
      </section>

      {/* ── 2. TRUST METRICS STRIP ── */}
      <Container className="hospital-trust-bar">
        <div className="hospital-trust-card">
          <div className="hospital-stat-item">
            <div className="hospital-stat-icon-wrap" style={{ background: '#F0FDF4', color: '#00B875' }}>
              <Building2 size={18} />
            </div>
            <div>
              <div className="hospital-stat-val">২৫০+</div>
              <div className="hospital-stat-lbl">হাসপাতাল ও ক্লিনিক</div>
            </div>
          </div>

          <div className="hospital-stat-item">
            <div className="hospital-stat-icon-wrap" style={{ background: '#EFF6FF', color: '#2563EB' }}>
              <Users size={18} />
            </div>
            <div>
              <div className="hospital-stat-val">১২,০০০+</div>
              <div className="hospital-stat-lbl">দৈনিক ওপিডি রোগী</div>
            </div>
          </div>

          <div className="hospital-stat-item">
            <div className="hospital-stat-icon-wrap" style={{ background: '#F5F3FF', color: '#7C3AED' }}>
              <Tv size={18} />
            </div>
            <div>
              <div className="hospital-stat-val">১,২০০+</div>
              <div className="hospital-stat-lbl">সক্রিয় লাউঞ্জ টিভি কিউ</div>
            </div>
          </div>

          <div className="hospital-stat-item">
            <div className="hospital-stat-icon-wrap" style={{ background: '#FEF3C7', color: '#D97706' }}>
              <Award size={18} />
            </div>
            <div>
              <div className="hospital-stat-val">৯৯.৯%</div>
              <div className="hospital-stat-lbl">আপটাইম নির্ভরযোগ্যতা</div>
            </div>
          </div>
        </div>
      </Container>

      {/* ── 3. CORE SERVICES GRID (Compact Bento Style) ── */}
      <section className="hospital-services-section">
        <Container>
          <div className="text-center mb-4">
            <h2 style={{ fontSize: 'clamp(22px, 2.8vw, 32px)', fontWeight: 950, color: '#0F172A', marginBottom: '8px' }}>
              হাসপাতালের জন্য আধুনিক সুবিধা
            </h2>
            <p style={{ color: '#64748B', fontSize: '14.5px', maxWidth: '520px', margin: '0 auto' }}>
              রোগীদের সন্তুষ্টি বৃদ্ধি ও হাসপাতালের ফ্রন্টডেস্ক অপারেশনের গতি বাড়াতে সেরা টুলস।
            </p>
          </div>

          <Row className="g-3">
            {hospitalServices.map((service) => (
              <Col lg={4} md={6} sm={12} key={service.id}>
                <div className="hospital-service-card">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                      <div className="hospital-service-icon-box" style={{ background: service.bg, color: service.color, border: `1px solid ${service.border}` }}>
                        {service.icon}
                      </div>
                      <span style={{ 
                        fontSize: '11px', 
                        fontWeight: 800, 
                        color: service.color, 
                        background: service.bg, 
                        padding: '3px 10px', 
                        borderRadius: '99px',
                        border: `1px solid ${service.border}`
                      }}>
                        {service.badge}
                      </span>
                    </div>

                    <h3 className="hospital-service-title">{service.title}</h3>
                    <p className="hospital-service-desc">{service.desc}</p>
                  </div>

                  <div className="hospital-service-tags">
                    {service.tags.map((tag, idx) => (
                      <span key={idx} className="hospital-service-tag-pill">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </Col>
            ))}
          </Row>
        </Container>
      </section>

      {/* ── 4. INTERACTIVE TAB SHOWCASE ── */}
      <section className="hospital-tab-section">
        <Container>
          <div className="text-center mb-3">
            <h2 style={{ fontSize: 'clamp(20px, 2.5vw, 28px)', fontWeight: 700, color: '#0F172A', marginBottom: '6px' }}>
              সিস্টেম কীভাবে কাজ করে?
            </h2>
            <p style={{ color: '#64748B', fontSize: '14px' }}>
              হাসপাতালের মূল ওপিডি মডিউলগুলো পরীক্ষা করে দেখুন।
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }} data-no-tab-swipe="true">
            <div ref={tabNavRef} className="hospital-tab-nav">
              <button
                type="button"
                ref={el => (tabBtnRefs.current['roster'] = el)}
                className={`hospital-tab-btn ${activeTab === 'roster' ? 'active' : ''}`}
                onClick={() => handleSelectTab('roster')}
              >
                <Users size={15} />
                <span>ওপিডি রোস্টার</span>
              </button>

              <button
                type="button"
                ref={el => (tabBtnRefs.current['display'] = el)}
                className={`hospital-tab-btn ${activeTab === 'display' ? 'active' : ''}`}
                onClick={() => handleSelectTab('display')}
              >
                <Tv size={15} />
                <span>টিভি কিউ</span>
              </button>

              <button
                type="button"
                ref={el => (tabBtnRefs.current['frontdesk'] = el)}
                className={`hospital-tab-btn ${activeTab === 'frontdesk' ? 'active' : ''}`}
                onClick={() => handleSelectTab('frontdesk')}
              >
                <UserCheck size={15} />
                <span>ফ্রন্টডেস্ক</span>
              </button>

              <button
                type="button"
                ref={el => (tabBtnRefs.current['analytics'] = el)}
                className={`hospital-tab-btn ${activeTab === 'analytics' ? 'active' : ''}`}
                onClick={() => handleSelectTab('analytics')}
              >
                <TrendingUp size={15} />
                <span>অ্যানালিটিক্স</span>
              </button>
            </div>
          </div>

          <div className="hospital-tab-box" {...tabSwipeHandlers}>
            <Row
              key={activeTab}
              className={`align-items-center g-3 g-lg-4 ${tabAnimDir ? `hospital-tab-anim swipe-in-${tabAnimDir}` : ''}`}
            >
              <Col lg={7} md={12}>
                <span style={{ 
                  display: 'inline-flex',
                  alignItems: 'center',
                  color: tabShowcases[activeTab].badgeColor, 
                  background: `${tabShowcases[activeTab].badgeColor}14`,
                  border: `1px solid ${tabShowcases[activeTab].badgeColor}28`,
                  padding: '4px 11px',
                  borderRadius: '99px',
                  fontSize: '12px', 
                  fontWeight: 700,
                  marginBottom: '10px'
                }}>
                  {tabShowcases[activeTab].tag}
                </span>

                <h3 className="hospital-tab-content-title">
                  {tabShowcases[activeTab].title}
                </h3>

                <p className="hospital-tab-content-desc" style={{ marginBottom: '16px' }}>
                  {tabShowcases[activeTab].desc}
                </p>

                <div style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '14px',
                  padding: '12px 14px',
                  marginBottom: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '9px'
                }}>
                  {tabShowcases[activeTab].tags.map((tag, idx) => (
                    <div key={idx} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#334155',
                      lineHeight: 1.4
                    }}>
                      <span style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        background: `${tabShowcases[activeTab].badgeColor}18`,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        <Check size={12} color={tabShowcases[activeTab].badgeColor} strokeWidth={2.8} />
                      </span>
                      <span>{tag}</span>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <Link
                    to="/register/hospital"
                    className="hospital-tab-cta"
                    style={{ 
                      background: tabShowcases[activeTab].badgeColor,
                      color: 'white',
                      padding: '10px 22px',
                      borderRadius: '11px',
                      fontWeight: 700,
                      fontSize: '14px',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      boxShadow: `0 6px 16px ${tabShowcases[activeTab].badgeColor}33`
                    }}
                  >
                    <span>যুক্ত হোন (ফ্রি)</span>
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </Col>

              <Col lg={5} md={12}>
                <div className="hospital-mockup-card" style={{ background: tabShowcases[activeTab].mockupBg, textAlign: 'center' }}>
                  <div style={{ fontSize: '12px', color: '#A7F3D0', fontWeight: 600, marginBottom: '4px' }}>
                    {tabShowcases[activeTab].mockupTitle}
                  </div>
                  <div style={{ fontSize: '14.5px', fontWeight: 700, marginBottom: '14px', color: '#FFFFFF', lineHeight: 1.4 }}>
                    {tabShowcases[activeTab].mockupSub}
                  </div>
                  <div style={{ background: 'rgba(0,0,0,0.24)', borderRadius: '12px', padding: '14px 12px', textAlign: 'center' }}>
                    <div style={{ fontSize: '19px', fontWeight: 700, color: '#38BDF8' }}>
                      {tabShowcases[activeTab].mockupValue}
                    </div>
                  </div>
                </div>
              </Col>
            </Row>
          </div>

          {/* Mobile Swipe Indicator Dots */}
          <div className="d-flex d-lg-none justify-content-center align-items-center gap-2 mt-3" data-no-tab-swipe="true">
            {tabKeys.map((key) => {
              const isActive = activeTab === key
              return (
                <button
                  key={key}
                  type="button"
                  aria-label={key}
                  onClick={() => handleSelectTab(key)}
                  style={{
                    width: isActive ? 22 : 7,
                    height: 7,
                    borderRadius: 99,
                    border: 'none',
                    padding: 0,
                    background: isActive ? '#00B875' : '#CBD5E1',
                    transition: 'width 0.22s ease, background-color 0.22s ease',
                    cursor: 'pointer'
                  }}
                />
              )
            })}
          </div>
        </Container>
      </section>

      {/* ── 5. HOW IT WORKS (3 SIMPLE STEPS) ── */}
      <section className="hospital-steps-section">
        <Container>
          <div className="text-center mb-4">
            <span className="hospital-steps-eyebrow">
              <Sparkles size={13} color="#059669" />
              <span>সহজ অনবোর্ডিং</span>
            </span>
            <h2 className="hospital-steps-heading">
              সহজ ৩টি ধাপে শুরু করুন
            </h2>
            <p className="hospital-steps-sub">
              দ্রুত হাসপাতালের আধুনিক ওপিডি ও কিউ বোর্ড চালু করুন।
            </p>
          </div>

          <Row className="g-3 hospital-steps-grid">
            {steps.map((st, idx) => (
              <Col lg={4} md={6} sm={12} key={idx}>
                <div className="hospital-step-card">
                  <div className="hospital-step-top">
                    <div className="hospital-step-num">{st.num}</div>
                    <span className="hospital-step-pill">ধাপ ০{st.num}</span>
                  </div>
                  <div className="hospital-step-body">
                    <h3 className="hospital-step-title">{st.title}</h3>
                    <p className="hospital-step-desc">{st.desc}</p>
                  </div>
                </div>
              </Col>
            ))}
          </Row>
        </Container>
      </section>

      {/* ── 6. DATA SECURITY (Soft Mint Clean Card) ── */}
      <section className="hospital-security-section">
        <Container>
          <div className="hospital-security-card">
            <div className="hospital-security-inner">
              <div className="hospital-lock-icon-box">
                <ShieldCheck size={32} strokeWidth={2.2} />
              </div>

              <div style={{ flex: 1 }}>
                <h3 className="hospital-security-title">
                  হাসপাতাল ও রোগীর তথ্যের আন্তর্জাতিক নিরাপত্তা
                </h3>
                <p className="hospital-security-desc">
                  আপনার হাসপাতালের আর্থিক কালেকশন ও মেডিকেল তথ্য আন্তর্জাতিক হেলথকেয়ার স্ট্যান্ডার্ড এবং ২৫৬-বিট এনক্রিপশনে সম্পূর্ণ সুরক্ষিত।
                </p>

                <div className="hospital-security-badges">
                  <span className="hospital-security-pill">
                    <CheckCircle2 size={13} color="#00B875" />
                    <span>২৫৬-বিট SSL</span>
                  </span>
                  <span className="hospital-security-pill">
                    <CheckCircle2 size={13} color="#00B875" />
                    <span>এনক্রিপ্টেড ক্লাউড</span>
                  </span>
                  <span className="hospital-security-pill">
                    <CheckCircle2 size={13} color="#00B875" />
                    <span>৯৯.৯% নিরবচ্ছিন্ন ব্যাকআপ</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* ── 6.5. DYNAMIC HOSPITAL SUBSCRIPTION PACKAGES ── */}
      <PublicPackagesSection
        entity="hospital"
        showEntityTabs={false}
        compactHeader={true}
        sectionId="hospital-packages"
      />

      {/* ── 7. BOTTOM CTA BANNER ── */}
      <section className="hospital-bottom-cta">
        <Container style={{ position: 'relative', zIndex: 2 }}>
          <h2 className="hospital-bottom-cta-title">
            আজই আপনার হাসপাতালকে যুক্ত করুন Doctor Booklet-এ
          </h2>
          <p className="hospital-bottom-cta-desc">
            মাত্র ২ মিনিটে পার্টনারশিপ শুরু করুন এবং ওপিডি রোগীব্যবস্থাপনায় নিয়ে আসুন সর্বোচ্চ সন্তুষ্টি।
          </p>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/register/hospital" className="hospital-hero-cta-btn">
              <Building2 size={17} />
              <span>বিনামূল্যে পার্টনার হোন</span>
              <ArrowRight size={16} />
            </Link>

            <Link to="/login/hospital" className="hospital-hero-secondary-btn">
              <Laptop size={16} />
              <span>লগইন করুন</span>
            </Link>
          </div>
        </Container>
      </section>

    </div>
  )
}
