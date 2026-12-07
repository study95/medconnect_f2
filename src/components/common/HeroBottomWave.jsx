import React from 'react'

/**
 * Shared 3-layer soft wave bottom transition for public hero sections.
 * Matches the page background seamlessly via `fill` (default: #F8FAFC).
 */
export default function HeroBottomWave({ fill = '#F8FAFC', height = 64, mobileHeight = 34, className = '' }) {
  return (
    <div
      className={`db-hero-bottom-wave ${className}`}
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: -1,
        right: -1,
        bottom: -2,
        width: 'calc(100% + 2px)',
        height,
        pointerEvents: 'none',
        zIndex: 1,
        lineHeight: 0,
        '--db-wave-mobile-h': `${mobileHeight}px`,
      }}
    >
      <svg
        viewBox="0 0 1440 92"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ display: 'block', width: '100%', height: '100%' }}
      >
        <path
          d="M0,42 C240,86 480,4 760,44 C1020,82 1240,22 1440,48 L1440,90 L0,90 Z"
          fill="rgba(255, 255, 255, 0.22)"
        />
        <path
          d="M0,56 C300,14 580,84 900,46 C1140,18 1320,52 1440,38 L1440,90 L0,90 Z"
          fill="rgba(248, 250, 252, 0.42)"
        />
        <path
          d="M0,62 C280,92 560,26 880,62 C1120,88 1310,48 1440,60 L1440,92 L0,92 Z"
          fill={fill}
        />
      </svg>
      <style>{`
        @media (max-width: 767.98px) {
          .db-hero-bottom-wave {
            height: var(--db-wave-mobile-h, 34px) !important;
          }
        }
      `}</style>
    </div>
  )
}
