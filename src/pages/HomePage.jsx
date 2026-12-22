import { useNavigate, Link } from 'react-router-dom'
import { Container, Row, Col, Modal, InputGroup, Form } from 'react-bootstrap'
import HeroSection from '../components/home/HeroSection'
import ImageBannerSlider from '../components/home/ImageBannerSlider'
import TopSpecialtiesSlider from '../components/home/TopSpecialtiesSlider'
import DoctorCard from '../components/common/DoctorCard'
import HospitalCard from '../components/common/HospitalCard'
import OptimizedImage from '../components/common/OptimizedImage'
import ScrollReveal from '../components/common/ScrollReveal'
import SeoHead from '../components/common/SeoHead'
import QuickLiveSerialModal from '../components/common/QuickLiveSerialModal'
import useLocations from '../hooks/useLocations'
import { useBottomSheetGestures, animateBottomSheetClose } from '../hooks/useBottomSheetGestures'

import {
  IconArrowRight, IconArrowLeft, IconCalendar, IconShieldCheck, IconClock, IconStar, IconHeadset,
  IconChevronLeft, IconChevronRight, IconChevronDown, IconStethoscope, IconHeart, IconDental, IconUsers, IconEye, IconScissors,
  IconLock, IconDeviceMobile, IconBuildingHospital, IconInfoCircle, IconShare,
  IconFileText, IconBell, IconChartBar, IconMapPin, IconArrowUpRight, IconPlus, IconMinus,
  IconSearch, IconX, IconActivity, IconUserHeart, IconHelp, IconLoader2, IconCheck
} from '@tabler/icons-react'
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useQuery } from '@tanstack/react-query'
import axiosInstance from '../api/axiosInstance'
import { getContent } from '../utils/contentService'
import useHomepage from '../hooks/useHomepage'
import { getMediaUrl, DEFAULT_HOSPITAL_IMAGE } from '../utils/mediaUtils'
import { getHospitalUrl } from '../utils/identifierHelper'

// Swiper imports
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation, Pagination, Autoplay } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'

// ─── SERVICE PREVIEW ────────────────────────────────────────────────────────
function ServicePreview() {
  const cms = getContent()

  const DEFAULT = [
    { id: 1, title_bn: 'ডায়াগনস্টিক সেবা', icon: <IconStethoscope size={28} />, count: '১২০০+' },
    { id: 2, title_bn: 'ক্লিনিক্যাল সেবা', icon: <IconHeart size={28} />, count: '৮৫০+' },
    { id: 3, title_bn: 'সার্জিক্যাল সেবা', icon: <IconScissors size={28} />, count: '৩০০+' },
    { id: 4, title_bn: 'হেলথ চেকআপ', icon: <IconHeart size={28} />, count: '৮০০+' },
    { id: 5, title_bn: 'মা ও শিশু সেবা', icon: <IconUsers size={28} />, count: '৬০০+' },
    { id: 6, title_bn: 'ডেন্টাল সেবা', icon: <IconDental size={28} />, count: '৪০০+' },
  ]

  const ICON_MAP = {
    diagnostic: <IconStethoscope size={28} />,
    clinical: <IconHeart size={28} />,
    surgical: <IconScissors size={28} />,
    check: <IconHeart size={28} />,
    mother: <IconUsers size={28} />,
    dental: <IconDental size={28} />
  }

  // TanStack Query — cached for 10 min, no refetch on revisit
  const { data: fetchedServices } = useQuery({
    queryKey: ['services-preview'],
    queryFn: async () => {
      const res = await axiosInstance.get('/services')
      return (res.data && res.data.length > 0) ? res.data : DEFAULT
    },
    staleTime: 10 * 60 * 1000,
    placeholderData: DEFAULT,
  })

  const display = fetchedServices || DEFAULT

  return (
    <section style={{ padding: '14px 0', background: 'white' }}>
      <Container>
        {/* Header Row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', gap: '20px', flexWrap: 'wrap' }}>
          <div>
            <span style={{ background: '#D1FAE5', color: '#065F46', fontSize: 12, fontWeight: 700, padding: '5px 14px', borderRadius: 99, display: 'inline-block' }}>
              জনপ্রিয় সেবা সমূহ
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            <Link to="/services" style={{ color: '#00A88C', fontWeight: 700, fontSize: 15, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}>
              সব সেবা দেখুন <IconArrowRight size={18} />
            </Link>
          </div>
        </div>

        <Swiper
          modules={[Pagination]}
          pagination={{ clickable: true }}
          spaceBetween={16}
          slidesPerView={1.25} // 1 full card and a clear peek (25%) of the next card on the right!
          loop={false} // Disable loop to prevent cloned slide rendering bugs in React
          breakpoints={{
            480: { slidesPerView: 2.25, spaceBetween: 20 },
            768: { slidesPerView: 3.25, spaceBetween: 20 },
            1024: { slidesPerView: 4, spaceBetween: 20 },
            1280: { slidesPerView: 5, spaceBetween: 20 },
          }}
          style={{ padding: '10px 10px 32px' }} // 32px padding for pagination dots
          className="service-swiper"
        >
          {display.map((s, i) => {
            // Premium light signature pastel themes for each service!
            const THEMES = [
              { bg: '#EFF6FF', iconBg: '#DBEAFE', color: '#2563EB', hoverBorder: '#93C5FD' }, // Blue
              { bg: '#FDF2F8', iconBg: '#FCE7F3', color: '#DB2777', hoverBorder: '#F9A8D4' }, // Magenta
              { bg: '#FFF7ED', iconBg: '#FFEDD5', color: '#EA580C', hoverBorder: '#FDBA74' }, // Orange
              { bg: '#F0FDF4', iconBg: '#DCFCE7', color: '#16A34A', hoverBorder: '#86EFAC' }, // Green
              { bg: '#FEFCE8', iconBg: '#FEF9C3', color: '#CA8A04', hoverBorder: '#FDE047' }, // Yellow
              { bg: '#F0FDFA', iconBg: '#CCFBF1', color: '#0D9488', hoverBorder: '#5EEAD4' }  // Teal
            ]
            const theme = THEMES[i % THEMES.length]

            return (
              <SwiperSlide key={s.id || i} style={{ height: 'auto' }}>
                <Link to="/services" style={{ textDecoration: 'none', height: '100%', display: 'block' }}>
                  <div className="service-card" style={{
                    background: theme.bg,
                    borderRadius: 7,
                    padding: '32px 20px',
                    border: '1px solid rgba(226, 232, 240, 0.6)',
                    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                    height: '100%',
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '16px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.02)',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                    onMouseEnter={e => {
                      e.currentTarget.style.borderColor = theme.hoverBorder;
                      e.currentTarget.style.boxShadow = `0 20px 40px ${theme.color}15`;
                      e.currentTarget.style.transform = 'translateY(-10px)'
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.borderColor = 'rgba(226, 232, 240, 0.6)';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.02)';
                      e.currentTarget.style.transform = 'none'
                    }}>

                    {/* Faint Background Watermark Icon */}
                    <div className="service-card-watermark" style={{
                      position: 'absolute',
                      bottom: '-15px',
                      right: '-15px',
                      opacity: 0.05, // Subtle dynamic watermark color
                      color: theme.color,
                      pointerEvents: 'none',
                      transform: 'rotate(-15deg)',
                      zIndex: 0
                    }}>
                      {React.isValidElement(ICON_MAP[s.icon] || s.icon) 
                        ? React.cloneElement(ICON_MAP[s.icon] || s.icon, { size: 100 }) 
                        : <span style={{ fontSize: 80 }}>{(ICON_MAP[s.icon] || s.icon || '🏥')}</span>
                      }
                    </div>

                    {/* Icon Container */}
                    <div className="service-icon-container" style={{
                      width: 68,
                      height: 68,
                      borderRadius: 22,
                      background: `linear-gradient(135deg, ${theme.bg} 0%, ${theme.iconBg} 100%)`,
                      color: theme.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 28,
                      boxShadow: `0 8px 16px ${theme.color}10`,
                      position: 'relative',
                      zIndex: 1
                    }}>
                      {ICON_MAP[s.icon] || s.icon || '🏥'}
                    </div>

                    {/* Text column wrapping title & badge */}
                    <div className="service-card-text-col" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      {/* Title */}
                      <h4 style={{ fontSize: 17, fontWeight: 800, color: '#1E293B', margin: 0, lineHeight: 1.4, position: 'relative', zIndex: 1 }}>
                        {s.title_bn || s.title_en || s.name}
                      </h4>

                      {/* Count Badge */}
                      <div className="service-count-badge" style={{
                        fontSize: 13,
                        color: theme.color,
                        fontWeight: 700,
                        background: theme.iconBg,
                        padding: '4px 12px',
                        borderRadius: 12,
                        position: 'relative',
                        zIndex: 1
                      }}>
                        {s.count || '৫০০+'} কেন্দ্র
                      </div>
                    </div>
                  </div>
                </Link>
              </SwiperSlide>
            )
          })}
        </Swiper>
      </Container>
    </section>
  )
}

// ─── APPOINTMENT CTA ─────────────────────────────────────────────────────────
function AppointmentCTA() {
  const navigate = useNavigate()
  return (
    <section style={{ padding: '14px 0', background: '#F8FAFC', position: 'relative', overflow: 'hidden' }}>
      <Container>
        <div className="appointment-cta-container" style={{
          background: 'linear-gradient(135deg, #022C22 0%, #064E3B 45%, #0F766E 100%)',
          borderRadius: 36,
          overflow: 'hidden',
          boxShadow: '0 30px 80px -15px rgba(2, 44, 34, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.1)',
          position: 'relative',
          minHeight: 460,
          display: 'flex',
          alignItems: 'center'
        }}>
          {/* Ambient Lighting & Pattern Overlay */}
          <div style={{ position: 'absolute', top: '-20%', right: '-10%', width: '500px', height: '500px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(52, 211, 153, 0.2) 0%, transparent 70%)', filter: 'blur(70px)', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', bottom: '-20%', left: '-5%', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(15, 118, 110, 0.25) 0%, transparent 70%)', filter: 'blur(60px)', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', inset: 0, opacity: 0.06, backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '32px 32px', pointerEvents: 'none' }} />
          
          <Row className="align-items-center w-100 g-0">
            {/* Left: Glassmorphic Smartphone Interface Visual */}
            <Col lg={5} className="d-none d-lg-flex justify-content-center p-0" style={{ position: 'relative', height: 540, display: 'flex', alignItems: 'center' }}>
              
              {/* Outer Subtle Light Ring */}
              <div style={{
                position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                width: 380, height: 380, borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(52, 211, 153, 0.12) 0%, rgba(2, 44, 34, 0) 70%)',
                pointerEvents: 'none', zIndex: 1
              }} />

              {/* Floating Notification Card 1 (Top Left) */}
              <div style={{
                position: 'absolute', left: 20, top: 60, background: 'rgba(255, 255, 255, 0.95)',
                backdropFilter: 'blur(16px)', padding: '12px 18px', borderRadius: 20,
                boxShadow: '0 20px 40px rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.8)',
                display: 'flex', alignItems: 'center', gap: 12, zIndex: 10,
                animation: 'floatY 4s ease-in-out infinite'
              }}>
                <div style={{ width: 38, height: 38, borderRadius: 12, background: 'linear-gradient(135deg, #D1FAE5 0%, #A7F3D0 100%)', color: '#047857', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <IconCalendar size={20} stroke={2.5} />
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#0F172A', lineHeight: 1.2 }}>অ্যাপয়েন্টমেন্ট কনফার্মড!</div>
                  <div style={{ fontSize: 11, color: '#059669', fontWeight: 700, marginTop: 2 }}>আজ দুপুর ২:৩০ মিনিটে</div>
                </div>
              </div>

              {/* Floating Notification Card 2 (Bottom Right) */}
              <div style={{
                position: 'absolute', right: 15, bottom: 65, background: 'rgba(15, 23, 42, 0.85)',
                backdropFilter: 'blur(16px)', padding: '12px 18px', borderRadius: 20,
                boxShadow: '0 20px 40px rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.15)',
                display: 'flex', alignItems: 'center', gap: 12, zIndex: 10,
                animation: 'floatY 5s ease-in-out 1s infinite'
              }}>
                <div style={{ width: 38, height: 38, borderRadius: 12, background: 'rgba(52, 211, 153, 0.2)', color: '#34D399', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <IconShieldCheck size={22} stroke={2.5} />
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}>১০০% ভেরিফাইড ডাক্তার</div>
                  <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 600, marginTop: 2 }}>বিএমডিসি নিবন্ধিত বিশেষজ্ঞ</div>
                </div>
              </div>

              {/* Central Premium Phone Frame */}
              <div style={{
                width: 270, height: 470,
                background: 'linear-gradient(160deg, #1E293B 0%, #0F172A 100%)',
                borderRadius: 42, border: '6px solid #334155',
                boxShadow: '0 30px 70px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.15)',
                position: 'relative', overflow: 'hidden', zIndex: 2,
                display: 'flex', flexDirection: 'column'
              }}>
                {/* Dynamic Island / Notch */}
                <div style={{ width: 90, height: 18, background: '#0F172A', borderRadius: 12, margin: '10px auto 0', position: 'relative', zIndex: 5, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#1E293B' }} />
                </div>

                {/* App Screen Content */}
                <div style={{ padding: '14px 16px', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {/* Top Bar */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#34D399' }} />
                      <span style={{ fontSize: 11, color: '#94A3B8', fontWeight: 700 }}>Doctor Booklet Live</span>
                    </div>
                    <span style={{ fontSize: 10, background: 'rgba(52, 211, 153, 0.15)', color: '#34D399', padding: '2px 8px', borderRadius: 10, fontWeight: 700 }}>অনলাইন</span>
                  </div>

                  {/* Doctor Card UI inside Phone */}
                  <div style={{ background: '#1E293B', borderRadius: 18, padding: 14, border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 10 }}>
                      <div style={{ width: 50, height: 50, borderRadius: 14, overflow: 'hidden', background: '#334155', flexShrink: 0 }}>
                        <OptimizedImage src="/images/doctor-hero-centered.png" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 800, color: 'white' }}>ডঃ মোস্তফা রহমান</div>
                        <div style={{ fontSize: 10, color: '#94A3B8' }}>মেডিসিন ও হৃদরোগ বিশেষজ্ঞ</div>
                        <div style={{ fontSize: 10, color: '#F59E0B', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 3, marginTop: 2 }}>
                          ★ 4.9 (420+ রিভিউ)
                        </div>
                      </div>
                    </div>

                    {/* Time Slot Picker inside Phone */}
                    <div style={{ fontSize: 10, color: '#CBD5E1', marginBottom: 6, fontWeight: 700 }}>সময় নির্বাচন করুন:</div>
                    <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                      <span style={{ fontSize: 10, background: 'rgba(255,255,255,0.06)', color: '#94A3B8', padding: '4px 8px', borderRadius: 8, flex: 1, textAlign: 'center' }}>১০:৩০ AM</span>
                      <span style={{ fontSize: 10, background: '#10B981', color: 'white', padding: '4px 8px', borderRadius: 8, flex: 1, textAlign: 'center', fontWeight: 800 }}>০২:৩০ PM</span>
                      <span style={{ fontSize: 10, background: 'rgba(255,255,255,0.06)', color: '#94A3B8', padding: '4px 8px', borderRadius: 8, flex: 1, textAlign: 'center' }}>০৬:০০ PM</span>
                    </div>

                    {/* Action Button inside Phone */}
                    <div style={{ background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)', color: 'white', borderRadius: 10, padding: '8px', fontSize: 11, fontWeight: 800, textAlign: 'center' }}>
                      বুকিং কনফার্ম করুন ➔
                    </div>
                  </div>

                  {/* Status Indicator */}
                  <div style={{ background: 'rgba(52, 211, 153, 0.08)', borderRadius: 12, padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10, border: '1px dashed rgba(52, 211, 153, 0.3)' }}>
                    <IconClock size={16} color="#34D399" />
                    <span style={{ fontSize: 10, color: '#A7F3D0', fontWeight: 600 }}>ইনস্ট্যান্ট কনফার্মেশন ও এসএমএস অ্যালার্ট</span>
                  </div>
                </div>
              </div>
            </Col>

            {/* Right: Modern Professional Content */}
            <Col lg={7} className="appointment-cta-content" style={{ padding: '32px clamp(20px, 3vw, 50px)', position: 'relative', zIndex: 3 }}>
              
              {/* Badge */}
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                background: 'rgba(52, 211, 153, 0.12)', color: '#6EE7B7',
                padding: '6px 16px', borderRadius: 99, fontSize: 13, fontWeight: 700,
                marginBottom: 20, border: '1px solid rgba(52, 211, 153, 0.25)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
              }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#34D399', boxShadow: '0 0 10px #34D399', animation: 'pulse 2s infinite' }} />
                সহজ ডক্টর বুকিং সেবা
              </div>

              {/* Heading */}
              <h2 style={{
                fontWeight: 900,
                fontSize: 'clamp(28px, 4vw, 44px)',
                color: 'white',
                marginBottom: 18,
                lineHeight: 1.25,
                letterSpacing: '-0.02em',
                fontFamily: "'Hind Siliguri', sans-serif"
              }}>
                <span>সহজেই সেরা ডাক্তারের</span> <br />
                <span style={{
                  background: 'linear-gradient(135deg, #34D399 0%, #A7F3D0 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  display: 'inline-block'
                }}>অ্যাপয়েন্টমেন্ট নিন</span>
              </h2>

              {/* Subtitle */}
              <p className="cta-desc" style={{
                fontSize: 16, color: 'rgba(226, 232, 240, 0.88)',
                lineHeight: 1.7, marginBottom: 32, fontWeight: 400,
                maxWidth: 520, fontFamily: "'Hind Siliguri', sans-serif"
              }}>
                দীর্ঘ লাইনে দাঁড়িয়ে থাকার দিন শেষ। এখন আপনার স্মার্টফোন থেকেই বুক করুন পছন্দের বিশেষজ্ঞ ডাক্তারের অ্যাপয়েন্টমেন্ট।
              </p>

              {/* 2x2 Glass Feature Cards */}
              <div className="cta-features-grid" style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 16,
                marginBottom: 36
              }}>
                {[
                  { title: 'দ্রুত বুকিং', desc: 'মাত্র ৩০ সেকেন্ডে অ্যাপয়েন্টমেন্ট', icon: <IconClock /> },
                  { title: 'নিরাপদ সেবা', desc: '100% ভেরিফাইড প্রফেশনাল', icon: <IconShieldCheck /> },
                  { title: 'সহজ ট্র্যাকিং', desc: 'লাইভ স্ট্যাটাস আপডেট পান', icon: <IconDeviceMobile /> },
                  { title: 'স্মার্ট রিমাইন্ডার', desc: 'এসএমএস ও পুশ নোটিফিকেশন', icon: <IconCalendar /> }
                ].map((item, i) => (
                  <div key={i} className="cta-feature-card" style={{
                    display: 'flex', alignItems: 'center', gap: 14,
                    background: 'rgba(255, 255, 255, 0.05)',
                    backdropFilter: 'blur(12px)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: 16, padding: '14px 16px',
                    transition: 'all 0.3s ease'
                  }}>
                    <div style={{
                      width: 42, height: 42, borderRadius: 12,
                      background: 'linear-gradient(135deg, rgba(52,211,153,0.2) 0%, rgba(16,185,129,0.1) 100%)',
                      color: '#34D399', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0, border: '1px solid rgba(52,211,153,0.3)'
                    }}>
                      {React.cloneElement(item.icon, { size: 20, stroke: 2.2 })}
                    </div>
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontSize: 15, fontWeight: 800, color: 'white', marginBottom: 2, fontFamily: "'Hind Siliguri', sans-serif" }}>{item.title}</div>
                      <div style={{ fontSize: 12, color: 'rgba(203, 213, 225, 0.85)', fontWeight: 500, fontFamily: "'Hind Siliguri', sans-serif" }}>{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Action Buttons & Social Proof */}
              <div className="cta-actions-row" style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  onClick={() => navigate('/doctors')}
                  style={{
                    background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                    color: '#FFFFFF', border: 'none', borderRadius: 16,
                    padding: '16px 36px', fontWeight: 800, fontSize: 16, cursor: 'pointer',
                    display: 'inline-flex', alignItems: 'center', gap: 10,
                    boxShadow: '0 12px 30px rgba(16,185,129,0.35)', transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    fontFamily: "'Hind Siliguri', sans-serif"
                  }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 18px 40px rgba(16,185,129,0.45)' }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 12px 30px rgba(16,185,129,0.35)' }}
                >
                  বুক করুন <IconArrowRight size={20} stroke={2.5} />
                </button>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(255, 255, 255, 0.05)', padding: '10px 18px', borderRadius: 16, border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                   <div style={{ display: 'flex' }}>
                      {[1, 2, 3].map(i => (
                        <div key={i} style={{ width: 32, height: 32, borderRadius: '50%', border: '2px solid #064E3B', marginLeft: i > 1 ? -10 : 0, overflow: 'hidden', background: '#334155' }}>
                           <OptimizedImage src={i === 1 ? '/images/doctor-hero-centered.png' : i === 2 ? '/images/doctor-premium.png' : '/images/login_banner_guy.png'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                      ))}
                   </div>
                   <div style={{ fontSize: 13, color: 'rgba(226, 232, 240, 0.9)', fontWeight: 600, textAlign: 'left', fontFamily: "'Hind Siliguri', sans-serif" }}>
                      <span style={{ color: '#34D399', fontWeight: 900, fontSize: 14 }}>৫০০০+</span> <span>রোগী যুক্ত হয়েছেন</span>
                   </div>
                </div>
              </div>
            </Col>
          </Row>
        </div>
      </Container>

      <style>{`
        @keyframes floatY {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-12px); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.2); }
        }
        .cta-feature-card:hover {
          background: rgba(255, 255, 255, 0.1) !important;
          border-color: rgba(52, 211, 153, 0.4) !important;
          transform: translateY(-3px);
        }
      `}</style>
    </section>
  )
}

// ─── WHY CHOOSE US ────────────────────────────────────────────────────────────
function WhyChooseUs() {
  const navigate = useNavigate()
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    setIsMobile(window.innerWidth <= 768)
    const handleResize = () => setIsMobile(window.innerWidth <= 768)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const features = [
    { icon: <IconShieldCheck size={32} />, title: 'যাচাইকৃত ডাক্তার', desc: 'অভিজ্ঞ ও নিবন্ধিত বিশেষজ্ঞ ডাক্তার' },
    { icon: <IconCalendar size={32} />, title: 'নিরাপদ বুকিং', desc: 'আপনার সময় ও গোপনীয়তা আমাদের দায়িত্ব' },
    { icon: <IconStethoscope size={32} />, title: 'সহজ ও দ্রুত', desc: 'কয়েক ক্লিকে সেরা সেবা নিশ্চিত করুন' },
    { icon: <IconHeadset size={32} />, title: '২৪/৭ সহায়তা', desc: 'জরুরি প্রয়োজনে আমরা আছি আপনার সাথে' },
    { icon: <IconLock size={32} />, title: 'তথ্য সুরক্ষা', desc: 'আপনার সকল তথ্য এনক্রিপ্টেড ও সুরক্ষিত' },
  ]

  return (
    <section style={{ padding: '14px 0', background: 'radial-gradient(circle at bottom left, #F8FAFC 0%, #FFFFFF 50%)', position: 'relative', overflow: 'hidden' }}>
      {/* Decorative background element */}
      <div style={{ position: 'absolute', top: '10%', right: '-5%', width: '30%', height: '40%', background: 'rgba(0,168,140,0.02)', borderRadius: '40% 60% 30% 70% / 60% 30% 70% 40%', filter: 'blur(60px)' }} />

      <Container>
        <div className="text-center" style={{ position: 'relative', zIndex: 2, marginBottom: 16 }}>
          <span style={{ background: '#D1FAE5', color: '#065F46', fontSize: 13, fontWeight: 700, padding: '6px 16px', borderRadius: 99, display: 'inline-block', marginBottom: 16 }}>
            কেন আমাদের বেছে নিবেন?
          </span>
          <h2 style={{ fontWeight: 900, fontSize: 'clamp(28px, 4vw, 40px)', color: '#0F172A', marginBottom: 20, letterSpacing: '-0.02em' }}>
            বিশ্বস্ত ও নির্ভরযোগ্য সেবার অঙ্গীকার
          </h2>
          <div style={{ width: 60, height: 4, background: 'linear-gradient(90deg, #00A88C, #059669)', borderRadius: 2, margin: '0 auto' }} />
        </div>

        {isMobile ? (
          <Swiper
            spaceBetween={16}
            slidesPerView={1.2}
            loop={false}
            style={{ padding: '16px 4px 20px', margin: '0 -8px' }}
            className="why-choose-swiper-mobile"
          >
            {features.map((item, i) => (
              <SwiperSlide key={i} style={{ height: 'auto' }}>
                <div
                  className="why-choose-card"
                  onClick={() => navigate('/doctors')}
                  style={{
                    textAlign: 'center',
                    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                    background: '#FFFFFF',
                    border: '2px solid rgba(0, 168, 140, 0.18)',
                    borderRadius: 7,
                    padding: '32px 24px',
                    boxShadow: '0 10px 30px rgba(0, 168, 140, 0.04)',
                    height: '100%',
                    cursor: 'pointer'
                  }}
                >
                  <div className="why-choose-icon-box" style={{
                    width: 90, height: 90, borderRadius: '24px',
                    background: '#F0FDFA', color: '#00A88C',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: '0 10px 30px rgba(0,168,140,0.08)',
                    position: 'relative',
                    margin: '0 auto 20px',
                    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}>
                    {/* Subtle Glow Behind Icon */}
                    <div style={{ position: 'absolute', width: '100%', height: '100%', background: '#00A88C', opacity: 0.08, borderRadius: 'inherit', filter: 'blur(10px)' }} />
                    {item.icon}
                  </div>
                  <h5 style={{ fontWeight: 900, fontSize: 19, color: '#0F172A', marginBottom: 12, fontFamily: "'Inter', sans-serif" }}>{item.title}</h5>
                  <p style={{ color: '#64748B', fontSize: 15, lineHeight: 1.7, maxWidth: 220, margin: '0 auto', fontWeight: 500 }}>{item.desc}</p>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        ) : (
          <Row className="why-choose-row g-3 justify-content-center" style={{ position: 'relative', zIndex: 2 }}>
            {features.map((item, i) => (
              <Col key={i} xs={12} sm={6} lg={true} className="why-choose-col">
                <div
                  className="why-choose-card"
                  onClick={() => navigate('/doctors')}
                  style={{
                    textAlign: 'center',
                    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                    background: '#FFFFFF',
                    border: '2px solid rgba(0, 168, 140, 0.15)',
                    borderRadius: 7,
                    padding: '36px 24px',
                    boxShadow: '0 10px 30px rgba(0, 168, 140, 0.04)',
                    height: '100%',
                    cursor: 'pointer'
                  }}
                >
                  <div className="why-choose-icon-box" style={{
                    width: 90, height: 90, borderRadius: '24px',
                    background: '#F0FDFA', color: '#00A88C',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: '0 10px 30px rgba(0,168,140,0.08)',
                    position: 'relative',
                    margin: '0 auto 20px',
                    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}>
                    {/* Subtle Glow Behind Icon */}
                    <div style={{ position: 'absolute', width: '100%', height: '100%', background: '#00A88C', opacity: 0.08, borderRadius: 'inherit', filter: 'blur(10px)' }} />
                    {item.icon}
                  </div>
                  <h5 style={{ fontWeight: 900, fontSize: 19, color: '#0F172A', marginBottom: 12, fontFamily: "'Inter', sans-serif" }}>{item.title}</h5>
                  <p style={{ color: '#64748B', fontSize: 15, lineHeight: 1.7, maxWidth: 220, margin: '0 auto', fontWeight: 500 }}>{item.desc}</p>
                </div>
              </Col>
            ))}
          </Row>
        )}

        <div className="text-center" style={{ position: 'relative', zIndex: 2, marginTop: 16 }}>
          <button
            onClick={() => navigate('/doctors')}
            style={{
              background: 'linear-gradient(135deg, #00A88C 0%, #00796B 100%)', color: 'white', border: 'none', borderRadius: 18,
              padding: '18px 54px', fontWeight: 800, fontSize: 18, cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: 14,
              boxShadow: '0 15px 35px rgba(0,168,140,0.25)', transition: 'all 0.3s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px) scale(1.02)'; e.currentTarget.style.boxShadow = '0 20px 45px rgba(0,168,140,0.35)' }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 15px 35px rgba(0,0,0,0.1)' }}
          >
            ডাক্তার বুকিং সহজে <IconArrowRight size={22} />
          </button>
        </div>
      </Container>
    </section>
  )
}

// ─── REGISTRATION CARDS (PIC 1 EXECUTIVE STYLE) ──────────────────────────────
// ─── REGISTRATION / STEP-BY-STEP CARDS (MADE SIMPLE DESIGN) ──────────────────────
function RegistrationCards() {
  const navigate = useNavigate()

  const steps = [
    {
      stepNum: 'STEP 01',
      title: 'Doctor Registration',
      subTitle: 'ডাক্তার হিসেবে যুক্ত হোন',
      desc: 'আপনার প্রাকটিস পরিচালনা করুন এবং রোগীদের ডিজিটাল সেবা দিন।',
      link: '/register-doctor',
      icon: (
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#00B875" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="7" r="4" />
          <path d="M5.5 21v-2a6.5 6.5 0 0 1 13 0v2" />
        </svg>
      ),
    },
    {
      stepNum: 'STEP 02',
      title: 'Hospital Registration',
      subTitle: 'হাসপাতাল পার্টনার হোন',
      desc: 'আপনার হাসপাতালের তথ্য যুক্ত করুন এবং অ্যাপয়েন্টমেন্ট ম্যানেজ করুন।',
      link: '/register-hospital',
      icon: (
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#00B875" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <line x1="12" y1="8" x2="12" y2="16" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      ),
    },
    {
      stepNum: 'STEP 03',
      title: 'Patient Registration',
      subTitle: 'পেশেন্ট হিসেবে যুক্ত হোন',
      desc: 'ডাক্তার খুঁজুন এবং সহজেই অনলাইনে অ্যাপয়েন্টমেন্ট বুক করুন।',
      link: '/register-patient',
      icon: (
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#00B875" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="10" cy="7" r="4" />
          <path d="M3.5 21v-2a6.5 6.5 0 0 1 13 0v2" />
          <polyline points="16 11 18 13 22 9" />
        </svg>
      ),
    }
  ]

  return (
    <section className="registration-section" style={{ padding: '36px 0 28px', background: '#F8FAFC' }}>
      <Container>
        {/* Title Header */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <h2 style={{
            fontSize: 'clamp(26px, 3.8vw, 36px)',
            fontWeight: 800,
            color: '#0F172A',
            marginBottom: 8,
            fontFamily: "'Inter', sans-serif"
          }}>
            সহজ ৩টি ধাপে যুক্ত হোন
          </h2>
          <p style={{
            fontSize: 15,
            color: '#64748B',
            fontWeight: 400,
            maxWidth: 560,
            margin: '0 auto',
            fontFamily: "'Hind Siliguri', sans-serif"
          }}>
            ডাক্তার, হাসপাতাল এবং রোগী — সবার জন্য ডিজিটাল স্বাস্থ্যসেবা
          </p>
        </div>

        {/* Dark Navy Box Container */}
        <div style={{
          background: '#0B192C',
          borderRadius: 8,
          boxShadow: '0 20px 45px -10px rgba(11, 25, 44, 0.3)',
          overflow: 'hidden',
          position: 'relative'
        }}>
          <div className="pic1-steps-grid">
            {steps.map((item, i) => (
              <div
                key={i}
                className="pic1-step-col"
                onClick={() => navigate(item.link)}
                style={{
                  cursor: 'pointer',
                  padding: '42px 32px 38px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  position: 'relative',
                  transition: 'background 0.3s ease'
                }}
              >
                {/* Step Tag */}
                <span style={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: '#00B875',
                  letterSpacing: '2px',
                  marginBottom: 24,
                  textTransform: 'uppercase',
                  fontFamily: "'Inter', sans-serif"
                }}>
                  {item.stepNum}
                </span>

                {/* Icon Box */}
                <div style={{
                  marginBottom: 24,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: 56,
                  transition: 'transform 0.3s ease'
                }} className="pic1-icon-wrap">
                  {item.icon}
                </div>

                {/* English Title */}
                <h3 style={{
                  fontSize: 18,
                  fontWeight: 800,
                  color: '#FFFFFF',
                  marginBottom: 8,
                  fontFamily: "'Inter', sans-serif"
                }}>
                  {item.title}
                </h3>

                {/* Bangla Subtitle Pill */}
                <span style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#FFFFFF',
                  background: '#00B875',
                  padding: '4px 14px',
                  borderRadius: 4,
                  marginBottom: 14,
                  display: 'inline-block',
                  fontFamily: "'Hind Siliguri', sans-serif"
                }}>
                  {item.subTitle}
                </span>

                {/* Description */}
                <p style={{
                  fontSize: 13,
                  color: '#94A3B8',
                  lineHeight: 1.6,
                  margin: 0,
                  fontWeight: 400,
                  fontFamily: "'Hind Siliguri', sans-serif"
                }}>
                  {item.desc}
                </p>

                {/* Arrow connector between columns (desktop horizontal / mobile vertical) */}
                {i < steps.length - 1 && (
                  <>
                    <div className="pic1-step-connector d-none d-md-flex">
                      <IconChevronRight size={14} color="#00B875" />
                    </div>
                    <div className="pic1-step-connector-mobile d-flex d-md-none">
                      <IconChevronDown size={16} color="#00B875" />
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Primary CTA Button Below Box */}
        <div className="reg-cta-btn-wrapper" style={{ textAlign: 'center', marginTop: 28, marginBottom: 20 }}>
          <button
            onClick={() => navigate('/register')}
            style={{
              background: '#00B875',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: 8,
              padding: '14px 42px',
              fontWeight: 800,
              fontSize: 15,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 8px 24px rgba(0, 184, 117, 0.3)',
              transition: 'all 0.3s ease',
              fontFamily: "'Hind Siliguri', sans-serif"
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.background = '#009E64' }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.background = '#00B875' }}
          >
            <span>এখনই নিবন্ধন শুরু করুন</span>
            <IconArrowRight size={18} stroke={2.5} />
          </button>
        </div>
      </Container>

      <style>{`
        .pic1-steps-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
        }
        @media (max-width: 767px) {
          .reg-cta-btn-wrapper {
            margin-bottom: 32px !important;
            margin-top: 24px !important;
          }
          .registration-section {
            padding-bottom: 44px !important;
          }
        }
        .pic1-step-col {
          border-right: 1px solid rgba(255, 255, 255, 0.08);
        }
        .pic1-step-col:last-child {
          border-right: none;
        }
        .pic1-step-col:hover {
          background: rgba(255, 255, 255, 0.03);
        }
        .pic1-step-col:hover .pic1-icon-wrap {
          transform: translateY(-4px) scale(1.08);
        }
        .pic1-step-connector {
          position: absolute;
          right: -14px;
          top: 50%;
          transform: translateY(-50%);
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: #0B192C;
          border: 1px solid rgba(0, 184, 117, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 10;
        }
        @media (max-width: 860px) {
          .pic1-steps-grid {
            grid-template-columns: 1fr;
          }
          .pic1-step-col {
            border-right: none;
            border-bottom: 1.5px dashed rgba(0, 184, 117, 0.35);
            padding: 34px 20px 42px;
          }
          .pic1-step-col:last-child {
            border-bottom: none;
            padding-bottom: 34px;
          }
          .pic1-step-connector {
            display: none;
          }
          .pic1-step-connector-mobile {
            position: absolute;
            bottom: -15px;
            left: 50%;
            transform: translateX(-50%);
            width: 30px;
            height: 30px;
            border-radius: 50%;
            background: #0B192C;
            border: 1.5px solid #00B875;
            box-shadow: 0 4px 14px rgba(0, 184, 117, 0.45);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10;
          }
        }
      `}</style>
    </section>
  )
}

// ─── DIGITAL DASHBOARD BANNER (PIC 2 REFERENCE STYLE) ──────────────────────
function DigitalDashboardBanner() {
  const navigate = useNavigate()

  const features = [
    {
      icon: <IconCalendar size={22} stroke={2.2} />,
      title: 'ডিজিটাল অ্যাপয়েন্টমেন্ট',
      subtitle: 'অনলাইন স্লট বুকিং ও পেশেন্ট হিস্ট্রি',
      link: '/services'
    },
    {
      icon: <IconFileText size={22} stroke={2.2} />,
      title: 'স্মার্ট ই-প্রেসক্রিপশন',
      subtitle: '৫০,০০০+ ড্রাগ ডিরেক্টরি ও প্রেসক্রিপশন প্রিন্ট',
      link: '/services'
    },
    {
      icon: <IconBell size={22} stroke={2.2} />,
      title: 'স্বয়ংক্রিয় SMS রিমাইন্ডার',
      subtitle: 'রোগীর অনুপস্থিতি ও মিসড ভিজিট রোধের ব্যবস্থা',
      link: '/services'
    },
    {
      icon: <IconActivity size={22} stroke={2.2} />,
      title: 'লাইভ কিউ স্মার্ট টিভি',
      subtitle: 'ওয়েটিং রুমে রিয়েল-টাইম সিরিয়াল ও নেক্সট কল',
      link: '/services'
    },
    {
      icon: <IconBuildingHospital size={22} stroke={2.2} />,
      title: 'ডক্টর ও চেম্বার পেজ',
      subtitle: 'গুগল ও সোশ্যাল মিডিয়া থেকে সরাসরি পেশেন্ট বুকিং',
      link: '/services'
    },
    {
      icon: <IconChartBar size={22} stroke={2.2} />,
      title: 'দৈনিক আয়-ব্যয় রিপোর্ট',
      subtitle: 'রোগী দেখা ও কনসালটেন্সি ফি লাইভ হিসাব',
      link: '/services'
    }
  ]

  return (
    <section className="dashboard-promo-section">
      <Container>
        {/* Title Header */}
        <div className="dashboard-promo-header">
          <h2 className="dashboard-promo-title">
            আপনার চেম্বার হোক <span style={{ color: '#059669' }}>সম্পূর্ণ ডিজিটাল</span>
          </h2>
          <p className="dashboard-promo-subtitle">
            অ্যাপয়েন্টমেন্ট থেকে ই-প্রেসক্রিপশন — সব এক স্মার্ট ড্যাশবোর্ডে
          </p>
        </div>

        {/* Feature Cards Grid (1 col on mobile, 2 cols on tablet, 3 cols on desktop) */}
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <Row className="g-3 g-md-4 justify-content-center mb-3 mb-md-4">
            {features.map((item, i) => (
              <Col key={i} xs={12} sm={6} lg={4}>
                <div
                  className="dashboard-feature-card"
                  onClick={() => navigate(item.link || '/services')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter') navigate(item.link || '/services') }}
                >
                  <div className="dash-feat-top-bar">
                    <div className="dashboard-feature-icon-badge">
                      {item.icon}
                    </div>
                    <div className="dash-feat-arrow-box">
                      <IconArrowUpRight size={15} stroke={2.4} />
                    </div>
                  </div>
                  <h4 className="dashboard-feature-title">
                    {item.title}
                  </h4>
                  <p className="dashboard-feature-sub">
                    {item.subtitle}
                  </p>
                </div>
              </Col>
            ))}
          </Row>

          {/* Slim Trust Strip */}
          <div className="dash-trust-strip">
            <span className="trust-item">
              <IconCheck size={14} style={{ color: '#059669', strokeWidth: 3 }} />
              স্মার্ট টিভি ও পিসিতে চলে
            </span>
            <span className="trust-divider">•</span>
            <span className="trust-item">
              <IconCheck size={14} style={{ color: '#059669', strokeWidth: 3 }} />
              তাত্ক্ষণিক ক্লাউড সেটআপ
            </span>
            <span className="trust-divider">•</span>
            <span className="trust-item">
              <IconCheck size={14} style={{ color: '#059669', strokeWidth: 3 }} />
              মোবাইল ফ্রেন্ডলি পোর্টাল
            </span>
            <span className="trust-divider">•</span>
            <span className="trust-item">
              <IconCheck size={14} style={{ color: '#059669', strokeWidth: 3 }} />
              ১০০% সুরক্ষিত পেশেন্ট ডাটা
            </span>
          </div>
        </div>

        {/* Action Buttons (Side by side) */}
        <div className="dash-banner-btns-row">
          <button
            onClick={() => navigate('/services')}
            className="dash-banner-primary-btn"
          >
            <span>সব ফিচার দেখুন</span>
            <IconArrowRight size={17} stroke={2.5} />
          </button>

          <button
            onClick={() => navigate('/register')}
            className="dash-banner-secondary-btn"
          >
            <span>ফ্রি অ্যাকাউন্ট খুলুন</span>
          </button>
        </div>
      </Container>

      <style>{`
        .dashboard-promo-section {
          background: radial-gradient(100% 70% at 50% 0%, #ECFDF5 0%, #F6FAF7 50%, #FFFFFF 100%);
          padding: 48px 0 52px;
          color: #0F172A;
          position: relative;
          overflow: hidden;
        }

        .dashboard-promo-header {
          text-align: center;
          margin-bottom: 32px;
        }

        .dashboard-promo-title {
          font-size: clamp(22px, 3.4vw, 34px);
          font-weight: 900;
          color: #0F172A;
          margin-bottom: 8px;
          font-family: 'Hind Siliguri', 'Inter', sans-serif;
          letter-spacing: -0.3px;
          line-height: 1.3;
        }

        .dashboard-promo-subtitle {
          font-size: 15px;
          color: #64748B;
          font-weight: 500;
          max-width: 580px;
          margin: 0 auto;
          font-family: 'Hind Siliguri', sans-serif;
          line-height: 1.5;
        }

        .dashboard-feature-card {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 18px;
          padding: 26px 24px;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          text-align: left;
          transition: all 0.28s cubic-bezier(0.16, 1, 0.3, 1);
          height: 100%;
          box-shadow: 0 4px 18px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.02);
          cursor: pointer;
          position: relative;
        }

        .dashboard-feature-card:hover {
          background: #FFFFFF !important;
          border-color: #059669 !important;
          transform: translateY(-5px);
          box-shadow: 0 16px 36px -6px rgba(5, 150, 105, 0.14), 0 4px 12px rgba(15, 23, 42, 0.04) !important;
        }

        .dash-feat-top-bar {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 16px;
        }

        .dashboard-feature-icon-badge {
          width: 48px;
          height: 48px;
          background: #ECFDF5;
          color: #059669;
          border: 1px solid #A7F3D0;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: all 0.25s ease;
        }

        .dashboard-feature-card:hover .dashboard-feature-icon-badge {
          background: #059669;
          color: #FFFFFF;
          border-color: #059669;
          transform: scale(1.06);
          box-shadow: 0 6px 16px rgba(5, 150, 105, 0.28);
        }

        .dash-feat-arrow-box {
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          color: #94A3B8;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.22s ease;
        }

        .dashboard-feature-card:hover .dash-feat-arrow-box {
          background: #ECFDF5;
          border-color: #A7F3D0;
          color: #059669;
          transform: translate(2px, -2px);
        }

        .dashboard-feature-title {
          font-size: 16.5px;
          font-weight: 800;
          color: #0F172A;
          margin: 0 0 6px 0;
          font-family: 'Hind Siliguri', sans-serif;
          line-height: 1.35;
          letter-spacing: -0.2px;
          transition: color 0.2s ease;
        }

        .dashboard-feature-card:hover .dashboard-feature-title {
          color: #059669;
        }

        .dashboard-feature-sub {
          font-size: 13.5px;
          color: #64748B;
          margin: 0;
          font-weight: 400;
          font-family: 'Hind Siliguri', sans-serif;
          line-height: 1.55;
        }

        .dash-trust-strip {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 10px 18px;
          margin: 26px auto 24px;
          padding: 10px 22px;
          background: rgba(255, 255, 255, 0.85);
          backdrop-filter: blur(8px);
          border: 1px dashed #A7F3D0;
          border-radius: 999px;
          max-width: 800px;
          font-size: 13px;
          color: #334155;
          font-weight: 600;
          font-family: 'Hind Siliguri', sans-serif;
          box-shadow: 0 2px 8px rgba(5, 150, 105, 0.04);
        }
        }

        .trust-item {
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }

        .trust-divider {
          color: #CBD5E1;
          font-size: 10px;
        }

        .dash-banner-btns-row {
          display: flex;
          justify-content: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .dash-banner-primary-btn {
          background: #059669;
          color: #FFFFFF;
          border: none;
          border-radius: 8px;
          padding: 11px 26px;
          font-weight: 800;
          font-size: 14.5px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          box-shadow: 0 6px 18px rgba(5, 150, 105, 0.22);
          transition: all 0.25s ease;
          font-family: 'Hind Siliguri', sans-serif;
        }

        .dash-banner-primary-btn:hover {
          background: #047857;
          transform: translateY(-2px);
        }

        .dash-banner-secondary-btn {
          background: #FFFFFF;
          color: #059669;
          border: 1.5px solid #059669;
          border-radius: 8px;
          padding: 11px 24px;
          font-weight: 700;
          font-size: 14.5px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          box-shadow: 0 3px 10px rgba(5, 150, 105, 0.06);
          transition: all 0.25s ease;
          font-family: 'Hind Siliguri', sans-serif;
        }

        .dash-banner-secondary-btn:hover {
          background: #E8F8F2;
          transform: translateY(-2px);
        }

        @media (max-width: 767px) {
          .dashboard-promo-section {
            padding: 28px 0 30px !important;
          }

          .dashboard-promo-header {
            margin-bottom: 20px !important;
          }

          .dashboard-promo-title {
            font-size: 20px !important;
            line-height: 1.3 !important;
            margin-bottom: 6px !important;
          }

          .dashboard-promo-subtitle {
            font-size: 12.5px !important;
            line-height: 1.45 !important;
            padding: 0 8px;
          }

          .dashboard-feature-card {
            padding: 18px 18px !important;
            border-radius: 16px !important;
            border: 1px solid #E2E8F0 !important;
            box-shadow: 0 3px 12px rgba(15, 23, 42, 0.04) !important;
          }

          .dash-feat-top-bar {
            margin-bottom: 12px !important;
          }

          .dashboard-feature-icon-badge {
            width: 42px !important;
            height: 42px !important;
            border-radius: 12px !important;
          }

          .dashboard-feature-icon-badge svg {
            width: 20px !important;
            height: 20px !important;
          }

          .dash-feat-arrow-box {
            width: 28px !important;
            height: 28px !important;
          }

          .dashboard-feature-title {
            font-size: 15.5px !important;
            margin-bottom: 5px !important;
          }

          .dashboard-feature-sub {
            font-size: 12.5px !important;
            line-height: 1.5 !important;
            color: #64748B !important;
          }

          .dash-trust-strip {
            border-radius: 14px !important;
            padding: 10px 14px !important;
            font-size: 11.5px !important;
            gap: 6px 12px !important;
            margin: 18px auto 18px !important;
          }

          .trust-divider {
            display: none;
          }

          .dash-banner-btns-row {
            gap: 10px !important;
          }

          .dash-banner-primary-btn,
          .dash-banner-secondary-btn {
            font-size: 13.5px !important;
            padding: 9.5px 14px !important;
            flex: 1 1 45% !important;
            justify-content: center !important;
            white-space: nowrap !important;
          }
        }
      `}</style>
    </section>
  )
}

// ─── EXPLORE DIVISIONS / CITIES SECTION (REFERENCE IMAGE 2 DESIGN) ───────────
function BrowseByLocationSection({ popularDivisions = [], popularDistricts = [], popularUpazilas = [], stats = {} }) {
  const navigate = useNavigate()
  const [showLocationModal, setShowLocationModal] = useState(false)
  const [drillStep, setDrillStep] = useState('divisions') // 'divisions' | 'districts' | 'upazilas' | 'unions'
  const [activeDivision, setActiveDivision] = useState(null)
  const [activeDistrict, setActiveDistrict] = useState(null)
  const [activeUpazila, setActiveUpazila] = useState(null)
  const [locationSearch, setLocationSearch] = useState('')

  // Locations Cascade Hook (Powers instant caching & chained fetching)
  const {
    districts: cascadeDistricts,
    upazilas: cascadeUpazilas,
    unions: cascadeUnions,
    setSelectedDivision,
    setSelectedDistrict,
    setSelectedUpazila,
    setSelectedUnion,
    loadingDistricts,
    loadingUpazilas,
    loadingUnions
  } = useLocations()

  // Bottom sheet swipe down to dismiss refs & handlers (Specialties Style)
  const sheetRef = useRef(null)
  const overlayRef = useRef(null)
  const locationBodyRef = useRef(null)
  const sheetTouchStartY = useRef(0)
  const sheetCurrentY = useRef(0)
  const isSheetDragging = useRef(false)
  const [isLocationSheetExpanded, setIsLocationSheetExpanded] = useState(false)
  const isLocationSheetExpandedRef = useRef(false)
  const lastLocationDragEndTimeRef = useRef(0)

  useEffect(() => {
    isLocationSheetExpandedRef.current = isLocationSheetExpanded
  }, [isLocationSheetExpanded])

  const resetDrillState = () => {
    setDrillStep('divisions')
    setActiveDivision(null)
    setActiveDistrict(null)
    setActiveUpazila(null)
    setSelectedDivision('')
    setSelectedDistrict('')
    setSelectedUpazila('')
    setSelectedUnion('')
    setLocationSearch('')
  }

  const closeLocationModal = useCallback(() => {
    animateBottomSheetClose({
      sheetRef,
      overlayRef,
      onDone: () => {
        setShowLocationModal(false)
        setIsLocationSheetExpanded(false)
        isLocationSheetExpandedRef.current = false
        resetDrillState()
      },
    })
  }, [])

  // ── YOUTUBE-STYLE 2-STAGE SNAP & SCROLL-AWARE FORCE-DISMISS GESTURES FOR LOCATION MODAL ──
  useBottomSheetGestures({
    isOpen: showLocationModal,
    sheetRef,
    overlayRef,
    bodyRef: locationBodyRef,
    isExpandedRef: isLocationSheetExpandedRef,
    setIsExpanded: setIsLocationSheetExpanded,
    lastDragEndTimeRef: lastLocationDragEndTimeRef,
    onClose: closeLocationModal,
    handleSelectors: ['.bbl-sheet-drag-zone', '.bbl-popup-header'],
    excludeSelectors: ['.bbl-popup-header button', '.bbl-popup-breadcrumb-bar'],
    mobileOnly: true,
  })

  const handleSheetTouchStart = () => {}
  const handleSheetTouchMove = () => {}
  const handleSheetTouchEnd = () => {}

  // Stepper handlers
  const handleSelectDivision = (div) => {
    setActiveDivision(div)
    setActiveDistrict(null)
    setActiveUpazila(null)
    setSelectedDivision(String(div.id))
    setSelectedDistrict('')
    setSelectedUpazila('')
    setSelectedUnion('')
    setDrillStep('districts')
    setLocationSearch('')
  }

  const handleSelectDistrict = (dist) => {
    setActiveDistrict(dist)
    setActiveUpazila(null)
    setSelectedDistrict(String(dist.id))
    setSelectedUpazila('')
    setSelectedUnion('')
    setDrillStep('upazilas')
    setLocationSearch('')
  }

  const handleSelectUpazila = (upaz) => {
    setActiveUpazila(upaz)
    setSelectedUpazila(String(upaz.id))
    setSelectedUnion('')
    setDrillStep('unions')
    setLocationSearch('')
  }

  const handleSelectUnion = (union) => {
    closeLocationModal()
    const queryParts = []
    if (activeDivision?.id) queryParts.push(`division_id=${activeDivision.id}`)
    if (activeDistrict?.id) queryParts.push(`district_id=${activeDistrict.id}`)
    if (activeUpazila?.id) queryParts.push(`upazila_id=${activeUpazila.id}`)
    if (union?.id) queryParts.push(`union_id=${union.id}`)
    const qs = queryParts.length ? `?${queryParts.join('&')}` : ''
    navigate(`/doctors${qs}`)
  }

  const handleGoBack = () => {
    if (drillStep === 'unions') {
      setDrillStep('upazilas')
      setActiveUpazila(null)
      setSelectedUpazila('')
      setSelectedUnion('')
      setLocationSearch('')
    } else if (drillStep === 'upazilas') {
      setDrillStep('districts')
      setActiveDistrict(null)
      setSelectedDistrict('')
      setSelectedUpazila('')
      setSelectedUnion('')
      setLocationSearch('')
    } else if (drillStep === 'districts') {
      setDrillStep('divisions')
      setActiveDivision(null)
      setSelectedDivision('')
      setSelectedDistrict('')
      setSelectedUpazila('')
      setSelectedUnion('')
      setLocationSearch('')
    }
  }

  const handleViewAllAtDivision = () => {
    closeLocationModal()
    navigate(`/doctors?division_id=${activeDivision.id}`)
  }

  const handleViewAllAtDistrict = () => {
    closeLocationModal()
    navigate(`/doctors?division_id=${activeDivision.id}&district_id=${activeDistrict.id}`)
  }

  const handleViewAllAtUpazila = () => {
    closeLocationModal()
    navigate(`/doctors?division_id=${activeDivision.id}&district_id=${activeDistrict.id}&upazila_id=${activeUpazila.id}`)
  }

  // Prevent background scroll when modal is open
  useEffect(() => {
    if (showLocationModal) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [showLocationModal])

  const toBnNum = (n) => {
    if (n === null || n === undefined) return ''
    const enToBn = { '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪', '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯', '+': '+', ',': ',' }
    return String(n).replace(/[0-9]/g, d => enToBn[d] || d)
  }

  // Bengali name dictionary for districts
  const DISTRICT_NAME_BN = {
    'dhaka': 'ঢাকা', 'gazipur': 'গাজীপুর', 'narayanganj': 'নারায়ণগঞ্জ', 'munshiganj': 'মুন্সীগঞ্জ',
    'narsingdi': 'নরসিংদী', 'tangail': 'টাঙ্গাইল', 'manikganj': 'মানিকগঞ্জ', 'faridpur': 'ফরিদপুর',
    'madaripur': 'মাদারীপুর', 'gopalganj': 'গোপালগঞ্জ', 'rajbari': 'রাজবাড়ী', 'shariatpur': 'শরীয়তপুর',
    'kishoreganj': 'কিশোরগঞ্জ',
    'chittagong': 'চট্টগ্রাম', 'chattogram': 'চট্টগ্রাম', 'coxsbazar': 'কক্সবাজার', 'cumilla': 'কুমিল্লা',
    'noakhali': 'নোয়াখালী', 'feni': 'ফেনী', 'brahmanbaria': 'ব্রাহ্মণবাড়িয়া', 'chandpur': 'চাঁদপুর',
    'lakshmipur': 'লক্ষ্মীপুর', 'rangamati': 'রাঙ্গামাটি', 'khagrachhari': 'খাগড়াছড়ি', 'bandarban': 'বান্দরবান',
    'sylhet': 'সিলেট', 'moulvibazar': 'মৌলভীবাজার', 'habiganj': 'হবিগঞ্জ', 'sunamganj': 'সুনামগঞ্জ',
    'rajshahi': 'রাজশাহী', 'bogura': 'বগুড়া', 'pabna': 'পাবনা', 'sirajganj': 'সিরাজগঞ্জ',
    'naogaon': 'নওগাঁ', 'natore': 'নাটোর', 'chapainawabganj': 'চাঁপাইনবাবগঞ্জ', 'joypurhat': 'জয়পুরহাট',
    'khulna': 'খুলনা', 'jashore': 'যশোর', 'kushtia': 'কুষ্টিয়া', 'jhenaidah': 'ঝিনাইদহ',
    'satkhira': 'সাতক্ষীরা', 'bagerhat': 'বাগেরহাট', 'chuadanga': 'চুয়াডাঙ্গা', 'meherpur': 'মেহেরপুর',
    'narail': 'নড়াইল', 'magura': 'মাগুরা',
    'barishal': 'বরিশাল', 'barisal': 'বরিশাল', 'patuakhali': 'পটুয়াখালী', 'bhola': 'ভোলা',
    'pirojpur': 'পিরোজপুর', 'barguna': 'বরগুনা', 'jhalokati': 'ঝালকাঠি',
    'rangpur': 'রংপুর', 'dinajpur': 'দিনাজপুর', 'kurigram': 'কুড়িগ্রাম', 'gaibandha': 'গাইবান্ধা',
    'nilphamari': 'নীলফামারী', 'lalmonirhat': 'লালমনিরহাট', 'thakurgaon': 'ঠাকুরগাঁও', 'panchagarh': 'পঞ্চগড়',
    'mymensingh': 'ময়মনসিংহ', 'maimonshigh': 'ময়মনসিংহ', 'jamalpur': 'জামালপুর', 'netrokona': 'নেত্রকোণা', 'sherpur': 'শেরপুর',
  }

  // ── Dynamic Main 3 Featured Landmark Divisions with Backend Database Counts ──
  const mainDivisions = useMemo(() => {
    const configs = [
      {
        id: 1,
        bnName: 'ঢাকা বিভাগ',
        bnKey: 'ঢাকা',
        enName: 'Dhaka Division',
        searchKey: 'dhaka',
        img: '/images/dhaka_division_parliament.jpg'
      },
      {
        id: 2,
        bnName: 'সিলেট বিভাগ',
        bnKey: 'সিলেট',
        enName: 'Sylhet Division',
        searchKey: 'sylhet',
        img: '/images/sylhet_division_teagarden.jpg'
      },
      {
        id: 5,
        bnName: 'চট্টগ্রাম বিভাগ',
        bnKey: 'চট্টগ্রাম',
        enName: 'Chattogram Division',
        searchKey: 'chattogram',
        img: '/images/chattogram_division_sunset.jpg'
      }
    ]

    return configs.map(cfg => {
      // Find matching dynamic division record from backend (supports Bengali & English spellings in either name or bangla_name)
      const divData = popularDivisions?.find(d => {
        const rawName = (d.name || '').trim()
        const rawBn = (d.bangla_name || '').trim()
        const combinedLower = `${rawName} ${rawBn}`.toLowerCase()
        return combinedLower.includes(cfg.searchKey) ||
               rawName.includes(cfg.bnKey) ||
               rawBn.includes(cfg.bnKey) ||
               (cfg.searchKey === 'chattogram' && (combinedLower.includes('chattagram') || combinedLower.includes('chhatagram') || combinedLower.includes('chittagong')))
      })

      // Dynamic counts directly from database (always accurate hospital + doctor counts)
      const hCount = Number(divData?.hospitals_count || 0)
      const dCount = Number(divData?.doctors_count || 0)
      const countText = `${toBnNum(hCount)}টি হাসপাতাল`
      const doctorsCountText = dCount > 0 ? `${toBnNum(dCount)} জন ডাক্তার` : '০ জন ডাক্তার'

      // 100% Dynamic districts strictly from database for this division
      const dbDistricts = (divData?.districts || []).map(d => ({
        name: d.bangla_name || DISTRICT_NAME_BN[(d.slug || d.name || '').toLowerCase()] || d.name,
        slug: d.slug || (d.name || '').toLowerCase(),
        id: d.id,
      }))

      const displayDistricts = dbDistricts.slice(0, 2)
      const remainingCount = dbDistricts.length > 2 ? dbDistricts.length - 2 : 0

      if (remainingCount > 0) {
        displayDistricts.push({
          name: `+${toBnNum(remainingCount)} জেলা`,
          isMore: true
        })
      }

      return {
        id: divData?.id || cfg.id,
        divId: divData?.id || null,
        bnName: cfg.bnName,
        enName: cfg.enName,
        count: countText,
        doctorsCountText,
        searchKey: cfg.searchKey,
        img: cfg.img,
        districts: displayDistricts
      }
    })
  }, [popularDivisions])

  // Dynamic Divisions from backend (with zero static fake numbers or images)
  const allEightDivisions = useMemo(() => {
    if (Array.isArray(popularDivisions) && popularDivisions.length > 0) {
      return popularDivisions.map(div => {
        const rawBn = div.bangla_name || div.name || ''
        const bnName = rawBn.includes('বিভাগ') ? rawBn : `${rawBn} বিভাগ`
        const hCount = Number(div.hospitals_count || 0)
        const dCount = Number(div.doctors_count || 0)
        const distCount = Number(div.districts_count ?? (Array.isArray(div.districts) ? div.districts.length : 0))

        let subText = ''
        if (dCount > 0 && hCount > 0) {
          subText = `${toBnNum(dCount)} জন ডাক্তার • ${toBnNum(hCount)}টি হাসপাতাল`
        } else if (dCount > 0) {
          subText = `${toBnNum(dCount)} জন ডাক্তার • ${toBnNum(distCount)}টি জেলা`
        } else if (hCount > 0) {
          subText = `${toBnNum(hCount)}টি হাসপাতাল • ${toBnNum(distCount)}টি জেলা`
        } else {
          subText = distCount > 0 ? `${toBnNum(distCount)}টি জেলা সংযুক্ত` : 'সেবা শীঘ্রই আসছে'
        }

        return {
          id: div.id,
          name: bnName,
          enName: div.name ? `${div.name} Division` : '',
          slug: (div.name || '').toLowerCase(),
          hospitals: `${toBnNum(hCount)}টি হাসপাতাল`,
          doctors: `${toBnNum(dCount)} জন ডাক্তার`,
          districtsCount: `${toBnNum(distCount)}টি জেলা`,
          subText,
          hCount,
          dCount,
          distCount
        }
      })
    }

    // Fallback names of 8 divisions if popularDivisions not yet ready
    const fallbackNames = [
      { id: 1, name: 'ঢাকা বিভাগ', enName: 'Dhaka Division', slug: 'dhaka' },
      { id: 5, name: 'চট্টগ্রাম বিভাগ', enName: 'Chattogram Division', slug: 'chattogram' },
      { id: 2, name: 'সিলেট বিভাগ', enName: 'Sylhet Division', slug: 'sylhet' },
      { id: 6, name: 'রাজশাহী বিভাগ', enName: 'Rajshahi Division', slug: 'rajshahi' },
      { id: 7, name: 'খুলনা বিভাগ', enName: 'Khulna Division', slug: 'khulna' },
      { id: 4, name: 'বরিশাল বিভাগ', enName: 'Barishal Division', slug: 'barishal' },
      { id: 3, name: 'রংপুর বিভাগ', enName: 'Rangpur Division', slug: 'rangpur' },
      { id: 8, name: 'ময়মনসিংহ বিভাগ', enName: 'Mymensingh Division', slug: 'mymensingh' },
    ]
    return fallbackNames.map(d => ({
      ...d,
      hospitals: '০টি হাসপাতাল',
      doctors: '০ জন ডাক্তার',
      districtsCount: '০টি জেলা',
      subText: '০ জন ডাক্তার • ০টি হাসপাতাল',
      hCount: 0,
      dCount: 0,
      distCount: 0
    }))
  }, [popularDivisions])

  // 100% Dynamic Districts directly from backend database
  const activeDistrictsList = useMemo(() => {
    return (popularDistricts || []).map(dist => {
      const bnName = dist.bangla_name || DISTRICT_NAME_BN[(dist.slug || dist.name || '').toLowerCase()] || dist.name
      const divName = dist.division?.bangla_name ||
        (dist.division?.name ? `${dist.division.name} বিভাগ` : '') ||
        (DISTRICT_NAME_BN[(dist.division?.name || '').toLowerCase()] ? `${DISTRICT_NAME_BN[(dist.division?.name || '').toLowerCase()]} বিভাগ` : '')
      const docCount = Number(dist.doctors_count || 0)
      const hospCount = Number(dist.hospitals_count || 0)

      let subText = ''
      if (docCount > 0 && hospCount > 0) {
        subText = `${divName ? `${divName} • ` : ''}${toBnNum(docCount)} ডাক্তার • ${toBnNum(hospCount)} হাসপাতাল`
      } else if (docCount > 0) {
        subText = `${divName ? `${divName} • ` : ''}${toBnNum(docCount)} জন ডাক্তার`
      } else if (hospCount > 0) {
        subText = `${divName ? `${divName} • ` : ''}${toBnNum(hospCount)}টি হাসপাতাল`
      } else {
        subText = divName || 'বাংলাদেশ'
      }

      return {
        id: dist.id,
        name: bnName,
        enName: dist.name,
        slug: dist.slug,
        division: divName,
        doctorsCount: docCount,
        hospitalsCount: hospCount,
        count: `${toBnNum(docCount)} জন ডাক্তার`,
        subText
      }
    })
  }, [popularDistricts])

  // ── Step 1: Divisions ──
  const filteredDivisions = useMemo(() => {
    const q = locationSearch.trim().toLowerCase()
    if (!q) return allEightDivisions
    return allEightDivisions.filter(d =>
      d.name.toLowerCase().includes(q) ||
      (d.enName && d.enName.toLowerCase().includes(q)) ||
      (d.slug && d.slug.toLowerCase().includes(q))
    )
  }, [allEightDivisions, locationSearch])

  // ── Step 2: Districts (for activeDivision) ──
  const activeDistrictsForStep = useMemo(() => {
    if (!activeDivision) return []

    if (Array.isArray(cascadeDistricts) && cascadeDistricts.length > 0) {
      return cascadeDistricts.map(dist => {
        const bnName = dist.bangla_name || DISTRICT_NAME_BN[(dist.slug || dist.name || '').toLowerCase()] || dist.name
        const docCount = Number(dist.doctors_count || 0)
        const hospCount = Number(dist.hospitals_count || 0)
        let subText = ''
        if (docCount > 0 && hospCount > 0) {
          subText = `${toBnNum(docCount)} জন ডাক্তার • ${toBnNum(hospCount)}টি হাসপাতাল`
        } else if (docCount > 0) {
          subText = `${toBnNum(docCount)} জন ডাক্তার`
        } else if (hospCount > 0) {
          subText = `${toBnNum(hospCount)}টি হাসপাতাল`
        } else {
          subText = 'জেলা ভিত্তিক সেবা'
        }
        return {
          id: dist.id,
          name: bnName,
          enName: dist.name,
          slug: dist.slug || (dist.name || '').toLowerCase(),
          docCount,
          hospCount,
          subText
        }
      })
    }

    // Fallback: Check popularDivisions embedded districts
    const foundDiv = popularDivisions?.find(d => String(d.id) === String(activeDivision.id))
    if (foundDiv && Array.isArray(foundDiv.districts) && foundDiv.districts.length > 0) {
      return foundDiv.districts.map(dist => {
        const bnName = dist.bangla_name || DISTRICT_NAME_BN[(dist.slug || dist.name || '').toLowerCase()] || dist.name
        const docCount = Number(dist.doctors_count || 0)
        const hospCount = Number(dist.hospitals_count || 0)
        let subText = ''
        if (docCount > 0 && hospCount > 0) {
          subText = `${toBnNum(docCount)} জন ডাক্তার • ${toBnNum(hospCount)}টি হাসপাতাল`
        } else if (docCount > 0) {
          subText = `${toBnNum(docCount)} জন ডাক্তার`
        } else if (hospCount > 0) {
          subText = `${toBnNum(hospCount)}টি হাসপাতাল`
        } else {
          subText = 'জেলা ভিত্তিক সেবা'
        }
        return {
          id: dist.id,
          name: bnName,
          enName: dist.name,
          slug: dist.slug || (dist.name || '').toLowerCase(),
          docCount,
          hospCount,
          subText
        }
      })
    }

    return []
  }, [activeDivision, cascadeDistricts, popularDivisions])

  const filteredDistricts = useMemo(() => {
    const q = locationSearch.trim().toLowerCase()
    if (!q) return activeDistrictsForStep
    return activeDistrictsForStep.filter(d =>
      d.name.toLowerCase().includes(q) ||
      (d.enName && d.enName.toLowerCase().includes(q)) ||
      (d.slug && d.slug.toLowerCase().includes(q))
    )
  }, [activeDistrictsForStep, locationSearch])

  // ── Step 3: Upazilas (for activeDistrict) ──
  const activeUpazilasForStep = useMemo(() => {
    if (!activeDistrict || !Array.isArray(cascadeUpazilas)) return []
    return cascadeUpazilas.map(upaz => {
      const bnName = upaz.bangla_name || upaz.name
      const docCount = Number(upaz.doctors_count || 0)
      const hospCount = Number(upaz.hospitals_count || 0)
      let subText = ''
      if (docCount > 0) {
        subText = `${toBnNum(docCount)} জন ডাক্তার সেবা`
      } else if (hospCount > 0) {
        subText = `${toBnNum(hospCount)}টি হাসপাতাল`
      } else {
        subText = 'উপজেলা স্বাস্থ্যসেবা'
      }
      return {
        id: upaz.id,
        name: bnName,
        enName: upaz.name,
        slug: upaz.slug || (upaz.name || '').toLowerCase(),
        docCount,
        hospCount,
        subText
      }
    })
  }, [activeDistrict, cascadeUpazilas])

  const filteredUpazilas = useMemo(() => {
    const q = locationSearch.trim().toLowerCase()
    if (!q) return activeUpazilasForStep
    return activeUpazilasForStep.filter(u =>
      u.name.toLowerCase().includes(q) ||
      (u.enName && u.enName.toLowerCase().includes(q)) ||
      (u.slug && u.slug.toLowerCase().includes(q))
    )
  }, [activeUpazilasForStep, locationSearch])

  // ── Step 4: Unions (for activeUpazila) ──
  const activeUnionsForStep = useMemo(() => {
    if (!activeUpazila || !Array.isArray(cascadeUnions)) return []
    return cascadeUnions.map(un => {
      const bnName = un.bangla_name || un.name
      const docCount = Number(un.doctors_count || 0)
      return {
        id: un.id,
        name: bnName,
        enName: un.name,
        slug: un.slug || (un.name || '').toLowerCase(),
        docCount,
        subText: docCount > 0 ? `${toBnNum(docCount)} জন ডাক্তার` : 'ইউনিয়ন স্বাস্থ্যসেবা'
      }
    })
  }, [activeUpazila, cascadeUnions])

  const filteredUnions = useMemo(() => {
    const q = locationSearch.trim().toLowerCase()
    if (!q) return activeUnionsForStep
    return activeUnionsForStep.filter(u =>
      u.name.toLowerCase().includes(q) ||
      (u.enName && u.enName.toLowerCase().includes(q))
    )
  }, [activeUnionsForStep, locationSearch])

  // Modal Header Info & Placeholder
  const modalHeaderInfo = useMemo(() => {
    if (drillStep === 'unions') {
      return {
        title: `${activeUpazila?.name || 'উপজেলা'}-এর ইউনিয়নসমূহ`,
        badge: `${toBnNum(filteredUnions.length)}টি ইউনিয়ন`,
        sub: 'ইউনিয়ন বেছে নিন বা উপজেলার সব ডাক্তার দেখুন',
        placeholder: `${activeUpazila?.name || 'উপজেলা'}-এর ইউনিয়ন খুঁজুন...`
      }
    }
    if (drillStep === 'upazilas') {
      return {
        title: `${activeDistrict?.name || 'জেলা'}-এর উপজেলাসমূহ`,
        badge: `${toBnNum(filteredUpazilas.length)}টি উপজেলা`,
        sub: 'উপজেলা বেছে নিন বা জেলার সব ডাক্তার দেখুন',
        placeholder: `${activeDistrict?.name || 'জেলা'}-এর উপজেলা খুঁজুন...`
      }
    }
    if (drillStep === 'districts') {
      return {
        title: `${activeDivision?.name || 'বিভাগ'}-এর জেলাসমূহ`,
        badge: `${toBnNum(filteredDistricts.length)}টি জেলা`,
        sub: 'জেলা বেছে নিন বা বিভাগের সব ডাক্তার দেখুন',
        placeholder: `${activeDivision?.name || 'বিভাগ'}-এর জেলা খুঁজুন...`
      }
    }
    return {
      title: 'বাংলাদেশের সকল বিভাগ',
      badge: `${toBnNum(filteredDivisions.length)}টি বিভাগ`,
      sub: 'বিভাগ, জেলা ও উপজেলা অনুযায়ী ডাক্তার খুঁজুন',
      placeholder: 'বিভাগের নাম লিখে খুঁজুন (যেমন: সিলেট, ঢাকা, রাজশাহী)...'
    }
  }, [drillStep, activeDivision, activeDistrict, activeUpazila, filteredDivisions.length, filteredDistricts.length, filteredUpazilas.length, filteredUnions.length])

  return (
    <section style={{ background: '#F8FAFC', padding: '30px 0 32px' }}>
      <Container>
        {/* ── Title Header ── */}
        <div className="mb-4">
          <h2 style={{
            fontSize: 'clamp(20px, 3.2vw, 30px)',
            fontWeight: 900,
            color: '#0F172A',
            margin: 0,
            fontFamily: "'Hind Siliguri', 'Inter', sans-serif",
            lineHeight: 1.3
          }}>
            আপনার এলাকায় <span style={{ color: '#059669' }}>ডাক্তার খুঁজুন</span>
          </h2>
        </div>

        {/* ── 4 Cards Grid: 3 Landmark Cards + 1 Green Feature Card ── */}
        <Row className="g-3">
          {mainDivisions.map((div) => (
            <Col key={div.id} xs={12} sm={6} lg={3}>
              <div
                onClick={() => navigate(div.divId ? `/doctors?division_id=${div.divId}` : `/doctors/${div.searchKey}`)}
                className="bbl-bento-card"
              >
                {/* Subtle Location Pin SVG Watermark */}
                <div className="bbl-bento-watermark">
                  <svg width="130" height="130" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                </div>

                {/* Top Row: Icon Badge + Hospital Count */}
                <div className="bbl-bento-top">
                  <div className="bbl-bento-icon-box">
                    <IconMapPin size={22} stroke={2.2} />
                  </div>
                  <div className="bbl-bento-count-badge">
                    <IconBuildingHospital size={14} color="#00B875" stroke={2.2} />
                    <span>{div.count}</span>
                  </div>
                </div>

                {/* Middle: Division Names & Stats Metric */}
                <div className="bbl-bento-body">
                  <h3 className="bbl-bento-title">
                    {div.bnName}
                  </h3>
                  <div className="bbl-bento-subtitle">
                    {div.enName}
                  </div>
                  <div className="bbl-bento-metrics">
                    <span className="bbl-metric-chip">
                      <IconUsers size={13} stroke={2} />
                      <span>{div.doctorsCountText || 'বিশেষজ্ঞ ডাক্তার সেবা'}</span>
                    </span>
                  </div>
                </div>

                {/* Bottom Row: Interactive District Pills + Action Arrow */}
                <div className="bbl-bento-bottom">
                  <div className="bbl-bento-districts">
                    {div.districts && div.districts.length > 0 ? (
                      div.districts.map((tag, idx) => (
                        <span
                          key={idx}
                          onClick={(e) => {
                            e.stopPropagation()
                            if (tag.isMore) {
                              const found = allEightDivisions.find(d => d.id === div.id || d.slug === div.searchKey)
                              const divObj = found || { id: div.id, name: div.bnName, slug: div.searchKey }
                              handleSelectDivision(divObj)
                              setShowLocationModal(true)
                            } else {
                              navigate(`/doctors/${tag.slug}`)
                            }
                          }}
                          className={`bbl-bento-district-pill ${tag.isMore ? 'bbl-bento-district-pill-more' : ''}`}
                          title={tag.isMore ? 'বিভাগের সকল জেলা দেখুন' : `${tag.name}-এর ডাক্তার খুঁজুন`}
                        >
                          {tag.name}
                        </span>
                      ))
                    ) : (
                      <span
                        onClick={(e) => {
                          e.stopPropagation()
                          navigate(div.divId ? `/doctors?division_id=${div.divId}` : `/doctors/${div.searchKey}`)
                        }}
                        className="bbl-bento-district-pill"
                      >
                        সকল ডাক্তার
                      </span>
                    )}
                  </div>

                  <div className="bbl-bento-arrow-btn">
                    <IconArrowRight size={16} stroke={2.5} />
                  </div>
                </div>
              </div>
            </Col>
          ))}

          {/* 4th Card: Special Bento Card ("সব বিভাগ দেখুন") */}
          <Col xs={12} sm={6} lg={3}>
            <div
              onClick={() => {
                resetDrillState()
                setShowLocationModal(true)
              }}
              className="bbl-bento-card bbl-bento-all-card"
            >
              {/* Subtle Map SVG Watermark */}
              <div className="bbl-bento-all-watermark">
                <svg width="140" height="140" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.8">
                  <path d="M3 7l6 -3l6 3l6 -3v13l-6 3l-6 -3l-6 3v-13" />
                  <path d="M9 4v13" />
                  <path d="M15 7v13" />
                </svg>
              </div>

              {/* Top Row: Plus Button + Tag */}
              <div className="bbl-bento-top">
                <div className="bbl-bento-all-plus-btn">
                  <IconPlus size={22} stroke={3} />
                </div>
                <div className="bbl-bento-all-pill">
                  <span>সমগ্র বাংলাদেশ</span>
                </div>
              </div>

              {/* Middle: Title & Stat Summary */}
              <div className="bbl-bento-body">
                <h3 className="bbl-bento-all-title">
                  সব বিভাগ দেখুন
                </h3>
                <div className="bbl-bento-all-subtitle">
                  {toBnNum(stats?.total_divisions ?? 8)} বিভাগ • {toBnNum(stats?.total_districts ?? 3)} জেলা
                </div>
                <div className="bbl-bento-all-meta">
                  {toBnNum(stats?.total_upazilas ?? 3)} উপজেলা সংযুক্ত
                </div>
              </div>

              {/* Bottom: Action Label & Arrow */}
              <div className="bbl-bento-bottom" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="bbl-bento-all-explore-text">
                  তালিকা দেখুন
                </span>
                <div className="bbl-bento-all-arrow">
                  <IconArrowRight size={16} stroke={2.5} />
                </div>
              </div>
            </div>
          </Col>
        </Row>

        {/* ── Bottom Summary Stats Banner (Image 2 Design) ── */}
        <div className="bbl-stats-bar mt-4 pt-2">
          {/* Divisions */}
          <div className="bbl-stat-item">
            <div className="bbl-stat-icon-wrap">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 7l6 -3l6 3l6 -3v13l-6 3l-6 -3l-6 3v-13" />
                <path d="M9 4v13" />
                <path d="M15 7v13" />
              </svg>
            </div>
            <div className="bbl-stat-text">
              <span className="bbl-stat-val">
                {stats?.total_divisions !== undefined ? toBnNum(stats.total_divisions) : '৮'}
              </span>
              <span className="bbl-stat-lbl">বিভাগ</span>
            </div>
          </div>

          <div className="bbl-stat-divider" />

          {/* Districts */}
          <div className="bbl-stat-item">
            <div className="bbl-stat-icon-wrap">
              <IconMapPin size={24} stroke={2} color="#059669" />
            </div>
            <div className="bbl-stat-text">
              <span className="bbl-stat-val">
                {stats?.total_districts !== undefined ? toBnNum(stats.total_districts) : '৩'}
              </span>
              <span className="bbl-stat-lbl">জেলা</span>
            </div>
          </div>

          <div className="bbl-stat-divider" />

          {/* Upazilas */}
          <div className="bbl-stat-item bbl-stat-upazila">
            <div className="bbl-stat-icon-wrap">
              <IconBuildingHospital size={24} stroke={2} color="#059669" />
            </div>
            <div className="bbl-stat-text">
              <span className="bbl-stat-val">
                {stats?.total_upazilas !== undefined ? toBnNum(stats.total_upazilas) : '৩'}
              </span>
              <span className="bbl-stat-lbl">উপজেলা</span>
            </div>
          </div>

          <div className="bbl-stat-divider" />

          {/* Doctors */}
          <div className="bbl-stat-item bbl-stat-wide">
            <div className="bbl-stat-icon-wrap">
              <IconUsers size={24} stroke={2} color="#059669" />
            </div>
            <div className="bbl-stat-text">
              <span className="bbl-stat-val">
                {stats?.total_doctors !== undefined ? `${toBnNum(stats.total_doctors)}+` : '০+'}
              </span>
              <span className="bbl-stat-lbl">ডাক্তার</span>
            </div>
          </div>

          <div className="bbl-stat-divider" />

          {/* Hospitals */}
          <div className="bbl-stat-item bbl-stat-wide">
            <div className="bbl-stat-icon-wrap">
              <IconBuildingHospital size={24} stroke={2} color="#059669" />
            </div>
            <div className="bbl-stat-text">
              <span className="bbl-stat-val">
                {stats?.total_hospitals !== undefined ? `${toBnNum(stats.total_hospitals)}+` : '০+'}
              </span>
              <span className="bbl-stat-lbl">হাসপাতাল</span>
            </div>
          </div>
        </div>
      </Container>

      {/* ── Unified Drill-Down Searchable Location Navigator Modal ── */}
      {showLocationModal && typeof document !== 'undefined' && createPortal(
        <div
          ref={overlayRef}
          className="bbl-popup-overlay"
          onClick={closeLocationModal}
        >
          <div
            ref={sheetRef}
            className={`bbl-popup-sheet ${isLocationSheetExpanded ? 'is-expanded' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Drag Indicator Handle Bar (Swipe down to dismiss, tap to expand/collapse) */}
            <div
              className="bbl-sheet-drag-zone"
              onClick={() => {
                if (Date.now() - lastLocationDragEndTimeRef.current < 250) return
                const next = !isLocationSheetExpandedRef.current
                setIsLocationSheetExpanded(next)
                isLocationSheetExpandedRef.current = next
                if (sheetRef.current) {
                  sheetRef.current.style.transition = 'height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1)'
                  sheetRef.current.style.height = next ? '92dvh' : '70dvh'
                  sheetRef.current.style.maxHeight = next ? '92dvh' : '70dvh'
                }
              }}
            >
              <div className="bbl-sheet-drag-bar" />
            </div>

            {/* Header (Swipeable) */}
            <div
              className="bbl-popup-header"
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="bbl-popup-title">
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{modalHeaderInfo.title}</span>
                  <span className="bbl-popup-badge">
                    {modalHeaderInfo.badge}
                  </span>
                </div>
                <div className="bbl-popup-sub">
                  {modalHeaderInfo.sub}
                </div>
              </div>
              <button
                type="button"
                className="bbl-popup-close-btn"
                onClick={closeLocationModal}
                aria-label="Close"
              >
                <IconX size={20} />
              </button>
            </div>

            {/* Interactive Breadcrumb Bar with Back Button */}
            <div className="bbl-popup-breadcrumb-bar">
              {drillStep !== 'divisions' && (
                <button
                  type="button"
                  className="bbl-crumb-back-btn"
                  onClick={handleGoBack}
                  title="পূর্বের ধাপে ফিরে যান"
                  aria-label="পূর্বের ধাপে ফিরে যান"
                >
                  <IconArrowLeft size={14} stroke={2.5} />
                  <span className="bbl-crumb-back-text">পেছনে</span>
                </button>
              )}

              <div className="bbl-crumb-trail">
                <button
                  type="button"
                  className={`bbl-crumb-link ${drillStep === 'divisions' ? 'current' : ''}`}
                  onClick={() => {
                    if (drillStep === 'divisions') return
                    setDrillStep('divisions')
                    setActiveDivision(null)
                    setActiveDistrict(null)
                    setActiveUpazila(null)
                    setSelectedDivision('')
                    setSelectedDistrict('')
                    setSelectedUpazila('')
                    setSelectedUnion('')
                    setLocationSearch('')
                  }}
                >
                  <IconMapPin size={12} className="bbl-crumb-pin" />
                  <span>বাংলাদেশ</span>
                </button>

                {activeDivision && (
                  <>
                    <IconChevronRight size={12} className="bbl-crumb-arrow" />
                    <button
                      type="button"
                      className={`bbl-crumb-link ${drillStep === 'districts' ? 'current' : ''}`}
                      onClick={() => {
                        if (drillStep === 'districts') return
                        setDrillStep('districts')
                        setActiveDistrict(null)
                        setActiveUpazila(null)
                        setSelectedDistrict('')
                        setSelectedUpazila('')
                        setSelectedUnion('')
                        setLocationSearch('')
                      }}
                    >
                      <span>{String(activeDivision.name || '').replace(/\s*বিভাগ$/i, '')}</span>
                    </button>
                  </>
                )}

                {activeDistrict && (
                  <>
                    <IconChevronRight size={12} className="bbl-crumb-arrow" />
                    <button
                      type="button"
                      className={`bbl-crumb-link ${drillStep === 'upazilas' ? 'current' : ''}`}
                      onClick={() => {
                        if (drillStep === 'upazilas') return
                        setDrillStep('upazilas')
                        setActiveUpazila(null)
                        setSelectedUpazila('')
                        setSelectedUnion('')
                        setLocationSearch('')
                      }}
                    >
                      <span>{activeDistrict.name}</span>
                    </button>
                  </>
                )}

                {activeUpazila && (
                  <>
                    <IconChevronRight size={12} className="bbl-crumb-arrow" />
                    <span className="bbl-crumb-link current">
                      {activeUpazila.name}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Sticky Search Bar */}
            <div className="bbl-popup-search-area">
              <div className="bbl-popup-search-box">
                <IconSearch size={18} color="#059669" />
                <input
                  type="text"
                  placeholder={modalHeaderInfo.placeholder}
                  value={locationSearch}
                  onChange={(e) => setLocationSearch(e.target.value)}
                  className="bbl-popup-search-input"
                />
                {locationSearch && (
                  <button
                    type="button"
                    onClick={() => setLocationSearch('')}
                    className="bbl-popup-search-clear"
                  >
                    <IconX size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* Body / Content Grid */}
            <div ref={locationBodyRef} className="bbl-popup-body">
              {/* Direct View All Doctors Action Banners — Clean 1-Row Card */}
              {drillStep === 'districts' && activeDivision && (
                <button
                  type="button"
                  className="bbl-direct-action-banner"
                  onClick={handleViewAllAtDivision}
                >
                  <span className="bbl-direct-action-info">
                    <span className="bbl-direct-action-icon">
                      <IconMapPin size={16} stroke={2.2} />
                    </span>
                    <span className="bbl-direct-action-text">
                      {String(activeDivision.name || '').replace(/\s*বিভাগ$/i, '')} বিভাগের সব ডাক্তার
                    </span>
                  </span>
                  <span className="bbl-direct-action-btn">
                    <span>দেখুন</span>
                    <IconArrowRight size={14} stroke={2.4} />
                  </span>
                </button>
              )}

              {drillStep === 'upazilas' && activeDistrict && (
                <button
                  type="button"
                  className="bbl-direct-action-banner"
                  onClick={handleViewAllAtDistrict}
                >
                  <span className="bbl-direct-action-info">
                    <span className="bbl-direct-action-icon">
                      <IconBuildingHospital size={16} stroke={2.2} />
                    </span>
                    <span className="bbl-direct-action-text">
                      {activeDistrict.name} জেলার সব ডাক্তার
                    </span>
                  </span>
                  <span className="bbl-direct-action-btn">
                    <span>দেখুন</span>
                    <IconArrowRight size={14} stroke={2.4} />
                  </span>
                </button>
              )}

              {drillStep === 'unions' && activeUpazila && (
                <button
                  type="button"
                  className="bbl-direct-action-banner"
                  onClick={handleViewAllAtUpazila}
                >
                  <span className="bbl-direct-action-info">
                    <span className="bbl-direct-action-icon">
                      <IconBuildingHospital size={16} stroke={2.2} />
                    </span>
                    <span className="bbl-direct-action-text">
                      {activeUpazila.name} উপজেলার সব ডাক্তার
                    </span>
                  </span>
                  <span className="bbl-direct-action-btn">
                    <span>দেখুন</span>
                    <IconArrowRight size={14} stroke={2.4} />
                  </span>
                </button>
              )}

              {/* ── Step 1: Divisions Grid ── */}
              {drillStep === 'divisions' && (
                filteredDivisions.length > 0 ? (
                  <div className="bbl-popup-grid">
                    {filteredDivisions.map(div => (
                      <div
                        key={div.id}
                        onClick={() => handleSelectDivision(div)}
                        className="bbl-popup-card"
                      >
                        <div className="bbl-popup-card-icon">
                          <IconMapPin size={22} stroke={2.2} />
                        </div>
                        <div className="bbl-popup-card-info">
                          <h6 className="bbl-popup-card-title">{div.name}</h6>
                          <span className="bbl-popup-card-sub">
                            {div.subText}
                          </span>
                        </div>
                        <div className="bbl-popup-card-arrow">
                          <IconChevronRight size={18} stroke={2.5} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bbl-popup-empty">
                    <IconSearch size={36} color="#CBD5E1" />
                    <p>কোনো বিভাগ পাওয়া যায়নি</p>
                  </div>
                )
              )}

              {/* ── Step 2: Districts Grid ── */}
              {drillStep === 'districts' && (
                loadingDistricts ? (
                  <div className="bbl-popup-loading">
                    <IconLoader2 size={32} className="bbl-spin" color="#059669" />
                    <p>{activeDivision?.name} এর জেলাসমূহ লোড হচ্ছে...</p>
                  </div>
                ) : filteredDistricts.length > 0 ? (
                  <div className="bbl-popup-grid">
                    {filteredDistricts.map(dist => (
                      <div
                        key={dist.id}
                        onClick={() => handleSelectDistrict(dist)}
                        className="bbl-popup-card"
                      >
                        <div className="bbl-popup-card-icon bbl-popup-district-icon">
                          <IconBuildingHospital size={20} stroke={2} />
                        </div>
                        <div className="bbl-popup-card-info">
                          <h6 className="bbl-popup-card-title">{dist.name}</h6>
                          <span className="bbl-popup-card-sub">
                            {dist.subText}
                          </span>
                        </div>
                        <div className="bbl-popup-card-arrow">
                          <IconChevronRight size={18} stroke={2.5} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bbl-popup-empty">
                    <IconBuildingHospital size={36} color="#CBD5E1" />
                    <p>{activeDivision?.name} বিভাগে কোনো জেলা পাওয়া যায়নি</p>
                    <button
                      type="button"
                      className="bbl-empty-action-btn"
                      onClick={handleViewAllAtDivision}
                    >
                      <span>{activeDivision?.name} বিভাগের সব ডাক্তার দেখুন</span>
                      <IconArrowRight size={15} />
                    </button>
                  </div>
                )
              )}

              {/* ── Step 3: Upazilas Grid ── */}
              {drillStep === 'upazilas' && (
                loadingUpazilas ? (
                  <div className="bbl-popup-loading">
                    <IconLoader2 size={32} className="bbl-spin" color="#059669" />
                    <p>{activeDistrict?.name} এর উপজেলাসমূহ লোড হচ্ছে...</p>
                  </div>
                ) : filteredUpazilas.length > 0 ? (
                  <div className="bbl-popup-grid">
                    {filteredUpazilas.map(upaz => (
                      <div
                        key={upaz.id}
                        onClick={() => handleSelectUpazila(upaz)}
                        className="bbl-popup-card"
                      >
                        <div className="bbl-popup-card-icon bbl-popup-upazila-icon">
                          <IconBuildingHospital size={20} stroke={2} />
                        </div>
                        <div className="bbl-popup-card-info">
                          <h6 className="bbl-popup-card-title">{upaz.name}</h6>
                          <span className="bbl-popup-card-sub">
                            {upaz.subText}
                          </span>
                        </div>
                        <div className="bbl-popup-card-arrow">
                          <IconChevronRight size={18} stroke={2.5} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bbl-popup-empty">
                    <IconBuildingHospital size={36} color="#CBD5E1" />
                    <p>{activeDistrict?.name} জেলায় কোনো উপজেলা পাওয়া যায়নি</p>
                    <button
                      type="button"
                      className="bbl-empty-action-btn"
                      onClick={handleViewAllAtDistrict}
                    >
                      <span>{activeDistrict?.name} জেলার সব ডাক্তার দেখুন</span>
                      <IconArrowRight size={15} />
                    </button>
                  </div>
                )
              )}

              {/* ── Step 4: Unions Grid ── */}
              {drillStep === 'unions' && (
                loadingUnions ? (
                  <div className="bbl-popup-loading">
                    <IconLoader2 size={32} className="bbl-spin" color="#059669" />
                    <p>{activeUpazila?.name} এর ইউনিয়নসমূহ লোড হচ্ছে...</p>
                  </div>
                ) : filteredUnions.length > 0 ? (
                  <div className="bbl-popup-grid">
                    {filteredUnions.map(un => (
                      <div
                        key={un.id}
                        onClick={() => handleSelectUnion(un)}
                        className="bbl-popup-card"
                      >
                        <div className="bbl-popup-card-icon bbl-popup-union-icon">
                          <IconMapPin size={20} stroke={2} />
                        </div>
                        <div className="bbl-popup-card-info">
                          <h6 className="bbl-popup-card-title">{un.name}</h6>
                          <span className="bbl-popup-card-sub">
                            {un.subText}
                          </span>
                        </div>
                        <div className="bbl-popup-card-arrow">
                          <IconChevronRight size={18} stroke={2.5} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bbl-popup-empty">
                    <IconMapPin size={36} color="#CBD5E1" />
                    <p>{activeUpazila?.name} উপজেলায় কোনো ইউনিয়ন তালিকাভুক্ত নেই</p>
                    <button
                      type="button"
                      className="bbl-empty-action-btn"
                      onClick={handleViewAllAtUpazila}
                    >
                      <span>{activeUpazila?.name} উপজেলার সব ডাক্তার দেখুন</span>
                      <IconArrowRight size={15} />
                    </button>
                  </div>
                )
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Scoped Styles ── */}
      <style>{`
        /* ── Bento-Style Division Cards (No Heavy Images, Ultra Clean & Productive) ── */
        .bbl-bento-card {
          position: relative;
          min-height: 240px;
          height: 100%;
          background: linear-gradient(150deg, #F8FAFC 0%, #FFFFFF 55%);
          border-radius: 20px;
          border: 1.5px solid #E2E8F0;
          padding: 20px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          overflow: hidden;
          cursor: pointer;
          box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .bbl-bento-card:hover {
          transform: translateY(-5px);
          border-color: #00B875;
          box-shadow: 0 14px 30px rgba(0, 184, 117, 0.12);
          background: linear-gradient(150deg, #F0FDF4 0%, #FFFFFF 65%);
        }

        .bbl-bento-watermark {
          position: absolute;
          right: -15px;
          bottom: -15px;
          color: #00B875;
          opacity: 0.05;
          pointer-events: none;
          transition: transform 0.4s ease, opacity 0.4s ease;
        }

        .bbl-bento-card:hover .bbl-bento-watermark {
          transform: scale(1.15) rotate(6deg);
          opacity: 0.09;
        }

        .bbl-bento-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          z-index: 2;
        }

        .bbl-bento-icon-box {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          background: #ECFDF5;
          color: #00B875;
          border: 1px solid #D1FAE5;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 8px rgba(0, 184, 117, 0.1);
          transition: all 0.25s ease;
        }

        .bbl-bento-card:hover .bbl-bento-icon-box {
          background: #00B875;
          color: #FFFFFF;
          border-color: #00B875;
          transform: scale(1.05);
        }

        .bbl-bento-count-badge {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 99px;
          padding: 4px 12px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: #0F172A;
          font-size: 12px;
          font-weight: 700;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.03);
          font-family: 'Hind Siliguri', sans-serif;
        }

        .bbl-bento-body {
          margin: 12px 0 10px 0;
          z-index: 2;
        }

        .bbl-bento-title {
          font-size: 21px;
          font-weight: 900;
          color: #0F172A;
          margin: 0 0 2px 0;
          font-family: 'Hind Siliguri', sans-serif;
          letter-spacing: -0.3px;
        }

        .bbl-bento-subtitle {
          font-size: 12.5px;
          color: #64748B;
          font-weight: 600;
          margin-bottom: 8px;
        }

        .bbl-bento-metrics {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .bbl-metric-chip {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 12px;
          font-weight: 700;
          color: #047857;
          background: #ECFDF5;
          border: 1px solid #D1FAE5;
          padding: 3px 9px;
          border-radius: 6px;
          font-family: 'Hind Siliguri', sans-serif;
        }

        .bbl-bento-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          z-index: 2;
          margin-top: auto;
          padding-top: 10px;
          border-top: 1px dashed #E2E8F0;
        }

        .bbl-bento-districts {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          align-items: center;
        }

        .bbl-bento-district-pill {
          background: #F1F5F9;
          border: 1px solid #E2E8F0;
          color: #334155;
          font-size: 11.5px;
          font-weight: 700;
          padding: 3px 9px;
          border-radius: 6px;
          font-family: 'Hind Siliguri', sans-serif;
          transition: all 0.2s ease;
          cursor: pointer;
        }

        .bbl-bento-district-pill:hover {
          background: #00B875;
          color: #FFFFFF;
          border-color: #00B875;
          transform: translateY(-1px);
        }

        .bbl-bento-district-pill-more {
          background: #ECFDF5;
          border-color: #A7F3D0;
          color: #059669;
          font-weight: 800;
        }

        .bbl-bento-district-pill-more:hover {
          background: #00B875;
          border-color: #00B875;
          color: #FFFFFF;
          box-shadow: 0 2px 8px rgba(0, 184, 117, 0.25);
        }

        .bbl-bento-arrow-btn {
          width: 32px;
          height: 32px;
          min-width: 32px;
          border-radius: 50%;
          background: #FFFFFF;
          border: 1.5px solid #CBD5E1;
          color: #0F172A;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
          transition: all 0.25s ease;
        }

        .bbl-bento-card:hover .bbl-bento-arrow-btn {
          background: #00B875;
          border-color: #00B875;
          color: #FFFFFF;
          transform: translateX(3px);
        }

        /* ── 4th Card: Signature Emerald Bento ── */
        .bbl-bento-all-card {
          background: linear-gradient(145deg, #00B875 0%, #00803D 100%) !important;
          border-color: #00803D !important;
          color: #FFFFFF !important;
          box-shadow: 0 8px 24px rgba(0, 184, 117, 0.22) !important;
        }

        .bbl-bento-all-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 16px 36px rgba(0, 184, 117, 0.35) !important;
        }

        .bbl-bento-all-watermark {
          position: absolute;
          right: -15px;
          bottom: -15px;
          color: #FFFFFF;
          opacity: 0.12;
          pointer-events: none;
          transition: transform 0.4s ease;
        }

        .bbl-bento-all-card:hover .bbl-bento-all-watermark {
          transform: scale(1.15) rotate(6deg);
          opacity: 0.18;
        }

        .bbl-bento-all-plus-btn {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.2);
          backdrop-filter: blur(8px);
          color: #FFFFFF;
          border: 1px solid rgba(255, 255, 255, 0.25);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.3s ease;
        }

        .bbl-bento-all-card:hover .bbl-bento-all-plus-btn {
          transform: rotate(90deg) scale(1.08);
          background: rgba(255, 255, 255, 0.3);
        }

        .bbl-bento-all-pill {
          background: rgba(255, 255, 255, 0.18);
          backdrop-filter: blur(8px);
          color: #FFFFFF;
          border: 1px solid rgba(255, 255, 255, 0.25);
          border-radius: 99px;
          padding: 4px 12px;
          font-size: 11.5px;
          font-weight: 700;
          font-family: 'Hind Siliguri', sans-serif;
        }

        .bbl-bento-all-title {
          font-size: 21px;
          font-weight: 900;
          color: #FFFFFF;
          margin: 0 0 3px 0;
          font-family: 'Hind Siliguri', sans-serif;
        }

        .bbl-bento-all-subtitle {
          font-size: 13px;
          font-weight: 700;
          color: rgba(255, 255, 255, 0.95);
          font-family: 'Hind Siliguri', sans-serif;
          margin-bottom: 4px;
        }

        .bbl-bento-all-meta {
          font-size: 12px;
          font-weight: 500;
          color: rgba(255, 255, 255, 0.85);
          font-family: 'Hind Siliguri', sans-serif;
        }

        .bbl-bento-all-explore-text {
          font-size: 13px;
          font-weight: 700;
          color: #FFFFFF;
          font-family: 'Hind Siliguri', sans-serif;
        }

        .bbl-bento-all-arrow {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: #FFFFFF;
          color: #00803D;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
          transition: transform 0.25s ease;
        }

        .bbl-bento-all-card:hover .bbl-bento-all-arrow {
          transform: translateX(3px) scale(1.05);
        }

        /* Pills Buttons for Districts & Areas */
        .bbl-pill-btn {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 999px;
          padding: 4px 14px 4px 5px;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          transition: all 0.25s ease;
          box-shadow: 0 2px 6px rgba(15, 23, 42, 0.02);
          user-select: none;
        }

        .bbl-pill-btn:hover {
          transform: translateY(-2px);
          border-color: #059669;
          box-shadow: 0 6px 14px rgba(5, 150, 105, 0.12);
        }

        .bbl-pill-thumb {
          width: 26px;
          height: 26px;
          border-radius: 50%;
          object-fit: cover;
        }

        .bbl-pill-text {
          font-size: 13.5px;
          font-weight: 700;
          color: #1E293B;
          font-family: 'Hind Siliguri', sans-serif;
        }

        .bbl-pill-count {
          font-size: 12px;
          font-weight: 500;
          color: #64748B;
          margin-left: 4px;
        }

        .bbl-pill-more {
          background: #E8F8F2;
          border-color: #A7F3D0;
          color: #059669;
          padding: 6px 16px;
          font-weight: 700;
          font-size: 13px;
        }

        .bbl-pill-more:hover {
          background: #059669;
          color: #FFFFFF;
          border-color: #059669;
        }

        /* Compact App-Style Mobile Overrides for BrowseByLocationSection (<768px) */
        @media (max-width: 767px) {
          .bbl-bento-card {
            padding: 13px 12px !important;
            border-radius: 16px !important;
            min-height: 126px !important;
            gap: 8px !important;
          }
          .bbl-bento-icon-box {
            width: 34px !important;
            height: 34px !important;
            border-radius: 10px !important;
          }
          .bbl-bento-count-badge {
            padding: 3px 8px !important;
            font-size: 10.5px !important;
          }
          .bbl-bento-title {
            font-size: 15.5px !important;
            margin: 2px 0 0 0 !important;
          }
          .bbl-bento-subtitle {
            display: none !important;
          }
          .bbl-bento-metrics {
            margin-top: 4px !important;
          }
          .bbl-metric-chip {
            font-size: 11px !important;
            padding: 2px 8px !important;
          }
          .bbl-bento-bottom {
            padding-top: 8px !important;
            margin-top: auto !important;
          }
          .bbl-bento-district-pill {
            font-size: 11px !important;
            padding: 3px 8px !important;
          }
          .bbl-bento-arrow-btn {
            width: 26px !important;
            height: 26px !important;
          }
          .bbl-bento-all-plus-btn {
            width: 34px !important;
            height: 34px !important;
            border-radius: 10px !important;
          }
          .bbl-bento-all-pill {
            font-size: 10px !important;
            padding: 3px 8px !important;
          }
          .bbl-bento-all-title {
            font-size: 15.5px !important;
          }
          .bbl-bento-all-subtitle {
            font-size: 11.5px !important;
          }
          .bbl-bento-all-meta {
            display: none !important;
          }
          .bbl-bento-all-arrow {
            width: 26px !important;
            height: 26px !important;
          }
        }

        /* Header & Link Action Buttons */
        .bbl-header-btn {
          background: #FFFFFF;
          border: 1.5px solid #059669;
          color: #059669;
          border-radius: 999px;
          padding: 8px 18px;
          font-weight: 800;
          font-size: 14px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: all 0.25s ease;
          font-family: 'Hind Siliguri', sans-serif;
          cursor: pointer;
        }

        .bbl-header-btn:hover {
          background: #059669;
          color: #FFFFFF;
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(5, 150, 105, 0.2);
        }

        .bbl-link-btn {
          background: #E8F8F2;
          border: none;
          color: #059669;
          border-radius: 999px;
          padding: 5px 14px;
          font-weight: 700;
          font-size: 12.5px;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          transition: all 0.2s ease;
          font-family: 'Hind Siliguri', sans-serif;
          cursor: pointer;
        }

        .bbl-link-btn:hover {
          background: #059669;
          color: #FFFFFF;
        }

        /* Bottom Stats Bar (Mobile-Inspired Fresh Gradient & Centered Layout) */
        .bbl-stats-bar {
          background: linear-gradient(135deg, #D1FAE5 0%, #A7F3D0 35%, #99F6E4 70%, #BAE6FD 100%);
          border: 1.5px solid #34D399;
          border-radius: 20px;
          padding: 18px 24px;
          display: flex;
          align-items: center;
          justify-content: space-around;
          box-shadow: 0 8px 24px rgba(13, 148, 136, 0.16);
        }

        .bbl-stat-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          gap: 7px;
          flex: 1;
        }

        .bbl-stat-icon-wrap {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          background: #FFFFFF;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 10px rgba(6, 78, 59, 0.12);
          transition: transform 0.25s ease;
        }

        .bbl-stat-item:hover .bbl-stat-icon-wrap {
          transform: translateY(-2px) scale(1.06);
        }

        .bbl-stat-text {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          gap: 2px;
          line-height: 1.15;
        }

        .bbl-stat-val {
          font-size: 21px;
          font-weight: 900;
          color: #064E3B;
          font-family: 'Hind Siliguri', 'Inter', sans-serif;
          white-space: nowrap;
        }

        .bbl-stat-lbl {
          font-size: 13.5px;
          font-weight: 800;
          color: #065F46;
          font-family: 'Hind Siliguri', sans-serif;
          white-space: nowrap;
        }

        .bbl-stat-divider {
          width: 1px;
          height: 44px;
          background: rgba(5, 150, 105, 0.22);
        }

        /* Unified Modal Tabs */
        .bbl-modal-tab-btn {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          color: #64748B;
          border-radius: 999px;
          padding: 6px 16px;
          font-weight: 700;
          font-size: 13.5px;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: 'Hind Siliguri', sans-serif;
        }
        .bbl-modal-tab-btn:hover {
          border-color: #059669;
          color: #059669;
        }
        .bbl-modal-tab-btn.active {
          background: #059669;
          border-color: #059669;
          color: #FFFFFF;
          box-shadow: 0 4px 12px rgba(5, 150, 105, 0.2);
        }
        .bbl-tab-badge {
          background: rgba(0, 0, 0, 0.08);
          font-size: 11.5px;
          padding: 1px 7px;
          border-radius: 12px;
          font-weight: 800;
        }
        .bbl-modal-tab-btn.active .bbl-tab-badge {
          background: rgba(255, 255, 255, 0.25);
          color: #FFFFFF;
        }

        /* ── Specialties Style Unified Location Popup (YouTube-style solid sheet, clean backdrop) ── */
        .bbl-popup-overlay {
          position: fixed;
          inset: 0;
          background-color: rgba(15, 23, 42, 0.55);
          z-index: 999999;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: bblFadeIn 0.24s ease-out;
          padding: 20px;
        }

        @keyframes bblFadeIn {
          from { background-color: rgba(15, 23, 42, 0); }
          to { background-color: rgba(15, 23, 42, 0.55); }
        }

        .bbl-popup-sheet {
          background: #FFFFFF;
          width: 100%;
          max-width: 880px;
          max-height: 86vh;
          border-radius: 24px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          box-shadow: 0 25px 60px rgba(0, 0, 0, 0.28);
          animation: bblModalScale 0.25s cubic-bezier(0.165, 0.84, 0.44, 1);
          will-change: transform;
        }

        @keyframes bblModalScale {
          from { transform: scale(0.96); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }

        .bbl-sheet-drag-zone {
          display: none;
          width: 100%;
          padding: 10px 0 4px;
          align-items: center;
          justify-content: center;
          cursor: grab;
          touch-action: none;
        }

        .bbl-sheet-drag-bar {
          width: 44px;
          height: 4.5px;
          background: #CBD5E1;
          border-radius: 10px;
        }

        .bbl-popup-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          padding: 18px 24px 14px 24px;
          border-bottom: 1px solid #F1F5F9;
          background: #FFFFFF;
          flex-shrink: 0;
        }

        .bbl-popup-title {
          font-size: 19px;
          font-weight: 800;
          color: #0F172A;
          display: flex;
          align-items: center;
          gap: 10px;
          font-family: 'Hind Siliguri', sans-serif;
          margin: 0;
        }

        .bbl-popup-badge {
          font-size: 12px;
          font-weight: 700;
          color: #059669;
          background: #E8F8F2;
          padding: 3px 10px;
          border-radius: 20px;
          border: 1px solid rgba(5, 150, 105, 0.2);
        }

        .bbl-popup-sub {
          font-size: 13px;
          color: #64748B;
          margin-top: 4px;
          font-family: 'Hind Siliguri', sans-serif;
        }

        .bbl-popup-close-btn {
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 50%;
          width: 36px;
          height: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #64748B;
          cursor: pointer;
          transition: all 0.2s ease;
          flex-shrink: 0;
        }

        .bbl-popup-close-btn:hover {
          background: #EF4444;
          color: #FFFFFF;
          border-color: #EF4444;
        }

        .bbl-popup-search-area {
          padding: 14px 24px;
          background: #F8FAFC;
          border-bottom: 1px solid #F1F5F9;
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .bbl-popup-search-box {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #FFFFFF;
          border: 1px solid #CBD5E1;
          border-radius: 12px;
          padding: 9px 14px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
          transition: border-color 0.15s ease;
        }

        .bbl-popup-search-box:focus-within {
          border-color: #059669;
          box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.12);
        }

        .bbl-popup-search-input {
          flex: 1;
          border: none;
          outline: none;
          background: transparent;
          font-size: 14.5px;
          color: #0F172A;
          font-family: 'Hind Siliguri', sans-serif;
        }

        .bbl-popup-search-input::placeholder {
          color: #94A3B8;
        }

        .bbl-popup-search-clear {
          background: none;
          border: none;
          padding: 0;
          color: #94A3B8;
          cursor: pointer;
          display: flex;
          align-items: center;
        }

        .bbl-popup-tabs {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .bbl-popup-body {
          flex: 1;
          overflow-y: auto;
          padding: 20px 24px 30px;
          -webkit-overflow-scrolling: touch;
          background: #F8FAFC;
        }

        .bbl-popup-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
          gap: 12px;
        }

        .bbl-popup-card {
          background: #FFFFFF;
          border: 1.5px solid #E2E8F0;
          border-radius: 14px;
          padding: 12px 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          cursor: pointer;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          box-shadow: 0 2px 6px rgba(15, 23, 42, 0.02);
          user-select: none;
        }

        .bbl-popup-card:hover {
          transform: translateY(-2px);
          border-color: #00B875;
          box-shadow: 0 8px 20px rgba(0, 184, 117, 0.12);
          background: #F0FDF4;
        }

        .bbl-popup-card-icon {
          width: 44px;
          height: 44px;
          min-width: 44px;
          border-radius: 12px;
          background: #ECFDF5;
          color: #00B875;
          border: 1px solid #D1FAE5;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          transition: all 0.25s ease;
        }

        .bbl-popup-card:hover .bbl-popup-card-icon {
          transform: scale(1.08);
          background: #00B875;
          color: #FFFFFF;
          border-color: #00B875;
        }

        .bbl-popup-district-icon {
          background: #F0FDF4;
          color: #00803D;
          border: 1px solid #DCFCE7;
        }

        .bbl-popup-card:hover .bbl-popup-district-icon {
          background: #00803D;
          color: #FFFFFF;
          border-color: #00803D;
        }

        .bbl-popup-card-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .bbl-popup-card-info {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 2px;
        }

        .bbl-popup-card-title {
          font-size: 15px;
          font-weight: 800;
          color: #0F172A;
          margin: 0;
          line-height: 1.3;
          font-family: 'Hind Siliguri', 'Inter', sans-serif;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          transition: color 0.2s ease;
        }

        .bbl-popup-card:hover .bbl-popup-card-title {
          color: #059669;
        }

        .bbl-popup-card-sub {
          font-size: 12px;
          font-weight: 500;
          color: #64748B;
          margin: 0;
          line-height: 1.3;
          font-family: 'Hind Siliguri', 'Inter', sans-serif;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .bbl-popup-card-arrow {
          width: 30px;
          height: 30px;
          min-width: 30px;
          border-radius: 50%;
          background: #F8FAFC;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.25s ease;
        }

        .bbl-popup-card:hover .bbl-popup-card-arrow {
          transform: translateX(3px);
          background: #059669;
        }

        .bbl-popup-card:hover .bbl-popup-card-arrow svg {
          color: #FFFFFF !important;
          stroke: #FFFFFF !important;
        }

        .bbl-popup-empty {
          text-align: center;
          padding: 40px 0;
          color: #64748B;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }

        .bbl-popup-empty p {
          font-size: 14.5px;
          font-weight: 600;
          margin: 0;
          font-family: 'Hind Siliguri', sans-serif;
        }

        /* ── Breadcrumb Bar & Back Navigation ── */
        .bbl-popup-breadcrumb-bar {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 24px;
          background: #F1F5F9;
          border-bottom: 1px solid #E2E8F0;
          flex-shrink: 0;
          overflow-x: auto;
          scrollbar-width: none;
        }
        .bbl-popup-breadcrumb-bar::-webkit-scrollbar {
          display: none;
        }
        .bbl-crumb-back-btn {
          background: #FFFFFF;
          border: 1.5px solid #CBD5E1;
          border-radius: 8px;
          padding: 4px 10px;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 12.5px;
          font-weight: 700;
          color: #0F172A;
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: 'Hind Siliguri', sans-serif;
          flex-shrink: 0;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
        }
        .bbl-crumb-back-btn:hover {
          background: #ECFDF5;
          border-color: #059669;
          color: #059669;
        }
        .bbl-crumb-trail {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          font-family: 'Hind Siliguri', sans-serif;
          white-space: nowrap;
        }
        .bbl-crumb-link {
          background: none;
          border: none;
          padding: 3px 7px;
          color: #059669;
          font-weight: 700;
          cursor: pointer;
          border-radius: 6px;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          transition: background 0.15s ease;
          font-family: 'Hind Siliguri', sans-serif;
        }
        .bbl-crumb-link:hover {
          background: rgba(5, 150, 105, 0.1);
        }
        .bbl-crumb-link.current {
          color: #0F172A;
          font-weight: 800;
          cursor: default;
        }
        .bbl-crumb-link.current:hover {
          background: none;
        }
        .bbl-crumb-arrow {
          color: #94A3B8;
          flex-shrink: 0;
        }

        /* ── Direct Action Banner (View all doctors at current level) ── */
        .bbl-direct-action-banner {
          width: 100%;
          margin-bottom: 12px;
          background: linear-gradient(135deg, #ECFDF5 0%, #F0FDF4 100%);
          border: 1px solid #A7F3D0;
          border-radius: 13px;
          padding: 9px 12px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          cursor: pointer;
          text-align: left;
          box-shadow: 0 2px 6px rgba(5, 150, 105, 0.06);
          transition: background 0.16s ease, border-color 0.16s ease, transform 0.14s ease;
        }
        .bbl-direct-action-banner:hover {
          background: #E6FAF2;
          border-color: #6EE7B7;
        }
        .bbl-direct-action-banner:active {
          transform: scale(0.985);
        }
        .bbl-direct-action-info {
          display: flex;
          align-items: center;
          gap: 9px;
          min-width: 0;
          flex: 1;
        }
        .bbl-direct-action-icon {
          width: 30px;
          height: 30px;
          border-radius: 9px;
          background: #FFFFFF;
          border: 1px solid #BBF7D0;
          color: #059669;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .bbl-direct-action-text {
          font-size: 13px;
          font-weight: 700;
          color: #065F46;
          font-family: 'Hind Siliguri', sans-serif;
          line-height: 1.3;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .bbl-direct-action-btn {
          background: #059669;
          border: none;
          border-radius: 99px;
          color: #FFFFFF;
          padding: 6px 16px;
          font-size: 12.5px;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: 'Hind Siliguri', sans-serif;
          white-space: nowrap;
          flex-shrink: 0;
          box-shadow: 0 2px 6px rgba(5, 150, 105, 0.25);
        }
        .bbl-direct-action-btn:hover {
          background: #047857;
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(5, 150, 105, 0.35);
        }

        /* ── Hierarchy Card Icons ── */
        .bbl-popup-upazila-icon {
          background: #EFF6FF;
          color: #2563EB;
          border: 1px solid #DBEAFE;
        }
        .bbl-popup-card:hover .bbl-popup-upazila-icon {
          background: #2563EB;
          color: #FFFFFF;
          border-color: #2563EB;
        }

        .bbl-popup-union-icon {
          background: #FAF5FF;
          color: #9333EA;
          border: 1px solid #F3E8FF;
        }
        .bbl-popup-card:hover .bbl-popup-union-icon {
          background: #9333EA;
          color: #FFFFFF;
          border-color: #9333EA;
        }

        /* ── Loading Spinner ── */
        .bbl-popup-loading {
          text-align: center;
          padding: 45px 0;
          color: #059669;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }
        .bbl-popup-loading p {
          font-size: 14px;
          font-weight: 600;
          color: #64748B;
          margin: 0;
          font-family: 'Hind Siliguri', sans-serif;
        }
        .bbl-spin {
          animation: bblSpin 0.8s linear infinite;
        }
        @keyframes bblSpin {
          100% { transform: rotate(360deg); }
        }

        /* ── Empty Fallback Action Button ── */
        .bbl-empty-action-btn {
          background: #059669;
          border: none;
          border-radius: 99px;
          color: #FFFFFF;
          padding: 8px 20px;
          font-size: 13.5px;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: 'Hind Siliguri', sans-serif;
          margin-top: 6px;
          box-shadow: 0 3px 10px rgba(5, 150, 105, 0.25);
        }
        .bbl-empty-action-btn:hover {
          background: #047857;
          transform: translateY(-1px);
          box-shadow: 0 6px 14px rgba(5, 150, 105, 0.35);
        }

        @media (max-width: 992px) and (min-width: 769px) {
          .bbl-stats-bar {
            padding: 16px 20px;
            gap: 10px;
          }
          .bbl-stat-item {
            gap: 8px;
          }
          .bbl-stat-val {
            font-size: 18px;
          }
          .bbl-stat-lbl {
            font-size: 12.5px;
          }
        }

        @media (max-width: 768px) {
          .bbl-pills-scroll {
            display: flex !important;
            flex-wrap: nowrap !important;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
            padding-bottom: 6px;
            padding-top: 2px;
            scrollbar-width: none;
          }
          .bbl-pills-scroll::-webkit-scrollbar {
            display: none;
          }
          .bbl-pill-btn {
            flex-shrink: 0;
            white-space: nowrap;
          }

          .bbl-stat-upazila {
            display: none !important;
          }

          .bbl-stats-bar {
            display: grid !important;
            grid-template-columns: repeat(4, 1fr) !important;
            gap: 4px !important;
            padding: 14px 8px !important;
            border-radius: 18px !important;
            background: linear-gradient(135deg, #D1FAE5 0%, #A7F3D0 35%, #99F6E4 70%, #BAE6FD 100%) !important;
            border: 1.5px solid #34D399 !important;
            box-shadow: 0 6px 20px rgba(13, 148, 136, 0.16) !important;
          }
          .bbl-stat-divider {
            display: none !important;
          }
          .bbl-stat-item {
            grid-column: span 1 !important;
            flex-direction: column !important;
            align-items: center !important;
            text-align: center !important;
            gap: 5px !important;
            min-width: 0 !important;
          }
          .bbl-stat-item.bbl-stat-wide {
            grid-column: span 1 !important;
          }
          .bbl-stat-icon-wrap {
            width: 38px !important;
            height: 38px !important;
            border-radius: 10px !important;
            background: #FFFFFF !important;
            box-shadow: 0 3px 8px rgba(6, 78, 59, 0.14) !important;
          }
          .bbl-stat-icon-wrap svg {
            width: 20px !important;
            height: 20px !important;
          }
          .bbl-stat-text {
            flex-direction: column !important;
            align-items: center !important;
            gap: 2px !important;
            line-height: 1.15 !important;
          }
          .bbl-stat-val {
            font-size: 15.5px !important;
            font-weight: 800 !important;
            color: #064E3B !important;
            white-space: nowrap !important;
          }
          .bbl-stat-lbl {
            font-size: 12px !important;
            font-weight: 800 !important;
            color: #065F46 !important;
            white-space: nowrap !important;
          }

          /* Specialties Style Mobile Bottom Sheet */
          .bbl-popup-overlay {
            padding: 0 !important;
            align-items: flex-end !important;
            touch-action: none;
            overscroll-behavior: none;
            overscroll-behavior-y: none;
          }

          .bbl-popup-sheet {
            max-width: 100% !important;
            height: 70vh !important;
            height: 70dvh !important;
            max-height: 72dvh !important;
            border-radius: 16px 16px 0 0 !important;
            animation: bblSheetSlideUp 0.28s cubic-bezier(0.22, 1, 0.36, 1);
            overscroll-behavior: none;
            overscroll-behavior-y: none;
            transition: height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1);
          }

          .bbl-popup-sheet.is-expanded {
            height: 92vh !important;
            height: 92dvh !important;
            max-height: 94dvh !important;
          }

          @keyframes bblSheetSlideUp {
            from { transform: translateY(100%); }
            to { transform: translateY(0); }
          }

          .bbl-sheet-drag-zone {
            display: flex !important;
          }

          .bbl-popup-header {
            padding: 4px 14px 10px !important;
            gap: 8px !important;
            cursor: grab;
            touch-action: none;
            user-select: none;
          }

          .bbl-popup-title {
            font-size: 15.5px !important;
            gap: 6px !important;
            flex-wrap: nowrap !important;
          }

          .bbl-popup-badge {
            font-size: 10.5px !important;
            padding: 2px 7px !important;
            flex-shrink: 0 !important;
          }

          .bbl-popup-sub {
            font-size: 11px !important;
            margin-top: 2px !important;
            white-space: nowrap !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
          }

          .bbl-popup-search-area {
            padding: 10px 16px !important;
            gap: 10px !important;
          }

          .bbl-popup-search-box {
            padding: 7px 12px !important;
          }

          .bbl-popup-search-input {
            font-size: 13.5px !important;
          }

          .bbl-popup-body {
            padding: 14px 16px 28px !important;
            overscroll-behavior: none;
            overscroll-behavior-y: none;
          }

          .bbl-popup-grid {
            grid-template-columns: 1fr !important;
            gap: 9px !important;
          }

          .bbl-popup-card {
            padding: 11px 13px !important;
            border-radius: 14px !important;
          }

          .bbl-popup-card-icon {
            width: 40px !important;
            height: 40px !important;
            min-width: 40px !important;
            border-radius: 10px !important;
          }

          .bbl-popup-card-title {
            font-size: 14px !important;
          }

          .bbl-popup-card-sub {
            font-size: 11.5px !important;
          }

          .bbl-popup-breadcrumb-bar {
            padding: 6px 12px !important;
            gap: 6px !important;
            align-items: center !important;
          }
          .bbl-crumb-back-btn {
            width: 26px !important;
            height: 26px !important;
            padding: 0 !important;
            border-radius: 50% !important;
            justify-content: center !important;
            flex-shrink: 0 !important;
          }
          .bbl-crumb-back-text {
            display: none !important;
          }
          .bbl-crumb-trail {
            font-size: 11px !important;
            gap: 3px !important;
            flex-wrap: nowrap !important;
          }
          .bbl-crumb-link {
            font-size: 11px !important;
            gap: 3px !important;
            white-space: nowrap !important;
          }
          .bbl-crumb-pin {
            display: none !important;
          }
          .bbl-direct-action-banner {
            flex-direction: row !important;
            align-items: center !important;
            gap: 8px !important;
            padding: 8px 10px !important;
          }
          .bbl-direct-action-text {
            font-size: 12.5px !important;
          }
          .bbl-direct-action-btn {
            width: auto !important;
            flex-shrink: 0 !important;
            padding: 5px 10px !important;
            font-size: 11.5px !important;
            border-radius: 999px !important;
          }
        }

        @media (max-width: 360px) {
          .bbl-stats-bar {
            padding: 11px 4px !important;
            gap: 2px !important;
          }
          .bbl-stat-icon-wrap {
            width: 33px !important;
            height: 33px !important;
            border-radius: 8px !important;
          }
          .bbl-stat-icon-wrap svg {
            width: 17px !important;
            height: 17px !important;
          }
          .bbl-stat-val {
            font-size: 13.5px !important;
          }
          .bbl-stat-lbl {
            font-size: 11px !important;
          }
        }
      `}</style>
    </section>
  )
}

// ─── HOMEPAGE FAQ SECTION (WITH SCHEMA SUPPORT) ─────────────────────────────
function HomepageFaqSection() {
  const [openIndex, setOpenIndex] = useState(0)

  const faqs = [
    {
      q: 'কিভাবে DoctorBooklet-এ বিশেষজ্ঞ ডাক্তারের অ্যাপয়েন্টমেন্ট বুক করব?',
      a: 'DoctorBooklet-এ ডাক্তার বা স্পেশালিটি অনুসন্ধান করে আপনার পছন্দের ডাক্তারের প্রোফাইলে প্রবেশ করুন। এরপর আপনার সুবিধাজনক চেম্বার এবং সময় নির্বাচন করে সহজেই অ্যাপয়েন্টমেন্ট নিশ্চিত করুন।'
    },
    {
      q: 'অনলাইন সিরিয়াল বুকিং করতে কোন অতিরিক্ত ফি লাগে?',
      a: 'না, DoctorBooklet প্ল্যাটফর্মের মাধ্যমে অ্যাপয়েন্টমেন্ট বুকিং সম্পূর্ণ ফ্রি। আপনি চেম্বারে পৌঁছে ডাক্তারের নির্ধারিত ভিজিট ফি প্রদান করবেন।'
    },
    {
      q: 'হাসপাতালের জরুরি অ্যাম্বুলেন্স ও আইসিইউ সেবা কিভাবে খুঁজব?',
      a: 'আমাদের হাসপাতাল ডিরেক্টরিতে জেলা ও থানা ভিত্তিক ফিল্টার ব্যবহার করে ২৪/৭ ইমার্জেন্সি, আইসিইউ এবং অ্যাম্বুলেন্স সেবা সমৃদ্ধ হাসপাতাল তাৎক্ষণিক খুঁজে নিতে পারেন।'
    },
    {
      q: 'অ্যাপয়েন্টমেন্ট বাতিল বা সময় পরিবর্তন করা যাবে কি?',
      a: 'হ্যাঁ, বুকিং সম্পন্ন হলে আপনার মোবাইল নম্বরে প্রাপ্ত বুকিং ট্র্যাকিং লিংকের মাধ্যমে সহজে অ্যাপয়েন্টমেন্ট রিসিডিউল বা বাতিল করতে পারবেন।'
    },
    {
      q: 'টেলিমেডিসিন বা অনলাইন ভিডিও কনসালটেশন পাওয়া যাবে কি?',
      a: 'হ্যাঁ, যেসকল ডাক্তারের প্রোফাইলে "টেলিমেডিসিন সুবিধা" উল্লেখ রয়েছে, তাদের সাথে আপনি ঘরে বসেই সরাসরি ভিডিও কলে পরামর্শ গ্রহণ করতে পারেন।'
    }
  ]

  const handleToggle = (i) => {
    setOpenIndex(prev => (prev === i ? null : i))
  }

  return (
    <section className="homepage-faq-section" style={{ padding: '36px 0 32px', background: '#F8FAFC' }}>
      <Container style={{ maxWidth: 880 }}>
        <div className="faq-header-wrap text-center mb-4">
          <h2 className="faq-header-title fw-bold text-dark" style={{ fontSize: 'clamp(22px, 3.5vw, 30px)', fontFamily: "'Hind Siliguri', sans-serif", marginBottom: 6 }}>
            সাধারণ জিজ্ঞাসা ও উত্তর
          </h2>
          <p className="faq-header-sub text-muted" style={{
            fontSize: 'clamp(12px, 3.2vw, 14.5px)',
            fontFamily: "'Hind Siliguri', sans-serif",
            margin: '0 auto',
            lineHeight: 1.4,
            fontWeight: 500
          }}>
            DoctorBooklet ব্যবহার ও সেবা সংক্রান্ত তথ্যাবলী
          </p>
        </div>

        <div className="faq-list-wrap d-flex flex-column gap-2">
          {faqs.map((faq, i) => {
            const isOpen = openIndex === i
            return (
              <div
                key={i}
                className={`faq-card bg-white rounded-3 border${isOpen ? ' is-open' : ''}`}
                style={{
                  boxShadow: isOpen ? '0 4px 16px rgba(0, 184, 117, 0.08)' : '0 1px 2px rgba(0, 0, 0, 0.03)',
                  borderColor: isOpen ? '#86EFAC' : '#E2E8F0',
                  transition: 'all 0.25s ease',
                  overflow: 'hidden'
                }}
              >
                <button
                  type="button"
                  onClick={() => handleToggle(i)}
                  className="faq-toggle-btn w-100 d-flex align-items-center justify-content-between text-start border-0 bg-transparent"
                  style={{ cursor: 'pointer', outline: 'none', gap: 10, padding: '11px 16px' }}
                  aria-expanded={isOpen}
                >
                  <span
                    className="faq-q-badge d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                    style={{
                      width: 24,
                      height: 24,
                      background: isOpen ? '#00B875' : '#F1F5F9',
                      color: isOpen ? '#FFFFFF' : '#64748B',
                      border: isOpen ? '1px solid #00B875' : '1px solid #E2E8F0',
                      fontSize: 12.5,
                      fontWeight: 800,
                      fontFamily: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif",
                      transition: 'all 0.25s ease'
                    }}
                  >
                    ?
                  </span>
                  <span
                    className="faq-question-text mb-0"
                    style={{
                      fontSize: 15,
                      fontWeight: 600,
                      color: isOpen ? '#15803D' : '#1E293B',
                      fontFamily: "'Hind Siliguri', sans-serif",
                      lineHeight: 1.35,
                      flex: 1,
                      transition: 'color 0.2s ease'
                    }}
                  >
                    {faq.q}
                  </span>
                  <span
                    className="faq-toggle-icon d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                    style={{
                      width: 26,
                      height: 26,
                      background: isOpen ? '#ECFDF5' : '#F8FAFC',
                      color: isOpen ? '#00B875' : '#64748B',
                      transition: 'all 0.25s ease',
                      border: isOpen ? '1px solid #A7F3D0' : '1px solid #E2E8F0',
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)'
                    }}
                  >
                    <IconChevronDown size={15} stroke={2.4} />
                  </span>
                </button>

                {isOpen && (
                  <div
                    className="faq-answer-wrap pt-0"
                    style={{
                      padding: '0 16px 12px 16px',
                      animation: 'faqFadeIn 0.3s ease'
                    }}
                  >
                    <div className="faq-answer-divider" style={{ height: 1, background: '#F1F5F9', marginBottom: 10 }} />
                    <p
                      className="text-muted mb-0"
                      style={{
                        fontSize: 13.8,
                        lineHeight: 1.55,
                        fontFamily: "'Hind Siliguri', sans-serif",
                        color: '#475569'
                      }}
                    >
                      {faq.a}
                    </p>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* আরও জানুন / সহায়তা কেন্দ্র Clean Modern Pill Button */}
        <div className="faq-more-btn-wrap text-center mt-4 pt-1">
          <Link
            to="/support"
            className="faq-more-btn"
          >
            <IconHelp size={17} stroke={2.2} />
            <span>সকল প্রশ্নোত্তর ও সহায়তা কেন্দ্র</span>
            <IconArrowRight size={15} stroke={2.4} />
          </Link>
        </div>
      </Container>

      <style>{`
        @keyframes faqFadeIn {
          from { opacity: 0; transform: translateY(-6px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .faq-more-btn {
          background: #FFFFFF;
          color: #059669;
          border: 1.5px solid #059669;
          border-radius: 9999px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 8px 24px;
          font-size: 13.8px;
          font-weight: 700;
          font-family: 'Hind Siliguri', sans-serif;
          transition: all 0.22s cubic-bezier(0.4, 0, 0.2, 1);
          text-decoration: none !important;
          box-shadow: 0 2px 8px rgba(5, 150, 105, 0.08);
          cursor: pointer;
        }

        .faq-more-btn:hover {
          background: #059669;
          color: #FFFFFF !important;
          border-color: #059669;
          transform: translateY(-2px);
          box-shadow: 0 6px 18px rgba(5, 150, 105, 0.22);
        }

        .faq-more-btn:active {
          transform: translateY(0);
          box-shadow: 0 2px 6px rgba(5, 150, 105, 0.15);
        }

        @media (max-width: 768px) {
          .homepage-faq-section {
            padding-top: 24px !important;
            padding-bottom: 88px !important;
          }
          .faq-header-wrap {
            margin-bottom: 16px !important;
          }
          .faq-header-title {
            font-size: 20px !important;
            font-weight: 700 !important;
            letter-spacing: -0.01em;
            margin-bottom: 4px !important;
            color: #0F172A !important;
          }
          .faq-header-sub {
            font-size: 12.5px !important;
            font-weight: 400 !important;
            color: #64748B !important;
          }
          .faq-list-wrap {
            gap: 9px !important;
          }
          .faq-card {
            border-radius: 14px !important;
            border-color: #E8EEF5 !important;
            box-shadow: 0 1px 3px rgba(15, 23, 42, 0.035) !important;
          }
          .faq-card.is-open {
            border-color: #A7F3D0 !important;
            box-shadow: 0 6px 18px rgba(5, 150, 105, 0.08) !important;
          }
          .faq-toggle-btn {
            padding: 12px 13px !important;
            gap: 10px !important;
            align-items: flex-start !important;
          }
          .faq-q-badge {
            width: 22px !important;
            height: 22px !important;
            font-size: 11px !important;
            font-weight: 700 !important;
            margin-top: 1px;
            background: #ECFDF5 !important;
            color: #059669 !important;
            border-color: #D1FAE5 !important;
          }
          .faq-card.is-open .faq-q-badge {
            background: #059669 !important;
            color: #FFFFFF !important;
            border-color: #059669 !important;
          }
          .faq-question-text {
            font-size: 13.5px !important;
            line-height: 1.52 !important;
            font-weight: 500 !important;
            color: #1E293B !important;
            letter-spacing: -0.005em;
          }
          .faq-card.is-open .faq-question-text {
            font-weight: 600 !important;
            color: #047857 !important;
          }
          .faq-toggle-icon {
            width: 22px !important;
            height: 22px !important;
            margin-top: 1px;
            background: transparent !important;
            border: none !important;
            color: #94A3B8 !important;
          }
          .faq-card.is-open .faq-toggle-icon {
            color: #059669 !important;
          }
          .faq-toggle-icon svg {
            width: 16px !important;
            height: 16px !important;
          }
          .faq-answer-wrap {
            padding: 0 14px 13px 45px !important;
          }
          .faq-answer-divider {
            margin-bottom: 9px !important;
          }
          .faq-answer-wrap p {
            font-size: 12.8px !important;
            line-height: 1.65 !important;
            font-weight: 400 !important;
            color: #475569 !important;
          }
          .faq-more-btn-wrap {
            margin-top: 18px !important;
            margin-bottom: 6px !important;
          }
          .faq-more-btn {
            font-size: 13px !important;
            font-weight: 600 !important;
            padding: 9px 18px !important;
            gap: 7px !important;
            background: #ECFDF5 !important;
            color: #047857 !important;
            border: 1px solid #A7F3D0 !important;
            box-shadow: none !important;
          }
        }
      `}</style>
    </section>
  )
}

// ─── PATIENT TESTIMONIALS SECTION (EXACT REFERENCE DESIGN) ─────────────────
function PatientTestimonialsSection() {
  const [cms, setCms] = useState(getContent())

  useEffect(() => {
    const handleUpdate = () => setCms(getContent())
    window.addEventListener('cms-updated', handleUpdate)
    return () => window.removeEventListener('cms-updated', handleUpdate)
  }, [])

  const sec = cms?.testimonials || {}
  const rawTitle = sec.title
  const title = (!rawTitle || rawTitle === 'হাজারো রোগীর ভরসা ও সন্তুষ্টি') ? 'রোগীদের আস্থা ও ভালোবাসা' : rawTitle

  const rawSubtitle = sec.subtitle
  const subtitle = (!rawSubtitle || rawSubtitle.includes('আমাদের সেবা ব্যবহার করে যারা') || rawSubtitle.includes('তাদের কথা শুনুন'))
    ? 'আমাদের সেবা নিয়ে রোগীদের বাস্তব মতামত'
    : rawSubtitle
  const testimonials = (sec.items && sec.items.length > 0) ? sec.items : [
    {
      name: 'ঐশী খান',
      role: 'রোগী (ঢাকা)',
      rating: 5,
      image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      comment: 'ঘরে বসেই মাত্র কয়েক ক্লিকে ধানমন্ডির সেরা শিশু বিশেষজ্ঞ ডাক্তারের অ্যাপয়েন্টমেন্ট বুক করতে পেরেছি! সময় বেঁচেছে অনেক এবং সিরিয়ালও সঠিক সময়ে পেয়েছি।'
    },
    {
      name: 'মনিরুল ইসলাম',
      role: 'রোগী (সিলেট)',
      rating: 5,
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      comment: 'জরুরি প্রয়োজনে অভিজ্ঞ হৃদরোগ বিশেষজ্ঞ ডাক্তার খুঁজে পাওয়া ছিল কঠিন। কিন্তু এই প্ল্যাটফর্মের মাধ্যমে সরাসরি সিরিয়াল ও ডিজিটাল টিকিট পেয়ে খুব উপকার হয়েছে।'
    },
    {
      name: 'তানজিলা রহমান',
      role: 'রোগী (চট্টগ্রাম)',
      rating: 5,
      image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
      comment: 'হাসপাতালে ঘণ্টার পর ঘণ্টা সিরিয়ালের লাইনে দাঁড়িয়ে থাকার দিন শেষ! এখন স্মার্টফোন থেকেই সিরিয়াল দেওয়া যায় আর নোটিফিকেশনও পাওয়া যায়।'
    },
    {
      name: 'মোঃ আরিফ হোসেন',
      role: 'রোগী (রাজশাহী)',
      rating: 5,
      image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      comment: 'যাচাইকৃত বিএমডিসি নিবন্ধিত বিশেষজ্ঞ ডাক্তারদের সরাসরি চেম্বার ঠিকানা ও সিরিয়াল নম্বর সহজে জানা যায়। প্ল্যাটফর্মটির সেবা সত্যি প্রশংসনীয়।'
    }
  ]

  return (
    <section style={{ background: '#FFFFFF', padding: '38px 0 36px' }}>
      <Container>
        {/* Section Title Header */}
        <div className="testimonial-header-wrap" style={{ textAlign: 'center', maxWidth: 680, margin: '0 auto 30px' }}>
          <h2 style={{
            fontSize: 'clamp(21px, 3.5vw, 32px)',
            fontWeight: 900,
            color: '#0F172A',
            margin: 0,
            fontFamily: "'Hind Siliguri', 'Inter', sans-serif"
          }}>
            {title}
          </h2>
          {/* Decorative Center Accent Divider */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            marginTop: 12
          }}>
            <span style={{
              width: 46,
              height: 2.5,
              background: 'linear-gradient(90deg, transparent, #059669)',
              borderRadius: 4
            }} />
            <span style={{
              width: 9,
              height: 9,
              background: '#059669',
              borderRadius: 2,
              transform: 'rotate(45deg)',
              boxShadow: '0 2px 6px rgba(5, 150, 105, 0.35)',
              display: 'inline-block'
            }} />
            <span style={{
              width: 46,
              height: 2.5,
              background: 'linear-gradient(90deg, #059669, transparent)',
              borderRadius: 4
            }} />
          </div>
        </div>

        {/* Swiper Slider Wrapper */}
        <div className="testimonial-slider-wrapper">
          <Swiper
            modules={[Autoplay, Pagination]}
            spaceBetween={24}
            slidesPerView={1}
            autoplay={{ delay: 4000, disableOnInteraction: false }}
            loop={true}
            pagination={{
              clickable: true,
              el: '.testimonial-custom-pagination',
            }}
            breakpoints={{
              768: { slidesPerView: 2 },
            }}
            className="testimonial-swiper"
          >
            {testimonials.map((item, index) => (
              <SwiperSlide key={index} style={{ height: 'auto' }}>
                <div style={{
                  background: '#FFFFFF',
                  border: '1.5px solid #E2E8F0',
                  borderRadius: 16,
                  padding: '24px 22px 22px',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 4px 16px rgba(15,23,42,0.04)',
                  transition: 'all 0.3s ease'
                }}
                className="testimonial-card"
                >
                  {/* Top Header: Avatar & Name */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <img
                        src={item.image}
                        alt={item.name}
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: '50%',
                          objectFit: 'cover',
                          border: '2px solid #F0FDFA'
                        }}
                      />
                      <div>
                        <h4 style={{
                          fontSize: 15.5,
                          fontWeight: 800,
                          color: '#0F172A',
                          margin: 0,
                          fontFamily: "'Hind Siliguri', sans-serif"
                        }}>
                          {item.name}
                        </h4>
                        <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600, fontFamily: "'Hind Siliguri', sans-serif" }}>
                          {item.role}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Comment Text */}
                  <p style={{
                    fontSize: 14,
                    color: '#334155',
                    lineHeight: 1.65,
                    margin: 0,
                    fontWeight: 500,
                    fontFamily: "'Hind Siliguri', sans-serif",
                    flexGrow: 1
                  }}>
                    "{item.comment}"
                  </p>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>

          {/* Bottom Moving Circle / Pill Pagination */}
          <div className="testimonial-custom-pagination"></div>
        </div>

        <style>{`
          .testimonial-slider-wrapper {
            position: relative;
          }

          .testimonial-swiper {
            padding-top: 4px !important;
            padding-bottom: 6px !important;
            padding-left: 2px !important;
            padding-right: 2px !important;
          }

          .testimonial-card:hover {
            border-color: #00B875 !important;
            box-shadow: 0 8px 24px rgba(0, 184, 117, 0.08) !important;
            transform: translateY(-3px);
          }

          .testimonial-custom-pagination {
            display: flex;
            justify-content: center;
            align-items: center;
            gap: 8px;
            margin-top: 14px;
            z-index: 10;
          }

          .testimonial-custom-pagination .swiper-pagination-bullet {
            width: 10px;
            height: 10px;
            background: #CBD5E1;
            opacity: 0.8;
            border-radius: 99px;
            margin: 0 !important;
            transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
            cursor: pointer;
          }

          .testimonial-custom-pagination .swiper-pagination-bullet:hover {
            background: #94A3B8;
            opacity: 1;
          }

          .testimonial-custom-pagination .swiper-pagination-bullet-active {
            width: 28px;
            height: 10px;
            background: #00B875;
            border-radius: 99px;
            opacity: 1;
            box-shadow: 0 2px 8px rgba(0, 184, 117, 0.4);
          }

          @media (max-width: 767px) {
            .testimonial-header-wrap {
              margin-bottom: 20px !important;
            }
            .testimonial-card {
              padding: 18px 16px !important;
            }
          }
        `}</style>
      </Container>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
function DarkRegistrationSection() {
  const navigate = useNavigate()
  const scrollContainerRef = useRef(null)
  const [activeDot, setActiveDot] = useState(0)

  const roles = [
    {
      badge: 'ডাক্তারদের জন্য',
      title: 'Doctor Registration',
      subTitle: 'ডাক্তার হিসেবে যোগ দিন',
      desc: 'চেম্বার পরিচালনা ও ডিজিটাল সেবা প্রদান',
      features: [
        'মাল্টি-চেম্বার ও শিফট কন্ট্রোল',
        'চেম্বার স্মার্ট টিভি ডিসপ্লে বোর্ড',
        'ডিজিটাল ই-প্রেসক্রিপশন বিল্ডার'
      ],
      infoLink: '/register-doctor',
      registerLink: '/register?role=doctor',
      icon: <IconStethoscope size={36} color="#059669" stroke={2.2} />,
    },
    {
      badge: 'হাসপাতালের জন্য',
      title: 'Hospital Registration',
      subTitle: 'হাসপাতাল পার্টনার হোন',
      desc: 'হাসপাতালের তথ্য ও সার্ভিস পরিচালনা',
      features: [
        'সেন্ট্রাল ওপিডি ও টোকেন কাউন্টার',
        'বিশেষজ্ঞ ডাক্তার প্যানেল ম্যানেজমেন্ট',
        'লাইভ পেশেন্ট কিউ মনিটর'
      ],
      infoLink: '/register-hospital',
      registerLink: '/register?role=hospital',
      icon: <IconBuildingHospital size={36} color="#059669" stroke={2.2} />,
    },
    {
      badge: 'রোগীদের জন্য',
      title: 'Patient Registration',
      subTitle: 'পেশেন্ট হিসেবে যুক্ত হোন',
      desc: 'বিশেষজ্ঞ ডাক্তার ও দ্রুত সিরিয়াল বুকিং',
      features: [
        'যাচাইকৃত বিশেষজ্ঞ ডাক্তারের সন্ধান',
        'তাৎক্ষণিক ডিজিটাল সিরিয়াল বুকিং',
        'অনলাইন টিকিট ও লাইভ কিউ ট্র্যাক'
      ],
      infoLink: '/register-patient',
      registerLink: '/register?role=patient',
      icon: <IconUserHeart size={36} color="#059669" stroke={2.2} />,
    }
  ]

  const handleScroll = () => {
    const el = scrollContainerRef.current
    if (!el) return
    const cardWidth = el.scrollWidth / roles.length
    const currentIndex = Math.round(el.scrollLeft / cardWidth)
    setActiveDot(Math.min(Math.max(currentIndex, 0), roles.length - 1))
  }

  const scrollToCard = (index) => {
    const el = scrollContainerRef.current
    if (!el) return
    const cards = el.querySelectorAll('.reg-card-col')
    if (cards[index]) {
      cards[index].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
      setActiveDot(index)
    }
  }

  return (
    <section className="registration-section" style={{ padding: '38px 0 36px', background: '#F8FAFC' }}>
      <Container>
        {/* Header Title & Subtitle (Clean, Compact & Premium) */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <h2 style={{
            fontSize: 'clamp(20px, 3.2vw, 30px)',
            fontWeight: 900,
            color: '#0F172A',
            marginBottom: 6,
            fontFamily: "'Hind Siliguri', 'Inter', sans-serif"
          }}>
            আপনার প্রোফাইল <span style={{ color: '#059669' }}>বেছে নিন</span>
          </h2>
          <p style={{
            fontSize: 'clamp(12px, 3.2vw, 13.5px)',
            color: '#64748B',
            fontWeight: 500,
            maxWidth: 520,
            margin: '0 auto',
            fontFamily: "'Hind Siliguri', sans-serif",
            lineHeight: 1.4,
            whiteSpace: 'nowrap'
          }}>
            সুবিধা ও ফিচার জেনে সরাসরি যুক্ত হোন
          </p>
        </div>

        {/* Modern Clean White 3-Cards: Desktop 3-Cols / Mobile Horizontal Swipe Carousel */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="reg-cards-scroll-container"
        >
          {roles.map((item, i) => (
            <div key={i} className="reg-card-col">
              <div
                onClick={() => navigate(item.infoLink)}
                className="reg-white-card"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') navigate(item.infoLink) }}
                title="বিস্তারিত ফিচার ও সুবিধা পড়তে ক্লিক করুন"
              >
                {/* Icon Wrapper */}
                <div className="reg-icon-wrap">
                  {item.icon}
                </div>

                {/* Title */}
                <h3 className="reg-card-title">
                  {item.title}
                </h3>

                {/* Bangla Subtitle Pill */}
                <span className="reg-sub-pill">
                  {item.subTitle}
                </span>

                {/* Description */}
                <p className="reg-card-desc">
                  {item.desc}
                </p>

                {/* Core Feature Highlights */}
                <div className="reg-features-box">
                  {item.features.map((feat, fIdx) => (
                    <div key={fIdx} className="reg-feature-item">
                      <span className="reg-check-dot">
                        <IconCheck size={11} stroke={3} />
                      </span>
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>

                {/* Dual Action Buttons Row */}
                <div className="reg-card-actions-row">
                  <button
                    type="button"
                    className="reg-btn-details"
                    onClick={(e) => {
                      e.stopPropagation()
                      navigate(item.infoLink)
                    }}
                    title="সকল ফিচার ও সুবিধা বিস্তারিত জানুন"
                  >
                    <span>বিস্তারিত সুবিধা</span>
                    <IconArrowUpRight size={14} stroke={2.5} />
                  </button>

                  <button
                    type="button"
                    className="reg-btn-register"
                    onClick={(e) => {
                      e.stopPropagation()
                      navigate(item.registerLink)
                    }}
                    title="সরাসরি নিবন্ধন ফর্মে যান"
                  >
                    <span>নিবন্ধন করুন</span>
                    <IconArrowRight size={14} stroke={2.5} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Mobile Swipe Pagination Indicator Dots */}
        <div className="reg-mobile-dots d-flex d-md-none justify-content-center align-items-center gap-2 mt-2 mb-1">
          {roles.map((_, idx) => (
            <span
              key={idx}
              className={`reg-dot ${activeDot === idx ? 'active' : ''}`}
              onClick={() => scrollToCard(idx)}
              aria-label={`Slide ${idx + 1}`}
            />
          ))}
        </div>

        {/* Bottom Green Action Button (Desktop Only) */}
        <div className="d-none d-md-block" style={{ textAlign: 'center', marginTop: 30 }}>
          <button
            onClick={() => navigate('/register')}
            className="reg-bottom-cta-btn"
          >
            <span>নিবন্ধন নির্বাচন করুন</span>
            <IconArrowRight size={18} stroke={2.5} />
          </button>
        </div>
      </Container>

      <style>{`
        .reg-cards-scroll-container {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 24px;
          align-items: stretch;
        }

        .reg-card-col {
          display: flex;
          flex-direction: column;
          height: 100%;
        }

        .reg-white-card {
          background: #FFFFFF;
          border: 1.5px solid #E2E8F0;
          border-radius: 20px;
          padding: 34px 24px 28px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          position: relative;
          cursor: pointer;
          width: 100%;
          height: 100%;
          min-height: 375px;
          box-shadow: 0 4px 20px rgba(15, 23, 42, 0.04);
          transition: all 0.32s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .reg-white-card:hover {
          transform: translateY(-6px);
          border-color: #059669;
          box-shadow: 0 16px 36px rgba(5, 150, 105, 0.12);
        }

        .reg-role-badge {
          font-size: 12px;
          font-weight: 700;
          color: #059669;
          letter-spacing: 0.3px;
          font-family: 'Hind Siliguri', sans-serif;
          background: #E8F8F2;
          padding: 4px 14px;
          border-radius: 999px;
          border: 1px solid rgba(5, 150, 105, 0.2);
        }

        .reg-card-top-bar {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 14px;
        }

        .reg-details-tag {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 11px;
          font-weight: 700;
          color: #059669;
          background: #ECFDF5;
          padding: 3px 10px;
          border-radius: 999px;
          border: 1px solid #A7F3D0;
          font-family: 'Hind Siliguri', sans-serif;
          transition: all 0.2s ease;
          cursor: pointer;
        }

        .reg-white-card:hover .reg-details-tag {
          background: #059669;
          color: #FFFFFF;
          border-color: #059669;
          transform: translateY(-1px);
        }

        .reg-features-box {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 7px;
          margin: 0 0 20px 0;
          text-align: left;
          background: #F8FAFC;
          padding: 12px 14px;
          border-radius: 12px;
          border: 1px solid #F1F5F9;
        }

        .reg-feature-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: #334155;
          font-weight: 600;
          font-family: 'Hind Siliguri', sans-serif;
        }

        .reg-check-dot {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #DCFCE7;
          color: #059669;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .reg-card-actions-row {
          width: 100%;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          margin-top: auto;
        }

        .reg-btn-details {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          font-size: 12.5px;
          font-weight: 700;
          color: #059669;
          background: #FFFFFF;
          padding: 8px 8px;
          border-radius: 10px;
          border: 1.5px solid #A7F3D0;
          font-family: 'Hind Siliguri', sans-serif;
          cursor: pointer;
          transition: all 0.2s ease;
          white-space: nowrap;
        }

        .reg-btn-details:hover {
          background: #ECFDF5;
          border-color: #059669;
          transform: translateY(-1px);
        }

        .reg-btn-register {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          font-size: 12.5px;
          font-weight: 700;
          color: #FFFFFF;
          background: linear-gradient(135deg, #059669, #10B981);
          padding: 8px 8px;
          border-radius: 10px;
          border: none;
          font-family: 'Hind Siliguri', sans-serif;
          cursor: pointer;
          transition: all 0.2s ease;
          box-shadow: 0 2px 6px rgba(5, 150, 105, 0.25);
          white-space: nowrap;
        }

        .reg-btn-register:hover {
          background: linear-gradient(135deg, #047857, #059669);
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(5, 150, 105, 0.35);
        }

        .reg-icon-wrap {
          width: 68px;
          height: 68px;
          border-radius: 20px;
          background: #ECFDF5;
          border: 2px solid #A7F3D0;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 18px;
          box-shadow: 0 6px 16px rgba(5, 150, 105, 0.08);
          transition: transform 0.3s ease, background 0.3s ease, border-color 0.3s ease;
        }

        .reg-white-card:hover .reg-icon-wrap {
          transform: translateY(-4px) scale(1.08);
          background: #D1FAE5;
          border-color: #059669;
        }

        .reg-card-title {
          font-size: 19px;
          font-weight: 800;
          color: #0F172A;
          margin-bottom: 8px;
          font-family: 'Inter', sans-serif;
          transition: color 0.25s ease;
        }

        .reg-white-card:hover .reg-card-title {
          color: #059669;
        }

        .reg-sub-pill {
          font-size: 12px;
          font-weight: 700;
          color: #FFFFFF;
          background: #059669;
          padding: 4px 14px;
          border-radius: 6px;
          margin-bottom: 14px;
          display: inline-block;
          font-family: 'Hind Siliguri', sans-serif;
          box-shadow: 0 2px 8px rgba(5, 150, 105, 0.25);
          transition: background 0.2s ease;
        }

        .reg-card-desc {
          font-size: 13.5px;
          color: #64748B;
          line-height: 1.4;
          margin: 0 0 18px 0;
          font-weight: 500;
          font-family: 'Hind Siliguri', sans-serif;
          white-space: nowrap;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .reg-bottom-cta-btn {
          background: #059669;
          color: #FFFFFF;
          border: none;
          border-radius: 999px;
          padding: 14px 42px;
          font-weight: 800;
          font-size: 15.5px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          box-shadow: 0 8px 24px rgba(5, 150, 105, 0.25);
          transition: all 0.3s ease;
          font-family: 'Hind Siliguri', sans-serif;
        }
        .reg-bottom-cta-btn:hover {
          transform: translateY(-2px);
          background: #047857;
        }

        @media (max-width: 767px) {
          .registration-section {
            padding: 22px 0 16px !important;
          }
          .reg-cards-scroll-container {
            display: flex !important;
            flex-direction: row !important;
            flex-wrap: nowrap !important;
            overflow-x: auto !important;
            scroll-snap-type: x mandatory !important;
            -webkit-overflow-scrolling: touch !important;
            scrollbar-width: none !important;
            padding: 6px 16px 10px 16px !important;
            margin: 0 -12px !important;
            gap: 12px !important;
            align-items: stretch !important;
          }
          .reg-cards-scroll-container::-webkit-scrollbar {
            display: none !important;
          }

          .reg-card-col {
            flex: 0 0 82% !important;
            max-width: 310px !important;
            scroll-snap-align: center !important;
            scroll-snap-stop: always !important;
            display: flex !important;
            flex-direction: column !important;
            height: auto !important;
          }

          .reg-white-card {
            padding: 20px 14px 16px !important;
            border-radius: 18px !important;
            box-shadow: 0 4px 16px rgba(15, 23, 42, 0.06) !important;
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
            height: 100% !important;
            min-height: 335px !important;
          }

          .reg-card-top-bar {
            margin-bottom: 8px !important;
          }

          .reg-details-tag {
            font-size: 10px !important;
            padding: 2px 7px !important;
          }

          .reg-role-badge {
            font-size: 11px !important;
            margin-bottom: 0 !important;
            padding: 3px 10px !important;
          }

          .reg-icon-wrap {
            width: 54px !important;
            height: 54px !important;
            border-radius: 16px !important;
            margin-bottom: 10px !important;
          }

          .reg-card-title {
            font-size: 16px !important;
            margin-bottom: 5px !important;
          }

          .reg-sub-pill {
            font-size: 11px !important;
            padding: 3px 10px !important;
            margin-bottom: 8px !important;
          }

          .reg-card-desc {
            font-size: clamp(11px, 3.2vw, 12px) !important;
            margin-bottom: 12px !important;
            line-height: 1.35 !important;
            min-height: auto !important;
            white-space: nowrap !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
          }

          .reg-features-box {
            padding: 8px 10px !important;
            margin-bottom: 14px !important;
            gap: 5px !important;
          }

          .reg-feature-item {
            font-size: 11px !important;
          }

          .reg-check-dot {
            width: 15px !important;
            height: 15px !important;
          }

          .reg-card-actions-row {
            grid-template-columns: 1fr 1fr !important;
            gap: 6px !important;
          }

          .reg-btn-details, .reg-btn-register {
            font-size: 11px !important;
            padding: 6px 6px !important;
          }

          .reg-dot {
            width: 7px;
            height: 7px;
            border-radius: 99px;
            background: #CBD5E1;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            cursor: pointer;
          }
          .reg-dot.active {
            width: 22px;
            background: #059669;
          }

          .reg-bottom-cta-btn {
            padding: 11px 30px !important;
            font-size: 14px !important;
          }
        }
      `}</style>
    </section>
  )
}

// ─── OUR HOSPITAL PARTNERS (CIRCULAR EMBLEM BADGES — PUBLICLY ADDED HOSPITALS ONLY) ─
const PARTNER_RING_COLORS = ['#38BDF8', '#9333EA', '#22C55E', '#0EA5E9', '#10B981', '#6366F1']

const PARTNER_LAUREL_LEFT = [
  { angle: 162, s: 0.92 },
  { angle: 151, s: 1.0 },
  { angle: 140, s: 1.05 },
  { angle: 129, s: 1.0 },
  { angle: 118, s: 0.92 },
]

function HospitalPartnersSection({ hospitals = [] }) {
  const navigate = useNavigate()
  const [cms, setCms] = useState(getContent())

  useEffect(() => {
    const handleUpdate = () => setCms(getContent())
    window.addEventListener('cms-updated', handleUpdate)
    return () => window.removeEventListener('cms-updated', handleUpdate)
  }, [])

  const sec = cms?.partners || {}
  const title = sec.title || 'আমাদের সহযোগী হাসপাতালসমূহ'
  const subtitle = sec.subtitle || 'দেশজুড়ে নির্ভরযোগ্য হাসপাতাল ও ক্লিনিক্যাল সেন্টারসমূহ'

  // Strictly show publicly visible hospitals from the database only (no demo/CMS fake logos)
  const items = Array.isArray(hospitals) ? hospitals.filter((h) => h && (h.id || h.name)) : []
  if (items.length === 0) return null

  const useCarousel = items.length >= 6
  const slides = useCarousel && items.length < 12 ? [...items, ...items] : items

  const getTopArcFontSize = (len) => {
    if (len <= 14) return 17
    if (len <= 18) return 15.5
    if (len <= 22) return 14
    if (len <= 27) return 12.2
    if (len <= 33) return 10.8
    return 9.6
  }

  const getBottomArcFontSize = (len) => {
    if (len <= 12) return 14
    if (len <= 18) return 12.2
    return 10.8
  }

  const renderLaurelLeaf = (deg, mirror = false, scale = 1, keyIdx = 0) => {
    const rad = (deg * Math.PI) / 180
    const r = 83
    const cx = 110 + r * Math.cos(rad)
    const cy = 110 + r * Math.sin(rad)
    const rot = mirror ? deg - 90 : deg + 90
    return (
      <g key={`${mirror ? 'r' : 'l'}-${keyIdx}`} transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rot}) scale(${scale})`}>
        <ellipse cx="-3.6" cy="0" rx="2.4" ry="5.2" transform="rotate(-26 -3.6 0)" fill="#22C55E" />
        <ellipse cx="3.6" cy="0" rx="2.4" ry="5.2" transform="rotate(26 3.6 0)" fill="#16A34A" />
      </g>
    )
  }

  const renderLogoCard = (hosp, key, idx = 0) => {
    const rawLogo = hosp.logo_url || hosp.hospital_logo || hosp.logo || ''
    const finalImg = rawLogo ? getMediaUrl(rawLogo, DEFAULT_HOSPITAL_IMAGE) : DEFAULT_HOSPITAL_IMAGE
    const targetUrl = hosp.canonical_url || getHospitalUrl(hosp)
    const fullName = String(hosp.name || 'হাসপাতাল').trim()
    const districtLabel = String(
      hosp.district?.name ||
      hosp.district?.name_bn ||
      hosp.district?.bangla_name ||
      hosp.district_name ||
      ''
    ).trim()

    // Trim long name gracefully so curved text stays sharp & legible
    const arcName = fullName.length > 36 ? `${fullName.slice(0, 35).trim()}…` : fullName
    const arcDistrict = districtLabel.length > 22 ? `${districtLabel.slice(0, 21).trim()}…` : districtLabel
    const topFontSize = getTopArcFontSize(arcName.length)
    const bottomFontSize = getBottomArcFontSize(arcDistrict.length)
    const ringColor = PARTNER_RING_COLORS[idx % PARTNER_RING_COLORS.length]
    const safeUid = String(key).replace(/[^a-zA-Z0-9_-]/g, '')
    const topArcId = `partner-top-arc-${safeUid}`
    const bottomArcId = `partner-bot-arc-${safeUid}`

    return (
      <div
        key={key}
        className="partner-emblem-card"
        title={districtLabel ? `${fullName} — ${districtLabel}` : fullName}
        role="button"
        tabIndex={0}
        onClick={() => navigate(targetUrl)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            navigate(targetUrl)
          }
        }}
      >
        <div className="partner-emblem-inner">
          <svg
            className="partner-emblem-svg"
            viewBox="0 0 220 220"
            aria-hidden="true"
          >
            <defs>
              {/* Top clockwise arc for Hospital Name */}
              <path id={topArcId} d="M 35.6,129.9 A 77,77 0 1,1 184.4,129.9" />
              {/* Bottom counter-clockwise arc for District Name (reads left-to-right upright) */}
              <path id={bottomArcId} d="M 27.5,132.1 A 85,85 0 0,0 192.5,132.1" />
            </defs>

            {/* Clean White Base + Colored Outer Ring */}
            <circle cx="110" cy="110" r="102" fill="#FFFFFF" stroke={ringColor} strokeWidth="5.5" />
            <circle cx="110" cy="110" r="95.5" fill="none" stroke="rgba(15, 23, 42, 0.05)" strokeWidth="1" />

            {/* Left & Right Green Laurel Wreath Arcs */}
            <path d="M 30.5,134 A 83,83 0 0,0 71,183.5" fill="none" stroke="#16A34A" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
            <path d="M 189.5,134 A 83,83 0 0,1 149,183.5" fill="none" stroke="#16A34A" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
            {PARTNER_LAUREL_LEFT.map((leaf, i) => renderLaurelLeaf(leaf.angle, false, leaf.s, i))}
            {PARTNER_LAUREL_LEFT.map((leaf, i) => renderLaurelLeaf(180 - leaf.angle, true, leaf.s, i))}

            {/* Curved Hospital Name on Top */}
            <text
              fill="#0F2942"
              fontSize={topFontSize}
              fontWeight="800"
              letterSpacing="0.2px"
              style={{ fontFamily: "'Inter', 'Noto Sans Bengali', 'Hind Siliguri', sans-serif" }}
            >
              <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
                {arcName}
              </textPath>
            </text>

            {/* Curved District Name on Bottom (or Green Medical + Badge if no district) */}
            {arcDistrict ? (
              <text
                fill="#0F2942"
                fontSize={bottomFontSize}
                fontWeight="800"
                letterSpacing="0.2px"
                style={{ fontFamily: "'Inter', 'Noto Sans Bengali', 'Hind Siliguri', sans-serif" }}
              >
                <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
                  {arcDistrict}
                </textPath>
              </text>
            ) : (
              <g transform="translate(110, 186)">
                <circle r="11" fill="#22C55E" />
                <rect x="-5.5" y="-1.8" width="11" height="3.6" rx="1.2" fill="#FFFFFF" />
                <rect x="-1.8" y="-5.5" width="3.6" height="11" rx="1.2" fill="#FFFFFF" />
              </g>
            )}
          </svg>

          {/* Center Hospital Logo */}
          <div className="partner-emblem-logo-wrap">
            <img
              src={finalImg}
              alt={fullName}
              loading="lazy"
              className="partner-emblem-logo-img"
              onError={(e) => {
                if (e.currentTarget.src !== window.location.origin + DEFAULT_HOSPITAL_IMAGE) {
                  e.currentTarget.src = DEFAULT_HOSPITAL_IMAGE
                }
              }}
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <section className="hospital-partners-section" style={{ padding: '32px 0 36px', background: '#FFFFFF', overflow: 'hidden' }}>
      <Container>
        <div className="partners-header-wrap" style={{ textAlign: 'center', marginBottom: 26 }}>
          <h2 className="partners-header-title" style={{
            fontSize: 'clamp(22px, 3.2vw, 34px)',
            fontWeight: 900,
            color: '#0F2942',
            letterSpacing: '-0.02em',
            marginBottom: 8,
            fontFamily: "'Inter', 'Noto Sans Bengali', 'Hind Siliguri', sans-serif"
          }}>
            {title}
          </h2>

          {/* Decorative Green Divider with Handshake Icon */}
          <div
            className="partners-header-divider"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              marginBottom: 8,
            }}
            aria-hidden="true"
          >
            <span style={{ width: 64, height: 2, borderRadius: 99, background: 'linear-gradient(90deg, transparent, #22C55E)' }} />
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572" />
              <path d="M12 6l-3.293 3.293a1 1 0 0 0 0 1.414l.543 .543c.69 .69 1.81 .69 2.5 0l1 -1a3.182 3.182 0 0 1 4.5 0l2.25 2.25" />
            </svg>
            <span style={{ width: 64, height: 2, borderRadius: 99, background: 'linear-gradient(90deg, #22C55E, transparent)' }} />
          </div>

          <p className="partners-header-sub" style={{ fontSize: 13.5, color: '#64748B', fontWeight: 500, margin: 0 }}>
            {subtitle}
          </p>
        </div>

        {!useCarousel && (
          <div
            className={`partners-static-row ${items.length <= 3 ? `partners-grid-${items.length}` : 'partners-mobile-strip'}`}
          >
            {items.map((hosp, idx) => renderLogoCard(hosp, hosp.id || idx, idx))}
          </div>
        )}
      </Container>

      {/* Interactive Swipeable & Auto-Moving Slider (when 6+ public hospitals exist) */}
      {useCarousel && (
        <div className="partner-swiper-wrapper" style={{ position: 'relative', width: '100%', overflow: 'hidden', padding: '10px 0' }}>
          {/* Left & Right subtle gradient fade overlays */}
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 32, background: 'linear-gradient(to right, #FFFFFF 15%, transparent 100%)', zIndex: 3, pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 32, background: 'linear-gradient(to left, #FFFFFF 15%, transparent 100%)', zIndex: 3, pointerEvents: 'none' }} />

          <Swiper
            modules={[Autoplay]}
            spaceBetween={14}
            slidesPerView={2.4}
            autoplay={{
              delay: 2400,
              disableOnInteraction: false,
              reverseDirection: false,
              pauseOnMouseEnter: true
            }}
            speed={700}
            loop={true}
            grabCursor={true}
            touchEventsTarget="container"
            breakpoints={{
              440: { slidesPerView: 2.8, spaceBetween: 14 },
              576: { slidesPerView: 3.3, spaceBetween: 18 },
              768: { slidesPerView: 4.2, spaceBetween: 20 },
              992: { slidesPerView: 5, spaceBetween: 24 },
              1200: { slidesPerView: 5.5, spaceBetween: 28 }
            }}
            className="partner-swiper"
          >
            {slides.map((hosp, idx) => (
              <SwiperSlide key={`${hosp.id || idx}-${idx}`} style={{ height: 'auto', display: 'flex', justifyContent: 'center' }}>
                {renderLogoCard(hosp, `${hosp.id || idx}-${idx}`, idx)}
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      )}

      <style>{`
        .partner-swiper {
          padding: 10px 4px !important;
        }

        .partners-static-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: center;
          gap: 28px;
          padding: 8px 0;
        }

        .partner-emblem-card {
          width: 176px;
          height: 176px;
          flex-shrink: 0;
          cursor: pointer;
          user-select: none;
          -webkit-user-select: none;
          border-radius: 50%;
          transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), filter 0.25s ease;
          filter: drop-shadow(0 6px 16px rgba(15, 23, 42, 0.08));
        }

        .partner-emblem-card:hover {
          transform: translateY(-4px) scale(1.035);
          filter: drop-shadow(0 12px 24px rgba(15, 23, 42, 0.14));
        }

        .partner-emblem-card:active {
          transform: scale(0.97);
        }

        .partner-emblem-inner {
          position: relative;
          width: 100%;
          height: 100%;
        }

        .partner-emblem-svg {
          width: 100%;
          height: 100%;
          display: block;
          overflow: visible;
        }

        .partner-emblem-logo-wrap {
          position: absolute;
          top: 52%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 44%;
          height: 44%;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
        }

        .partner-emblem-logo-img {
          max-width: 100%;
          max-height: 100%;
          width: auto;
          height: auto;
          object-fit: contain;
          border-radius: 8px;
        }

        @media (max-width: 768px) {
          .hospital-partners-section {
            padding: 24px 0 28px !important;
          }
          .partners-header-wrap {
            margin-bottom: 18px !important;
          }
          .partners-header-title {
            font-size: 20px !important;
            font-weight: 800 !important;
            margin-bottom: 6px !important;
          }
          .partners-header-sub {
            font-size: 12.5px !important;
          }

          .partners-static-row.partners-grid-3 {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            justify-items: center;
            gap: 10px;
            padding: 4px 0;
          }
          .partners-static-row.partners-grid-2 {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 132px));
            justify-content: center;
            justify-items: center;
            gap: 14px;
            padding: 4px 0;
          }
          .partners-static-row.partners-grid-1 {
            display: flex;
            justify-content: center;
            padding: 4px 0;
          }
          .partners-static-row.partners-grid-3 .partner-emblem-card {
            width: 100%;
            max-width: 116px;
            height: auto;
            aspect-ratio: 1 / 1;
          }
          .partners-static-row.partners-grid-2 .partner-emblem-card {
            width: 128px;
            height: 128px;
          }

          .partners-static-row.partners-mobile-strip {
            display: flex;
            flex-wrap: nowrap;
            justify-content: flex-start;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
            scroll-snap-type: x proximity;
            gap: 12px;
            padding: 6px 4px 10px;
            scrollbar-width: none;
          }
          .partners-static-row.partners-mobile-strip::-webkit-scrollbar {
            display: none;
          }
          .partners-static-row.partners-mobile-strip .partner-emblem-card {
            flex: 0 0 124px;
            width: 124px;
            height: 124px;
            scroll-snap-align: start;
          }

          .partner-emblem-card {
            width: 124px;
            height: 124px;
          }
        }
      `}</style>
    </section>
  )
}

// ─── DOCTOR BOOKING PROMO BANNER (FULL-WIDTH LIGHT MINT LIVE QUEUE SECTION) ────
function DoctorBookingPromoBanner() {
  const [showLiveSerialModal, setShowLiveSerialModal] = useState(false)
  return (
    <section
      className="doctor-booking-promo-banner d-none d-md-block"
      style={{
        width: '100%',
        margin: '10px 0 0',
        padding: '32px 0',
        background: 'linear-gradient(105deg, #ECFDF5 0%, #F4FDF8 48%, #E6FAF2 100%)',
        borderTop: '1px solid #D1FAE5',
        borderBottom: '1px solid #D1FAE5',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      <style>{`
        @media (max-width: 768px) {
          .doctor-booking-promo-banner {
            display: none !important;
          }
        }
        @keyframes livePulseAnim {
          0% { transform: scale(0.95); opacity: 0.85; }
          50% { transform: scale(1.22); opacity: 1; box-shadow: 0 0 10px rgba(239, 68, 68, 0.55); }
          100% { transform: scale(0.95); opacity: 0.85; }
        }
        @keyframes radarRingWave {
          0% { transform: scale(0.88); opacity: 0.65; }
          100% { transform: scale(1.48); opacity: 0; }
        }
        .live-pulse-dot {
          animation: livePulseAnim 1.6s infinite ease-in-out;
        }
        .live-tracker-single-row {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 32px;
        }
        .live-radar-icon-box {
          width: 64px;
          height: 64px;
          border-radius: 18px;
          background: #FFFFFF;
          border: 1.5px solid #A7F3D0;
          box-shadow: 0 10px 24px -6px rgba(5, 150, 105, 0.15), 0 2px 6px rgba(15, 23, 42, 0.04);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          flex-shrink: 0;
        }
        .live-radar-icon-box::before {
          content: '';
          position: absolute;
          inset: -6px;
          border-radius: 24px;
          border: 1.5px solid rgba(16, 185, 129, 0.4);
          animation: radarRingWave 2.4s cubic-bezier(0.16, 1, 0.3, 1) infinite;
          pointer-events: none;
        }
        .live-right-stack {
          display: flex;
          flex-direction: column;
          gap: 12px;
          flex-shrink: 0;
        }
        .live-dashboard-widget {
          background: #FFFFFF;
          border: 1.5px solid #D1FAE5;
          box-shadow: 0 10px 28px -8px rgba(6, 78, 59, 0.10), 0 2px 6px rgba(15, 23, 42, 0.03);
          border-radius: 16px;
          padding: 12px 20px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
        }
        .live-Serial-cta-btn {
          width: 100%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          background: linear-gradient(135deg, #00A86B 0%, #059669 100%);
          color: #FFFFFF;
          border: none;
          border-radius: 14px;
          padding: 12.5px 24px;
          font-size: 16px;
          font-weight: 800;
          cursor: pointer;
          box-shadow: 0 10px 22px -6px rgba(5, 150, 105, 0.36);
          transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
          font-family: 'Hind Siliguri', sans-serif;
          white-space: nowrap;
        }
        .live-Serial-cta-btn:hover {
          transform: translateY(-2px);
          background: linear-gradient(135deg, #059669 0%, #047857 100%);
          box-shadow: 0 14px 28px -6px rgba(5, 150, 105, 0.45);
        }
        @media (max-width: 991px) {
          .live-tracker-single-row {
            flex-wrap: wrap;
            gap: 20px;
          }
          .live-right-stack {
            width: 100%;
          }
        }
      `}</style>

      {/* Subtle Full-Width Dot Matrix & Soft Mint Ambient Glow */}
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: 'radial-gradient(rgba(5, 150, 105, 0.10) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
        maskImage: 'linear-gradient(90deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.85) 50%, rgba(0,0,0,0.3) 100%)',
        WebkitMaskImage: 'linear-gradient(90deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.85) 50%, rgba(0,0,0,0.3) 100%)',
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '20%',
        width: 520,
        height: 240,
        transform: 'translate(-50%, -50%)',
        background: 'radial-gradient(ellipse, rgba(16, 185, 129, 0.14) 0%, transparent 70%)',
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'absolute',
        top: '50%',
        right: '14%',
        width: 440,
        height: 210,
        transform: 'translate(50%, -50%)',
        background: 'radial-gradient(ellipse, rgba(45, 212, 191, 0.12) 0%, transparent 70%)',
        pointerEvents: 'none'
      }} />

      <Container style={{ position: 'relative', zIndex: 2 }}>
        <div className="live-tracker-single-row">
          
          {/* Left Segment: Clean, Spacious Headline + Single Calm Subtitle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, flex: '1 1 500px', minWidth: 0 }}>
            
            {/* Glowing Live Radar / Pulse Icon Box */}
            <div className="live-radar-icon-box">
              <IconActivity size={30} color="#059669" stroke={2.1} />
              <span
                className="live-pulse-dot"
                style={{
                  position: 'absolute',
                  top: -3,
                  right: -3,
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  background: '#EF4444',
                  border: '2.5px solid #FFFFFF'
                }}
              />
            </div>

            {/* Clean 3-Layer Typography (Zero Clutter) */}
            <div style={{ minWidth: 0 }}>
              <div style={{ marginBottom: 8 }}>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3.5px 11px',
                  borderRadius: 99,
                  background: '#FEF2F2',
                  border: '1px solid #FECACA',
                  color: '#DC2626',
                  fontSize: 11.5,
                  fontWeight: 700,
                  letterSpacing: '0.3px',
                  whiteSpace: 'nowrap'
                }}>
                  <span
                    className="live-pulse-dot"
                    style={{
                      width: 6.5,
                      height: 6.5,
                      borderRadius: '50%',
                      background: '#EF4444',
                      display: 'inline-block'
                    }}
                  />
                  LIVE সিরিয়াল ট্র্যাকিং
                </span>
              </div>

              <h3 style={{
                fontSize: 'clamp(20px, 1.9vw, 25px)',
                fontWeight: 800,
                color: '#0F172A',
                margin: 0,
                lineHeight: 1.3,
                fontFamily: "'Hind Siliguri', sans-serif",
                letterSpacing: '-0.01em'
              }}>
                ঘরে বসেই{' '}
                <span style={{
                  background: 'linear-gradient(90deg, #059669 0%, #047857 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent'
                }}>লাইভ সিরিয়াল ট্র্যাক করুন</span>
              </h3>

              <p style={{
                margin: '7px 0 0',
                fontSize: 14,
                color: '#475569',
                fontWeight: 500,
                lineHeight: 1.55,
                maxWidth: 490,
                fontFamily: "'Hind Siliguri', sans-serif"
              }}>
                চেম্বারে বসে দীর্ঘ অপেক্ষা নয়—রিয়েল-টাইম সিরিয়াল দেখে একদম সঠিক সময়ে ডাক্তারের কাছে পৌঁছান।
              </p>
            </div>
          </div>

          {/* Right Segment: Stacked Live Status Card (Top) + Action Button (Bottom) */}
          <div className="live-right-stack">
            
            {/* Top Tier: 3-Step Live Chamber Status Dashboard Card */}
            <div className="live-dashboard-widget">
              {/* Step 1: Active Serial in Chamber */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                <div style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, #FEF9C3 0%, #ECFDF5 100%)',
                  border: '1.5px solid #FDE047',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 21,
                  fontWeight: 900,
                  color: '#065F46',
                  fontFamily: "'Hind Siliguri', sans-serif",
                  boxShadow: '0 4px 12px rgba(234, 179, 8, 0.14)'
                }}>
                  ১২
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: '#059669', fontWeight: 700, whiteSpace: 'nowrap' }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10B981', boxShadow: '0 0 6px #10B981' }} />
                    চলতি সিরিয়াল
                  </div>
                  <div style={{ fontSize: 13, color: '#0F172A', fontWeight: 800, marginTop: 1, whiteSpace: 'nowrap' }}>
                    চেম্বারে চলছে
                  </div>
                </div>
              </div>

              <div style={{ width: 1, height: 34, background: '#E2E8F0' }} />

              {/* Step 2: Upcoming Queue Numbers */}
              <div>
                <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600, marginBottom: 3, whiteSpace: 'nowrap' }}>
                  পরবর্তী সিরিয়াল
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{
                    padding: '2px 9px',
                    borderRadius: 7,
                    background: '#ECFDF5',
                    border: '1px solid #A7F3D0',
                    color: '#047857',
                    fontSize: 13,
                    fontWeight: 800,
                    fontFamily: "'Hind Siliguri', sans-serif"
                  }}>১৩</span>
                  <span style={{
                    padding: '2px 9px',
                    borderRadius: 7,
                    background: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    color: '#475569',
                    fontSize: 13,
                    fontWeight: 700,
                    fontFamily: "'Hind Siliguri', sans-serif"
                  }}>১৪</span>
                </div>
              </div>

              <div style={{ width: 1, height: 34, background: '#E2E8F0' }} />

              {/* Step 3: Real-Time Auto Update Info */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <div style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  background: '#ECFDF5',
                  border: '1px solid #D1FAE5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#059669'
                }}>
                  <IconClock size={18} stroke={2.2} />
                </div>
                <div>
                  <div style={{ fontSize: 12.5, color: '#0F172A', fontWeight: 800, whiteSpace: 'nowrap' }}>
                    ~১০ মিনিট অপেক্ষা
                  </div>
                  <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600, whiteSpace: 'nowrap' }}>
                    অটো-আপডেট ডিসপ্লে
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Tier: Full-Width Matching Primary CTA Button */}
            <button
              onClick={() => setShowLiveSerialModal(true)}
              className="live-Serial-cta-btn"
            >
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  background: '#A7F3D0',
                  boxShadow: '0 0 8px rgba(167, 243, 208, 0.9)',
                  display: 'inline-block',
                  animation: 'livePulseAnim 1.6s infinite ease-in-out'
                }}
              />
              <span>লাইভ সিরিয়াল ট্র্যাক করুন</span>
              <IconArrowRight size={19} stroke={2.5} />
            </button>

          </div>

        </div>
      </Container>

      {/* Quick Live Serial Tracking Modal */}
      <QuickLiveSerialModal
        isOpen={showLiveSerialModal}
        onClose={() => setShowLiveSerialModal(false)}
      />
    </section>
  )
}

// ─── MOBILE COMPACT ROLE REGISTRATION TAB-SWITCHER CARD (OPTION 1) ────────────
function MobileRoleRegistrationCard() {
  const [activeIdx, setActiveIdx] = useState(0)
  const touchStartXRef = useRef(0)
  const touchStartYRef = useRef(0)

  const roles = [
    {
      key: 'doctor',
      tabLabel: 'ডাক্তার',
      title: 'ডাক্তার হিসেবে যোগ দিন',
      desc: 'চেম্বার পরিচালনা ও ডিজিটাল সেবা প্রদান',
      features: [
        'মাল্টি-চেম্বার ও শিফট কন্ট্রোল',
        'চেম্বার স্মার্ট টিভি ডিসপ্লে বোর্ড',
        'ডিজিটাল ই-প্রেসক্রিপশন বিল্ডার',
      ],
      infoLink: '/register-doctor',
      registerLink: '/register?role=doctor',
      TabIcon: IconStethoscope,
    },
    {
      key: 'hospital',
      tabLabel: 'হাসপাতাল',
      title: 'হাসপাতাল পার্টনার হোন',
      desc: 'হাসপাতালের তথ্য ও সার্ভিস পরিচালনা',
      features: [
        'সেন্ট্রাল ওপিডি ও টোকেন কাউন্টার',
        'বিশেষজ্ঞ ডাক্তার প্যানেল ম্যানেজমেন্ট',
        'লাইভ পেশেন্ট কিউ মনিটর',
      ],
      infoLink: '/register-hospital',
      registerLink: '/register?role=hospital',
      TabIcon: IconBuildingHospital,
    },
    {
      key: 'patient',
      tabLabel: 'পেশেন্ট',
      title: 'পেশেন্ট হিসেবে যুক্ত হোন',
      desc: 'বিশেষজ্ঞ ডাক্তার ও দ্রুত সিরিয়াল বুকিং',
      features: [
        'যাচাইকৃত বিশেষজ্ঞ ডাক্তারের সন্ধান',
        'তাৎক্ষণিক ডিজিটাল সিরিয়াল বুকিং',
        'অনলাইন টিকিট ও লাইভ কিউ ট্র্যাক',
      ],
      infoLink: '/register-patient',
      registerLink: '/register?role=patient',
      TabIcon: IconUserHeart,
    },
  ]

  const current = roles[activeIdx] || roles[0]
  const ActiveIcon = current.TabIcon

  const handleTouchStart = (e) => {
    if (!e.touches?.[0]) return
    touchStartXRef.current = e.touches[0].clientX
    touchStartYRef.current = e.touches[0].clientY
  }

  const handleTouchEnd = (e) => {
    if (!e.changedTouches?.[0]) return
    const dx = e.changedTouches[0].clientX - touchStartXRef.current
    const dy = e.changedTouches[0].clientY - touchStartYRef.current
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0 && activeIdx < roles.length - 1) setActiveIdx(activeIdx + 1)
      else if (dx > 0 && activeIdx > 0) setActiveIdx(activeIdx - 1)
    }
  }

  return (
    <div
      className="d-md-none"
      style={{
        padding: '14px 14px 8px',
        background: '#FFFFFF',
        fontFamily: "'Hind Siliguri', sans-serif",
        WebkitUserSelect: 'none',
        userSelect: 'none',
      }}
    >
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 20,
          padding: '14px',
          boxShadow: '0 8px 24px -10px rgba(15, 23, 42, 0.1), 0 1px 3px rgba(15, 23, 42, 0.04)',
        }}
      >
        {/* 3-Tab Role Switcher */}
        <div style={{
          display: 'flex',
          gap: 4,
          background: '#F1F5F9',
          borderRadius: 13,
          padding: 4,
          marginBottom: 14,
        }}>
          {roles.map((r, idx) => {
            const IconComp = r.TabIcon
            const isActive = idx === activeIdx
            return (
              <button
                key={r.key}
                type="button"
                onClick={() => setActiveIdx(idx)}
                style={{
                  flex: 1,
                  height: 35,
                  borderRadius: 10,
                  border: 'none',
                  background: isActive ? '#FFFFFF' : 'transparent',
                  color: isActive ? '#059669' : '#64748B',
                  fontSize: 12.5,
                  fontWeight: isActive ? 700 : 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                  cursor: 'pointer',
                  boxShadow: isActive ? '0 2px 8px rgba(15, 23, 42, 0.08)' : 'none',
                  transition: 'all 0.2s ease',
                  WebkitTapHighlightColor: 'transparent',
                  padding: '0 4px',
                  whiteSpace: 'nowrap',
                }}
              >
                <IconComp size={15} stroke={isActive ? 2.2 : 1.9} />
                <span>{r.tabLabel}</span>
              </button>
            )
          })}
        </div>

        {/* Role Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <div style={{
            width: 46,
            height: 46,
            borderRadius: 14,
            background: 'linear-gradient(145deg, #ECFDF5 0%, #D1FAE5 100%)',
            border: '1px solid #A7F3D0',
            color: '#059669',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            <ActiveIcon size={23} stroke={2.1} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A', lineHeight: 1.25 }}>
              {current.title}
            </div>
            <div style={{ fontSize: 12, fontWeight: 500, color: '#64748B', lineHeight: 1.35, marginTop: 2 }}>
              {current.desc}
            </div>
          </div>
        </div>

        {/* 3 Checkmark Features Box (Matching Desktop Card) */}
        <div style={{
          background: '#F8FAFC',
          border: '1px solid #F1F5F9',
          borderRadius: 14,
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 7,
          marginBottom: 13,
        }}>
          {current.features.map((feat, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{
                width: 18,
                height: 18,
                borderRadius: '50%',
                background: '#DCFCE7',
                color: '#059669',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <IconCheck size={11} stroke={2.8} />
              </span>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: '#334155', lineHeight: 1.3 }}>
                {feat}
              </span>
            </div>
          ))}
        </div>

        {/* Dual Action Buttons */}
        <div style={{ display: 'flex', gap: 8 }}>
          <Link
            to={current.infoLink}
            style={{
              flex: 1,
              height: 40,
              borderRadius: 12,
              background: '#FFFFFF',
              border: '1.2px solid #A7F3D0',
              color: '#059669',
              fontSize: 12.5,
              fontWeight: 700,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              whiteSpace: 'nowrap',
            }}
          >
            <span>বিস্তারিত সুবিধা</span>
            <IconArrowUpRight size={14} stroke={2.4} />
          </Link>
          <Link
            to={current.registerLink}
            style={{
              flex: 1.15,
              height: 40,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
              color: '#FFFFFF',
              fontSize: 13,
              fontWeight: 700,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              boxShadow: '0 5px 14px -4px rgba(5, 150, 105, 0.45)',
              whiteSpace: 'nowrap',
            }}
          >
            <span>নিবন্ধন করুন</span>
            <IconArrowRight size={15} stroke={2.5} />
          </Link>
        </div>
      </div>
    </div>
  )
}

// ─── HOME PAGE ────────────────────────────────────────────────────────────────
function HomePage() {
  // SINGLE API CALL: Fetches top doctors, top hospitals, recent entities, locations, specialties, and stats
  const { data, isLoading } = useHomepage()

  const homeSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${window.location.origin}/#website`,
        'url': window.location.origin,
        'name': 'Doctor Booklet',
        'description': 'বাংলাদেশের শীর্ষস্থানীয় বিশেষজ্ঞ ডাক্তার ও হাসপাতাল ডিরেক্টরি',
        'potentialAction': {
          '@type': 'SearchAction',
          'target': `${window.location.origin}/search?query={search_term_string}`,
          'query-input': 'required name=search_term_string'
        }
      },
      {
        '@type': 'MedicalOrganization',
        '@id': `${window.location.origin}/#organization`,
        'name': 'DoctorBooklet Bangladesh',
        'url': window.location.origin,
        'logo': `${window.location.origin}/logo.png`,
        'contactPoint': {
          '@type': 'ContactPoint',
          'contactType': 'customer support',
          'availableLanguage': ['bn', 'en']
        }
      },
      {
        '@type': 'FAQPage',
        '@id': `${window.location.origin}/#faq`,
        'mainEntity': [
          {
            '@type': 'Question',
            'name': 'কিভাবে DoctorBooklet-এ বিশেষজ্ঞ ডাক্তারের অ্যাপয়েন্টমেন্ট বুক করব?',
            'acceptedAnswer': {
              '@type': 'Answer',
              'text': 'DoctorBooklet-এ ডাক্তার বা স্পেশালিটি অনুসন্ধান করে আপনার পছন্দের ডাক্তারের প্রোফাইলে প্রবেশ করুন। এরপর আপনার সুবিধাজনক চেম্বার এবং সময় নির্বাচন করে সহজেই অ্যাপয়েন্টমেন্ট নিশ্চিত করুন।'
            }
          },
          {
            '@type': 'Question',
            'name': 'অনলাইন সিরিয়াল বুকিং করতে কোন অতিরিক্ত ফি লাগে?',
            'acceptedAnswer': {
              '@type': 'Answer',
              'text': 'না, DoctorBooklet প্ল্যাটফর্মের মাধ্যমে অ্যাপয়েন্টমেন্ট বুকিং সম্পূর্ণ ফ্রি। আপনি চেম্বারে পৌঁছে ডাক্তারের নির্ধারিত ভিজিট ফি প্রদান করবেন।'
            }
          }
        ]
      }
    ]
  }

  return (
    <div style={{ background: '#FFFFFF', minHeight: '100vh' }}>
      <SeoHead
        title="ডাক্তার বুকলেট — শীর্ষস্থানীয় বিশেষজ্ঞ ডাক্তার ও হাসপাতাল ডিরেক্টরি"
        description="বাংলাদেশের শীর্ষস্থানীয় বিশেষজ্ঞ ডাক্তার ও হাসপাতালের তথ্য, চেম্বার সময়সূচি এবং সহজে অনলাইন সিরিয়াল ও অ্যাপয়েন্টমেন্ট বুকিং করুন।"
        canonicalUrl={window.location.origin}
        schemaData={homeSchema}
      />
      <HeroSection />

      <ScrollReveal direction="up" distance={28} duration={600}>
        <ImageBannerSlider />
      </ScrollReveal>

      <ScrollReveal direction="up" distance={28} duration={600} className="d-none d-md-block" style={{ width: '100%' }}>
        <DoctorBookingPromoBanner />
      </ScrollReveal>

      <ScrollReveal direction="up" distance={28} duration={600}>
        <BrowseByLocationSection
          popularDivisions={data?.popular_divisions}
          popularDistricts={data?.popular_districts}
          popularUpazilas={data?.popular_upazilas}
          stats={data?.stats}
        />
      </ScrollReveal>

      <ScrollReveal direction="up" distance={28} duration={600} className="d-none d-md-block">
        <TopSpecialtiesSlider specialties={data?.specialties} loading={isLoading} />
      </ScrollReveal>

      {/* Desktop Full B2B Registration & Digital Chamber Sections */}
      <ScrollReveal direction="up" distance={28} duration={600} className="d-none d-md-block">
        <DarkRegistrationSection />
      </ScrollReveal>

      <ScrollReveal direction="up" distance={28} duration={600} className="d-none d-md-block">
        <DigitalDashboardBanner />
      </ScrollReveal>

      {/* Mobile Compact Native-App Tab-Switcher Role Registration Card */}
      <MobileRoleRegistrationCard />

      <ScrollReveal direction="up" distance={28} duration={600}>
        <PatientTestimonialsSection />
      </ScrollReveal>

      <ScrollReveal direction="up" distance={28} duration={600}>
        <HospitalPartnersSection hospitals={data?.partner_hospitals ?? data?.top_hospitals} />
      </ScrollReveal>

      <ScrollReveal direction="up" distance={28} duration={600}>
        <HomepageFaqSection />
      </ScrollReveal>





      <style>{`
        @media (max-width: 768px) {
          section { padding: 16px 0 !important; }
          .registration-section { padding: 24px 0 40px !important; }
          .dash-banner-btns-row {
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
            gap: 8px !important;
            width: 100% !important;
            padding: 0 8px !important;
          }
          .dash-banner-btns-row button {
            width: 100% !important;
            padding: 11px 4px !important;
            font-size: 12px !important;
            justify-content: center !important;
            white-space: nowrap !important;
            gap: 4px !important;
          }
          .registration-card { text-align: center !important; }
          .registration-card-icon { margin: 0 auto !important; }
          .service-swiper { padding: 10px 0 30px !important; }
          .appointment-cta-container { 
            border-radius: 24px !important; 
            min-height: auto !important;
            margin: 0 4px !important;
          }
          .appointment-cta-content { 
            padding: 40px 20px !important; 
            text-align: center !important; 
          }
          .reg-card-prev, .reg-card-next { display: none !important; }
          
          /* 📱 Appointment CTA Mobile View Overrides */
          .cta-desc {
            font-size: 14px !important;
            line-height: 1.6 !important;
            margin-bottom: 24px !important;
            text-align: center !important;
          }
          .cta-features-grid {
            grid-template-columns: 1fr !important;
            max-width: 290px !important;
            margin: 0 auto 32px !important;
            gap: 16px !important;
          }
          .cta-actions-row {
            justify-content: center !important;
            gap: 16px !important;
          }
          .cta-actions-row button {
            width: 100% !important;
            max-width: 280px !important;
            justify-content: center !important;
            padding: 14px 28px !important;
            font-size: 15px !important;
          }
            
          /* 📱 Popular Services Mobile View Overrides */
          .service-arrows-desktop { display: none !important; }
          .service-controls-desktop a {
            font-size: 13px !important;
            gap: 4px !important;
          }
          .service-card {
            flex-direction: row !important;
            align-items: center !important;
            text-align: left !important;
            border-radius: 12px !important;
            padding: 14px 16px !important;
            gap: 16px !important;
            border: 1px solid rgba(226, 232, 240, 0.8) !important;
            justify-content: flex-start !important;
            height: 84px !important;
          }
          .service-card .service-icon-container {
            width: 52px !important;
            height: 52px !important;
            border-radius: 12px !important;
            flex-shrink: 0 !important;
          }
          .service-card-text-col {
            align-items: flex-start !important;
            gap: 4px !important;
            text-align: left !important;
          }
          .service-card h4 {
            font-size: 15px !important;
            text-align: left !important;
          }
          .service-count-badge {
            font-size: 11px !important;
            padding: 3px 8px !important;
            border-radius: 6px !important;
          }
          .service-card-watermark {
            right: 8px !important;
            bottom: auto !important;
            top: 50% !important;
            transform: translateY(-50%) rotate(-15deg) !important;
            opacity: 0.08 !important;
          }
            
          /* 📱 Global Homepage Mobile View Fine-Tuning */
          @media (max-width: 767px) {
            .appointment-cta-container {
              border-radius: 24px !important;
              padding: 28px 16px !important;
              min-height: auto !important;
            }
            .doc-promo-banner {
              border-radius: 16px !important;
              padding: 24px 16px !important;
              text-align: center !important;
            }
            .doc-promo-banner button {
              width: 100% !important;
              max-width: 260px !important;
              margin: 0 auto !important;
            }
            .hero-search-form {
              margin-bottom: 24px !important;
            }
          }
        }
      `}</style>
    </div>
  )
}

export default HomePage
