import React, { useState, useEffect, useRef, useCallback, memo } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  IconVideo,
  IconX,
  IconCalendarEvent,
  IconEye,
  IconAlertTriangle,
  IconShieldCheck,
} from '@tabler/icons-react'
import { getMediaUrl, DEFAULT_DOCTOR_AVATAR } from '../../utils/mediaUtils'
import { getDoctorUrl, getBookingUrl } from '../../utils/identifierHelper'
import { useBottomSheetGestures, animateBottomSheetClose } from '../../hooks/useBottomSheetGestures'
import OptimizedImage from './OptimizedImage'
import VerifiedBadge from './VerifiedBadge'
import './telemedicineBadge.css'

export function isDoctorTelemedicineEnabled(doctor) {
  if (!doctor) return false
  const val = doctor.available_telemedicine
  return val === 'yes' || val === true || val === 1 || val === '1'
}

function resolveSpecialtyLabel(doctor) {
  if (!doctor) return 'বিশেষজ্ঞ চিকিৎসক'
  if (typeof doctor.specialty_name === 'string' && doctor.specialty_name.trim()) return doctor.specialty_name.trim()
  if (doctor.specialty && typeof doctor.specialty === 'object') {
    const v = doctor.specialty.name_bn || doctor.specialty.name || doctor.specialty.title_bn || doctor.specialty.title
    if (typeof v === 'string' && v.trim()) return v.trim()
  }
  if (typeof doctor.specialty === 'string' && doctor.specialty.trim()) return doctor.specialty.trim()
  return 'বিশেষজ্ঞ চিকিৎসক'
}

function TelemedicineGuideModal({ doctor, showProfileAction = true, onClose }) {
  const navigate = useNavigate()
  const overlayRef = useRef(null)
  const sheetRef = useRef(null)
  const bodyRef = useRef(null)
  const isExpandedRef = useRef(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const lastDragEndTimeRef = useRef(0)
  const isClosingRef = useRef(false)

  const handleAnimatedClose = useCallback(() => {
    if (isClosingRef.current) return
    isClosingRef.current = true
    animateBottomSheetClose({
      sheetRef,
      overlayRef,
      onDone: () => {
        isClosingRef.current = false
        setIsExpanded(false)
        isExpandedRef.current = false
        if (onClose) onClose()
      },
    })
  }, [onClose])

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleAnimatedClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [handleAnimatedClose])

  useBottomSheetGestures({
    isOpen: true,
    sheetRef,
    overlayRef,
    bodyRef,
    isExpandedRef,
    setIsExpanded,
    lastDragEndTimeRef,
    onClose: handleAnimatedClose,
    handleSelectors: ['.tm-drag-bar', '.tm-modal-header'],
    excludeSelectors: ['.tm-modal-header button', '.tm-modal-footer'],
    backdropAlpha: 0.55,
    mobileOnly: true,
    enableExpand: true,
  })

  const doctorPhoto =
    doctor?.photo || doctor?.photo_url || doctor?.image || doctor?.avatar || doctor?.profile_image
  const doctorName = doctor?.name || doctor?.doctor_name || doctor?.name_bn || 'বিশেষজ্ঞ চিকিৎসক'
  const specialty = resolveSpecialtyLabel(doctor)
  const profileUrl = doctor?.url || getDoctorUrl(doctor)
  const bookingUrl = doctor?.booking_url || getBookingUrl(doctor)

  const handleBook = (e) => {
    e.stopPropagation()
    onClose()
    navigate(bookingUrl)
  }

  const handleViewProfile = (e) => {
    e.stopPropagation()
    onClose()
    navigate(profileUrl, { state: { initialDoctor: doctor } })
  }

  const modalContent = (
    <div
      ref={overlayRef}
      className="tm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="টেলিমেডিসিন পরামর্শ নির্দেশনা"
      onClick={(e) => {
        e.stopPropagation()
        handleAnimatedClose()
      }}
    >
      <div
        ref={sheetRef}
        className={`tm-modal-card ${isExpanded ? 'is-expanded' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="tm-drag-bar"
          onClick={() => {
            if (Date.now() - lastDragEndTimeRef.current < 250) return
            const next = !isExpandedRef.current
            setIsExpanded(next)
            isExpandedRef.current = next
            if (sheetRef.current) {
              sheetRef.current.style.transition = 'height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1)'
              sheetRef.current.style.height = next ? '92dvh' : '70dvh'
              sheetRef.current.style.maxHeight = next ? '92dvh' : '70dvh'
            }
          }}
        >
          <span />
        </div>

        {/* Header */}
        <div className="tm-modal-header">
          <div className="tm-modal-head-left">
            <div className="tm-modal-emblem">
              <IconVideo size={20} stroke={2.1} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h3 className="tm-modal-title">টেলিমেডিসিন পরামর্শ নির্দেশনা</h3>
              <p className="tm-modal-sub">অনলাইন ভিডিও কনসালটেশন গাইড</p>
            </div>
          </div>

          <button
            type="button"
            className="tm-modal-close"
            onClick={(e) => {
              e.stopPropagation()
              handleAnimatedClose()
            }}
            aria-label="বন্ধ করুন"
          >
            <IconX size={17} stroke={2.2} />
          </button>
        </div>

        {/* Body */}
        <div ref={bodyRef} className="tm-modal-body">
          {/* Doctor Mini Card */}
          <div className="tm-doc-strip">
            <div className="tm-doc-avatar">
              <OptimizedImage
                src={doctorPhoto ? getMediaUrl(doctorPhoto, DEFAULT_DOCTOR_AVATAR) : DEFAULT_DOCTOR_AVATAR}
                fallback={DEFAULT_DOCTOR_AVATAR}
                alt={doctorName}
                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }}
              />
            </div>

            <div className="tm-doc-info">
              <div className="tm-doc-name-row">
                <span className="tm-doc-name">{doctorName}</span>
                <VerifiedBadge size={16} title="ভেরিফায়েড চিকিৎসক" />
              </div>
              <div className="tm-doc-spec">{specialty}</div>
            </div>

            <span className="tm-doc-live-chip">
              <span className="tm-doc-live-dot" />
              টেলিমেডিসিন সক্রিয়
            </span>
          </div>

          {/* 3-Step Guide */}
          <div>
            <h4 className="tm-steps-heading">
              <IconShieldCheck size={15} color="#00B875" />
              <span>কিভাবে অনলাইন পরামর্শ নেবেন</span>
            </h4>
            <div className="tm-steps-list">
              <div className="tm-step-item">
                <span className="tm-step-num">১</span>
                <div>
                  <div className="tm-step-title">অ্যাপয়েন্টমেন্ট বুক করুন</div>
                  <div className="tm-step-desc">
                    নিচের বাটন থেকে ডাক্তারের সময়সূচি ও চেম্বার দেখে আপনার অ্যাপয়েন্টমেন্ট নিশ্চিত করুন।
                  </div>
                </div>
              </div>

              <div className="tm-step-item">
                <span className="tm-step-num">২</span>
                <div>
                  <div className="tm-step-title">পূর্বপ্রস্তুতি ও রিপোর্ট হাতের কাছে রাখুন</div>
                  <div className="tm-step-desc">
                    ভালো ইন্টারনেট সংযোগ, পূর্ববর্তী প্রেসক্রিপশন, ওষুধের তালিকা এবং টেস্ট রিপোর্ট প্রস্তুত রাখুন।
                  </div>
                </div>
              </div>

              <div className="tm-step-item">
                <span className="tm-step-num">৩</span>
                <div>
                  <div className="tm-step-title">অনলাইন পরামর্শ ও ডিজিটাল প্রেসক্রিপশন</div>
                  <div className="tm-step-desc">
                    নির্ধারিত সময়ে ডাক্তারের সাথে অনলাইন পরামর্শ সম্পন্ন করুন এবং ডিজিটাল প্রেসক্রিপশন সংগ্রহ করুন।
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Clinical Emergency Disclaimer */}
          <div className="tm-disclaimer">
            <IconAlertTriangle size={17} stroke={2.1} />
            <span>
              <strong>জরুরি সতর্কতা:</strong> তীব্র বুকে ব্যথা, শ্বাসকষ্ট, অজ্ঞান হয়ে যাওয়া বা গুরুতর দুর্ঘটনায় টেলিমেডিসিনের অপেক্ষা না করে দ্রুত নিকটস্থ হাসপাতালের জরুরি বিভাগে যোগাযোগ করুন।
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="tm-modal-footer">
          {showProfileAction ? (
            <button type="button" className="tm-btn-secondary" onClick={handleViewProfile}>
              <IconEye size={16} />
              <span>প্রোফাইল দেখুন</span>
            </button>
          ) : (
            <button
              type="button"
              className="tm-btn-secondary"
              onClick={(e) => {
                e.stopPropagation()
                handleAnimatedClose()
              }}
            >
              <span>বন্ধ করুন</span>
            </button>
          )}

          <button type="button" className="tm-btn-primary" onClick={handleBook}>
            <IconCalendarEvent size={16} />
            <span>অ্যাপয়েন্টমেন্ট নিন</span>
          </button>
        </div>
      </div>
    </div>
  )

  return createPortal(modalContent, document.body)
}

function TelemedicineBadgeButton({
  doctor,
  size = 'md',
  showProfileAction = true,
  className = '',
  style = undefined,
}) {
  const [open, setOpen] = useState(false)

  if (!isDoctorTelemedicineEnabled(doctor)) return null

  const iconSize = size === 'sm' ? 14 : size === 'lg' ? 18 : 16

  return (
    <>
      <button
        type="button"
        className={`tm-icon-btn is-${size} ${className}`}
        style={style}
        title="অনলাইন ভিডিও পরামর্শ (টেলিমেডিসিন) — বিস্তারিত দেখতে ক্লিক করুন"
        aria-label="টেলিমেডিসিন পরামর্শ নির্দেশনা দেখুন"
        onClick={(e) => {
          e.stopPropagation()
          e.preventDefault()
          setOpen(true)
        }}
      >
        <IconVideo size={iconSize} stroke={2.1} />
      </button>

      {open && (
        <TelemedicineGuideModal
          doctor={doctor}
          showProfileAction={showProfileAction}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}

export default memo(TelemedicineBadgeButton)
