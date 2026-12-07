import React, { useState, useEffect } from 'react'
import { Container, Row, Col } from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'
import {
  Briefcase,
  ArrowRight,
  Search,
  Award,
  Wallet,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  Users,
  Stethoscope,
  Building2,
  Repeat,
  QrCode,
  Clock,
  Sparkles,
  FileCheck2,
  Smartphone,
  UserCheck,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Calculator,
  LogIn,
} from 'lucide-react'
import BreadcrumbHUD from '../../components/common/BreadcrumbHUD'
import HeroBottomWave from '../../components/common/HeroBottomWave'
import agentRecruitmentApi from '../../api/agentRecruitmentApi'

const CAREER_STYLES = `
  .cr-hero-section {
    position: relative;
    overflow: hidden;
    background: linear-gradient(135deg, #009B63 0%, #059669 52%, #0D9488 100%);
    padding: 36px 0 96px;
    color: #FFFFFF;
  }
  .cr-hero-section::before {
    content: '';
    position: absolute;
    inset: 0;
    background:
      radial-gradient(circle at 82% 22%, rgba(167, 243, 208, 0.28) 0%, transparent 55%),
      radial-gradient(circle at 10% 85%, rgba(56, 189, 248, 0.20) 0%, transparent 45%);
    pointer-events: none;
  }
  .cr-hero-grid-pattern {
    position: absolute;
    inset: 0;
    background-image: radial-gradient(rgba(255, 255, 255, 0.22) 1.25px, transparent 1.25px);
    background-size: 28px 28px;
    mask-image: radial-gradient(ellipse 82% 68% at 50% 35%, #000 35%, transparent 95%);
    -webkit-mask-image: radial-gradient(ellipse 82% 68% at 50% 35%, #000 35%, transparent 95%);
    pointer-events: none;
  }
  .cr-hero-badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: rgba(255, 255, 255, 0.14);
    color: #DCFCE7;
    font-size: 12px;
    font-weight: 800;
    padding: 6px 16px;
    border-radius: 99px;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    margin-bottom: 16px;
    border: 1px solid rgba(255, 255, 255, 0.22);
    backdrop-filter: blur(10px);
  }
  .cr-hero-title {
    font-size: clamp(27px, 4.4vw, 44px);
    font-weight: 900;
    color: #FFFFFF;
    letter-spacing: -0.5px;
    line-height: 1.22;
    margin-bottom: 14px;
  }
  .cr-hero-desc {
    font-size: clamp(14.5px, 1.7vw, 16.5px);
    color: rgba(255, 255, 255, 0.9);
    line-height: 1.7;
    max-width: 690px;
    margin: 0 auto 24px;
  }
  .cr-stat-card {
    background: rgba(255, 255, 255, 0.12);
    border: 1px solid rgba(255, 255, 255, 0.22);
    backdrop-filter: blur(14px);
    border-radius: 16px;
    padding: 18px 14px;
    text-align: center;
    transition: all 0.28s cubic-bezier(0.4, 0, 0.2, 1);
    height: 100%;
  }
  .cr-stat-card:hover {
    background: rgba(255, 255, 255, 0.18);
    transform: translateY(-3px);
    box-shadow: 0 12px 28px rgba(0, 0, 0, 0.2);
    border-color: rgba(255, 255, 255, 0.36);
  }
  .cr-stat-num {
    font-size: clamp(22px, 3vw, 30px);
    font-weight: 900;
    color: #FFFFFF;
    line-height: 1.15;
    margin-bottom: 4px;
  }
  .cr-stat-label {
    font-size: 11.5px;
    font-weight: 700;
    color: rgba(255, 255, 255, 0.88);
    letter-spacing: 0.03em;
  }
  .cr-section-badge {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    background: #F0FDF4;
    color: #00875A;
    font-size: 11.5px;
    font-weight: 800;
    padding: 5px 14px;
    border-radius: 99px;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    margin-bottom: 10px;
    border: 1px solid #DCFCE7;
  }
  .cr-section-badge .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #00B875;
  }
  .cr-section-heading {
    font-size: clamp(22px, 3vw, 31px);
    font-weight: 900;
    color: var(--mc-text, #0F172A);
    letter-spacing: -0.4px;
    line-height: 1.25;
    margin-bottom: 10px;
  }
  .cr-surface-card {
    background: var(--mc-white, #FFFFFF);
    border: 1.5px solid var(--mc-border, #E2E8F0);
    border-radius: 20px;
    padding: 30px 26px;
    box-shadow: 0 6px 24px rgba(15, 23, 42, 0.04);
    height: 100%;
    transition: all 0.28s ease;
  }
  .cr-feature-card {
    background: var(--mc-white, #FFFFFF);
    border: 1.5px solid var(--mc-border, #E2E8F0);
    border-radius: 18px;
    padding: 24px 20px;
    height: 100%;
    box-shadow: 0 3px 14px rgba(15, 23, 42, 0.03);
    transition: all 0.28s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .cr-feature-card:hover {
    transform: translateY(-4px);
    border-color: #00B875;
    box-shadow: 0 12px 26px rgba(0, 184, 117, 0.11);
  }
  .cr-dual-card {
    background: var(--mc-white, #FFFFFF);
    border: 1.5px solid var(--mc-border, #E2E8F0);
    border-radius: 20px;
    padding: 28px 26px;
    height: 100%;
    box-shadow: 0 6px 24px rgba(15, 23, 42, 0.04);
    transition: all 0.28s ease;
  }
  .cr-dual-card.emerald { border-top: 5px solid #00B875; }
  .cr-dual-card.sky { border-top: 5px solid #0284C7; }
  .cr-dual-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 14px 30px rgba(15, 23, 42, 0.08);
  }
  .cr-step-card {
    background: var(--mc-white, #FFFFFF);
    border: 1.5px solid var(--mc-border, #E2E8F0);
    border-radius: 18px;
    padding: 26px 20px;
    height: 100%;
    position: relative;
    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.03);
    transition: all 0.28s ease;
  }
  .cr-step-card:hover {
    transform: translateY(-4px);
    border-color: #00B875;
    box-shadow: 0 12px 26px rgba(0, 184, 117, 0.12);
  }
  .cr-step-num {
    font-size: 26px;
    font-weight: 900;
    color: #E2E8F0;
    position: absolute;
    top: 18px;
    right: 20px;
    line-height: 1;
  }
  .cr-step-card:hover .cr-step-num {
    color: #A7F3D0;
  }
  .cr-cta-box {
    background: linear-gradient(135deg, #012B1E 0%, #034D36 48%, #00875A 100%);
    border-radius: 24px;
    padding: 38px 34px;
    position: relative;
    overflow: hidden;
    box-shadow: 0 18px 42px rgba(0, 135, 90, 0.22);
    border: 1.5px solid rgba(255, 255, 255, 0.18);
    color: #FFFFFF;
  }
  .cr-btn-hero-primary {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 13px 26px;
    border-radius: 12px;
    background: #FFFFFF;
    color: #064E3B;
    font-weight: 900;
    font-size: 14.5px;
    text-decoration: none;
    border: none;
    cursor: pointer;
    box-shadow: 0 10px 26px rgba(0, 0, 0, 0.22);
    transition: all 0.22s ease;
  }
  .cr-btn-hero-primary:hover {
    background: #ECFDF5;
    color: #064E3B;
    transform: translateY(-2px);
    box-shadow: 0 14px 30px rgba(0, 0, 0, 0.28);
  }
  .cr-btn-hero-outline {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 13px 22px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.12);
    border: 1.5px solid rgba(255, 255, 255, 0.34);
    color: #FFFFFF;
    font-weight: 700;
    font-size: 14px;
    text-decoration: none;
    backdrop-filter: blur(8px);
    transition: all 0.22s ease;
  }
  .cr-btn-hero-outline:hover {
    background: rgba(255, 255, 255, 0.22);
    color: #FFFFFF;
    transform: translateY(-2px);
  }
  .cr-login-pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 7px 16px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.10);
    border: 1px solid rgba(167, 243, 208, 0.30);
    color: #ECFDF5;
    font-size: 12.5px;
    font-weight: 700;
    text-decoration: none;
    white-space: nowrap;
    backdrop-filter: blur(8px);
    transition: all 0.2s ease;
  }
  .cr-login-pill:hover {
    background: rgba(255, 255, 255, 0.20);
    border-color: rgba(167, 243, 208, 0.55);
    color: #FFFFFF;
    transform: translateY(-1px);
  }
  .cr-btn-row {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: nowrap;
  }
  .cr-btn-row.center {
    justify-content: center;
  }
  .cr-section-wrap {
    margin-top: 44px;
    margin-bottom: 44px;
  }
  .cr-section-mb {
    margin-bottom: 48px;
  }
  @media (max-width: 640px) {
    .cr-hero-section {
      padding: 20px 0 36px;
    }
    .cr-hero-badge {
      font-size: 10.5px;
      padding: 5px 12px;
      margin-bottom: 12px;
    }
    .cr-hero-desc {
      margin-bottom: 18px;
      line-height: 1.6;
    }
    .cr-btn-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      width: 100%;
    }
    .cr-btn-hero-primary,
    .cr-btn-hero-outline {
      width: 100%;
      justify-content: center;
      padding: 11px 10px;
      font-size: 12.5px;
      gap: 5px;
      border-radius: 10px;
      white-space: nowrap;
      text-align: center;
    }
    .cr-stat-card {
      padding: 13px 10px;
      border-radius: 13px;
    }
    .cr-stat-num {
      font-size: 19px;
    }
    .cr-stat-label {
      font-size: 10.5px;
    }
    .cr-login-pill {
      font-size: 11.5px;
      padding: 6px 13px;
      gap: 6px;
    }
    .cr-section-wrap {
      margin-top: 28px;
      margin-bottom: 28px;
    }
    .cr-section-mb {
      margin-bottom: 30px;
    }
    .cr-surface-card,
    .cr-dual-card {
      padding: 20px 16px;
      border-radius: 16px;
    }
    .cr-feature-card,
    .cr-step-card {
      padding: 18px 16px;
      border-radius: 15px;
    }
    .cr-cta-box {
      padding: 24px 16px;
      border-radius: 18px;
    }
  }
`

export default function CareerLandingPage() {
  const navigate = useNavigate()
  const [careerInfo, setCareerInfo] = useState(null)
  const [simDoctors, setSimDoctors] = useState(5)
  const [simHospitals, setSimHospitals] = useState(2)
  const [openFaq, setOpenFaq] = useState(0)

  useEffect(() => {
    agentRecruitmentApi
      .getCareerInfo()
      .then((res) => setCareerInfo(res?.data || null))
      .catch(() => {})
  }, [])

  const minPct = Number(careerInfo?.min_package_percentage ?? 10)
  const maxPct = Number(careerInfo?.max_package_percentage ?? 20)
  const docBonus = Number(careerInfo?.doctor_registration_bonus || 0)
  const hospBonus = Number(careerInfo?.hospital_registration_bonus || 0)
  const minWithdraw = Number(careerInfo?.min_withdrawal_bdt ?? 500)

  // Realistic earnings projection using average mid-tier plan prices (Doctor Pro ৳1,500, Hospital Pro ৳6,500)
  const avgPct = Math.round((minPct + maxPct) / 2)
  const estimatedOneTime = simDoctors * docBonus + simHospitals * hospBonus
  const estimatedPackage = Math.round(
    (simDoctors * 1500 + simHospitals * 6500) * (avgPct / 100)
  )
  const estimatedTotal = estimatedOneTime + estimatedPackage

  const facilities = [
    {
      icon: <Repeat size={22} color="#00B875" />,
      bg: '#F0FDF4',
      border: '#DCFCE7',
      title: `প্যাকেজ ও রিনিউয়ালে ${minPct}%–${maxPct}% কমিশন`,
      desc: 'আপনার যুক্ত করা ডাক্তার বা হাসপাতাল প্রথমবার প্যাকেজ কিনলে এবং পরবর্তীতে যতবার রিনিউ করবে, প্রতিবারই আপনার ওয়ালেটে কমিশন জমা হবে।',
    },
    {
      icon: <Award size={22} color="#0284C7" />,
      bg: '#F0F9FF',
      border: '#BAE6FD',
      title:
        docBonus > 0 || hospBonus > 0
          ? `তাৎক্ষণিক রেজিস্ট্রেশন বোনাস (৳${docBonus}/৳${hospBonus})`
          : 'ভেরিফাইড অনবোর্ডিং ও ইনসেনটিভ',
      desc: 'ডাক্তার ও হাসপাতালের কাগজপত্র যাচাই শেষে অনুমোদিত হওয়ার সাথে সাথেই নির্ধারিত বোনাস এবং কাস্টম পার্টনার রেট সুবিধা পাবেন।',
    },
    {
      icon: <Wallet size={22} color="#7C3AED" />,
      bg: '#F5F3FF',
      border: '#DDD6FE',
      title: `দ্রুত পে-আউট (সর্বনিম্ন ৳${minWithdraw})`,
      desc: 'স্বচ্ছ ডাবল-এন্ট্রি লেজার ওয়ালেট থেকে বিকাশ, নগদ, রকেট অথবা ব্যাংক একাউন্টের মাধ্যমে যেকোনো সময় টাকা উত্তোলনের সুবিধা।',
    },
    {
      icon: <QrCode size={22} color="#D97706" />,
      bg: '#FFFBEB',
      border: '#FDE68A',
      title: 'অফিসিয়াল QR কার্ড ও পার্টনার কোড',
      desc: 'অনুমোদনের পর পাবেন নিজস্ব ভেরিফাইড এজেন্ট আইডি, ডিজিটাল QR কার্ড এবং রেফারেল লিংক—যার মাধ্যমে সহজেই আস্থা অর্জন করা যায়।',
    },
    {
      icon: <Clock size={22} color="#0D9488" />,
      bg: '#F0FDFA',
      border: '#CCFBF1',
      title: 'ফ্লেক্সিবল সময়সূচী ও নিজ এলাকা',
      desc: 'নিজ জেলা বা উপজেলায় অবস্থান করে ফুল-টাইম অথবা পড়াশোনা বা বর্তমান চাকরির পাশাপাশি পার্ট-টাইম হিসেবে কাজ করার স্বাধীনতা।',
    },
    {
      icon: <TrendingUp size={22} color="#E11D48" />,
      bg: '#FFF1F2',
      border: '#FECDD3',
      title: 'লাইভ স্টেটমেন্ট ও অডিট স্বচ্ছতা',
      desc: 'কোন ডাক্তার বা হাসপাতালের কোন প্যাকেজ থেকে কত টাকা কমিশন এসেছে—সব তথ্য রিয়েল-টাইম ড্যাশবোর্ডে দেখতে পারবেন।',
    },
  ]

  const steps = [
    {
      no: '০১',
      icon: <Smartphone size={22} color="#00B875" />,
      bg: '#F0FDF4',
      title: 'মোবাইল OTP ভেরিফাই',
      desc: 'আপনার সক্রিয় বাংলাদেশি মোবাইল নম্বরে ৬ সংখ্যার OTP দিয়ে নিরাপদ যাচাইকরণ সম্পন্ন করুন।',
    },
    {
      no: '০২',
      icon: <FileCheck2 size={22} color="#0284C7" />,
      bg: '#F0F9FF',
      title: '৪-ধাপের আবেদন জমা',
      desc: 'ব্যক্তিগত তথ্য, কর্মএলাকা, অভিজ্ঞতা, NID ও ঐচ্ছিক CV আপলোড করে ট্র্যাকিং কোড সংগ্রহ করুন।',
    },
    {
      no: '০৩',
      icon: <Search size={22} color="#7C3AED" />,
      bg: '#F5F3FF',
      title: 'যাচাই ও শর্টলিস্ট',
      desc: 'আমাদের রিক্রুটমেন্ট ডেস্ক আপনার NID ও প্রোফাইল যাচাই করে শর্টলিস্ট ও সংক্ষিপ্ত ইন্টারভিউ সম্পন্ন করবে।',
    },
    {
      no: '০৪',
      icon: <UserCheck size={22} color="#059669" />,
      bg: '#ECFDF5',
      title: 'পোর্টাল অ্যাক্টিভেশন',
      desc: 'অ্যাপ্রুভাল পেলেই এজেন্ট কোড, ওয়ালেট ও QR কার্ড চালু হবে এবং আপনি কাজ শুরু করতে পারবেন।',
    },
  ]

  const faqs = [
    {
      q: 'আয় কীভাবে হয়—ফিক্সড বেতন নাকি কমিশন?',
      a: 'এটি পারফরম্যান্স-ভিত্তিক পার্টনার প্রোগ্রাম। অনুমোদিত রেজিস্ট্রেশনে বোনাস (যদি নির্ধারিত থাকে) এবং আপনার যুক্ত করা প্রতিটি ডাক্তার/হাসপাতাল প্যাকেজ কিনলে ও প্রতিবার রিনিউ করলে নির্ধারিত % কমিশন সরাসরি আপনার ওয়ালেটে জমা হয়।',
    },
    {
      q: 'ডাক্তার বা হাসপাতাল প্রতি মাসে প্যাকেজ রিনিউ করলে কি বারবার কমিশন পাব?',
      a: 'হ্যাঁ! প্রথমবার প্যাকেজ কেনা ছাড়াও পরবর্তীতে তারা যতবার মাসিক বা বার্ষিক প্যাকেজ রিনিউ করবে, প্রতিবারই পেমেন্ট কনফার্ম হওয়ার সাথে সাথে আপনার ওয়ালেটে কমিশন চলে আসবে।',
    },
    {
      q: 'কমিশনের টাকা কীভাবে এবং কত হলে তুলতে পারব?',
      a: `আপনার ওয়ালেটে সর্বনিম্ন ৳${minWithdraw} জমা হলেই বিকাশ, নগদ, রকেট বা ব্যাংক একাউন্টে পে-আউট রিকোয়েস্ট পাঠাতে পারবেন।`,
    },
    {
      q: 'আবেদন করার পর কীভাবে জানব আবেদনটি কোন পর্যায়ে আছে?',
      a: 'আবেদন জমা দেওয়ার সাথে সাথেই একটি ইউনিক Tracking Code (যেমন APP-AGT-2026-XXXXX) পাবেন। ওয়েবসাইটের "আবেদনের অবস্থা জানুন" পেজ থেকে কোড ও মোবাইল নম্বর দিয়ে লাইভ স্ট্যাটাস দেখতে পারবেন।',
    },
  ]

  return (
    <div className="page-wrapper" style={{ background: 'var(--mc-bg, #F8FAFC)', minHeight: '100vh', paddingBottom: 72 }}>
      <style>{CAREER_STYLES}</style>

      {/* ═══════════════════════════════════════════════════
          1. ENTERPRISE HERO SECTION
      ═══════════════════════════════════════════════════ */}
      <div className="cr-hero-section">
        <div className="cr-hero-grid-pattern" />
        <BreadcrumbHUD links={[{ label: 'Career — ফিল্ড পার্টনার' }]} variant="light" />

        <Container style={{ position: 'relative', zIndex: 2, marginTop: 12 }}>
          <div className="text-center">
            <div className="cr-hero-badge">
              <Sparkles size={14} color="#34D399" />
              <span>DoctorBooklet Partner &amp; Career Portal</span>
            </div>

            <h1 className="cr-hero-title">
              স্বাস্থ্যসেবা ডিজিটালাইজেশনে নেতৃত্ব দিন — <br className="d-none d-md-inline" />
              ফিল্ড পার্টনার হিসেবে ক্যারিয়ার গড়ুন
            </h1>

            <p className="cr-hero-desc">
              নিজ জেলা ও উপজেলায় ডাক্তার এবং হাসপাতালগুলোকে DoctorBooklet প্ল্যাটফর্মে যুক্ত করুন।
              প্রতিটি ভেরিফাইড অনবোর্ডিং, প্যাকেজ পারচেজ এবং প্রতিবার রিনিউয়ালে নিয়মিত রিকারিং কমিশন উপার্জন করুন।
            </p>

            <div className="cr-btn-row center">
              <Link to="/careers/agent" className="cr-btn-hero-primary">
                <Briefcase size={15} />
                <span>এখনই আবেদন করুন<span className="d-none d-sm-inline"> (Apply Now)</span></span>
                <ArrowRight size={15} className="d-none d-sm-inline" />
              </Link>
              <Link to="/careers/agent/track" className="cr-btn-hero-outline">
                <Search size={15} />
                <span>আবেদন ট্র্যাক করুন</span>
              </Link>
            </div>

            <div style={{ marginTop: 14, display: 'flex', justifyContent: 'center' }}>
              <Link to="/login/agent" className="cr-login-pill">
                <LogIn size={14} color="#34D399" />
                <span>ইতোমধ্যে এজেন্ট? পোর্টালে লগইন করুন</span>
                <ArrowRight size={13} color="#34D399" />
              </Link>
            </div>
          </div>

          {/* 4 Glassmorphic Impact Stat Cards */}
          <Row className="g-2 g-md-3 justify-content-center" style={{ marginTop: 28 }}>
            {[
              { num: `${minPct}% – ${maxPct}%`, label: 'প্যাকেজ ও রিনিউয়াল কমিশন' },
              { num: '৬৪ জেলা', label: 'নিজ এলাকায় কাজের সুযোগ' },
              { num: `৳${minWithdraw}`, label: 'সর্বনিম্ন উইথড্রয়াল লিমিট' },
              { num: 'bKash / Bank', label: 'দ্রুত পে-আউট সেটেলমেন্ট' },
            ].map((s, idx) => (
              <Col xs={6} md={3} key={idx}>
                <div className="cr-stat-card">
                  <div className="cr-stat-num">{s.num}</div>
                  <div className="cr-stat-label">{s.label}</div>
                </div>
              </Col>
            ))}
          </Row>
        </Container>
        <HeroBottomWave fill="#F8FAFC" />
      </div>

      {/* ═══════════════════════════════════════════════════
          2. ROLE OVERVIEW & INTERACTIVE EARNINGS CALCULATOR
      ═══════════════════════════════════════════════════ */}
      <Container className="cr-section-wrap">
        <div className="cr-surface-card">
          <Row className="align-items-center g-4">
            <Col lg={6}>
              <div className="cr-section-badge">
                <span className="dot" />
                পদের পরিচিতি
              </div>
              <h2 className="cr-section-heading">
                Field Partner / Healthcare Representative
              </h2>
              <p style={{ fontSize: 14.5, color: '#475569', lineHeight: 1.75, marginBottom: 18 }}>
                DoctorBooklet বাংলাদেশের ডাক্তার, চেম্বার ও হাসপাতালগুলোর জন্য একটি আধুনিক ডিজিটাল প্র্যাকটিস ও সিরিয়াল ম্যানেজমেন্ট প্ল্যাটফর্ম। ফিল্ড পার্টনার হিসেবে আপনার মূল কাজ হবে আপনার এলাকার চিকিৎসক ও স্বাস্থ্যপ্রতিষ্ঠানগুলোকে এই আধুনিক সিস্টেমে যুক্ত হতে সহায়তা করা।
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { icon: <MapPin size={16} color="#00B875" />, text: 'কর্মএলাকা: নিজ জেলা / উপজেলা (কোনো বদলির ঝামেলা নেই)' },
                  { icon: <Clock size={16} color="#0284C7" />, text: 'কাজের ধরন: ফুল-টাইম অথবা ফ্লেক্সিবল পার্ট-টাইম' },
                  { icon: <Repeat size={16} color="#7C3AED" />, text: 'রিকারিং আয়: প্রোভাইডার প্যাকেজ রিনিউ করলেই বারবার কমিশন' },
                ].map((item, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, fontWeight: 600, color: 'var(--mc-text, #1E293B)' }}>
                    {item.icon}
                    <span>{item.text}</span>
                  </div>
                ))}
              </div>
            </Col>

            {/* Right: Interactive Earnings Simulator */}
            <Col lg={6}>
              <div style={{
                background: 'linear-gradient(135deg, #F0FDF4 0%, #ECFEFF 100%)',
                borderRadius: 18,
                padding: '20px 18px',
                border: '1.5px solid #BBF7D0',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                    <div style={{ width: 38, height: 38, borderRadius: 10, background: '#00875A', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Calculator size={19} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 10.5, fontWeight: 800, color: '#065F46', textTransform: 'uppercase', letterSpacing: '0.04em' }}>আয়ের সম্ভাব্য হিসাব</div>
                      <div style={{ fontSize: 14.5, fontWeight: 900, color: '#064E3B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>মাসিক কমিশন সিমুলেটর</div>
                    </div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 800, padding: '4px 10px', borderRadius: 999, background: '#FFFFFF', color: '#059669', border: '1px solid #A7F3D0', whiteSpace: 'nowrap', flexShrink: 0 }}>
                    গড় {avgPct}% হারে
                  </span>
                </div>

                {/* Sliders */}
                <div style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700, color: '#0F172A', marginBottom: 5 }}>
                    <span>মাসে অনবোর্ডকৃত ডাক্তার</span>
                    <strong style={{ color: '#059669' }}>{simDoctors} জন</strong>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="30"
                    value={simDoctors}
                    onChange={(e) => setSimDoctors(Number(e.target.value))}
                    style={{ width: '100%', accentColor: '#059669', cursor: 'pointer' }}
                  />
                </div>

                <div style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700, color: '#0F172A', marginBottom: 5 }}>
                    <span>মাসে অনবোর্ডকৃত হাসপাতাল/ক্লিনিক</span>
                    <strong style={{ color: '#0284C7' }}>{simHospitals} টি</strong>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="15"
                    value={simHospitals}
                    onChange={(e) => setSimHospitals(Number(e.target.value))}
                    style={{ width: '100%', accentColor: '#0284C7', cursor: 'pointer' }}
                  />
                </div>

                <div style={{ background: '#FFFFFF', borderRadius: 12, padding: '12px 14px', border: '1px solid #D1FAE5', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'nowrap', gap: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>সম্ভাব্য মাসিক ও রিনিউয়াল আয়*</div>
                    <div style={{ fontSize: 'clamp(20px, 5vw, 24px)', fontWeight: 900, color: '#059669', lineHeight: 1.2 }}>
                      ৳{estimatedTotal.toLocaleString()}
                    </div>
                  </div>
                  <Link
                    to="/careers/agent"
                    style={{ padding: '9px 14px', borderRadius: 10, background: '#00875A', color: '#FFFFFF', fontWeight: 800, fontSize: 12.5, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap', flexShrink: 0 }}
                  >
                    শুরু করুন <ArrowRight size={14} />
                  </Link>
                </div>
                <div style={{ fontSize: 11, color: '#64748B', marginTop: 8 }}>
                  * প্রফেশনাল প্যাকেজ (ডাক্তার ৳১,৫০০ / হাসপাতাল ৳৬,৫০০) ধরে আনুমানিক হিসাব।
                </div>
              </div>
            </Col>
          </Row>
        </div>
      </Container>

      {/* ═══════════════════════════════════════════════════
          3. AGENT FACILITIES GRID
      ═══════════════════════════════════════════════════ */}
      <Container className="cr-section-mb">
        <div className="text-center" style={{ marginBottom: 28 }}>
          <div className="cr-section-badge">
            <span className="dot" />
            সুযোগ-সুবিধা (Facilities)
          </div>
          <h2 className="cr-section-heading">কেন DoctorBooklet-এর ফিল্ড পার্টনার হবেন?</h2>
          <p style={{ fontSize: 14.5, color: '#64748B', maxWidth: 560, margin: '0 auto', lineHeight: 1.6 }}>
            স্বচ্ছ ডিজিটাল লেজার, নিয়মিত রিনিউয়াল কমিশন এবং আধুনিক পার্টনার টুলস—সবকিছু এক প্ল্যাটফর্মে।
          </p>
        </div>

        <Row className="g-3 g-md-4">
          {facilities.map((f, idx) => (
            <Col md={6} lg={4} key={idx}>
              <div className="cr-feature-card">
                <div style={{
                  width: 46,
                  height: 46,
                  borderRadius: 13,
                  background: f.bg,
                  border: `1.5px solid ${f.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14,
                }}>
                  {f.icon}
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--mc-text, #0F172A)', margin: '0 0 8px' }}>
                  {f.title}
                </h3>
                <p style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.65, margin: 0 }}>
                  {f.desc}
                </p>
              </div>
            </Col>
          ))}
        </Row>
      </Container>

      {/* ═══════════════════════════════════════════════════
          4. RESPONSIBILITIES & ELIGIBILITY DUAL CARDS
      ═══════════════════════════════════════════════════ */}
      <Container className="cr-section-mb">
        <Row className="g-4 align-items-stretch">
          <Col lg={6}>
            <div className="cr-dual-card emerald">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
                <div style={{ width: 46, height: 46, borderRadius: 13, background: '#F0FDF4', color: '#00B875', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1.5px solid #DCFCE7' }}>
                  <Users size={24} />
                </div>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 800, color: '#00B875', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Job Scope</div>
                  <h3 style={{ fontSize: 19.5, fontWeight: 900, color: 'var(--mc-text, #0F172A)', margin: 0 }}>কাজের বিবরণ ও দায়িত্ব</h3>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 14, color: '#475569', lineHeight: 1.7 }}>
                <div style={{ display: 'flex', gap: 10 }}>
                  <Stethoscope size={18} color="#00B875" style={{ flexShrink: 0, marginTop: 3 }} />
                  <span><strong>ডাক্তার ও চেম্বার অনবোর্ডিং:</strong> নিজ এলাকার ডাক্তারদের সাথে সরাসরি কথা বলে প্রোফাইল ও চেম্বারের তথ্য সঠিকভাবে যুক্ত করা।</span>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <Building2 size={18} color="#0284C7" style={{ flexShrink: 0, marginTop: 3 }} />
                  <span><strong>হাসপাতাল ও ক্লিনিক নিবন্ধন:</strong> বেসরকারি হাসপাতাল ও ডায়াগনস্টিক সেন্টারগুলোকে প্ল্যাটফর্মের সুবিধা বুঝিয়ে নিবন্ধন করানো।</span>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <CheckCircle2 size={18} color="#059669" style={{ flexShrink: 0, marginTop: 3 }} />
                  <span><strong>ডকুমেন্ট ও প্যাকেজ সহায়তা:</strong> সঠিক BMDC/লাইসেন্স কপি আপলোড এবং ডাক্তার-হাসপাতালের জন্য উপযুক্ত প্যাকেজ বেছে নিতে সাহায্য করা।</span>
                </div>
              </div>
            </div>
          </Col>

          <Col lg={6}>
            <div className="cr-dual-card sky">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
                <div style={{ width: 46, height: 46, borderRadius: 13, background: '#F0F9FF', color: '#0284C7', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1.5px solid #BAE6FD' }}>
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 800, color: '#0284C7', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Eligibility</div>
                  <h3 style={{ fontSize: 19.5, fontWeight: 900, color: 'var(--mc-text, #0F172A)', margin: 0 }}>যোগ্যতা ও প্রয়োজনীয় ডকুমেন্ট</h3>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 11, fontSize: 14, color: '#475569', lineHeight: 1.65 }}>
                {[
                  'ন্যূনতম HSC বা স্নাতক সম্পন্ন (মেডিকেল রিপ্রেজেন্টেটিভ বা ফিল্ড মার্কেটিং অভিজ্ঞদের বিশেষ অগ্রাধিকার)।',
                  'বৈধ জাতীয় পরিচয়পত্র (NID) — সামনের ও পিছনের স্পষ্ট ছবি।',
                  'সক্রিয় ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর (OTP ভেরিফিকেশনের জন্য) এবং ইমেইল।',
                  'নিজস্ব অ্যান্ড্রয়েড/স্মার্টফোন এবং ইন্টারনেট ব্যবহারে প্রাথমিক দক্ষতা।',
                  'কমিশন উত্তোলনের জন্য ব্যক্তিগত বিকাশ / নগদ / রকেট বা ব্যাংক একাউন্ট।',
                ].map((txt, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                    <CheckCircle2 size={16} color="#0284C7" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>{txt}</span>
                  </div>
                ))}
              </div>
            </div>
          </Col>
        </Row>
      </Container>

      {/* ═══════════════════════════════════════════════════
          5. 4-STEP JOINING PROCESS
      ═══════════════════════════════════════════════════ */}
      <Container className="cr-section-mb">
        <div className="text-center" style={{ marginBottom: 26 }}>
          <div className="cr-section-badge">
            <span className="dot" />
            নিয়োগ প্রক্রিয়া
          </div>
          <h2 className="cr-section-heading">মাত্র ৪টি সহজ ধাপে যুক্ত হোন</h2>
        </div>

        <Row className="g-3 g-md-4">
          {steps.map((s) => (
            <Col sm={6} lg={3} key={s.no}>
              <div className="cr-step-card">
                <div className="cr-step-num">{s.no}</div>
                <div style={{ width: 46, height: 46, borderRadius: 13, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
                  {s.icon}
                </div>
                <h4 style={{ fontSize: 16, fontWeight: 800, color: 'var(--mc-text, #0F172A)', margin: '0 0 8px' }}>{s.title}</h4>
                <p style={{ fontSize: 13, color: '#475569', lineHeight: 1.6, margin: 0 }}>{s.desc}</p>
              </div>
            </Col>
          ))}
        </Row>
      </Container>

      {/* ═══════════════════════════════════════════════════
          6. FAQ SECTION
      ═══════════════════════════════════════════════════ */}
      <Container style={{ marginBottom: 48, maxWidth: 860 }}>
        <div className="text-center" style={{ marginBottom: 22 }}>
          <div className="cr-section-badge">
            <span className="dot" />
            সাধারণ জিজ্ঞাসা
          </div>
          <h2 className="cr-section-heading">প্রায়ই জিজ্ঞাসিত প্রশ্নাবলি</h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx
            return (
              <div
                key={idx}
                style={{
                  background: 'var(--mc-white, #FFFFFF)',
                  border: `1.5px solid ${isOpen ? '#00B875' : 'var(--mc-border, #E2E8F0)'}`,
                  borderRadius: 14,
                  overflow: 'hidden',
                  transition: 'border-color 0.2s ease',
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  style={{
                    width: '100%',
                    padding: '15px 18px',
                    background: 'transparent',
                    border: 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    textAlign: 'left',
                    fontSize: 14.5,
                    fontWeight: 800,
                    color: 'var(--mc-text, #0F172A)',
                    cursor: 'pointer',
                  }}
                >
                  <span>{item.q}</span>
                  {isOpen ? <ChevronUp size={18} color="#059669" /> : <ChevronDown size={18} color="#64748B" />}
                </button>
                {isOpen && (
                  <div style={{ padding: '0 18px 16px', fontSize: 13.5, color: '#475569', lineHeight: 1.65 }}>
                    {item.a}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </Container>

      {/* ═══════════════════════════════════════════════════
          7. BOTTOM ENTERPRISE CTA WITH WALLET PREVIEW MOCKUP
      ═══════════════════════════════════════════════════ */}
      <Container>
        <div className="cr-cta-box">
          <div className="cr-hero-grid-pattern" />
          <Row className="align-items-center g-4" style={{ position: 'relative', zIndex: 2 }}>
            <Col lg={7}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.25)', padding: '5px 13px', borderRadius: 999, fontSize: 11.5, fontWeight: 800, color: '#DCFCE7', marginBottom: 14 }}>
                <Sparkles size={13} /> আবেদন চলছে — সমগ্র বাংলাদেশ
              </div>
              <h2 style={{ fontSize: 'clamp(23px, 3.2vw, 32px)', fontWeight: 900, color: '#FFFFFF', marginBottom: 12, lineHeight: 1.25 }}>
                আজই DoctorBooklet ফিল্ড পার্টনার হিসেবে আবেদন করুন
              </h2>
              <p style={{ fontSize: 14.5, color: 'rgba(255,255,255,0.88)', lineHeight: 1.7, marginBottom: 18, maxWidth: 540 }}>
                অনলাইনে মাত্র কয়েক মিনিটে মোবাইল নম্বর ভেরিফাই করে আপনার আবেদন জমা দিন। অনুমোদনের পর সরাসরি আপনার পার্টনার ড্যাশবোর্ড থেকে কাজ শুরু করুন।
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 22 }}>
                {[
                  'কোনো জামানত বা রেজিস্ট্রেশন ফি নেই (১০০% ফ্রি)',
                  'অনলাইন ও অফলাইন — উভয় পেমেন্টেই অটোমেটিক কমিশন',
                  'লাইভ অ্যাপ্লিকেশন ট্র্যাকিং ও ডেডিকেটেড অ্যাডমিন সাপোর্ট',
                ].map((c, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, color: '#ECFDF5', fontWeight: 600 }}>
                    <CheckCircle2 size={16} color="#34D399" />
                    <span>{c}</span>
                  </div>
                ))}
              </div>

              <div className="cr-btn-row">
                <button type="button" className="cr-btn-hero-primary" onClick={() => navigate('/careers/agent')}>
                  <Briefcase size={15} />
                  <span>এখনই আবেদন করুন<span className="d-none d-sm-inline"> (Apply Now)</span></span>
                  <ArrowRight size={15} className="d-none d-sm-inline" />
                </button>
                <button type="button" className="cr-btn-hero-outline" onClick={() => navigate('/careers/agent/track')}>
                  <Search size={15} />
                  <span>আবেদন ট্র্যাক করুন</span>
                </button>
              </div>
            </Col>

            {/* Right Interactive Partner Wallet Preview Card */}
            <Col lg={5}>
              <div style={{
                background: '#FFFFFF',
                borderRadius: 18,
                padding: 'clamp(14px, 4vw, 20px)',
                color: '#0F172A',
                boxShadow: '0 20px 45px rgba(0, 0, 0, 0.28)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                    ● পার্টনার ওয়ালেট প্রিভিউ
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#ECFDF5', color: '#047857', whiteSpace: 'nowrap', flexShrink: 0 }}>
                    Live Ledger
                  </span>
                </div>

                <div style={{ background: '#F8FAFC', borderRadius: 12, padding: '14px', border: '1px solid #E2E8F0', marginBottom: 12 }}>
                  <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600 }}>সম্ভাব্য মাসিক ব্যালেন্স (উদাহরণ)</div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: '#059669', marginTop: 2 }}>
                    ৳{estimatedTotal.toLocaleString()} <span style={{ fontSize: 12, color: '#64748B', fontWeight: 700 }}>BDT</span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 'clamp(10.5px, 2.9vw, 12px)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, background: '#F0FDF4', color: '#065F46', fontWeight: 700 }}>
                    <span style={{ minWidth: 0, lineHeight: 1.35 }}>✓ Hospital Enterprise প্যাকেজ ({maxPct}%)</span>
                    <span style={{ whiteSpace: 'nowrap', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>+৳{Math.round(10000 * (maxPct / 100)).toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, background: '#F0F9FF', color: '#0369A1', fontWeight: 700 }}>
                    <span style={{ minWidth: 0, lineHeight: 1.35 }}>✓ Doctor Professional রিনিউয়াল ({minPct}%)</span>
                    <span style={{ whiteSpace: 'nowrap', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>+৳{Math.round(1500 * (minPct / 100)).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </Col>
          </Row>
        </div>
      </Container>
    </div>
  )
}
