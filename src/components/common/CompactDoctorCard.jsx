import React, { memo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconHeart, IconStarFilled, IconClock, IconX, IconDiscountCheckFilled } from '@tabler/icons-react'
import { getMediaUrl, DEFAULT_DOCTOR_AVATAR } from '../../utils/mediaUtils'
import { getDoctorUrl, getBookingUrl } from '../../utils/identifierHelper'
import { useFavorites } from '../../context/FavoritesContext'
import { prefetchDoctor } from '../../hooks/useDoctorDetail'
import OptimizedImage from './OptimizedImage'
import './doctorDiscovery.css'

const EN_TO_BN = {
  '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
  '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯',
}
const toBnNum = (val) =>
  val !== null && val !== undefined && val !== ''
    ? String(val).replace(/\d/g, (d) => EN_TO_BN[d] || d)
    : ''

function extractSpecialty(doc) {
  if (!doc) return 'বিশেষজ্ঞ চিকিৎসক'
  if (doc.specialty_name && typeof doc.specialty_name === 'string' && doc.specialty_name.trim()) return doc.specialty_name.trim()
  if (doc.speciality_name && typeof doc.speciality_name === 'string' && doc.speciality_name.trim()) return doc.speciality_name.trim()
  if (doc.specialty && typeof doc.specialty === 'object') {
    const v = doc.specialty.name_bn || doc.specialty.name || doc.specialty.title_bn || doc.specialty.title
    if (v && typeof v === 'string' && v.trim()) return v.trim()
  }
  if (typeof doc.specialty === 'string' && doc.specialty.trim()) return doc.specialty.trim()
  if (Array.isArray(doc.specialties) && doc.specialties[0]) {
    const s = doc.specialties[0]
    const v = typeof s === 'object' ? (s.name_bn || s.name || s.title_bn || s.title) : s
    if (v && typeof v === 'string' && v.trim()) return v.trim()
  }
  if (doc.department && typeof doc.department === 'object') {
    const v = doc.department.name_bn || doc.department.name
    if (v && typeof v === 'string' && v.trim()) return v.trim()
  }
  if (doc.designation_bn || doc.designation) return (doc.designation_bn || doc.designation).trim()
  return 'বিশেষজ্ঞ চিকিৎসক'
}

function extractHospital(doc) {
  if (!doc) return 'বিশেষজ্ঞ চেম্বার'
  const matched = doc.matched_chamber || null
  const primary =
    matched ||
    doc.primary_chamber ||
    (Array.isArray(doc.chambers)
      ? doc.chambers.find((c) => c?.is_primary && c?.is_active !== false) || doc.chambers[0]
      : null)

  const hospName =
    primary?.chamber_name_bn ||
    primary?.chamber_name ||
    primary?.hospital?.name_bn ||
    primary?.hospital?.name ||
    doc.workplace_bn ||
    doc.workplace ||
    (typeof doc.hospital === 'string' ? doc.hospital : '') ||
    doc.hospital?.name_bn ||
    doc.hospital?.name ||
    ''

  const loc =
    primary?.city ||
    primary?.district_name ||
    primary?.district?.bangla_name ||
    primary?.district?.name_bn ||
    primary?.district?.name ||
    doc.district?.bangla_name ||
    doc.district?.name_bn ||
    doc.district?.name ||
    ''

  if (hospName && loc && !String(hospName).toLowerCase().includes(String(loc).toLowerCase())) {
    return `${hospName}, ${loc}`
  }
  return hospName || loc || 'বিশেষজ্ঞ চেম্বার'
}

function extractDegree(doc) {
  if (!doc) return ''
  if (typeof doc.degree === 'string' && doc.degree.trim()) return doc.degree.trim()
  if (typeof doc.qualifications === 'string' && doc.qualifications.trim()) return doc.qualifications.trim()
  if (Array.isArray(doc.degrees_bn) && doc.degrees_bn.length > 0) return doc.degrees_bn.join(', ')
  if (Array.isArray(doc.degrees) && doc.degrees.length > 0) return doc.degrees.join(', ')
  return ''
}

function extractFee(doc) {
  if (!doc) return null
  const matched = doc.matched_chamber || null
  const primary =
    matched ||
    doc.primary_chamber ||
    (Array.isArray(doc.chambers)
      ? doc.chambers.find((c) => c?.is_primary && c?.is_active !== false) || doc.chambers[0]
      : null)
  const raw =
    matched?.fee ??
    primary?.fee ??
    doc.fee ??
    doc.consultation_fee ??
    doc.fees?.consultation ??
    doc.fees?.min ??
    null
  if (raw === null || raw === undefined || raw === '') return null
  const num = Number(String(raw).replace(/[^0-9.]/g, ''))
  if (Number.isNaN(num) || num <= 0) return null
  return Math.round(num)
}

function extractRating(doc) {
  const r = doc?.rating_avg ?? doc?.rating ?? doc?.average_rating ?? doc?.total_rating ?? doc?.ratings_avg
  if (r !== undefined && r !== null && r !== '') {
    const num = Number(r)
    if (!Number.isNaN(num) && num > 0) return num.toFixed(1)
  }
  return null
}

function extractReviewsCount(doc) {
  const c =
    doc?.total_reviews ??
    doc?.reviews_count ??
    doc?.review_count ??
    doc?.ratings_count ??
    (Array.isArray(doc?.reviews) ? doc.reviews.length : null)
  if (c !== undefined && c !== null && c !== '') {
    const num = Number(c)
    if (!Number.isNaN(num) && num >= 0) return num
  }
  return 0
}

function CompactDoctorCard({ doctor, className = '', viewedAtText = null, onRemove = null, badgeType = null }) {
  const navigate = useNavigate()
  const { isDoctorFavorite, toggleFavoriteDoctor } = useFavorites()
  const prefetchTimerRef = useRef(null)

  if (!doctor) return null

  const isFav = isDoctorFavorite(doctor.id)
  const rawPhoto =
    doctor.photo || doctor.photo_url || doctor.image || doctor.avatar || doctor.profile_image
  const imgSrc = rawPhoto ? getMediaUrl(rawPhoto, DEFAULT_DOCTOR_AVATAR) : DEFAULT_DOCTOR_AVATAR
  const displayName =
    doctor.name || doctor.doctor_name || doctor.name_bn || 'বিশেষজ্ঞ চিকিৎসক'
  const specialty = extractSpecialty(doctor)
  const degree = extractDegree(doctor)
  const hospital = extractHospital(doctor)
  const feeAmount = extractFee(doctor)
  const rating = extractRating(doctor)
  const reviewsCount = extractReviewsCount(doctor)
  const hasRealReviews = Boolean(rating && reviewsCount > 0)
  const profileUrl = doctor.url || getDoctorUrl(doctor)
  const bookingUrl = doctor.booking_url || getBookingUrl(doctor)

  const handleMouseEnter = () => {
    if (prefetchTimerRef.current) clearTimeout(prefetchTimerRef.current)
    prefetchTimerRef.current = setTimeout(() => {
      prefetchDoctor(doctor)
    }, 70)
  }

  const handleMouseLeave = () => {
    if (prefetchTimerRef.current) {
      clearTimeout(prefetchTimerRef.current)
      prefetchTimerRef.current = null
    }
  }

  const handleTouchStart = () => {
    prefetchDoctor(doctor)
  }

  return (
    <div
      className={`compact-doc-card ${className}`}
      onClick={() => navigate(profileUrl)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          navigate(profileUrl)
        }
      }}
    >
      {/* Top-Right Action Button (Remove × for Recent cards, Heart Wishlist otherwise) */}
      {onRemove ? (
        <button
          type="button"
          className="compact-doc-fav-btn compact-doc-rm-btn"
          title="তালিকা থেকে সরান"
          aria-label="তালিকা থেকে সরান"
          onClick={(e) => {
            e.stopPropagation()
            onRemove(doctor.id)
          }}
        >
          <IconX size={16} stroke={2.1} />
        </button>
      ) : (
        <button
          type="button"
          className={`compact-doc-fav-btn ${isFav ? 'active' : ''}`}
          aria-label={isFav ? 'পছন্দ থেকে সরান' : 'পছন্দে যোগ করুন'}
          onClick={(e) => {
            e.stopPropagation()
            toggleFavoriteDoctor(doctor)
          }}
        >
          <IconHeart
            size={18}
            stroke={1.8}
            fill={isFav ? '#EF4444' : 'none'}
            color={isFav ? '#EF4444' : '#94A3B8'}
          />
        </button>
      )}

      {/* Clean Circular Avatar with Verified Badge */}
      <div className="compact-doc-avatar-wrap">
        <div className="compact-doc-avatar">
          <OptimizedImage
            src={imgSrc}
            fallback={DEFAULT_DOCTOR_AVATAR}
            alt={displayName}
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }}
          />
        </div>
        <span className="compact-doc-verified-dot" title="ভেরিফায়েড চিকিৎসক" aria-hidden="true">
          <IconDiscountCheckFilled size={18} color="#00B875" />
        </span>
      </div>

      {/* Info Body */}
      <div className="compact-doc-body">
        <div className="compact-doc-name" title={displayName}>
          {displayName}
        </div>
        <div className="compact-doc-spec" title={specialty}>
          {specialty}
        </div>
        {degree && (
          <div className="compact-doc-degree" title={degree}>
            {degree}
          </div>
        )}
        <div className="compact-doc-hosp" title={hospital}>
          {hospital}
        </div>
        {viewedAtText ? (
          <div className="compact-doc-viewed-time" title={viewedAtText}>
            <IconClock size={12.5} stroke={2.2} />
            <span>{viewedAtText}</span>
          </div>
        ) : (
          <div className="compact-doc-meta-row">
            {hasRealReviews ? (
              <span className="compact-doc-rating">
                <IconStarFilled size={13} color="#F59E0B" />
                <span className="compact-doc-rating-val">{toBnNum(rating)}</span>
                <span className="compact-doc-rating-cnt">({toBnNum(reviewsCount)})</span>
              </span>
            ) : (
              <span className={`compact-doc-status-pill ${badgeType === 'today' ? 'is-today' : ''}`}>
                {badgeType === 'today' ? 'আজ বসবেন' : badgeType === 'new' ? 'নতুন যুক্ত' : 'ভেরিফায়েড'}
              </span>
            )}
            {feeAmount && (
              <>
                <span className="compact-doc-meta-sep" aria-hidden="true">•</span>
                <span className="compact-doc-fee">৳{toBnNum(feeAmount)}</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Bottom CTA Pill */}
      <button
        type="button"
        className="compact-doc-cta"
        onClick={(e) => {
          e.stopPropagation()
          navigate(bookingUrl)
        }}
      >
        অ্যাপয়েন্টমেন্ট নিন
      </button>
    </div>
  )
}

export default memo(CompactDoctorCard)
