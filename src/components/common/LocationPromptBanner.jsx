import { useState, useEffect, useRef, useCallback } from 'react'
import { IconNavigation, IconLock, IconX, IconCheck, IconLoader2 } from '@tabler/icons-react'

const AUTO_DISMISS_MS = 8000
const SWIPE_THRESHOLD_PX = 60

/**
 * LocationPromptBanner
 * Slim, compact floating toast-style prompt for live location on discovery pages.
 * - No bulky left accent strip
 * - Auto-dismisses after 8 seconds (pauses on hover/touch/loading)
 * - Swipe left or right to dismiss smoothly on mobile & desktop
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
  const [dismissed, setDismissed] = useState(() => {
    try {
      return (
        sessionStorage.getItem('doctorbooklet_loc_prompt_dismissed') === '1' ||
        sessionStorage.getItem('medconnect_loc_prompt_dismissed') === '1'
      )
    } catch {
      return false
    }
  })
  const [justActivated, setJustActivated] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [dragX, setDragX] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [exitDir, setExitDir] = useState(0) // -1 left, 1 right, 0 none

  const startXRef = useRef(0)
  const startYRef = useRef(0)
  const axisLockedRef = useRef(null) // 'x' | 'y' | null

  const isDenied = permissionStatus === 'denied' || error?.isPermissionDenied
  const hasLocation = Boolean(userLocation?.latitude && userLocation?.longitude)

  // Delayed entrance (1.5s) if location not yet active and not dismissed
  useEffect(() => {
    if (hasLocation || dismissed) {
      setIsVisible(false)
      setJustActivated(false)
      return
    }
    const timer = setTimeout(() => setIsVisible(true), 1500)
    return () => clearTimeout(timer)
  }, [hasLocation, dismissed])

  const finalizeDismiss = useCallback((rememberSession = true) => {
    setIsVisible(false)
    setJustActivated(false)
    setDismissed(true)
    setDragX(0)
    setExitDir(0)
    if (rememberSession) {
      try {
        sessionStorage.setItem('doctorbooklet_loc_prompt_dismissed', '1')
      } catch {
        // ignore
      }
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

  // Auto-dismiss after AUTO_DISMISS_MS (pauses while hovered, dragged, loading, or showing success)
  useEffect(() => {
    if (!isVisible || justActivated || loading || isPaused || isDragging || exitDir !== 0) return
    const timer = setTimeout(() => {
      handleDismiss(0)
    }, AUTO_DISMISS_MS)
    return () => clearTimeout(timer)
  }, [isVisible, justActivated, loading, isPaused, isDragging, exitDir, handleDismiss])

  // Touch swipe handlers (left or right)
  const handleTouchStart = (e) => {
    if (e.target.closest('button')) return
    const t = e.touches[0]
    startXRef.current = t.clientX
    startYRef.current = t.clientY
    axisLockedRef.current = null
    setIsPaused(true)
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
    setIsPaused(false)
    axisLockedRef.current = null
  }

  // Handle location activation click
  const handleActivate = async () => {
    if (!onRequestLocation) return
    try {
      const res = await onRequestLocation()
      if (res?.latitude && res?.longitude) {
        setJustActivated(true)
        if (onSuccess) onSuccess(res)
        setTimeout(() => {
          setIsVisible(false)
          setJustActivated(false)
        }, 1400)
      }
    } catch {
      // Handled via permissionStatus / error state
    }
  }

  if ((!isVisible && !justActivated) || (hasLocation && !justActivated)) {
    return null
  }

  const shortMessage =
    entityType === 'hospital'
      ? 'কাছের হাসপাতাল দেখতে লোকেশন অন করুন'
      : entityType === 'pharmacy'
        ? 'কাছের ফার্মেসি দেখতে লোকেশন অন করুন'
        : 'কাছের ডাক্তার দেখতে লোকেশন অন করুন'

  const translateX = exitDir !== 0 ? `${exitDir * 120}%` : `${dragX}px`
  const swipeOpacity = exitDir !== 0 ? 0 : Math.max(0.25, 1 - Math.abs(dragX) / 220)

  return (
    <>
      <div
        className="location-prompt-banner-wrapper"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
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
          animation: !isDragging && exitDir === 0 ? 'slideUpPrompt 0.35s cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
          touchAction: 'pan-y',
        }}
      >
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 14,
            border: isDenied ? '1px solid #FECACA' : '1px solid #E2E8F0',
            boxShadow: '0 10px 28px -6px rgba(15, 23, 42, 0.16), 0 4px 10px rgba(15, 23, 42, 0.06)',
            padding: '10px 12px',
            position: 'relative',
            overflow: 'hidden',
            fontFamily: "'Hind Siliguri', sans-serif",
          }}
        >
          {justActivated ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  background: '#ECFDF5',
                  color: '#059669',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <IconCheck size={18} stroke={2.5} />
              </div>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#065F46' }}>
                লোকেশন সক্রিয় হয়েছে!
              </span>
            </div>
          ) : isDenied ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  background: '#FEF2F2',
                  color: '#DC2626',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <IconLock size={16} stroke={2.2} />
              </div>
              <span style={{ flex: 1, fontSize: 12.5, fontWeight: 600, color: '#991B1B', lineHeight: 1.35 }}>
                ব্রাউজার সেটিংস থেকে লোকেশন অনুমতি দিন
              </span>
              <button
                type="button"
                onClick={() => handleDismiss(0)}
                aria-label="বন্ধ করুন"
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 4,
                  color: '#94A3B8',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  flexShrink: 0,
                }}
              >
                <IconX size={16} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  background: '#ECFDF5',
                  color: '#059669',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <IconNavigation size={17} stroke={2.2} />
              </div>

              <span style={{ flex: 1, minWidth: 0, fontSize: 12.5, fontWeight: 700, color: '#0F172A', lineHeight: 1.35 }}>
                {shortMessage}
              </span>

              <button
                type="button"
                onClick={handleActivate}
                disabled={loading}
                style={{
                  background: '#059669',
                  border: 'none',
                  borderRadius: 999,
                  padding: '6px 12px',
                  fontSize: 12,
                  fontWeight: 800,
                  color: '#FFFFFF',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {loading ? <IconLoader2 size={14} className="animate-spin" /> : null}
                <span>{loading ? 'অপেক্ষা...' : 'অন করুন'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleDismiss(0)}
                aria-label="বন্ধ করুন"
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 2,
                  color: '#94A3B8',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  flexShrink: 0,
                }}
              >
                <IconX size={16} />
              </button>
            </div>
          )}

          {/* Ultra-slim 2px auto-dismiss progress bar */}
          {!justActivated && !loading && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: 2,
                background: '#F1F5F9',
              }}
            >
              <div
                style={{
                  height: '100%',
                  background: isDenied ? '#F87171' : '#10B981',
                  transformOrigin: 'left center',
                  animation: `locPromptShrink ${AUTO_DISMISS_MS}ms linear forwards`,
                  animationPlayState: isPaused || isDragging ? 'paused' : 'running',
                }}
              />
            </div>
          )}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes slideUpPrompt {
          0% {
            opacity: 0;
            transform: translateY(20px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes locPromptShrink {
          from { transform: scaleX(1); }
          to { transform: scaleX(0); }
        }

        .location-prompt-banner-wrapper {
          bottom: 22px;
          right: 22px;
          width: 390px;
          max-width: calc(100vw - 28px);
        }

        @media (max-width: 768px) {
          .location-prompt-banner-wrapper {
            bottom: 74px !important;
            left: 12px !important;
            right: 12px !important;
            width: auto !important;
            max-width: 100% !important;
          }
        }
      `}} />
    </>
  )
}
