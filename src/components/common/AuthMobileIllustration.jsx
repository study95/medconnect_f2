import React, { memo } from 'react'

/**
 * Light, airy, zero-dark minimalist healthcare illustrations for Doctor Booklet
 * mobile auth pages (Login, Register, Forgot/Reset Password).
 * Bright soft mint, pure white, and crisp emerald — zero heavy dark tones or visual clutter.
 */
function AuthMobileIllustration({ variant = 'login', height = 112 }) {
  if (variant === 'register') {
    return (
      <svg
        viewBox="0 0 200 124"
        style={{ height, width: 'auto', display: 'block' }}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Soft pastel mint ambient halo */}
        <circle cx="100" cy="64" r="50" fill="#ECFDF5" />
        <circle cx="152" cy="34" r="10" fill="#E0F2FE" />
        <circle cx="46" cy="88" r="7" fill="#D1FAE5" />

        {/* Clean floating white profile registration card (no dark border) */}
        <rect
          x="52"
          y="22"
          width="96"
          height="84"
          rx="16"
          fill="#FFFFFF"
          stroke="#D1FAE5"
          strokeWidth="2"
        />

        {/* Soft mint avatar circle */}
        <circle cx="100" cy="48" r="15" fill="#D1FAE5" />
        <circle cx="100" cy="44.5" r="5" fill="#00B875" />
        <path
          d="M91 57.5C92.8 52.8 96.2 51 100 51C103.8 51 107.2 52.8 109 57.5"
          stroke="#00B875"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Two clean minimal form lines */}
        <rect x="70" y="72" width="60" height="7" rx="3.5" fill="#E2E8F0" />
        <rect x="78" y="85" width="44" height="7" rx="3.5" fill="#A7F3D0" />

        {/* Floating bright emerald "+ Add User" badge */}
        <circle cx="146" cy="86" r="15" fill="#00B875" stroke="#FFFFFF" strokeWidth="3.5" />
        <path d="M146 80V92M140 86H152" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />

        {/* Tiny soft medical plus sparkle */}
        <path d="M44 36V44M40 40H48" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    )
  }

  if (variant === 'forgot') {
    return (
      <svg
        viewBox="0 0 200 124"
        style={{ height, width: 'auto', display: 'block' }}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Soft pastel mint & sky halo */}
        <circle cx="100" cy="64" r="50" fill="#ECFDF5" />
        <circle cx="48" cy="38" r="9" fill="#E0F2FE" />
        <circle cx="154" cy="88" r="7" fill="#D1FAE5" />

        {/* Clean light white security shield/card */}
        <rect
          x="60"
          y="20"
          width="80"
          height="88"
          rx="18"
          fill="#FFFFFF"
          stroke="#D1FAE5"
          strokeWidth="2"
        />

        {/* Bright emerald padlock (clean, friendly, zero dark) */}
        <path
          d="M91 51V44.5C91 39.5 95 35.5 100 35.5C105 35.5 109 39.5 109 44.5V51"
          stroke="#00B875"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <rect x="85" y="49" width="30" height="23" rx="6.5" fill="#00B875" />
        <circle cx="100" cy="59" r="2.6" fill="#FFFFFF" />
        <rect x="98.8" y="60.5" width="2.4" height="5" rx="1.2" fill="#FFFFFF" />

        {/* Clean soft-mint OTP dots pill */}
        <rect x="74" y="81" width="52" height="14" rx="7" fill="#ECFDF5" stroke="#A7F3D0" strokeWidth="1.4" />
        <circle cx="85" cy="88" r="2.5" fill="#00B875" />
        <circle cx="95" cy="88" r="2.5" fill="#00B875" />
        <circle cx="105" cy="88" r="2.5" fill="#00B875" />
        <circle cx="115" cy="88" r="2.5" fill="#6EE7B7" />

        {/* Floating soft sky-blue SMS/OTP bubble */}
        <circle cx="144" cy="36" r="13" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="3.2" />
        <path d="M139.5 36.2L142.5 39.2L148.8 33" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }

  // Default: variant === 'login' — Bright, airy, zero-dark Healthcare Mobile Login
  return (
    <svg
      viewBox="0 0 200 124"
      style={{ height, width: 'auto', display: 'block' }}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Soft pastel mint ambient halo */}
      <circle cx="100" cy="64" r="50" fill="#ECFDF5" />
      <circle cx="152" cy="36" r="9" fill="#E0F2FE" />
      <circle cx="48" cy="86" r="7" fill="#D1FAE5" />

      {/* Clean light-framed white smartphone (NO dark frame!) */}
      <rect
        x="67"
        y="16"
        width="66"
        height="94"
        rx="16"
        fill="#FFFFFF"
        stroke="#CBD5E1"
        strokeWidth="2"
      />
      {/* Subtle top speaker bar */}
      <rect x="90" y="23" width="20" height="3" rx="1.5" fill="#E2E8F0" />

      {/* Crisp Doctor Booklet medical emblem inside phone */}
      <circle cx="100" cy="46" r="13" fill="#ECFDF5" />
      <rect x="97.8" y="39" width="4.4" height="14" rx="2" fill="#00B875" />
      <rect x="93" y="43.8" width="14" height="4.4" rx="2" fill="#00B875" />

      {/* Clean light login field with password dots */}
      <rect x="78" y="67" width="44" height="11" rx="5.5" fill="#F1F5F9" />
      <circle cx="86" cy="72.5" r="2" fill="#64748B" />
      <circle cx="93" cy="72.5" r="2" fill="#64748B" />
      <circle cx="100" cy="72.5" r="2" fill="#64748B" />
      <circle cx="107" cy="72.5" r="2" fill="#64748B" />

      {/* Bright emerald login button pill inside phone */}
      <rect x="82" y="84" width="36" height="11" rx="5.5" fill="#00B875" />
      <rect x="93" y="88.3" width="14" height="2.4" rx="1.2" fill="#FFFFFF" opacity="0.9" />

      {/* Floating bright emerald verified checkmark badge */}
      <circle cx="137" cy="82" r="14" fill="#00B875" stroke="#FFFFFF" strokeWidth="3.5" />
      <path d="M131.5 82.2L135.2 85.9L142.8 78.3" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />

      {/* Tiny soft medical plus accent on top-left */}
      <path d="M46 38V46M42 42H50" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

export default memo(AuthMobileIllustration)
