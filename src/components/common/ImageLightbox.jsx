import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import {
  IconX,
  IconChevronLeft,
  IconChevronRight,
  IconZoomIn,
  IconZoomOut,
} from '@tabler/icons-react'

const enToBnDigits = {
  '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
  '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯',
}
const toBn = (n) => String(n).replace(/\d/g, (d) => enToBnDigits[d] || d)

const MIN_ZOOM = 1
const MAX_ZOOM = 3

/**
 * Mobile-first fullscreen Image Lightbox with:
 * - Pinch-to-zoom & double-tap zoom
 * - Pan/drag when zoomed in
 * - Left/right swipe navigation when at 1x
 * - Zoom in/out buttons, thumbnail strip, and keyboard navigation
 */
export default function ImageLightbox({
  images = [],
  initialIndex = 0,
  isOpen = false,
  onClose,
  title = '',
}) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)

  // Gesture refs
  const touchStartRef = useRef({ x: 0, y: 0, time: 0 })
  const panStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 })
  const pinchStartRef = useRef({ dist: 0, zoom: 1 })
  const lastTapRef = useRef(0)
  const swipeHandledRef = useRef(false)

  // Sync index when opened
  useEffect(() => {
    if (isOpen) {
      const safeIdx = Math.max(0, Math.min(initialIndex, Math.max(0, images.length - 1)))
      setCurrentIndex(safeIdx)
      setZoom(1)
      setPan({ x: 0, y: 0 })
    }
  }, [isOpen, initialIndex, images.length])

  // Lock body scroll while open
  useEffect(() => {
    if (!isOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [isOpen])

  const resetZoom = useCallback(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [])

  const goPrev = useCallback(() => {
    if (images.length <= 1) return
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length)
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [images.length])

  const goNext = useCallback(() => {
    if (images.length <= 1) return
    setCurrentIndex((prev) => (prev + 1) % images.length)
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [images.length])

  const handleZoomIn = useCallback(() => {
    setZoom((z) => {
      const next = Math.min(MAX_ZOOM, Number((z + 0.5).toFixed(2)))
      if (next <= 1) setPan({ x: 0, y: 0 })
      return next
    })
  }, [])

  const handleZoomOut = useCallback(() => {
    setZoom((z) => {
      const next = Math.max(MIN_ZOOM, Number((z - 0.5).toFixed(2)))
      if (next <= 1) setPan({ x: 0, y: 0 })
      return next
    })
  }, [])

  const toggleDoubleTapZoom = useCallback(() => {
    setZoom((z) => {
      if (z > 1) {
        setPan({ x: 0, y: 0 })
        return 1
      }
      return 2
    })
  }, [])

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
      else if (e.key === 'ArrowLeft') goPrev()
      else if (e.key === 'ArrowRight') goNext()
      else if (e.key === '+' || e.key === '=') handleZoomIn()
      else if (e.key === '-') handleZoomOut()
      else if (e.key === '0') resetZoom()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose, goPrev, goNext, handleZoomIn, handleZoomOut, resetZoom])

  if (!isOpen || !images.length || typeof document === 'undefined') return null

  const clampPan = (x, y, currentZoom) => {
    const maxOffset = Math.max(0, (currentZoom - 1) * 180)
    return {
      x: Math.max(-maxOffset, Math.min(maxOffset, x)),
      y: Math.max(-maxOffset, Math.min(maxOffset, y)),
    }
  }

  const getTouchDist = (t1, t2) => Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY)

  // Touch handlers (pinch-zoom, pan when zoomed, swipe when 1x, double-tap zoom)
  const handleTouchStart = (e) => {
    swipeHandledRef.current = false
    if (e.touches.length === 2) {
      pinchStartRef.current = {
        dist: getTouchDist(e.touches[0], e.touches[1]),
        zoom,
      }
      setIsDragging(true)
      return
    }
    if (e.touches.length === 1) {
      const touch = e.touches[0]
      touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() }
      panStartRef.current = { x: touch.clientX, y: touch.clientY, panX: pan.x, panY: pan.y }
      if (zoom > 1) setIsDragging(true)
    }
  }

  const handleTouchMove = (e) => {
    if (e.touches.length === 2 && pinchStartRef.current.dist > 0) {
      const dist = getTouchDist(e.touches[0], e.touches[1])
      const scale = (dist / pinchStartRef.current.dist) * pinchStartRef.current.zoom
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(scale.toFixed(2))))
      setZoom(nextZoom)
      if (nextZoom <= 1) setPan({ x: 0, y: 0 })
      return
    }
    if (e.touches.length === 1 && zoom > 1) {
      const touch = e.touches[0]
      const dx = touch.clientX - panStartRef.current.x
      const dy = touch.clientY - panStartRef.current.y
      setPan(clampPan(panStartRef.current.panX + dx, panStartRef.current.panY + dy, zoom))
    }
  }

  const handleTouchEnd = (e) => {
    setIsDragging(false)
    if (e.touches.length > 0) return

    const changed = e.changedTouches[0]
    if (!changed) return

    const dx = changed.clientX - touchStartRef.current.x
    const dy = changed.clientY - touchStartRef.current.y
    const dt = Date.now() - touchStartRef.current.time

    // Swipe left/right to switch photos when at 1x
    if (zoom === 1 && images.length > 1 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3 && dt < 500) {
      swipeHandledRef.current = true
      if (dx < 0) goNext()
      else goPrev()
      return
    }

    // Double-tap on image to toggle 2x zoom
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 280) {
      const now = Date.now()
      if (now - lastTapRef.current < 300) {
        lastTapRef.current = 0
        toggleDoubleTapZoom()
      } else {
        lastTapRef.current = now
      }
    }
  }

  // Mouse drag when zoomed on desktop
  const handleMouseDown = (e) => {
    if (zoom <= 1) return
    e.preventDefault()
    setIsDragging(true)
    panStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y }
  }

  const handleMouseMove = (e) => {
    if (!isDragging || zoom <= 1) return
    const dx = e.clientX - panStartRef.current.x
    const dy = e.clientY - panStartRef.current.y
    setPan(clampPan(panStartRef.current.panX + dx, panStartRef.current.panY + dy, zoom))
  }

  const handleMouseUp = () => {
    if (isDragging) setIsDragging(false)
  }

  // Wheel zoom on desktop
  const handleWheel = (e) => {
    if (e.deltaY < 0) handleZoomIn()
    else if (e.deltaY > 0) handleZoomOut()
  }

  const currentSrc = images[currentIndex]

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title ? `${title} গ্যালারি` : 'ছবি প্রিভিউ'}
      onClick={(e) => {
        if (e.target === e.currentTarget && !swipeHandledRef.current) onClose?.()
      }}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100000,
        background: 'rgba(10, 15, 28, 0.94)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        userSelect: 'none',
        touchAction: 'none',
        animation: 'lbFadeIn 0.2s ease-out',
      }}
    >
      <style>{`
        @keyframes lbFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes lbZoomIn {
          from { opacity: 0; transform: scale(0.94); }
          to { opacity: 1; transform: scale(1); }
        }
        .lb-thumb-strip::-webkit-scrollbar { display: none; }
      `}</style>

      {/* Top Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          gap: 10,
          zIndex: 3,
          background: 'linear-gradient(180deg, rgba(10,15,28,0.85) 0%, rgba(10,15,28,0) 100%)',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            background: 'rgba(255, 255, 255, 0.12)',
            border: '1px solid rgba(255, 255, 255, 0.16)',
            color: '#FFFFFF',
            borderRadius: 999,
            padding: '5px 12px',
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          <span>{toBn(currentIndex + 1)} / {toBn(images.length)}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            aria-label="জুম আউট"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM}
            style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.18)',
              background: 'rgba(255,255,255,0.12)',
              color: zoom <= MIN_ZOOM ? 'rgba(255,255,255,0.35)' : '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: zoom <= MIN_ZOOM ? 'not-allowed' : 'pointer',
              padding: 0,
            }}
          >
            <IconZoomOut size={19} stroke={2} />
          </button>

          <button
            type="button"
            aria-label="জুম রিসেট"
            onClick={toggleDoubleTapZoom}
            style={{
              height: 38,
              minWidth: 52,
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.18)',
              background: zoom > 1 ? '#00B875' : 'rgba(255,255,255,0.12)',
              color: '#FFFFFF',
              fontSize: 12.5,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              padding: '0 10px',
            }}
          >
            {Math.round(zoom * 100)}%
          </button>

          <button
            type="button"
            aria-label="জুম ইন"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_ZOOM}
            style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.18)',
              background: 'rgba(255,255,255,0.12)',
              color: zoom >= MAX_ZOOM ? 'rgba(255,255,255,0.35)' : '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: zoom >= MAX_ZOOM ? 'not-allowed' : 'pointer',
              padding: 0,
            }}
          >
            <IconZoomIn size={19} stroke={2} />
          </button>

          <button
            type="button"
            aria-label="বন্ধ করুন"
            onClick={onClose}
            style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.22)',
              background: 'rgba(239, 68, 68, 0.25)',
              color: '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              padding: 0,
              marginLeft: 2,
            }}
          >
            <IconX size={20} stroke={2.4} />
          </button>
        </div>
      </div>

      {/* Main Image Stage */}
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget && !swipeHandledRef.current) onClose?.()
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          flex: 1,
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          padding: '8px 16px',
        }}
      >
        {/* Prev Arrow */}
        {images.length > 1 && zoom === 1 && (
          <button
            type="button"
            aria-label="আগের ছবি"
            onClick={(e) => {
              e.stopPropagation()
              goPrev()
            }}
            style={{
              position: 'absolute',
              left: 12,
              zIndex: 4,
              width: 42,
              height: 42,
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(15, 23, 42, 0.65)',
              color: '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              padding: 0,
              backdropFilter: 'blur(6px)',
            }}
          >
            <IconChevronLeft size={22} stroke={2.4} />
          </button>
        )}

        <img
          key={currentIndex}
          src={currentSrc}
          alt={title ? `${title} ${currentIndex + 1}` : `Photo ${currentIndex + 1}`}
          draggable={false}
          onDoubleClick={toggleDoubleTapZoom}
          onMouseDown={handleMouseDown}
          style={{
            maxWidth: '100%',
            maxHeight: '76vh',
            objectFit: 'contain',
            borderRadius: zoom > 1 ? 4 : 12,
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.55)',
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transition: isDragging ? 'none' : 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
            cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in',
            animation: 'lbZoomIn 0.2s ease-out',
            willChange: 'transform',
          }}
        />

        {/* Next Arrow */}
        {images.length > 1 && zoom === 1 && (
          <button
            type="button"
            aria-label="পরের ছবি"
            onClick={(e) => {
              e.stopPropagation()
              goNext()
            }}
            style={{
              position: 'absolute',
              right: 12,
              zIndex: 4,
              width: 42,
              height: 42,
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(15, 23, 42, 0.65)',
              color: '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              padding: 0,
              backdropFilter: 'blur(6px)',
            }}
          >
            <IconChevronRight size={22} stroke={2.4} />
          </button>
        )}
      </div>

      {/* Bottom Thumbnail Strip + Hint */}
      <div
        style={{
          padding: '10px 16px calc(14px + env(safe-area-inset-bottom, 0px))',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
          zIndex: 3,
          background: 'linear-gradient(0deg, rgba(10,15,28,0.85) 0%, rgba(10,15,28,0) 100%)',
        }}
      >
        {images.length > 1 && (
          <div
            className="lb-thumb-strip"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              maxWidth: '100%',
              overflowX: 'auto',
              padding: '2px 4px',
              scrollbarWidth: 'none',
            }}
          >
            {images.map((src, idx) => {
              const active = idx === currentIndex
              return (
                <button
                  key={idx}
                  type="button"
                  aria-label={`ছবি ${idx + 1}`}
                  onClick={() => {
                    setCurrentIndex(idx)
                    resetZoom()
                  }}
                  style={{
                    padding: 0,
                    width: 54,
                    height: 38,
                    borderRadius: 8,
                    overflow: 'hidden',
                    flexShrink: 0,
                    border: active ? '2px solid #00B875' : '1.5px solid rgba(255,255,255,0.22)',
                    opacity: active ? 1 : 0.58,
                    transform: active ? 'scale(1.06)' : 'scale(1)',
                    transition: 'all 0.18s ease',
                    background: '#0F172A',
                    cursor: 'pointer',
                  }}
                >
                  <img
                    src={src}
                    alt=""
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </button>
              )
            })}
          </div>
        )}
        <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.55)', fontWeight: 500 }}>
          জুম করতে ডাবল-ট্যাপ বা পিঞ্চ করুন
        </div>
      </div>
    </div>,
    document.body
  )
}
