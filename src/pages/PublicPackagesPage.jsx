import React, { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  IconShieldCheck,
  IconSparkles,
  IconCheck,
  IconHeadset,
  IconCreditCard,
} from '@tabler/icons-react'
import SeoHead from '../components/common/SeoHead'
import BreadcrumbHUD from '../components/common/BreadcrumbHUD'
import HeroBottomWave from '../components/common/HeroBottomWave'
import PublicPackagesSection from '../components/common/PublicPackagesSection'
import { getPublicBillingPlans } from '../api/subscriptionApi'

const EN_TO_BN = {
  '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
  '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯',
}
const toBnNum = (val) => String(val ?? '').replace(/\d/g, (d) => EN_TO_BN[d] || d)

export default function PublicPackagesPage() {
  const [searchParams] = useSearchParams()
  const rawType = searchParams.get('type')
  const initialType = rawType === 'doctor' ? 'doctor' : rawType === 'hospital' ? 'hospital' : 'all'

  // Shares exact TanStack Query key with PublicPackagesSection -> zero duplicate request
  const { data: plansData } = useQuery({
    queryKey: ['public-billing-plans', 'both'],
    queryFn: async () => {
      const res = await getPublicBillingPlans(undefined)
      return res?.data || {}
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  })

  const defaultTrialDays = useMemo(() => {
    if (typeof plansData?.default_trial_days === 'number') {
      return plansData.default_trial_days
    }
    const allPlans = [
      ...(Array.isArray(plansData?.doctor) ? plansData.doctor : []),
      ...(Array.isArray(plansData?.hospital) ? plansData.hospital : []),
    ]
    const freePlan = allPlans.find((p) => String(p.tier || '').toLowerCase() === 'free')
    if (freePlan && typeof freePlan.trial_period_days === 'number') {
      return freePlan.trial_period_days
    }
    return null
  }, [plansData])

  const heroPills = useMemo(() => {
    const pills = []
    if (defaultTrialDays === null) {
      pills.push({ icon: IconCheck, text: 'ফ্রি ট্রায়াল সুবিধা' })
    } else if (defaultTrialDays > 0) {
      pills.push({ icon: IconCheck, text: `${toBnNum(defaultTrialDays)} দিন ফ্রি ট্রায়াল সুবিধা` })
    }
    pills.push(
      { icon: IconShieldCheck, text: 'কোনো লুকানো চার্জ নেই' },
      { icon: IconCreditCard, text: 'bKash, Nagad, কার্ড ও ব্যাংক পেমেন্ট' },
    )
    return pills
  }, [defaultTrialDays])

  return (
    <div
      className="page-wrapper"
      style={{
        background: '#F8FAFC',
        minHeight: '100vh',
        paddingBottom: 72,
        fontFamily: "'Hind Siliguri', 'Inter', sans-serif",
      }}
    >
      <SeoHead
        title="প্যাকেজ ও মূল্য — ডাক্তার ও হাসপাতাল সাবস্ক্রিপশন | Doctor Booklet"
        description="ডাক্তার চেম্বার ও হাসপাতালের জন্য Doctor Booklet-এর সাশ্রয়ী ডিজিটাল সাবস্ক্রিপশন প্যাকেজ, ফিচার তুলনা ও ফ্রি ট্রায়াল সুবিধা দেখুন।"
      />

      <style>{`
        .pkg-hero-banner {
          background: linear-gradient(135deg, #009B63 0%, #059669 52%, #0D9488 100%);
          color: #FFFFFF;
          padding: 0 0 88px;
          position: relative;
          overflow: hidden;
        }
        .pkg-hero-dots {
          position: absolute;
          inset: 0;
          background-image: radial-gradient(rgba(255, 255, 255, 0.16) 1.2px, transparent 1.2px);
          background-size: 26px 26px;
          pointer-events: none;
        }
        .pkg-hero-glow-left {
          position: absolute;
          top: -90px;
          left: -70px;
          width: 340px;
          height: 340px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(167, 243, 208, 0.28) 0%, transparent 68%);
          pointer-events: none;
        }
        .pkg-hero-glow-right {
          position: absolute;
          bottom: -100px;
          right: -60px;
          width: 360px;
          height: 360px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, transparent 68%);
          pointer-events: none;
        }
        .pkg-hero-inner {
          max-width: var(--site-max-width, 1380px);
          margin: 0 auto;
          padding: 12px var(--site-gutter-x, 24px) 0;
          position: relative;
          z-index: 2;
        }
        .pkg-hero-center {
          text-align: center;
          max-width: 780px;
          margin: 0 auto;
        }
        .pkg-hero-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 14px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.15);
          border: 1px solid rgba(255, 255, 255, 0.28);
          color: #ECFDF5;
          font-size: 12.5px;
          font-weight: 600;
          margin-bottom: 14px;
          backdrop-filter: blur(6px);
        }
        .pkg-hero-title {
          font-size: clamp(24px, 3.4vw, 38px);
          font-weight: 700;
          color: #FFFFFF !important;
          margin: 0 0 12px;
          line-height: 1.26;
          letter-spacing: -0.01em;
        }
        .pkg-hero-sub {
          font-size: 15px;
          color: rgba(236, 253, 245, 0.92);
          margin: 0 auto 22px;
          line-height: 1.65;
          max-width: 640px;
          font-weight: 400;
        }
        .pkg-hero-pills {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: center;
          gap: 10px;
        }
        .pkg-hero-pill {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 7px 14px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.13);
          border: 1px solid rgba(255, 255, 255, 0.22);
          color: #FFFFFF;
          font-size: 12.8px;
          font-weight: 600;
          backdrop-filter: blur(6px);
        }
        .pkg-guide-outer {
          max-width: var(--site-max-width, 1380px);
          margin: 0 auto;
          padding: 0 var(--site-gutter-x, 24px);
        }
        .pkg-guide-card {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 22px;
          padding: 24px 22px;
          box-shadow: 0 8px 24px -12px rgba(15, 23, 42, 0.08);
        }
        .pkg-guide-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 18px;
        }
        .pkg-guide-cta {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 8px 14px;
          border-radius: 11px;
          background: #ECFDF5;
          border: 1px solid #A7F3D0;
          color: #059669;
          font-size: 13px;
          font-weight: 700;
          text-decoration: none;
        }
        .pkg-guide-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 14px;
        }
        .pkg-guide-step {
          background: #F8FAFC;
          border: 1px solid #F1F5F9;
          border-radius: 15px;
          padding: 15px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        @media (max-width: 767.98px) {
          .pkg-hero-banner {
            padding: 18px 0 58px;
          }
          .pkg-hero-inner {
            padding: 0 14px;
          }
          .pkg-hero-badge {
            font-size: 11.5px;
            padding: 4px 11px;
            margin-bottom: 10px;
          }
          .pkg-hero-title {
            font-size: 21px;
            line-height: 1.3;
            margin-bottom: 8px;
          }
          .pkg-hero-sub {
            font-size: 13px;
            line-height: 1.55;
            margin-bottom: 14px;
          }
          .pkg-hero-pills {
            gap: 6px;
          }
          .pkg-hero-pill {
            font-size: 11.3px;
            padding: 5px 10px;
            gap: 5px;
          }
          .pkg-guide-outer {
            padding: 0 14px;
          }
          .pkg-guide-card {
            border-radius: 18px;
            padding: 18px 14px;
          }
          .pkg-guide-header {
            flex-direction: column;
            align-items: stretch;
            gap: 10px;
            margin-bottom: 14px;
          }
          .pkg-guide-cta {
            width: 100%;
            padding: 9px 14px;
          }
          .pkg-guide-grid {
            grid-template-columns: 1fr;
            gap: 10px;
          }
          .pkg-guide-step {
            flex-direction: row;
            align-items: flex-start;
            gap: 12px;
            padding: 12px;
            border-radius: 14px;
          }
        }
      `}</style>

      {/* Top Hero Banner */}
      <section className="pkg-hero-banner">
        <div className="pkg-hero-dots" />
        <div className="pkg-hero-glow-left" />
        <div className="pkg-hero-glow-right" />

        <BreadcrumbHUD links={[{ label: 'প্যাকেজ ও মূল্য' }]} variant="light" />

        <div className="pkg-hero-inner">
          <div className="pkg-hero-center">
            <div className="pkg-hero-badge">
              <IconSparkles size={14} />
              <span>ডাক্তার ও হাসপাতাল পার্টনার প্ল্যান</span>
            </div>
            <h1 className="pkg-hero-title">
              আপনার প্র্যাকটিস ও হাসপাতালের জন্য সঠিক প্যাকেজ
            </h1>
            <p className="pkg-hero-sub">
              কোন প্যাকেজে কী সুবিধা পাবেন এবং কোনটি আপনার জন্য সেরা তা পরিষ্কারভাবে দেখে নিন। সাধারণ রোগীদের জন্য ডাক্তার খোঁজা ও অ্যাপয়েন্টমেন্ট বুকিং সম্পূর্ণ ফ্রি।
            </p>

            <div className="pkg-hero-pills">
              {heroPills.map((pill, i) => {
                const PillIcon = pill.icon
                return (
                  <span key={i} className="pkg-hero-pill">
                    <PillIcon size={15} color="#A7F3D0" />
                    <span>{pill.text}</span>
                  </span>
                )
              })}
            </div>
          </div>
        </div>

        <HeroBottomWave fill="#F8FAFC" />
      </section>

      {/* Main Dynamic Packages & Comparison Matrix */}
      <PublicPackagesSection
        key={initialType}
        entity="both"
        initialEntity={initialType}
        showEntityTabs={true}
        hideHeading={true}
        sectionId="public-packages-main"
      />

      {/* Simple 3-Step Purchase Guide */}
      <div className="pkg-guide-outer">
        <div className="pkg-guide-card">
          <div className="pkg-guide-header">
            <div>
              <h3 style={{ fontSize: 17.5, fontWeight: 700, color: '#0F172A', margin: 0 }}>
                কীভাবে প্যাকেজ অ্যাক্টিভ করবেন?
              </h3>
              <div style={{ fontSize: 12.8, color: '#64748B', marginTop: 2 }}>
                নিরাপদ অ্যাকাউন্ট-ভিত্তিক প্রক্রিয়ায় মাত্র ৩ ধাপে চালু করুন
              </div>
            </div>
            <Link to="/contact" className="pkg-guide-cta">
              <IconHeadset size={16} />
              <span>কাস্টম প্যাকেজ বা সহায়তা</span>
            </Link>
          </div>

          <div className="pkg-guide-grid">
            {[
              {
                step: '১',
                title: 'সঠিক প্যাকেজ বেছে নিন',
                desc: 'ডাক্তার বা হাসপাতাল ট্যাব থেকে ফিচার ও কোটা মিলিয়ে আপনার উপযোগী প্ল্যান সিলেক্ট করুন।',
              },
              {
                step: '২',
                title: 'লগইন বা ফ্রি রেজিস্ট্রেশন',
                desc: 'আপনার ডাক্তার বা হাসপাতাল অ্যাকাউন্টে লগইন করুন—অ্যাকাউন্ট না থাকলে ২ মিনিটে ফ্রি খুলুন।',
              },
              {
                step: '৩',
                title: 'ড্যাশবোর্ড থেকে অ্যাক্টিভ করুন',
                desc: 'ড্যাশবোর্ডের নিরাপদ চেকআউট থেকে অনলাইন বা ব্যাংক পেমেন্ট করে তাৎক্ষণিক চালু করুন।',
              },
            ].map((item) => (
              <div key={item.step} className="pkg-guide-step">
                <div style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: '#059669',
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  {item.step}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A', marginBottom: 3 }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: 12.4, color: '#475569', lineHeight: 1.5 }}>
                    {item.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
