import React from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  IconShieldCheck,
  IconSparkles,
  IconArrowLeft,
  IconCheck,
  IconHeadset,
  IconCreditCard,
} from '@tabler/icons-react'
import SeoHead from '../components/common/SeoHead'
import PublicPackagesSection from '../components/common/PublicPackagesSection'

export default function PublicPackagesPage() {
  const [searchParams] = useSearchParams()
  const initialType = searchParams.get('type') === 'hospital' ? 'hospital' : 'doctor'

  return (
    <div
      className="page-wrapper"
      style={{
        background: '#F8FAFC',
        minHeight: '100vh',
        paddingBottom: 70,
        fontFamily: "'Hind Siliguri', 'Inter', sans-serif",
      }}
    >
      <SeoHead
        title="প্যাকেজ ও মূল্য — ডাক্তার ও হাসপাতাল সাবস্ক্রিপশন | Doctor Booklet"
        description="ডাক্তার চেম্বার ও হাসপাতালের জন্য Doctor Booklet-এর সাশ্রয়ী ডিজিটাল সাবস্ক্রিপশন প্যাকেজ, ফিচার তুলনা ও ফ্রি ট্রায়াল সুবিধা দেখুন।"
      />

      {/* Top Hero Banner */}
      <div
        style={{
          background: 'linear-gradient(125deg, #065F46 0%, #059669 55%, #10B981 100%)',
          color: '#FFFFFF',
          padding: '28px 0 38px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            maxWidth: 'var(--site-max-width, 1380px)',
            margin: '0 auto',
            padding: '0 var(--site-gutter-x, 24px)',
            position: 'relative',
            zIndex: 2,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div style={{ fontSize: 12.5, opacity: 0.9, fontWeight: 600 }}>
              <Link to="/" style={{ color: '#D1FAE5', textDecoration: 'none' }}>হোম</Link>
              <span style={{ margin: '0 8px' }}>/</span>
              <span>প্যাকেজ ও মূল্য</span>
            </div>
            <Link
              to="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '5px 12px',
                borderRadius: 999,
                background: 'rgba(255,255,255,0.16)',
                border: '1px solid rgba(255,255,255,0.28)',
                color: '#FFFFFF',
                fontSize: 12.5,
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              <IconArrowLeft size={14} />
              <span>ফিরে যান</span>
            </Link>
          </div>

          <div style={{ maxWidth: 740 }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 12px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.16)',
              border: '1px solid rgba(255,255,255,0.28)',
              fontSize: 12,
              fontWeight: 700,
              marginBottom: 12,
            }}>
              <IconSparkles size={14} />
              <span>ডাক্তার ও হাসপাতাল পার্টনার প্ল্যান</span>
            </div>
            <h1 style={{
              fontSize: 'clamp(24px, 3.2vw, 36px)',
              fontWeight: 900,
              margin: '0 0 10px',
              lineHeight: 1.25,
            }}>
              আপনার প্র্যাকটিস ও হাসপাতালের জন্য সঠিক প্যাকেজ
            </h1>
            <p style={{
              fontSize: 14.5,
              color: 'rgba(255,255,255,0.92)',
              margin: '0 0 18px',
              lineHeight: 1.6,
              maxWidth: 620,
            }}>
              কোন প্যাকেজে কী সুবিধা পাবেন এবং কোনটি আপনার জন্য সেরা তা পরিষ্কারভাবে দেখে নিন। সাধারণ রোগীদের জন্য ডাক্তার খোঁজা ও অ্যাপয়েন্টমেন্ট বুকিং সম্পূর্ণ ফ্রি।
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {[
                { icon: IconCheck, text: '১৪ দিন ফ্রি ট্রায়াল সুবিধা' },
                { icon: IconShieldCheck, text: 'কোনো লুকানো চার্জ নেই' },
                { icon: IconCreditCard, text: 'bKash, Nagad, কার্ড ও ব্যাংক পেমেন্ট' },
              ].map((pill, i) => {
                const PillIcon = pill.icon
                return (
                  <span
                    key={i}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 12px',
                      borderRadius: 11,
                      background: 'rgba(255,255,255,0.14)',
                      border: '1px solid rgba(255,255,255,0.22)',
                      fontSize: 12.5,
                      fontWeight: 600,
                    }}
                  >
                    <PillIcon size={15} />
                    <span>{pill.text}</span>
                  </span>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Dynamic Packages & Comparison Matrix */}
      <PublicPackagesSection
        key={initialType}
        entity="both"
        initialEntity={initialType}
        showEntityTabs={true}
        sectionId="public-packages-main"
      />

      {/* Simple 3-Step Purchase Guide */}
      <div
        style={{
          maxWidth: 'var(--site-max-width, 1380px)',
          margin: '0 auto',
          padding: '0 var(--site-gutter-x, 24px)',
        }}
      >
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: 22,
            padding: '24px 22px',
            boxShadow: '0 8px 24px -12px rgba(15, 23, 42, 0.08)',
          }}
        >
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 18,
          }}>
            <div>
              <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0F172A', margin: 0 }}>
                কীভাবে প্যাকেজ অ্যাক্টিভ করবেন?
              </h3>
              <div style={{ fontSize: 13, color: '#64748B', marginTop: 2 }}>
                নিরাপদ অ্যাকাউন্ট-ভিত্তিক প্রক্রিয়ায় মাত্র ৩ ধাপে চালু করুন
              </div>
            </div>
            <Link
              to="/contact"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: 11,
                background: '#ECFDF5',
                border: '1px solid #A7F3D0',
                color: '#059669',
                fontSize: 13,
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              <IconHeadset size={16} />
              <span>কাস্টম প্যাকেজ বা সহায়তা</span>
            </Link>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 14,
          }}>
            {[
              {
                step: '১',
                title: 'সঠিক প্যাকেজ বেছে নিন',
                desc: 'ডাক্তার বা হাসপাতাল ট্যাব থেকে ফিচার ও কোটা মিলিয়ে আপনার উপযোগী প্ল্যান সিলেক্ট করুন।',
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
              <div
                key={item.step}
                style={{
                  background: '#F8FAFC',
                  border: '1px solid #F1F5F9',
                  borderRadius: 15,
                  padding: '14px 15px',
                }}
              >
                <div style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: '#059669',
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 8,
                }}>
                  {item.step}
                </div>
                <div style={{ fontSize: 14.5, fontWeight: 800, color: '#0F172A', marginBottom: 4 }}>
                  {item.title}
                </div>
                <div style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.5 }}>
                  {item.desc}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
