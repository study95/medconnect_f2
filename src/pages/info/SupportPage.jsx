import React, { useState, useEffect, useMemo } from 'react'
import { Container, Row, Col, Modal } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { getContent } from '../../utils/contentService'
import axiosInstance from '../../api/axiosInstance'
import { 
  Phone, Mail, HelpCircle, MessageSquare, Clock, ShieldCheck, 
  ChevronDown, ChevronUp, ArrowRight, LifeBuoy, Sparkles,
  CheckCircle2, AlertTriangle, AlertCircle, Send, RefreshCw, ThumbsUp, ThumbsDown,
  Ticket, FileText, Headphones, PhoneCall, Copy, Search, X, Plus, Minus,
  Layers, Calendar, CreditCard, UserCheck, Stethoscope, Lock
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import BreadcrumbHUD from '../../components/common/BreadcrumbHUD'
import TurnstileWidget, { isTurnstileEnabled } from '../../components/common/TurnstileWidget'

export default function SupportPage() {
  const navigate = useNavigate()
  const { isLoggedIn, user } = useAuth()
  const [cms, setCms] = useState(getContent())

  const normalizeBdPhone = (raw) => {
    if (!raw) return ''
    const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']
    const en = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
    let str = String(raw)
    bn.forEach((b, i) => { str = str.replaceAll(b, en[i]) })
    const digits = str.replace(/[^\d]/g, '')
    return (digits.startsWith('8801') && digits.length === 13) ? digits.slice(2) : digits
  }

  const lockedName = isLoggedIn && user?.name?.trim() ? user.name.trim() : ''
  const rawUserPhone = isLoggedIn ? normalizeBdPhone(user?.phone || user?.mobile || '') : ''
  const validUserPhone = /^01[3-9]\d{8}$/.test(rawUserPhone) ? rawUserPhone : ''
  const rawUserEmail = isLoggedIn && user?.email?.trim() ? user.email.trim() : ''
  const validUserEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawUserEmail) ? rawUserEmail : ''
  const lockedContact = validUserPhone || validUserEmail

  const isNameLocked = Boolean(lockedName)
  const isContactLocked = Boolean(lockedContact)
  const wasLoggedInRef = React.useRef(isLoggedIn)

  useEffect(() => {
    const handleUpdate = () => setCms(getContent())
    window.addEventListener('cms-updated', handleUpdate)
    return () => window.removeEventListener('cms-updated', handleUpdate)
  }, [])

  const site = cms.site || {}
  const support = cms.support || {}
  const faqData = cms.faq || {}

  // Active state tabs: 'faq' | 'ticket' | 'status'
  const [activeMainTab, setActiveMainTab] = useState('faq')
  const [activeCategory, setActiveCategory] = useState('all')
  const [openFaqId, setOpenFaqId] = useState(1)
  const [votedFaqs, setVotedFaqs] = useState({})
  const [copiedText, setCopiedText] = useState(null)

  // Ticket Submission Form State
  const [ticketForm, setTicketForm] = useState({
    name: lockedName,
    contact: lockedContact,
    category: 'অ্যাপয়েন্টমেন্ট সমস্যা',
    priority: 'সাধারণ',
    subject: '',
    message: ''
  })

  // Auto-fill and lock verified account details when authenticated user is available
  useEffect(() => {
    if (isLoggedIn) {
      setTicketForm(prev => ({
        ...prev,
        name: lockedName || prev.name,
        contact: lockedContact || prev.contact,
      }))
      setTicketFieldErrors(prev => {
        if (!prev.name && !prev.contact) return prev
        const next = { ...prev }
        if (lockedName) delete next.name
        if (lockedContact) delete next.contact
        return next
      })
      if (lockedContact) {
        setContactIsUnregistered(false)
      }
    } else if (wasLoggedInRef.current) {
      setTicketForm(prev => ({
        ...prev,
        name: '',
        contact: '',
      }))
    }
    wasLoggedInRef.current = isLoggedIn
  }, [isLoggedIn, lockedName, lockedContact])
  const [ticketSubmitting, setTicketSubmitting] = useState(false)
  const [submittedTicket, setSubmittedTicket] = useState(null)
  const [autoDismissSeconds, setAutoDismissSeconds] = useState(120)
  const [ticketFieldErrors, setTicketFieldErrors] = useState({})
  const [ticketGeneralError, setTicketGeneralError] = useState('')
  const [contactIsUnregistered, setContactIsUnregistered] = useState(false)
  const [contactSuccess, setContactSuccess] = useState('')
  const [contactChecking, setContactChecking] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState('')
  const [turnstileResetKey, setTurnstileResetKey] = useState(0)

  // Ticket Status Search State
  const [statusSearchId, setStatusSearchId] = useState('')
  const [searchedTicketResult, setSearchedTicketResult] = useState(null)
  const [statusError, setStatusError] = useState('')

  // Callback Modal State
  const [showCallbackModal, setShowCallbackModal] = useState(false)
  const [callbackPhone, setCallbackPhone] = useState('')
  const [callbackTime, setCallbackTime] = useState('এখনই (Next 15 min)')
  const [callbackSubmitting, setCallbackSubmitting] = useState(false)

  // Categories with User-Friendly Names & Lucide Icons
  const categories = [
    { id: 'all', label: 'সকল প্রশ্ন', icon: Layers },
    { id: 'appointment', label: 'ডাক্তার বুকিং', icon: Calendar },
    { id: 'payment', label: 'পেমেন্ট ও রিফান্ড', icon: CreditCard },
    { id: 'account', label: 'লগইন ও একাউন্ট', icon: UserCheck },
    { id: 'services', label: 'অনলাইন সেবা ও প্রেসক্রিপশন', icon: Stethoscope },
  ]

  // Convert number to Bengali digits
  const toBanglaNum = (num) => {
    if (num === undefined || num === null) return '০'
    const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']
    return String(num).replace(/[0-9]/g, (d) => banglaDigits[d])
  }

  // Master FAQ items
  const rawItems = useMemo(() => {
    const defaultList = [
      { id: 1, category: 'account', q: 'Doctor Booklet-এ কীভাবে অ্যাকাউন্ট তৈরি করব?', a: 'রেজিস্টার পেজে গিয়ে রোগী বা ডাক্তার হিসেবে প্রয়োজনীয় তথ্য পূরণ করুন। মোবাইল নম্বর ও ইমেইলে প্রাপ্ত ওটিপি যাচাই করলেই অ্যাকাউন্ট সক্রিয় হবে।' },
      { id: 2, category: 'appointment', q: 'কীভাবে ডাক্তারের অ্যাপয়েন্টমেন্ট বুক করব?', a: 'ডাক্তার সার্চ বার থেকে আপনার পছন্দের ডাক্তার, বিশেষজ্ঞতা বা এলাকা বেছে নিন। খালি তারিখ ও সময় নির্বাচন করে "বুক করুন" বাটনে ক্লিক করুন।' },
      { id: 3, category: 'payment', q: 'পেমেন্ট পদ্ধতি কী কী এবং এটি কি নিরাপদ?', a: 'আমরা বিকাশ, নগদ, রকেট, ডেবিট/ক্রেডিট কার্ড এবং সরাসরি হাসপাতালে পেমেন্ট সাপোর্ট করি। আমাদের অনলাইন পেমেন্ট সিস্টেম সম্পূর্ণ SSL এনক্রিপ্টেড ও নিরাপদ।' },
      { id: 4, category: 'appointment', q: 'অ্যাপয়েন্টমেন্ট পরিবর্তন বা বাতিল কীভাবে করব?', a: 'আপনার প্রোফাইলের "আমার অ্যাপয়েন্টমেন্ট" সেকশনে গিয়ে অ্যাপয়েন্টমেন্টের ২ ঘণ্টা পূর্বে বিনামূল্যে বাতিল বা সময় পুনর্নির্ধারণ করতে পারবেন।' },
      { id: 5, category: 'account', q: 'আমার ব্যক্তিগত ও স্বাস্থ্য সম্পর্কিত তথ্য কি নিরাপদ?', a: 'হ্যাঁ, সম্পূর্ণভাবে। Doctor Booklet আন্তর্জাতিক তথ্য সুরক্ষা স্ট্যান্ডার্ড এবং এন্ড-টু-এন্ড এনক্রিপশন মেনে চলে। আপনার তথ্য কেবল অনুমোদিত চিকিৎসক দেখতে পাবেন।' },
      { id: 6, category: 'services', q: 'অনলাইন ভিডিও কনসালটেশন কীভাবে কাজ করে?', a: 'অ্যাপয়েন্টমেন্টের সময় হলে আপনার ড্যাশবোর্ড থেকে "ভিডিও কল শুরু করুন" বাটনে ক্লিক করে সরাসরি ডাক্তারের সাথে ভিডিওতে পরামর্শ নিতে পারবেন।' },
      { id: 7, category: 'payment', q: 'অ্যাপয়েন্টমেন্ট বাতিল করলে রিফান্ড কতদিনে পাওয়া যাবে?', a: 'সফলভাবে বাতিল করার পর আপনার অর্থ ৩-৫ কার্যদিবসের মধ্যে আপনার বিকাশ/নগদ/ব্যাংক অ্যাকাউন্টে স্বয়ংক্রিয়ভাবে ফেরত পাঠানো হয়।' },
      { id: 8, category: 'services', q: 'প্রেসক্রিপশন কীভাবে সংগ্রহ করব?', a: 'কনসালটেশন শেষে ডাক্তার ডিজিটাল প্রেসক্রিপশন আপলোড করলে তা আপনার প্রোফাইলের "আমার প্রেসক্রিপশন" সেকশন থেকে যেকোনো সময় ডাউনলোড বা প্রিন্ট করতে পারবেন।' },
    ]

    const cmsItems = faqData.items || []
    if (cmsItems.length === 0) return defaultList

    return cmsItems.map((item, idx) => {
      const id = item.id || idx + 1
      let cat = item.category
      if (!cat) {
        const text = (item.q + ' ' + item.a).toLowerCase()
        if (text.includes('পেমেন্ট') || text.includes('টাকা') || text.includes('বিকাশ') || text.includes('নগদ') || text.includes('রিফান্ড')) {
          cat = 'payment'
        } else if (text.includes('অ্যাপয়েন্টমেন্ট') || text.includes('বুক') || text.includes('বাতিল') || text.includes('তারিখ')) {
          cat = 'appointment'
        } else if (text.includes('অ্যাকাউন্ট') || text.includes('তথ্য') || text.includes('নিরাপদ') || text.includes('এনক্রিপশন') || text.includes('রেজিস্টার')) {
          cat = 'account'
        } else if (text.includes('ভিডিও') || text.includes('চেক-আপ') || text.includes('প্রেসক্রিপশন') || text.includes('সেবা')) {
          cat = 'services'
        } else {
          cat = 'appointment'
        }
      }
      return { ...item, id, category: cat }
    })
  }, [faqData.items])

  // Count items per category
  const categoryCounts = useMemo(() => {
    const counts = { all: rawItems.length }
    rawItems.forEach(item => {
      const cat = item.category || 'account'
      counts[cat] = (counts[cat] || 0) + 1
    })
    return counts
  }, [rawItems])

  // Filter FAQs by Category
  const filteredFaqs = useMemo(() => {
    return rawItems.filter(item => {
      return activeCategory === 'all' || item.category === activeCategory
    })
  }, [rawItems, activeCategory])

  const toggleFaq = (id) => {
    setOpenFaqId(prev => (prev === id ? null : id))
  }

  const handleVote = (id, type) => {
    setVotedFaqs(prev => ({ ...prev, [id]: type }))
  }

  const handleCopy = (text, field) => {
    navigator.clipboard.writeText(text)
    setCopiedText(field)
    setTimeout(() => setCopiedText(null), 2000)
  }

  // 2-Minute Auto-Dismiss Timer for Submitted Ticket Success Message
  useEffect(() => {
    if (!submittedTicket) return
    const interval = setInterval(() => {
      setAutoDismissSeconds(prev => {
        if (prev <= 1) {
          setSubmittedTicket(null)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [submittedTicket])

  // Live check if mobile number or email is registered
  const checkContactRegistration = async (contact) => {
    if (!contact || contact.trim().length < 5) {
      setContactWarning('')
      setContactSuccess('')
      return
    }
    setContactChecking(true)
    try {
      const res = await axiosInstance.post('/services/check-contact', { contact: contact.trim() })
      if (res.data?.registered) {
        setContactWarning('')
        setContactSuccess(`নিবন্ধিত অ্যাকাউন্ট: ${res.data.name || 'সক্রিয় ব্যবহারকারী'}`)
      } else {
        setContactSuccess('')
        setContactWarning(res.data?.message || 'এই মোবাইল নম্বর বা ইমেইলটি সিস্টেমে নিবন্ধিত নেই।')
      }
    } catch {
      // Don't interrupt offline typing
    } finally {
      setContactChecking(false)
    }
  }

  // Handle Ticket Submission — validates registered contact and creates unique TID- ticket
  const handleTicketSubmit = async (e) => {
    e.preventDefault()

    const name = isNameLocked ? lockedName : ticketForm.name.trim()
    const contact = isContactLocked ? lockedContact : ticketForm.contact.trim()
    const subject = ticketForm.subject.trim()
    const message = ticketForm.message.trim()

    const errs = {}

    if (!name) {
      errs.name = 'আপনার পুরো নাম লিখুন।'
    } else if (!isNameLocked && name.length < 3) {
      errs.name = 'আপনার পুরো নাম কমপক্ষে ৩ অক্ষরের হতে হবে।'
    } else if (name.length > 100) {
      errs.name = 'আপনার পুরো নাম সর্বোচ্চ ১০০ অক্ষরের মধ্যে রাখুন।'
    }

    if (!contact) {
      errs.contact = 'মোবাইল নম্বর অথবা ইমেইল ঠিকানা প্রদান করুন।'
    } else {
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)
      const cleanPhone = normalizeBdPhone(contact)
      const isPhone = /^01[3-9]\d{8}$/.test(cleanPhone)

      if (!isEmail && !isPhone) {
        errs.contact = 'অনুগ্রহ করে সঠিক ১১ ডিজিটের মোবাইল নম্বর (যেমন: 017XXXXXXXX) অথবা বৈধ ইমেইল ঠিকানা প্রদান করুন।'
      }
    }

    if (!subject) {
      errs.subject = 'অভিযোগ বা বিষয়ের শিরোনাম লিখুন।'
    } else if (subject.length < 5) {
      errs.subject = 'বিষয়ের শিরোনাম কমপক্ষে ৫ অক্ষরের হতে হবে।'
    } else if (subject.length > 200) {
      errs.subject = 'বিষয়ের শিরোনাম সর্বোচ্চ ২০০ অক্ষরের মধ্যে রাখুন।'
    }

    if (!message) {
      errs.message = 'সমস্যার বিস্তারিত বিবরণ লিখুন।'
    } else if (message.length < 15) {
      errs.message = 'সমস্যার বিস্তারিত বিবরণ অত্যন্ত সংক্ষিপ্ত। অনুগ্রহ করে অন্তত ১৫ অক্ষরে বিস্তারিত লিখুন।'
    } else if (message.length > 1000) {
      errs.message = 'সমস্যার বিস্তারিত বিবরণ সর্বোচ্চ ১০০০ অক্ষরের মধ্যে সীমাবদ্ধ রাখুন।'
    }

    if (Object.keys(errs).length > 0) {
      setTicketFieldErrors(errs)
      setTicketGeneralError('')
      setContactIsUnregistered(false)
      const firstField = ['name', 'contact', 'subject', 'message'].find(f => errs[f])
      if (firstField) {
        const el = document.getElementById(`ticket-${firstField}-input`)
        if (el) {
          el.focus()
          el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }
      return
    }

    setTicketFieldErrors({})
    setTicketGeneralError('')
    setContactIsUnregistered(false)
    setTicketSubmitting(true)

    try {
      const cleanPhone = normalizeBdPhone(contact)
      const isPhone = /^01[3-9]\d{8}$/.test(cleanPhone)

      const payload = {
        name,
        contact: isPhone ? cleanPhone : contact,
        category: ticketForm.category,
        priority: ticketForm.priority,
        subject,
        message,
        ...(turnstileToken ? { cf_turnstile_response: turnstileToken } : {}),
      }
      
      const res = await axiosInstance.post('/services', payload, {
        skipGlobalToast: true,
      })
      setTurnstileToken('')
      setTurnstileResetKey(k => k + 1)
      const ticketId = res.data?.ticket_number || ('TID-' + Math.floor(100000 + Math.random() * 900000))
      
      const newTicket = {
        id: ticketId,
        ...ticketForm,
        name,
        contact: isPhone ? cleanPhone : contact,
        status: 'অপেক্ষমাণ (Pending)',
        date: new Date().toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' }),
        estimatedTime: cms.support_ticket?.response_estimate || '২ ঘণ্টা'
      }
      
      setSubmittedTicket(newTicket)
      setAutoDismissSeconds(120) // Reset 2 minutes countdown
      setTicketForm({ name: lockedName, contact: lockedContact, category: 'অ্যাপয়েন্টমেন্ট সমস্যা', priority: 'সাধারণ', subject: '', message: '' })
      setTicketFieldErrors({})
      setTicketGeneralError('')
      setContactIsUnregistered(false)
      setContactSuccess('')
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'টিকিট সাবমিট করা সম্ভব হয়নি।'
      const isUnreg = err.response?.data?.is_registered === false && !err.response?.data?.invalid_format

      if (isUnreg) {
        setTicketFieldErrors({ contact: errorMsg })
        setContactIsUnregistered(true)
        const el = document.getElementById('ticket-contact-input')
        if (el) {
          el.focus()
          el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      } else if (err.response?.data?.invalid_format) {
        setTicketFieldErrors({ contact: errorMsg })
        setContactIsUnregistered(false)
        const el = document.getElementById('ticket-contact-input')
        if (el) {
          el.focus()
          el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      } else {
        setTicketGeneralError(errorMsg)
        setTimeout(() => {
          const errEl = document.getElementById('ticket-general-error-banner')
          if (errEl) errEl.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }, 100)
      }
    } finally {
      setTicketSubmitting(false)
    }
  }

  // Handle Ticket Search — live API lookup with TID- support
  const handleSearchTicket = async (e) => {
    e.preventDefault()
    setStatusError('')
    if (!statusSearchId.trim()) return
    const cleanId = statusSearchId.trim().toUpperCase()

    if (submittedTicket && submittedTicket.id.toUpperCase() === cleanId) {
      setSearchedTicketResult(submittedTicket)
      return
    }

    try {
      const res = await axiosInstance.get(`/services/track/${cleanId}`, {
        skipGlobalToast: true,
      })
      if (res.data) {
        const d = res.data
        const statusMap = {
          pending: 'অপেক্ষমাণ (Pending)',
          processing: 'প্রক্রিয়াধীন (In Progress)',
          resolved: 'সমাধান সম্পন্ন (Resolved)',
          closed: 'বন্ধ (Closed)'
        }
        setSearchedTicketResult({
          id: d.ticket_number || cleanId,
          subject: d.subject,
          category: d.category || 'সাধারণ',
          priority: d.priority || 'সাধারণ',
          status: statusMap[d.status] || d.status,
          date: d.submitted_at ? new Date(d.submitted_at).toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' }) : '—',
          estimatedTime: d.status === 'resolved' ? 'সম্পন্ন' : (cms.support_ticket?.response_estimate || '২ ঘণ্টা'),
          note: d.admin_note || 'আপনার টিকিটটি আমাদের কাস্টমার সাপোর্ট টিমের নিকট পর্যালোচনায় রয়েছে।'
        })
        return
      }
    } catch (err) {
      setSearchedTicketResult(null)
      const msg = err.response?.data?.message || `টিকিট আইডি "${cleanId}" সিস্টেমের রেকর্ডে পাওয়া যায়নি। অনুগ্রহ করে সঠিক আইডি প্রদান করুন।`
      setStatusError(msg)
    }
  }

  // Handle Callback Form Submit
  const handleCallbackSubmit = async (e) => {
    e.preventDefault()
    if (!callbackPhone) return
    setCallbackSubmitting(true)
    await new Promise(r => setTimeout(r, 600))
    setCallbackSubmitting(false)
    setShowCallbackModal(false)
    setCallbackPhone('')
  }

  return (
    <div className="page-wrapper" style={{ background: '#F8FAFC', minHeight: '100vh', paddingBottom: 100 }}>
      {/* ── CSS FOR RESPONSIVE COMPACT MOBILE VIEW ── */}
      <style>{`
        /* Universal Hide Scrollbars for tabs and filter pills */
        .support-tabs-nav::-webkit-scrollbar,
        .support-cat-pills-row::-webkit-scrollbar {
          display: none !important;
          width: 0 !important;
          height: 0 !important;
        }

        .support-cat-pills-row {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          align-items: center;
          padding: 2px 2px 14px 2px;
          margin-bottom: 22px;
          width: 100%;
        }

        .support-cat-chip {
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .support-cat-chip:hover:not(.active) {
          background: #F8FAFC !important;
          border-color: #CBD5E1 !important;
          color: #0F172A !important;
          transform: translateY(-1px);
        }

        .support-cat-chip:active {
          transform: translateY(0);
        }

        /* ── HERO SECTION FRESH BRAND EMERALD-TEAL STYLES ── */
        .support-hero-section {
          background: linear-gradient(135deg, #009B63 0%, #059669 52%, #0D9488 100%);
          position: relative;
          overflow: hidden;
          color: #FFFFFF;
          padding: 0 0 112px;
        }

        .support-hero-wave {
          position: absolute;
          left: 0;
          right: 0;
          bottom: -1px;
          width: 100%;
          height: 66px;
          pointer-events: none;
          z-index: 1;
          line-height: 0;
        }

        .support-hero-wave svg {
          display: block;
          width: 100%;
          height: 100%;
        }

        .support-hero-grid {
          position: absolute;
          inset: 0;
          background-image: radial-gradient(rgba(255, 255, 255, 0.22) 1.25px, transparent 1.25px);
          background-size: 28px 28px;
          mask-image: radial-gradient(ellipse 82% 68% at 50% 35%, #000 35%, transparent 95%);
          -webkit-mask-image: radial-gradient(ellipse 82% 68% at 50% 35%, #000 35%, transparent 95%);
          pointer-events: none;
        }

        .support-hero-glow-1 {
          position: absolute;
          top: -120px;
          right: 6%;
          width: 480px;
          height: 480px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(167, 243, 208, 0.28) 0%, transparent 70%);
          filter: blur(50px);
          pointer-events: none;
        }

        .support-hero-glow-2 {
          position: absolute;
          top: 10%;
          left: -90px;
          width: 440px;
          height: 440px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, transparent 70%);
          filter: blur(55px);
          pointer-events: none;
        }

        .support-hero-glow-3 {
          position: absolute;
          bottom: -80px;
          left: 35%;
          width: 480px;
          height: 260px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(255, 255, 255, 0.16) 0%, transparent 70%);
          filter: blur(55px);
          pointer-events: none;
        }

        .support-hero-title {
          color: #FFFFFF !important;
          background: none !important;
          -webkit-text-fill-color: #FFFFFF !important;
          text-shadow: 0 2px 14px rgba(0, 0, 0, 0.12) !important;
        }

        .support-tab-btn:hover:not(.active) {
          background: #F1F5F9 !important;
          border-color: #CBD5E1 !important;
          color: #0F172A !important;
          transform: translateY(-1px);
        }

        .support-tab-btn:active {
          transform: scale(0.98);
        }

        @media (max-width: 768px) {
          .support-hero-section {
            padding: 0 0 52px !important;
          }
          .support-hero-badge {
            padding: 3px 12px !important;
            font-size: 11px !important;
            margin-bottom: 8px !important;
          }
          .support-hero-title {
            font-size: 20px !important;
            margin-bottom: 6px !important;
            line-height: 1.3 !important;
          }
          .support-hero-desc {
            font-size: 12px !important;
            line-height: 1.5 !important;
            max-width: 92% !important;
          }
          .support-quick-cards-container {
            margin-top: -32px !important;
            padding-left: 12px !important;
            padding-right: 12px !important;
          }
          .support-quick-card {
            padding: 9px 8px !important;
            border-radius: 13px !important;
            gap: 7px !important;
            box-shadow: 0 4px 14px rgba(0,0,0,0.05) !important;
            min-height: 56px !important;
          }
          .support-quick-card-icon {
            width: 32px !important;
            height: 32px !important;
            border-radius: 9px !important;
            flex-shrink: 0 !important;
          }
          .support-quick-card-icon svg {
            width: 15px !important;
            height: 15px !important;
          }
          .support-quick-card-label {
            font-size: 9.5px !important;
            margin-bottom: 1px !important;
            white-space: nowrap !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
          }
          .support-quick-card-value {
            font-size: 11.5px !important;
            white-space: nowrap !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
          }
          .support-tabs-container {
            margin-top: 18px !important;
          }
          .support-tabs-nav {
            display: grid !important;
            grid-template-columns: repeat(3, 1fr) !important;
            padding: 5px !important;
            border-radius: 14px !important;
            margin-bottom: 14px !important;
            gap: 6px !important;
            overflow-x: visible !important;
            background: #F8FAFC !important;
            border: 1.5px solid #E2E8F0 !important;
          }
          .support-tab-btn {
            padding: 9px 3px !important;
            font-size: 11.8px !important;
            border-radius: 10px !important;
            width: 100% !important;
            min-height: 42px !important;
            justify-content: center !important;
            gap: 5px !important;
            white-space: nowrap !important;
            letter-spacing: normal !important;
          }
          .support-tab-btn svg {
            width: 14px !important;
            height: 14px !important;
            flex-shrink: 0 !important;
          }
          .support-content-card {
            padding: 18px 14px !important;
            border-radius: 18px !important;
          }
          .support-cat-pills-row {
            flex-wrap: nowrap !important;
            overflow-x: auto !important;
            gap: 7px !important;
            padding: 2px 2px 8px 2px !important;
            margin-bottom: 16px !important;
            scrollbar-width: none !important;
            -ms-overflow-style: none !important;
            -webkit-overflow-scrolling: touch !important;
          }
          .support-cat-chip {
            padding: 6px 12px !important;
            font-size: 12.5px !important;
          }
          .support-faq-card {
            border-radius: 12px !important;
          }
          .support-faq-q-btn {
            padding: 12px 14px !important;
            gap: 10px !important;
          }
          .support-faq-q-badge {
            width: 25px !important;
            height: 25px !important;
            font-size: 12.5px !important;
          }
          .support-faq-q-text {
            font-size: 14.2px !important;
            line-height: 1.38 !important;
            font-weight: 600 !important;
          }
          .support-faq-icon {
            width: 26px !important;
            height: 26px !important;
          }
          .support-faq-icon svg {
            width: 15px !important;
            height: 15px !important;
          }
          .support-faq-answer {
            padding: 0 14px 14px 14px !important;
          }
          .support-faq-answer p {
            font-size: 13.5px !important;
            line-height: 1.55 !important;
          }
          .tracker-search-wrap {
            display: flex !important;
            gap: 8px !important;
          }
          .tracker-search-input {
            padding: 11px 14px !important;
            font-size: 13.5px !important;
          }
          .tracker-search-btn {
            padding: 11px 16px !important;
            font-size: 13.5px !important;
            white-space: nowrap !important;
          }
          .tracker-result-card {
            padding: 16px 14px !important;
            border-radius: 14px !important;
          }
          .support-info-card, .support-office-card {
            padding: 18px 16px !important;
            border-radius: 20px !important;
          }
          .support-card-header {
            margin-bottom: 14px !important;
            gap: 8px !important;
          }
          .support-channel-item {
            flex-direction: column !important;
            align-items: stretch !important;
            padding: 13px 13px !important;
            gap: 12px !important;
          }
          .support-channel-info {
            width: 100% !important;
            gap: 10px !important;
          }
          .support-channel-actions {
            width: 100% !important;
            display: flex !important;
            gap: 8px !important;
          }
          .support-channel-btn-main {
            flex: 1 !important;
            justify-content: center !important;
            padding: 10px 14px !important;
            font-size: 13px !important;
            border-radius: 10px !important;
          }
          .support-channel-btn-copy {
            padding: 10px 14px !important;
            font-size: 12.5px !important;
            border-radius: 10px !important;
          }
        }

        .support-info-card {
          background: white;
          border-radius: 24px;
          padding: 26px 24px;
          border: 1px solid #E2E8F0;
          box-shadow: 0 8px 25px rgba(0,0,0,0.03);
          height: 100%;
          display: flex;
          flex-direction: column;
          justifyContent: space-between;
        }
        .support-office-card {
          background: linear-gradient(145deg, #064E3B 0%, #022C22 100%);
          border-radius: 24px;
          padding: 26px 24px;
          border: 1px solid rgba(52, 211, 153, 0.22);
          box-shadow: 0 12px 30px rgba(2, 44, 34, 0.25);
          position: relative;
          overflow: hidden;
          height: 100%;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }
        .support-card-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 20px;
          gap: 12px;
        }
        .support-channel-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 14px 16px;
          background: #F8FAFC;
          border-radius: 16px;
          border: 1px solid #F1F5F9;
          gap: 12px;
          transition: all 0.2s ease;
        }
        .support-channel-item:hover {
          border-color: #CBD5E1;
          background: #F1F5F9;
        }
        .support-channel-info {
          display: flex;
          gap: 12px;
          align-items: center;
          min-width: 0;
          flex: 1;
        }
        .support-channel-actions {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
        }
        .support-channel-btn-main {
          padding: 8px 14px;
          border-radius: 10px;
          font-weight: 700;
          font-size: 12.5px;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          white-space: nowrap;
          transition: all 0.2s ease;
        }
        .support-channel-btn-copy {
          padding: 8px 10px;
          border-radius: 10px;
          border: 1px solid #E2E8F0;
          background: white;
          color: #475569;
          font-size: 11.5px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: all 0.2s ease;
        }
        @media (max-width: 767.98px) {
          .support-hero-section {
            padding: 16px 0 66px !important;
          }
          .support-hero-wave {
            height: 36px !important;
          }
        }
      `}</style>

      {/* ── HERO SECTION (FRESH BRAND EMERALD-TEAL LOOK) ── */}
      <section className="support-hero-section">
        {/* Subtle White Dot Texture */}
        <div className="support-hero-grid" />

        {/* Luminous Soft Ambient Orbs */}
        <div className="support-hero-glow-1" />
        <div className="support-hero-glow-2" />
        <div className="support-hero-glow-3" />

        <BreadcrumbHUD links={[{ label: 'সাপোর্ট ও সাহায্য কেন্দ্র' }]} variant="light" />

        <Container style={{ position: 'relative', zIndex: 2, marginTop: 14 }}>
          <Row className="justify-content-center text-center">
            <Col lg={8} md={10}>
              <div className="support-hero-badge" style={{ 
                background: 'rgba(255, 255, 255, 0.16)', 
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                padding: '6px 18px', 
                borderRadius: 99, 
                fontSize: 12.5, 
                fontWeight: 800,
                marginBottom: 14,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                border: '1px solid rgba(255, 255, 255, 0.32)',
                color: '#FFFFFF',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.08)'
              }}>
                <Sparkles size={14} color="#FEF08A" />
                <span>{support.badge || '২৪/৭ কাস্টমার কেয়ার ও হেল্প ডেস্ক'}</span>
              </div>

              <h1 className="support-hero-title" style={{ 
                fontSize: 'clamp(26px, 4.2vw, 46px)', 
                fontWeight: 900, 
                marginBottom: 12, 
                lineHeight: 1.25,
                letterSpacing: '-0.5px' 
              }}>
                {support.title || 'আপনার স্বাস্থ্যসেবায় সার্বক্ষণিক সহায়তা'}
              </h1>

              <p className="support-hero-desc" style={{ 
                fontSize: 'clamp(13px, 1.6vw, 16px)', 
                color: 'rgba(255, 255, 255, 0.92)', 
                lineHeight: 1.65, 
                maxWidth: 640, 
                margin: '0 auto',
                fontWeight: 500 
              }}>
                {support.subtitle || faqData.subtitle || 'Doctor Booklet অ্যাপয়েন্টমেন্ট, পেমেন্ট, ও ডিজিটাল সেবা সংক্রান্ত তথ্যের জন্য সচরাচর প্রশ্নাবলী দেখুন বা টিকিট জমা দিন।'}
              </p>
            </Col>
          </Row>
        </Container>

        {/* Soft Layered Bottom Wave Transition into #F8FAFC */}
        <div className="support-hero-wave" aria-hidden="true">
          <svg viewBox="0 0 1440 90" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M0,42 C240,86 480,4 760,44 C1020,82 1240,22 1440,48 L1440,90 L0,90 Z"
              fill="rgba(255, 255, 255, 0.22)"
            />
            <path
              d="M0,56 C300,14 580,84 900,46 C1140,18 1320,52 1440,38 L1440,90 L0,90 Z"
              fill="rgba(248, 250, 252, 0.42)"
            />
            <path
              d="M0,62 C280,92 560,26 880,62 C1120,88 1310,48 1440,60 L1440,90 L0,90 Z"
              fill="#F8FAFC"
            />
          </svg>
        </div>
      </section>

      {/* ── 2 QUICK CONTACT CHANNELS (FLOATING SYMMETRICALLY OVER HERO) ── */}
      <Container className="support-quick-cards-container" style={{ marginTop: -46, position: 'relative', zIndex: 10 }}>
        <Row className="g-2 g-md-3 justify-content-center">
          {/* Card 1: Helpline */}
          <Col md={6} sm={6} xs={6}>
            <div className="support-quick-card" style={{
              background: 'white',
              borderRadius: 18,
              padding: '18px 16px',
              border: '1px solid rgba(226, 232, 240, 0.8)',
              boxShadow: '0 10px 26px rgba(0,0,0,0.06)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              height: '100%',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.borderColor = '#00B875' }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.borderColor = 'rgba(226, 232, 240, 0.8)' }}
            >
              <div className="support-quick-card-icon" style={{ width: 44, height: 44, borderRadius: 12, background: '#F0FDF4', color: '#00B875', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '1px solid #DCFCE7' }}>
                <PhoneCall size={20} />
              </div>
              <div style={{ flexGrow: 1, minWidth: 0 }}>
                <div className="support-quick-card-label" style={{ fontSize: 11, fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 2 }}>২৪/৭ হেল্পলাইন</div>
                <a href={`tel:${site.phone || '017XXXXXXXX'}`} className="support-quick-card-value" style={{ color: '#0F172A', fontWeight: 900, fontSize: 15, textDecoration: 'none', display: 'block', lineHeight: 1.2 }}>
                  {site.phone || '017 XXXX XXXX'}
                </a>
              </div>
            </div>
          </Col>

          {/* Card 2: Create Ticket */}
          <Col md={6} sm={6} xs={6}>
            <div 
              onClick={() => setActiveMainTab('ticket')}
              className="support-quick-card"
              style={{
                background: 'white',
                borderRadius: 18,
                padding: '18px 16px',
                border: activeMainTab === 'ticket' ? '2px solid #00B875' : '1px solid rgba(226, 232, 240, 0.8)',
                boxShadow: '0 10px 26px rgba(0,0,0,0.06)',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                height: '100%',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.borderColor = '#00B875' }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'none'; if (activeMainTab !== 'ticket') e.currentTarget.style.borderColor = 'rgba(226, 232, 240, 0.8)' }}
            >
              <div className="support-quick-card-icon" style={{ width: 44, height: 44, borderRadius: 12, background: '#EFF6FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '1px solid #DBEAFE' }}>
                <Ticket size={20} />
              </div>
              <div style={{ flexGrow: 1, minWidth: 0 }}>
                <div className="support-quick-card-label" style={{ fontSize: 11, fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 2 }}>অনলাইন টিকিট</div>
                <div className="support-quick-card-value" style={{ color: '#0F172A', fontWeight: 900, fontSize: 14.5, lineHeight: 1.2 }}>
                  টিকিট তৈরি ➔
                </div>
              </div>
            </div>
          </Col>
        </Row>
      </Container>

      {/* ── MAIN CONTENT AREA (CLEAN TABS & GRID LAYOUT) ── */}
      <Container className="support-tabs-container" id="support-tabs-container" style={{ marginTop: 32 }}>
        
        {/* TAB NAVIGATION HEADER BAR (ENHANCED BUTTON FEEL & RESPONSIVE MOBILE FIT) */}
        <div className="support-tabs-nav" style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          background: '#F8FAFC',
          padding: '7px 8px',
          borderRadius: 16,
          border: '1.5px solid #E2E8F0',
          marginBottom: 24,
          boxShadow: '0 4px 14px rgba(15, 23, 42, 0.03)',
          overflowX: 'auto',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none'
        }}>
          {/* Tab 1: FAQ */}
          <button
            type="button"
            onClick={() => setActiveMainTab('faq')}
            className={`support-tab-btn ${activeMainTab === 'faq' ? 'active' : ''}`}
            style={{
              flex: 1,
              padding: '11px 16px',
              borderRadius: 12,
              border: activeMainTab === 'faq' ? '1.5px solid #009E64' : '1.5px solid #E2E8F0',
              background: activeMainTab === 'faq' ? 'linear-gradient(135deg, #00B875 0%, #009E64 100%)' : '#FFFFFF',
              color: activeMainTab === 'faq' ? '#FFFFFF' : '#334155',
              fontWeight: activeMainTab === 'faq' ? 800 : 700,
              fontSize: 14,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 7,
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              whiteSpace: 'nowrap',
              boxShadow: activeMainTab === 'faq' ? '0 4px 12px rgba(0, 184, 117, 0.32)' : '0 1px 3px rgba(15, 23, 42, 0.04)',
              fontFamily: "'Hind Siliguri', sans-serif"
            }}
          >
            <HelpCircle size={17} strokeWidth={2.2} style={{ flexShrink: 0 }} />
            <span className="d-none d-sm-inline">সচরাচর জিজ্ঞাসা</span>
            <span className="d-sm-none">FAQ</span>
          </button>

          {/* Tab 2: New Ticket */}
          <button
            type="button"
            onClick={() => setActiveMainTab('ticket')}
            className={`support-tab-btn ${activeMainTab === 'ticket' ? 'active' : ''}`}
            style={{
              flex: 1,
              padding: '11px 16px',
              borderRadius: 12,
              border: activeMainTab === 'ticket' ? '1.5px solid #009E64' : '1.5px solid #E2E8F0',
              background: activeMainTab === 'ticket' ? 'linear-gradient(135deg, #00B875 0%, #009E64 100%)' : '#FFFFFF',
              color: activeMainTab === 'ticket' ? '#FFFFFF' : '#334155',
              fontWeight: activeMainTab === 'ticket' ? 800 : 700,
              fontSize: 14,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 7,
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              whiteSpace: 'nowrap',
              boxShadow: activeMainTab === 'ticket' ? '0 4px 12px rgba(0, 184, 117, 0.32)' : '0 1px 3px rgba(15, 23, 42, 0.04)',
              fontFamily: "'Hind Siliguri', sans-serif"
            }}
          >
            <Ticket size={17} strokeWidth={2.2} style={{ flexShrink: 0 }} />
            <span className="d-none d-sm-inline">নতুন টিকিট জমা</span>
            <span className="d-sm-none">নতুন টিকিট</span>
          </button>

          {/* Tab 3: Track Ticket */}
          <button
            type="button"
            onClick={() => setActiveMainTab('status')}
            className={`support-tab-btn ${activeMainTab === 'status' ? 'active' : ''}`}
            style={{
              flex: 1,
              padding: '11px 16px',
              borderRadius: 12,
              border: activeMainTab === 'status' ? '1.5px solid #009E64' : '1.5px solid #E2E8F0',
              background: activeMainTab === 'status' ? 'linear-gradient(135deg, #00B875 0%, #009E64 100%)' : '#FFFFFF',
              color: activeMainTab === 'status' ? '#FFFFFF' : '#334155',
              fontWeight: activeMainTab === 'status' ? 800 : 700,
              fontSize: 14,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 7,
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              whiteSpace: 'nowrap',
              boxShadow: activeMainTab === 'status' ? '0 4px 12px rgba(0, 184, 117, 0.32)' : '0 1px 3px rgba(15, 23, 42, 0.04)',
              fontFamily: "'Hind Siliguri', sans-serif"
            }}
          >
            <Search size={17} strokeWidth={2.2} style={{ flexShrink: 0 }} />
            <span className="d-none d-sm-inline">টিকিট ট্র্যাক করুন</span>
            <span className="d-sm-none">টিকিট ট্র্যাক</span>
          </button>
        </div>

        {/* 1. TOP: FULL WIDTH INTERACTIVE SUPPORT SECTION (FAQ / Ticket / Track) */}
        <div style={{ marginBottom: 30 }}>
            
            {/* ── TAB 1: FAQ ACCORDION HUB ── */}
            {activeMainTab === 'faq' && (
              <div className="support-content-card" style={{
                background: 'white',
                borderRadius: 24,
                padding: '32px 28px',
                border: '1px solid #E2E8F0',
                boxShadow: '0 8px 25px rgba(0,0,0,0.03)'
              }}>
                {/* Header & Filter Row */}
                <div style={{ marginBottom: 20 }}>
                  <span style={{ background: '#F0FDF4', color: '#064E3B', fontSize: 12, fontWeight: 800, padding: '4px 14px', borderRadius: 99, display: 'inline-block', marginBottom: 8, border: '1px solid #DCFCE7' }}>
                    {faqData.badge || 'সচরাচর জিজ্ঞাসা'}
                  </span>
                  <h3 style={{ fontWeight: 900, color: '#0F172A', margin: 0, fontSize: 22, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span>{faqData.title || 'সাধারণ প্রশ্নাবলী ও সমাধান'}</span>
                  </h3>
                </div>

                {/* CATEGORY FILTER CHIPS */}
                <div className="support-cat-pills-row">
                  {categories.map(cat => {
                    const IconComponent = cat.icon
                    const isActive = activeCategory === cat.id
                    const count = categoryCounts[cat.id] ?? 0
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCategory(cat.id)}
                        className={`support-cat-chip ${isActive ? 'active' : ''}`}
                        style={{
                          background: isActive ? '#00B875' : '#FFFFFF',
                          color: isActive ? '#FFFFFF' : '#334155',
                          border: isActive ? '1.5px solid #00B875' : '1.5px solid #E2E8F0',
                          padding: '7px 15px',
                          borderRadius: 999,
                          fontSize: 13.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 7,
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                          boxShadow: isActive ? '0 3px 12px rgba(0, 184, 117, 0.25)' : '0 1px 3px rgba(0,0,0,0.03)',
                          transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                          fontFamily: "'Hind Siliguri', sans-serif"
                        }}
                      >
                        <IconComponent size={15} style={{ strokeWidth: isActive ? 2.4 : 2 }} />
                        <span>{cat.label}</span>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            minWidth: 20,
                            height: 20,
                            padding: '0 6px',
                            borderRadius: 99,
                            fontSize: 11.5,
                            fontWeight: 800,
                            background: isActive ? 'rgba(255,255,255,0.25)' : '#F1F5F9',
                            color: isActive ? '#FFFFFF' : '#64748B',
                            lineHeight: 1
                          }}
                        >
                          {toBanglaNum(count)}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* FAQ List Render (MATCHING HOMEPAGE FAQ ACCORDION STYLE) */}
                {filteredFaqs.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {filteredFaqs.map((item, index) => {
                      const id = item.id || index + 1
                      const isOpen = openFaqId === id

                      return (
                        <div
                          key={id}
                          className="support-faq-card"
                          style={{
                            borderRadius: 12,
                            border: `1px solid ${isOpen ? '#86EFAC' : '#E2E8F0'}`,
                            background: '#FFFFFF',
                            overflow: 'hidden',
                            transition: 'all 0.25s ease',
                            boxShadow: isOpen ? '0 4px 20px rgba(0, 184, 117, 0.08)' : '0 1px 3px rgba(0, 0, 0, 0.04)'
                          }}
                        >
                          {/* Question Row */}
                          <button
                            type="button"
                            onClick={() => toggleFaq(id)}
                            className="support-faq-q-btn"
                            aria-expanded={isOpen}
                            style={{
                              width: '100%',
                              padding: '16px 24px',
                              background: 'transparent',
                              border: 'none',
                              textAlign: 'left',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 12,
                              cursor: 'pointer',
                              outline: 'none'
                            }}
                          >
                            <span
                              className="support-faq-q-badge"
                              style={{
                                width: 28,
                                height: 28,
                                borderRadius: '50%',
                                background: isOpen ? '#00B875' : '#F1F5F9',
                                color: isOpen ? '#FFFFFF' : '#64748B',
                                border: isOpen ? '1px solid #00B875' : '1px solid #E2E8F0',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 13.5,
                                fontWeight: 800,
                                fontFamily: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif",
                                flexShrink: 0,
                                transition: 'all 0.25s ease'
                              }}
                            >
                              ?
                            </span>
                            <span 
                              className="support-faq-q-text"
                              style={{ 
                                fontWeight: 600, 
                                fontSize: 15.5, 
                                color: isOpen ? '#15803D' : '#1E293B', 
                                fontFamily: "'Hind Siliguri', sans-serif",
                                lineHeight: 1.4,
                                flex: 1,
                                transition: 'color 0.2s ease'
                              }}
                            >
                              {item.q}
                            </span>
                            <span
                              className="support-faq-icon"
                              style={{
                                width: 30,
                                height: 30,
                                borderRadius: '50%',
                                background: isOpen ? '#ECFDF5' : '#F8FAFC',
                                color: isOpen ? '#00B875' : '#64748B',
                                border: isOpen ? '1px solid #A7F3D0' : '1px solid #E2E8F0',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                transition: 'all 0.25s ease',
                                transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)'
                              }}
                            >
                              <ChevronDown size={17} strokeWidth={2.4} />
                            </span>
                          </button>

                          {/* Answer Row */}
                          {isOpen && (
                            <div 
                              className="support-faq-answer"
                              style={{
                                padding: '0 24px 20px',
                                background: '#FFFFFF'
                              }}
                            >
                              <div style={{ height: 1, background: '#F1F5F9', marginBottom: 12 }} />
                              <p style={{
                                margin: 0,
                                fontSize: 14,
                                color: '#475569',
                                lineHeight: 1.6,
                                fontWeight: 400,
                                fontFamily: "'Hind Siliguri', sans-serif"
                              }}>
                                {item.a}
                              </p>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px 20px', background: '#FAFAFA', borderRadius: 20, border: '1.5px dashed #CBD5E1' }}>
                    <HelpCircle size={40} color="#94A3B8" style={{ marginBottom: 10 }} />
                    <h5 style={{ fontWeight: 800, color: '#0F172A', marginBottom: 4 }}>কোনো তথ্য পাওয়া যায়নি</h5>
                    <button
                      onClick={() => setActiveCategory('all')}
                      style={{
                        background: '#00B875', color: 'white', border: 'none', borderRadius: 12, padding: '10px 20px', fontWeight: 800, fontSize: 13, cursor: 'pointer', marginTop: 12
                      }}
                    >
                      ফিল্টার রিসেট করুন
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ── TAB 2: SUPPORT TICKET SUBMISSION FORM ── */}
            {activeMainTab === 'ticket' && (
              <div className="support-content-card" style={{
                background: 'white',
                borderRadius: 24,
                padding: '36px 30px',
                border: '1px solid #E2E8F0',
                boxShadow: '0 8px 25px rgba(0,0,0,0.03)'
              }}>
                <div style={{ marginBottom: 24 }}>
                  <span style={{ background: '#F0FDF4', color: '#064E3B', fontSize: 12, fontWeight: 800, padding: '4px 14px', borderRadius: 99, display: 'inline-block', marginBottom: 8, border: '1px solid #DCFCE7' }}>
                    {cms.support_ticket?.badge || 'অনলাইন সাপোর্ট টিকিট ও অভিযোগ'}
                  </span>
                  <h3 style={{ fontWeight: 900, color: '#0F172A', fontSize: 22, margin: '0 0 6px' }}>
                    {cms.support_ticket?.title || 'নতুন সাপোর্ট টিকিট / অভিযোগ জমা দিন'}
                  </h3>
                  <p style={{ color: '#64748B', fontSize: 14, margin: 0 }}>
                    {cms.support_ticket?.subtitle || 'আপনার সমস্যার তথ্য নিচে পূরণ করুন। আমাদের কাস্টমার সাপোর্ট টিম ২ ঘণ্টার মধ্যে আপনার টিকিটের উত্তর দেবে।'}
                  </p>
                </div>

                <form onSubmit={handleTicketSubmit}>
                  <Row className="g-3">
                    <Col md={6}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 6 }}>
                        <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', margin: 0 }}>
                          আপনার নাম <span style={{ color: '#EF4444' }}>*</span>
                        </label>
                        {isNameLocked && (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 11,
                            fontWeight: 700,
                            color: '#059669',
                            background: '#ECFDF5',
                            border: '1px solid #A7F3D0',
                            padding: '1px 8px',
                            borderRadius: 99
                          }}>
                            <Lock size={11} /> অ্যাকাউন্টে যাচাইকৃত
                          </span>
                        )}
                      </div>
                      <div style={{ position: 'relative' }}>
                        <input
                          id="ticket-name-input"
                          maxLength={100}
                          readOnly={isNameLocked}
                          tabIndex={isNameLocked ? -1 : undefined}
                          aria-readonly={isNameLocked || undefined}
                          title={isNameLocked ? 'নিরাপত্তার স্বার্থে আপনার নিবন্ধিত নামটি অপরিবর্তনযোগ্য।' : undefined}
                          value={isNameLocked ? lockedName : ticketForm.name}
                          onChange={e => {
                            if (isNameLocked) return
                            setTicketForm({ ...ticketForm, name: e.target.value.slice(0, 100) })
                            if (ticketFieldErrors.name) setTicketFieldErrors(prev => ({ ...prev, name: '' }))
                          }}
                          placeholder="উদাঃ সাকিব হাসান"
                          style={{
                            width: '100%',
                            padding: isNameLocked ? '12px 40px 12px 16px' : '12px 16px',
                            borderRadius: 12,
                            border: ticketFieldErrors.name ? '1.5px solid #EF4444' : isNameLocked ? '1.5px solid #CBD5E1' : '1.5px solid #E2E8F0',
                            background: ticketFieldErrors.name ? '#FEF2F2' : isNameLocked ? '#F1F5F9' : 'white',
                            color: isNameLocked ? '#0F172A' : undefined,
                            fontWeight: isNameLocked ? 600 : undefined,
                            cursor: isNameLocked ? 'not-allowed' : undefined,
                            userSelect: isNameLocked ? 'none' : undefined,
                            outline: 'none',
                            fontSize: 14
                          }}
                        />
                        {isNameLocked && (
                          <span style={{
                            position: 'absolute',
                            right: 14,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            color: '#64748B',
                            pointerEvents: 'none',
                            display: 'flex',
                            alignItems: 'center'
                          }} aria-hidden="true">
                            <Lock size={15} />
                          </span>
                        )}
                      </div>
                      {ticketFieldErrors.name && (
                        <div style={{ color: '#DC2626', fontSize: 12.5, fontWeight: 600, marginTop: 5, display: 'flex', alignItems: 'center', gap: 5 }}>
                          <AlertCircle size={14} /> {ticketFieldErrors.name}
                        </div>
                      )}
                    </Col>

                    <Col md={6}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 6 }}>
                        <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', margin: 0 }}>
                          মোবাইল নম্বর / ইমেইল <span style={{ color: '#EF4444' }}>*</span>
                        </label>
                        {isContactLocked && (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 11,
                            fontWeight: 700,
                            color: '#059669',
                            background: '#ECFDF5',
                            border: '1px solid #A7F3D0',
                            padding: '1px 8px',
                            borderRadius: 99
                          }}>
                            <Lock size={11} /> অ্যাকাউন্টে যাচাইকৃত
                          </span>
                        )}
                      </div>
                      <div style={{ position: 'relative' }}>
                        <input
                          id="ticket-contact-input"
                          readOnly={isContactLocked}
                          tabIndex={isContactLocked ? -1 : undefined}
                          aria-readonly={isContactLocked || undefined}
                          title={isContactLocked ? 'নিরাপত্তার স্বার্থে আপনার নিবন্ধিত যোগাযোগের তথ্য অপরিবর্তনযোগ্য।' : undefined}
                          value={isContactLocked ? lockedContact : ticketForm.contact}
                          onChange={e => {
                            if (isContactLocked) return
                            setTicketForm({ ...ticketForm, contact: e.target.value })
                            if (ticketFieldErrors.contact) {
                              setTicketFieldErrors(prev => ({ ...prev, contact: '' }))
                              setContactIsUnregistered(false)
                            }
                            if (contactSuccess) setContactSuccess('')
                          }}
                          placeholder="017XXXXXXXX / email@example.com"
                          style={{
                            width: '100%',
                            padding: isContactLocked ? '12px 40px 12px 16px' : '12px 16px',
                            borderRadius: 12,
                            border: ticketFieldErrors.contact ? '1.5px solid #EF4444' : isContactLocked ? '1.5px solid #CBD5E1' : '1.5px solid #E2E8F0',
                            outline: 'none',
                            fontSize: 14,
                            background: ticketFieldErrors.contact ? '#FEF2F2' : isContactLocked ? '#F1F5F9' : 'white',
                            color: isContactLocked ? '#0F172A' : undefined,
                            fontWeight: isContactLocked ? 600 : undefined,
                            cursor: isContactLocked ? 'not-allowed' : undefined,
                            userSelect: isContactLocked ? 'none' : undefined
                          }}
                        />
                        {isContactLocked && (
                          <span style={{
                            position: 'absolute',
                            right: 14,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            color: '#64748B',
                            pointerEvents: 'none',
                            display: 'flex',
                            alignItems: 'center'
                          }} aria-hidden="true">
                            <Lock size={15} />
                          </span>
                        )}
                      </div>
                      {ticketFieldErrors.contact && (
                        <div style={{ color: '#DC2626', fontSize: 12.5, fontWeight: 600, marginTop: 6, display: 'flex', alignItems: 'flex-start', gap: 6, lineHeight: 1.4 }}>
                          <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                          <div>
                            <div>{ticketFieldErrors.contact}</div>
                            {contactIsUnregistered && (
                              <div style={{ marginTop: 4, fontSize: 12, color: '#B91C1C' }}>
                                অ্যাকাউন্ট নেই? <a href="/patient/register" style={{ color: '#00B875', fontWeight: 800, textDecoration: 'underline' }}>এখানে ক্লিক করে বিনামূল্যে অ্যাকাউন্ট তৈরি করুন</a>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </Col>

                    <Col md={6}>
                      <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 6 }}>
                        সমস্যার ক্যাটাগরি <span style={{ color: '#EF4444' }}>*</span>
                      </label>
                      <select
                        value={ticketForm.category}
                        onChange={e => setTicketForm({ ...ticketForm, category: e.target.value })}
                        style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1.5px solid #E2E8F0', outline: 'none', fontSize: 14, cursor: 'pointer', background: 'white' }}
                      >
                        {(cms.support_ticket?.categories || [
                          'অ্যাপয়েন্টমেন্ট সমস্যা',
                          'পেমেন্ট ও রিফান্ড',
                          'ভিডিও কল সমস্যা',
                          'ডাক্তার সম্পর্কিত তথ্য',
                          'অন্যান্য জিজ্ঞাসা'
                        ]).map((cat, idx) => (
                          <option key={idx} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </Col>

                    <Col md={6}>
                      <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 6 }}>
                        জরুরি মাত্রা (Priority) <span style={{ color: '#EF4444' }}>*</span>
                      </label>
                      <select
                        value={ticketForm.priority}
                        onChange={e => setTicketForm({ ...ticketForm, priority: e.target.value })}
                        style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1.5px solid #E2E8F0', outline: 'none', fontSize: 14, cursor: 'pointer', background: 'white' }}
                      >
                        <option value="সাধারণ">সাধারণ (Normal)</option>
                        <option value="জরুরী">জরুরী (High Priority)</option>
                        <option value="অত্যন্ত জরুরী">অত্যন্ত জরুরী (Critical)</option>
                      </select>
                    </Col>

                    <Col md={12}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', margin: 0 }}>
                          বিষয়ের শিরোনাম <span style={{ color: '#EF4444' }}>*</span>
                        </label>
                        <span style={{ fontSize: 11.5, fontWeight: 600, color: '#94A3B8' }}>
                          {ticketForm.subject.length}/২০০
                        </span>
                      </div>
                      <input
                        id="ticket-subject-input"
                        maxLength={200}
                        value={ticketForm.subject}
                        onChange={e => {
                          setTicketForm({ ...ticketForm, subject: e.target.value.slice(0, 200) })
                          if (ticketFieldErrors.subject) setTicketFieldErrors(prev => ({ ...prev, subject: '' }))
                        }}
                        placeholder="উদাঃ বিকাশ পেমেন্ট সম্পন্ন কিন্তু স্লট কনফার্ম হয়নি (কমপক্ষে ৫ অক্ষর)"
                        style={{
                          width: '100%',
                          padding: '12px 16px',
                          borderRadius: 12,
                          border: ticketFieldErrors.subject ? '1.5px solid #EF4444' : '1.5px solid #E2E8F0',
                          background: ticketFieldErrors.subject ? '#FEF2F2' : 'white',
                          outline: 'none',
                          fontSize: 14
                        }}
                      />
                      {ticketFieldErrors.subject && (
                        <div style={{ color: '#DC2626', fontSize: 12.5, fontWeight: 600, marginTop: 5, display: 'flex', alignItems: 'center', gap: 5 }}>
                          <AlertCircle size={14} /> {ticketFieldErrors.subject}
                        </div>
                      )}
                    </Col>

                    <Col md={12}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <label style={{ fontSize: 13, fontWeight: 700, color: '#475569', margin: 0 }}>
                          সমস্যার বিস্তারিত বিবরণ <span style={{ color: '#EF4444' }}>*</span>
                        </label>
                        <span style={{ 
                          fontSize: 12, 
                          fontWeight: 700, 
                          color: ticketForm.message.length > 0 && ticketForm.message.trim().length < 15 
                            ? '#DC2626' 
                            : (ticketForm.message.length >= 950 ? '#D97706' : '#64748B') 
                        }}>
                          {ticketForm.message.length}/১০০০ অক্ষর
                        </span>
                      </div>
                      <textarea
                        id="ticket-message-input"
                        rows={4}
                        maxLength={1000}
                        value={ticketForm.message}
                        onChange={e => {
                          setTicketForm({ ...ticketForm, message: e.target.value.slice(0, 1000) })
                          if (ticketFieldErrors.message) setTicketFieldErrors(prev => ({ ...prev, message: '' }))
                        }}
                        placeholder="আপনার সমস্যার বিস্তারিত বিবরণ লিখুন (কমপক্ষে ১৫ অক্ষর ও সর্বোচ্চ ১০০০ অক্ষর)..."
                        style={{
                          width: '100%',
                          padding: '12px 16px',
                          borderRadius: 12,
                          border: ticketFieldErrors.message ? '1.5px solid #EF4444' : '1.5px solid #E2E8F0',
                          background: ticketFieldErrors.message ? '#FEF2F2' : 'white',
                          outline: 'none',
                          fontSize: 14,
                          resize: 'vertical',
                          minHeight: 110
                        }}
                      />
                      {ticketFieldErrors.message && (
                        <div style={{ color: '#DC2626', fontSize: 12.5, fontWeight: 600, marginTop: 5, display: 'flex', alignItems: 'center', gap: 5 }}>
                          <AlertCircle size={14} /> {ticketFieldErrors.message}
                        </div>
                      )}
                    </Col>

                    {/* General / Rate-Limit Error Banner */}
                    {ticketGeneralError && (
                      <Col md={12}>
                        <div 
                          id="ticket-general-error-banner"
                          tabIndex="-1"
                          style={{ padding: '14px 18px', background: '#FEF2F2', border: '1.5px solid #FCA5A5', borderRadius: 14, color: '#991B1B', fontSize: 13.5, fontWeight: 600, display: 'flex', alignItems: 'flex-start', gap: 12, outline: 'none' }}
                        >
                          <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2, color: '#EF4444' }} />
                          <div style={{ flex: 1, lineHeight: 1.5 }}>{ticketGeneralError}</div>
                        </div>
                      </Col>
                    )}

                    <Col md={12} className="mt-3">
                      <TurnstileWidget
                        onVerify={setTurnstileToken}
                        resetKey={turnstileResetKey}
                      />
                      <button
                        type="submit"
                        disabled={ticketSubmitting || (isTurnstileEnabled() && !turnstileToken)}
                        style={{
                          background: 'linear-gradient(135deg, #064E3B, #00B875)',
                          color: 'white',
                          border: 'none',
                          borderRadius: 14,
                          padding: '14px 28px',
                          fontWeight: 800,
                          fontSize: 15,
                          cursor: 'pointer',
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 10,
                          boxShadow: '0 6px 20px rgba(0,184,117,0.25)'
                        }}
                      >
                        {ticketSubmitting ? 'যাচাই ও টিকিট জমা হচ্ছে...' : <><Ticket size={18} /> টিকিট সাবমিট করুন</>}
                      </button>
                    </Col>
                  </Row>
                </form>

                {/* Submitted Ticket Success Card with Close Icon & 2-Minute Auto Dismiss */}
                {submittedTicket && (
                  <div style={{ marginTop: 28, borderRadius: 20, overflow: 'hidden', border: '1.5px solid #22C55E', boxShadow: '0 8px 32px rgba(0,184,117,0.12)', position: 'relative' }}>
                    <div style={{ background: 'linear-gradient(135deg, #064E3B 0%, #00B875 100%)', padding: '18px 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 42, height: 42, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <CheckCircle2 size={24} color="white" />
                        </div>
                        <div>
                          <div style={{ fontWeight: 900, color: 'white', fontSize: 16, lineHeight: 1.2 }}>সফলভাবে টিকিট জমা হয়েছে!</div>
                          <div style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 3 }}>
                            ২ মিনিট পর বার্তাটি লুকানো হবে ({Math.floor(autoDismissSeconds / 60)}:{String(autoDismissSeconds % 60).padStart(2, '0')})
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => setSubmittedTicket(null)}
                        title="বন্ধ করুন"
                        style={{
                          background: 'rgba(255,255,255,0.2)',
                          border: 'none',
                          color: 'white',
                          width: 32,
                          height: 32,
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          transition: 'background 0.2s'
                        }}
                      >
                        <X size={16} />
                      </button>
                    </div>
                    <div style={{ background: '#F0FDF4', padding: '20px 22px' }}>
                      <div style={{ fontSize: 12, color: '#059669', fontWeight: 700, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>আপনার ইউনিক টিকিট নম্বর (TICKET ID)</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <div style={{ flex: 1, background: 'white', border: '2px solid #22C55E', borderRadius: 12, padding: '12px 18px', fontFamily: 'monospace', fontSize: 22, fontWeight: 900, color: '#064E3B', letterSpacing: '0.06em', minWidth: 0 }}>
                          {submittedTicket.id}
                        </div>
                        <button
                          onClick={() => handleCopy(submittedTicket.id, 'ticketId')}
                          style={{ display: 'flex', alignItems: 'center', gap: 7, border: 'none', background: copiedText === 'ticketId' ? '#059669' : '#00B875', color: 'white', padding: '12px 20px', borderRadius: 12, fontSize: 14, fontWeight: 800, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'background 0.2s ease', flexShrink: 0 }}
                        >
                          <Copy size={16} />
                          {copiedText === 'ticketId' ? 'কপি হয়েছে ✓' : 'আইডি কপি করুন'}
                        </button>
                      </div>
                      <p style={{ margin: '12px 0 0', fontSize: 13, color: '#166534', lineHeight: 1.6 }}>
                        এই আইডিটি সংরক্ষণ করুন। <strong>"টিকিট স্ট্যাটাস ট্র্যাক"</strong> ট্যাবে <strong>{submittedTicket.id}</strong> প্রবেশ করিয়ে যেকোনো সময় বর্তমান আপডেট জানতে পারবেন।
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── TAB 3: TICKET STATUS TRACKER ── */}
            {activeMainTab === 'status' && (
              <div className="support-content-card" style={{
                background: 'white',
                borderRadius: 24,
                padding: '36px 30px',
                border: '1px solid #E2E8F0',
                boxShadow: '0 8px 25px rgba(0,0,0,0.03)'
              }}>
                <div style={{ marginBottom: 24 }}>
                  <span style={{ background: '#F0FDF4', color: '#064E3B', fontSize: 12, fontWeight: 800, padding: '4px 14px', borderRadius: 99, display: 'inline-block', marginBottom: 8, border: '1px solid #DCFCE7' }}>
                    লাইভ টিকিট ট্র্যাকার
                  </span>
                  <h3 style={{ fontWeight: 900, color: '#0F172A', fontSize: 22, margin: '0 0 6px' }}>
                    টিকিটের অগ্রগতি যাচাই করুন
                  </h3>
                  <p style={{ color: '#64748B', fontSize: 14, margin: 0 }}>
                    আপনার টিকিট আইডি (উদাঃ TID-130707) প্রবেশ করিয়ে বর্তমান স্ট্যাটাস দেখুন।
                  </p>
                </div>

                {/* Search Bar Form */}
                <form onSubmit={handleSearchTicket} style={{ marginBottom: 20 }}>
                  <div className="tracker-search-wrap" style={{ display: 'flex', gap: 10 }}>
                    <div style={{ flex: 1, position: 'relative' }}>
                      <input
                        required
                        value={statusSearchId}
                        onChange={e => setStatusSearchId(e.target.value)}
                        placeholder="টিকিট আইডি লিখুন (উদাঃ TID-130707)..."
                        className="tracker-search-input"
                        style={{ width: '100%', padding: statusSearchId ? '12px 42px 12px 16px' : '12px 16px', borderRadius: 12, border: '1.5px solid #E2E8F0', outline: 'none', fontSize: 14 }}
                      />
                      {statusSearchId && (
                        <button
                          type="button"
                          onClick={() => {
                            setStatusSearchId('')
                            setStatusError('')
                            setSearchedTicketResult(null)
                          }}
                          title="মুছে ফেলুন"
                          style={{
                            position: 'absolute',
                            right: 12,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            background: '#F1F5F9',
                            border: 'none',
                            borderRadius: '50%',
                            width: 24,
                            height: 24,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            color: '#64748B',
                            padding: 0,
                            transition: 'all 0.15s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = '#E2E8F0'
                            e.currentTarget.style.color = '#0F172A'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = '#F1F5F9'
                            e.currentTarget.style.color = '#64748B'
                          }}
                        >
                          <X size={14} strokeWidth={2.5} />
                        </button>
                      )}
                    </div>
                    <button
                      type="submit"
                      className="tracker-search-btn"
                      style={{
                        background: '#00B875', color: 'white', border: 'none', borderRadius: 12, padding: '12px 24px', fontWeight: 800, fontSize: 14, cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0
                      }}
                    >
                      ট্র্যাক করুন
                    </button>
                  </div>
                </form>

                {/* Search Error Notice */}
                {statusError && (
                  <div style={{ padding: '12px 16px', background: '#FEF2F2', border: '1.5px solid #FCA5A5', borderRadius: 12, color: '#991B1B', fontSize: 13.5, fontWeight: 600, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <AlertTriangle size={17} style={{ flexShrink: 0, color: '#EF4444' }} />
                    <span>{statusError}</span>
                  </div>
                )}

                {/* Search Ticket Result Card (Mobile-Optimized & Perfectly Aligned) */}
                {searchedTicketResult && (
                  <div className="tracker-result-card" style={{ 
                    padding: '22px 20px', 
                    background: '#F8FAFC', 
                    borderRadius: 18, 
                    border: '1.5px solid #E2E8F0', 
                    marginBottom: 24, 
                    boxShadow: '0 6px 20px rgba(0,0,0,0.03)', 
                    position: 'relative' 
                  }}>
                    {/* Top Row: Ticket ID Header (Left) & Close Icon Button (Right) */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12, gap: 10 }}>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: 11, fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 2 }}>
                          টিকিট আইডি
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontFamily: 'monospace', fontWeight: 900, color: '#0F172A', fontSize: 16, letterSpacing: '0.04em' }}>
                            {searchedTicketResult.id}
                          </span>
                          <button
                            onClick={() => handleCopy(searchedTicketResult.id, 'searchedId')}
                            title="আইডি কপি করুন"
                            style={{ border: 'none', background: '#E2E8F0', color: copiedText === 'searchedId' ? '#00B875' : '#475569', borderRadius: 6, padding: '3px 7px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 700 }}
                          >
                            <Copy size={11} />
                            {copiedText === 'searchedId' ? 'কপি হয়েছে' : 'কপি'}
                          </button>
                        </div>
                      </div>

                      {/* Close Button - Fixed Top Right */}
                      <button
                        onClick={() => setSearchedTicketResult(null)}
                        title="বন্ধ করুন"
                        style={{
                          background: '#E2E8F0',
                          border: 'none',
                          color: '#475569',
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          flexShrink: 0,
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <X size={16} />
                      </button>
                    </div>

                    {/* Status & Priority Badges */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                      <span style={{ 
                        background: '#DCFCE7', 
                        color: '#15803D', 
                        fontWeight: 800, 
                        padding: '4px 12px', 
                        borderRadius: 99, 
                        fontSize: 12,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5
                      }}>
                        <CheckCircle2 size={13} />
                        {searchedTicketResult.status}
                      </span>
                      {searchedTicketResult.priority && (
                        <span style={{ 
                          background: '#FEF3C7', 
                          color: '#B45309', 
                          fontWeight: 700, 
                          padding: '4px 10px', 
                          borderRadius: 99, 
                          fontSize: 11.5 
                        }}>
                          অগ্রাধিকার: {searchedTicketResult.priority}
                        </span>
                      )}
                      {searchedTicketResult.category && (
                        <span style={{ 
                          background: '#F1F5F9', 
                          color: '#475569', 
                          fontWeight: 700, 
                          padding: '4px 10px', 
                          borderRadius: 99, 
                          fontSize: 11.5 
                        }}>
                          {searchedTicketResult.category}
                        </span>
                      )}
                    </div>

                    {/* Subject */}
                    <div style={{ fontSize: 14.5, fontWeight: 800, color: '#1E293B', marginBottom: 6, lineHeight: 1.4 }}>
                      বিষয়: <span style={{ color: '#0F172A' }}>{searchedTicketResult.subject}</span>
                    </div>

                    {/* Date */}
                    <div style={{ fontSize: 12.5, color: '#64748B', marginBottom: searchedTicketResult.note ? 12 : 0 }}>
                      জমার তারিখ: {searchedTicketResult.date}
                    </div>

                    {/* Latest Admin Note / Status Update */}
                    {searchedTicketResult.note && (
                      <div style={{ 
                        marginTop: 12, 
                        padding: '12px 14px', 
                        background: '#FFFFFF', 
                        border: '1px solid #E2E8F0', 
                        borderRadius: 12, 
                        fontSize: 13, 
                        color: '#0F172A', 
                        fontWeight: 600,
                        lineHeight: 1.5
                      }}>
                        <div style={{ fontSize: 11, fontWeight: 800, color: '#00B875', marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          সর্বশেষ আপডেট
                        </div>
                        {searchedTicketResult.note}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
        </div>

        {/* 2. BOTTOM: Support Channels on Left & Office Hours on Right (Side-by-Side) */}
        <Row className="g-4 align-items-stretch">
          {/* Bottom Left: Support Channels Box */}
          <Col lg={6} md={12}>
            <div className="support-info-card">
              <div>
                <div className="support-card-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 38,
                      height: 38,
                      borderRadius: 12,
                      background: '#F0FDF4',
                      color: '#00B875',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <Headphones size={19} />
                    </div>
                    <div>
                      <h4 style={{ fontWeight: 800, color: '#0F172A', fontSize: 16, margin: 0, lineHeight: 1.2 }}>
                        সাপোর্ট চ্যানেলসমূহ
                      </h4>
                      <p style={{ margin: '3px 0 0', fontSize: 11.5, color: '#64748B' }}>সরাসরি হেল্পডেস্কের সাথে কথা বলুন</p>
                    </div>
                  </div>
                  <span style={{
                    background: '#DCFCE7',
                    color: '#166534',
                    fontSize: 11,
                    fontWeight: 800,
                    padding: '3px 9px',
                    borderRadius: 99,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    whiteSpace: 'nowrap',
                    flexShrink: 0
                  }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22C55E', display: 'inline-block', boxShadow: '0 0 6px #22C55E' }} />
                    সক্রিয়
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {/* Phone Helpline */}
                  <div className="support-channel-item">
                    <div className="support-channel-info">
                      <div style={{ width: 38, height: 38, borderRadius: 10, background: '#DCFCE7', color: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Phone size={18} />
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', marginBottom: 2 }}>২৪/৭ হেল্পলাইন হটলাইন</div>
                        <a href={`tel:${site.phone || '017XXXXXXXX'}`} style={{ color: '#0F172A', fontWeight: 800, fontSize: 15, textDecoration: 'none', display: 'block', lineHeight: 1.2 }}>
                          {site.phone || '017 XXXX XXXX'}
                        </a>
                      </div>
                    </div>
                    <div className="support-channel-actions">
                      <a
                        href={`tel:${site.phone || '017XXXXXXXX'}`}
                        className="support-channel-btn-main"
                        style={{
                          background: '#00B875',
                          color: 'white',
                          boxShadow: '0 2px 8px rgba(0, 184, 117, 0.25)'
                        }}
                      >
                        <Phone size={13} />
                        <span>সরাসরি কল দিন</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopy(site.phone || '017XXXXXXXX', 'phone')}
                        className="support-channel-btn-copy"
                        title="নম্বর কপি করুন"
                      >
                        {copiedText === 'phone' ? <CheckCircle2 size={13} color="#059669" /> : <Copy size={13} />}
                        <span>কপি</span>
                      </button>
                    </div>
                  </div>

                  {/* Email Support */}
                  <div className="support-channel-item">
                    <div className="support-channel-info">
                      <div style={{ width: 38, height: 38, borderRadius: 10, background: '#EFF6FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Mail size={18} />
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', marginBottom: 2 }}>অফিসিয়াল ইমেইল সাপোর্ট</div>
                        <a href={`mailto:${site.email_support || 'support@doctorbooklet.com.bd'}`} style={{ color: '#0F172A', fontWeight: 800, fontSize: 13.5, textDecoration: 'none', display: 'block', wordBreak: 'break-all', lineHeight: 1.2 }}>
                          {site.email_support || 'support@doctorbooklet.com.bd'}
                        </a>
                      </div>
                    </div>
                    <div className="support-channel-actions">
                      <a
                        href={`mailto:${site.email_support || 'support@doctorbooklet.com.bd'}`}
                        className="support-channel-btn-main"
                        style={{
                          background: '#2563EB',
                          color: 'white',
                          boxShadow: '0 2px 8px rgba(37, 99, 235, 0.25)'
                        }}
                      >
                        <Mail size={13} />
                        <span>ইমেইল পাঠান</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopy(site.email_support || 'support@doctorbooklet.com.bd', 'email')}
                        className="support-channel-btn-copy"
                        title="ইমেইল কপি করুন"
                      >
                        {copiedText === 'email' ? <CheckCircle2 size={13} color="#059669" /> : <Copy size={13} />}
                        <span>কপি</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Col>

          {/* Bottom Right: Office Hours Box */}
          <Col lg={6} md={12}>
            <div className="support-office-card">
              {/* Background glow accent */}
              <div style={{
                position: 'absolute',
                top: -20,
                right: -20,
                width: 140,
                height: 140,
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(52, 211, 153, 0.25) 0%, transparent 70%)',
                pointerEvents: 'none'
              }} />

              <div>
                {/* Top Header: Icon + Title & Live Badge */}
                <div className="support-card-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 38,
                      height: 38,
                      borderRadius: 12,
                      background: 'rgba(52, 211, 153, 0.15)',
                      border: '1px solid rgba(52, 211, 153, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#34D399',
                      flexShrink: 0
                    }}>
                      <Clock size={19} />
                    </div>
                    <div>
                      <h4 style={{ fontWeight: 800, margin: 0, fontSize: 16, color: '#FFFFFF', lineHeight: 1.2 }}>
                        অফিস সময়সূচী
                      </h4>
                      <p style={{ margin: '3px 0 0', fontSize: 11.5, color: 'rgba(255, 255, 255, 0.7)' }}>অফিস ও সরাসরি কার্যকাল</p>
                    </div>
                  </div>

                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    background: 'rgba(52, 211, 153, 0.15)',
                    border: '1px solid rgba(52, 211, 153, 0.35)',
                    padding: '3px 9px',
                    borderRadius: 99,
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#6EE7B7',
                    whiteSpace: 'nowrap',
                    flexShrink: 0
                  }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#34D399', boxShadow: '0 0 6px #34D399' }} />
                    লাইভ সক্রিয়
                  </span>
                </div>

                {/* Office Hours Schedule Rows */}
                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: 14,
                  padding: '12px 14px',
                  marginBottom: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 9
                }}>
                  {(site.office_hours || 'শনিবার - বৃহস্পতিবার: সকাল ৯টা - রাত ৮টা | শুক্রবার: সকাল ১০টা - বিকাল ৫টা')
                    .split('|')
                    .map((item, idx) => {
                      const trimmed = item.trim()
                      const colonIdx = trimmed.indexOf(':')
                      if (colonIdx !== -1) {
                        const day = trimmed.slice(0, colonIdx).trim()
                        const time = trimmed.slice(colonIdx + 1).trim()
                        return (
                          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
                            <span style={{ color: '#94A3B8', fontWeight: 600 }}>{day}:</span>
                            <span style={{ color: '#FFFFFF', fontWeight: 700 }}>{time}</span>
                          </div>
                        )
                      }
                      return (
                        <div key={idx} style={{ fontSize: 12.5, color: '#FFFFFF', fontWeight: 600 }}>
                          {trimmed}
                        </div>
                      )
                    })}
                </div>
              </div>

              {/* Response Time Badge at bottom of Right Card */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'rgba(52, 211, 153, 0.1)',
                border: '1px solid rgba(52, 211, 153, 0.25)',
                borderRadius: 12,
                padding: '9px 12px',
                color: '#34D399',
                fontSize: 12,
                fontWeight: 700
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Clock size={15} style={{ flexShrink: 0 }} />
                  <span>গড় টিকিট রেসপন্স সময়: ২ ঘণ্টা</span>
                </div>
                <span style={{ fontSize: 11, color: '#A7F3D0', fontWeight: 600 }}>দ্রুত সমাধান</span>
              </div>
            </div>
          </Col>
        </Row>
      </Container>

      {/* ── CALLBACK REQUEST MODAL ── */}
      <Modal show={showCallbackModal} onHide={() => setShowCallbackModal(false)} centered rounded size="md">
        <Modal.Header closeButton style={{ border: 'none', padding: '24px 28px 0' }}>
          <Modal.Title style={{ fontWeight: 800, fontSize: 18, color: '#0F172A' }}>
            📞 কল ব্যাক রিকোয়েস্ট করুন
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ padding: '16px 28px 28px' }}>
          <p style={{ color: '#64748B', fontSize: 13.5, marginBottom: 16 }}>
            আপনার ফোন নম্বর প্রদান করুন, আমাদের প্রতিনিধি নির্ধারিত সময়ের মধ্যে আপনাকে কল করবেন।
          </p>
          <form onSubmit={handleCallbackSubmit}>
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12.5, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>
                আপনার মোবাইল নম্বর <span style={{ color: '#EF4444' }}>*</span>
              </label>
              <input
                required
                type="tel"
                value={callbackPhone}
                onChange={e => setCallbackPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1.5px solid #E2E8F0', outline: 'none', fontSize: 14 }}
              />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 12.5, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>
                পছন্দের কল সময়
              </label>
              <select
                value={callbackTime}
                onChange={e => setCallbackTime(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1.5px solid #E2E8F0', outline: 'none', fontSize: 14, background: 'white' }}
              >
                <option value="এখনই (Next 15 min)">এখনই (১৫ মিনিটের মধ্যে)</option>
                <option value="সকাল ১০টা - দুপুর ১২টা">সকাল ১০টা - দুপুর ১২টা</option>
                <option value="দুপুর ২টা - বিকাল ৫টা">দুপুর ২টা - বিকাল ৫টা</option>
                <option value="সন্ধ্যা ৬টা - রাত ৮টা">সন্ধ্যা ৬টা - রাত ৮টা</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={callbackSubmitting}
              style={{
                width: '100%',
                background: '#00B875',
                color: 'white',
                border: 'none',
                padding: '12px',
                borderRadius: 12,
                fontWeight: 800,
                fontSize: 14,
                cursor: 'pointer'
              }}
            >
              {callbackSubmitting ? 'প্রসেসিং হচ্ছে...' : 'রিকোয়েস্ট সাবমিট করুন'}
            </button>
          </form>
        </Modal.Body>
      </Modal>
    </div>
  )
}
