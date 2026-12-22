import React, { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Button, Form } from 'react-bootstrap'
import StarRating from './StarRating'
import { useCreateReview, useUpdateReview } from '../../features/reviews/useReviews'
import { normalizeReviewPayload, getReviewErrorMessage } from '../../features/reviews/mappers'
import { RATING_LABELS } from '../../features/reviews/constants'
import { useBottomSheetGestures, animateBottomSheetClose } from '../../hooks/useBottomSheetGestures'
import {
  Sparkles,
  Users,
  Clock,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  Info,
  Building2,
  Stethoscope,
  X,
} from 'lucide-react'
import { useDialog } from '../../hooks/useDialog'
import { DIALOG_MESSAGES } from '../../utils/dialogMessages'

const MAX_REVIEW_WORDS = 100
const MAX_REVIEW_CHARS = 700

const countWords = (text) => {
  const trimmed = (text || '').trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).filter(Boolean).length
}

const toBnDigits = (num) => String(num).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d] || d)

/**
 * Enterprise Review Form Modal — Fully Localized for Bengali UX
 * Supports dedicated workflows for both Doctor consultations and Hospital facility reviews.
 * Handles sub-dimension ratings, draft recovery, validation, and 48-hour editing.
 */
export default function ReviewFormModal({
  show,
  onHide,
  reviewType = 'doctor',
  appointment = null,
  doctor = null,
  hospital = null,
  existingReview = null,
  review = null,
  onSuccess = null,
}) {
  const validExistingReview = existingReview && (existingReview.id || existingReview.public_id) ? existingReview : null
  const validReviewProp = review && (review.id || review.public_id) ? review : null
  const activeExistingReview = validExistingReview || validReviewProp
  const isEditing = Boolean(activeExistingReview)

  const activeReviewType = activeExistingReview?.review_type || reviewType || (hospital && !doctor ? 'hospital' : 'doctor')
  const isHospital = activeReviewType === 'hospital'

  const entityId = isHospital
    ? (hospital?.id || hospital?.public_id || appointment?.hospital_id || 'hosp')
    : (doctor?.id || doctor?.public_id || appointment?.id || 'doc')
  const draftStorageKey = `review_draft_${activeReviewType}_${entityId}`

  const { showSuccess, showError } = useDialog()

  // Form State
  const [rating, setRating] = useState(5)
  const [cleanlinessRating, setCleanlinessRating] = useState(0)
  const [staffRating, setStaffRating] = useState(0)
  const [waitTimeRating, setWaitTimeRating] = useState(0)
  const [title, setTitle] = useState('')
  const [comment, setComment] = useState('')
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [editReason, setEditReason] = useState('')
  const [errors, setErrors] = useState({})

  const createReviewMutation = useCreateReview()
  const updateReviewMutation = useUpdateReview()
  const isSubmitting = createReviewMutation.isPending || updateReviewMutation.isPending

  const overlayRef = useRef(null)
  const sheetRef = useRef(null)
  const bodyRef = useRef(null)
  const isExpandedRef = useRef(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const lastDragEndTimeRef = useRef(0)
  const isClosingRef = useRef(false)

  const handleAnimatedClose = useCallback(() => {
    if (isSubmitting || isClosingRef.current) return
    isClosingRef.current = true
    animateBottomSheetClose({
      sheetRef,
      overlayRef,
      onDone: () => {
        isClosingRef.current = false
        setIsExpanded(false)
        isExpandedRef.current = false
        if (onHide) onHide()
      },
    })
  }, [isSubmitting, onHide])

  // Reset expansion/closing state when opening + lock body scroll + Escape to close
  useEffect(() => {
    if (!show) return
    isClosingRef.current = false
    setIsExpanded(false)
    isExpandedRef.current = false

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        handleAnimatedClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [show, isSubmitting, handleAnimatedClose])

  // YouTube-style 2-stage snap (70dvh <-> 92dvh) & scroll-aware drag gestures (identical to Home search modal)
  useBottomSheetGestures({
    isOpen: show,
    sheetRef,
    overlayRef,
    bodyRef,
    isExpandedRef,
    setIsExpanded,
    lastDragEndTimeRef,
    onClose: handleAnimatedClose,
    handleSelectors: ['.review-sheet-drag-zone', '.review-sheet-header'],
    excludeSelectors: ['.review-sheet-header button', '.review-sheet-footer'],
    backdropAlpha: 0.55,
    mobileOnly: true,
    enableExpand: true,
  })

  // Initialize or recover draft state
  useEffect(() => {
    if (!show) return

    if (activeExistingReview) {
      setRating(Number(activeExistingReview.rating) || 5)
      setCleanlinessRating(Number(activeExistingReview.cleanliness_rating) || 0)
      setStaffRating(Number(activeExistingReview.staff_rating) || 0)
      setWaitTimeRating(Number(activeExistingReview.wait_time_rating) || 0)
      setTitle(activeExistingReview.title || '')
      setComment(activeExistingReview.comment || '')
      setIsAnonymous(Boolean(activeExistingReview.is_anonymous))
      setEditReason('')
      setErrors({})
    } else {
      // Check for saved draft in sessionStorage
      try {
        const savedDraft = sessionStorage.getItem(draftStorageKey)
        if (savedDraft) {
          const parsed = JSON.parse(savedDraft)
          setRating(Number(parsed.rating) || 5)
          setCleanlinessRating(Number(parsed.cleanliness_rating) || 0)
          setStaffRating(Number(parsed.staff_rating) || 0)
          setWaitTimeRating(Number(parsed.wait_time_rating) || 0)
          setTitle(parsed.title || '')
          setComment(parsed.comment || '')
          setIsAnonymous(Boolean(parsed.is_anonymous))
        } else {
          setRating(5)
          setCleanlinessRating(0)
          setStaffRating(0)
          setWaitTimeRating(0)
          setTitle('')
          setComment('')
          setIsAnonymous(false)
        }
      } catch (e) {
        setRating(5)
      }
      setEditReason('')
      setErrors({})
    }
  }, [show, activeExistingReview, draftStorageKey])

  // Save draft on change if not editing
  const handleFieldChange = useCallback(
    (field, value) => {
      if (!isEditing) {
        try {
          const currentDraft = {
            rating: field === 'rating' ? value : rating,
            cleanliness_rating: field === 'cleanliness_rating' ? value : cleanlinessRating,
            staff_rating: field === 'staff_rating' ? value : staffRating,
            wait_time_rating: field === 'wait_time_rating' ? value : waitTimeRating,
            title: field === 'title' ? value : title,
            comment: field === 'comment' ? value : comment,
            is_anonymous: field === 'is_anonymous' ? value : isAnonymous,
          }
          sessionStorage.setItem(draftStorageKey, JSON.stringify(currentDraft))
        } catch (e) {}
      }

      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: null }))
      }
    },
    [isEditing, draftStorageKey, rating, cleanlinessRating, staffRating, waitTimeRating, title, comment, isAnonymous, errors]
  )

  const validateForm = () => {
    const errs = {}

    if (!rating || rating < 1 || rating > 5) {
      errs.rating = 'অনুগ্রহ করে ১ থেকে ৫ তারকার মধ্যে একটি রেটিং নির্বাচন করুন।'
    }

    const trimmedComment = comment.trim()
    const wordCount = countWords(trimmedComment)
    if (!trimmedComment || wordCount < 1) {
      errs.comment = 'অনুগ্রহ করে অন্তত ১টি শব্দে আপনার মতামত লিখুন।'
    } else if (trimmedComment.length < 2) {
      errs.comment = 'মতামত অন্তত ২ অক্ষরের হতে হবে।'
    } else if (wordCount > MAX_REVIEW_WORDS) {
      errs.comment = `মতামত সর্বোচ্চ ${toBnDigits(MAX_REVIEW_WORDS)} শব্দের মধ্যে লিখুন (এখন ${toBnDigits(wordCount)} শব্দ)।`
    } else if (trimmedComment.length > MAX_REVIEW_CHARS) {
      errs.comment = `মতামত সর্বোচ্চ ${toBnDigits(MAX_REVIEW_CHARS)} অক্ষরের মধ্যে লিখুন।`
    }

    if (title && title.length > 150) {
      errs.title = 'শিরোনাম ১৫০ অক্ষরের বেশি হতে পারবে না।'
    }

    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting) return
    if (!validateForm()) return

    try {
      if (isEditing) {
        const updatePayload = {
          rating: Number(rating),
          cleanliness_rating: cleanlinessRating > 0 ? Number(cleanlinessRating) : null,
          staff_rating: staffRating > 0 ? Number(staffRating) : null,
          wait_time_rating: waitTimeRating > 0 ? Number(waitTimeRating) : null,
          title: title.trim() || null,
          comment: comment.trim(),
          is_anonymous: Boolean(isAnonymous),
          edit_reason: editReason.trim() ? editReason.trim() : undefined,
        }

        const identifier = activeExistingReview?.public_id || activeExistingReview?.id
        await updateReviewMutation.mutateAsync({ identifier, data: updatePayload })
        showSuccess({
          title: DIALOG_MESSAGES.REVIEW_UPDATE_SUCCESS.title,
          message: DIALOG_MESSAGES.REVIEW_UPDATE_SUCCESS.message,
        })
      } else {
        const createPayload = normalizeReviewPayload({
          review_type: activeReviewType,
          appointment_id: appointment?.id,
          appointment_public_id: appointment?.public_id,
          doctor_id: isHospital ? undefined : (doctor?.id || appointment?.doctor_id || appointment?.doctor?.id),
          doctor_public_id: isHospital ? undefined : (doctor?.public_id || appointment?.doctor?.public_id),
          hospital_id: isHospital ? (hospital?.id || appointment?.hospital_id || appointment?.chamber?.hospital_id) : undefined,
          hospital_public_id: isHospital ? (hospital?.public_id || appointment?.hospital_public_id || appointment?.chamber?.hospital?.public_id) : undefined,
          rating,
          cleanliness_rating: cleanlinessRating > 0 ? cleanlinessRating : null,
          staff_rating: staffRating > 0 ? staffRating : null,
          wait_time_rating: waitTimeRating > 0 ? waitTimeRating : null,
          title: title.trim() || null,
          comment: comment.trim(),
          is_anonymous: isAnonymous,
        })

        await createReviewMutation.mutateAsync(createPayload)
        showSuccess({
          title: DIALOG_MESSAGES.REVIEW_CREATE_SUCCESS.title,
          message: DIALOG_MESSAGES.REVIEW_CREATE_SUCCESS.message,
        })
        sessionStorage.removeItem(draftStorageKey)
      }

      if (onSuccess) onSuccess()
      animateBottomSheetClose({
        sheetRef,
        overlayRef,
        onDone: () => {
          isClosingRef.current = false
          setIsExpanded(false)
          isExpandedRef.current = false
          if (onHide) onHide()
        },
      })
    } catch (err) {
      const serverMessage = getReviewErrorMessage(err)
      
      // Auto-populate inline field errors if backend returned 422
      if (err?.response?.status === 422 && err.response.data?.errors) {
        const backendErrors = err.response.data.errors
        const inline = {}
        if (backendErrors.comment?.[0]) inline.comment = backendErrors.comment[0]
        if (backendErrors.rating?.[0]) inline.rating = backendErrors.rating[0]
        if (backendErrors.title?.[0]) inline.title = backendErrors.title[0]
        setErrors((prev) => ({ ...prev, ...inline }))
      } else {
        showError({
          title: DIALOG_MESSAGES.ERROR.title,
          message: serverMessage,
        })
      }
    }
  }

  const doctorName =
    doctor?.name ||
    doctor?.name_bn ||
    appointment?.doctor?.name ||
    appointment?.doctor_name ||
    activeExistingReview?.doctor?.name ||
    'ডাক্তার'

  const hospitalName =
    hospital?.name ||
    hospital?.name_bn ||
    appointment?.chamber?.hospital?.name ||
    appointment?.hospital_name ||
    activeExistingReview?.hospital?.name ||
    'হাসপাতাল'

  const targetTitle = isHospital ? hospitalName : `ডাঃ ${doctorName}`
  const targetSubtitle = isHospital
    ? (hospital?.address || hospital?.district?.name || 'হাসপাতাল ও চিকিৎসাকেন্দ্র')
    : (doctor?.specialty?.name || appointment?.specialty_name || 'ক্লিনিক্যাল কনসালটেশন')

  if (!show || typeof document === 'undefined') return null

  return createPortal(
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        .review-sheet-overlay {
          position: fixed;
          inset: 0;
          background-color: rgba(15, 23, 42, 0.55);
          z-index: 1090;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: reviewOverlayFadeIn 0.24s ease-out;
          padding: 20px;
          font-family: 'Hind Siliguri', sans-serif;
        }
        @keyframes reviewOverlayFadeIn {
          from { background-color: rgba(15, 23, 42, 0); }
          to { background-color: rgba(15, 23, 42, 0.55); }
        }
        .review-sheet-container {
          background: #FFFFFF;
          width: 100%;
          max-width: 720px;
          max-height: 88vh;
          border-radius: 24px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          box-shadow: 0 25px 60px rgba(0, 0, 0, 0.28);
          animation: reviewModalScale 0.25s cubic-bezier(0.165, 0.84, 0.44, 1);
          will-change: transform;
        }
        @keyframes reviewModalScale {
          from { opacity: 0; transform: scale(0.95) translateY(10px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .review-sheet-drag-zone {
          display: none;
          width: 100%;
          align-items: center;
          justify-content: center;
          padding: 10px 0 4px 0;
          cursor: grab;
          background: #FFFFFF;
          flex-shrink: 0;
          touch-action: none;
          user-select: none;
        }
        .review-sheet-drag-bar {
          width: 42px;
          height: 4.5px;
          border-radius: 999px;
          background: #CBD5E1;
        }
        .review-sheet-header {
          padding: 20px 24px 12px 24px;
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          flex-shrink: 0;
          border-bottom: 1px solid #F1F5F9;
        }
        .review-modal-form {
          display: flex;
          flex-direction: column;
          flex: 1;
          min-height: 0;
          overflow: hidden;
        }
        .review-sheet-body {
          flex: 1 1 auto;
          min-height: 0;
          overflow-y: auto;
          overscroll-behavior: contain;
          -webkit-overflow-scrolling: touch;
          padding: 16px 24px;
        }
        .review-sheet-footer {
          flex-shrink: 0;
          padding: 14px 24px 18px 24px;
          border-top: 1px solid #F1F5F9;
          background: #FFFFFF;
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 10px;
        }
        .review-close-btn {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          border: 1px solid #E2E8F0;
          background: #F8FAFC;
          color: #475569;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          cursor: pointer;
          transition: background 0.15s ease, color 0.15s ease;
        }
        .review-close-btn:hover {
          background: #F1F5F9;
          color: #0F172A;
        }
        @media (max-width: 767.98px) {
          .review-sheet-overlay {
            padding: 0 !important;
            align-items: flex-end !important;
            touch-action: none;
            overscroll-behavior: none;
            overscroll-behavior-y: none;
          }
          .review-sheet-container {
            max-width: 100% !important;
            height: 70vh !important;
            height: 70dvh !important;
            max-height: 72dvh !important;
            border-radius: 20px 20px 0 0 !important;
            animation: reviewSheetSlideUp 0.28s cubic-bezier(0.22, 1, 0.36, 1) !important;
            overscroll-behavior: none;
            overscroll-behavior-y: none;
            transition: height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1);
          }
          .review-sheet-container.is-expanded {
            height: 92vh !important;
            height: 92dvh !important;
            max-height: 94dvh !important;
          }
          @keyframes reviewSheetSlideUp {
            from { transform: translateY(100%); }
            to { transform: translateY(0); }
          }
          .review-sheet-drag-zone {
            display: flex !important;
          }
          .review-sheet-header {
            padding: 6px 16px 12px 16px !important;
            cursor: grab;
            touch-action: none;
            user-select: none;
          }
          .review-sheet-body {
            padding: 14px 16px 16px 16px !important;
            touch-action: pan-y;
          }
          .review-sheet-footer {
            padding: 12px 16px max(14px, env(safe-area-inset-bottom)) 16px !important;
          }
          .review-sheet-footer .review-cancel-btn {
            flex: 0 0 auto !important;
            padding: 10px 18px !important;
          }
          .review-sheet-footer .review-submit-btn {
            flex: 1 1 auto !important;
            justify-content: center !important;
            padding: 10px 18px !important;
          }
        }
      ` }} />

      <div
        ref={overlayRef}
        className="review-sheet-overlay"
        onClick={handleAnimatedClose}
        role="dialog"
        aria-modal="true"
      >
        <div
          ref={sheetRef}
          className={`review-sheet-container ${isExpanded ? 'is-expanded' : ''}`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Drag Indicator Handle Bar (Swipe down to dismiss, tap to expand/collapse) */}
          <div
            className="review-sheet-drag-zone"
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
            <div className="review-sheet-drag-bar" />
          </div>

          <div className="review-sheet-header">
            <div style={{ minWidth: 0 }}>
              <h5 className="fw-bold text-dark mb-0 mb-md-1" style={{ fontSize: '1.08rem', lineHeight: 1.3 }}>
                {isEditing
                  ? (isHospital ? 'হাসপাতাল রিভিউ পরিবর্তন করুন' : 'আপনার রিভিউ পরিবর্তন করুন')
                  : (isHospital ? 'হাসপাতালের অভিজ্ঞতা শেয়ার করুন' : 'ডাক্তার দেখানোর অভিজ্ঞতা শেয়ার করুন')}
              </h5>
              <div className="text-muted small d-none d-md-block">
                {isHospital
                  ? 'আপনার সৎ মতামত অন্য রোগীদের সঠিক চিকিৎসাকেন্দ্র ও হাসপাতাল নির্বাচন করতে সাহায্য করবে।'
                  : 'আপনার সৎ মতামত অন্য রোগীদের সঠিক ডাক্তার নির্বাচন করতে সাহায্য করবে।'}
              </div>
            </div>
            {!isSubmitting && (
              <button
                type="button"
                className="review-close-btn"
                onClick={handleAnimatedClose}
                aria-label="বন্ধ করুন"
              >
                <X size={18} strokeWidth={2.2} />
              </button>
            )}
          </div>

          <Form onSubmit={handleSubmit} className="review-modal-form">
            <div ref={bodyRef} className="review-sheet-body">
          {/* Informational Card — Full on Desktop, Sleek 1-line Hint on Mobile */}
          <div className="d-none d-md-block p-3 rounded-3 bg-info-subtle border border-info-subtle mb-3">
            <div className="fw-bold text-dark small d-flex align-items-center gap-2 mb-2">
              <Info size={16} className="text-primary flex-shrink-0" />
              আপনার মতামত কেন গুরুত্বপূর্ণ?
            </div>
            <ul className="mb-0 ps-3 extra-small text-secondary lh-lg" style={{ fontSize: '0.82rem' }}>
              <li>
                {isHospital
                  ? 'আপনার অভিজ্ঞতা অন্য রোগীদের মানসম্মত হাসপাতাল ও স্বাস্থ্যসেবা নির্বাচন করতে সাহায্য করবে।'
                  : 'আপনার অভিজ্ঞতা অন্য রোগীদের সঠিক ডাক্তার নির্বাচন করতে সাহায্য করবে।'}
              </li>
              <li>
                {isHospital
                  ? 'হাসপাতালে সেবাগ্রহণকারী রোগী বা অভিভাবকগণ তাদের বাস্তব অভিজ্ঞতা তুলে ধরতে পারেন।'
                  : 'শুধুমাত্র সম্পন্ন অ্যাপয়েন্টমেন্টের রোগীরাই রিভিউ দিতে পারেন।'}
              </li>
              <li>অসত্য, অপমানজনক বা বিভ্রান্তিকর তথ্য প্রদান থেকে বিরত থাকুন।</li>
            </ul>
          </div>

          {/* Target Info Subheader */}
          <div className="p-2 p-md-3 rounded-3 bg-light border border-light-subtle d-flex align-items-center gap-3 mb-3 mb-md-4">
            <div
              className={`rounded-circle ${isHospital ? 'bg-success-subtle text-success' : 'bg-primary-subtle text-primary'} fw-bold d-flex align-items-center justify-content-center flex-shrink-0`}
              style={{ width: '40px', height: '40px', fontSize: '1.05rem' }}
            >
              {isHospital ? <Building2 size={20} /> : <Stethoscope size={20} />}
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="fw-bold text-dark text-truncate" style={{ fontSize: '0.95rem' }}>{targetTitle}</div>
              <div className="text-muted text-truncate" style={{ fontSize: '0.78rem' }}>
                {targetSubtitle}
              </div>
            </div>
          </div>

          {/* Primary Overall Star Rating */}
          <div className="text-center mb-3 mb-md-4 p-3 rounded-4 bg-primary-subtle border border-primary-subtle">
            <label className="fw-bold text-dark d-block mb-1" style={{ fontSize: '0.95rem' }}>
              {isHospital ? 'হাসপাতালের সেবা ও পরিবেশ সম্পর্কে আপনার রেটিং' : 'আপনার সামগ্রিক অভিজ্ঞতা কেমন ছিল?'} <span className="text-danger">*</span>
            </label>
            <div className="text-muted small mb-2 d-none d-md-block">
              {isHospital
                ? 'এই হাসপাতালের চিকিৎসা পরিবেশ ও সার্বিক সেবার ভিত্তিতে রেটিং দিন।'
                : 'এই ডাক্তারের সেবা সম্পর্কে আপনার অভিজ্ঞতার ভিত্তিতে রেটিং দিন।'}
            </div>
            <StarRating
              rating={rating}
              size={30}
              readOnly={false}
              onChange={(val) => {
                setRating(val)
                handleFieldChange('rating', val)
              }}
              className="justify-content-center my-1"
            />
            <div className="fw-bold text-primary small mt-1">
              {RATING_LABELS[rating] || 'রেটিং নির্বাচন করুন'}
            </div>
            {errors.rating && <div className="text-danger small mt-1">{errors.rating}</div>}
          </div>

          {/* Sub-Dimension Clinical / Facility Metrics (Optional) - Only for Hospital Reviews */}
          {Boolean(isHospital) && (
            <div className="mb-3 mb-md-4">
              <label className="fw-bold text-dark small d-block mb-2">
                বিস্তারিত মূল্যায়ন <span className="text-muted fw-normal">(ঐচ্ছিক)</span>
              </label>
              <div className="row g-2 g-md-3">
                {/* Cleanliness */}
                <div className="col-12 col-md-4">
                  <div className="px-3 py-2 p-md-3 rounded-3 border border-light-subtle bg-white h-100 d-flex flex-row flex-md-column align-items-center justify-content-between text-md-center gap-2">
                    <div className="text-start text-md-center">
                      <div className="d-flex align-items-center justify-content-start justify-content-md-center gap-1 text-primary small fw-semibold mb-0 mb-md-1">
                        <Sparkles size={14} />
                        পরিচ্ছন্নতা ও পরিবেশ
                      </div>
                      <div className="extra-small text-muted d-none d-md-block mb-2" style={{ fontSize: '0.75rem' }}>
                        হাসপাতাল প্রাঙ্গণ ও ওয়ার্ড কতটা পরিষ্কার ছিল?
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      <StarRating
                        rating={cleanlinessRating}
                        size={18}
                        readOnly={false}
                        onChange={(val) => {
                          setCleanlinessRating(val)
                          handleFieldChange('cleanliness_rating', val)
                        }}
                        className="justify-content-end justify-content-md-center my-0 my-md-1"
                      />
                      <div className="extra-small text-muted mt-1 d-none d-md-block" style={{ fontSize: '0.75rem' }}>
                        {cleanlinessRating > 0 ? `${cleanlinessRating} তারকা` : 'রেটিং দিন'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Staff Behavior */}
                <div className="col-12 col-md-4">
                  <div className="px-3 py-2 p-md-3 rounded-3 border border-light-subtle bg-white h-100 d-flex flex-row flex-md-column align-items-center justify-content-between text-md-center gap-2">
                    <div className="text-start text-md-center">
                      <div className="d-flex align-items-center justify-content-start justify-content-md-center gap-1 text-success small fw-semibold mb-0 mb-md-1">
                        <Users size={14} />
                        স্টাফদের ব্যবহার
                      </div>
                      <div className="extra-small text-muted d-none d-md-block mb-2" style={{ fontSize: '0.75rem' }}>
                        নার্স, রিসেপশন ও কর্মীদের আচরণ কেমন ছিল?
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      <StarRating
                        rating={staffRating}
                        size={18}
                        readOnly={false}
                        onChange={(val) => {
                          setStaffRating(val)
                          handleFieldChange('staff_rating', val)
                        }}
                        className="justify-content-end justify-content-md-center my-0 my-md-1"
                      />
                      <div className="extra-small text-muted mt-1 d-none d-md-block" style={{ fontSize: '0.75rem' }}>
                        {staffRating > 0 ? `${staffRating} তারকা` : 'রেটিং দিন'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Wait Time */}
                <div className="col-12 col-md-4">
                  <div className="px-3 py-2 p-md-3 rounded-3 border border-light-subtle bg-white h-100 d-flex flex-row flex-md-column align-items-center justify-content-between text-md-center gap-2">
                    <div className="text-start text-md-center">
                      <div className="d-flex align-items-center justify-content-start justify-content-md-center gap-1 text-info small fw-semibold mb-0 mb-md-1">
                        <Clock size={14} />
                        অপেক্ষার সময়
                      </div>
                      <div className="extra-small text-muted d-none d-md-block mb-2" style={{ fontSize: '0.75rem' }}>
                        টিকিট, টেস্ট বা সেবা পেতে কেমন সময় লেগেছে?
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      <StarRating
                        rating={waitTimeRating}
                        size={18}
                        readOnly={false}
                        onChange={(val) => {
                          setWaitTimeRating(val)
                          handleFieldChange('wait_time_rating', val)
                        }}
                        className="justify-content-end justify-content-md-center my-0 my-md-1"
                      />
                      <div className="extra-small text-muted mt-1 d-none d-md-block" style={{ fontSize: '0.75rem' }}>
                        {waitTimeRating > 0 ? `${waitTimeRating} তারকা` : 'রেটিং দিন'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Title (Optional) */}
          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold text-dark small">
              সংক্ষেপে আপনার মতামত <span className="text-muted fw-normal">(ঐচ্ছিক)</span>
            </Form.Label>
            <Form.Control
              type="text"
              placeholder="যেমন: খুব ভালো চিকিৎসা ও আন্তরিক ব্যবহার"
              value={title}
              maxLength={150}
              onChange={(e) => {
                setTitle(e.target.value)
                handleFieldChange('title', e.target.value)
              }}
              isInvalid={Boolean(errors.title)}
              className="rounded-3"
            />
            {errors.title && <Form.Control.Feedback type="invalid">{errors.title}</Form.Control.Feedback>}
          </Form.Group>

          {/* Detailed Comment (Required) */}
          {(() => {
            const wordCount = countWords(comment)
            const isOverLimit = wordCount > MAX_REVIEW_WORDS || comment.length > MAX_REVIEW_CHARS
            const isValidCount = wordCount >= 1 && !isOverLimit
            return (
              <Form.Group className="mb-3">
                <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                  <Form.Label className="fw-semibold text-dark small mb-0" style={{ whiteSpace: 'nowrap' }}>
                    আপনার মতামত <span className="text-danger">*</span>
                  </Form.Label>
                  <span
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: isOverLimit ? '#FEF2F2' : isValidCount ? '#ECFDF5' : '#F1F5F9',
                      color: isOverLimit ? '#DC2626' : isValidCount ? '#059669' : '#64748B',
                    }}
                  >
                    {toBnDigits(wordCount)} / {toBnDigits(MAX_REVIEW_WORDS)} শব্দ
                  </span>
                </div>
                <Form.Control
                  as="textarea"
                  rows={3}
                  placeholder={isHospital ? 'হাসপাতালের সেবা ও পরিবেশ কেমন লেগেছে লিখুন...' : 'ডাক্তারের ব্যবহার ও চিকিৎসা কেমন লেগেছে লিখুন...'}
                  value={comment}
                  maxLength={MAX_REVIEW_CHARS}
                  onChange={(e) => {
                    setComment(e.target.value)
                    handleFieldChange('comment', e.target.value)
                  }}
                  isInvalid={Boolean(errors.comment) || isOverLimit}
                  className="rounded-3 lh-base"
                  style={{ fontSize: '0.9rem', resize: 'none' }}
                />
                {errors.comment && <Form.Control.Feedback type="invalid">{errors.comment}</Form.Control.Feedback>}
                {!errors.comment && isOverLimit && (
                  <div className="text-danger mt-1" style={{ fontSize: '0.78rem' }}>
                    সর্বোচ্চ {toBnDigits(MAX_REVIEW_WORDS)} শব্দের মধ্যে লিখুন।
                  </div>
                )}
              </Form.Group>
            )
          })()}

          {/* Edit Reason (When editing) */}
          {isEditing && (
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold text-dark small">
                সম্পাদনের কারণ <span className="text-muted fw-normal">(ঐচ্ছিক)</span>
              </Form.Label>
              <Form.Control
                type="text"
                placeholder="যেমন: ফলোআপ সাক্ষাতের পর রিভিউ আপডেট করা হলো"
                value={editReason}
                maxLength={200}
                onChange={(e) => setEditReason(e.target.value)}
                className="rounded-3"
              />
            </Form.Group>
          )}

          {/* Anonymous Patient Toggle Row — Clean & Compact */}
          <label
            htmlFor="anonymous-review-switch"
            className="d-flex align-items-center justify-content-between gap-3 px-3 py-2 rounded-3 bg-light border border-light-subtle mt-2"
            style={{ cursor: 'pointer' }}
          >
            <div className="d-flex align-items-center gap-2" style={{ minWidth: 0 }}>
              <ShieldCheck size={18} className="text-primary flex-shrink-0" />
              <div style={{ minWidth: 0 }}>
                <div className="fw-semibold text-dark" style={{ fontSize: '0.86rem', lineHeight: 1.25 }}>
                  নাম গোপন রাখুন
                </div>
                <div className="text-muted" style={{ fontSize: '0.74rem', lineHeight: 1.3 }}>
                  নামের বদলে &apos;যাচাইকৃত রোগী&apos; দেখাবে
                </div>
              </div>
            </div>
            <Form.Check
              type="switch"
              id="anonymous-review-switch"
              checked={isAnonymous}
              onChange={(e) => {
                setIsAnonymous(e.target.checked)
                handleFieldChange('is_anonymous', e.target.checked)
              }}
              className="m-0 flex-shrink-0"
              style={{ paddingLeft: '2.5em' }}
            />
          </label>
            </div>

            <div className="review-sheet-footer">
              <Button variant="light" onClick={handleAnimatedClose} disabled={isSubmitting} className="rounded-pill px-4 review-cancel-btn">
                বাতিল
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={isSubmitting}
                className="rounded-pill px-4 d-inline-flex align-items-center gap-2 shadow-sm review-submit-btn"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="spinner-border spinner-border-sm" style={{ borderWidth: 2 }} />
                    <span>সংরক্ষণ করা হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    <span>{isEditing ? 'রিভিউ আপডেট করুন' : 'রিভিউ প্রকাশ করুন'}</span>
                  </>
                )}
              </Button>
            </div>
          </Form>
        </div>
      </div>
    </>,
    document.body
  )
}
