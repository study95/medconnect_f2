import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { Container, Row, Col } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import HeroBottomWave from '../../components/common/HeroBottomWave'
import BreadcrumbHUD from '../../components/common/BreadcrumbHUD'
import PublicPackagesSection from '../../components/common/PublicPackagesSection'
import useTabSwipe from '../../hooks/useTabSwipe'
import { 
  Stethoscope, Calendar, Clock, Tv, FileText, Users, 
  ShieldCheck, ArrowRight, Sparkles, TrendingUp, CheckCircle2,
  Laptop, Activity, 
  Award, Database, Shield, Check, Plus, Minus
} from 'lucide-react'

export default function DoctorInfoPage() {
  const tabKeys = useMemo(() => ['chamber', 'display', 'prescription', 'records'], [])
  const [activeTab, setActiveTab] = useState('chamber')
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

  // 6 Core Doctor Benefits (Short, punchy & non-repetitive)
  const doctorServices = [
    {
      id: 'chamber',
      icon: <Calendar size={24} />,
      badge: 'চেম্বার কন্ট্রোল',
      title: 'মাল্টি-চেম্বার ও শিফট ম্যানেজমেন্ট',
      desc: 'একাধিক প্রাইভেট চেম্বার ও হাসপাতালের প্র্যাকটিস সময়সূচী একই ড্যাশবোর্ড থেকে নিয়ন্ত্রণ করুন।',
      tags: ['🕒 শিফট স্লট তৈরি', '👥 অ্যাসিস্ট্যান্ট এক্সেস'],
      color: '#00B875',
      bg: '#F0FDF4',
      border: '#DCFCE7'
    },
    {
      id: 'display',
      icon: <Tv size={24} />,
      badge: 'স্মার্ট কিউ',
      title: 'চেম্বার স্মার্ট টিভি ডিসপ্লে বোর্ড',
      desc: 'ওয়েটিং রুমে বাড়তি ডিভাইস ছাড়াই যেকোনো স্মার্ট টিভিতে লাইভ সিরিয়াল ও ডাক নম্বর প্রদর্শন করুন।',
      tags: ['📺 যেকোনো টিভিতে চলে', '🔔 এক ক্লিকে রোগী কল'],
      color: '#2563EB',
      bg: '#EFF6FF',
      border: '#DBEAFE'
    },
    {
      id: 'prescription',
      icon: <FileText size={24} />,
      badge: 'ই-প্রেসক্রিপশন',
      title: 'ডিজিটাল প্রেসক্রিপশন বিল্ডার',
      desc: '৫০,০০০+ ঔষধের ড্রপডাউন ডাটাবেজ সহ মাত্র ২ মিনিটে নির্ভুল ও ব্র্যান্ডেড প্রেসক্রিপশন দিন।',
      tags: ['💊 ড্রাগ ডাটাবেজ', '🖨️ নিজস্ব প্যাডে প্রিন্ট'],
      color: '#7C3AED',
      bg: '#F5F3FF',
      border: '#EDE9FE'
    },
    {
      id: 'records',
      icon: <Database size={24} />,
      badge: 'মেডিকেল ক্লাউড',
      title: 'রোগীর আজীবন হিস্ট্রি ও রিপোর্ট',
      desc: 'রোগীর বিগত প্রেসক্রিপশন ও টেস্ট রেজাল্ট এক ক্লিকেই চোখের সামনে পেয়ে যান।',
      tags: ['📁 অতীত ভিজিট রেকর্ড', '🔒 নিশ্ছিদ্র গোপনীয়তা'],
      color: '#0D9488',
      bg: '#F0FDFA',
      border: '#CCFBF1'
    },
    {
      id: 'growth',
      icon: <TrendingUp size={24} />,
      badge: 'ডিজিটাল উপস্থিতি',
      title: 'ভেরিফাইড প্রোফাইল ও রোগী বৃদ্ধি',
      desc: 'বিএমডিসি ভেরিফাইড প্রোফাইল ও লোকাল সার্চের মাধ্যমে নতুন রোগীদের কাছে সহজেই পৌঁছান।',
      tags: ['🩺 BMDC ভেরিফাইড', '⭐ পেশেন্ট রিভিউ'],
      color: '#D97706',
      bg: '#FFFBEB',
      border: '#FEF3C7'
    },
    {
      id: 'analytics',
      icon: <Activity size={24} />,
      badge: 'অ্যানালিটিক্স',
      title: 'প্র্যাকটিস ও আয় ট্র্যাকার',
      desc: 'দৈনিক রোগী সংখ্যা ও ফি কালেকশনের স্বচ্ছ হিসাব এবং এক্সেল/পিডিএফ স্টেটমেন্ট ডাউনলোড।',
      tags: ['📊 ভিজিট ও ফি রিপোর্ট', '📑 ক্যাশ রিকনসিলিয়েশন'],
      color: '#E11D48',
      bg: '#FFF1F2',
      border: '#FFE4E6'
    }
  ]

  // Interactive Tab Showcase Data (Concise)
  const tabShowcases = {
    chamber: {
      tag: 'চেম্বার ম্যানেজমেন্ট',
      title: 'সব চেম্বারের শিডিউল এক নজরে',
      desc: 'হাসপাতালের কনসালটেন্সি বা নিজস্ব চেম্বারের সময়সূচী ও সর্বোচ্চ রোগী লিমিট নির্ধারণ করুন সহজে। প্রয়োজনে এক ক্লিকে ছুটি ঘোষণা ও এসএমএস দিন।',
      tags: ['মাল্টি-লোকেশন স্লট', 'সহকারী অপারেটর রোল', 'অটো এসএমএস নোটিফিকেশন'],
      badgeColor: '#00B875',
      mockupBg: '#064E3B',
      mockupTitle: 'চেম্বার ড্যাশবোর্ড',
      mockupSub: 'ধানমন্ডি চেম্বার (বিকাল ৫:০০ - রাত ৯:০০)',
      mockupValue: 'মোট রোগী: ২৫ জন'
    },
    display: {
      tag: 'স্মার্ট টিভি কিউ',
      title: 'ওয়েটিং রুমে ডিজিটাল শৃঙ্খলা',
      desc: 'রোগী ডাকার সাথে সাথে স্মার্ট টিভি পর্দায় শব্দ সহ সিরিয়াল নম্বর ভেসে উঠবে। দরজায় বারবার নক করার ঝামেলা চিরতরে বন্ধ।',
      tags: ['কোনো অ্যাপ ইন্সটল ছাড়াই টিভিতে চলে', 'ভয়েস ও অডিও কল অ্যালার্ট', 'মোবাইলেও লাইভ কিউ'],
      badgeColor: '#2563EB',
      mockupBg: '#1E3A8A',
      mockupTitle: 'টিভি ডিসপ্লে বোর্ড',
      mockupSub: 'পরবর্তী রোগী কল: #১২',
      mockupValue: 'বর্তমান রোগী: #১১'
    },
    prescription: {
      tag: 'ডিজিটাল প্রেসক্রিপশন',
      title: 'প্রেসক্রিপশন লিখুন দ্বিগুণ গতিতে',
      desc: '৫০ হাজার দেশি-বিদেশি ওষুধের তালিকা ড্রপডাউনে থাকায় দ্রুত সিলেক্ট করা যায় এবং রোগীর হোয়াটসঅ্যাপে ইনস্ট্যান্ট কপি পাঠানো যায়।',
      tags: ['অফিসিয়াল লেটারহেড প্রিন্ট', 'কমন ডোজ টেমপ্লেট', 'রোগীর ফোনে এসএমএস কপি'],
      badgeColor: '#7C3AED',
      mockupBg: '#4C1D95',
      mockupTitle: 'স্মার্ট ই-প্রেসক্রিপশন',
      mockupSub: 'Rx বিল্ডার সক্রিয়',
      mockupValue: '২ মিনিটে প্রস্তুত'
    },
    records: {
      tag: 'পেশেন্ট হিস্ট্রি',
      title: 'রোগীর ফাইল আর হারাবে না',
      desc: 'রোগীর ফোন নম্বর দিলেই বিগত ভিজিটের ঔষধ তালিকা ও টেস্ট রিপোর্ট চোখের সামনে চলে আসবে। ডায়াগনোসিস হবে আরও দ্রুত।',
      tags: ['ফোন নম্বরে সার্চ', 'পুরোনো রিপোর্ট ভিউ', 'আন্তর্জাতিক ডেটা সিকিউরিটি'],
      badgeColor: '#0D9488',
      mockupBg: '#134E4A',
      mockupTitle: 'পেশেন্ট ক্লাউড ভল্ট',
      mockupSub: 'সম্পূর্ণ পূর্ব ইতিহাস সংরক্ষিত',
      mockupValue: '২৫৬-বিট এনক্রিপ্ট'
    }
  }

  // 3 Simple Steps
  const steps = [
    {
      num: '১',
      title: 'ফ্রি রেজিস্ট্রেশন করুন',
      desc: 'আপনার মোবাইল নম্বর ও সাধারণ তথ্য দিয়ে অ্যাকাউন্ট খুলুন।'
    },
    {
      num: '২',
      title: 'ডিগ্রি ও চেম্বার যুক্ত করুন',
      desc: 'BMDC নম্বর, ডিগ্রিসমূহ ও চেম্বারের সময়সূচী নির্ধারণ করুন।'
    },
    {
      num: '৩',
      title: 'ভেরিফিকেশন ও রোগী গ্রহণ',
      desc: 'দ্রুত ভেরিফিকেশনের পর রোগীরা সরাসরি সিরিয়াল বুক করা শুরু করবে।'
    }
  ]

  return (
    <div className="page-wrapper doctor-info-page" style={{ background: '#F8FAFC', minHeight: '100vh', overflowX: 'hidden', fontFamily: "'Hind Siliguri', 'Inter', sans-serif" }}>
      
      {/* ── RESPONSIVE COMPACT STYLING ── */}
      <style>{`
        .doctor-hero-section {
          position: relative;
          background: linear-gradient(135deg, #009B63 0%, #059669 52%, #0D9488 100%);
          padding: 0 0 92px;
          color: #FFFFFF;
          overflow: hidden;
          -webkit-font-smoothing: antialiased;
        }
        .doctor-hero-grid {
          position: absolute;
          inset: 0;
          background-image: radial-gradient(rgba(255, 255, 255, 0.17) 1.2px, transparent 1.2px);
          background-size: 26px 26px;
          mask-image: radial-gradient(ellipse 84% 70% at 50% 35%, #000 35%, transparent 95%);
          -webkit-mask-image: radial-gradient(ellipse 84% 70% at 50% 35%, #000 35%, transparent 95%);
          pointer-events: none;
        }
        .doctor-hero-glow-1 {
          position: absolute;
          top: -100px;
          left: -70px;
          width: 360px;
          height: 360px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(167, 243, 208, 0.28) 0%, transparent 68%);
          pointer-events: none;
        }
        .doctor-hero-glow-2 {
          position: absolute;
          bottom: -110px;
          right: -60px;
          width: 380px;
          height: 380px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, transparent 68%);
          pointer-events: none;
        }
        .doctor-hero-content {
          padding-top: 14px;
          position: relative;
          z-index: 2;
        }
        .doctor-hero-badge {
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
        .doctor-hero-title {
          font-size: clamp(23px, 3.6vw, 42px);
          font-weight: 700;
          line-height: 1.28;
          margin: 0 auto 12px;
          max-width: 780px;
          letter-spacing: -0.01em;
          color: #FFFFFF !important;
        }
        .doctor-hero-title-accent {
          color: #FEF08A;
          display: inline;
        }
        .doctor-hero-desc {
          font-size: clamp(13.5px, 1.4vw, 16px);
          line-height: 1.65;
          color: rgba(236, 253, 245, 0.94);
          max-width: 630px;
          margin: 0 auto 24px;
          font-weight: 400;
        }
        .doctor-hero-actions {
          display: flex;
          gap: 12px;
          justify-content: center;
          align-items: center;
          flex-wrap: wrap;
          margin-bottom: 22px;
        }
        .doctor-hero-cta-btn {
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
        .doctor-hero-cta-btn:hover {
          background: #ECFDF5;
          color: #065F46;
          transform: translateY(-2px);
          box-shadow: 0 14px 28px rgba(2, 44, 34, 0.26);
        }
        .doctor-hero-secondary-btn {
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
        .doctor-hero-secondary-btn:hover {
          background: rgba(255, 255, 255, 0.22);
          border-color: rgba(255, 255, 255, 0.55);
          color: #FFFFFF;
          transform: translateY(-2px);
        }
        .doctor-hero-trust-row {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .doctor-hero-trust-pill {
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
        .doctor-trust-bar {
          margin-top: -30px;
          position: relative;
          z-index: 10;
        }
        .doctor-trust-card {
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
        .doctor-stat-item {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .doctor-stat-icon-wrap {
          width: 40px;
          height: 40px;
          border-radius: 11px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .doctor-stat-val {
          font-size: 19px;
          font-weight: 700;
          color: #0F172A;
          line-height: 1.15;
        }
        .doctor-stat-lbl {
          font-size: 12px;
          color: #64748B;
          font-weight: 600;
        }

        /* Service Cards (Compact Bento) */
        .doctor-services-section {
          padding: 60px 0 50px;
        }
        .doctor-service-card {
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
        .doctor-service-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 28px rgba(0, 184, 117, 0.1);
          border-color: #A7F3D0;
        }
        .doctor-service-icon-box {
          width: 46px;
          height: 46px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .doctor-service-title {
          font-size: 17px;
          font-weight: 850;
          color: #0F172A;
          margin-bottom: 8px;
          line-height: 1.3;
        }
        .doctor-service-desc {
          font-size: 13.5px;
          color: #64748B;
          line-height: 1.55;
          margin-bottom: 14px;
        }
        .doctor-service-tags {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        .doctor-service-tag-pill {
          font-size: 11.5px;
          font-weight: 750;
          padding: 4px 10px;
          border-radius: 99px;
          background: #F8FAFC;
          color: #475569;
          border: 1px solid #E2E8F0;
        }

        /* Tabs Showcase */
        .doctor-tab-section {
          padding: 55px 0;
          background: white;
          border-top: 1px solid #E2E8F0;
          border-bottom: 1px solid #E2E8F0;
        }
        .doctor-tab-nav {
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
        .doctor-tab-btn {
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
        .doctor-tab-btn.active {
          background: #00B875;
          color: white;
          font-weight: 700;
          box-shadow: 0 4px 12px rgba(0, 184, 117, 0.25);
        }
        .doctor-tab-nav::-webkit-scrollbar {
          display: none;
        }
        .doctor-tab-box {
          background: #F8FAFC;
          border-radius: 24px;
          border: 1px solid #E2E8F0;
          padding: clamp(20px, 3.5vw, 36px);
          overflow: hidden;
          -webkit-font-smoothing: antialiased;
        }
        @keyframes docInfoSlideFromRight {
          from { opacity: 0; transform: translateX(16px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes docInfoSlideFromLeft {
          from { opacity: 0; transform: translateX(-16px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .doctor-tab-anim.swipe-in-left {
          animation: docInfoSlideFromRight 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .doctor-tab-anim.swipe-in-right {
          animation: docInfoSlideFromLeft 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .doctor-tab-content-title {
          font-size: clamp(19px, 2.2vw, 24px);
          font-weight: 700;
          color: #0F172A;
          margin-bottom: 10px;
          line-height: 1.35;
        }
        .doctor-tab-content-desc {
          color: #475569;
          font-size: 14px;
          line-height: 1.6;
          margin-bottom: 18px;
        }
        .doctor-mockup-card {
          border-radius: 18px;
          padding: 22px 18px;
          color: white;
          box-shadow: 0 14px 30px rgba(0, 0, 0, 0.12);
        }

        /* Steps Section */
        .doctor-steps-section {
          padding: 56px 0 12px;
          -webkit-font-smoothing: antialiased;
        }
        .doctor-steps-eyebrow {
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
        .doctor-steps-heading {
          font-size: clamp(20px, 2.6vw, 28px);
          font-weight: 700;
          color: #0F172A;
          margin: 0 0 8px;
          line-height: 1.3;
        }
        .doctor-steps-sub {
          color: #64748B;
          font-size: 14px;
          line-height: 1.55;
          max-width: 460px;
          margin: 0 auto;
        }
        .doctor-steps-grid {
          position: relative;
        }
        .doctor-step-card {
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
        .doctor-step-card:hover {
          transform: translateY(-3px);
          border-color: #A7F3D0;
          box-shadow: 0 12px 26px rgba(0, 184, 117, 0.09);
        }
        .doctor-step-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 14px;
        }
        .doctor-step-num {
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
        .doctor-step-pill {
          font-size: 11.5px;
          font-weight: 600;
          color: #047857;
          background: #ECFDF5;
          border: 1px solid #D1FAE5;
          padding: 3px 10px;
          border-radius: 999px;
        }
        .doctor-step-body {
          min-width: 0;
          flex: 1;
        }
        .doctor-step-title {
          font-size: 16px;
          font-weight: 700;
          color: #0F172A;
          margin: 0 0 6px;
          line-height: 1.35;
        }
        .doctor-step-desc {
          font-size: 13.5px;
          color: #64748B;
          line-height: 1.55;
          margin: 0;
        }
        @media (max-width: 768px) {
          .doctor-steps-heading {
            font-size: 20px !important;
          }
          .doctor-steps-sub {
            font-size: 13px !important;
          }
          .doctor-step-card {
            flex-direction: row !important;
            align-items: flex-start !important;
            gap: 14px !important;
            padding: 16px !important;
            border-radius: 16px !important;
          }
          .doctor-step-top {
            margin-bottom: 0 !important;
          }
          .doctor-step-pill {
            display: none !important;
          }
          .doctor-step-num {
            width: 38px !important;
            height: 38px !important;
            border-radius: 11px !important;
            font-size: 16px !important;
            margin-top: 1px;
          }
          .doctor-step-title {
            font-size: 15px !important;
            margin-bottom: 4px !important;
          }
          .doctor-step-desc {
            font-size: 12.8px !important;
            line-height: 1.5 !important;
          }
        }

        /* Security Section (Soft Mint Clean Card) */
        .doctor-security-section {
          padding: 48px 0;
          background: #F8FAFC;
        }
        .doctor-security-card {
          background: linear-gradient(135deg, #ECFDF5 0%, #F0FDF4 50%, #E6FFFA 100%);
          border: 1.5px solid #A7F3D0;
          border-radius: 22px;
          padding: clamp(20px, 3.5vw, 34px);
          box-shadow: 0 8px 24px rgba(0, 184, 117, 0.06);
        }
        .doctor-security-inner {
          display: flex;
          align-items: center;
          gap: 22px;
        }
        .doctor-lock-icon-box {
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
        .doctor-security-title {
          font-size: clamp(18px, 2.2vw, 22px);
          font-weight: 950;
          margin-bottom: 8px;
          color: #064E3B;
        }
        .doctor-security-desc {
          color: #334155;
          font-size: 13.5px;
          line-height: 1.55;
          margin: 0 0 12px 0;
        }
        .doctor-security-badges {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .doctor-security-pill {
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
        .doctor-bottom-cta {
          padding: 70px 0;
          background: linear-gradient(145deg, #022C22 0%, #064E3B 100%);
          color: white;
          text-align: center;
        }
        .doctor-bottom-cta-title {
          font-weight: 950 !important;
          font-size: clamp(22px, 3.2vw, 34px);
          margin-bottom: 10px;
          color: white;
        }
        .doctor-bottom-cta-desc {
          color: rgba(255, 255, 255, 0.85);
          font-size: 15px;
          max-width: 580px;
          margin: 0 auto 26px;
        }

        /* ── RESPONSIVE MOBILE TWEAKS (max-width: 768px) ── */
        @media (max-width: 768px) {
          .doctor-hero-section {
            padding: 20px 0 64px !important;
          }
          .doctor-hero-content {
            padding-top: 0 !important;
          }
          .doctor-hero-badge {
            font-size: 11.5px !important;
            padding: 4px 12px !important;
            margin-bottom: 10px !important;
          }
          .doctor-hero-title {
            font-size: 22px !important;
            line-height: 1.32 !important;
            margin-bottom: 10px !important;
          }
          .doctor-hero-desc {
            font-size: 13px !important;
            line-height: 1.58 !important;
            margin-bottom: 18px !important;
          }
          .doctor-hero-actions {
            flex-direction: column !important;
            gap: 9px !important;
            margin-bottom: 16px !important;
          }
          .doctor-hero-cta-btn,
          .doctor-hero-secondary-btn {
            width: 100% !important;
            padding: 11px 16px !important;
            font-size: 13.5px !important;
            justify-content: center !important;
          }
          .doctor-hero-trust-row {
            gap: 6px !important;
          }
          .doctor-hero-trust-pill {
            font-size: 11.2px !important;
            padding: 4px 10px !important;
          }
          .doctor-trust-bar {
            margin-top: -24px !important;
          }
          .doctor-trust-card {
            display: grid !important;
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 8px !important;
            padding: 10px !important;
            border-radius: 16px !important;
          }
          .doctor-stat-item {
            padding: 10px 8px !important;
            background: #F8FAFC !important;
            border: 1px solid #F1F5F9 !important;
            border-radius: 12px !important;
            gap: 8px !important;
          }
          .doctor-stat-icon-wrap {
            width: 34px !important;
            height: 34px !important;
            border-radius: 9px !important;
          }
          .doctor-stat-val {
            font-size: 15.5px !important;
          }
          .doctor-stat-lbl {
            font-size: 10.5px !important;
            line-height: 1.25 !important;
          }
          .doctor-services-section {
            padding: 30px 0 !important;
          }
          .doctor-service-card {
            padding: 16px !important;
          }
          .doctor-tab-section {
            padding: 30px 0 !important;
          }
          .doctor-tab-nav {
            overflow-x: auto !important;
            justify-content: flex-start !important;
            scrollbar-width: none !important;
          }
          .doctor-tab-box {
            padding: 20px 16px !important;
            border-radius: 18px !important;
          }
          .doctor-tab-cta {
            width: 100% !important;
            justify-content: center !important;
            padding: 11px 18px !important;
          }
          .doctor-steps-section {
            padding: 30px 0 0 !important;
          }
          .doctor-security-section {
            padding: 26px 0 !important;
          }
          .doctor-security-card {
            padding: 18px 12px !important;
            text-align: center !important;
          }
          .doctor-security-inner {
            flex-direction: column !important;
            align-items: center !important;
            gap: 12px !important;
          }
          .doctor-security-badges {
            justify-content: center !important;
          }
          .doctor-bottom-cta {
            padding: 40px 0 85px !important;
          }
        }
      `}</style>

      {/* ── 1. HERO SECTION ── */}
      <section className="doctor-hero-section">
        <div className="doctor-hero-grid" />
        <div className="doctor-hero-glow-1" />
        <div className="doctor-hero-glow-2" />

        <BreadcrumbHUD
          variant="light"
          links={[
            { label: 'হোম', href: '/' },
            { label: 'ডাক্তার পোর্টাল' },
          ]}
        />

        <Container className="doctor-hero-content">
          <Row className="justify-content-center text-center">
            <Col lg={10} md={12}>
              <div className="doctor-hero-badge">
                <Sparkles size={14} color="#A7F3D0" />
                <span>চিকিৎসকদের স্মার্ট ডিজিটাল পোর্টাল</span>
              </div>

              <h1 className="doctor-hero-title">
                আপনার চিকিৎসা প্র্যাকটিসকে নিন{' '}
                <br className="d-none d-sm-inline" />
                <span className="doctor-hero-title-accent">আধুনিক ডিজিটাল উচ্চতায়</span>
              </h1>

              <p className="doctor-hero-desc">
                লাইভ সিরিয়াল ডিসপ্লে, ড্রাগ ডাটাবেজসহ ই-প্রেসক্রিপশন এবং রোগীর সম্পূর্ণ হিস্ট্রি—সবকিছু এখন একটি ড্যাশবোর্ডে।
              </p>

              <div className="doctor-hero-actions">
                <Link to="/register/doctor" className="doctor-hero-cta-btn">
                  <Stethoscope size={17} />
                  <span>ডাক্তার হিসেবে যুক্ত হোন (ফ্রি)</span>
                  <ArrowRight size={16} />
                </Link>

                <Link to="/login/doctor" className="doctor-hero-secondary-btn">
                  <Laptop size={16} />
                  <span>ডাক্তার পোর্টাল লগইন</span>
                </Link>
              </div>

              <div className="doctor-hero-trust-row">
                <span className="doctor-hero-trust-pill"><CheckCircle2 size={13} color="#A7F3D0" /> কোনো সেটআপ ফি নেই</span>
                <span className="doctor-hero-trust-pill"><CheckCircle2 size={13} color="#A7F3D0" /> BMDC ভেরিফাইড প্রোফাইল</span>
                <span className="doctor-hero-trust-pill"><CheckCircle2 size={13} color="#A7F3D0" /> ২৪/৭ সাপোর্ট</span>
              </div>
            </Col>
          </Row>
        </Container>
        <HeroBottomWave fill="#F8FAFC" />
      </section>

      {/* ── 2. TRUST METRICS STRIP ── */}
      <Container className="doctor-trust-bar">
        <div className="doctor-trust-card">
          <div className="doctor-stat-item">
            <div className="doctor-stat-icon-wrap" style={{ background: '#F0FDF4', color: '#00B875' }}>
              <Stethoscope size={18} />
            </div>
            <div>
              <div className="doctor-stat-val">১,৫০০+</div>
              <div className="doctor-stat-lbl">রেজিস্টার্ড বিশেষজ্ঞ ডাক্তার</div>
            </div>
          </div>

          <div className="doctor-stat-item">
            <div className="doctor-stat-icon-wrap" style={{ background: '#EFF6FF', color: '#2563EB' }}>
              <Calendar size={18} />
            </div>
            <div>
              <div className="doctor-stat-val">২.৫ লাখ+</div>
              <div className="doctor-stat-lbl">সফল অ্যাপয়েন্টমেন্ট</div>
            </div>
          </div>

          <div className="doctor-stat-item">
            <div className="doctor-stat-icon-wrap" style={{ background: '#F5F3FF', color: '#7C3AED' }}>
              <Tv size={18} />
            </div>
            <div>
              <div className="doctor-stat-val">৯৮%</div>
              <div className="doctor-stat-lbl">চেম্বার কিউ নিয়ন্ত্রণ</div>
            </div>
          </div>

          <div className="doctor-stat-item">
            <div className="doctor-stat-icon-wrap" style={{ background: '#FEF3C7', color: '#D97706' }}>
              <Award size={18} />
            </div>
            <div>
              <div className="doctor-stat-val">২৪/৭</div>
              <div className="doctor-stat-lbl">ক্লিনিক্যাল সাপোর্ট</div>
            </div>
          </div>
        </div>
      </Container>

      {/* ── 3. CORE SERVICES GRID (Compact Bento Style) ── */}
      <section className="doctor-services-section">
        <Container>
          <div className="text-center mb-4">
            <h2 style={{ fontSize: 'clamp(22px, 2.8vw, 32px)', fontWeight: 950, color: '#0F172A', marginBottom: '8px' }}>
              ডাক্তারদের জন্য মূল সুবিধাসমূহ
            </h2>
            <p style={{ color: '#64748B', fontSize: '14.5px', maxWidth: '520px', margin: '0 auto' }}>
              প্র্যাকটিস ম্যানেজমেন্টকে সহজ ও গতিময় করতে আধুনিক ডিজিটাল ফিচারস।
            </p>
          </div>

          <Row className="g-3">
            {doctorServices.map((service) => (
              <Col lg={4} md={6} sm={12} key={service.id}>
                <div className="doctor-service-card">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                      <div className="doctor-service-icon-box" style={{ background: service.bg, color: service.color, border: `1px solid ${service.border}` }}>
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

                    <h3 className="doctor-service-title">{service.title}</h3>
                    <p className="doctor-service-desc">{service.desc}</p>
                  </div>

                  <div className="doctor-service-tags">
                    {service.tags.map((tag, idx) => (
                      <span key={idx} className="doctor-service-tag-pill">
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
      <section className="doctor-tab-section">
        <Container>
          <div className="text-center mb-3">
            <h2 style={{ fontSize: 'clamp(20px, 2.5vw, 28px)', fontWeight: 700, color: '#0F172A', marginBottom: '6px' }}>
              সিস্টেম কীভাবে কাজ করে?
            </h2>
            <p style={{ color: '#64748B', fontSize: '14px' }}>
              চেম্বারের মূল ফিচারগুলো এক ক্লিকে পরখ করে দেখুন।
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }} data-no-tab-swipe="true">
            <div ref={tabNavRef} className="doctor-tab-nav">
              <button
                type="button"
                ref={el => (tabBtnRefs.current['chamber'] = el)}
                className={`doctor-tab-btn ${activeTab === 'chamber' ? 'active' : ''}`}
                onClick={() => handleSelectTab('chamber')}
              >
                <Calendar size={15} />
                <span>চেম্বার কন্ট্রোল</span>
              </button>

              <button
                type="button"
                ref={el => (tabBtnRefs.current['display'] = el)}
                className={`doctor-tab-btn ${activeTab === 'display' ? 'active' : ''}`}
                onClick={() => handleSelectTab('display')}
              >
                <Tv size={15} />
                <span>টিভি ডিসপ্লে</span>
              </button>

              <button
                type="button"
                ref={el => (tabBtnRefs.current['prescription'] = el)}
                className={`doctor-tab-btn ${activeTab === 'prescription' ? 'active' : ''}`}
                onClick={() => handleSelectTab('prescription')}
              >
                <FileText size={15} />
                <span>ই-প্রেসক্রিপশন</span>
              </button>

              <button
                type="button"
                ref={el => (tabBtnRefs.current['records'] = el)}
                className={`doctor-tab-btn ${activeTab === 'records' ? 'active' : ''}`}
                onClick={() => handleSelectTab('records')}
              >
                <Database size={15} />
                <span>পেশেন্ট রেকর্ড</span>
              </button>
            </div>
          </div>

          <div className="doctor-tab-box" {...tabSwipeHandlers}>
            <Row
              key={activeTab}
              className={`align-items-center g-3 g-lg-4 ${tabAnimDir ? `doctor-tab-anim swipe-in-${tabAnimDir}` : ''}`}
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

                <h3 className="doctor-tab-content-title">
                  {tabShowcases[activeTab].title}
                </h3>

                <p className="doctor-tab-content-desc" style={{ marginBottom: '16px' }}>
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
                    to="/register/doctor"
                    className="doctor-tab-cta"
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
                <div className="doctor-mockup-card" style={{ background: tabShowcases[activeTab].mockupBg, textAlign: 'center' }}>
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
      <section className="doctor-steps-section">
        <Container>
          <div className="text-center mb-4">
            <span className="doctor-steps-eyebrow">
              <Sparkles size={13} color="#059669" />
              <span>দ্রুত সেটআপ</span>
            </span>
            <h2 className="doctor-steps-heading">
              সহজ ৩টি ধাপে শুরু করুন
            </h2>
            <p className="doctor-steps-sub">
              মাত্র ২ মিনিটেই আপনার ডিজিটাল প্র্যাকটিস চালু করুন।
            </p>
          </div>

          <Row className="g-3 doctor-steps-grid">
            {steps.map((st, idx) => (
              <Col lg={4} md={6} sm={12} key={idx}>
                <div className="doctor-step-card">
                  <div className="doctor-step-top">
                    <div className="doctor-step-num">{st.num}</div>
                    <span className="doctor-step-pill">ধাপ ০{st.num}</span>
                  </div>
                  <div className="doctor-step-body">
                    <h3 className="doctor-step-title">{st.title}</h3>
                    <p className="doctor-step-desc">{st.desc}</p>
                  </div>
                </div>
              </Col>
            ))}
          </Row>
        </Container>
      </section>

      {/* ── 6. DATA SECURITY (Soft Mint Clean Card) ── */}
      <section className="doctor-security-section">
        <Container>
          <div className="doctor-security-card">
            <div className="doctor-security-inner">
              <div className="doctor-lock-icon-box">
                <ShieldCheck size={32} strokeWidth={2.2} />
              </div>

              <div style={{ flex: 1 }}>
                <h3 className="doctor-security-title">
                  চিকিৎসকের প্রেসক্রিপশন ও তথ্যের পূর্ণ নিরাপত্তা
                </h3>
                <p className="doctor-security-desc">
                  আপনার প্রেসক্রিপশন ও ক্লিনিক্যাল তথ্য আন্তর্জাতিক ডেটা স্ট্যান্ডার্ড এবং ২৫৬-বিট এসএসএল এনক্রিপশনে সুরক্ষিত। চিকিৎসকের অনুমতি ছাড়া তথ্য অপ্রাপ্য।
                </p>

                <div className="doctor-security-badges">
                  <span className="doctor-security-pill">
                    <CheckCircle2 size={13} color="#00B875" />
                    <span>২৫৬-বিট SSL</span>
                  </span>
                  <span className="doctor-security-pill">
                    <CheckCircle2 size={13} color="#00B875" />
                    <span>আন্তর্জাতিক ডেটা প্রটোকল</span>
                  </span>
                  <span className="doctor-security-pill">
                    <CheckCircle2 size={13} color="#00B875" />
                    <span>১০০% এনক্রিপ্টেড ব্যাকআপ</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* ── 6.5. DYNAMIC DOCTOR SUBSCRIPTION PACKAGES ── */}
      <PublicPackagesSection
        entity="doctor"
        showEntityTabs={false}
        compactHeader={true}
        sectionId="doctor-packages"
      />

      {/* ── 7. BOTTOM CTA BANNER ── */}
      <section className="doctor-bottom-cta">
        <Container style={{ position: 'relative', zIndex: 2 }}>
          <h2 className="doctor-bottom-cta-title">
            আজই যুক্ত হোন Doctor Booklet চিকিৎসক পরিবারে
          </h2>
          <p className="doctor-bottom-cta-desc">
            মাত্র ২ মিনিটে বিনামূল্যে আপনার প্রোফাইল তৈরি করুন এবং চেম্বার প্র্যাকটিসে আনুন আধুনিক ডিজিটাল গতি।
          </p>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/register/doctor" className="doctor-hero-cta-btn">
              <Stethoscope size={17} />
              <span>বিনামূল্যে রেজিস্টার করুন</span>
              <ArrowRight size={16} />
            </Link>

            <Link to="/login/doctor" className="doctor-hero-secondary-btn">
              <Laptop size={16} />
              <span>লগইন করুন</span>
            </Link>
          </div>
        </Container>
      </section>

    </div>
  )
}
