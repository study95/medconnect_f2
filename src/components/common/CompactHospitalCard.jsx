import React, { memo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconHeart, IconStarFilled, IconClock, IconX, IconNavigation, IconMapPin } from '@tabler/icons-react'
import { getMediaUrl, DEFAULT_HOSPITAL_IMAGE } from '../../utils/mediaUtils'
import { getHospitalUrl } from '../../utils/identifierHelper'
import { useFavorites } from '../../context/FavoritesContext'
import { prefetchHospital } from '../../hooks/useHospitalDetail'
import { calculateDistance, formatDistance } from '../../utils/geoUtils'
import OptimizedImage from './OptimizedImage'
import VerifiedBadge from './VerifiedBadge'
import './doctorDiscovery.css'

const EN_TO_BN = {
  '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
  '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯',
}
const toBnNum = (val) =>
  val !== null && val !== undefined && val !== ''
    ? String(val).replace(/\d/g, (d) => EN_TO_BN[d] || d)
    : ''

function CompactHospitalCard({ hospital, userLocation, viewedAtText = '', onRemove }) {
  const navigate = useNavigate()
  const { isHospitalFavorite, toggleFavoriteHospital } = useFavorites()
  const hoverTimerRef = useRef(null)

  if (!hospital) return null

  const isFav = isHospitalFavorite(hospital.id)
  const displayName = hospital.name || 'হাসপাতাল'
  const locationText =
    hospital.district?.bangla_name ||
    hospital.district?.name_bn ||
    hospital.district?.name ||
    hospital.address ||
    'বাংলাদেশ'

  const doctorsCount = Number(hospital.doctors_count ?? hospital.doctor_count ?? 0)
  const rawRating = Number(hospital.rating_avg ?? hospital.rating ?? hospital.avg_rating ?? 0)
  const rating = !Number.isNaN(rawRating) && rawRating > 0 ? rawRating.toFixed(1) : '0.0'

  const effectiveDistance =
    hospital.distance_km !== undefined && hospital.distance_km !== null
      ? hospital.distance_km
      : (userLocation?.latitude && userLocation?.longitude && hospital.latitude && hospital.longitude
          ? calculateDistance(userLocation.latitude, userLocation.longitude, hospital.latitude, hospital.longitude)
          : null)
  const distanceText = effectiveDistance !== null ? formatDistance(effectiveDistance, { locale: 'bn' }) : null

  const coverImg = hospital.banner_url || hospital.hospital_banner || hospital.photo_url || hospital.photo
  const logoImg = hospital.logo_url || hospital.hospital_logo
  const isCoverPhoto = Boolean(coverImg)
  const rawImg = coverImg || logoImg
  const imgSrc = rawImg ? getMediaUrl(rawImg, DEFAULT_HOSPITAL_IMAGE) : DEFAULT_HOSPITAL_IMAGE
  const detailUrl = hospital.url || getHospitalUrl(hospital)

  const handleOpenDetail = () => {
    navigate(detailUrl, { state: { initialHospital: hospital } })
  }

  const handleMouseEnter = () => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
    hoverTimerRef.current = setTimeout(() => prefetchHospital(hospital), 70)
  }

  const handleMouseLeave = () => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
  }

  return (
    <div
      className="compact-doc-card"
      style={{ padding: 0, overflow: 'hidden', alignItems: 'stretch', textAlign: 'left' }}
      onClick={handleOpenDetail}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          handleOpenDetail()
        }
      }}
    >
      {/* Top Full-Bleed Cover Image (~48% of Card Height — Facebook PYMK Style) */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 118,
          background: isCoverPhoto ? '#F1F5F9' : '#F0FDF4',
          padding: isCoverPhoto ? 0 : 12,
          overflow: 'hidden',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <OptimizedImage
          src={imgSrc}
          fallback={DEFAULT_HOSPITAL_IMAGE}
          alt={displayName}
          style={{
            width: '100%',
            height: '100%',
            objectFit: isCoverPhoto ? 'cover' : 'contain',
            display: 'block',
          }}
        />

        {/* Subtle bottom gradient for badge legibility on cover photos */}
        {isCoverPhoto && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(180deg, rgba(15,23,42,0.06) 0%, rgba(15,23,42,0) 45%, rgba(15,23,42,0.22) 100%)',
              pointerEvents: 'none',
            }}
          />
        )}

        {/* Top-Right Remove / Favorite Button (Matches CompactDoctorCard style) */}
        {onRemove ? (
          <button
            type="button"
            className="compact-doc-fav-btn compact-doc-rm-btn"
            title="তালিকা থেকে সরান"
            aria-label="তালিকা থেকে সরান"
            onClick={(e) => {
              e.stopPropagation()
              onRemove(hospital.id)
            }}
            style={{
              top: 8,
              right: 8,
              zIndex: 3,
              background: isCoverPhoto ? 'rgba(255, 255, 255, 0.78)' : 'transparent',
              color: '#94A3B8',
            }}
          >
            <IconX size={16} stroke={2.1} />
          </button>
        ) : (
          <button
            type="button"
            aria-label={isFav ? 'পছন্দ থেকে সরান' : 'পছন্দে যোগ করুন'}
            onClick={(e) => {
              e.stopPropagation()
              toggleFavoriteHospital(hospital)
            }}
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              zIndex: 3,
              width: 30,
              height: 30,
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.92)',
              border: '1px solid rgba(15, 23, 42, 0.06)',
              boxShadow: '0 2px 8px rgba(15, 23, 42, 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              backdropFilter: 'blur(6px)',
            }}
          >
            <IconHeart
              size={16}
              stroke={2}
              fill={isFav ? '#EF4444' : 'none'}
              color={isFav ? '#EF4444' : '#475569'}
            />
          </button>
        )}

        {/* Bottom-Left Floating Distance Pill (when available) */}
        {distanceText && (
          <div
            style={{
              position: 'absolute',
              bottom: 7,
              left: 8,
              zIndex: 3,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              background: 'rgba(255, 255, 255, 0.94)',
              color: '#059669',
              padding: '2px 7px',
              borderRadius: 999,
              fontSize: 10.5,
              fontWeight: 800,
              boxShadow: '0 2px 6px rgba(15, 23, 42, 0.14)',
              backdropFilter: 'blur(6px)',
              lineHeight: 1.3,
            }}
          >
            <IconNavigation size={10.5} color="#059669" />
            <span>{distanceText}</span>
          </div>
        )}
      </div>

      {/* Clean Info Body + Bottom CTA */}
      <div style={{ padding: '10px 11px 11px', display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
        {/* 1. Hospital Name + Verified Badge */}
        <div
          className="compact-doc-name-row"
          style={{ justifyContent: 'flex-start', marginBottom: 3 }}
          title={displayName}
        >
          <span className="compact-doc-name">{displayName}</span>
          {(hospital.is_active !== false || hospital.top_10_hospital === 'yes') && (
            <VerifiedBadge size={16} title="যাচাইকৃত প্রতিষ্ঠান" className="compact-doc-verified-inline" />
          )}
        </div>

        {/* 2. Location */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            fontSize: 11.5,
            fontWeight: 600,
            color: '#64748B',
            lineHeight: 1.3,
            marginBottom: 4,
            minWidth: 0,
          }}
          title={locationText}
        >
          <IconMapPin size={12} color="#00A88C" style={{ flexShrink: 0 }} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {locationText}
          </span>
        </div>

        {/* 3. Doctors Count & Rating (or Viewed Time for Recently Viewed) */}
        <div style={{ marginTop: 'auto', marginBottom: 10 }}>
          {viewedAtText ? (
            <div className="compact-doc-viewed-time" style={{ justifyContent: 'flex-start' }} title={viewedAtText}>
              <IconClock size={12} stroke={2.2} />
              <span>{viewedAtText}</span>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 600, color: '#475569', whiteSpace: 'nowrap' }}>
              <span>{doctorsCount > 0 ? `${toBnNum(doctorsCount)} জন ডাক্তার` : 'চিকিৎসকবৃন্দ'}</span>
              <span style={{ color: '#CBD5E1' }}>•</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <IconStarFilled size={12.5} color="#F59E0B" />
                <strong style={{ color: '#0F172A', fontWeight: 800 }}>{toBnNum(rating)}</strong>
              </span>
            </div>
          )}
        </div>

        {/* 4. Hospital-Relevant CTA Pill */}
        <button
          type="button"
          className="compact-doc-cta"
          onClick={(e) => {
            e.stopPropagation()
            navigate(`/doctors?hospital_id=${hospital.id}`)
          }}
        >
          ডাক্তার ও বুকিং
        </button>
      </div>
    </div>
  )
}

export default memo(CompactHospitalCard)
