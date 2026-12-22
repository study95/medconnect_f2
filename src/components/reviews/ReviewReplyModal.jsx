import React, { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Button, Form } from 'react-bootstrap'
import StarRating from './StarRating'
import { useReplyReview } from '../../features/reviews/useReviews'
import { formatReviewerName, getReviewErrorMessage } from '../../features/reviews/mappers'
import { MessageSquare, CornerDownRight, AlertCircle, Loader2, CheckCircle2, ShieldCheck, X } from 'lucide-react'
import { useDialog } from '../../hooks/useDialog'
import { DIALOG_MESSAGES } from '../../utils/dialogMessages'
import { useBottomSheetGestures, animateBottomSheetClose } from '../../hooks/useBottomSheetGestures'

const toBnDigits = (num) => String(num).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d] || d)

/**
 * Enterprise Official Reply Modal for Doctors and Hospital Authorities
 * Matches Home Search & Review Form YouTube-style 2-stage bottom sheet (70dvh <-> 92dvh).
 */
export default function ReviewReplyModal({
  show,
  onHide,
  review = null,
  onSuccess = null,
}) {
  const { showSuccess, showError } = useDialog()
  const [replyText, setReplyText] = useState('')
  const [error, setError] = useState('')

  const replyMutation = useReplyReview()
  const isSubmitting = replyMutation.isPending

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

  const isOpen = Boolean(show && review)

  useEffect(() => {
    if (!isOpen) return
    setReplyText('')
    setError('')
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
  }, [isOpen, isSubmitting, handleAnimatedClose])

  useBottomSheetGestures({
    isOpen,
    sheetRef,
    overlayRef,
    bodyRef,
    isExpandedRef,
    setIsExpanded,
    lastDragEndTimeRef,
    onClose: handleAnimatedClose,
    handleSelectors: ['.review-reply-drag-zone', '.review-reply-header'],
    excludeSelectors: ['.review-reply-header button', '.review-reply-footer'],
    backdropAlpha: 0.55,
    mobileOnly: true,
    enableExpand: true,
  })

  if (!isOpen || typeof document === 'undefined') return null

  const reviewerName = formatReviewerName(review)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting) return
    const trimmed = replyText.trim()

    if (!trimmed) {
      setError('অনুগ্রহ করে উত্তরের বিবরণ লিখুন।')
      return
    }

    if (trimmed.length < 5) {
      setError('অফিসিয়াল উত্তর অন্তত ৫ অক্ষরের হতে হবে।')
      return
    }

    if (trimmed.length > 1000) {
      setError('অফিসিয়াল উত্তর ১,০০০ অক্ষরের বেশি হতে পারবে না।')
      return
    }

    try {
      const identifier = review.public_id || review.id
      await replyMutation.mutateAsync({
        reviewIdentifier: identifier,
        data: { reply: trimmed },
      })

      showSuccess({
        title: DIALOG_MESSAGES.REVIEW_REPLY_SUCCESS.title,
        message: DIALOG_MESSAGES.REVIEW_REPLY_SUCCESS.message,
      })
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
      const msg = getReviewErrorMessage(err)
      setError(msg)
      showError({
        title: DIALOG_MESSAGES.ERROR.title,
        message: msg,
      })
    }
  }

  const trimmedLen = replyText.trim().length
  const isValidLen = trimmedLen >= 5 && replyText.length <= 1000

  return createPortal(
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        .review-reply-overlay {
          position: fixed;
          inset: 0;
          background-color: rgba(15, 23, 42, 0.55);
          z-index: 1090;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: reviewReplyOverlayIn 0.24s ease-out;
          padding: 20px;
          font-family: 'Hind Siliguri', sans-serif;
        }
        @keyframes reviewReplyOverlayIn {
          from { background-color: rgba(15, 23, 42, 0); }
          to { background-color: rgba(15, 23, 42, 0.55); }
        }
        .review-reply-sheet {
          background: #FFFFFF;
          width: 100%;
          max-width: 640px;
          max-height: 88vh;
          border-radius: 24px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          box-shadow: 0 25px 60px rgba(0, 0, 0, 0.28);
          animation: reviewReplyScaleIn 0.25s cubic-bezier(0.165, 0.84, 0.44, 1);
          will-change: transform;
        }
        @keyframes reviewReplyScaleIn {
          from { opacity: 0; transform: scale(0.95) translateY(10px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .review-reply-drag-zone {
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
        .review-reply-drag-bar {
          width: 42px;
          height: 4.5px;
          border-radius: 999px;
          background: #CBD5E1;
        }
        .review-reply-header {
          padding: 20px 24px 12px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-shrink: 0;
          border-bottom: 1px solid #F1F5F9;
        }
        .review-reply-form {
          display: flex;
          flex-direction: column;
          flex: 1;
          min-height: 0;
          overflow: hidden;
        }
        .review-reply-body {
          flex: 1 1 auto;
          min-height: 0;
          overflow-y: auto;
          overscroll-behavior: contain;
          -webkit-overflow-scrolling: touch;
          padding: 16px 24px;
        }
        .review-reply-footer {
          flex-shrink: 0;
          padding: 14px 24px 18px 24px;
          border-top: 1px solid #F1F5F9;
          background: #FFFFFF;
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 10px;
        }
        .review-reply-close-btn {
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
        .review-reply-close-btn:hover {
          background: #F1F5F9;
          color: #0F172A;
        }
        @media (max-width: 767.98px) {
          .review-reply-overlay {
            padding: 0 !important;
            align-items: flex-end !important;
            touch-action: none;
            overscroll-behavior: none;
            overscroll-behavior-y: none;
          }
          .review-reply-sheet {
            max-width: 100% !important;
            height: 70vh !important;
            height: 70dvh !important;
            max-height: 72dvh !important;
            border-radius: 20px 20px 0 0 !important;
            animation: reviewReplySlideUp 0.28s cubic-bezier(0.22, 1, 0.36, 1) !important;
            overscroll-behavior: none;
            overscroll-behavior-y: none;
            transition: height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1);
          }
          .review-reply-sheet.is-expanded {
            height: 92vh !important;
            height: 92dvh !important;
            max-height: 94dvh !important;
          }
          @keyframes reviewReplySlideUp {
            from { transform: translateY(100%); }
            to { transform: translateY(0); }
          }
          .review-reply-drag-zone {
            display: flex !important;
          }
          .review-reply-header {
            padding: 6px 16px 12px 16px !important;
            cursor: grab;
            touch-action: none;
            user-select: none;
          }
          .review-reply-body {
            padding: 14px 16px 16px 16px !important;
            touch-action: pan-y;
          }
          .review-reply-footer {
            padding: 12px 16px max(14px, env(safe-area-inset-bottom)) 16px !important;
          }
          .review-reply-footer .review-cancel-btn {
            flex: 0 0 auto !important;
            padding: 10px 18px !important;
          }
          .review-reply-footer .review-submit-btn {
            flex: 1 1 auto !important;
            justify-content: center !important;
            padding: 10px 18px !important;
          }
        }
      ` }} />

      <div
        ref={overlayRef}
        className="review-reply-overlay"
        onClick={handleAnimatedClose}
        role="dialog"
        aria-modal="true"
        aria-label="অফিসিয়াল উত্তর প্রদান"
      >
        <div
          ref={sheetRef}
          className={`review-reply-sheet ${isExpanded ? 'is-expanded' : ''}`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Drag Indicator Handle Bar (Swipe down to dismiss, tap to expand/collapse) */}
          <div
            className="review-reply-drag-zone"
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
            <div className="review-reply-drag-bar" />
          </div>

          <div className="review-reply-header">
            <h5 className="fw-bold text-dark d-flex align-items-center gap-2 mb-0" style={{ fontSize: '1.08rem', lineHeight: 1.3 }}>
              <MessageSquare size={18} className="text-primary flex-shrink-0" />
              <span>অফিসিয়াল উত্তর প্রদান</span>
            </h5>
            {!isSubmitting && (
              <button
                type="button"
                className="review-reply-close-btn"
                onClick={handleAnimatedClose}
                aria-label="বন্ধ করুন"
              >
                <X size={18} strokeWidth={2.2} />
              </button>
            )}
          </div>

          <Form onSubmit={handleSubmit} className="review-reply-form">
            <div ref={bodyRef} className="review-reply-body">
              {/* Target Review Context Box */}
              <div className="p-2 p-md-3 rounded-3 bg-light border border-light-subtle mb-3">
                <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                  <div className="d-flex align-items-center gap-2" style={{ minWidth: 0 }}>
                    <span className="fw-bold text-dark small text-truncate">{reviewerName}</span>
                    {review.is_anonymous && (
                      <span className="badge bg-secondary-subtle text-secondary rounded-pill d-inline-flex align-items-center gap-1" style={{ fontSize: '0.7rem' }}>
                        <ShieldCheck size={11} />
                        বেনামী
                      </span>
                    )}
                  </div>
                  <StarRating rating={review.rating} size={14} showValue />
                </div>
                {review.title && <div className="fw-semibold text-dark small mb-1">{review.title}</div>}
                <p className="text-muted mb-0 lh-base text-truncate-2" style={{ fontSize: '0.82rem' }}>
                  &quot;{review.comment}&quot;
                </p>
              </div>

              {/* Reply Textarea */}
              <Form.Group className="mb-3">
                <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                  <Form.Label className="fw-semibold text-dark small mb-0 d-flex align-items-center gap-1" style={{ whiteSpace: 'nowrap' }}>
                    <CornerDownRight size={14} className="text-primary" />
                    <span>আপনার উত্তর</span> <span className="text-danger">*</span>
                  </Form.Label>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: isValidLen ? '#ECFDF5' : '#F1F5F9',
                      color: isValidLen ? '#059669' : '#64748B',
                    }}
                  >
                    {toBnDigits(replyText.length)} / ১০০০
                  </span>
                </div>
                <Form.Control
                  as="textarea"
                  rows={3}
                  placeholder="রোগীর মতামতের পেশাদার উত্তর লিখুন..."
                  value={replyText}
                  maxLength={1000}
                  onChange={(e) => {
                    setReplyText(e.target.value)
                    if (error) setError('')
                  }}
                  isInvalid={Boolean(error)}
                  className="rounded-3 lh-base"
                  style={{ fontSize: '0.9rem', resize: 'none' }}
                />
                {error && <Form.Control.Feedback type="invalid">{error}</Form.Control.Feedback>}
              </Form.Group>

              {/* Compact Guidance Notice */}
              <div className="px-3 py-2 rounded-3 bg-primary-subtle border border-primary-subtle d-flex align-items-center gap-2">
                <AlertCircle size={15} className="text-primary flex-shrink-0" />
                <div className="text-primary-emphasis" style={{ fontSize: '0.76rem', lineHeight: 1.35 }}>
                  উত্তরটি প্রকাশ্যে দেখা যাবে — ব্যক্তিগত চিকিৎসা তথ্য গোপন রাখুন।
                </div>
              </div>
            </div>

            <div className="review-reply-footer">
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
                    <span>প্রকাশ করা হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    <span>উত্তর প্রকাশ করুন</span>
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
