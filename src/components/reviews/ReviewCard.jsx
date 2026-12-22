import React, { memo, useState } from 'react'
import StarRating from './StarRating'
import {
  formatReviewerName,
  formatReviewDate,
} from '../../features/reviews/mappers'
import {
  canEditReview,
  canDeleteReview,
  canReply,
} from '../../features/reviews/permissions'
import { getMediaUrl } from '../../utils/mediaUtils'
import VerifiedBadge from '../common/VerifiedBadge'
import {
  ShieldCheck,
  CornerDownRight,
  Flag,
  Edit2,
  Trash2,
  MessageSquare,
  Clock,
  CheckCircle2,
  Star,
} from 'lucide-react'

/**
 * Clean & Minimal Review Card Component
 * Displays verified patient reviews, calm sub-ratings, anonymous masking, and official replies.
 */
const ReviewCard = memo(function ReviewCard({
  review,
  currentUser = null,
  showManagementStatus = false,
  showTypeBadge = false,
  isHospital = false,
  onReply,
  onEdit,
  onDelete,
  onReport,
  className = '',
}) {
  const [imageError, setImageError] = useState(false)
  if (!review) return null

  const reviewerName = formatReviewerName(review)
  const isAnonymous = Boolean(review.reviewer?.is_anonymous ?? review.is_anonymous)
  const reviewerPhoto =
    review.reviewer?.avatar ||
    review.reviewer?.photo ||
    review.user?.avatar ||
    review.user?.photo ||
    (review.is_author ? (currentUser?.photo || currentUser?.patient?.photo || currentUser?.agent?.photo || null) : null)
  const isVerified = review.appointment_id || review.verified_patient !== false

  const allowEdit = canEditReview(currentUser, review)
  const allowDelete = canDeleteReview(currentUser, review)
  const allowReply = canReply(currentUser, review)

  const doctorReply = review.doctor_reply || review.doctorReply
  const hospitalReply = review.hospital_reply || review.hospitalReply

  const showHospitalSubRatings =
    Boolean(isHospital || review.review_type === 'hospital') &&
    Boolean(review.cleanliness_rating || review.staff_rating || review.wait_time_rating)

  const hasFooterActions =
    (allowReply && onReply) ||
    (showManagementStatus && (doctorReply || hospitalReply) && onReply && !allowReply) ||
    (allowEdit && onEdit) ||
    (allowDelete && onDelete) ||
    Boolean(onReport)

  return (
    <div
      className={`bg-white mb-3 ${className}`}
      style={{
        border: '1px solid #E2E8F0',
        borderRadius: 16,
        padding: '16px',
        boxShadow: '0 1px 4px rgba(15, 23, 42, 0.04)',
      }}
    >
      {/* 1. Clean Header: Avatar + Name/Date on Left, Compact Rating on Right */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
          {/* Avatar */}
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              flexShrink: 0,
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: 14,
              background: isAnonymous ? '#EFF6FF' : '#ECFDF5',
              color: isAnonymous ? '#2563EB' : '#059669',
              border: '1px solid #D1FAE5',
            }}
            aria-hidden="true"
          >
            {isAnonymous ? (
              <ShieldCheck size={17} />
            ) : reviewerPhoto && !imageError ? (
              <img
                src={getMediaUrl(reviewerPhoto)}
                alt={reviewerName}
                loading="lazy"
                decoding="async"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                onError={() => setImageError(true)}
              />
            ) : (
              reviewerName.charAt(0).toUpperCase()
            )}
          </div>

          {/* Name + Subtle Meta Line */}
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: '#0F172A',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {reviewerName}
              </span>
              {isVerified && (
                <VerifiedBadge
                  size={15}
                  title="যাচাইকৃত রোগী"
                />
              )}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 6,
                marginTop: 2,
                fontSize: 11.5,
                color: '#64748B',
              }}
            >
              <span>{formatReviewDate(review.created_at)}</span>
              {review.status === 'pending' && (
                <>
                  <span style={{ color: '#CBD5E1' }}>•</span>
                  <span style={{ color: '#D97706', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <Clock size={11} />
                    মূল্যায়নাধীন
                  </span>
                </>
              )}
              {showTypeBadge && (
                <>
                  <span style={{ color: '#CBD5E1' }}>•</span>
                  <span style={{ color: '#475569', fontWeight: 600 }}>
                    {review.review_type === 'hospital' ? 'হাসপাতাল' : 'ডাক্তার'}
                  </span>
                </>
              )}
              {review.is_edited && (
                <>
                  <span style={{ color: '#CBD5E1' }}>•</span>
                  <span style={{ fontStyle: 'italic' }}>সম্পাদিত</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Clean Compact Rating Pill */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            flexShrink: 0,
            background: '#FFFBEB',
            border: '1px solid #FDE68A',
            borderRadius: 999,
            padding: '4px 9px',
          }}
        >
          <Star size={12.5} fill="#F59E0B" color="#F59E0B" />
          <span style={{ fontSize: 12.5, fontWeight: 800, color: '#92400E', lineHeight: 1 }}>
            {Number(review.rating).toFixed(1)}
          </span>
        </div>
      </div>

      {/* 2. Review Content (Title & Comment) */}
      <div style={{ marginTop: 12 }}>
        {review.title && (
          <h6 style={{ fontSize: 14, fontWeight: 700, color: '#0F172A', margin: '0 0 4px', lineHeight: 1.4 }}>
            {review.title}
          </h6>
        )}
        {review.comment && (
          <p style={{ margin: 0, whiteSpace: 'pre-line', fontSize: 13.5, color: '#475569', lineHeight: 1.55 }}>
            {review.comment}
          </p>
        )}
      </div>

      {/* 3. Subtle Neutral Sub-Ratings (Hospital Reviews Only) */}
      {showHospitalSubRatings && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
          {review.cleanliness_rating && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11.5,
                fontWeight: 600,
                color: '#475569',
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: 8,
                padding: '3px 8px',
              }}
            >
              পরিচ্ছন্নতা <strong style={{ color: '#0F172A' }}>{review.cleanliness_rating}</strong>
              <Star size={10.5} fill="#F59E0B" color="#F59E0B" />
            </span>
          )}
          {review.staff_rating && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11.5,
                fontWeight: 600,
                color: '#475569',
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: 8,
                padding: '3px 8px',
              }}
            >
              স্টাফ <strong style={{ color: '#0F172A' }}>{review.staff_rating}</strong>
              <Star size={10.5} fill="#F59E0B" color="#F59E0B" />
            </span>
          )}
          {review.wait_time_rating && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11.5,
                fontWeight: 600,
                color: '#475569',
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: 8,
                padding: '3px 8px',
              }}
            >
              অপেক্ষার সময় <strong style={{ color: '#0F172A' }}>{review.wait_time_rating}</strong>
              <Star size={10.5} fill="#F59E0B" color="#F59E0B" />
            </span>
          )}
        </div>
      )}

      {/* 4. Official Doctor Reply */}
      {doctorReply && (
        <div
          style={{
            marginTop: 12,
            padding: '10px 12px',
            borderRadius: 10,
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderLeft: '3px solid #00B875',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, flexWrap: 'wrap' }}>
            <CornerDownRight size={13} color="#00B875" />
            <span style={{ fontWeight: 700, color: '#0F172A', fontSize: 12 }}>
              ডাঃ {review.doctor?.name || doctorReply.user?.name || 'ডাক্তার'}-এর উত্তর
            </span>
            <span style={{ color: '#94A3B8', fontSize: 11, marginLeft: 'auto' }}>
              {formatReviewDate(doctorReply.created_at)}
            </span>
          </div>
          <p style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: '#475569', lineHeight: 1.5 }}>
            {doctorReply.reply}
          </p>
        </div>
      )}

      {/* 5. Official Hospital Reply */}
      {hospitalReply && (
        <div
          style={{
            marginTop: 12,
            padding: '10px 12px',
            borderRadius: 10,
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderLeft: '3px solid #0284C7',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, flexWrap: 'wrap' }}>
            <CornerDownRight size={13} color="#0284C7" />
            <span style={{ fontWeight: 700, color: '#0F172A', fontSize: 12 }}>
              {review.hospital?.name || 'হাসপাতাল কর্তৃপক্ষ'}-এর উত্তর
            </span>
            <span style={{ color: '#94A3B8', fontSize: 11, marginLeft: 'auto' }}>
              {formatReviewDate(hospitalReply.created_at)}
            </span>
          </div>
          <p style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: '#475569', lineHeight: 1.5 }}>
            {hospitalReply.reply}
          </p>
        </div>
      )}

      {/* 6. Minimal Footer Actions */}
      {hasFooterActions && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            marginTop: 12,
            paddingTop: 10,
            borderTop: '1px solid #F1F5F9',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {allowReply && onReply && (
              <button
                type="button"
                onClick={() => onReply(review)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#0284C7',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  cursor: 'pointer',
                }}
              >
                <MessageSquare size={13} />
                উত্তর দিন
              </button>
            )}

            {showManagementStatus && (doctorReply || hospitalReply) && onReply && !allowReply && (
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: '#059669',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <CheckCircle2 size={12.5} />
                উত্তর যুক্ত হয়েছে
              </span>
            )}

            {allowEdit && onEdit && (
              <button
                type="button"
                onClick={() => onEdit(review)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#475569',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  cursor: 'pointer',
                }}
              >
                <Edit2 size={12.5} />
                সম্পাদনা
              </button>
            )}

            {allowDelete && onDelete && (
              <button
                type="button"
                onClick={() => onDelete(review)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#DC2626',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  cursor: 'pointer',
                }}
              >
                <Trash2 size={12.5} />
                মুছুন
              </button>
            )}
          </div>

          {onReport && (
            <button
              type="button"
              onClick={() => onReport(review)}
              title="যদি এই রিভিউটি মিথ্যা বা নীতিমালা লঙ্ঘন করে থাকে, তাহলে অভিযোগ জানান"
              aria-label="অভিযোগ করুন"
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                fontSize: 11.5,
                fontWeight: 500,
                color: '#94A3B8',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                cursor: 'pointer',
                marginLeft: 'auto',
              }}
            >
              <Flag size={11.5} />
              অভিযোগ করুন
            </button>
          )}
        </div>
      )}
    </div>
  )
})

export default ReviewCard
