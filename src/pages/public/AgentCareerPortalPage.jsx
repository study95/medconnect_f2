import React, { useState, useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Briefcase,
  MapPin,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Upload,
  FileText,
  ShieldCheck,
  Search,
  Copy,
  Check,
  Clock,
  Award,
  Wallet,
  Users,
  Sparkles,
  Loader2,
  AlertCircle,
  XCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'
import axiosInstance from '../../api/axiosInstance'
import agentRecruitmentApi from '../../api/agentRecruitmentApi'
import TurnstileWidget, { isTurnstileEnabled } from '../../components/common/TurnstileWidget'
import HeroBottomWave from '../../components/common/HeroBottomWave'

const STEP_TITLES = [
  { id: 1, label: 'ব্যক্তিগত তথ্য' },
  { id: 2, label: 'কর্মএলাকা ও অভিজ্ঞতা' },
  { id: 3, label: 'KYC ও ডকুমেন্ট' },
  { id: 4, label: 'পে-আউট ও সাবমিট' },
]

const STATUS_META = {
  submitted: { label: 'আবেদন জমা হয়েছে', step: 1, color: '#0284C7', bg: '#E0F2FE' },
  under_review: { label: 'যাচাই চলছে', step: 2, color: '#D97706', bg: '#FEF3C7' },
  shortlisted: { label: 'ইন্টারভিউয়ের জন্য নির্বাচিত', step: 3, color: '#7C3AED', bg: '#EDE9FE' },
  approved: { label: 'অনুমোদিত (এজেন্ট সক্রিয়)', step: 4, color: '#059669', bg: '#D1FAE5' },
  rejected: { label: 'প্রত্যাখ্যাত', step: 0, color: '#DC2626', bg: '#FEE2E2' },
}

export default function AgentCareerPortalPage({ defaultTab = 'apply' }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || defaultTab

  const [careerInfo, setCareerInfo] = useState(null)
  const [step, setStep] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [submittedResult, setSubmittedResult] = useState(null)
  const [copiedCode, setCopiedCode] = useState(false)

  // Location cascades
  const [divisions, setDivisions] = useState([])
  const [districts, setDistricts] = useState([])
  const [upazilas, setUpazilas] = useState([])

  // Mobile OTP Gate State (Step 0 before unlocking 4-step application form)
  const [otpVerified, setOtpVerified] = useState(false)
  const [verificationToken, setVerificationToken] = useState('')
  const [otpPhone, setOtpPhone] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', ''])
  const otpRefs = useRef([])
  const [otpSending, setOtpSending] = useState(false)
  const [otpVerifying, setOtpVerifying] = useState(false)
  const [otpCooldown, setOtpCooldown] = useState(0)
  const [otpExpirySeconds, setOtpExpirySeconds] = useState(0)
  const [otpError, setOtpError] = useState('')
  const [otpDevHint, setOtpDevHint] = useState('')
  const [otpTurnstileToken, setOtpTurnstileToken] = useState('')
  const [otpTurnstileKey, setOtpTurnstileKey] = useState(0)

  const otpCode = otpDigits.join('')

  const handleOtpDigitChange = (index, rawVal) => {
    const val = rawVal.replace(/[^0-9]/g, '').slice(-1)
    const next = [...otpDigits]
    next[index] = val
    setOtpDigits(next)
    setOtpError('')
    if (val && index < 5 && otpRefs.current[index + 1]) {
      otpRefs.current[index + 1].focus()
    }
  }

  const handleOtpDigitKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus()
    }
  }

  const handleOtpDigitPaste = (e) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6)
    if (pasted.length === 6) {
      setOtpDigits(pasted.split(''))
      setOtpError('')
      otpRefs.current[5]?.focus()
    }
  }

  // Turnstile for final submit
  const [turnstileToken, setTurnstileToken] = useState('')
  const [turnstileResetKey, setTurnstileResetKey] = useState(0)

  // Form fields
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    education: '',
    address: '',
    division_id: '',
    district_id: '',
    upazila_id: '',
    experience_years: '0',
    current_occupation: '',
    cover_note: '',
    referral_agent_code: searchParams.get('ref') || '',
    nid_number: '',
    payout_method: 'bkash',
    payout_account_number: '',
    agree_terms: false,
  })

  const [files, setFiles] = useState({
    nid_front: null,
    nid_back: null,
    photo: null,
    cv: null,
  })

  // Tracker state
  const [trackCode, setTrackCode] = useState(searchParams.get('code') || '')
  const [trackPhone, setTrackPhone] = useState('')
  const [tracking, setTracking] = useState(false)
  const [trackResult, setTrackResult] = useState(null)
  const [trackError, setTrackError] = useState(null)

  useEffect(() => {
    agentRecruitmentApi.getCareerInfo().then((r) => setCareerInfo(r?.data || null)).catch(() => {})
    axiosInstance.get('/v1/divisions').then((r) => {
      const list = r.data?.data || r.data || []
      setDivisions(Array.isArray(list) ? list : [])
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (!form.division_id) {
      setDistricts([])
      setUpazilas([])
      return
    }
    axiosInstance.get('/v1/districts', { params: { division_id: form.division_id } }).then((r) => {
      const list = r.data?.data || r.data || []
      setDistricts(Array.isArray(list) ? list : [])
    }).catch(() => {})
  }, [form.division_id])

  useEffect(() => {
    if (!form.district_id) {
      setUpazilas([])
      return
    }
    axiosInstance.get('/v1/upazilas', { params: { district_id: form.district_id } }).then((r) => {
      const list = r.data?.data || r.data || []
      setUpazilas(Array.isArray(list) ? list : [])
    }).catch(() => {})
  }, [form.district_id])

  useEffect(() => {
    if (otpCooldown <= 0) return
    const timer = setInterval(() => {
      setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [otpCooldown])

  useEffect(() => {
    if (!otpSent || otpExpirySeconds <= 0) return
    const timer = setInterval(() => {
      setOtpExpirySeconds((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [otpSent, otpExpirySeconds])

  const formatMmSs = (totalSec) => {
    const mins = Math.floor(totalSec / 60)
    const secs = totalSec % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  const isOtpPhoneValid = /^01[3-9]\d{8}$/.test(otpPhone)

  const handleSendOtp = async (e) => {
    if (e && e.preventDefault) e.preventDefault()
    setOtpError('')
    const cleanPhone = otpPhone.replace(/[^0-9]/g, '').slice(0, 11)
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
      const msg = 'সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন (যেমন 017XXXXXXXX)।'
      setOtpError(msg)
      toast.error(msg)
      return
    }
    if (isTurnstileEnabled() && !otpTurnstileToken) {
      const msg = 'অনুগ্রহ করে প্রথমে সিকিউরিটি যাচাইকরণ (Turnstile) সম্পন্ন করুন।'
      setOtpError(msg)
      toast.error(msg)
      return
    }
    setOtpSending(true)
    setOtpDevHint('')
    try {
      const res = await agentRecruitmentApi.sendOtp(cleanPhone, otpTurnstileToken)
      setOtpSent(true)
      setOtpDigits(['', '', '', '', '', ''])
      setOtpCooldown(res.cooldown_seconds || 60)
      setOtpExpirySeconds(300) // 5 minutes validity
      if (res.dev_otp) setOtpDevHint(String(res.dev_otp))
      toast.success(res.message || 'আপনার মোবাইলে ৬ সংখ্যার OTP পাঠানো হয়েছে।')
      setTimeout(() => otpRefs.current[0]?.focus(), 100)
    } catch (err) {
      const data = err?.response?.data
      if (data?.cooldown_seconds) setOtpCooldown(Number(data.cooldown_seconds))
      if (data?.already_applied && data?.application_code) {
        setTrackCode(data.application_code)
        setTrackPhone(cleanPhone)
      }
      const msg = data?.message || 'OTP পাঠানো সম্ভব হয়নি।'
      setOtpError(msg)
      toast.error(msg)
    } finally {
      setOtpSending(false)
      setOtpTurnstileToken('')
      setOtpTurnstileKey((k) => k + 1)
    }
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    setOtpError('')
    const cleanPhone = otpPhone.replace(/[^0-9]/g, '').slice(0, 11)
    const cleanOtp = otpCode.replace(/[^0-9]/g, '').slice(0, 6)
    if (otpExpirySeconds === 0 && otpSent) {
      const msg = 'OTP কোডটির মেয়াদ শেষ হয়ে গেছে। অনুগ্রহ করে পুনরায় OTP পাঠান।'
      setOtpError(msg)
      toast.error(msg)
      return
    }
    if (cleanOtp.length !== 6) {
      const msg = '৬ সংখ্যার OTP কোডটি লিখুন।'
      setOtpError(msg)
      toast.error(msg)
      return
    }
    setOtpVerifying(true)
    try {
      const res = await agentRecruitmentApi.verifyOtp(cleanPhone, cleanOtp)
      if (res.success && res.verification_token) {
        const verifiedPhone = res.phone || cleanPhone
        setVerificationToken(res.verification_token)
        setOtpVerified(true)
        setForm((prev) => ({
          ...prev,
          phone: verifiedPhone,
          payout_account_number: prev.payout_account_number || verifiedPhone,
        }))
        toast.success('মোবাইল নম্বর সফলভাবে ভেরিফাই হয়েছে! এখন আবেদন ফর্ম পূরণ করুন।')
      } else {
        const msg = res.message || 'সঠিক OTP কোড দিন।'
        setOtpError(msg)
        toast.error(msg)
      }
    } catch (err) {
      const msg = err?.response?.data?.message || 'OTP যাচাইকরণ ব্যর্থ হয়েছে।'
      setOtpError(msg)
      toast.error(msg)
    } finally {
      setOtpVerifying(false)
    }
  }

  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }))

  const handleFileChange = (key, file) => {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      toast.error('ফাইলের সাইজ সর্বোচ্চ 5MB হতে পারবে।')
      return
    }
    setFiles((prev) => ({ ...prev, [key]: file }))
  }

  const validateStep = (s) => {
    if (s === 1) {
      if (!form.full_name.trim() || form.full_name.trim().length < 3) {
        toast.error('অনুগ্রহ করে আপনার পূর্ণ নাম দিন।')
        return false
      }
      if (!/^01[3-9]\d{8}$/.test(form.phone.replace(/[^0-9]/g, ''))) {
        toast.error('সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন (যেমন 017XXXXXXXX)।')
        return false
      }
      if (!form.email.trim() || !form.email.includes('@')) {
        toast.error('সঠিক ইমেইল ঠিকানা দিন।')
        return false
      }
    }
    if (s === 2) {
      if (!form.district_id) {
        toast.error('কর্মএলাকার বিভাগ ও জেলা নির্বাচন করুন।')
        return false
      }
    }
    if (s === 3) {
      if (!/^\d{10,20}$/.test(form.nid_number.trim())) {
        toast.error('সঠিক ১০, ১৩ বা ১৭ সংখ্যার NID নম্বর দিন।')
        return false
      }
      if (!files.nid_front || !files.nid_back) {
        toast.error('NID কার্ডের সামনের এবং পিছনের উভয় ছবি আপলোড করা আবশ্যক।')
        return false
      }
    }
    if (s === 4) {
      if (!form.agree_terms) {
        toast.error('আবেদন জমা দেওয়ার জন্য শর্তাবলিতে সম্মতি দিন।')
        return false
      }
    }
    return true
  }

  const handleNext = (e) => {
    if (e && e.preventDefault) e.preventDefault()
    if (e && e.stopPropagation) e.stopPropagation()
    if (validateStep(step)) {
      setStep((s) => Math.min(4, s + 1))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateStep(4)) return

    const fd = new FormData()
    fd.append('verification_token', verificationToken)
    Object.entries(form).forEach(([k, v]) => {
      if (k !== 'agree_terms' && v !== '' && v !== null && v !== undefined) {
        fd.append(k, v)
      }
    })
    if (files.nid_front) fd.append('nid_front', files.nid_front)
    if (files.nid_back) fd.append('nid_back', files.nid_back)
    if (files.photo) fd.append('photo', files.photo)
    if (files.cv) fd.append('cv', files.cv)
    if (turnstileToken) fd.append('cf_turnstile_response', turnstileToken)

    setSubmitting(true)
    try {
      const res = await agentRecruitmentApi.submitApplication(fd)
      setSubmittedResult(res.data)
      toast.success(res.message || 'আবেদন সফলভাবে জমা হয়েছে!')
    } catch (err) {
      const errData = err?.response?.data
      if (errData?.otp_expired) {
        setOtpVerified(false)
        setVerificationToken('')
        setOtpSent(false)
        setOtpDigits(['', '', '', '', '', ''])
      }
      const msg = errData?.message || Object.values(errData?.errors || {})?.[0]?.[0] || 'আবেদন জমা দেওয়া সম্ভব হয়নি।'
      toast.error(msg)
    } finally {
      setSubmitting(false)
      setTurnstileToken('')
      setTurnstileResetKey((k) => k + 1)
    }
  }

  const handleTrack = async (e) => {
    e.preventDefault()
    setTrackError(null)
    setTrackResult(null)
    if (!trackCode.trim() || !trackPhone.trim()) {
      setTrackError('ট্র্যাকিং কোড এবং মোবাইল নম্বর উভয়ই প্রদান করুন।')
      return
    }
    setTracking(true)
    try {
      const res = await agentRecruitmentApi.trackApplication(trackCode.trim(), trackPhone.trim())
      setTrackResult(res.data)
    } catch (err) {
      setTrackError(err?.response?.data?.message || 'আবেদন খুঁজে পাওয়া যায়নি।')
    } finally {
      setTracking(false)
    }
  }

  const copyCode = (code) => {
    navigator.clipboard?.writeText(code)
    setCopiedCode(true)
    setTimeout(() => setCopiedCode(false), 2000)
  }

  const switchTab = (tab) => {
    setSearchParams({ tab })
  }

  return (
    <div className="page-wrapper career-portal-page" style={{ minHeight: '100vh', background: '#F8FAFC', paddingBottom: 88 }}>
      <style>{`
        .career-hero {
          position: relative;
          overflow: hidden;
          background: linear-gradient(135deg, #009B63 0%, #059669 52%, #0D9488 100%);
          color: #FFFFFF;
          padding: 36px 20px 88px;
        }
        .career-hero::before {
          content: '';
          position: absolute;
          inset: 0;
          background-image: radial-gradient(rgba(255, 255, 255, 0.22) 1.25px, transparent 1.25px);
          background-size: 28px 28px;
          mask-image: radial-gradient(ellipse 82% 68% at 50% 35%, #000 35%, transparent 95%);
          -webkit-mask-image: radial-gradient(ellipse 82% 68% at 50% 35%, #000 35%, transparent 95%);
          pointer-events: none;
        }
        .career-hero-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 18px;
        }
        .career-metrics-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 14px;
        }
        .career-metric-card {
          background: rgba(255, 255, 255, 0.11);
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 12px;
          padding: 14px 16px;
          backdrop-filter: blur(4px);
        }
        .career-metric-val {
          font-size: 20px;
          font-weight: 900;
          margin-top: 4px;
          line-height: 1.25;
        }
        .career-main-wrap {
          max-width: 1060px;
          margin: -28px auto 0;
          padding: 0 20px;
          position: relative;
          z-index: 5;
        }
        .career-tabs-wrap {
          display: inline-flex;
          background: #FFFFFF;
          padding: 5px;
          border-radius: 12px;
          box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08);
          border: 1px solid #E2E8F0;
          margin-bottom: 22px;
          gap: 4px;
        }
        .career-tab-btn {
          padding: 10px 20px;
          border-radius: 9px;
          border: none;
          font-weight: 800;
          font-size: 13.5px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          white-space: nowrap;
          transition: all 0.2s ease;
        }
        .career-apply-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 310px;
          gap: 24px;
          align-items: start;
        }
        .career-otp-card {
          background: #FFFFFF;
          border-radius: 22px;
          border: 1px solid #E2E8F0;
          box-shadow: 0 20px 55px rgba(15, 23, 42, 0.06);
          padding: 36px 32px;
        }
        .career-otp-boxes {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 10px;
          max-width: 340px;
          width: 100%;
          margin: 0 auto;
        }
        .career-otp-box {
          width: 100%;
          height: 52px;
          border-radius: 12px;
          text-align: center;
          font-size: 22px;
          font-weight: 900;
          color: #0F172A;
          outline: none;
          transition: all 0.15s;
          box-sizing: border-box;
        }
        .career-stepper {
          padding: 18px 24px;
          background: #F8FAFC;
          border-bottom: 1px solid #E2E8F0;
          display: flex;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
        }
        .career-stepper-item {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .career-wizard-form {
          padding: 24px;
        }
        .career-track-card {
          max-width: 680px;
          margin: 0 auto;
          background: #FFFFFF;
          border-radius: 16px;
          padding: 28px;
          border: 1px solid #E2E8F0;
          box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05);
        }
        .career-track-form {
          display: grid;
          grid-template-columns: 1fr 1fr auto;
          gap: 10px;
          align-items: end;
        }
        @media (max-width: 900px) {
          .career-hero {
            padding: 28px 16px 68px;
          }
          .career-apply-grid {
            grid-template-columns: 1fr;
            gap: 16px;
          }
        }
        @media (max-width: 600px) {
          .career-hero {
            padding: 18px 14px 54px;
          }
          .career-hero-top {
            margin-bottom: 14px;
          }
          .career-hero-badge {
            font-size: 11px !important;
            padding: 4px 10px !important;
            margin-bottom: 10px !important;
          }
          .career-hero-title {
            font-size: 21px !important;
            line-height: 1.3 !important;
          }
          .career-hero-sub {
            font-size: 13px !important;
            line-height: 1.55 !important;
            margin: 8px 0 16px !important;
          }
          .career-metrics-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
          }
          .career-metric-card {
            padding: 10px 10px;
            border-radius: 11px;
          }
          .career-metric-card-wide {
            grid-column: 1 / -1;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
          }
          .career-metric-val {
            font-size: clamp(12.5px, 3.5vw, 15px);
            margin-top: 3px;
            white-space: nowrap;
            letter-spacing: -0.01em;
          }
          .career-main-wrap {
            margin-top: -22px;
            padding: 0 12px;
          }
          .career-tabs-wrap {
            display: grid;
            grid-template-columns: 1fr 1fr;
            width: 100%;
            margin-bottom: 16px;
          }
          .career-tab-btn {
            padding: 10px 8px;
            font-size: 12.5px;
            gap: 5px;
          }
          .career-tab-en {
            display: none;
          }
          .career-otp-card {
            padding: 22px 16px;
            border-radius: 16px;
          }
          .career-otp-boxes {
            gap: 6px;
          }
          .career-otp-box {
            height: 46px;
            font-size: 19px;
            border-radius: 10px;
          }
          .career-stepper {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 4px;
            padding: 14px 10px;
          }
          .career-stepper-item {
            flex-direction: column;
            text-align: center;
            gap: 5px;
          }
          .career-stepper-label {
            font-size: 10.5px !important;
            line-height: 1.25;
          }
          .career-wizard-form {
            padding: 16px;
          }
          .career-track-card {
            padding: 18px 16px;
          }
          .career-track-form {
            grid-template-columns: 1fr;
          }
          .career-track-submit {
            width: 100%;
            justify-content: center;
          }
        }
      `}</style>
      {/* Hero Banner */}
      <div className="career-hero">
        <div style={{ maxWidth: 1060, margin: '0 auto', position: 'relative', zIndex: 2 }}>
          <div className="career-hero-top">
            <Link to="/" style={{ color: '#A7F3D0', textDecoration: 'none', fontWeight: 700, fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
              <ArrowLeft size={14} /> হোম পেজ
            </Link>
            <Link to="/login/agent" style={{ color: '#FFFFFF', background: 'rgba(255,255,255,0.14)', padding: '6px 12px', borderRadius: 9, textDecoration: 'none', fontWeight: 700, fontSize: 12, border: '1px solid rgba(255,255,255,0.25)', whiteSpace: 'nowrap' }}>
              এজেন্ট লগইন →
            </Link>
          </div>

          <div className="career-hero-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(16, 185, 129, 0.25)', border: '1px solid rgba(167, 243, 208, 0.4)', padding: '5px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700, marginBottom: 14, color: '#FFFFFF' }}>
            <Sparkles size={13} /> DoctorBooklet Career &amp; Partner Recruitment
          </div>
          <h1 className="career-hero-title" style={{ margin: 0, fontSize: 'clamp(22px, 4vw, 38px)', fontWeight: 900, lineHeight: 1.25, color: '#FFFFFF' }}>
            ফিল্ড পার্টনার / হেলথকেয়ার রিপ্রেজেন্টেটিভ হিসেবে যোগ দিন
          </h1>
          <p className="career-hero-sub" style={{ margin: '12px 0 24px', fontSize: 15.5, color: '#E2E8F0', maxWidth: 720, lineHeight: 1.65 }}>
            নিজ জেলা ও উপজেলায় ডাক্তার এবং হাসপাতাল ডিজিটাল প্ল্যাটফর্মে যুক্ত করুন—এবং রেজিস্ট্রেশন বোনাসের পাশাপাশি প্রতিটি সাবস্ক্রিপশন প্যাকেজ ও প্রতিবার রিনিউয়ালে লাইফটাইম কমিশন উপার্জন করুন।
          </p>

          {/* Highlight Metrics */}
          <div className="career-metrics-grid">
            <div className="career-metric-card">
              <div style={{ fontSize: 11.5, color: '#A7F3D0', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                <Award size={14} style={{ flexShrink: 0 }} /> কমিশন রেট
              </div>
              <div className="career-metric-val">
                {careerInfo ? `${careerInfo.min_package_percentage}% – ${careerInfo.max_package_percentage}%` : '১০% – ২০%'}
              </div>
              <div style={{ fontSize: 11, color: '#CBD5E1', marginTop: 2 }}>পারচেজ ও রিনিউয়ালে</div>
            </div>
            <div className="career-metric-card">
              <div style={{ fontSize: 11.5, color: '#A7F3D0', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                <MapPin size={14} style={{ flexShrink: 0 }} /> কর্মএলাকা
              </div>
              <div className="career-metric-val">নিজ জেলা / উপজেলা</div>
              <div style={{ fontSize: 11, color: '#CBD5E1', marginTop: 2 }}>পার্ট-টাইম বা ফুল-টাইম</div>
            </div>
            <div className="career-metric-card career-metric-card-wide">
              <div>
                <div style={{ fontSize: 11.5, color: '#A7F3D0', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Wallet size={14} style={{ flexShrink: 0 }} /> সহজ উইথড্রয়াল
                </div>
                <div className="career-metric-val">bKash / Nagad / Bank</div>
              </div>
              <div style={{ fontSize: 11, color: '#E2E8F0', whiteSpace: 'nowrap' }}>সর্বনিম্ন ৳৫০০</div>
            </div>
          </div>
        </div>
        <HeroBottomWave fill="#F8FAFC" />
      </div>

      {/* Main Content */}
      <div className="career-main-wrap">
        {/* Mode Switch Tabs */}
        <div className="career-tabs-wrap">
          <button
            type="button"
            className="career-tab-btn"
            onClick={() => switchTab('apply')}
            style={{
              background: activeTab === 'apply' ? '#059669' : 'transparent',
              color: activeTab === 'apply' ? '#FFFFFF' : '#475569',
            }}
          >
            <Briefcase size={15} /> আবেদন ফর্ম <span className="career-tab-en">(Apply Now)</span>
          </button>
          <button
            type="button"
            className="career-tab-btn"
            onClick={() => switchTab('track')}
            style={{
              background: activeTab === 'track' ? '#0284C7' : 'transparent',
              color: activeTab === 'track' ? '#FFFFFF' : '#475569',
            }}
          >
            <Search size={15} /> স্ট্যাটাস ট্র্যাক <span className="career-tab-en">(Track)</span>
          </button>
        </div>

        {/* TAB 1: APPLICATION WIZARD */}
        {activeTab === 'apply' ? (
          submittedResult ? (
            <div style={{ background: '#FFFFFF', borderRadius: 18, padding: 36, textAlign: 'center', border: '1px solid #D1FAE5', boxShadow: '0 10px 30px rgba(5,150,105,0.08)' }}>
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#D1FAE5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                <CheckCircle2 size={36} />
              </div>
              <h2 style={{ margin: 0, fontSize: 24, fontWeight: 900, color: '#0F172A' }}>আপনার আবেদন সফলভাবে জমা হয়েছে!</h2>
              <p style={{ color: '#475569', fontSize: 14.5, maxWidth: 540, margin: '8px auto 22px' }}>
                আমাদের রিক্রুটমেন্ট টিম আপনার NID ও তথ্য যাচাই করে শীঘ্রই যোগাযোগ করবে। নিচের ট্র্যাকিং কোডটি সংরক্ষণ করে রাখুন:
              </p>

              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, background: '#F0FDF4', border: '1.5px dashed #10B981', padding: '14px 24px', borderRadius: 12, marginBottom: 24 }}>
                <span style={{ fontSize: 22, fontWeight: 900, fontFamily: 'monospace', color: '#065F46', letterSpacing: '0.04em' }}>
                  {submittedResult.application_code}
                </span>
                <button
                  type="button"
                  onClick={() => copyCode(submittedResult.application_code)}
                  style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #A7F3D0', background: '#FFFFFF', color: '#059669', fontWeight: 700, fontSize: 12, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                >
                  {copiedCode ? <Check size={14} /> : <Copy size={14} />}
                  {copiedCode ? 'কপি হয়েছে' : 'কপি করুন'}
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    setTrackCode(submittedResult.application_code)
                    setTrackPhone(form.phone)
                    switchTab('track')
                  }}
                  style={{ padding: '11px 22px', borderRadius: 10, border: 'none', background: '#0284C7', color: '#FFFFFF', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}
                >
                  এখনই স্ট্যাটাস ট্র্যাক করুন
                </button>
                <Link to="/" style={{ padding: '11px 22px', borderRadius: 10, border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0F172A', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>
                  হোম পেজে যান
                </Link>
              </div>
            </div>
          ) : (
            <div className="career-apply-grid">
              {/* Left: Mobile OTP Gate (Matches Registration OTP Page Design) -> 4-Step Wizard Card */}
              {!otpVerified ? (
                <div className="career-otp-card">
                  {/* Centered Icon + Title + 2-Step Indicator (Exact Registration Style) */}
                  <div style={{ textAlign: 'center', marginBottom: 26 }}>
                    <div style={{
                      width: 56,
                      height: 56,
                      background: 'linear-gradient(135deg, #059669, #00A88C)',
                      borderRadius: 16,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 14px',
                      color: '#FFFFFF',
                      boxShadow: '0 8px 20px rgba(5, 150, 105, 0.25)',
                    }}>
                      <ShieldCheck size={28} />
                    </div>
                    <h3 style={{ fontSize: 21, fontWeight: 800, color: '#1A1D2E', margin: '0 0 6px' }}>
                      {!otpSent ? 'মোবাইল নম্বর ভেরিফাই করুন' : '৬ সংখ্যার OTP কোড দিন'}
                    </h3>
                    <p style={{ fontSize: 13.5, color: '#6B7280', margin: 0 }}>
                      {!otpSent
                        ? 'এজেন্ট হিসেবে আবেদন শুরু করতে আপনার সক্রিয় মোবাইল নম্বর দিন'
                        : `${otpPhone} নম্বরে পাঠানো ৬ সংখ্যার ভেরিফিকেশন কোডটি লিখুন`}
                    </p>

                    {/* 2-Dot Step Indicator */}
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 14 }}>
                      <div style={{ width: !otpSent ? 24 : 8, height: 8, borderRadius: 999, background: '#059669', transition: 'all 0.25s' }} />
                      <div style={{ width: otpSent ? 24 : 8, height: 8, borderRadius: 999, background: otpSent ? '#059669' : '#E2E8F0', transition: 'all 0.25s' }} />
                    </div>
                  </div>

                  {otpError && (
                    <div style={{ marginBottom: 16, padding: '10px 14px', borderRadius: 10, background: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <AlertCircle size={15} style={{ flexShrink: 0 }} />
                      <span>{otpError}</span>
                    </div>
                  )}

                  {!otpSent ? (
                    <form onSubmit={handleSendOtp} style={{ maxWidth: 420, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                          <label style={{ fontSize: 13, fontWeight: 700, color: '#1E293B' }}>
                            মোবাইল নম্বর *
                          </label>
                          <span style={{ fontSize: 11.5, fontWeight: 700, color: isOtpPhoneValid ? '#059669' : '#94A3B8' }}>
                            {isOtpPhoneValid ? '✓ সঠিক নম্বর' : `${otpPhone.length}/11`}
                          </span>
                        </div>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          borderRadius: 12,
                          border: `1.5px solid ${otpPhone.length > 0 ? (isOtpPhoneValid ? '#10B981' : '#F59E0B') : '#CBD5E1'}`,
                          background: '#FFFFFF',
                          overflow: 'hidden',
                        }}>
                          <span style={{
                            padding: '0 13px',
                            height: 46,
                            display: 'inline-flex',
                            alignItems: 'center',
                            background: '#F8FAFC',
                            borderRight: '1px solid #E2E8F0',
                            fontSize: 13.5,
                            fontWeight: 700,
                            color: '#334155',
                            whiteSpace: 'nowrap',
                          }}>
                            🇧🇩 +88
                          </span>
                          <input
                            type="tel"
                            inputMode="numeric"
                            pattern="01[3-9][0-9]{8}"
                            maxLength={11}
                            required
                            value={otpPhone}
                            onChange={(e) => {
                              const digitsOnly = e.target.value.replace(/[^0-9]/g, '').slice(0, 11)
                              setOtpPhone(digitsOnly)
                              setOtpError('')
                            }}
                            placeholder="017XXXXXXXX"
                            style={{
                              flex: 1,
                              height: 46,
                              padding: '0 14px',
                              border: 'none',
                              outline: 'none',
                              fontSize: 15.5,
                              fontWeight: 700,
                              letterSpacing: '0.05em',
                              color: '#0F172A',
                              background: 'transparent',
                            }}
                          />
                        </div>
                      </div>

                      {isTurnstileEnabled() && (
                        <div style={{ width: '100%' }}>
                          <TurnstileWidget
                            resetKey={otpTurnstileKey}
                            onVerify={(token) => setOtpTurnstileToken(token)}
                            onExpire={() => setOtpTurnstileToken('')}
                          />
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={otpSending || otpCooldown > 0 || !isOtpPhoneValid || (isTurnstileEnabled() && !otpTurnstileToken)}
                        style={{
                          height: 46,
                          borderRadius: 12,
                          border: 'none',
                          background: 'linear-gradient(135deg, #059669, #00A88C)',
                          color: '#FFFFFF',
                          fontWeight: 800,
                          fontSize: 14.5,
                          opacity: (otpSending || otpCooldown > 0 || !isOtpPhoneValid || (isTurnstileEnabled() && !otpTurnstileToken)) ? 0.48 : 1,
                          cursor: (otpSending || otpCooldown > 0 || !isOtpPhoneValid || (isTurnstileEnabled() && !otpTurnstileToken))
                            ? 'not-allowed'
                            : 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 8,
                          transition: 'all 0.2s ease',
                          boxShadow: isOtpPhoneValid && (!isTurnstileEnabled() || otpTurnstileToken) ? '0 8px 20px rgba(5, 150, 105, 0.25)' : 'none',
                        }}
                      >
                        {otpSending ? <Loader2 size={16} className="animate-spin" /> : null}
                        {otpSending
                          ? 'OTP পাঠানো হচ্ছে...'
                          : otpCooldown > 0
                            ? `${otpCooldown} সেকেন্ড অপেক্ষা করুন`
                            : 'OTP পাঠান →'}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifyOtp} style={{ maxWidth: 420, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
                      {/* 6 Individual OTP Boxes (Responsive Grid — Never Overflows 360px) */}
                      <div
                        onPaste={handleOtpDigitPaste}
                        className="career-otp-boxes"
                      >
                        {otpDigits.map((digit, idx) => (
                          <input
                            key={idx}
                            ref={(el) => (otpRefs.current[idx] = el)}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={digit}
                            onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                            onKeyDown={(e) => handleOtpDigitKeyDown(idx, e)}
                            className="career-otp-box"
                            style={{
                              border: `2px solid ${digit ? '#059669' : '#CBD5E1'}`,
                              background: digit ? '#F0FDF4' : '#FFFFFF',
                            }}
                          />
                        ))}
                      </div>

                      {/* Clean Expiry Pill + Change Number */}
                      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, flexWrap: 'wrap', fontSize: 12.5 }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '4px 11px',
                          borderRadius: 999,
                          background: otpExpirySeconds > 0 ? '#F0FDF4' : '#FEF2F2',
                          color: otpExpirySeconds > 0 ? '#047857' : '#DC2626',
                          fontWeight: 700,
                        }}>
                          <Clock size={13} />
                          {otpExpirySeconds > 0 ? `মেয়াদ: ${formatMmSs(otpExpirySeconds)}` : 'কোডের মেয়াদ শেষ'}
                        </span>
                        <button
                          type="button"
                          onClick={() => { setOtpSent(false); setOtpDigits(['', '', '', '', '', '']); setOtpDevHint(''); setOtpError(''); setOtpTurnstileToken(''); setOtpTurnstileKey((k) => k + 1) }}
                          style={{ background: 'transparent', border: 'none', color: '#0284C7', fontWeight: 700, fontSize: 12.5, cursor: 'pointer', textDecoration: 'underline' }}
                        >
                          নম্বর পরিবর্তন করুন
                        </button>
                      </div>

                      {otpDevHint && (
                        <div style={{ padding: '7px 12px', borderRadius: 8, background: '#FEF3C7', border: '1px solid #FDE68A', fontSize: 12, color: '#92400E', textAlign: 'center' }}>
                          Local Dev OTP: <strong style={{ fontFamily: 'monospace', fontSize: 14 }}>{otpDevHint}</strong>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={otpVerifying || otpCode.length !== 6 || otpExpirySeconds === 0}
                        style={{
                          height: 46,
                          borderRadius: 12,
                          border: 'none',
                          background: 'linear-gradient(135deg, #059669, #00A88C)',
                          color: '#FFFFFF',
                          fontWeight: 800,
                          fontSize: 14.5,
                          opacity: (otpVerifying || otpCode.length !== 6 || otpExpirySeconds === 0) ? 0.48 : 1,
                          boxShadow: (!otpVerifying && otpCode.length === 6 && otpExpirySeconds > 0) ? '0 8px 20px rgba(5, 150, 105, 0.25)' : 'none',
                          cursor: (otpVerifying || otpCode.length !== 6 || otpExpirySeconds === 0) ? 'not-allowed' : 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 7,
                          transition: 'all 0.2s ease',
                        }}
                      >
                        {otpVerifying ? <Loader2 size={15} className="animate-spin" /> : null}
                        {otpVerifying ? 'যাচাই হচ্ছে...' : 'ভেরিফাই করে এগিয়ে যান →'}
                      </button>

                      {/* Centered Resend Timer & Turnstile-Secured Resend */}
                      <div style={{ textAlign: 'center', paddingTop: 6 }}>
                        {otpCooldown > 0 ? (
                          <span style={{ fontSize: 13, color: '#64748B' }}>
                            পুনরায় OTP পাঠান <strong style={{ color: '#0F172A' }}>{otpCooldown}s</strong> পর
                          </span>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                            {isTurnstileEnabled() && (
                              <TurnstileWidget
                                resetKey={otpTurnstileKey}
                                onVerify={(token) => setOtpTurnstileToken(token)}
                                onExpire={() => setOtpTurnstileToken('')}
                              />
                            )}
                            <button
                              type="button"
                              disabled={otpSending || (isTurnstileEnabled() && !otpTurnstileToken)}
                              onClick={handleSendOtp}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: (otpSending || (isTurnstileEnabled() && !otpTurnstileToken)) ? '#94A3B8' : '#059669',
                                fontWeight: 800,
                                fontSize: 13.5,
                                cursor: (otpSending || (isTurnstileEnabled() && !otpTurnstileToken)) ? 'not-allowed' : 'pointer',
                                textDecoration: 'underline',
                              }}
                            >
                              {otpSending ? 'পাঠানো হচ্ছে...' : 'পুনরায় OTP পাঠান'}
                            </button>
                          </div>
                        )}
                      </div>
                    </form>
                  )}
                </div>
              ) : (
              <div style={{ background: '#FFFFFF', borderRadius: 16, border: '1px solid #E2E8F0', boxShadow: '0 4px 20px rgba(15,23,42,0.05)', overflow: 'hidden' }}>
                {/* Stepper Header */}
                <div className="career-stepper">
                  {STEP_TITLES.map((s) => {
                    const active = step === s.id
                    const done = step > s.id
                    return (
                      <div key={s.id} className="career-stepper-item" style={{ opacity: active || done ? 1 : 0.55 }}>
                        <div style={{
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          background: done ? '#059669' : (active ? '#0284C7' : '#E2E8F0'),
                          color: done || active ? '#FFFFFF' : '#64748B',
                          fontWeight: 800,
                          fontSize: 12.5,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}>
                          {done ? <Check size={14} /> : s.id}
                        </div>
                        <span className="career-stepper-label" style={{ fontSize: 12.5, fontWeight: active ? 800 : 600, color: active ? '#0F172A' : '#475569' }}>
                          {s.label}
                        </span>
                      </div>
                    )
                  })}
                </div>

                <form onSubmit={handleSubmit} className="career-wizard-form">
                  {/* STEP 1 */}
                  {step === 1 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0F172A' }}>ধাপ ১: ব্যক্তিগত তথ্য</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                        <div>
                          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>পূর্ণ নাম *</label>
                          <input type="text" required value={form.full_name} onChange={(e) => setField('full_name', e.target.value)} placeholder="আপনার পূর্ণ নাম (NID অনুযায়ী)" style={inputStyle} />
                        </div>
                        <div>
                          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
                            <span>মোবাইল নম্বর *</span>
                            <span style={{ fontSize: 11, color: '#059669', background: '#ECFDF5', padding: '1px 7px', borderRadius: 999, border: '1px solid #A7F3D0' }}>
                              ✓ OTP ভেরিফাইড
                            </span>
                          </label>
                          <input
                            type="tel"
                            required
                            readOnly
                            value={form.phone}
                            style={{ ...inputStyle, background: '#F1F5F9', color: '#334155', fontWeight: 700, cursor: 'not-allowed' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>ইমেইল *</label>
                          <input type="email" required value={form.email} onChange={(e) => setField('email', e.target.value)} placeholder="example@gmail.com" style={inputStyle} />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>শিক্ষাগত যোগ্যতা</label>
                          <input type="text" value={form.education} onChange={(e) => setField('education', e.target.value)} placeholder="যেমন: HSC / Honours / BSc" style={inputStyle} />
                        </div>
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>বর্তমান ঠিকানা</label>
                        <input type="text" value={form.address} onChange={(e) => setField('address', e.target.value)} placeholder="বাসা/রোড, এলাকা" style={inputStyle} />
                      </div>
                    </div>
                  )}

                  {/* STEP 2 */}
                  {step === 2 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0F172A' }}>ধাপ ২: কর্মএলাকা ও কাজের অভিজ্ঞতা</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
                        <div>
                          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>বিভাগ *</label>
                          <select value={form.division_id} onChange={(e) => { setField('division_id', e.target.value); setField('district_id', ''); setField('upazila_id', '') }} style={inputStyle}>
                            <option value="">বিভাগ নির্বাচন করুন</option>
                            {divisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                          </select>
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>জেলা *</label>
                          <select value={form.district_id} onChange={(e) => { setField('district_id', e.target.value); setField('upazila_id', '') }} style={inputStyle} disabled={!form.division_id}>
                            <option value="">জেলা নির্বাচন করুন</option>
                            {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                          </select>
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>উপজেলা / থানা</label>
                          <select value={form.upazila_id} onChange={(e) => setField('upazila_id', e.target.value)} style={inputStyle} disabled={!form.district_id}>
                            <option value="">উপজেলা নির্বাচন করুন</option>
                            {upazilas.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                          </select>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                        <div>
                          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>ফিল্ড/সেলস অভিজ্ঞতা (বছর)</label>
                          <input type="number" min="0" max="40" value={form.experience_years} onChange={(e) => setField('experience_years', e.target.value)} style={inputStyle} />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>বর্তমান পেশা</label>
                          <input type="text" value={form.current_occupation} onChange={(e) => setField('current_occupation', e.target.value)} placeholder="যেমন: MR / Student / Marketing" style={inputStyle} />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>রেফারেল এজেন্ট কোড (যদি থাকে)</label>
                          <input type="text" value={form.referral_agent_code} onChange={(e) => setField('referral_agent_code', e.target.value)} placeholder="AGT-XXXXXX" style={inputStyle} />
                        </div>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>সংক্ষিপ্ত পরিচিতি / কভার নোট</label>
                        <textarea rows={3} value={form.cover_note} onChange={(e) => setField('cover_note', e.target.value)} placeholder="আপনি কেন এই পদে কাজ করতে আগ্রহী এবং আপনার এলাকার ডাক্তার/হাসপাতালের সাথে কাজের অভিজ্ঞতা লিখুন..." style={{ ...inputStyle, height: 'auto', padding: '10px 12px' }} />
                      </div>
                    </div>
                  )}

                  {/* STEP 3 */}
                  {step === 3 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0F172A' }}>ধাপ ৩: KYC ও ডকুমেন্ট আপলোড (সুরক্ষিত প্রাইভেট স্টোরেজ)</h3>
                      <div>
                        <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>জাতীয় পরিচয়পত্র (NID) নম্বর *</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={17}
                          required
                          value={form.nid_number}
                          onChange={(e) => setField('nid_number', e.target.value.replace(/[^0-9]/g, '').slice(0, 17))}
                          placeholder="১০, ১৩ বা ১৭ সংখ্যার NID নম্বর"
                          style={inputStyle}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                        {[
                          { key: 'nid_front', label: 'NID সামনের ছবি *', accept: 'image/jpeg,image/png,image/webp' },
                          { key: 'nid_back', label: 'NID পিছনের ছবি *', accept: 'image/jpeg,image/png,image/webp' },
                          { key: 'photo', label: 'পাসপোর্ট সাইজ ছবি (ঐচ্ছিক)', accept: 'image/jpeg,image/png,image/webp' },
                          { key: 'cv', label: 'সিভি / বায়োডাটা PDF (ঐচ্ছিক)', accept: 'application/pdf' },
                        ].map((f) => (
                          <label key={f.key} style={{ display: 'block', padding: 14, borderRadius: 12, border: files[f.key] ? '1.5px solid #10B981' : '1.5px dashed #CBD5E1', background: files[f.key] ? '#F0FDF4' : '#F8FAFC', cursor: 'pointer' }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>{f.label}</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: files[f.key] ? '#059669' : '#64748B' }}>
                              {f.key === 'cv' ? <FileText size={16} /> : <Upload size={16} />}
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {files[f.key] ? files[f.key].name : 'ফাইল নির্বাচন করুন (সর্বোচ্চ 5MB)'}
                              </span>
                            </div>
                            <input type="file" accept={f.accept} onChange={(e) => handleFileChange(f.key, e.target.files?.[0])} style={{ display: 'none' }} />
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* STEP 4 */}
                  {step === 4 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0F172A' }}>ধাপ ৪: পে-আউট তথ্য ও চূড়ান্ত সাবমিশন</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                        <div>
                          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>পছন্দের পে-আউট মাধ্যম</label>
                          <select value={form.payout_method} onChange={(e) => setField('payout_method', e.target.value)} style={inputStyle}>
                            <option value="bkash">bKash</option>
                            <option value="nagad">Nagad</option>
                            <option value="rocket">Rocket</option>
                            <option value="bank">Bank Account</option>
                          </select>
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>পে-আউট একাউন্ট / মোবাইল নম্বর</label>
                          <input type="text" value={form.payout_account_number} onChange={(e) => setField('payout_account_number', e.target.value)} placeholder="017XXXXXXXX বা ব্যাংক একাউন্ট" style={inputStyle} />
                        </div>
                      </div>

                      <div style={{ padding: 14, borderRadius: 12, background: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: 12.8, color: '#334155', lineHeight: 1.6 }}>
                        <strong>আবেদনের সারসংক্ষেপ:</strong> {form.full_name} • {form.phone} • {form.email} • NID: {form.nid_number}
                      </div>

                      <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13, color: '#334155', cursor: 'pointer' }}>
                        <input type="checkbox" checked={form.agree_terms} onChange={(e) => setField('agree_terms', e.target.checked)} style={{ marginTop: 3, width: 16, height: 16, accentColor: '#059669' }} />
                        <span>আমি নিশ্চিত করছি যে প্রদত্ত সকল ব্যক্তিগত তথ্য ও NID ডকুমেন্ট সঠিক এবং DoctorBooklet-এর ফিল্ড পার্টনার নীতিমালা মেনে চলতে সম্মত আছি।</span>
                      </label>

                      {isTurnstileEnabled() && (
                        <div>
                          <TurnstileWidget
                            resetKey={turnstileResetKey}
                            onVerify={(token) => setTurnstileToken(token)}
                            onExpire={() => setTurnstileToken('')}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Footer Controls */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24, paddingTop: 16, borderTop: '1px solid #F1F5F9' }}>
                    {step > 1 ? (
                      <button type="button" onClick={() => setStep((s) => s - 1)} style={{ padding: '10px 18px', borderRadius: 10, border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#334155', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <ArrowLeft size={15} /> পূর্ববর্তী
                      </button>
                    ) : <div />}

                    {step < 4 ? (
                      <button
                        key="btn-next-step"
                        type="button"
                        onClick={handleNext}
                        style={{ padding: '10px 22px', borderRadius: 10, border: 'none', background: '#0284C7', color: '#FFFFFF', fontWeight: 800, fontSize: 13.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      >
                        পরবর্তী ধাপ <ArrowRight size={15} />
                      </button>
                    ) : (() => {
                      const canSubmit = !submitting && form.agree_terms && (!isTurnstileEnabled() || Boolean(turnstileToken))
                      return (
                        <button
                          key="btn-final-submit"
                          type="submit"
                          disabled={!canSubmit}
                          style={{
                            padding: '11px 24px',
                            borderRadius: 10,
                            border: 'none',
                            background: 'linear-gradient(135deg, #059669, #047857)',
                            color: '#FFFFFF',
                            fontWeight: 800,
                            fontSize: 14,
                            opacity: canSubmit ? 1 : 0.48,
                            boxShadow: canSubmit ? '0 6px 16px rgba(5, 150, 105, 0.25)' : 'none',
                            cursor: canSubmit ? 'pointer' : 'not-allowed',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 8,
                            transition: 'all 0.2s ease',
                          }}
                        >
                          {submitting ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                          {submitting ? 'সাবমিট হচ্ছে...' : 'আবেদন জমা দিন'}
                        </button>
                      )
                    })()}
                  </div>
                </form>
              </div>
              )}

              {/* Right Sidebar: Job Description & Requirements */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ background: '#FFFFFF', borderRadius: 16, padding: 20, border: '1px solid #E2E8F0' }}>
                  <h4 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Users size={17} color="#059669" /> মূল দায়িত্বসমূহ
                  </h4>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: '#475569', lineHeight: 1.7 }}>
                    <li>নিজ এলাকার ডাক্তার ও চেম্বার ভিজিট করে প্রোফাইল অনবোর্ড করা।</li>
                    <li>বেসরকারি হাসপাতাল ও ডায়াগনস্টিক সেন্টার নিবন্ধন করানো।</li>
                    <li>প্যাকেজ ব্যবহারে ডাক্তারদের প্রাথমিক সহায়তা দেওয়া।</li>
                  </ul>
                </div>

                <div style={{ background: '#FFFFFF', borderRadius: 16, padding: 20, border: '1px solid #E2E8F0' }}>
                  <h4 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 7 }}>
                    <ShieldCheck size={17} color="#0284C7" /> প্রয়োজনীয় যোগ্যতা
                  </h4>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: '#475569', lineHeight: 1.7 }}>
                    <li>বৈধ জাতীয় পরিচয়পত্র (NID) ও সক্রিয় মোবাইল নম্বর।</li>
                    <li>স্মার্টফোন ও ইন্টারনেট ব্যবহারে দক্ষতা।</li>
                    <li>ফার্মা/মেডিকেল রিপ্রেজেন্টেটিভ (MR) অভিজ্ঞতা অগ্রাধিকার পাবে।</li>
                  </ul>
                </div>
              </div>
            </div>
          )
        ) : (
          /* TAB 2: LIVE APPLICATION STATUS TRACKER */
          <div className="career-track-card">
            <h3 style={{ margin: '0 0 6px', fontSize: 19, fontWeight: 800, color: '#0F172A' }}>আবেদনের লাইভ অবস্থা ট্র্যাক করুন</h3>
            <p style={{ margin: '0 0 20px', fontSize: 13.5, color: '#64748B' }}>
              নিরাপত্তার স্বার্থে আপনার <strong>Application Code</strong> এবং আবেদনে ব্যবহৃত <strong>মোবাইল নম্বর</strong> উভয়ই দিন।
            </p>

            <form onSubmit={handleTrack} className="career-track-form">
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 5 }}>ট্র্যাকিং কোড</label>
                <input type="text" value={trackCode} onChange={(e) => setTrackCode(e.target.value)} placeholder="APP-AGT-2026-XXXXX" style={inputStyle} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 5 }}>মোবাইল নম্বর</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={11}
                  value={trackPhone}
                  onChange={(e) => setTrackPhone(e.target.value.replace(/[^0-9]/g, '').slice(0, 11))}
                  placeholder="017XXXXXXXX"
                  style={inputStyle}
                />
              </div>
              <button type="submit" disabled={tracking} className="career-track-submit" style={{ height: 42, padding: '0 18px', borderRadius: 10, border: 'none', background: '#0284C7', color: '#FFFFFF', fontWeight: 800, fontSize: 13.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {tracking ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />} খুঁজুন
              </button>
            </form>

            {trackError && (
              <div style={{ marginTop: 16, padding: 12, borderRadius: 10, background: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertCircle size={16} /> {trackError}
              </div>
            )}

            {trackResult && (() => {
              const meta = STATUS_META[trackResult.status] || STATUS_META.submitted
              return (
                <div style={{ marginTop: 22, padding: 20, borderRadius: 14, background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
                    <div>
                      <div style={{ fontSize: 17, fontWeight: 900, color: '#0F172A' }}>{trackResult.full_name}</div>
                      <div style={{ fontSize: 12.5, color: '#64748B', fontFamily: 'monospace' }}>{trackResult.application_code}</div>
                    </div>
                    <span style={{ padding: '6px 14px', borderRadius: 999, background: meta.bg, color: meta.color, fontWeight: 800, fontSize: 12.5 }}>
                      {meta.label}
                    </span>
                  </div>

                  {/* Pipeline Progress */}
                  {trackResult.status !== 'rejected' ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 16 }}>
                      {['জমা হয়েছে', 'যাচাই চলছে', 'শর্টলিস্টেড', 'অনুমোদিত'].map((lbl, idx) => {
                        const reached = meta.step >= idx + 1
                        return (
                          <div key={lbl} style={{ textAlign: 'center' }}>
                            <div style={{ height: 6, borderRadius: 999, background: reached ? '#059669' : '#E2E8F0', marginBottom: 6 }} />
                            <div style={{ fontSize: 11.5, fontWeight: reached ? 800 : 600, color: reached ? '#065F46' : '#94A3B8' }}>{lbl}</div>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div style={{ padding: 12, borderRadius: 10, background: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', fontSize: 13, marginBottom: 12, display: 'flex', gap: 8 }}>
                      <XCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                      <div><strong>প্রত্যাখ্যানের কারণ:</strong> {trackResult.rejection_reason || 'বর্তমান নিয়োগ শর্তাবলির সাথে মিলেনি।'}</div>
                    </div>
                  )}

                  {trackResult.status === 'approved' && (
                    <div style={{ padding: 14, borderRadius: 10, background: '#ECFDF5', border: '1px solid #A7F3D0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                      <div style={{ fontSize: 13, color: '#065F46' }}>
                        অভিনন্দন! আপনার এজেন্ট কোড: <strong>{trackResult.agent_code}</strong>
                      </div>
                      <Link to="/login/agent" style={{ padding: '8px 14px', borderRadius: 8, background: '#059669', color: '#FFFFFF', fontWeight: 800, fontSize: 12.5, textDecoration: 'none' }}>
                        এজেন্ট পোর্টালে লগইন করুন →
                      </Link>
                    </div>
                  )}
                </div>
              )
            })()}
          </div>
        )}
      </div>
    </div>
  )
}

const inputStyle = {
  width: '100%',
  height: 42,
  padding: '0 12px',
  borderRadius: 10,
  border: '1.5px solid #CBD5E1',
  background: '#FFFFFF',
  color: '#0F172A',
  fontSize: 13.5,
  outline: 'none',
  boxSizing: 'border-box',
}
