import { useState, useEffect } from 'react'
import { Container, Row, Col } from 'react-bootstrap'
import { Link, useLocation } from 'react-router-dom'
import { getContent } from '../../utils/contentService'
import { getMediaUrl } from '../../utils/mediaUtils'
import { safeHttpUrl } from '../../utils/sanitizeHtml'
import { 
  IconPhone, IconMail, IconMapPin, 
  IconBrandFacebook, IconBrandTwitter, IconBrandInstagram, IconBrandLinkedin,
  IconHome, IconStethoscope, IconBuildingHospital, 
  IconInfoCircle, IconServer, IconMessage, IconUserPlus, IconDashboard, 
  IconHelp, IconShieldCheck, IconLock, IconReceiptRefund,
  IconPlus, IconMinus, IconBuildingStore, IconDroplet, IconAmbulance, IconSparkles
} from '@tabler/icons-react'

function Footer() {
  const location = useLocation()
  const [isMobile, setIsMobile] = useState(window.innerWidth < 992)
  const currentYear = new Date().getFullYear()
  const [cms, setCms] = useState(getContent())

  useEffect(() => {
    const handleUpdate = () => setCms(getContent())
    window.addEventListener('cms-updated', handleUpdate)
    return () => window.removeEventListener('cms-updated', handleUpdate)
  }, [])

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 992)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Two-pane infinite scroll listing pages (Doctors & Hospitals) do not display desktop footer
  const isListingPage = location.pathname === '/doctors' || 
                        location.pathname === '/hospitals' || 
                        location.pathname.startsWith('/doctors/') || 
                        location.pathname.startsWith('/hospitals/')
  const isDetailPage = (location.pathname.startsWith('/doctors/') && location.pathname.split('/').length > 3) ||
                       (location.pathname.startsWith('/hospitals/') && location.pathname.split('/').length > 3)
  if (isListingPage && !isDetailPage) {
    return null
  }

  const site = cms.site || {}
  const copyrightText = (site.copyright || `কপিরাইট © ${currentYear}, Doctor Booklet. সর্বস্বত্ব সংরক্ষিত।`).replace('২০২৪', '২০২৬')

  const isAuthPage = location.pathname.startsWith('/login') ||
                     (location.pathname === '/register' || location.pathname.startsWith('/register/')) ||
                     location.pathname === '/join' ||
                     location.pathname.startsWith('/partner') ||
                     location.pathname.startsWith('/pending-verification') ||
                     location.pathname.startsWith('/forgot-password') ||
                     location.pathname.startsWith('/reset-password')

  const isQuickApptPage = location.pathname.startsWith('/quick-appointment') ||
                         location.pathname.startsWith('/book-appointment')

  if (isAuthPage || isMobile) {
    return null
  }

  const isLinkActive = (to) => {
    if (!to) return false
    if (to === '/' && location.pathname === '/') return true
    if (to.includes('/legal')) {
      if (location.pathname !== '/legal') return false
      const currentTab = new URLSearchParams(location.search).get('tab') || 'terms'
      const targetTab = new URLSearchParams(to.split('?')[1] || '').get('tab') || 'terms'
      return currentTab === targetTab
    }
    if (to !== '/' && location.pathname.startsWith(to)) return true
    return false
  }

  const QUICK_LINKS = [
    { label: 'হোম', to: '/', icon: <IconHome size={16} /> },
    { label: 'সকল ডাক্তার', to: '/doctors', icon: <IconStethoscope size={16} /> },
    { label: 'সকল হাসপাতাল', to: '/hospitals', icon: <IconBuildingHospital size={16} /> },
    { label: 'ফার্মেসি ডিরেক্টরি', to: '/pharmacies', icon: <IconBuildingStore size={16} /> },
    { label: 'রক্তদাতা নেটওয়ার্ক', to: '/blood-donors', icon: <IconDroplet size={16} /> },
    { label: 'জরুরি অ্যাম্বুলেন্স', to: '/ambulances', icon: <IconAmbulance size={16} /> },
    { label: 'ই-সেবা', to: '/services', icon: <IconServer size={16} /> },
    { label: 'যোগাযোগ করুন', to: '/contact', icon: <IconMessage size={16} /> },
  ]

  const PARTNER_LINKS = [
    { label: 'ফার্মেসি নিবন্ধন করুন', to: '/pharmacy-register', icon: <IconBuildingStore size={16} /> },
    { label: 'রক্তদাতা নিবন্ধন', to: '/blood-donors/register', icon: <IconDroplet size={16} /> },
    { label: 'আপনি কি রোগী?', to: '/register-patient', icon: <IconUserPlus size={16} /> },
    { label: 'আপনি কি ডাক্তার?', to: '/register-doctor', icon: <IconUserPlus size={16} /> },
    { label: 'আপনার কি হাসপাতাল আছে?', to: '/register-hospital', icon: <IconBuildingHospital size={16} /> },
    { label: 'প্যাকেজ ও মূল্য', to: '/packages', icon: <IconSparkles size={16} /> },
    { label: 'পার্টনার ড্যাশবোর্ড', to: '/login', icon: <IconDashboard size={16} /> },
    { label: 'সাহায্য কেন্দ্র (FAQ)', to: '/support', icon: <IconHelp size={16} /> },
  ]

  const LEGAL_LINKS = [
    { label: 'আমাদের সম্পর্কে', to: '/about', icon: <IconInfoCircle size={16} /> },
    { label: 'ব্যবহারের শর্তাবলী', to: '/legal?tab=terms', icon: <IconShieldCheck size={16} /> },
    { label: 'গোপনীয়তা নীতি', to: '/legal?tab=privacy', icon: <IconLock size={16} /> },
    { label: 'রিফান্ড পলিসি', to: '/legal?tab=refund', icon: <IconReceiptRefund size={16} /> },
  ]

  const SOCIAL_LINKS = [
    { label: 'ফেসবুক', icon: <IconBrandFacebook size={18} />, url: '#' },
    { label: 'টুইটার', icon: <IconBrandTwitter size={18} />, url: '#' },
    { label: 'ইনস্টাগ্রাম', icon: <IconBrandInstagram size={18} />, url: '#' },
    { label: 'লিঙ্কডইন', icon: <IconBrandLinkedin size={18} />, url: '#' },
  ]

  const renderFooterLink = (link) => {
    const active = isLinkActive(link.to)
    return (
      <Link 
        key={link.label} 
        to={link.to} 
        style={{
          color: active ? '#059669' : '#475569',
          textDecoration: 'none',
          fontSize: 14,
          fontWeight: active ? 700 : 500,
          transition: 'all 0.22s ease',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
        onMouseEnter={e => { 
          e.currentTarget.style.color = '#059669'
          e.currentTarget.style.transform = 'translateX(5px)' 
        }}
        onMouseLeave={e => { 
          e.currentTarget.style.color = active ? '#059669' : '#475569'
          e.currentTarget.style.transform = 'translateX(0)' 
        }}
      >
        <span style={{ 
          color: '#059669', 
          opacity: active ? 1 : 0.85,
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          flexShrink: 0
        }}>
          {link.icon}
        </span>
        <span>{link.label}</span>
      </Link>
    )
  }

  const renderMobileLink = (link) => {
    const active = isLinkActive(link.to)
    return (
      <Link 
        key={link.label} 
        to={link.to} 
        style={{
          color: active ? '#34D399' : 'rgba(255, 255, 255, 0.85)',
          background: active ? 'rgba(0, 184, 117, 0.15)' : 'rgba(255, 255, 255, 0.05)',
          border: active ? '1px solid #34D399' : '1px solid rgba(255, 255, 255, 0.1)',
          textDecoration: 'none',
          fontSize: 15,
          fontWeight: active ? 700 : 600,
          display: 'flex',
          alignItems: 'center',
          padding: '12px 16px',
          borderRadius: '12px',
          transition: 'all 0.3s ease',
          marginBottom: '6px',
          gap: 10,
          fontFamily: "'Inter', 'Hind Siliguri', sans-serif"
        }}
      >
        <span style={{ color: '#34D399', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
          {link.icon}
        </span>
        <span>{link.label}</span>
      </Link>
    )
  }

  return (
    <footer 
      className="d-none d-lg-block"
      style={{ 
        background: 'linear-gradient(180deg, #F2FDF8 0%, #F8FEFB 55%, #ECFDF5 100%)', 
        borderTop: '1px solid #D1FAE5',
        padding: '56px 0 32px', 
        position: 'relative', 
        overflow: 'hidden',
        color: '#0F172A',
        fontFamily: "'Hind Siliguri', sans-serif"
      }}
    >
      {/* Subtle Radiant Top Accent Bar */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '2px',
        background: 'linear-gradient(90deg, transparent 0%, rgba(16, 185, 129, 0.55) 30%, rgba(14, 165, 233, 0.45) 70%, transparent 100%)',
        zIndex: 2
      }} />

      {/* Soft Pastel Ambient Glows */}
      <div style={{ 
        position: 'absolute', 
        top: '-80px', 
        left: '10%', 
        width: '440px', 
        height: '320px', 
        background: 'radial-gradient(circle, rgba(16, 185, 129, 0.09) 0%, transparent 70%)', 
        filter: 'blur(65px)', 
        pointerEvents: 'none' 
      }} />
      <div style={{ 
        position: 'absolute', 
        bottom: '-90px', 
        right: '10%', 
        width: '480px', 
        height: '360px', 
        background: 'radial-gradient(circle, rgba(14, 165, 233, 0.07) 0%, transparent 70%)', 
        filter: 'blur(75px)', 
        pointerEvents: 'none' 
      }} />

      <Container style={{ position: 'relative', zIndex: 1 }}>
        <Row className="g-5">
          {/* 1. BRAND & STORY */}
          <Col lg={4} className="mb-4 mb-lg-0">
            <Link to="/" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', marginBottom: 22 }}>
              <img 
                src={site?.logo_url ? getMediaUrl(site.logo_url, '/doctorBookletLogo.png') : '/doctorBookletLogo.png'} 
                alt={site?.name || 'Doctor Booklet Logo'} 
                onError={(e) => { e.target.src = '/doctorBookletLogo.png' }}
                style={{ 
                  height: '44px', 
                  width: 'auto', 
                  objectFit: 'contain'
                }} 
              />
            </Link>
            <p style={{ color: '#475569', fontSize: 14, lineHeight: 1.75, marginBottom: 28, maxWidth: 340 }}>
              {site.tagline || 'আমরা আধুনিক প্রযুক্তির মাধ্যমে স্বাস্থ্যসেবাকে আপনার দোরগোড়ায় পৌঁছে দিতে প্রতিশ্রুতিবদ্ধ। বিশ্বস্ত ডাক্তার ও উন্নত হাসপাতালের সাথে যুক্ত থাকুন Doctor Booklet-এর মাধ্যমে।'}
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              {SOCIAL_LINKS.map((link, i) => {
                const safeUrl = safeHttpUrl(link.url, '#')
                const isExternal = safeUrl !== '#'
                return (
                <a 
                  key={i} 
                  href={safeUrl}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noopener noreferrer' : undefined}
                  style={{ 
                    width: 38, 
                    height: 38, 
                    borderRadius: 10, 
                    background: '#FFFFFF', 
                    border: '1px solid #D1FAE5', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    color: '#059669', 
                    transition: 'all 0.25s ease',
                    boxShadow: '0 2px 8px rgba(5, 150, 105, 0.06)'
                  }}
                  onMouseEnter={e => { 
                    e.currentTarget.style.background = '#059669'
                    e.currentTarget.style.color = '#FFFFFF'
                    e.currentTarget.style.borderColor = '#059669'
                    e.currentTarget.style.transform = 'translateY(-3px)' 
                    e.currentTarget.style.boxShadow = '0 8px 18px rgba(5, 150, 105, 0.24)'
                  }}
                  onMouseLeave={e => { 
                    e.currentTarget.style.background = '#FFFFFF'
                    e.currentTarget.style.color = '#059669'
                    e.currentTarget.style.borderColor = '#D1FAE5'
                    e.currentTarget.style.transform = 'translateY(0)' 
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(5, 150, 105, 0.06)'
                  }}
                >
                  {link.icon}
                </a>
                )
              })}
            </div>
          </Col>

          {/* 2. QUICK LINKS */}
          <Col lg={2}>
            <h6 style={{ 
              color: '#0F172A', fontWeight: 900, fontSize: 13.5, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 22, 
              display: 'flex', alignItems: 'center', gap: 10
            }}>
              <span style={{ width: 4, height: 14, background: '#059669', borderRadius: 2 }}></span>
              দ্রুত লিঙ্ক
            </h6>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              {QUICK_LINKS.map(link => renderFooterLink(link))}
            </div>
          </Col>

          {/* 3. FOR PARTNERS */}
          <Col lg={3}>
            <h6 style={{ 
              color: '#0F172A', fontWeight: 900, fontSize: 13.5, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 22, 
              display: 'flex', alignItems: 'center', gap: 10
            }}>
              <span style={{ width: 4, height: 14, background: '#059669', borderRadius: 2 }}></span>
              পার্টনারশিপ
            </h6>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              {PARTNER_LINKS.map(link => renderFooterLink(link))}
            </div>
          </Col>

          {/* 4. LEGAL & CONTACT */}
          <Col lg={3}>
            <h6 style={{ 
              color: '#0F172A', fontWeight: 900, fontSize: 13.5, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 22, 
              display: 'flex', alignItems: 'center', gap: 10
            }}>
              <span style={{ width: 4, height: 14, background: '#059669', borderRadius: 2 }}></span>
              আইনি ও সহায়তা
            </h6>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {LEGAL_LINKS.map(link => renderFooterLink(link))}
            </div>
          </Col>
        </Row>

        {/* BOTTOM COPYRIGHT BAR */}
        <div style={{ 
          marginTop: 48, paddingTop: 24, borderTop: '1px solid #D1FAE5', 
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', 
          flexWrap: 'wrap', gap: 16
        }}>
          <p style={{ color: '#64748B', fontSize: 13, margin: 0, fontWeight: 500 }}>
            {copyrightText}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <Link 
              to="/legal?tab=terms" 
              style={{ 
                color: isLinkActive('/legal?tab=terms') ? '#059669' : '#475569', 
                textDecoration: 'none', 
                fontSize: 13, 
                fontWeight: isLinkActive('/legal?tab=terms') ? 700 : 500, 
                transition: 'color 0.2s' 
              }}
              onMouseEnter={e => e.currentTarget.style.color = '#059669'}
              onMouseLeave={e => e.currentTarget.style.color = isLinkActive('/legal?tab=terms') ? '#059669' : '#475569'}
            >
              ব্যবহারের শর্তাবলী (Terms)
            </Link>
            <span style={{ color: '#CBD5E1', fontSize: 12 }}>•</span>
            <Link 
              to="/legal?tab=privacy" 
              style={{ 
                color: isLinkActive('/legal?tab=privacy') ? '#059669' : '#475569', 
                textDecoration: 'none', 
                fontSize: 13, 
                fontWeight: isLinkActive('/legal?tab=privacy') ? 700 : 500, 
                transition: 'color 0.2s' 
              }}
              onMouseEnter={e => e.currentTarget.style.color = '#059669'}
              onMouseLeave={e => e.currentTarget.style.color = isLinkActive('/legal?tab=privacy') ? '#059669' : '#475569'}
            >
              গোপনীয়তা নীতি (Privacy)
            </Link>
            <span style={{ color: '#CBD5E1', fontSize: 12 }}>•</span>
            <Link 
              to="/careers" 
              style={{ 
                color: isLinkActive('/careers') ? '#059669' : '#475569', 
                textDecoration: 'none', 
                fontSize: 13, 
                fontWeight: isLinkActive('/careers') ? 700 : 500, 
                transition: 'color 0.2s' 
              }}
              onMouseEnter={e => e.currentTarget.style.color = '#059669'}
              onMouseLeave={e => e.currentTarget.style.color = isLinkActive('/careers') ? '#059669' : '#475569'}
            >
              ক্যারিয়ার সুযোগ
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  )
}

export default Footer
