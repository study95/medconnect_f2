import React, { useRef, useState, useEffect, useCallback } from 'react'
import {
  IconChevronLeft,
  IconChevronRight,
  IconCalendarCheck,
  IconHistory,
  IconFlame,
  IconSparkles,
  IconMapPin,
  IconArrowRight,
  IconStethoscope,
} from '@tabler/icons-react'
import CompactDoctorCard from './CompactDoctorCard'
import { formatRelativeViewedTimeBn } from '../../utils/recentlyViewedDoctors'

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
  if (!raw) return 'বিভাগীয় ডাক্তার'
  const lower = raw.toLowerCase().replace(/\s*division\s*/i, '').trim()
  const bn = DIVISION_BN_MAP[lower] || raw.replace(/\s*বিভাগ\s*$/, '').trim()
  return `${bn} বিভাগের ডাক্তার`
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

export default function DoctorDiscoverySections({
  todayDoctors = [],
  loadingToday = false,
  recentDoctors = [],
  onRemoveRecent,
  onClearRecent,
  popularDoctors = [],
  loadingPopular = false,
  newestDoctors = [],
  loadingNewest = false,
  divisionSections = [],
  loadingDivisions = false,
  onSeeAllToday,
  onSeeAllPopular,
  onSeeAllNewest,
  onSeeAllDivision,
  onSeeAllDoctors,
}) {
  const showToday = loadingToday || todayDoctors.length > 0
  const showRecent = recentDoctors.length > 0
  const showPopular = loadingPopular || popularDoctors.length > 0
  const showNewest = loadingNewest || newestDoctors.length > 0
  const validDivisions = Array.isArray(divisionSections)
    ? divisionSections.filter((d) => d && Array.isArray(d.doctors) && d.doctors.length > 0)
    : []
  const showDivisions = loadingDivisions || validDivisions.length > 0

  if (!showToday && !showRecent && !showPopular && !showNewest && !showDivisions) return null

  return (
    <div className="doc-disc-wrapper">
      {/* 1. TODAY'S DOCTORS SECTION */}
      {showToday && (
        <section className="doc-disc-section" aria-label="আজ যেসব ডাক্তার বসবেন">
          <div className="doc-disc-header">
            <div className="doc-disc-title-wrap">
              <span className="doc-disc-icon-pill is-mint">
                <IconCalendarCheck size={16} stroke={2.2} />
              </span>
              <h2 className="doc-disc-title">আজ যেসব ডাক্তার বসবেন</h2>
            </div>
            {todayDoctors.length > 0 && (
              <button
                type="button"
                className="doc-disc-see-all"
                onClick={onSeeAllToday}
              >
                <span>সব দেখুন</span>
                <IconChevronRight size={15} stroke={2.3} />
              </button>
            )}
          </div>

          {loadingToday ? (
            <DiscoverySkeletonRow />
          ) : (
            <HorizontalCarousel itemGap={10}>
              {todayDoctors.map((doc) => (
                <div key={`today-${doc.id}`} className="doc-disc-slide">
                  <CompactDoctorCard doctor={doc} badgeType="today" />
                </div>
              ))}
            </HorizontalCarousel>
          )}
        </section>
      )}

      {/* 2. RECENTLY VIEWED DOCTORS (Consistent CompactDoctorCard + Minimal Viewed Time) */}
      {showRecent && (
        <section className="doc-disc-section" aria-label="সম্প্রতি দেখা ডাক্তার">
          <div className="doc-disc-header">
            <div className="doc-disc-title-wrap">
              <span className="doc-disc-icon-pill is-indigo">
                <IconHistory size={16} stroke={2.2} />
              </span>
              <h2 className="doc-disc-title">সম্প্রতি দেখা ডাক্তার</h2>
            </div>
            {onClearRecent && (
              <button
                type="button"
                className="doc-disc-clear-link"
                onClick={onClearRecent}
              >
                সব মুছুন
              </button>
            )}
          </div>

          <HorizontalCarousel itemGap={10}>
            {recentDoctors.slice(0, 10).map((doc) => (
              <div key={`recent-${doc.id}`} className="doc-disc-slide">
                <CompactDoctorCard
                  doctor={doc}
                  viewedAtText={formatRelativeViewedTimeBn(doc.viewed_at)}
                  onRemove={onRemoveRecent}
                />
              </div>
            ))}
          </HorizontalCarousel>
        </section>
      )}

      {/* 3. MOST VIEWED / POPULAR DOCTORS SECTION */}
      {showPopular && (
        <section className="doc-disc-section" aria-label="জনপ্রিয় ডাক্তার">
          <div className="doc-disc-header">
            <div className="doc-disc-title-wrap">
              <span className="doc-disc-icon-pill is-amber">
                <IconFlame size={16} stroke={2.2} />
              </span>
              <h2 className="doc-disc-title">জনপ্রিয় ডাক্তার</h2>
            </div>
            {popularDoctors.length > 0 && (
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

          {loadingPopular ? (
            <DiscoverySkeletonRow />
          ) : (
            <HorizontalCarousel itemGap={10}>
              {popularDoctors.map((doc) => (
                <div key={`pop-${doc.id}`} className="doc-disc-slide">
                  <CompactDoctorCard doctor={doc} />
                </div>
              ))}
            </HorizontalCarousel>
          )}
        </section>
      )}

      {/* 4. NEWLY ADDED DOCTORS SECTION */}
      {showNewest && (
        <section className="doc-disc-section" aria-label="নতুন যুক্ত ডাক্তার">
          <div className="doc-disc-header">
            <div className="doc-disc-title-wrap">
              <span className="doc-disc-icon-pill is-sky">
                <IconSparkles size={16} stroke={2.2} />
              </span>
              <h2 className="doc-disc-title">নতুন যুক্ত ডাক্তার</h2>
            </div>
            {newestDoctors.length > 0 && onSeeAllNewest && (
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

          {loadingNewest ? (
            <DiscoverySkeletonRow />
          ) : (
            <HorizontalCarousel itemGap={10}>
              {newestDoctors.map((doc) => (
                <div key={`new-${doc.id}`} className="doc-disc-slide">
                  <CompactDoctorCard doctor={doc} />
                </div>
              ))}
            </HorizontalCarousel>
          )}
        </section>
      )}

      {/* 5. DIVISION-WISE DOCTOR SECTIONS (Single Cached API, Active Divisions Only) */}
      {loadingDivisions && validDivisions.length === 0 && (
        <section className="doc-disc-section" aria-label="বিভাগভিত্তিক ডাক্তার">
          <div className="doc-disc-header">
            <div className="doc-disc-title-wrap">
              <span className="doc-disc-icon-pill is-teal">
                <IconMapPin size={16} stroke={2.2} />
              </span>
              <h2 className="doc-disc-title">বিভাগভিত্তিক ডাক্তার</h2>
            </div>
          </div>
          <DiscoverySkeletonRow />
        </section>
      )}

      {validDivisions.map((div) => {
        const heading = getDivisionHeadingBn(div)
        const count = div.doctors_count ?? div.doctors.length
        return (
          <section
            key={`div-sec-${div.id}`}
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
                    {toBnDigits(count)} জন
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
              {div.doctors.map((doc) => (
                <div key={`div-${div.id}-doc-${doc.id}`} className="doc-disc-slide">
                  <CompactDoctorCard doctor={doc} />
                </div>
              ))}
            </HorizontalCarousel>
          </section>
        )
      })}

      {/* 6. BROWSE ALL DOCTORS FLAT GRID SHORTCUT */}
      {onSeeAllDoctors && (
        <div className="doc-disc-browse-all-wrap">
          <button
            type="button"
            className="doc-disc-browse-all-btn"
            onClick={onSeeAllDoctors}
          >
            <IconStethoscope size={17} stroke={2.2} />
            <span>সকল ডাক্তারের তালিকা দেখুন</span>
            <IconArrowRight size={15} stroke={2.4} />
          </button>
        </div>
      )}
    </div>
  )
}
