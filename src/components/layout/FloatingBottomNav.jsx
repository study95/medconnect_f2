import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  IconHome,
  IconHomeFilled,
  IconStethoscope,
  IconBuildingHospital,
  IconCalendarEvent,
  IconCalendarEventFilled,
  IconUser,
  IconUserFilled
} from '@tabler/icons-react';
import { useAuth } from '../../context/AuthContext';
import { getMediaUrl } from '../../utils/mediaUtils';

// Custom solid filled icons matching Tabler 24x24 filled style (YouTube-style active fill)
function FilledStethoscopeIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6 4.25H5.25A2.25 2.25 0 0 0 3 6.5v3.25a5.25 5.25 0 0 0 10.5 0V6.5a2.25 2.25 0 0 0-2.25-2.25H10.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="6.25" cy="4.25" r="1.45" fill="currentColor" />
      <circle cx="10.25" cy="4.25" r="1.45" fill="currentColor" />
      <path
        d="M8.25 15v1.25a4.75 4.75 0 0 0 9.5 0V13.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="17.75" cy="10.25" r="3.25" fill="currentColor" />
      <circle cx="17.75" cy="10.25" r="1.05" fill="#FFFFFF" />
    </svg>
  );
}

function FilledHospitalIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="3" width="16" height="17.5" rx="2.6" fill="currentColor" />
      <rect x="2.5" y="19.5" width="19" height="2" rx="1" fill="currentColor" />
      <rect x="11" y="6.5" width="2" height="6" rx="0.65" fill="#FFFFFF" />
      <rect x="9" y="8.5" width="6" height="2" rx="0.65" fill="#FFFFFF" />
      <path d="M10 20.5v-4a1.5 1.5 0 0 1 1.5-1.5h1a1.5 1.5 0 0 1 1.5 1.5v4h-4Z" fill="#FFFFFF" />
    </svg>
  );
}

export default function FloatingBottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoggedIn, user } = useAuth();

  const rawUserPhoto =
    user?.photo ||
    user?.profile_pic ||
    user?.doctor?.photo ||
    user?.hospital?.logo_url ||
    user?.hospital?.photo_url ||
    user?.hospital?.photo ||
    user?.agent?.photo ||
    null;
  const userAvatarUrl = isLoggedIn && rawUserPhoto ? getMediaUrl(rawUserPhoto, '') : '';
  const [avatarImgError, setAvatarImgError] = useState(false);

  useEffect(() => {
    setAvatarImgError(false);
  }, [userAvatarUrl]);

  // Hide floating bottom nav ONLY on genuine doctor and hospital detail pages
  const isDetailPath = (prefix) => {
    if (!location.pathname.startsWith(prefix + '/')) return false
    if (location.pathname === prefix || location.pathname.startsWith(prefix + '/view/')) return false
    const segments = location.pathname.replace(new RegExp(`^${prefix}/`), '').split('/').filter(Boolean)
    if (segments.length >= 3) return true
    if (segments.length === 1) {
      const s = segments[0]
      return /^\d+$/.test(s) || (s.length === 26 && /^[0-9A-HJ-KM-NP-TV-Z]+$/i.test(s))
    }
    return false
  }

  if (isDetailPath('/doctors') || isDetailPath('/hospitals')) {
    return null;
  }

  // Sequence: Home -> Doctor -> Hospital -> Booking -> Account
  const navItems = [
    { id: 'home', Icon: IconHome, FilledIcon: IconHomeFilled, path: '/', label: 'হোম' },
    { id: 'doctor', Icon: IconStethoscope, FilledIcon: FilledStethoscopeIcon, path: '/doctors', label: 'ডাক্তার' },
    { id: 'hospital', Icon: IconBuildingHospital, FilledIcon: FilledHospitalIcon, path: '/hospitals', label: 'হাসপাতাল' },
    { id: 'booking', Icon: IconCalendarEvent, FilledIcon: IconCalendarEventFilled, path: '/quick-appointment', label: 'দ্রুত বুকিং' },
    {
      id: 'account',
      Icon: IconUser,
      FilledIcon: IconUserFilled,
      path: isLoggedIn ? '/profile' : '/login',
      label: isLoggedIn ? 'প্রোফাইল' : 'লগইন'
    },
  ];

  const activeColor = '#059669'; // Brand Emerald
  const mutedColor = '#64748B';

  const isActive = (item) => {
    if (item.path === '/' && location.pathname !== '/') return false;
    if (item.path !== '/' && location.pathname.startsWith(item.path)) return true;
    return location.pathname === item.path;
  };

  const handleNavClick = (item) => {
    navigate(item.path);
  };

  return (
    <>
      <style>{`
        .mobile-app-bottom-nav {
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          background: rgba(255, 255, 255, 0.97);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border-radius: 20px 20px 0 0;
          border-top: 1px solid rgba(15, 23, 42, 0.06);
          box-shadow: 0 -6px 24px -4px rgba(15, 23, 42, 0.08), 0 -1px 3px rgba(15, 23, 42, 0.03);
          padding: 7px 6px max(8px, env(safe-area-inset-bottom)) 6px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          z-index: 1049;
          will-change: transform;
        }
        .mobile-app-bottom-nav,
        .mobile-app-bottom-nav * {
          user-select: none;
          -webkit-user-select: none;
          -moz-user-select: none;
          -ms-user-select: none;
          -webkit-touch-callout: none;
          -webkit-tap-highlight-color: transparent;
        }
        .mobile-nav-item {
          flex: 1;
          min-width: 0;
          appearance: none;
          -webkit-appearance: none;
          background: transparent;
          border: none;
          padding: 3px 2px 2px 2px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 3px;
          cursor: pointer;
          touch-action: manipulation;
          outline: none;
          transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .mobile-nav-item:active {
          transform: scale(0.9);
        }
        .mobile-nav-icon-wrap {
          height: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
          transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .mobile-nav-item.active .mobile-nav-icon-wrap {
          transform: scale(1.06);
        }
        .mobile-nav-label {
          font-size: 10.8px;
          font-weight: 500;
          font-family: 'Hind Siliguri', sans-serif;
          line-height: 1.15;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 100%;
          pointer-events: none;
          -webkit-font-smoothing: antialiased;
          transition: color 0.18s ease, font-weight 0.18s ease;
        }
        .mobile-nav-item.active .mobile-nav-label {
          font-weight: 700;
        }
        .mobile-nav-avatar-ring {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          padding: 1.5px;
          border: 1.5px solid rgba(100, 116, 139, 0.35);
          background: #FFFFFF;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          box-sizing: border-box;
          transition: border-color 0.18s ease, box-shadow 0.18s ease;
        }
        .mobile-nav-item.active .mobile-nav-avatar-ring {
          border: 2px solid #059669;
          box-shadow: 0 0 0 2px rgba(5, 150, 105, 0.14);
        }
        .mobile-nav-avatar-img {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          object-fit: cover;
          object-position: center top;
          display: block;
          background: #F1F5F9;
        }
      `}</style>

      {/* YouTube-Style Clean Filled-Icon Bottom Nav Bar */}
      <nav className="d-md-none mobile-app-bottom-nav" aria-label="Primary mobile navigation">
        {navItems.map((item) => {
          const active = isActive(item);
          const IconComp = active ? item.FilledIcon : item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item)}
              className={`mobile-nav-item ${active ? 'active' : ''}`}
              style={{ color: active ? activeColor : mutedColor }}
            >
              <span className="mobile-nav-icon-wrap">
                {item.id === 'account' && isLoggedIn && userAvatarUrl && !avatarImgError ? (
                  <span className="mobile-nav-avatar-ring">
                    <img
                      src={userAvatarUrl}
                      alt={user?.name || 'প্রোফাইল'}
                      className="mobile-nav-avatar-img"
                      onError={() => setAvatarImgError(true)}
                    />
                  </span>
                ) : active ? (
                  <IconComp size={22} />
                ) : (
                  <IconComp size={22} stroke={1.75} />
                )}
              </span>
              {item.label && (
                <span
                  className="mobile-nav-label"
                  style={{ color: active ? activeColor : mutedColor }}
                >
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
}
