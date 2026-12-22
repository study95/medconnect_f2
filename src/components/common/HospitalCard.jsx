import { memo, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { getMediaUrl, DEFAULT_HOSPITAL_IMAGE } from '../../utils/mediaUtils'
import { getHospitalUrl } from '../../utils/identifierHelper'
import { IconMapPin, IconPhone, IconMail, IconWorld, IconShieldCheck, IconHeart, IconPlus, IconShare, IconCamera, IconEye, IconCalendarEvent, IconCheck, IconNavigation, IconDirections, IconStethoscope, IconStarFilled } from '@tabler/icons-react'
import { toast } from 'react-hot-toast'
import OptimizedImage from './OptimizedImage'
import VerifiedBadge from './VerifiedBadge'
import { useFavorites } from '../../context/FavoritesContext'
import { calculateDistance, formatDistance, getGoogleMapsDirectionsUrl, toBengaliNumerals } from '../../utils/geoUtils'
import { prefetchHospital } from '../../hooks/useHospitalDetail'

const DEMO_HOSPITAL = DEFAULT_HOSPITAL_IMAGE

function HospitalCardImageSlider({ hospital, width = 250, height = 180 }) {
  const hasPhotos = Array.isArray(hospital.photos) && hospital.photos.length > 0
  const photos = hasPhotos
    ? hospital.photos.map(p => getMediaUrl(p, DEFAULT_HOSPITAL_IMAGE))
    : hospital.photo_url
      ? [getMediaUrl(hospital.photo_url, DEFAULT_HOSPITAL_IMAGE)]
      : [DEFAULT_HOSPITAL_IMAGE]

  const [activeIdx, setActiveIdx] = useState(0)

  const handlePrev = (e) => {
    e.stopPropagation()
    setActiveIdx(prev => (prev === 0 ? photos.length - 1 : prev - 1))
  }

  const handleNext = (e) => {
    e.stopPropagation()
    setActiveIdx(prev => (prev === photos.length - 1 ? 0 : prev + 1))
  }

  return (
    <div className="hosp-list-image-box" style={{
      width: width || 250,
      minWidth: width || 250,
      alignSelf: 'stretch',
      position: 'relative',
      background: '#F1F5F9',
      flexShrink: 0,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column'
    }}>
      <OptimizedImage
        className="hosp-list-img-wrapper"
        src={photos[activeIdx]}
        fallback={DEFAULT_HOSPITAL_IMAGE}
        alt={hospital.name}
        width="100%"
        height="100%"
        borderRadius={0}
        objectFit="cover"
        objectPosition="center"
        style={{ objectFit: 'cover', objectPosition: 'center', width: '100%', height: '100%', minHeight: '100%', flex: 1, transition: 'all 0.3s ease' }}
      />

      {/* Prev Arrow Button (Only when multiple photos exist) */}
      {photos.length > 1 && (
        <button
          type="button"
          onClick={handlePrev}
          style={{
            position: 'absolute',
            left: 6,
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'rgba(15, 23, 42, 0.65)',
            color: 'white',
            border: 'none',
            borderRadius: '50%',
            width: 24,
            height: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            zIndex: 6,
            fontSize: 14,
            backdropFilter: 'blur(4px)'
          }}
          title="আগের ছবি"
        >
          ‹
        </button>
      )}

      {/* Next Arrow Button (Only when multiple photos exist) */}
      {photos.length > 1 && (
        <button
          type="button"
          onClick={handleNext}
          style={{
            position: 'absolute',
            right: 6,
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'rgba(15, 23, 42, 0.65)',
            color: 'white',
            border: 'none',
            borderRadius: '50%',
            width: 24,
            height: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            zIndex: 6,
            fontSize: 14,
            backdropFilter: 'blur(4px)'
          }}
          title="পরের ছবি"
        >
          ›
        </button>
      )}

      {/* Photo Count Badge (Bottom Right of Image - only when multiple photos exist) */}
      {photos.length > 1 && (
        <div style={{
          position: 'absolute',
          bottom: 8,
          right: 8,
          background: 'rgba(15, 23, 42, 0.75)',
          color: 'white',
          borderRadius: 4,
          padding: '3px 7px',
          fontSize: 11,
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          zIndex: 5,
          backdropFilter: 'blur(4px)'
        }}>
          <IconCamera size={13} />
          <span>{photos.length}</span>
        </div>
      )}
    </div>
  )
}

function HospitalCard({ hospital, index = 0, viewMode = 'list', userLocation = null }) {
  const navigate = useNavigate()
  const { isHospitalFavorite, toggleFavoriteHospital } = useFavorites()
  const isFavorite = isHospitalFavorite(hospital.id)
  const [copied, setCopied] = useState(false)

  const handleShare = async (e) => {
    if (e) e.stopPropagation()
    const url = `${window.location.origin}${getHospitalUrl(hospital)}`
    const title = hospital.name || 'হাসপাতাল প্রোফাইল'

    if (navigator.share && /mobile|android|iphone|ipad/i.test(navigator.userAgent)) {
      try {
        await navigator.share({
          title,
          text: `${title} - Doctor Booklet`,
          url
        })
        return
      } catch (err) {
        if (err.name === 'AbortError') return
      }
    }

    let copiedOk = false
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url)
        copiedOk = true
      }
    } catch {}

    if (!copiedOk) {
      try {
        const textArea = document.createElement('textarea')
        textArea.value = url
        textArea.style.position = 'fixed'
        textArea.style.left = '-999999px'
        textArea.style.top = '-999999px'
        document.body.appendChild(textArea)
        textArea.focus()
        textArea.select()
        copiedOk = document.execCommand('copy')
        document.body.removeChild(textArea)
      } catch {}
    }

    setCopied(true)
    toast.success('হাসপাতালের প্রোফাইল লিংক কপি করা হয়েছে!', { id: `hosp-share-${hospital.id}` })
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDetails = (e) => {
    if (e && e.stopPropagation) e.stopPropagation()
    navigate(getHospitalUrl(hospital), { state: { initialHospital: hospital } })
  }

  const prefetchTimerRef = useRef(null)

  const handleMouseEnter = () => {
    // 70ms debounce: only triggers when user pauses over card intentionally, avoiding scroll spam
    if (prefetchTimerRef.current) clearTimeout(prefetchTimerRef.current)
    prefetchTimerRef.current = setTimeout(() => {
      prefetchHospital(hospital)
    }, 70)
  }

  const handleMouseLeave = () => {
    if (prefetchTimerRef.current) {
      clearTimeout(prefetchTimerRef.current)
      prefetchTimerRef.current = null
    }
  }

  const handleTouchStart = () => {
    prefetchHospital(hospital)
  }

  const locationText = [
    hospital.upazila?.name_bn || hospital.upazila?.name,
    hospital.district?.name_bn || hospital.district?.name || 'ঢাকা'
  ].filter(Boolean).join(', ')

  // Distance computation (either pre-calculated by backend API, or client-side calculated)
  let effectiveDistance = hospital.distance_km !== undefined && hospital.distance_km !== null ? hospital.distance_km : null
  if (effectiveDistance === null && userLocation?.latitude && userLocation?.longitude && hospital?.latitude && hospital?.longitude) {
    effectiveDistance = calculateDistance(userLocation.latitude, userLocation.longitude, hospital.latitude, hospital.longitude)
  }
  const distanceText = effectiveDistance !== null ? formatDistance(effectiveDistance, { locale: 'bn' }) : null

  // Doctor count computation
  const doctorsCount = Number(
    hospital.doctors_count ?? 
    hospital.doctor_count ?? 
    hospital.stats?.doctors?.count ?? 
    (Array.isArray(hospital.doctors) ? hospital.doctors.length : 0)
  ) || 0
  const doctorsText = doctorsCount > 0 ? `${toBengaliNumerals(doctorsCount)} জন ডাক্তার` : 'অভিজ্ঞ ডাক্তার সুবিধা'

  // Dynamic rating computation (0.0 (0) when no reviews yet — never fake 5.0)
  const ratingAvgNum = Number(hospital.rating_avg ?? hospital.rating ?? hospital.average_rating ?? 0)
  const ratingValueBn = toBengaliNumerals(!Number.isNaN(ratingAvgNum) && ratingAvgNum > 0 ? ratingAvgNum.toFixed(1) : '0.0')
  const reviewCountNum = Number(hospital.review_count ?? hospital.rating_count ?? hospital.total_reviews ?? hospital.reviews_count ?? 0) || 0
  const reviewCountBn = toBengaliNumerals(reviewCountNum)

  // Clean Bengali Hospital Type Label (replaces raw English "Private Hospital" / "ACTIVE")
  const hospitalTypeBn = (() => {
    const raw = String(hospital.hospital_type || hospital.type || '').trim()
    const lower = raw.toLowerCase()
    if (!lower) return 'হাসপাতাল'
    if (lower.includes('private') || lower.includes('বেসরকারি')) return 'বেসরকারি হাসপাতাল'
    if (lower.includes('govt') || lower.includes('government') || lower.includes('সরকারি')) return 'সরকারি হাসপাতাল'
    if (lower.includes('diagnostic') || lower.includes('ডায়াগনস্টিক') || lower.includes('ডায়াগনস্টিক')) return 'ডায়াগনস্টিক সেন্টার'
    if (lower.includes('clinic') || lower.includes('ক্লিনিক')) return 'ক্লিনিক'
    if (lower.includes('specialized') || lower.includes('বিশেষায়িত')) return 'বিশেষায়িত হাসপাতাল'
    return raw
  })()

  const isVerifiedHospital = Boolean(
    hospital?.is_active ||
    hospital?.license_number ||
    hospital?.top_10_hospital === 'yes' ||
    hospital?.verification_status === 'approved'
  )

  /* ── 1. COMPACT MAP VIEW CARD (Matching Right Column in Map Screenshot) ── */
  if (viewMode === 'map-compact') {
    return (
      <div
        onClick={handleDetails}
        style={{
          background: 'white',
          borderRadius: 8,
          border: '1px solid #E2E8F0',
          padding: 10,
          cursor: 'pointer',
          display: 'flex',
          gap: 12,
          marginBottom: 10,
          transition: 'all 0.2s ease',
          boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
        }}
        onMouseEnter={e => {
          e.currentTarget.style.borderColor = '#00A88C'
          e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.06)'
        }}
        onMouseLeave={e => {
          e.currentTarget.style.borderColor = '#E2E8F0'
          e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.03)'
        }}
      >
        <OptimizedImage
          src={getMediaUrl(hospital.photo_url, DEMO_HOSPITAL)}
          fallback={DEMO_HOSPITAL}
          alt={hospital.name}
          width={105}
          height={82}
          borderRadius={6}
          style={{ objectFit: 'cover', flexShrink: 0 }}
        />

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minWidth: 0 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
              <h4 style={{
                fontSize: 13.5,
                fontWeight: 800,
                color: '#0F172A',
                margin: '0 0 2px 0',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                maxWidth: '100%',
                minWidth: 0
              }} title={hospital.name}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>
                  {hospital.name}
                </span>
                {isVerifiedHospital && <VerifiedBadge size={14} title="যাচাইকৃত প্রতিষ্ঠান" />}
              </h4>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); toggleFavoriteHospital(hospital) }}
                  title="পছন্দের তালিকায় রাখুন"
                  aria-label="পছন্দের তালিকায় রাখুন"
                  style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: isFavorite ? '#EF4444' : '#94A3B8' }}
                >
                  <IconHeart size={14} fill={isFavorite ? '#EF4444' : 'none'} />
                </button>
              </div>
            </div>
            <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4 }}>
              <IconMapPin size={12} color="#94A3B8" style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{locationText || 'ঢাকা'}</span>
            </div>
            {distanceText && (
              <div style={{ marginTop: 2 }}>
                <span style={{
                  background: '#ECFDF5',
                  color: '#059669',
                  border: '1px solid #A7F3D0',
                  borderRadius: 12,
                  padding: '1px 6px',
                  fontSize: 10,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3
                }}>
                  <IconNavigation size={10} />
                  <span>{distanceText}</span>
                </span>
              </div>
            )}
            <div style={{ fontSize: 11, color: '#475569', marginTop: 4, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <span>🩺 {doctorsCount > 0 ? `${toBengaliNumerals(doctorsCount)} জন ডাক্তার` : 'অভিজ্ঞ ডাক্তার'}</span>
              <span>•</span>
              <span>🚑 ২৪/৭ জরুরি</span>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
            <span style={{ fontSize: 11, fontWeight: 700, background: '#F1F5F9', color: '#334155', padding: '2px 8px', borderRadius: 4, fontFamily: "'Hind Siliguri', sans-serif" }}>
              {hospital.type === 'private' ? 'প্রাইভেট' : hospital.type === 'government' ? 'সরকারি' : 'হাসপাতাল'}
            </span>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#0B192C', display: 'flex', alignItems: 'center', gap: 2 }}>
              View →
            </span>
          </div>
        </div>
      </div>
    )
  }

  /* ── 2. DESKTOP/MOBILE LIST VIEW CARD ── */
  if (viewMode === 'list') {
    return (
      <>
        <style>{`
          .hosp-card-actions {
            display: flex;
            gap: 8px;
            align-items: center;
          }
          .hosp-list-image-box {
            width: 204px;
            min-width: 204px;
            align-self: stretch;
            position: relative;
            background: #F1F5F9;
            flex-shrink: 0;
            overflow: hidden;
            display: flex;
            flex-direction: column;
          }
          .hosp-list-image-box .hosp-list-img-wrapper {
            width: 100% !important;
            height: 100% !important;
            min-height: 100% !important;
            flex: 1 1 auto !important;
          }
          .hosp-list-image-box .hosp-list-img-wrapper img {
            width: 100% !important;
            height: 100% !important;
            object-fit: cover !important;
          }
          .hosp-btn-detail,
          .hosp-btn-book {
            height: 39px;
            border-radius: 10px;
            font-size: 13px;
            font-weight: 700;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            white-space: nowrap;
            font-family: 'Hind Siliguri', sans-serif;
            transition: all 0.2s ease;
          }
          .hosp-btn-detail {
            background: #FFFFFF;
            color: #0F172A;
            border: 1.5px solid #CBD5E1;
            padding: 0 15px;
          }
          .hosp-btn-detail:hover {
            border-color: #00B875;
            color: #00B875;
            background: #F0FDF4;
          }
          .hosp-btn-book {
            background: linear-gradient(135deg, #00B875 0%, #059669 100%);
            color: #FFFFFF;
            border: none;
            padding: 0 18px;
            font-weight: 800;
            box-shadow: 0 4px 12px rgba(0, 184, 117, 0.26);
          }
          .hosp-btn-book:hover {
            filter: brightness(1.04);
            box-shadow: 0 6px 16px rgba(0, 184, 117, 0.34);
          }
          @media (max-width: 767px) {
            .hosp-list-card {
              flex-direction: column !important;
            }
            .hosp-list-image-box {
              width: 100% !important;
              min-width: 100% !important;
              height: 185px !important;
              align-self: auto !important;
              background: #F8FAFC !important;
            }
            .hosp-list-image-box .hosp-list-img-wrapper img {
              object-fit: contain !important;
              object-position: center !important;
            }
            .hosp-card-bottom {
              flex-direction: column !important;
              align-items: stretch !important;
              gap: 12px !important;
              margin-top: 14px !important;
            }
            .hosp-card-actions {
              width: 100% !important;
              display: flex !important;
              gap: 8px !important;
            }
            .hosp-btn-detail,
            .hosp-btn-book {
              flex: 1 !important;
              padding: 0 4px !important;
              font-size: 12.5px !important;
              height: 40px !important;
              white-space: nowrap !important;
            }
          }
        `}</style>
        <div
          onClick={handleDetails}
          className="hosp-list-card"
          style={{
            background: 'white',
            borderRadius: 14,
            border: '1px solid #E2E8F0',
            padding: 0,
            cursor: 'pointer',
            transition: 'all 0.22s ease',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'stretch',
            boxShadow: '0 2px 10px rgba(15, 23, 42, 0.035)',
            marginBottom: 14
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = '#00B875'
            e.currentTarget.style.boxShadow = '0 10px 24px -6px rgba(0, 184, 117, 0.14)'
            handleMouseEnter()
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = '#E2E8F0'
            e.currentTarget.style.boxShadow = '0 2px 10px rgba(15, 23, 42, 0.035)'
            handleMouseLeave()
          }}
          onTouchStart={handleTouchStart}
        >
          {/* Featured Image Box with Interactive Slider */}
          <HospitalCardImageSlider hospital={hospital} width={204} height={175} />

          {/* Right Details Box */}
          <div style={{
            flex: 1,
            padding: '15px 18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minWidth: 0
          }}>
            {/* Top Title & Action Buttons */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                    <h3 style={{
                      fontSize: 17.5,
                      fontWeight: 800,
                      color: '#0F172A',
                      margin: 0,
                      fontFamily: "'Hind Siliguri', sans-serif",
                      lineHeight: 1.25,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      maxWidth: '100%',
                      minWidth: 0
                    }}>
                      <span>{hospital.name}</span>
                      {isVerifiedHospital && <VerifiedBadge size={18} title="যাচাইকৃত প্রতিষ্ঠান" />}
                    </h3>
                    <span style={{
                      background: '#F1F5F9',
                      color: '#334155',
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 9px',
                      borderRadius: 999,
                      fontFamily: "'Hind Siliguri', sans-serif"
                    }}>
                      {hospitalTypeBn}
                    </span>
                    {hospital.has_emergency && (
                      <span style={{
                        background: '#FEF2F2',
                        color: '#DC2626',
                        border: '1px solid #FECACA',
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '1px 8px',
                        borderRadius: 999,
                        fontFamily: "'Hind Siliguri', sans-serif"
                      }}>
                        ২৪/৭ জরুরি
                      </span>
                    )}
                  </div>

                  {/* Location + Distance Row */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                    color: '#64748B',
                    fontSize: 13,
                    fontWeight: 500,
                    fontFamily: "'Hind Siliguri', sans-serif",
                    marginTop: 4
                  }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
                      <IconMapPin size={14} color="#00B875" style={{ flexShrink: 0 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {hospital.address || locationText || 'ঢাকা'}
                      </span>
                    </span>
                    {distanceText && (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        background: '#ECFDF5',
                        color: '#059669',
                        border: '1px solid #A7F3D0',
                        borderRadius: 999,
                        padding: '1px 8px',
                        fontSize: 11,
                        fontWeight: 700,
                        flexShrink: 0
                      }}>
                        <IconNavigation size={11} color="#059669" />
                        <span>{distanceText}</span>
                      </span>
                    )}
                  </div>

                  {/* Doctors & Hotline Metadata Row */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    flexWrap: 'wrap',
                    color: '#334155',
                    fontSize: 12.5,
                    fontWeight: 600,
                    fontFamily: "'Hind Siliguri', sans-serif",
                    marginTop: 6
                  }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <IconStethoscope size={14} color="#00A88C" style={{ flexShrink: 0 }} />
                      <span>{doctorsText}</span>
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <IconStarFilled size={13.5} color="#F59E0B" style={{ flexShrink: 0 }} />
                      <span style={{ fontWeight: 800, color: '#0F172A' }}>{ratingValueBn}</span>
                      <span style={{ fontWeight: 500, color: '#64748B', fontSize: 12 }}>({reviewCountBn})</span>
                    </span>
                    {(hospital.hotline || hospital.phone) && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#475569' }}>
                        <IconPhone size={13.5} color="#00A88C" style={{ flexShrink: 0 }} />
                        <span>{hospital.hotline || hospital.phone}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Share & Heart Action Icons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={handleShare}
                    title={copied ? "লিংক কপি করা হয়েছে" : "শেয়ার করুন"}
                    aria-label="শেয়ার করুন"
                    style={{
                      background: copied ? 'rgba(0, 184, 117, 0.1)' : '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      color: copied ? '#00B875' : '#64748B',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {copied ? <IconCheck size={16} color="#00B875" /> : <IconShare size={16} />}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); toggleFavoriteHospital(hospital) }}
                    title="পছন্দের তালিকায় রাখুন"
                    aria-label="পছন্দের তালিকায় রাখুন"
                    style={{
                      background: isFavorite ? '#FEF2F2' : '#F8FAFC',
                      border: isFavorite ? '1px solid #FECACA' : '1px solid #E2E8F0',
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      color: isFavorite ? '#EF4444' : '#64748B',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <IconHeart size={16} fill={isFavorite ? '#EF4444' : 'none'} />
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Divider + Quick Info + Buttons */}
            <div
              className="hosp-card-bottom"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                marginTop: 14,
                paddingTop: 12,
                borderTop: '1px solid #F1F5F9'
              }}
            >
              <a
                href={getGoogleMapsDirectionsUrl(hospital?.latitude, hospital?.longitude, hospital?.address || hospital?.name || '', userLocation?.latitude, userLocation?.longitude)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: '#059669',
                  textDecoration: 'none',
                  fontFamily: "'Hind Siliguri', sans-serif"
                }}
              >
                <IconDirections size={16} />
                <span>দিকনির্দেশনা দেখুন</span>
              </a>

              {/* Action Buttons */}
              <div className="hosp-card-actions">
                <button
                  type="button"
                  onClick={handleDetails}
                  className="hosp-btn-detail"
                >
                  <IconEye size={16} />
                  <span>বিস্তারিত দেখুন</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); navigate(`/doctors?hospital_id=${hospital.id}`) }}
                  className="hosp-btn-book"
                >
                  <IconCalendarEvent size={16} color="#FFFFFF" />
                  <span>অ্যাপয়েন্টমেন্ট নিন</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </>
    )
  }

  /* ── 3. STANDARD GRID VIEW CARD ── */
  return (
    <div
      onClick={handleDetails}
      style={{
        background: 'white', borderRadius: 14, border: '1px solid #E2E8F0',
        padding: '15px', cursor: 'pointer', transition: 'all 0.22s ease',
        position: 'relative', overflow: 'hidden', height: '100%',
        display: 'flex', flexDirection: 'column', boxShadow: '0 2px 10px rgba(15, 23, 42, 0.035)',
        fontFamily: "'Hind Siliguri', 'Noto Sans Bengali', sans-serif"
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = '#00B875'
        e.currentTarget.style.boxShadow = '0 10px 24px -6px rgba(0, 184, 117, 0.15)'
        handleMouseEnter()
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = '#E2E8F0'
        e.currentTarget.style.boxShadow = '0 2px 10px rgba(15, 23, 42, 0.035)'
        handleMouseLeave()
      }}
      onTouchStart={handleTouchStart}
    >
      {/* Favorite Heart Action Button */}
      <div style={{ position: 'absolute', top: 12, right: 12, zIndex: 15, display: 'flex', gap: 6, alignItems: 'center' }}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            toggleFavoriteHospital(hospital)
          }}
          title="পছন্দের তালিকায় রাখুন"
          aria-label="পছন্দের তালিকায় রাখুন"
          style={{
            background: isFavorite ? '#FEF2F2' : '#F8FAFC',
            border: isFavorite ? '1px solid #FECACA' : '1px solid #E2E8F0',
            borderRadius: '50%',
            width: 30,
            height: 30,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: isFavorite ? '#EF4444' : '#64748B',
            boxShadow: '0 1px 4px rgba(15, 23, 42, 0.04)'
          }}
        >
          <IconHeart size={15} fill={isFavorite ? '#EF4444' : 'none'} color={isFavorite ? '#EF4444' : '#64748B'} />
        </button>
      </div>

      <div style={{ display: 'flex', gap: 13, marginBottom: 14, alignItems: 'flex-start' }}>
        <div style={{
          flexShrink: 0,
          position: 'relative',
          width: 82,
          height: 88,
          borderRadius: 12,
          overflow: 'hidden',
          background: '#F8FAFC',
          border: '1px solid #E2E8F0'
        }}>
          <OptimizedImage
            src={getMediaUrl(hospital.photo_url, DEMO_HOSPITAL)}
            fallback={DEMO_HOSPITAL}
            alt={hospital.name}
            width={82}
            height={88}
            borderRadius={12}
            style={{ objectFit: 'cover', width: '100%', height: '100%' }}
          />
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0, paddingRight: 34 }}>
          <h4 style={{
            fontWeight: 800,
            color: '#0F172A',
            fontSize: 15,
            lineHeight: 1.25,
            margin: 0,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            maxWidth: '100%',
            minWidth: 0
          }} title={hospital.name}>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>
              {hospital.name}
            </span>
            {isVerifiedHospital && <VerifiedBadge size={16} title="যাচাইকৃত প্রতিষ্ঠান" />}
          </h4>

          {/* Location + Inline Distance Pill (Keeps vertical height uniform across all cards) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#64748B', fontSize: 12.5, fontWeight: 500, minWidth: 0 }}>
            <IconMapPin size={13.5} color="#00B875" style={{ flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>
              {locationText || 'ঢাকা'}
            </span>
            {distanceText && (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 2,
                background: '#ECFDF5',
                color: '#059669',
                border: '1px solid #A7F3D0',
                borderRadius: 999,
                padding: '0 6px',
                fontSize: 10.5,
                fontWeight: 700,
                lineHeight: 1.5,
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}>
                <IconNavigation size={9.5} color="#059669" style={{ flexShrink: 0 }} />
                <span>{distanceText}</span>
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#334155', fontSize: 12.5, fontWeight: 600 }}>
            <IconStethoscope size={13.5} color="#00A88C" style={{ flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doctorsText}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'nowrap', overflow: 'hidden', marginTop: 1 }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              fontSize: 12,
              lineHeight: 1,
              whiteSpace: 'nowrap',
              flexShrink: 0
            }}>
              <IconStarFilled size={13} color="#F59E0B" style={{ flexShrink: 0 }} />
              <span style={{ fontWeight: 800, color: '#0F172A' }}>{ratingValueBn}</span>
              <span style={{ fontWeight: 500, color: '#64748B' }}>({reviewCountBn})</span>
            </span>
            {hospital.has_emergency && (
              <span style={{
                background: '#FEF2F2',
                color: '#DC2626',
                border: '1px solid #FECACA',
                fontSize: 10.5,
                fontWeight: 700,
                padding: '1px 7px',
                borderRadius: 999,
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}>
                ২৪/৭ জরুরি
              </span>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 7, marginTop: 'auto', minWidth: 0 }}>
        <button
          type="button"
          onClick={handleDetails}
          style={{
            flex: '0.88 1 0%',
            minWidth: 0,
            height: 38,
            borderRadius: 10,
            border: '1.5px solid #CBD5E1',
            background: 'white',
            color: '#0F172A',
            fontWeight: 700,
            fontSize: 12,
            padding: '0 8px',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
            whiteSpace: 'nowrap',
            fontFamily: "'Hind Siliguri', sans-serif",
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = '#00B875'; e.currentTarget.style.color = '#00B875'; e.currentTarget.style.background = '#F0FDF4' }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = '#CBD5E1'; e.currentTarget.style.color = '#0F172A'; e.currentTarget.style.background = 'white' }}
        >
          <IconEye size={14} style={{ flexShrink: 0 }} />
          <span>বিস্তারিত</span>
        </button>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); navigate(`/doctors?hospital_id=${hospital.id}`) }}
          style={{
            flex: '1.3 1 0%',
            minWidth: 0,
            height: 38,
            borderRadius: 10,
            border: 'none',
            background: 'linear-gradient(135deg, #00B875 0%, #059669 100%)',
            color: 'white',
            fontWeight: 800,
            fontSize: 12,
            padding: '0 10px',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 12px rgba(0, 184, 117, 0.26)',
            fontFamily: "'Hind Siliguri', sans-serif",
            transition: 'filter 0.15s ease, box-shadow 0.15s ease'
          }}
          onMouseEnter={e => { e.currentTarget.style.filter = 'brightness(1.04)'; e.currentTarget.style.boxShadow = '0 6px 15px rgba(0, 184, 117, 0.34)' }}
          onMouseLeave={e => { e.currentTarget.style.filter = 'none'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 184, 117, 0.26)' }}
        >
          <IconCalendarEvent size={14} color="#FFFFFF" style={{ flexShrink: 0 }} />
          <span>অ্যাপয়েন্টমেন্ট নিন</span>
        </button>
      </div>
    </div>
  )
}

export default memo(HospitalCard)
