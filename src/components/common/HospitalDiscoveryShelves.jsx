import React, { useRef, useState, useEffect, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  IconChevronLeft,
  IconChevronRight,
  IconHistory,
  IconFlame,
  IconSparkles,
  IconMapPin,
  IconArrowRight,
  IconBuildingHospital,
} from '@tabler/icons-react'
import CompactHospitalCard from './CompactHospitalCard'
import { getHospitals, getHospitalsByDivision } from '../../api/hospitalApi'
import { useRecentlyViewedHospitals } from '../../utils/recentlyViewedHospitals'
import { formatRelativeViewedTimeBn } from '../../utils/recentlyViewedDoctors'
import './doctorDiscovery.css'

const EN_TO_BN_DIGITS = {
  '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
  '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯',
}
const toBnDigits = (val) =>
  val !== null && val !== undefined && val !== ''
    ? String(val).replace(/\d/g, (d) => EN_TO_BN_DIGITS[d] || d)
    : ''

const DIVISION_BN_MAP = {
  dhaka: 'ঢাকা',
  sylhet: 'সিলেট',
  chattogram: 'চট্টগ্রাম',
  chittagong: 'চট্টগ্রাম',
  chattagram: 'চট্টগ্রাম',
  rajshahi: 'রাজশাহী',
  khulna: 'খুলনা',
  barishal: 'বরিশাল',
  barisal: 'বরিশাল',
  rangpur: 'রংপুর',
  mymensingh: 'ময়মনসিংহ',
}

function getDivisionHeadingBn(div) {
  const raw = (div?.bangla_name || div?.name || '').trim()
  if (!raw) return 'বিভাগীয় হাসপাতাল'
  const lower = raw.toLowerCase().replace(/\s*division\s*/i, '').trim()
  const bn = DIVISION_BN_MAP[lower] || raw.replace(/\s*বিভাগ\s*$/, '').trim()
  return `${bn} বিভাগের হাসপাতাল`
}

function HorizontalCarousel({ children, itemGap = 10 }) {
  const scrollerRef = useRef(null)
  const [canLeft, setCanLeft] = useState(false)
  const [canRight, setCanRight] = useState(false)

  const updateScrollArrows = useCallback(() => {
    const el = scrollerRef.current
    if (!el) return
    setCanLeft(el.scrollLeft > 6)
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 6)
  }, [])

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    updateScrollArrows()
    el.addEventListener('scroll', updateScrollArrows, { passive: true })
    let ro = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateScrollArrows)
      ro.observe(el)
    }
    window.addEventListener('resize', updateScrollArrows)
    return () => {
      el.removeEventListener('scroll', updateScrollArrows)
      window.removeEventListener('resize', updateScrollArrows)
      if (ro) ro.disconnect()
    }
  }, [updateScrollArrows, children])

  const scrollByDir = (dir) => {
    const el = scrollerRef.current
    if (!el) return
    const amount = Math.max(220, Math.round(el.clientWidth * 0.72))
    el.scrollBy({ left: dir * amount, behavior: 'smooth' })
  }

  return (
    <div className={`doc-disc-carousel-wrap ${canLeft ? 'has-left-fade' : ''} ${canRight ? 'has-right-fade' : ''}`}>
      {canLeft && (
        <button
          type="button"
          className="doc-disc-arrow is-left"
          onClick={() => scrollByDir(-1)}
          aria-label="পূর্ববর্তী"
        >
          <IconChevronLeft size={18} stroke={2.4} />
        </button>
      )}

      <div
        ref={scrollerRef}
        className="doc-disc-carousel-track"
        style={{ gap: itemGap }}
      >
        {children}
      </div>

      {canRight && (
        <button
          type="button"
          className="doc-disc-arrow is-right"
          onClick={() => scrollByDir(1)}
          aria-label="পরবর্তী"
        >
          <IconChevronRight size={18} stroke={2.4} />
        </button>
      )}
    </div>
  )
}

function DiscoverySkeletonRow() {
  return (
    <div className="doc-disc-carousel-track" style={{ gap: 10 }}>
      {[1, 2, 3, 4].map((n) => (
        <div key={n} className="doc-disc-slide">
          <div className="compact-doc-card is-skeleton">
            <div className="doc-disc-skel-circle" />
            <div className="doc-disc-skel-line w-70" />
            <div className="doc-disc-skel-line w-55" />
            <div className="doc-disc-skel-line w-85" />
            <div className="doc-disc-skel-btn" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function HospitalDiscoveryShelves({
  userLocation,
  onSeeAllPopular,
  onSeeAllNewest,
  onSeeAllDivision,
  onShowAllFlatGrid,
}) {
  // 1. Recently Viewed Hospitals (localStorage — 0ms, zero API calls)
  const {
    hospitals: recentHospitals,
    removeHospital: removeRecentHospital,
    clearAll: clearRecentHospitals,
  } = useRecentlyViewedHospitals()

  // 2. Most Popular Hospitals (top_10=1, with automatic fallback to sort=rating if none marked top_10)
  const popularQuery = useQuery({
    queryKey: ['hospitals-discovery-popular'],
    queryFn: async () => {
      const res = await getHospitals({ top_10: 1, per_page: 8 })
      const topList = res.data?.data || res.data || []
      if (Array.isArray(topList) && topList.length > 0) return topList
      const fallbackRes = await getHospitals({ sort: 'rating', per_page: 8 })
      const fallbackList = fallbackRes.data?.data || fallbackRes.data || []
      return Array.isArray(fallbackList) ? fallbackList : []
    },
    staleTime: 5 * 60 * 1000,
  })

  // 3. Newly Added Hospitals (sort=newest)
  const newestQuery = useQuery({
    queryKey: ['hospitals-discovery-newest'],
    queryFn: async () => {
      const res = await getHospitals({ sort: 'newest', per_page: 8 })
      const raw = res.data?.data || res.data || []
      return Array.isArray(raw) ? raw : []
    },
    staleTime: 5 * 60 * 1000,
  })

  // 4. Division-wise Hospitals (single Redis-cached backend endpoint)
  const divisionQuery = useQuery({
    queryKey: ['hospitals-discovery-by-division'],
    queryFn: async () => {
      const res = await getHospitalsByDivision({ limit: 10 })
      const raw = res.data?.data || res.data || []
      return Array.isArray(raw) ? raw : []
    },
    staleTime: 5 * 60 * 1000,
  })

  const popularHospitals = popularQuery.data || []
  const newestHospitals = newestQuery.data || []
  const validDivisions = Array.isArray(divisionQuery.data)
    ? divisionQuery.data.filter((d) => d && Array.isArray(d.hospitals) && d.hospitals.length > 0)
    : []

  // Hydrate recently viewed snapshots with live shelf data (e.g. banner_url for older localStorage entries)
  const liveHospitalMap = new Map()
  const indexLiveHospital = (h) => {
    if (!h) return
    if (h.id !== undefined && h.id !== null) liveHospitalMap.set(String(h.id), h)
    if (h.slug) liveHospitalMap.set(`slug:${h.slug}`, h)
  }
  popularHospitals.forEach(indexLiveHospital)
  newestHospitals.forEach(indexLiveHospital)
  validDivisions.forEach((d) => (d.hospitals || []).forEach(indexLiveHospital))

  const hydratedRecentHospitals = recentHospitals.map((hosp) => {
    const live = liveHospitalMap.get(String(hosp.id)) || (hosp.slug ? liveHospitalMap.get(`slug:${hosp.slug}`) : null)
    if (!live) return hosp
    return {
      ...hosp,
      banner_url: live.banner_url || hosp.banner_url || '',
      photo_url: live.photo_url || hosp.photo_url || '',
      logo_url: live.logo_url || hosp.logo_url || '',
    }
  })

  const showRecent = hydratedRecentHospitals.length > 0
  const showPopular = popularQuery.isLoading || popularHospitals.length > 0
  const showNewest = newestQuery.isLoading || newestHospitals.length > 0
  const showDivisions = divisionQuery.isLoading || validDivisions.length > 0

  if (!showRecent && !showPopular && !showNewest && !showDivisions) return null

  return (
    <div className="doc-disc-wrapper">
      {/* 1. RECENTLY VIEWED HOSPITALS */}
      {showRecent && (
        <section className="doc-disc-section" aria-label="সম্প্রতি দেখা হাসপাতাল">
          <div className="doc-disc-header">
            <div className="doc-disc-title-wrap">
              <span className="doc-disc-icon-pill is-indigo">
                <IconHistory size={16} stroke={2.2} />
              </span>
              <h2 className="doc-disc-title">সম্প্রতি দেখা হাসপাতাল</h2>
            </div>
            <button
              type="button"
              className="doc-disc-clear-link"
              onClick={clearRecentHospitals}
            >
              সব মুছুন
            </button>
          </div>

          <HorizontalCarousel itemGap={10}>
            {hydratedRecentHospitals.slice(0, 10).map((hosp) => (
              <div key={`recent-hosp-${hosp.id}`} className="doc-disc-slide">
                <CompactHospitalCard
                  hospital={hosp}
                  userLocation={userLocation}
                  viewedAtText={formatRelativeViewedTimeBn(hosp.viewed_at)}
                  onRemove={removeRecentHospital}
                />
              </div>
            ))}
          </HorizontalCarousel>
        </section>
      )}

      {/* 2. MOST POPULAR HOSPITALS */}
      {showPopular && (
        <section className="doc-disc-section" aria-label="জনপ্রিয় হাসপাতাল">
          <div className="doc-disc-header">
            <div className="doc-disc-title-wrap">
              <span className="doc-disc-icon-pill is-amber">
                <IconFlame size={16} stroke={2.2} />
              </span>
              <h2 className="doc-disc-title">জনপ্রিয় হাসপাতাল</h2>
            </div>
            {popularHospitals.length > 0 && onSeeAllPopular && (
              <button
                type="button"
                className="doc-disc-see-all"
                onClick={onSeeAllPopular}
              >
                <span>সব দেখুন</span>
                <IconChevronRight size={15} stroke={2.3} />
              </button>
            )}
          </div>

          {popularQuery.isLoading ? (
            <DiscoverySkeletonRow />
          ) : (
            <HorizontalCarousel itemGap={10}>
              {popularHospitals.map((hosp) => (
                <div key={`pop-hosp-${hosp.id}`} className="doc-disc-slide">
                  <CompactHospitalCard hospital={hosp} userLocation={userLocation} />
                </div>
              ))}
            </HorizontalCarousel>
          )}
        </section>
      )}

      {/* 3. NEWLY ADDED HOSPITALS */}
      {showNewest && (
        <section className="doc-disc-section" aria-label="নতুন যুক্ত হাসপাতাল">
          <div className="doc-disc-header">
            <div className="doc-disc-title-wrap">
              <span className="doc-disc-icon-pill is-sky">
                <IconSparkles size={16} stroke={2.2} />
              </span>
              <h2 className="doc-disc-title">নতুন যুক্ত হাসপাতাল</h2>
            </div>
            {newestHospitals.length > 0 && onSeeAllNewest && (
              <button
                type="button"
                className="doc-disc-see-all"
                onClick={onSeeAllNewest}
              >
                <span>সব দেখুন</span>
                <IconChevronRight size={15} stroke={2.3} />
              </button>
            )}
          </div>

          {newestQuery.isLoading ? (
            <DiscoverySkeletonRow />
          ) : (
            <HorizontalCarousel itemGap={10}>
              {newestHospitals.map((hosp) => (
                <div key={`new-hosp-${hosp.id}`} className="doc-disc-slide">
                  <CompactHospitalCard hospital={hosp} userLocation={userLocation} />
                </div>
              ))}
            </HorizontalCarousel>
          )}
        </section>
      )}

      {/* 4. DIVISION-WISE HOSPITAL SECTIONS */}
      {divisionQuery.isLoading && validDivisions.length === 0 && (
        <section className="doc-disc-section" aria-label="বিভাগভিত্তিক হাসপাতাল">
          <div className="doc-disc-header">
            <div className="doc-disc-title-wrap">
              <span className="doc-disc-icon-pill is-teal">
                <IconMapPin size={16} stroke={2.2} />
              </span>
              <h2 className="doc-disc-title">বিভাগভিত্তিক হাসপাতাল</h2>
            </div>
          </div>
          <DiscoverySkeletonRow />
        </section>
      )}

      {validDivisions.map((div) => {
        const heading = getDivisionHeadingBn(div)
        const count = div.hospitals_count ?? div.hospitals.length
        return (
          <section
            key={`div-hosp-sec-${div.id}`}
            className="doc-disc-section"
            aria-label={heading}
          >
            <div className="doc-disc-header">
              <div className="doc-disc-title-wrap">
                <span className="doc-disc-icon-pill is-teal">
                  <IconMapPin size={16} stroke={2.2} />
                </span>
                <h2 className="doc-disc-title">{heading}</h2>
                {count > 0 && (
                  <span className="doc-disc-count-pill">
                    {toBnDigits(count)} টি
                  </span>
                )}
              </div>
              {onSeeAllDivision && (
                <button
                  type="button"
                  className="doc-disc-see-all"
                  onClick={() => onSeeAllDivision(div)}
                >
                  <span>সব দেখুন</span>
                  <IconChevronRight size={15} stroke={2.3} />
                </button>
              )}
            </div>

            <HorizontalCarousel itemGap={10}>
              {div.hospitals.map((hosp) => (
                <div key={`div-${div.id}-hosp-${hosp.id}`} className="doc-disc-slide">
                  <CompactHospitalCard hospital={hosp} userLocation={userLocation} />
                </div>
              ))}
            </HorizontalCarousel>
          </section>
        )
      })}

      {/* 5. BROWSE ALL HOSPITALS FLAT GRID SHORTCUT */}
      {onShowAllFlatGrid && (
        <div className="doc-disc-browse-all-wrap">
          <button
            type="button"
            className="doc-disc-browse-all-btn"
            onClick={onShowAllFlatGrid}
          >
            <IconBuildingHospital size={17} stroke={2.2} />
            <span>সকল হাসপাতালের তালিকা দেখুন</span>
            <IconArrowRight size={15} stroke={2.4} />
          </button>
        </div>
      )}
    </div>
  )
}
