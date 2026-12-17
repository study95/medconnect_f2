import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Form, Button } from 'react-bootstrap'
import { useAuth } from '../context/AuthContext'
import { useSiteSettings } from '../utils/contentService'
import { getMediaUrl } from '../utils/mediaUtils'
import { User, ShieldCheck, Hotel, Mail, Lock, Shield, Clock, CalendarCheck, Heart, Eye, EyeOff, ArrowRight, ChevronDown, AlertTriangle, AlertCircle, LockKeyhole, Smartphone, KeyRound, RefreshCw, CheckCircle2 } from 'lucide-react'
import CustomCheckbox from '../components/common/CustomCheckbox'
import TurnstileWidget, { isTurnstileEnabled } from '../components/common/TurnstileWidget'
import AuthMobileIllustration from '../components/common/AuthMobileIllustration'
import '../styles/auth-premium.css'

const toBnDigits = (val) => String(val ?? '').replace(/\d/g, (d) => ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'][Number(d)])

function LoginPage() {
  const { login, verifyDoctor2Fa, resendDoctor2Fa } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const site = useSiteSettings()

  // Derive initial role from URL path
  const pathRole = location.pathname === '/login/doctor'
    ? 'doctor'
    : location.pathname === '/login/hospital'
      ? 'hospital'
      : location.pathname === '/login/patient'
        ? 'patient'
        : ''

  const [role, setRole] = useState(pathRole)
  const [identifier, setIdentifier] = useState(location.state?.identifier || '')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [turnstileToken, setTurnstileToken] = useState('')
  const [turnstileResetKey, setTurnstileResetKey] = useState(0)

  // Doctor / Hospital 2FA verification states
  const [twoFactorState, setTwoFactorState] = useState(null)
  const [otp, setOtp] = useState('')
  const [trustDevice, setTrustDevice] = useState(true)
  const [otpLoading, setOtpLoading] = useState(false)
  const [otpError, setOtpError] = useState('')
  const [otpNotice, setOtpNotice] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)
  const [resendLoading, setResendLoading] = useState(false)
  const [useBackupCode, setUseBackupCode] = useState(false)

  // Live 1-second countdown for SMS 2FA Resend OTP
  useEffect(() => {
    if (!twoFactorState || resendCooldown <= 0) return
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [twoFactorState, resendCooldown > 0])

  useEffect(() => {
    if (location.state?.identifier) {
      setIdentifier(location.state.identifier)
    }
  }, [location.state])

  // Sync role when URL changes (e.g. back/forward navigation)
  useEffect(() => {
    setRole(
      location.pathname === '/login/doctor'
        ? 'doctor'
        : location.pathname === '/login/hospital'
          ? 'hospital'
          : location.pathname === '/login/patient'
            ? 'patient'
            : ''
    )
  }, [location.pathname])

  const resolveReturnUrl = (raw) => {
    if (!raw) return null
    if (typeof raw === 'string') return raw
    if (raw.pathname) return raw.pathname + (raw.search || '') + (raw.hash || '')
    return null
  }
  const fromState = resolveReturnUrl(location.state?.from)

  // Persist to sessionStorage whenever a valid return target arrives
  useEffect(() => {
    if (fromState && !fromState.startsWith('/login') && !fromState.startsWith('/register')) {
      try {
        sessionStorage.setItem('post_login_return_url', fromState)
      } catch {}
    }
  }, [fromState])

  let savedSessionPath = null
  try {
    savedSessionPath = sessionStorage.getItem('post_login_return_url') || sessionStorage.getItem('post_idle_return_url')
  } catch {}

  const from = fromState || savedSessionPath || '/'

  const roleConfigs = {
    patient: {
      label: 'রোগী',
      desc: 'স্বাস্থ্য ব্যবস্থাপনা ও অ্যাপয়েন্টমেন্ট নিন',
      icon: <User size={16} />,
      btnClass: 'patient-btn',
      color: '#00B875',
    },
    doctor: {
      label: 'ডাক্তার',
      desc: 'রোগী পরিচালনা ও সময়সূচি নিয়ন্ত্রণ করুন',
      icon: <ShieldCheck size={16} />,
      btnClass: 'doctor-btn',
      color: '#00B875',
    },
    hospital: {
      label: 'হাসপাতাল',
      desc: 'আপনার চিকিৎসা প্রতিষ্ঠান পরিচালনা করুন',
      icon: <Hotel size={16} />,
      btnClass: 'hospital-btn',
      color: '#00B875',
    },
  }

  const cfg = roleConfigs[role] || { label: '', icon: null, btnClass: 'patient-btn', color: '#00B875' }

  const features = {
    patient: [
      { icon: <CalendarCheck size={16} />, text: 'সহজে অ্যাপয়েন্টমেন্ট বুক করুন' },
      { icon: <Heart size={16} />, text: 'পছন্দের ডাক্তার সংরক্ষণ করুন' },
      { icon: <Shield size={16} />, text: 'নিরাপদ ও গোপনীয় স্বাস্থ্য তথ্য' },
      { icon: <Clock size={16} />, text: '২৪/৭ ডাক্তার খুঁজে নিন' },
    ],
    doctor: [
      { icon: <CalendarCheck size={16} />, text: 'অ্যাপয়েন্টমেন্ট ও সময়সূচি নিয়ন্ত্রণ' },
      { icon: <User size={16} />, text: 'রোগীর তথ্য ও রেকর্ড দেখুন' },
      { icon: <Shield size={16} />, text: 'প্রেসক্রিপশন তৈরি ও পরিচালনা' },
      { icon: <Clock size={16} />, text: 'চেম্বার ও সিডিউল ম্যানেজমেন্ট' },
    ],
    hospital: [
      { icon: <User size={16} />, text: 'ডাক্তার ও কর্মী পরিচালনা' },
      { icon: <CalendarCheck size={16} />, text: 'অ্যাপয়েন্টমেন্ট সিস্টেম নিয়ন্ত্রণ' },
      { icon: <Shield size={16} />, text: 'হাসপাতাল প্রোফাইল কাস্টমাইজ' },
      { icon: <Clock size={16} />, text: 'রিপোর্ট ও বিশ্লেষণ দেখুন' },
    ],
  }

  const handleLockedFieldClick = () => {
    if (!role) {
      setFieldErrors({ role: 'অনুগ্রহ করে প্রথমে ভূমিকা নির্বাচন করুন।' })
    }
  }

  const handlePostLoginRedirect = (userData) => {
    const rawRoles = userData?.roles || userData?.role || []
    const roles = (Array.isArray(rawRoles) ? rawRoles : [rawRoles]).map(r =>
      typeof r === 'object' && r !== null ? String(r.name || r.role || '').toLowerCase() : String(r).toLowerCase()
    )
    const isStaffUser = roles.includes('admin') ||
                        roles.includes('super-admin') ||
                        roles.includes('doctor') ||
                        roles.includes('manager') ||
                        roles.includes('hospital') ||
                        [1, 2, 3].includes(userData?.role_id)

    // Pending verification check for doctor / hospital (based on registration_type or form role)
    const targetType = userData?.registration_type || role
    if (targetType === 'doctor' || targetType === 'hospital') {
      const approvedRoles = targetType === 'doctor'
        ? ['doctor', 'admin', 'super-admin']
        : ['manager', 'hospital', 'admin', 'super-admin']
      const isApproved = approvedRoles.some(r => roles.includes(r))
        || (targetType === 'doctor' && (userData?.role_id === 1 || userData?.role_id === 2))
        || (targetType === 'hospital' && (userData?.role_id === 1 || userData?.role_id === 3))

      if (!isApproved) {
        navigate('/pending-verification', {
          replace: true,
          state: { 
            type: targetType, 
            name: userData?.name || '',
            phone: userData?.phone || userData?.mobile || '',
            mobile: userData?.phone || userData?.mobile || '',
            email: userData?.email || '',
            bmdc: userData?.bmdc || userData?.doctor?.bmdc || '',
            bmdc_number: userData?.bmdc || userData?.doctor?.bmdc || '',
            license_number: userData?.hospital?.license_number || '',
            workplace: userData?.doctor?.workplace || '',
            created_at: userData?.created_at || new Date().toISOString()
          }
        })
        return
      }
    }

    // Smart Role-Based Redirect:
    let savedReturnPath = null
    try {
      savedReturnPath = sessionStorage.getItem('post_login_return_url') || sessionStorage.getItem('post_idle_return_url')
      if (savedReturnPath) {
        sessionStorage.removeItem('post_login_return_url')
        sessionStorage.removeItem('post_idle_return_url')
      }
    } catch {}

    const isDoctorOrStaff = role === 'doctor' || roles.includes('doctor') || userData?.role_id === 2 ||
                            role === 'hospital' || roles.includes('hospital') || roles.includes('manager') || userData?.role_id === 3 ||
                            roles.includes('admin') || roles.includes('super-admin') || userData?.role_id === 1 ||
                            roles.includes('agent') || isStaffUser

    const isAuthRoute = (path) => {
      if (!path || typeof path !== 'string') return true
      const lower = path.toLowerCase()
      return (
        lower.startsWith('/login') ||
        lower.startsWith('/register') ||
        lower.startsWith('/pending-verification') ||
        lower.startsWith('/forgot-password') ||
        lower.startsWith('/reset-password')
      )
    }

    let target = (from && from !== '/' && !isAuthRoute(from)) ? from : null
    if (!target && savedReturnPath && !isAuthRoute(savedReturnPath)) {
      target = savedReturnPath
    }

    // If doctor/admin/staff logs in, ensure public browse pages don't trap them away from their dashboard unless the target belongs to their portal
    if (isDoctorOrStaff && target) {
      const isRoleSpecific = target.startsWith('/admin') || target.startsWith('/doctor') || target.startsWith('/hospital') || target.startsWith('/agent')
      if (!isRoleSpecific) {
        target = null
      }
    }

    if (target) {
      navigate(target, { replace: true })
    } else if (role === 'doctor' || roles.includes('doctor') || userData?.role_id === 2) {
      navigate('/doctor/dashboard', { replace: true })
    } else if (role === 'hospital' || roles.includes('hospital') || roles.includes('manager') || userData?.role_id === 3) {
      navigate('/hospital/dashboard', { replace: true })
    } else if (roles.includes('admin') || roles.includes('super-admin') || userData?.role_id === 1) {
      navigate('/admin/dashboard', { replace: true })
    } else if (roles.includes('agent')) {
      navigate('/agent', { replace: true })
    } else if (isStaffUser) {
      navigate('/admin/dashboard', { replace: true })
    } else {
      navigate('/', { replace: true })
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFieldErrors({})

    if (!role) {
      setFieldErrors({ role: 'অনুগ্রহ করে প্রথমে ভূমিকা নির্বাচন করুন।' })
      return
    }

    if (!identifier) {
      setFieldErrors({ identifier: 'ইমেইল অথবা মোবাইল নম্বর দিন।' })
      return
    }

    if (!password) {
      setFieldErrors({ password: 'পাসওয়ার্ড দিন।' })
      return
    }

    setLoading(true)
    const extraParams = turnstileToken ? { cf_turnstile_response: turnstileToken } : {}
    const result = await login(identifier, password, role, extraParams)
    setLoading(false)
    setTurnstileToken('')
    setTurnstileResetKey((k) => k + 1)

    if (result.requires_2fa) {
      const method = result.method || 'sms'
      setTwoFactorState({
        session_key: result.session_key,
        method,
        masked_mobile: result.masked_mobile || '',
        role: result.role || role,
        otp_pending: Boolean(result.otp_pending),
        daily_used: result.daily_used ?? null,
        daily_limit: result.daily_limit ?? null,
        daily_remaining: result.daily_remaining ?? null,
      })
      setResendCooldown(method === 'sms' ? Math.max(0, Number(result.cooldown_seconds || 0)) : 0)
      setOtp('')
      setTrustDevice(true)
      setOtpError('')
      setOtpNotice('')
      setUseBackupCode(false)
      return
    }

    if (result.success) {
      handlePostLoginRedirect(result.user)
    } else {
      const errMsg = result.message || 'লগইন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।'
      const lower = errMsg.toLowerCase()

      if (lower.includes('স্থগিত') || lower.includes('blocked') || lower.includes('suspend') || lower.includes('ban')) {
        setFieldErrors({ form: errMsg })
      } else if (lower.includes('এজেন্ট') || lower.includes('agent')) {
        setFieldErrors({ form: errMsg })
      } else if (lower.includes('রোগী') || lower.includes('ডাক্তার') || lower.includes('হাসপাতাল') || lower.includes('role')) {
        setFieldErrors({ role: errMsg })
      } else if (lower.includes('নিবন্ধিত নয়') || lower.includes('নিবন্ধন করুন') || lower.includes('পাওয়া যায়নি') || lower.includes('not find') || lower.includes('found') || lower.includes('email') || lower.includes('phone') || lower.includes('mobile')) {
        setFieldErrors({ identifier: errMsg })
      } else if (lower.includes('পাসওয়ার্ড') || lower.includes('password') || lower.includes('credential') || lower.includes('invalid')) {
        setFieldErrors({ password: errMsg })
      } else {
        setFieldErrors({ form: errMsg })
      }
    }
  }

  const handleVerifyDoctor2Fa = async (e) => {
    e.preventDefault()
    const cleanCode = otp.trim()
    if (!cleanCode) {
      setOtpError(
        useBackupCode
          ? 'অনুগ্রহ করে জরুরি ব্যাকআপ কোড লিখুন।'
          : twoFactorState?.method === 'totp'
          ? 'অনুগ্রহ করে ৬-সংখ্যার গুগল অথেনটিকেটর কোড দিন।'
          : 'অনুগ্রহ করে মোবাইলে পাঠানো ৬-সংখ্যার ওটিপি দিন।'
      )
      return
    }

    if (!useBackupCode && cleanCode.length !== 6) {
      setOtpError('অনুগ্রহ করে ৬-সংখ্যার সিকিউরিটি কোডটি লিখুন।')
      return
    }

    setOtpLoading(true)
    setOtpError('')

    const res = await verifyDoctor2Fa({
      session_key: twoFactorState.session_key,
      otp: cleanCode,
      code: cleanCode,
      trust_device: twoFactorState?.method === 'totp' ? false : trustDevice
    })

    setOtpLoading(false)

    if (res.success) {
      setTwoFactorState(null)
      setResendCooldown(0)
      setOtpNotice('')
      handlePostLoginRedirect(res.user)
    } else {
      setOtp('')
      setOtpError(res.message || 'ভুল সিকিউরিটি কোড! সঠিক কোডটি দিন।')
    }
  }

  const handleResendDoctor2Fa = async () => {
    if (resendLoading || resendCooldown > 0 || !twoFactorState?.session_key) return

    setResendLoading(true)
    setOtpError('')
    setOtpNotice('')

    const res = await resendDoctor2Fa({
      session_key: twoFactorState.session_key,
    })

    setResendLoading(false)

    if (res.success) {
      setTwoFactorState((prev) => (prev ? {
        ...prev,
        otp_pending: false,
        daily_used: res.daily_used ?? prev.daily_used,
        daily_limit: res.daily_limit ?? prev.daily_limit,
        daily_remaining: res.daily_remaining ?? prev.daily_remaining,
      } : prev))
      setResendCooldown(Math.max(1, Number(res.cooldown_seconds || 60)))
      setOtpNotice(res.message || 'আপনার মোবাইলে নতুন ৬-সংখ্যার ওটিপি পাঠানো হয়েছে।')
    } else {
      if (res.cooldown_seconds > 0) {
        setResendCooldown(Number(res.cooldown_seconds))
      }
      setOtpError(res.message || 'ওটিপি পুনরায় পাঠানো সম্ভব হয়নি। আবার চেষ্টা করুন।')
    }
  }

  return (
    <div className="auth-premium-wrapper">
      <div className="auth-mesh-bg" />

      {/* MOBILE CLEAN HERO ILLUSTRATION (Zero Clutter, Hidden on Desktop >991px) */}
      <div className="auth-mobile-hero">
        <div className="auth-mobile-hero-illus">
          <AuthMobileIllustration variant={twoFactorState ? 'forgot' : 'login'} height={110} />
        </div>
        <h1 className="auth-mobile-hero-title">
          {twoFactorState ? 'নিরাপত্তা যাচাই' : 'লগইন'}
        </h1>
      </div>

      {/* SPLIT CONTAINER CENTERED IN PAGE */}
      <div className="auth-split-container fade-in-up">
        
        {/* ===== LEFT PANEL — EXECUTIVE NAVY BRANDING ===== */}
        <div className="auth-info-panel">
          <div>
            <Link to="/" className="info-panel-logo mb-4 text-decoration-none" style={{ cursor: 'pointer' }}>
              <img 
                src={site?.logo_url ? getMediaUrl(site.logo_url, '/doctorBookletLogo.png') : '/doctorBookletLogo.png'} 
                alt={site?.name || 'Doctor Booklet Logo'} 
                onError={(e) => { e.target.src = '/doctorBookletLogo.png' }}
                style={{ height: '38px', width: 'auto', objectFit: 'contain' }} 
              />
            </Link>

            <h2 className="info-panel-title">
              আপনার স্বাস্থ্যসেবা,<br />এখন সহজ ও সুরক্ষিত
            </h2>
            <p className="info-panel-subtitle">
              Doctor Booklet ডিজিটাল প্ল্যাটফর্মে লগইন করে বিশ্বস্ত চিকিৎসা সেবা গ্রহণ করুন।
            </p>

            <ul className="info-feature-list">
              {(features[role] || features['patient']).map((f, i) => (
                <li key={i} className="info-feature-item">
                  <span className="info-feature-icon">{f.icon}</span>
                  <span>{f.text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="info-trust-badge">
            <Shield size={14} />
            <span>SSL সুরক্ষিত · গোপনীয়তা বজায় থাকবে</span>
          </div>
        </div>

        {/* ===== RIGHT PANEL — CLEAN WHITE ACTIVE LOGIN FORM / 2FA ===== */}
        <div className="auth-form-panel">
          <div className="auth-form-inner-content">
          {twoFactorState ? (() => {
            const isTotp = twoFactorState.method === 'totp'
            const roleLabel = (twoFactorState?.role === 'hospital' || role === 'hospital') ? 'হাসপাতাল' : 'ডাক্তার'

            return (
            <div className="slide-in-right" style={{ width: '100%', maxWidth: 420 }}>
              <div style={{ textAlign: 'center', marginBottom: 20 }}>
                <div style={{
                  width: 56, height: 56, borderRadius: '50%',
                  background: isTotp 
                    ? 'linear-gradient(135deg, #4F46E5 0%, #3730A3 100%)' 
                    : 'linear-gradient(135deg, #0D9488 0%, #0F766E 100%)',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', 
                  boxShadow: isTotp ? '0 4px 14px rgba(79, 70, 229, 0.35)' : '0 4px 14px rgba(13, 148, 136, 0.35)', 
                  marginBottom: 12
                }}>
                  {isTotp ? <KeyRound size={28} /> : <Smartphone size={28} />}
                </div>
                <h3 style={{ fontWeight: 800, color: '#0F172A', fontSize: 20, marginBottom: 4 }}>
                  {isTotp ? 'Google Authenticator (২-ধাপ যাচাই)' : 'নিরাপত্তা যাচাইকরণ (2FA)'}
                </h3>
                <p style={{ color: '#64748B', fontSize: 13, margin: 0, lineHeight: 1.5 }}>
                  {isTotp ? (
                    useBackupCode
                      ? 'আপনার ৮-সংখ্যার জরুরি এককালীন ব্যাকআপ রিকভারি কোডটি দিন (যেমন: A7E2-9K1F):'
                      : 'আপনার মোবাইল ডিভাইসে Google Authenticator অ্যাপটি খুলুন এবং ৬-সংখ্যার কোডটি দিন:'
                  ) : twoFactorState.otp_pending ? (
                    <>
                      নতুন ডিভাইস সনাক্ত হয়েছে। {roleLabel} অ্যাকাউন্টের সুরক্ষায় আপনার নিবন্ধিত মোবাইল নম্বর{' '}
                      <strong style={{ color: '#0F172A' }}>{twoFactorState.masked_mobile || 'মোবাইলে'}</strong>
                      -এ ওটিপি পাঠাতে নিচের নির্দেশনা অনুসরণ করুন।
                    </>
                  ) : (
                    <>
                      নতুন ডিভাইস সনাক্ত হয়েছে। {roleLabel} অ্যাকাউন্টের সুরক্ষায় আপনার নিবন্ধিত মোবাইল নম্বর{' '}
                      <strong style={{ color: '#0F172A' }}>{twoFactorState.masked_mobile || 'মোবাইলে'}</strong>
                      -এ ৬ ডিজিটের ওটিপি পাঠানো হয়েছে।
                    </>
                  )}
                </p>
              </div>

              {!isTotp && twoFactorState.otp_pending && (
                <div style={{
                  background: '#FFFBEB', border: '1px solid #FDE68A', color: '#92400E',
                  borderRadius: 10, padding: '10px 14px', fontSize: 13, marginBottom: 16,
                  display: 'flex', alignItems: 'flex-start', gap: 9, lineHeight: 1.5
                }}>
                  <Clock size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>
                    {resendCooldown > 0 ? (
                      <>অনুগ্রহ করে অপেক্ষা করুন। নতুন ওটিপি পাঠানোর জন্য আর <strong>{toBnDigits(resendCooldown)} সেকেন্ড</strong> বাকি আছে।</>
                    ) : (
                      <>অপেক্ষার সময় শেষ হয়েছে। নিচের <strong>&ldquo;ওটিপি পাঠান&rdquo;</strong> বাটনে ক্লিক করে আপনার মোবাইলে কোডটি নিন।</>
                    )}
                  </span>
                </div>
              )}

              {otpNotice && (
                <div style={{
                  background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#065F46',
                  borderRadius: 10, padding: '10px 14px', fontSize: 13, marginBottom: 16,
                  display: 'flex', alignItems: 'center', gap: 8
                }}>
                  <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                  <span>{otpNotice}</span>
                </div>
              )}

              {!isTotp && !twoFactorState.otp_pending && twoFactorState.daily_remaining !== null && twoFactorState.daily_remaining <= 1 && (
                <div style={{
                  background: twoFactorState.daily_remaining === 0 ? '#FFF1F2' : '#FFFBEB',
                  border: twoFactorState.daily_remaining === 0 ? '1px solid #FECDD3' : '1px solid #FDE68A',
                  color: twoFactorState.daily_remaining === 0 ? '#9F1239' : '#92400E',
                  borderRadius: 10,
                  padding: '10px 13px',
                  fontSize: 12.5,
                  marginBottom: 14,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 9,
                  lineHeight: 1.55
                }}>
                  <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>
                    {twoFactorState.daily_remaining === 0 ? (
                      <>
                        <strong>এটি আজকের শেষ SMS ওটিপি!</strong> আজ আর নতুন ওটিপি পাঠানো যাবে না। লগইন আটকে যাওয়া এড়াতে নিচে <strong>&ldquo;৩০ দিন&rdquo;</strong> টিক দিয়ে প্রবেশ করুন এবং ড্যাশবোর্ডের সিকিউরিটি সেটিংস থেকে <strong>Google Authenticator</strong> চালু করে নিন।
                      </>
                    ) : (
                      <>
                        <strong>সতর্কতা:</strong> আজকের জন্য আপনার আর মাত্র <strong>{toBnDigits(twoFactorState.daily_remaining)}টি</strong> SMS ওটিপি বাকি থাকবে। বারবার ওটিপি ঝামেলা এড়াতে নিচে <strong>&ldquo;৩০ দিন&rdquo;</strong> টিক দিয়ে ডিভাইসটি সেভ করুন, অথবা ড্যাশবোর্ড থেকে <strong>Google Authenticator</strong> (ফ্রি ও আনলিমিটেড) চালু করে নিন।
                      </>
                    )}
                  </span>
                </div>
              )}

              {otpError && (
                <div style={{
                  background: '#FEE2E2', border: '1px solid #FCA5A5', color: '#991B1B',
                  borderRadius: 8, padding: '10px 14px', fontSize: 13, marginBottom: 16,
                  display: 'flex', alignItems: 'center', gap: 8
                }}>
                  <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                  <span>{otpError}</span>
                </div>
              )}

              <form onSubmit={handleVerifyDoctor2Fa}>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                    {isTotp 
                      ? (useBackupCode ? 'জরুরি ব্যাকআপ কোড' : '৬ ডিজিটের অথেনটিকেটর কোড') 
                      : '৬ ডিজিটের ওটিপি কোড'}
                  </label>
                  <input
                    type="text"
                    maxLength={useBackupCode ? 12 : 6}
                    autoFocus
                    placeholder={useBackupCode ? 'A1B2-C3D4' : '••••••'}
                    value={otp}
                    onChange={(e) => {
                      const val = useBackupCode
                        ? e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '')
                        : e.target.value.replace(/\D/g, '')
                      setOtp(val)
                      setOtpError('')
                    }}
                    style={{
                      width: '100%',
                      padding: '12px',
                      fontSize: useBackupCode ? 18 : 22,
                      fontWeight: 700,
                      textAlign: 'center',
                      letterSpacing: useBackupCode ? '3px' : '8px',
                      borderRadius: 10,
                      border: '2px solid #CBD5E1',
                      outline: 'none',
                      color: '#0F172A',
                      transition: 'border-color 0.2s',
                    }}
                    onFocus={(e) => e.target.style.borderColor = isTotp ? '#4F46E5' : '#0D9488'}
                    onBlur={(e) => e.target.style.borderColor = '#CBD5E1'}
                  />
                </div>

                {isTotp && (
                  <div style={{ textAlign: 'center', marginBottom: 14 }}>
                    <button
                      type="button"
                      onClick={() => {
                        setUseBackupCode(!useBackupCode)
                        setOtp('')
                        setOtpError('')
                      }}
                      style={{
                        background: 'none', border: 'none', color: '#4F46E5', fontSize: 12.5,
                        cursor: 'pointer', fontWeight: 600, textDecoration: 'underline'
                      }}
                    >
                      {useBackupCode ? '← ৬-সংখ্যার গুগল অথেনটিকেটর কোড দিন' : 'ফোন কাছে নেই? ব্যাকআপ কোড ব্যবহার করুন'}
                    </button>
                  </div>
                )}

                {!isTotp && (
                  <div style={{ marginBottom: 20 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, color: '#334155', fontWeight: 500, userSelect: 'none' }}>
                      <CustomCheckbox
                        checked={trustDevice}
                        onChange={(e) => setTrustDevice(e.target.checked)}
                        color="#10B981"
                      />
                      <span>এই ডিভাইসে আর জিজ্ঞাসা করবেন না (৩০ দিন)</span>
                    </label>
                    {!trustDevice && twoFactorState.daily_remaining !== null && twoFactorState.daily_remaining <= 1 && (
                      <div style={{
                        marginTop: 6,
                        marginLeft: 26,
                        fontSize: 12,
                        color: '#BE123C',
                        fontWeight: 600,
                        lineHeight: 1.4
                      }}>
                        টিক না দিলে আজকের ওটিপি সীমা শেষ হয়ে পুনরায় লগইন আটকে যেতে পারে।
                      </div>
                    )}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={otpLoading || (!isTotp && twoFactorState.otp_pending) || (useBackupCode ? otp.trim().length < 6 : otp.length < 6)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: 10,
                    fontWeight: 700,
                    fontSize: 14,
                    background: isTotp 
                      ? 'linear-gradient(135deg, #4F46E5 0%, #3730A3 100%)' 
                      : 'linear-gradient(135deg, #0D9488 0%, #0F766E 100%)',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    cursor: (otpLoading || (!isTotp && twoFactorState.otp_pending) || (useBackupCode ? otp.trim().length < 6 : otp.length < 6)) ? 'not-allowed' : 'pointer',
                    opacity: ((!isTotp && twoFactorState.otp_pending) || (useBackupCode ? otp.trim().length < 6 : otp.length < 6)) ? 0.65 : 1
                  }}
                >
                  {otpLoading ? (
                    <><span className="spinner-border spinner-border-sm me-2" /> যাচাই করা হচ্ছে...</>
                  ) : (
                    <>যাচাই করুন ও প্রবেশ করুন <ArrowRight size={17} /></>
                  )}
                </Button>

                {!isTotp && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    flexWrap: 'wrap',
                    marginTop: 14,
                    fontSize: 13,
                    color: '#64748B'
                  }}>
                    <span>{twoFactorState.otp_pending ? 'নতুন কোড নিতে:' : 'কোড পাননি?'}</span>
                    {resendCooldown > 0 ? (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        color: '#0F766E',
                        background: '#F0FDFA',
                        border: '1px solid #CCFBF1',
                        padding: '2px 9px',
                        borderRadius: 99,
                        fontSize: 12,
                        fontWeight: 700
                      }}>
                        <Clock size={12} />
                        {toBnDigits(resendCooldown)} সেকেন্ড পর {twoFactorState.otp_pending ? 'পাঠান' : 'পুনরায় পাঠান'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={resendLoading}
                        onClick={handleResendDoctor2Fa}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          color: '#0D9488',
                          fontWeight: 700,
                          fontSize: 13,
                          cursor: resendLoading ? 'not-allowed' : 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          textDecoration: 'underline'
                        }}
                      >
                        <RefreshCw size={13} className={resendLoading ? 'spin' : ''} />
                        <span>
                          {resendLoading
                            ? 'পাঠানো হচ্ছে...'
                            : (twoFactorState.otp_pending ? 'ওটিপি পাঠান' : 'পুনরায় ওটিপি পাঠান')}
                        </span>
                      </button>
                    )}
                  </div>
                )}

                <div style={{ textAlign: 'center', marginTop: 14 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setTwoFactorState(null)
                      setResendCooldown(0)
                      setOtp('')
                      setOtpError('')
                      setOtpNotice('')
                      setUseBackupCode(false)
                    }}
                    style={{
                      background: 'none', border: 'none', color: '#64748B', fontSize: 13,
                      cursor: 'pointer', textDecoration: 'underline'
                    }}
                  >
                    লগইন পেজে ফিরে যান
                  </button>
                </div>
              </form>
            </div>
            )
          })() : (
          <div className="slide-in-right">
            
            {/* Header (Desktop only — Mobile shows App Hero above) */}
            <div className="auth-desktop-only-head" style={{ marginBottom: 14 }}>
              <h2 style={{ fontWeight: 800, color: '#0F172A', fontSize: 22, marginBottom: 2, letterSpacing: '-0.5px' }}>
                স্বাগতম 👋
              </h2>
              <p style={{ color: '#64748B', fontWeight: 500, fontSize: 13, margin: 0 }}>
                আপনার অ্যাকাউন্টে লগইন করতে তথ্য দিন
              </p>
            </div>

            {/* Account Type Selection (Desktop Dropdown + Mobile 1-Tap App Cards) */}
            <Form.Group style={{ marginBottom: 6 }}>
              <Form.Label className="auth-label-premium auth-mobile-hide">অ্যাকাউন্টের ধরন (Account Type)</Form.Label>

              {/* Mobile 1-Tap Clean Segmented Role Switcher */}
              <div className="auth-mobile-role-grid" role="radiogroup" aria-label="অ্যাকাউন্টের ধরন">
                {[
                  { key: 'patient', label: 'রোগী', icon: <User size={15} /> },
                  { key: 'doctor', label: 'ডাক্তার', icon: <ShieldCheck size={15} /> },
                  { key: 'hospital', label: 'হাসপাতাল', icon: <Hotel size={15} /> },
                ].map((opt) => {
                  const isActive = role === opt.key
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      className={`auth-mobile-role-card ${isActive ? 'active' : ''}`}
                      onClick={() => {
                        setRole(opt.key)
                        setFieldErrors(prev => ({ ...prev, role: '' }))
                        navigate(`/login/${opt.key}`, { replace: true, state: location.state })
                      }}
                    >
                      <span className="auth-mobile-role-icon">{opt.icon}</span>
                      <span className="auth-mobile-role-label">{opt.label}</span>
                    </button>
                  )
                })}
              </div>

              {/* Mobile Clean Centered 1-Line Role Status */}
              <div className={`auth-mobile-role-status ${role ? `is-${role}` : ''}`}>
                <span className="auth-mobile-role-dot" aria-hidden="true" />
                <span>
                  {role === 'patient'
                    ? 'রোগী হিসেবে লগইন করছেন'
                    : role === 'doctor'
                    ? 'ডাক্তার হিসেবে লগইন করছেন'
                    : role === 'hospital'
                    ? 'হাসপাতাল হিসেবে লগইন করছেন'
                    : 'অ্যাকাউন্টের ধরন বেছে নিন'}
                </span>
              </div>

              {/* Desktop Dropdown */}
              <div className="input-group-premium auth-desktop-role-select" style={{ position: 'relative' }}>
                <span className="input-icon-premium" style={{ color: role ? cfg.color : '#94A3B8' }}>
                  {role ? cfg.icon : <User size={16} />}
                </span>
                <Form.Select
                  id="login-role-select"
                  value={role}
                  onChange={(e) => {
                    const val = e.target.value
                    setRole(val)
                    setFieldErrors(prev => ({ ...prev, role: '' }))
                    if (val === 'doctor') navigate('/login/doctor', { replace: true, state: location.state })
                    else if (val === 'hospital') navigate('/login/hospital', { replace: true, state: location.state })
                    else if (val === 'patient') navigate('/login/patient', { replace: true, state: location.state })
                  }}
                  className="auth-input-premium"
                  style={{
                    paddingLeft: 46,
                    paddingRight: 42,
                    cursor: 'pointer',
                    fontWeight: role ? 600 : 400,
                    color: role ? '#0F172A' : '#94A3B8',
                    appearance: 'none',
                    WebkitAppearance: 'none',
                  }}
                >
                  <option value="" disabled>— অ্যাকাউন্টের ধরন বেছে নিন —</option>
                  <option value="patient">রোগী (Patient)</option>
                  <option value="doctor">ডাক্তার (Doctor)</option>
                  <option value="hospital">হাসপাতাল (Hospital)</option>
                </Form.Select>
                <span style={{
                  position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
                  pointerEvents: 'none', color: '#64748B', display: 'flex', alignItems: 'center'
                }}>
                  <ChevronDown size={17} />
                </span>
              </div>
            </Form.Group>

            {/* Inline Red Error for Role */}
            {fieldErrors.role && (
              <p className="fade-in-up" style={{ color: '#DC2626', fontSize: 12.5, fontWeight: 600, marginTop: 4, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertTriangle size={14} color="#DC2626" style={{ flexShrink: 0 }} /> {fieldErrors.role}
              </p>
            )}

            {/* Dynamic Role Selected Message (Desktop only — Mobile segmented tab already shows active role) */}
            {role && (
              <p
                key={role}
                className="fade-in-up auth-mobile-hide"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  color: role === 'patient' ? '#0D9488' : role === 'doctor' ? '#2563EB' : '#4F46E5',
                  fontWeight: 600,
                  fontSize: 12.5,
                  marginTop: 4,
                  marginBottom: 10,
                }}
              >
                {role === 'patient' && (<><User size={14} style={{ flexShrink: 0 }} /> আপনি রোগী হিসেবে লগইন করছেন।</>)}
                {role === 'doctor' && (<><ShieldCheck size={14} style={{ flexShrink: 0 }} /> আপনি ডাক্তার হিসেবে লগইন করছেন।</>)}
                {role === 'hospital' && (<><Hotel size={14} style={{ flexShrink: 0 }} /> আপনি হাসপাতাল হিসেবে লগইন করছেন।</>)}
              </p>
            )}


            {/* Form */}
            <Form onSubmit={handleSubmit}>
              {/* Email or Mobile Field */}
              <Form.Group style={{ marginBottom: 14 }}>
                <Form.Label className="auth-label-premium auth-mobile-hide" style={{ color: !role ? '#94A3B8' : undefined }}>
                  ইমেইল অথবা মোবাইল নম্বর {!role && <LockKeyhole size={12} style={{ marginLeft: 4, opacity: 0.6 }} />}
                </Form.Label>
                <div
                  className="input-group-premium"
                  onClick={handleLockedFieldClick}
                  style={{
                    cursor: !role ? 'pointer' : undefined,
                    opacity: !role ? 0.92 : 1,
                    transition: 'opacity 0.25s',
                    position: 'relative',
                  }}
                >
                  {!role && (
                    <div style={{
                      position: 'absolute', inset: 0, zIndex: 10,
                      borderRadius: 12, cursor: 'pointer',
                      background: 'transparent',
                    }} />
                  )}
                  <span className="input-icon-premium"><Mail size={17} /></span>
                  <Form.Control
                    id="login-identifier"
                    type="text"
                    placeholder="মোবাইল নম্বর / ইমেইল"
                    value={identifier}
                    onChange={e => {
                      setIdentifier(e.target.value)
                      setFieldErrors(prev => ({ ...prev, identifier: '', form: '', general: '' }))
                    }}
                    required
                    className="auth-input-premium"
                    disabled={!role}
                    style={{ cursor: !role ? 'not-allowed' : undefined }}
                  />
                </div>
                {fieldErrors.identifier && (
                  <p className="fade-in-up" style={{ color: '#DC2626', fontSize: 12.5, fontWeight: 600, marginTop: 4, marginBottom: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <AlertTriangle size={14} color="#DC2626" style={{ flexShrink: 0 }} /> {fieldErrors.identifier}
                  </p>
                )}
              </Form.Group>

              {/* Password Field */}
              <Form.Group style={{ marginBottom: 16 }}>
                <Form.Label className="auth-label-premium auth-mobile-hide mb-0" style={{ color: !role ? '#94A3B8' : undefined }}>
                  পাসওয়ার্ড {!role && <LockKeyhole size={12} style={{ marginLeft: 4, opacity: 0.6 }} />}
                </Form.Label>
                <div
                  className="input-group-premium mt-1.5"
                  onClick={handleLockedFieldClick}
                  style={{
                    cursor: !role ? 'pointer' : undefined,
                    opacity: !role ? 0.92 : 1,
                    transition: 'opacity 0.25s',
                    position: 'relative',
                  }}
                >
                  {!role && (
                    <div style={{
                      position: 'absolute', inset: 0, zIndex: 10,
                      borderRadius: 12, cursor: 'pointer',
                      background: 'transparent',
                    }} />
                  )}
                  <span className="input-icon-premium"><Lock size={17} /></span>
                  <Form.Control
                    id="login-password"
                    type={showPass ? 'text' : 'password'}
                    placeholder="পাসওয়ার্ড"
                    value={password}
                    onChange={e => {
                      setPassword(e.target.value)
                      setFieldErrors(prev => ({ ...prev, password: '', form: '', general: '' }))
                    }}
                    required
                    className="auth-input-premium"
                    disabled={!role}
                    style={{ cursor: !role ? 'not-allowed' : undefined }}
                  />
                  <button
                    type="button"
                    className="input-link-premium"
                    style={{ color: '#94A3B8', border: 'none', background: 'none' }}
                    onClick={() => role && setShowPass(!showPass)}
                    disabled={!role}
                  >
                    {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>

                {fieldErrors.password && (
                  <p className="fade-in-up" style={{ color: '#DC2626', fontSize: 12.5, fontWeight: 600, marginTop: 6, marginBottom: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <AlertTriangle size={14} color="#DC2626" style={{ flexShrink: 0 }} /> {fieldErrors.password}
                  </p>
                )}

                {/* Turnstile Anti-Bot Widget (Clean bKash style placement) */}
                <div className="auth-turnstile-wrap" style={{ margin: '8px 0 4px', width: '100%' }}>
                  <TurnstileWidget
                    onVerify={setTurnstileToken}
                    resetKey={turnstileResetKey}
                  />
                </div>

                {/* Forgot Password Link below Turnstile (Desktop only — Mobile puts it centered below Login CTA) */}
                <div className="auth-mobile-hide" style={{ textAlign: 'right', marginTop: 4, marginBottom: 8 }}>
                  <Link 
                    to={{
                      pathname: '/forgot-password',
                      search: identifier?.trim() ? `?phone=${encodeURIComponent(identifier.trim())}` : ''
                    }}
                    state={{ phone: identifier?.trim() || '', identifier: identifier?.trim() || '' }}
                    style={{ 
                      fontSize: 12.5, 
                      color: !role ? '#CBD5E1' : '#0D9488', 
                      fontWeight: 600, 
                      textDecoration: 'none', 
                      pointerEvents: !role ? 'none' : 'auto',
                      transition: 'color 0.2s'
                    }}
                    onMouseEnter={(e) => { if (role) e.target.style.textDecoration = 'underline'; }}
                    onMouseLeave={(e) => { e.target.style.textDecoration = 'none'; }}
                  >
                    পাসওয়ার্ড ভুলে গেছেন?
                  </Link>
                </div>
              </Form.Group>

              {/* Form/General Error Banner directly above login button */}
              {(fieldErrors.form || fieldErrors.general) && (
                <div
                  className="fade-in-up"
                  style={{
                    backgroundColor: '#FEF2F2',
                    border: '1px solid #FCA5A5',
                    borderRadius: 8,
                    padding: '10px 14px',
                    marginBottom: 14,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    color: '#991B1B',
                    fontSize: 13,
                    lineHeight: '1.45',
                    fontWeight: 500,
                    textAlign: 'left'
                  }}
                >
                  <AlertCircle size={18} color="#DC2626" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div style={{ flex: 1 }}>
                    <div>{fieldErrors.form || fieldErrors.general}</div>
                    {(String(fieldErrors.form || fieldErrors.general).includes('এজেন্ট') ||
                      String(fieldErrors.form || fieldErrors.general).toLowerCase().includes('agent')) && (
                      <div style={{ marginTop: 7, paddingTop: 6, borderTop: '1px dashed #FCA5A5' }}>
                        <Link
                          to="/login/agent"
                          state={{ identifier: identifier ? identifier.trim() : '' }}
                          style={{
                            color: '#00803D',
                            fontWeight: 700,
                            textDecoration: 'underline',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 12.5
                          }}
                        >
                          👉 এজেন্ট পোর্টালে লগইন করতে এখানে ক্লিক করুন &rarr;
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <Button
                id="login-submit-btn"
                type="submit"
                disabled={loading || (isTurnstileEnabled() && !turnstileToken)}
                className={`w-100 auth-btn-premium ${cfg.btnClass}`}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  padding: '12px',
                  opacity: !role ? 0.7 : 1,
                  transition: 'opacity 0.3s',
                }}
              >
                {loading
                  ? <><span className="spinner-border spinner-border-sm me-2" /> লগইন হচ্ছে...</>
                  : <><span>লগইন করুন</span> <ArrowRight size={17} /></>
                }
              </Button>
            </Form>

            {/* Centered Forgot Password Link (Mobile Rail-Sheba style) */}
            <div className="auth-mobile-forgot-wrap">
              <Link
                to={{
                  pathname: '/forgot-password',
                  search: identifier?.trim() ? `?phone=${encodeURIComponent(identifier.trim())}` : ''
                }}
                state={{ phone: identifier?.trim() || '', identifier: identifier?.trim() || '' }}
                className="auth-mobile-forgot-link"
              >
                পাসওয়ার্ড ভুলে গেছেন?
              </Link>
            </div>

            {/* Footer */}
            <div style={{ marginTop: 22, textAlign: 'center' }}>
              <p style={{ fontSize: 13.5, fontWeight: 500, color: '#64748B', margin: 0 }}>
                অ্যাকাউন্ট নেই?{' '}
                <Link to={role ? `/register/${role}` : '/register'} style={{ color: '#008F63', fontWeight: 800, textDecoration: 'none' }}>
                  রেজিস্টার করুন
                </Link>
              </p>
            </div>
          </div>
        )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
