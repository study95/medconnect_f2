import React, { useState, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  IconCheck,
  IconX,
  IconSparkles,
  IconCrown,
  IconStethoscope,
  IconBuildingHospital,
  IconArrowRight,
  IconShieldCheck,
  IconLogin,
  IconUserPlus,
  IconInfoCircle,
  IconAlertCircle,
  IconRefresh,
  IconLayoutGrid,
} from '@tabler/icons-react'
import { getPublicBillingPlans } from '../../api/subscriptionApi'
import { useAuth } from '../../context/AuthContext'

const EN_TO_BN = {
  '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
  '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯',
}

function toBnNum(val) {
  if (val === null || val === undefined || val === '') return '০'
  return String(val).replace(/\d/g, (d) => EN_TO_BN[d] || d)
}

function formatPriceBn(amount) {
  const num = Math.round(Number(amount) || 0)
  if (num <= 0) return 'ফ্রি'
  return `৳${toBnNum(num.toLocaleString('en-US'))}`
}

const FEATURE_LABELS_BN = {
  eprescription: 'ডিজিটাল ই-প্রেসক্রিপশন',
  max_chambers: 'চেম্বার ম্যানেজমেন্ট',
  live_queue: 'লাইভ সিরিয়াল ও কলিং কিউ',
  telemedicine: 'অনলাইন ভিডিও টেলিমেডিসিন',
  sms_reminders: 'অটোমেটিক SMS রিমাইন্ডার',
  doctor_seats: 'সংযুক্ত ডাক্তার সিট',
  live_queue_tv: 'ওয়েটিং লাউঞ্জ স্মার্ট টিভি ডিসপ্লে',
  hospital_analytics: 'অ্যাপয়েন্টমেন্ট ও আয়-ব্যয় অ্যানালিটিক্স',
  custom_branding: 'কাস্টম ব্র্যান্ডিং ও ব্যানার',
}

function getFeatureLabelBn(feature) {
  return FEATURE_LABELS_BN[feature.feature_key] || feature.feature_name || feature.feature_key
}

function formatQuotaBadgeBn(feature) {
  if (!feature.is_enabled) return null
  if (feature.is_unlimited || feature.quota_limit === -1) return 'আনলিমিটেড'
  if (feature.quota_limit === null || feature.quota_limit === undefined || feature.quota_limit === 0) return null
  const q = toBnNum(feature.quota_limit)
  if (feature.feature_key === 'max_chambers') return `${q}টি চেম্বার`
  if (feature.feature_key === 'doctor_seats') return `${q} জন ডাক্তার`
  if (feature.feature_key === 'live_queue_tv') return `${q}টি টিভি ডিসপ্লে`
  if (feature.feature_key === 'sms_reminders') return `${q}টি / মাস`
  return q
}

function getWhyBuyGuidance(plan, entityType) {
  const tier = String(plan.tier || '').toLowerCase()
  const isHospital = entityType === 'hospital'

  if (isHospital) {
    if (tier === 'free') {
      return {
        audience: 'যাচাই ও টেস্ট করার জন্য',
        reason: 'কোনো খরচ ছাড়াই হাসপাতালের ডিজিটাল ড্যাশবোর্ড ও বুকিং ফ্লো পরীক্ষা করে দেখুন।',
      }
    }
    if (tier === 'starter') {
      return {
        audience: 'ছোট ক্লিনিক ও ডায়াগনস্টিক সেন্টার',
        reason: 'সীমিত ডাক্তার ও OPD সিরিয়াল সহজে অনলাইনে আনতে সবচেয়ে সাশ্রয়ী সমাধান।',
      }
    }
    if (tier === 'professional') {
      return {
        audience: 'মাঝারি ও ব্যস্ত হাসপাতাল',
        reason: 'একসাথে একাধিক ডাক্তার সিট, ওয়েটিং লাউঞ্জ টিভি ও সম্পূর্ণ অ্যানালিটিক্সের জন্য সেরা।',
      }
    }
    return {
      audience: 'বড় হাসপাতাল ও মাল্টি-স্পেশালিটি সেন্টার',
      reason: 'সর্বোচ্চ ডাক্তার সিট, কাস্টম ব্র্যান্ডিং ও এন্টারপ্রাইজ লেভেল কিউ ম্যানেজমেন্ট।',
    }
  }

  // Doctor plans
  if (tier === 'free') {
    return {
      audience: 'নতুন শুরু ও ট্রায়ালের জন্য',
      reason: 'কোনো পেমেন্ট ছাড়াই প্রোফাইল তৈরি করে ডিজিটাল চেম্বার সিস্টেম অভিজ্ঞতা নিন।',
    }
  }
  if (tier === 'starter') {
    return {
      audience: 'ব্যক্তিগত চেম্বার ও নতুন প্র্যাকটিস',
      reason: 'সাশ্রয়ী মূল্যে অনলাইন সিরিয়াল, ডিজিটাল প্রোফাইল ও নিয়মিত রোগী ম্যানেজমেন্টের জন্য।',
    }
  }
  if (tier === 'professional') {
    return {
      audience: 'ব্যস্ত বিশেষজ্ঞ ডাক্তারদের জন্য',
      reason: 'আনলিমিটেড ই-প্রেসক্রিপশন, টেলিমেডিসিন, লাইভ কিউ ও SMS রিমাইন্ডারের সম্পূর্ণ প্যাকেজ।',
    }
  }
  return {
    audience: 'সিনিয়র কনসালটেন্ট ও মাল্টি-চেম্বার',
    reason: 'একাধিক চেম্বার, সর্বোচ্চ SMS কোটা ও প্রিমিয়াম কনসালটেন্ট প্র্যাকটিস অটোমেশনের জন্য।',
  }
}

function getRoleLabelBn(role) {
  const r = String(role || '').toLowerCase()
  if (r === 'doctor') return 'ডাক্তার'
  if (r === 'hospital' || r === 'hospital_admin') return 'হাসপাতাল'
  if (r === 'admin' || r === 'super_admin') return 'অ্যাডমিন'
  if (r === 'agent') return 'এজেন্ট'
  return 'রোগী (Patient)'
}

export default function PublicPackagesSection({
  entity = 'both', // 'doctor' | 'hospital' | 'both'
  initialEntity = 'all',
  showEntityTabs = false,
  hideHeading = false,
  sectionId = 'packages-section',
  compactHeader = false,
}) {
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()

  const [activeEntity, setActiveEntity] = useState(() => {
    if (entity !== 'both') return entity
    if (initialEntity === 'doctor' || initialEntity === 'hospital' || initialEntity === 'all') {
      return initialEntity
    }
    return 'all'
  })
  const [matrixEntity, setMatrixEntity] = useState('doctor') // used when effectiveEntity === 'all'
  const [billingCycle, setBillingCycle] = useState('monthly') // 'monthly' | 'annual'
  const [selectedPlanForPopup, setSelectedPlanForPopup] = useState(null)

  const effectiveEntity = entity === 'both' ? activeEntity : entity

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['public-billing-plans', entity],
    queryFn: async () => {
      const res = await getPublicBillingPlans(entity === 'both' ? undefined : entity)
      return res?.data || {}
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  })

  const planGroups = useMemo(() => {
    const doctorList = Array.isArray(data?.doctor) ? data.doctor : []
    const hospitalList = Array.isArray(data?.hospital) ? data.hospital : []

    if (effectiveEntity === 'all') {
      const groups = []
      if (doctorList.length > 0) {
        groups.push({
          entityType: 'doctor',
          title: 'ডাক্তার চেম্বার প্যাকেজ',
          subtitle: 'ব্যক্তিগত চেম্বার, ই-প্রেসক্রিপশন ও লাইভ সিরিয়াল ম্যানেজমেন্টের জন্য',
          plans: doctorList,
        })
      }
      if (hospitalList.length > 0) {
        groups.push({
          entityType: 'hospital',
          title: 'হাসপাতাল ও ক্লিনিক প্যাকেজ',
          subtitle: 'একাধিক ডাক্তার সিট, স্মার্ট টিভি ডিসপ্লে ও কমপ্লিট OPD ম্যানেজমেন্টের জন্য',
          plans: hospitalList,
        })
      }
      return groups
    }

    const singleList = effectiveEntity === 'hospital' ? hospitalList : doctorList
    if (singleList.length === 0) return []
    return [
      {
        entityType: effectiveEntity,
        title: effectiveEntity === 'hospital' ? 'হাসপাতাল ও ক্লিনিক প্যাকেজ' : 'ডাক্তার চেম্বার প্যাকেজ',
        subtitle: '',
        plans: singleList,
      },
    ]
  }, [data, effectiveEntity])

  const buildComparisonRows = (groupPlans) => {
    const map = new Map()
    groupPlans.forEach((p) => {
      ;(p.features || []).forEach((f) => {
        if (!map.has(f.feature_key)) {
          map.set(f.feature_key, {
            key: f.feature_key,
            label: getFeatureLabelBn(f),
          })
        }
      })
    })
    return Array.from(map.values())
  }

  const userRole = String(user?.role || '').toLowerCase()

  const handleSelectPlan = (plan, planEntity) => {
    const targetEntity = planEntity || (effectiveEntity === 'hospital' ? 'hospital' : 'doctor')
    const checkoutPath =
      targetEntity === 'hospital'
        ? `/hospital/subscription/checkout?plan=${plan.id}&cycle=${billingCycle}`
        : `/doctor/subscription/checkout?plan=${plan.id}&cycle=${billingCycle}`

    const isRoleMatch =
      isAuthenticated &&
      ((targetEntity === 'doctor' && userRole === 'doctor') ||
        (targetEntity === 'hospital' && (userRole === 'hospital' || userRole === 'hospital_admin')))

    if (isRoleMatch) {
      navigate(checkoutPath)
      return
    }

    setSelectedPlanForPopup({
      plan,
      entity: targetEntity,
      cycle: billingCycle,
      checkoutPath,
    })
  }

  const handlePopupLogin = () => {
    if (!selectedPlanForPopup) return
    const { entity: targetEnt, checkoutPath } = selectedPlanForPopup
    try {
      sessionStorage.setItem('post_login_return_url', checkoutPath)
    } catch {}
    const loginPath = targetEnt === 'hospital' ? '/login/hospital' : '/login/doctor'
    setSelectedPlanForPopup(null)
    navigate(loginPath, { state: { from: checkoutPath } })
  }

  const handlePopupRegister = () => {
    if (!selectedPlanForPopup) return
    const { entity: targetEnt, checkoutPath } = selectedPlanForPopup
    try {
      sessionStorage.setItem('post_login_return_url', checkoutPath)
    } catch {}
    setSelectedPlanForPopup(null)
    navigate(`/register/${targetEnt}`)
  }

  const isAnnual = billingCycle === 'annual'

  return (
    <section
      id={sectionId}
      className="pub-pkg-section"
      style={{
        padding: compactHeader ? '44px 0 52px' : '28px 0 64px',
        background: compactHeader
          ? 'linear-gradient(180deg, #F8FAFC 0%, #FFFFFF 100%)'
          : 'transparent',
        fontFamily: "'Hind Siliguri', 'Inter', sans-serif",
      }}
    >
      <style>{`
        .pub-pkg-container {
          max-width: var(--site-max-width, 1380px);
          margin: 0 auto;
          padding: 0 var(--site-gutter-x, 24px);
        }
        @media (max-width: 991px) {
          .pub-pkg-container {
            padding: 0 14px;
          }
        }
        .pub-pkg-controls {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: center;
          gap: 14px;
          margin-bottom: 28px;
        }
        .pub-pkg-entity-tabs {
          display: inline-flex;
          flex-wrap: wrap;
          justify-content: center;
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 14px;
          padding: 4px;
          gap: 4px;
          box-shadow: 0 4px 14px -6px rgba(15, 23, 42, 0.08);
        }
        .pub-pkg-entity-tab {
          border: none;
          background: transparent;
          color: #475569;
          font-size: 13.5px;
          font-weight: 700;
          padding: 8px 16px;
          border-radius: 10px;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          cursor: pointer;
          transition: all 0.2s ease;
          white-space: nowrap;
        }
        .pub-pkg-entity-tab:hover:not(.active) {
          color: #0F172A;
          background: #F8FAFC;
        }
        .pub-pkg-entity-tab.active {
          background: linear-gradient(135deg, #10B981 0%, #059669 100%);
          color: #FFFFFF;
          box-shadow: 0 4px 12px rgba(5, 150, 105, 0.28);
        }
        .pub-pkg-group-wrap + .pub-pkg-group-wrap {
          margin-top: 32px;
        }
        .pub-pkg-group-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 16px;
        }
        .pub-pkg-group-title-row {
          display: flex;
          align-items: center;
          gap: 9px;
        }
        .pub-pkg-group-icon {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          background: #ECFDF5;
          border: 1px solid #A7F3D0;
          color: #059669;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .pub-pkg-matrix-tabs {
          display: inline-flex;
          background: #F1F5F9;
          border: 1px solid #E2E8F0;
          border-radius: 10px;
          padding: 3px;
          gap: 3px;
        }
        .pub-pkg-matrix-tab {
          border: none;
          background: transparent;
          color: #475569;
          font-size: 12.5px;
          font-weight: 700;
          padding: 6px 13px;
          border-radius: 7px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          transition: all 0.16s ease;
          white-space: nowrap;
        }
        .pub-pkg-matrix-tab.active {
          background: #FFFFFF;
          color: #059669;
          box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
        }
        .pub-pkg-mobile-scroll-hint {
          display: none;
        }
        @media (max-width: 767px) {
          .pub-pkg-section {
            padding: 18px 0 36px !important;
          }
          .pub-pkg-controls {
            flex-direction: column;
            align-items: stretch;
            gap: 10px;
            margin-bottom: 20px;
          }
          .pub-pkg-entity-tabs {
            width: 100%;
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            padding: 4px;
            gap: 4px;
            border-radius: 13px;
          }
          .pub-pkg-entity-tab {
            justify-content: center;
            padding: 8px 6px;
            font-size: 12px;
            gap: 4px;
            border-radius: 9px;
          }
          .pub-pkg-entity-tab svg {
            width: 14px;
            height: 14px;
            flex-shrink: 0;
          }
          .pub-pkg-cycle-wrap {
            align-self: center;
          }
          .pub-pkg-cycle-btn {
            font-size: 12.5px;
            padding: 6px 14px;
          }
          .pub-pkg-group-wrap + .pub-pkg-group-wrap {
            margin-top: 26px;
          }
          .pub-pkg-group-header {
            margin-bottom: 14px;
          }
          .pub-pkg-group-icon {
            width: 30px;
            height: 30px;
            border-radius: 9px;
          }
          .pub-pkg-grid {
            gap: 18px;
          }
          .pub-pkg-card {
            border-radius: 18px;
            padding: 20px 16px 16px;
          }
          .pub-pkg-card.is-popular,
          .pub-pkg-card.has-badge {
            margin-top: 6px;
          }
          .pub-pkg-divider {
            margin: 13px 0;
          }
          .pub-pkg-feature-list {
            gap: 8px;
            margin-bottom: 18px;
          }
          .pub-pkg-feature-item {
            font-size: 12.8px;
          }
          .pub-pkg-cta-btn {
            height: 42px;
            font-size: 13.4px;
            border-radius: 12px;
          }
          .pub-pkg-table-wrap {
            margin-top: 28px !important;
            border-radius: 16px;
          }
          .pub-pkg-matrix-header {
            padding: 14px 14px !important;
            flex-direction: column;
            align-items: stretch !important;
            gap: 10px !important;
          }
          .pub-pkg-matrix-actions {
            width: 100%;
            flex-direction: column;
            align-items: stretch !important;
            gap: 8px !important;
          }
          .pub-pkg-matrix-tabs {
            width: 100%;
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .pub-pkg-matrix-tab {
            justify-content: center;
            padding: 7px 10px;
          }
          .pub-pkg-matrix-upgrade-pill {
            display: none !important;
          }
          .pub-pkg-mobile-scroll-hint {
            display: flex;
            align-items: center;
            justify-content: flex-end;
            gap: 4px;
            padding: 6px 12px;
            background: #F8FAFC;
            border-bottom: 1px solid #F1F5F9;
            font-size: 11px;
            font-weight: 600;
            color: #64748B;
          }
          .pub-pkg-table {
            min-width: 500px;
          }
          .pub-pkg-table th,
          .pub-pkg-table td {
            padding: 10px 10px;
            font-size: 12px;
          }
          .pub-pkg-table th:first-child,
          .pub-pkg-table td:first-child {
            position: sticky;
            left: 0;
            z-index: 2;
            min-width: 128px;
            max-width: 145px;
            background: #FFFFFF;
            box-shadow: 4px 0 10px -4px rgba(15, 23, 42, 0.08);
          }
          .pub-pkg-table thead th:first-child {
            background: #F8FAFC;
            z-index: 3;
          }
        }
        .pub-pkg-cycle-wrap {
          display: inline-flex;
          background: #ECFDF5;
          border: 1px solid #A7F3D0;
          border-radius: 999px;
          padding: 4px;
          gap: 4px;
        }
        .pub-pkg-cycle-btn {
          border: none;
          background: transparent;
          color: #065F46;
          font-size: 13px;
          font-weight: 700;
          padding: 6px 16px;
          border-radius: 999px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: all 0.2s ease;
          white-space: nowrap;
        }
        .pub-pkg-cycle-btn.active {
          background: #059669;
          color: #FFFFFF;
          box-shadow: 0 4px 10px rgba(5, 150, 105, 0.3);
        }
        .pub-pkg-save-pill {
          font-size: 10.5px;
          font-weight: 800;
          padding: 2px 7px;
          border-radius: 999px;
          background: #FEF3C7;
          color: #B45309;
        }
        .pub-pkg-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 18px;
          align-items: stretch;
        }
        @media (max-width: 1199px) {
          .pub-pkg-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 639px) {
          .pub-pkg-grid {
            grid-template-columns: 1fr;
          }
        }
        .pub-pkg-card {
          position: relative;
          background: #FFFFFF;
          border: 1.5px solid #E2E8F0;
          border-radius: 20px;
          padding: 24px 20px 20px;
          display: flex;
          flex-direction: column;
          box-shadow: 0 4px 16px -8px rgba(15, 23, 42, 0.07);
          transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
        }
        .pub-pkg-card:hover {
          transform: translateY(-3px);
          border-color: #A7F3D0;
          box-shadow: 0 16px 32px -12px rgba(5, 150, 105, 0.16);
        }
        .pub-pkg-card.is-popular {
          border: 2px solid #059669;
          background: linear-gradient(180deg, #F0FDF4 0%, #FFFFFF 24%);
          box-shadow: 0 16px 34px -12px rgba(5, 150, 105, 0.2);
        }
        .pub-pkg-top-badge {
          position: absolute;
          top: -12px;
          right: 18px;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 12px;
          border-radius: 999px;
          font-size: 11.5px;
          font-weight: 700;
          background: linear-gradient(135deg, #10B981 0%, #059669 100%);
          color: #FFFFFF;
          box-shadow: 0 4px 12px rgba(5, 150, 105, 0.32);
        }
        .pub-pkg-top-badge.is-value {
          background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%);
          box-shadow: 0 4px 12px rgba(217, 119, 6, 0.28);
        }
        .pub-pkg-divider {
          height: 1px;
          background: #F1F5F9;
          margin: 16px 0;
        }
        .pub-pkg-feature-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin: 0 0 22px;
          padding: 0;
          list-style: none;
          flex: 1;
        }
        .pub-pkg-feature-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          font-size: 13.2px;
          line-height: 1.35;
        }
        .pub-pkg-cta-btn {
          width: 100%;
          height: 44px;
          border-radius: 13px;
          border: 1.5px solid #059669;
          background: #FFFFFF;
          color: #059669;
          font-size: 13.8px;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          cursor: pointer;
          transition: all 0.18s ease;
        }
        .pub-pkg-cta-btn:hover,
        .pub-pkg-card.is-popular .pub-pkg-cta-btn {
          background: linear-gradient(135deg, #10B981 0%, #059669 100%);
          border-color: #059669;
          color: #FFFFFF;
          box-shadow: 0 8px 18px -6px rgba(5, 150, 105, 0.45);
        }
        .pub-pkg-table-wrap {
          margin-top: 34px;
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 20px;
          overflow: hidden;
          box-shadow: 0 6px 20px -10px rgba(15, 23, 42, 0.06);
        }
        .pub-pkg-table-scroll {
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
        }
        .pub-pkg-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 580px;
        }
        .pub-pkg-table th,
        .pub-pkg-table td {
          padding: 13px 14px;
          border-bottom: 1px solid #F1F5F9;
          font-size: 13px;
          text-align: center;
        }
        .pub-pkg-table th:first-child,
        .pub-pkg-table td:first-child {
          text-align: left;
          font-weight: 700;
          color: #0F172A;
          min-width: 190px;
        }
        .pub-pkg-table thead th {
          background: #F8FAFC;
          font-weight: 800;
          color: #0F172A;
          border-bottom: 1.5px solid #E2E8F0;
        }
        /* Smart Login Gate Popup */
        .pub-pkg-modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 10080;
          background: rgba(15, 23, 42, 0.56);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          animation: pkgFadeIn 0.2s ease-out;
          font-family: 'Hind Siliguri', 'Inter', sans-serif;
        }
        @keyframes pkgFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .pub-pkg-modal-card {
          width: 100%;
          max-width: 440px;
          background: #FFFFFF;
          border-radius: 24px;
          padding: 22px 20px 20px;
          box-shadow: 0 24px 56px -12px rgba(15, 23, 42, 0.28);
          animation: pkgPopUp 0.24s cubic-bezier(0.22, 1, 0.36, 1);
          position: relative;
        }
        @keyframes pkgPopUp {
          from { opacity: 0; transform: translateY(16px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

      <div className="pub-pkg-container">
        {/* Section Heading */}
        {!hideHeading && (
          <div style={{ textAlign: 'center', maxWidth: 680, margin: '0 auto 22px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 12px',
              borderRadius: 999,
              background: '#ECFDF5',
              border: '1px solid #A7F3D0',
              color: '#059669',
              fontSize: 12,
              fontWeight: 700,
              marginBottom: 10,
            }}>
              <IconSparkles size={14} stroke={2.3} />
              <span>স্বচ্ছ ও সাশ্রয়ী সাবস্ক্রিপশন প্ল্যান</span>
            </div>
            <h2 style={{
              fontSize: 'clamp(22px, 2.8vw, 32px)',
              fontWeight: 900,
              color: '#0F172A',
              margin: '0 0 8px',
              lineHeight: 1.28,
            }}>
              {effectiveEntity === 'hospital'
                ? 'হাসপাতালের জন্য সঠিক প্যাকেজ বেছে নিন'
                : effectiveEntity === 'doctor'
                  ? 'ডাক্তার চেম্বারের জন্য সঠিক প্যাকেজ বেছে নিন'
                  : 'ডাক্তার ও হাসপাতালের সকল প্যাকেজ'}
            </h2>
            <p style={{ fontSize: 14, color: '#64748B', fontWeight: 500, margin: 0, lineHeight: 1.55 }}>
              প্রতিটি প্যাকেজের সুবিধা, সীমা ও কোনটি আপনার জন্য সবচেয়ে উপযোগী—সবকিছু দেখে নিশ্চিত হয়েই শুরু করুন।
            </p>
          </div>
        )}

        {/* Entity Switcher (for /packages page) + Monthly/Annual Billing Cycle Toggle */}
        <div className="pub-pkg-controls">
          {showEntityTabs && entity === 'both' && (
            <div className="pub-pkg-entity-tabs" role="tablist" aria-label="প্যাকেজের ধরন">
              <button
                type="button"
                role="tab"
                aria-selected={activeEntity === 'all'}
                className={`pub-pkg-entity-tab ${activeEntity === 'all' ? 'active' : ''}`}
                onClick={() => setActiveEntity('all')}
              >
                <IconLayoutGrid size={16} stroke={2.2} />
                <span>সব প্যাকেজ</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeEntity === 'doctor'}
                className={`pub-pkg-entity-tab ${activeEntity === 'doctor' ? 'active' : ''}`}
                onClick={() => setActiveEntity('doctor')}
              >
                <IconStethoscope size={16} stroke={2.2} />
                <span>ডাক্তার</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeEntity === 'hospital'}
                className={`pub-pkg-entity-tab ${activeEntity === 'hospital' ? 'active' : ''}`}
                onClick={() => setActiveEntity('hospital')}
              >
                <IconBuildingHospital size={16} stroke={2.2} />
                <span>হাসপাতাল</span>
              </button>
            </div>
          )}

          <div className="pub-pkg-cycle-wrap" role="group" aria-label="বিলিং সাইকেল">
            <button
              type="button"
              className={`pub-pkg-cycle-btn ${!isAnnual ? 'active' : ''}`}
              onClick={() => setBillingCycle('monthly')}
            >
              মাসিক
            </button>
            <button
              type="button"
              className={`pub-pkg-cycle-btn ${isAnnual ? 'active' : ''}`}
              onClick={() => setBillingCycle('annual')}
            >
              <span>বার্ষিক</span>
              <span className="pub-pkg-save-pill">সাশ্রয়</span>
            </button>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="pub-pkg-grid">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="pub-pkg-card" style={{ minHeight: 360, opacity: 0.65 }}>
                <div style={{ width: '55%', height: 20, background: '#E2E8F0', borderRadius: 8, marginBottom: 12 }} />
                <div style={{ width: '40%', height: 32, background: '#E2E8F0', borderRadius: 8, marginBottom: 16 }} />
                <div style={{ width: '100%', height: 58, background: '#F1F5F9', borderRadius: 12, marginBottom: 16 }} />
                <div style={{ width: '85%', height: 14, background: '#F1F5F9', borderRadius: 6, marginBottom: 10 }} />
                <div style={{ width: '75%', height: 14, background: '#F1F5F9', borderRadius: 6, marginBottom: 10 }} />
                <div style={{ width: '100%', height: 42, background: '#E2E8F0', borderRadius: 12, marginTop: 'auto' }} />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {isError && !isLoading && (
          <div style={{
            textAlign: 'center',
            padding: '32px 18px',
            background: '#FFF1F2',
            border: '1px solid #FECDD3',
            borderRadius: 18,
            color: '#BE123C',
          }}>
            <IconAlertCircle size={28} style={{ marginBottom: 8 }} />
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>
              প্যাকেজের তথ্য লোড করা যায়নি
            </div>
            <button
              type="button"
              onClick={() => refetch()}
              style={{
                border: 'none',
                background: '#059669',
                color: '#FFFFFF',
                padding: '8px 18px',
                borderRadius: 10,
                fontWeight: 700,
                fontSize: 13,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                cursor: 'pointer',
              }}
            >
              <IconRefresh size={15} />
              <span>আবার চেষ্টা করুন</span>
            </button>
          </div>
        )}

        {/* 1. ALL MAIN PACKAGE CARDS TOGETHER FIRST */}
        {!isLoading && !isError && planGroups.length > 0 && (
          <>
            {planGroups.map((group) => {
              const GroupIcon = group.entityType === 'hospital' ? IconBuildingHospital : IconStethoscope
              return (
                <div key={group.entityType} className="pub-pkg-group-wrap">
                  {effectiveEntity === 'all' && (
                    <div className="pub-pkg-group-header">
                      <div className="pub-pkg-group-title-row">
                        <span className="pub-pkg-group-icon">
                          <GroupIcon size={19} stroke={2.1} />
                        </span>
                        <h3 style={{ fontSize: 18, fontWeight: 700, color: '#0F172A', margin: 0, lineHeight: 1.25 }}>
                          {group.title}
                        </h3>
                        <span style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: '#047857',
                          background: '#ECFDF5',
                          border: '1px solid #A7F3D0',
                          padding: '2px 9px',
                          borderRadius: 999,
                        }}>
                          {toBnNum(group.plans.length)}টি
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="pub-pkg-grid">
                    {group.plans.map((plan) => {
                      const displayPrice = isAnnual ? plan.price_annual : plan.price_monthly
                      const isFree = Number(displayPrice) <= 0
                      const guidance = getWhyBuyGuidance(plan, group.entityType)
                      const planTitle = plan.name_bn || plan.name
                      const savings = Number(plan.annual_savings_amount || 0)
                      const enabledFeatures = (plan.features || []).filter((f) => f.is_enabled)

                      return (
                        <div
                          key={`${group.entityType}-${plan.id}`}
                          className={`pub-pkg-card ${plan.is_most_popular ? 'is-popular' : ''} ${plan.is_best_value ? 'has-badge' : ''}`}
                        >
                          {plan.is_most_popular && (
                            <span className="pub-pkg-top-badge">
                              <IconCrown size={13} stroke={2.4} />
                              <span>জনপ্রিয়</span>
                            </span>
                          )}
                          {!plan.is_most_popular && plan.is_best_value && (
                            <span className="pub-pkg-top-badge is-value">
                              সেরা শুরু
                            </span>
                          )}

                          {/* Clean Header: Plan Name + Trial Pill */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                            <h3 style={{ fontSize: 18, fontWeight: 700, color: '#0F172A', margin: 0, lineHeight: 1.25 }}>
                              {planTitle}
                            </h3>
                            {plan.trial_period_days > 0 && (
                              <span style={{
                                fontSize: 11,
                                fontWeight: 700,
                                color: '#0369A1',
                                background: '#E0F2FE',
                                padding: '2px 8px',
                                borderRadius: 999,
                                whiteSpace: 'nowrap',
                                flexShrink: 0,
                              }}>
                                {toBnNum(plan.trial_period_days)} দিন ফ্রি
                              </span>
                            )}
                          </div>

                          {/* Short 1-line Audience Subtitle */}
                          <div style={{
                            fontSize: 12.8,
                            color: '#64748B',
                            fontWeight: 500,
                            marginTop: 5,
                            lineHeight: 1.4,
                          }}>
                            {guidance.audience}
                          </div>

                          {/* Price Block */}
                          <div style={{ marginTop: 16, display: 'flex', alignItems: 'baseline', gap: 5, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 30, fontWeight: 800, color: '#0F172A', lineHeight: 1.1 }}>
                              {formatPriceBn(displayPrice)}
                            </span>
                            {!isFree && (
                              <span style={{ fontSize: 13.5, fontWeight: 600, color: '#64748B' }}>
                                / {isAnnual ? 'বছর' : 'মাস'}
                              </span>
                            )}
                          </div>
                          {isAnnual && !isFree && savings > 0 && (
                            <div style={{ fontSize: 11.8, fontWeight: 600, color: '#059669', marginTop: 4 }}>
                              বছরে {formatPriceBn(savings)} সাশ্রয়
                            </div>
                          )}

                          <div className="pub-pkg-divider" />

                          {/* Clean Feature List (Enabled features only — full comparison is in the matrix below) */}
                          <ul className="pub-pkg-feature-list">
                            {enabledFeatures.length > 0 ? (
                              enabledFeatures.map((feat) => {
                                const quotaText = formatQuotaBadgeBn(feat)
                                return (
                                  <li key={feat.feature_key} className="pub-pkg-feature-item">
                                    <span style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 8,
                                      color: '#334155',
                                      fontWeight: 500,
                                      minWidth: 0,
                                    }}>
                                      <span style={{
                                        width: 17,
                                        height: 17,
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
                                      <span>{getFeatureLabelBn(feat)}</span>
                                    </span>
                                    {quotaText && (
                                      <span style={{
                                        fontSize: 12,
                                        fontWeight: 700,
                                        color: '#059669',
                                        whiteSpace: 'nowrap',
                                        flexShrink: 0,
                                      }}>
                                        {quotaText}
                                      </span>
                                    )}
                                  </li>
                                )
                              })
                            ) : (
                              <li className="pub-pkg-feature-item" style={{ color: '#64748B' }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                  <IconCheck size={14} color="#059669" stroke={2.5} />
                                  <span>বেসিক প্রোফাইল ও বুকিং সুবিধা</span>
                                </span>
                              </li>
                            )}
                          </ul>

                          {/* Clean CTA Button */}
                          <button
                            type="button"
                            className="pub-pkg-cta-btn"
                            onClick={() => handleSelectPlan(plan, group.entityType)}
                          >
                            <span>{isFree ? 'ফ্রি শুরু করুন' : 'প্যাকেজ বেছে নিন'}</span>
                            <IconArrowRight size={16} stroke={2.4} />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}

            {/* 2. UNIFIED COMPARISON MATRIX SECTION BELOW ALL PACKAGES */}
            {(() => {
              const activeMatrixGroup =
                effectiveEntity === 'all'
                  ? (planGroups.find((g) => g.entityType === matrixEntity) || planGroups[0])
                  : planGroups[0]
              if (!activeMatrixGroup || activeMatrixGroup.plans.length <= 1) return null
              const activeMatrixRows = buildComparisonRows(activeMatrixGroup.plans)
              if (activeMatrixRows.length === 0) return null

              return (
                <div className="pub-pkg-table-wrap" style={{ marginTop: 44 }}>
                  <div
                    className="pub-pkg-matrix-header"
                    style={{
                      padding: '16px 20px',
                      borderBottom: '1px solid #F1F5F9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
                        একনজরে প্যাকেজ তুলনা
                      </div>
                      <div style={{ fontSize: 12.8, color: '#64748B', fontWeight: 500, marginTop: 2 }}>
                        কোন প্যাকেজে কী সুবিধা ও কোটা পাবেন তা সহজে মিলিয়ে দেখুন
                      </div>
                    </div>

                    <div
                      className="pub-pkg-matrix-actions"
                      style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}
                    >
                      {effectiveEntity === 'all' && planGroups.length > 1 && (
                        <div className="pub-pkg-matrix-tabs" role="tablist" aria-label="তুলনা ক্যাটাগরি">
                          {planGroups.map((g) => {
                            const TabIcon = g.entityType === 'hospital' ? IconBuildingHospital : IconStethoscope
                            const isActiveTab = activeMatrixGroup.entityType === g.entityType
                            return (
                              <button
                                key={`mx-${g.entityType}`}
                                type="button"
                                role="tab"
                                aria-selected={isActiveTab}
                                className={`pub-pkg-matrix-tab ${isActiveTab ? 'active' : ''}`}
                                onClick={() => setMatrixEntity(g.entityType)}
                              >
                                <TabIcon size={15} stroke={2.1} />
                                <span>{g.entityType === 'hospital' ? 'হাসপাতাল' : 'ডাক্তার'}</span>
                              </button>
                            )
                          })}
                        </div>
                      )}
                      <span
                        className="pub-pkg-matrix-upgrade-pill"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: 12,
                          fontWeight: 700,
                          color: '#059669',
                          background: '#ECFDF5',
                          padding: '5px 11px',
                          borderRadius: 999,
                        }}
                      >
                        <IconShieldCheck size={15} />
                        <span>যেকোনো সময় আপগ্রেডযোগ্য</span>
                      </span>
                    </div>
                  </div>

                  <div className="pub-pkg-mobile-scroll-hint" aria-hidden="true">
                    <span>সব প্যাকেজ দেখতে বামে-ডানে স্ক্রল করুন</span>
                    <IconArrowRight size={13} />
                  </div>

                  <div className="pub-pkg-table-scroll">
                    <table className="pub-pkg-table">
                      <thead>
                        <tr>
                          <th>সুবিধা / ফিচার</th>
                          {activeMatrixGroup.plans.map((p) => (
                            <th key={`th-${activeMatrixGroup.entityType}-${p.id}`} style={{ color: p.is_most_popular ? '#059669' : '#0F172A' }}>
                              <div>{p.name_bn || p.name}</div>
                              <div style={{ fontSize: 12, fontWeight: 600, color: '#64748B', marginTop: 2 }}>
                                {formatPriceBn(isAnnual ? p.price_annual : p.price_monthly)}
                                {(isAnnual ? p.price_annual : p.price_monthly) > 0 && (isAnnual ? '/বছর' : '/মাস')}
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {activeMatrixRows.map((row) => (
                          <tr key={`${activeMatrixGroup.entityType}-${row.key}`}>
                            <td>{row.label}</td>
                            {activeMatrixGroup.plans.map((p) => {
                              const f = (p.features || []).find((item) => item.feature_key === row.key)
                              if (!f || !f.is_enabled) {
                                return (
                                  <td key={`${activeMatrixGroup.entityType}-${p.id}-${row.key}`} style={{ color: '#CBD5E1' }}>
                                    —
                                  </td>
                                )
                              }
                              const q = formatQuotaBadgeBn(f)
                              return (
                                <td key={`${activeMatrixGroup.entityType}-${p.id}-${row.key}`}>
                                  {q ? (
                                    <span style={{ fontWeight: 700, color: '#047857', fontSize: 12.5 }}>{q}</span>
                                  ) : (
                                    <span style={{
                                      width: 22,
                                      height: 22,
                                      borderRadius: '50%',
                                      background: '#DCFCE7',
                                      color: '#059669',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                    }}>
                                      <IconCheck size={13} stroke={2.8} />
                                    </span>
                                  )}
                                </td>
                              )
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            })()}
          </>
        )}
      </div>

      {/* Smart Purchase Login / Role Guidance Modal */}
      {selectedPlanForPopup && typeof document !== 'undefined' && createPortal(
        <div
          className="pub-pkg-modal-overlay"
          onClick={() => setSelectedPlanForPopup(null)}
        >
          <div className="pub-pkg-modal-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              aria-label="বন্ধ করুন"
              onClick={() => setSelectedPlanForPopup(null)}
              style={{
                position: 'absolute',
                top: 14,
                right: 14,
                width: 32,
                height: 32,
                borderRadius: '50%',
                border: 'none',
                background: '#F1F5F9',
                color: '#475569',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <IconX size={17} stroke={2.2} />
            </button>

            <div style={{
              width: 52,
              height: 52,
              borderRadius: 16,
              background: 'linear-gradient(145deg, #ECFDF5 0%, #D1FAE5 100%)',
              border: '1px solid #A7F3D0',
              color: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 14,
            }}>
              {selectedPlanForPopup.entity === 'hospital'
                ? <IconBuildingHospital size={26} stroke={2.1} />
                : <IconStethoscope size={26} stroke={2.1} />}
            </div>

            <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0F172A', margin: '0 0 6px' }}>
              {isAuthenticated
                ? `${selectedPlanForPopup.entity === 'hospital' ? 'হাসপাতাল' : 'ডাক্তার'} অ্যাকাউন্ট প্রয়োজন`
                : 'প্যাকেজটি চালু করতে লগইন করুন'}
            </h3>

            {/* Selected Plan Summary Pill */}
            <div style={{
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: 14,
              padding: '10px 13px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              margin: '12px 0',
            }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A' }}>
                  {selectedPlanForPopup.plan.name_bn || selectedPlanForPopup.plan.name}
                </div>
                <div style={{ fontSize: 11.5, fontWeight: 600, color: '#64748B' }}>
                  {selectedPlanForPopup.entity === 'hospital' ? 'হাসপাতাল সাবস্ক্রিপশন' : 'ডাক্তার সাবস্ক্রিপশন'}
                  {selectedPlanForPopup.plan.trial_period_days > 0
                    ? ` · ${toBnNum(selectedPlanForPopup.plan.trial_period_days)} দিন ফ্রি ট্রায়াল`
                    : ''}
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: 16, fontWeight: 900, color: '#059669' }}>
                  {formatPriceBn(
                    selectedPlanForPopup.cycle === 'annual'
                      ? selectedPlanForPopup.plan.price_annual
                      : selectedPlanForPopup.plan.price_monthly
                  )}
                </div>
                {Number(
                  selectedPlanForPopup.cycle === 'annual'
                    ? selectedPlanForPopup.plan.price_annual
                    : selectedPlanForPopup.plan.price_monthly
                ) > 0 && (
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#64748B' }}>
                    / {selectedPlanForPopup.cycle === 'annual' ? 'বছর' : 'মাস'}
                  </div>
                )}
              </div>
            </div>

            {/* Clear Reassuring Explanation */}
            <div style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
              background: isAuthenticated ? '#FFFBEB' : '#ECFDF5',
              border: `1px solid ${isAuthenticated ? '#FDE68A' : '#A7F3D0'}`,
              borderRadius: 13,
              padding: '10px 12px',
              fontSize: 12.8,
              fontWeight: 500,
              color: isAuthenticated ? '#92400E' : '#065F46',
              lineHeight: 1.5,
              marginBottom: 16,
            }}>
              <IconInfoCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>
                {isAuthenticated ? (
                  <>
                    আপনি বর্তমানে <strong>{getRoleLabelBn(userRole)}</strong> অ্যাকাউন্টে লগইন আছেন। এই প্যাকেজটি শুধুমাত্র{' '}
                    <strong>{selectedPlanForPopup.entity === 'hospital' ? 'হাসপাতাল' : 'ডাক্তার'}</strong> অ্যাকাউন্টের জন্য—প্যাকেজটি কিনতে আপনার{' '}
                    {selectedPlanForPopup.entity === 'hospital' ? 'হাসপাতাল' : 'ডাক্তার'} অ্যাকাউন্টে লগইন অথবা নতুন ফ্রি রেজিস্ট্রেশন করুন।
                  </>
                ) : (
                  <>
                    নিরাপত্তার স্বার্থে পাবলিক পেজ থেকে সরাসরি পেমেন্ট নেওয়া হয় না। আপনার{' '}
                    <strong>{selectedPlanForPopup.entity === 'hospital' ? 'হাসপাতাল' : 'ডাক্তার'}</strong> অ্যাকাউন্টে লগইন করলেই সরাসরি এই প্যাকেজের চেকআউটে চলে যাবেন।
                  </>
                )}
              </span>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              <button
                type="button"
                onClick={handlePopupLogin}
                style={{
                  width: '100%',
                  height: 44,
                  borderRadius: 13,
                  border: 'none',
                  background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                  color: '#FFFFFF',
                  fontSize: 14,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 7,
                  cursor: 'pointer',
                  boxShadow: '0 8px 18px -6px rgba(5, 150, 105, 0.48)',
                }}
              >
                <IconLogin size={18} stroke={2.2} />
                <span>
                  {selectedPlanForPopup.entity === 'hospital'
                    ? 'হাসপাতাল অ্যাকাউন্টে লগইন করুন'
                    : 'ডাক্তার অ্যাকাউন্টে লগইন করুন'}
                </span>
              </button>

              <button
                type="button"
                onClick={handlePopupRegister}
                style={{
                  width: '100%',
                  height: 42,
                  borderRadius: 13,
                  border: '1.3px solid #CBD5E1',
                  background: '#FFFFFF',
                  color: '#0F172A',
                  fontSize: 13.5,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 7,
                  cursor: 'pointer',
                }}
              >
                <IconUserPlus size={17} stroke={2.1} />
                <span>
                  নতুন? ফ্রি {selectedPlanForPopup.entity === 'hospital' ? 'হাসপাতাল' : 'ডাক্তার'} রেজিস্ট্রেশন করুন
                </span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  )
}
