import { useState, useEffect, useRef, useCallback } from 'react'
import {
  IconNavigation,
  IconLock,
  IconX,
  IconCheck,
  IconLoader2,
  IconHelpCircle,
  IconRefresh,
  IconMapPin,
} from '@tabler/icons-react'

const SWIPE_THRESHOLD_PX = 65

// In-memory dismissal flag: stays dismissed during SPA route switches,
// but resets automatically on any page reload / hard refresh.
let dismissedUntilReload = false

/**
 * LocationPromptBanner
 * Eye-catching, interactive floating location card for discovery pages.
 * - Never auto-hides: stays until user activates, clicks close (×), or swipes left/right
 * - High-contrast emerald gradient with animated GPS radar pulse so it stands out over white cards
 * - Interactive denied-permission helper with expandable 1-step guide + retry button
 */
export default function LocationPromptBanner({
  userLocation = null,
  loading = false,
  error = null,
  permissionStatus = 'unknown',
  onRequestLocation,
  entityType = 'doctor', // 'doctor' | 'hospital' | 'pharmacy'
  onSuccess,
}) {
  const [isVisible, setIsVisible] = useState(false)
  const [dismissed, setDismissed] = useState(() => dismissedUntilReload)
  const [justActivated, setJustActivated] = useState(false)
  const [showDeniedGuide, setShowDeniedGuide] = useState(false)
  const [dragX, setDragX] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [exitDir, setExitDir] = useState(0) // -1 left, 1 right, 0 none

  const startXRef = useRef(0)
  const startYRef = useRef(0)
  const axisLockedRef = useRef(null) // 'x' | 'y' | null

  const isDenied = permissionStatus === 'denied' || error?.isPermissionDenied
  const hasLocation = Boolean(userLocation?.latitude && userLocation?.longitude)

  // Delayed entrance (1.2s) if location not yet active and not dismissed
  useEffect(() => {
    if (hasLocation || dismissed) {
      setIsVisible(false)
      setJustActivated(false)
      return
    }
    const timer = setTimeout(() => setIsVisible(true), 1200)
    return () => clearTimeout(timer)
  }, [hasLocation, dismissed])

  const finalizeDismiss = useCallback((rememberSession = true) => {
    setIsVisible(false)
    setJustActivated(false)
    setDismissed(true)
    setDragX(0)
    setExitDir(0)
    if (rememberSession) {
      dismissedUntilReload = true
    }
  }, [])

  const handleDismiss = useCallback((dir = 0) => {
    if (dir !== 0) {
      setExitDir(dir)
      setTimeout(() => finalizeDismiss(true), 220)
    } else {
      finalizeDismiss(true)
    }
  }, [finalizeDismiss])

  // Touch swipe handlers (left or right)
  const handleTouchStart = (e) => {
    if (e.target.closest('button')) return
    const t = e.touches[0]
    startXRef.current = t.clientX
    startYRef.current = t.clientY
    axisLockedRef.current = null
  }

  const handleTouchMove = (e) => {
    if (e.touches.length !== 1) return
    const t = e.touches[0]
    const dx = t.clientX - startXRef.current
    const dy = t.clientY - startYRef.current

    if (!axisLockedRef.current) {
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
        axisLockedRef.current = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
      }
    }

    if (axisLockedRef.current === 'x') {
      setIsDragging(true)
      setDragX(dx)
    }
  }

  const handleTouchEnd = () => {
    if (axisLockedRef.current === 'x' && Math.abs(dragX) >= SWIPE_THRESHOLD_PX) {
      handleDismiss(dragX > 0 ? 1 : -1)
    } else {
      setDragX(0)
    }
    setIsDragging(false)
    axisLockedRef.current = null
  }

  // Handle location activation click
  const handleActivate = async () => {
    if (!onRequestLocation) return
    try {
      const res = await onRequestLocation()
      if (res?.latitude && res?.longitude) {
        setShowDeniedGuide(false)
        setJustActivated(true)
        if (onSuccess) onSuccess(res)
        setTimeout(() => {
          setIsVisible(false)
          setJustActivated(false)
        }, 1800)
      }
    } catch {
      // Handled via permissionStatus / error state
    }
  }

  if ((!isVisible && !justActivated) || (hasLocation && !justActivated)) {
    return null
  }

  const entityLabel =
    entityType === 'hospital'
      ? 'হাসপাতাল'
      : entityType === 'pharmacy'
        ? 'ফার্মেসি'
        : 'ডাক্তার'

  const titleText = `কাছের ${entityLabel} খুঁজছেন?`
  const subtitleText = `দূরত্বসহ নিকটস্থ ${entityLabel} দেখুন এক ক্লিকে`

  const translateX = exitDir !== 0 ? `${exitDir * 120}%` : `${dragX}px`
  const swipeOpacity = exitDir !== 0 ? 0 : Math.max(0.25, 1 - Math.abs(dragX) / 220)

  return (
    <>
      <div
        className="location-prompt-banner-wrapper"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={{
          position: 'fixed',
          zIndex: 1045,
          transform: `translateX(${translateX})`,
          opacity: swipeOpacity,
          transition: isDragging ? 'none' : 'transform 0.24s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.22s ease',
          animation: !isDragging && exitDir === 0 ? 'slideUpPrompt 0.38s cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
          touchAction: 'pan-y',
        }}
      >
        <div
          className={`loc-prompt-card ${justActivated ? 'is-success' : isDenied ? 'is-denied' : 'is-default'}`}
        >
          {/* Decorative soft glow */}
          <div className="loc-prompt-glow" aria-hidden="true" />

          {justActivated ? (
            <div className="loc-prompt-row">
              <div className="loc-prompt-icon-badge is-success">
                <IconCheck size={19} stroke={2.6} />
              </div>
              <div className="loc-prompt-copy">
                <div className="loc-prompt-title">লোকেশন সক্রিয় হয়েছে!</div>
                <div className="loc-prompt-sub">আপনার সবচেয়ে কাছের {entityLabel} সাজানো হচ্ছে...</div>
              </div>
            </div>
          ) : isDenied ? (
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div className="loc-prompt-row">
                <div className="loc-prompt-icon-badge is-denied">
                  <IconLock size={17} stroke={2.2} />
                </div>

                <div className="loc-prompt-copy">
                  <div className="loc-prompt-title">লোকেশন অনুমতি বন্ধ আছে</div>
                  <div className="loc-prompt-sub">দূরত্ব দেখতে লোকেশন চালু করুন</div>
                </div>

                <div className="loc-prompt-actions">
                  <button
                    type="button"
                    className="loc-prompt-cta is-denied-cta"
                    onClick={() => setShowDeniedGuide((v) => !v)}
                  >
                    <IconHelpCircle size={14} stroke={2.2} />
                    <span>{showDeniedGuide ? 'লুকান' : 'কীভাবে?'}</span>
                  </button>

                  <button
                    type="button"
                    className="loc-prompt-close"
                    onClick={() => handleDismiss(0)}
                    aria-label="বন্ধ করুন"
                  >
                    <IconX size={15} stroke={2.3} />
                  </button>
                </div>
              </div>

              {showDeniedGuide && (
                <div className="loc-denied-guide">
                  <div className="loc-denied-guide-text">
                    <IconMapPin size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>
                      ব্রাউজারের অ্যাড্রেস বারের <strong>🔒 আইকনে</strong> ট্যাপ করে <strong>Location → Allow</strong> দিন, তারপর নিচে ক্লিক করুন।
                    </span>
                  </div>
                  <button
                    type="button"
                    className="loc-denied-retry-btn"
                    onClick={handleActivate}
                    disabled={loading}
                  >
                    {loading ? <IconLoader2 size={13} className="loc-spin" /> : <IconRefresh size={13} stroke={2.3} />}
                    <span>{loading ? 'যাচাই হচ্ছে...' : 'আবার চেষ্টা করুন'}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="loc-prompt-row">
              {/* Animated GPS Radar Beacon */}
              <div className="loc-prompt-icon-badge is-default">
                <span className="loc-radar-ring" aria-hidden="true" />
                <IconNavigation size={18} stroke={2.3} style={{ position: 'relative', zIndex: 1 }} />
              </div>

              <div className="loc-prompt-copy">
                <div className="loc-prompt-title">{titleText}</div>
                <div className="loc-prompt-sub">{subtitleText}</div>
              </div>

              <div className="loc-prompt-actions">
                <button
                  type="button"
                  className="loc-prompt-cta"
                  onClick={handleActivate}
                  disabled={loading}
                >
                  {loading ? (
                    <IconLoader2 size={14} className="loc-spin" />
                  ) : (
                    <IconNavigation size={13} stroke={2.5} />
                  )}
                  <span>{loading ? 'চালু হচ্ছে...' : 'অন করুন'}</span>
                </button>

                <button
                  type="button"
                  className="loc-prompt-close"
                  onClick={() => handleDismiss(0)}
                  aria-label="বন্ধ করুন"
                >
                  <IconX size={15} stroke={2.3} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes slideUpPrompt {
          0% {
            opacity: 0;
            transform: translateY(22px) scale(0.97);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes locRadarPulse {
          0% {
            transform: scale(0.9);
            opacity: 0.7;
          }
          70% {
            transform: scale(1.65);
            opacity: 0;
          }
          100% {
            transform: scale(1.65);
            opacity: 0;
          }
        }

        @keyframes locSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .loc-spin {
          animation: locSpin 0.9s linear infinite;
        }

        .location-prompt-banner-wrapper {
          bottom: 22px;
          right: 22px;
          width: 410px;
          max-width: calc(100vw - 24px);
        }

        .loc-prompt-card {
          position: relative;
          overflow: hidden;
          border-radius: 10px;
          padding: 11px 12px;
          font-family: 'Inter', 'Noto Sans Bengali', 'Hind Siliguri', sans-serif;
          color: #0F172A;
          transition: box-shadow 0.2s ease, transform 0.2s ease;
        }

        .loc-prompt-card.is-default {
          background: linear-gradient(135deg, #FFFFFF 0%, #F0FDF9 100%);
          border: 1px solid #A7F3D0;
          box-shadow: 0 10px 26px -6px rgba(15, 23, 42, 0.14), 0 2px 8px rgba(5, 150, 105, 0.08);
        }

        .loc-prompt-card.is-success {
          background: #ECFDF5;
          border: 1px solid #6EE7B7;
          box-shadow: 0 10px 24px -6px rgba(5, 150, 105, 0.18);
        }

        .loc-prompt-card.is-denied {
          background: #FFFFFF;
          border: 1px solid #FECACA;
          box-shadow: 0 10px 26px -6px rgba(15, 23, 42, 0.14), 0 2px 6px rgba(239, 68, 68, 0.06);
        }

        .loc-prompt-glow {
          display: none;
        }

        .loc-prompt-row {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .loc-prompt-icon-badge {
          position: relative;
          width: 36px;
          height: 36px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .loc-prompt-icon-badge.is-default {
          background: #D1FAE5;
          border: 1px solid #A7F3D0;
          color: #059669;
        }

        .loc-prompt-icon-badge.is-success {
          background: #059669;
          color: #FFFFFF;
        }

        .loc-prompt-icon-badge.is-denied {
          background: #FEF2F2;
          border: 1px solid #FECACA;
          color: #DC2626;
        }

        .loc-radar-ring {
          position: absolute;
          inset: 2px;
          border-radius: 7px;
          border: 1.5px solid rgba(5, 150, 105, 0.45);
          animation: locRadarPulse 2.1s cubic-bezier(0.16, 1, 0.3, 1) infinite;
          pointer-events: none;
        }

        .loc-prompt-copy {
          flex: 1;
          min-width: 0;
        }

        .loc-prompt-title {
          font-size: 13px;
          font-weight: 800;
          color: #0F172A;
          line-height: 1.3;
          letter-spacing: -0.01em;
        }

        .loc-prompt-card.is-success .loc-prompt-title {
          color: #065F46;
        }

        .loc-prompt-sub {
          font-size: 11.5px;
          font-weight: 500;
          color: #64748B;
          line-height: 1.35;
          margin-top: 2px;
        }

        .loc-prompt-card.is-success .loc-prompt-sub {
          color: #047857;
        }

        .loc-prompt-card.is-denied .loc-prompt-sub {
          color: #64748B;
        }

        .loc-prompt-actions {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
        }

        .loc-prompt-cta {
          appearance: none;
          border: none;
          background: #00B875;
          color: #FFFFFF;
          border-radius: 8px;
          padding: 7px 12px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          white-space: nowrap;
          box-shadow: 0 2px 8px rgba(0, 184, 117, 0.25);
          transition: transform 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
        }

        .loc-prompt-cta:hover:not(:disabled) {
          background: #059669;
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(5, 150, 105, 0.3);
        }

        .loc-prompt-cta:active:not(:disabled) {
          transform: scale(0.96);
        }

        .loc-prompt-cta:disabled {
          opacity: 0.75;
          cursor: not-allowed;
        }

        .loc-prompt-cta.is-denied-cta {
          background: #F8FAFC;
          color: #334155;
          border: 1px solid #CBD5E1;
          box-shadow: none;
          padding: 6px 10px;
        }

        .loc-prompt-cta.is-denied-cta:hover {
          background: #F1F5F9;
          color: #0F172A;
          transform: none;
          box-shadow: none;
        }

        .loc-prompt-close {
          appearance: none;
          border: none;
          width: 26px;
          height: 26px;
          border-radius: 7px;
          background: #F1F5F9;
          color: #64748B;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
          padding: 0;
          transition: background 0.15s ease, color 0.15s ease, transform 0.15s ease;
        }

        .loc-prompt-close:hover {
          background: #E2E8F0;
          color: #0F172A;
        }

        .loc-prompt-close:active {
          transform: scale(0.92);
        }

        .loc-denied-guide {
          margin-top: 10px;
          padding-top: 10px;
          border-top: 1px solid #F1F5F9;
          display: flex;
          flex-direction: column;
          gap: 8px;
          animation: slideUpPrompt 0.22s ease;
        }

        .loc-denied-guide-text {
          display: flex;
          align-items: flex-start;
          gap: 7px;
          font-size: 12px;
          line-height: 1.45;
          color: #475569;
        }

        .loc-denied-retry-btn {
          align-self: flex-start;
          appearance: none;
          border: none;
          background: #00B875;
          color: #FFFFFF;
          border-radius: 8px;
          padding: 6px 12px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          transition: background 0.15s ease, transform 0.15s ease;
        }

        .loc-denied-retry-btn:hover:not(:disabled) {
          background: #059669;
        }

        .loc-denied-retry-btn:active:not(:disabled) {
          transform: scale(0.96);
        }

        @media (max-width: 768px) {
          .location-prompt-banner-wrapper {
            bottom: 74px !important;
            left: 12px !important;
            right: 12px !important;
            width: auto !important;
            max-width: 100% !important;
          }

          .loc-prompt-card {
            padding: 10px 11px;
            border-radius: 10px;
          }

          .loc-prompt-icon-badge {
            width: 34px;
            height: 34px;
            border-radius: 8px;
          }

          .loc-prompt-title {
            font-size: 12.5px;
          }

          .loc-prompt-sub {
            font-size: 11px;
          }

          .loc-prompt-cta {
            padding: 6px 10px;
            font-size: 11.5px;
          }
        }
      `}} />
    </>
  )
}
