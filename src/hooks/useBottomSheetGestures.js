import { useEffect } from 'react'

/**
 * Reference-counted page scroll lock (`html` + `body`) so background content
 * never moves behind a mobile bottom sheet (even when `html` has `overflow-y: scroll`).
 */
const LOCK_COUNT_KEY = '__dbBottomSheetScrollLockCount'
const PREV_STYLES_KEY = '__dbBottomSheetPrevScrollStyles'

export function acquirePageScrollLock() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return () => {}
  const html = document.documentElement
  const body = document.body
  const currentCount = Number(window[LOCK_COUNT_KEY] || 0)

  if (currentCount === 0) {
    window[PREV_STYLES_KEY] = {
      htmlOverflow: html.style.overflow,
      htmlOverscrollY: html.style.overscrollBehaviorY,
      bodyOverflow: body.style.overflow,
      bodyOverscrollY: body.style.overscrollBehaviorY,
    }
    html.style.setProperty('overflow', 'hidden', 'important')
    html.style.setProperty('overscroll-behavior-y', 'none', 'important')
    body.style.setProperty('overflow', 'hidden', 'important')
    body.style.setProperty('overscroll-behavior-y', 'none', 'important')
  }

  window[LOCK_COUNT_KEY] = currentCount + 1

  let released = false
  return () => {
    if (released) return
    released = true
    const nextCount = Math.max(0, Number(window[LOCK_COUNT_KEY] || 1) - 1)
    window[LOCK_COUNT_KEY] = nextCount
    if (nextCount === 0) {
      const prev = window[PREV_STYLES_KEY] || {}
      if (prev.htmlOverflow) html.style.overflow = prev.htmlOverflow
      else html.style.removeProperty('overflow')
      if (prev.htmlOverscrollY) html.style.overscrollBehaviorY = prev.htmlOverscrollY
      else html.style.removeProperty('overscroll-behavior-y')
      if (prev.bodyOverflow) body.style.overflow = prev.bodyOverflow
      else body.style.removeProperty('overflow')
      if (prev.bodyOverscrollY) body.style.overscrollBehaviorY = prev.bodyOverscrollY
      else body.style.removeProperty('overscroll-behavior-y')
      delete window[PREV_STYLES_KEY]
    }
  }
}

/**
 * Animates a bottom sheet cleanly off-screen (YouTube Comment Sheet style):
 * - Sheet stays 100% solid white (never fades parent opacity)
 * - Backdrop smoothly clears via background-color only (no blur flicker)
 */
export function animateBottomSheetClose({
  sheetRef,
  overlayRef,
  onDone,
  delay = 265,
}) {
  if (sheetRef?.current) {
    sheetRef.current.style.animation = 'none'
    sheetRef.current.style.transition = 'transform 0.26s cubic-bezier(0.32, 0.72, 0, 1)'
    sheetRef.current.style.transform = 'translate3d(0, 100%, 0)'
  }
  if (overlayRef?.current) {
    overlayRef.current.style.animation = 'none'
    overlayRef.current.style.pointerEvents = 'none'
    overlayRef.current.style.transition = 'background-color 0.24s ease'
    overlayRef.current.style.backgroundColor = 'rgba(15, 23, 42, 0)'
  }
  setTimeout(() => {
    if (onDone) onDone()
    if (sheetRef?.current) {
      sheetRef.current.style.transform = ''
      sheetRef.current.style.height = ''
      sheetRef.current.style.maxHeight = ''
      sheetRef.current.style.transition = ''
      sheetRef.current.style.animation = ''
    }
    if (overlayRef?.current) {
      overlayRef.current.style.backgroundColor = ''
      overlayRef.current.style.transition = ''
      overlayRef.current.style.animation = ''
      overlayRef.current.style.pointerEvents = ''
    }
  }, delay)
}

/**
 * Shared YouTube-style 2-stage snap & scroll-aware gesture hook for mobile bottom sheets:
 * - Locks both `html` and `body` scroll + blocks touchmove scroll-chaining on backdrop/non-scrollable zones
 * - Sets `touch-action: none` on handle/header elements so the browser never hijacks drags
 * - Uses unified continuous height/transform math + rAF batching for 60fps smooth expand/collapse/dismiss
 * - Preserves silky native vertical scroll inside scrollable sheet bodies
 */
export function useBottomSheetGestures({
  isOpen,
  sheetRef,
  overlayRef,
  bodyRef,
  isExpandedRef,
  setIsExpanded,
  lastDragEndTimeRef,
  onClose,
  handleSelectors = [],
  excludeSelectors = [],
  backdropAlpha = 0.55,
  mobileOnly = false,
  mobileBreakpoint = 768,
  enableExpand = true,
}) {
  const handleKey = handleSelectors.join(',')
  const excludeKey = excludeSelectors.join(',')

  useEffect(() => {
    if (!isOpen) return
    const sheet = sheetRef?.current
    const overlay = overlayRef?.current
    const body = bodyRef?.current
    if (!sheet) return

    const isMobileViewport = () => !mobileOnly || window.innerWidth <= mobileBreakpoint

    // Acquire reference-counted scroll lock for `html` + `body` while sheet is open
    const releaseScrollLock = acquirePageScrollLock()

    // Ensure handle/header zones have `touch-action: none` on mobile so browser scroll never preempts drag
    const touchedHandleNodes = []
    if (handleKey && isMobileViewport()) {
      sheet.querySelectorAll(handleKey).forEach((el) => {
        touchedHandleNodes.push([el, el.style.touchAction])
        el.style.touchAction = 'none'
      })
    }

    let isTracking = false
    let startY = 0
    let startX = 0
    let lastY = 0
    let lastTime = 0
    let velocityY = 0
    let initialHeight = 0
    let startedExpanded = false
    let isDragging = false
    let startScrollTop = 0
    let scrollableEl = null
    let bodyIsScrollable = false
    let lockedToNativeScroll = false
    let isHandleTouch = false
    let latestHeight = 0
    let latestDismissOffset = 0
    let latestOvershoot = 0
    let rafId = null

    const getViewportH = () => (window.visualViewport?.height || window.innerHeight || 700)
    const getMinHeight = () => Math.round(getViewportH() * 0.70)
    const getMaxHeight = () => Math.round(getViewportH() * 0.92)

    const findScrollableAncestor = (target) => {
      let el = target
      while (el && el !== sheet) {
        const oy = window.getComputedStyle(el).overflowY
        if (oy === 'auto' || oy === 'scroll' || oy === 'overlay') {
          return el
        }
        el = el.parentElement
      }
      return body || null
    }

    const isHandleElement = (target) => {
      if (!target || !handleKey) return false
      return Boolean(target.closest(handleKey))
    }

    const isExcluded = (target) => {
      if (!target) return true
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return true
      if (excludeKey && target.closest(excludeKey)) return true
      return false
    }

    const setBackdropAlpha = (alpha, animate = false) => {
      if (!overlay) return
      overlay.style.animation = 'none'
      overlay.style.transition = animate ? 'background-color 0.24s ease' : 'none'
      overlay.style.backgroundColor = `rgba(15, 23, 42, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`
    }

    const cancelPendingFrame = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId)
        rafId = null
      }
    }

    const scheduleVisualUpdate = (nextHeight, dismissOffset, overshoot) => {
      latestHeight = nextHeight
      latestDismissOffset = dismissOffset
      latestOvershoot = overshoot

      if (rafId !== null) return
      rafId = requestAnimationFrame(() => {
        rafId = null
        sheet.style.animation = 'none'
        sheet.style.transition = 'none'
        sheet.style.height = `${latestHeight}px`
        sheet.style.maxHeight = `${latestHeight}px`

        if (latestDismissOffset > 0) {
          sheet.style.transform = `translate3d(0, ${latestDismissOffset}px, 0)`
          const minH = getMinHeight()
          const ratio = Math.min(1, latestDismissOffset / Math.max(240, minH * 0.75))
          setBackdropAlpha(backdropAlpha * (1 - ratio), false)
        } else if (latestOvershoot > 0) {
          sheet.style.transform = `translate3d(0, -${latestOvershoot.toFixed(1)}px, 0)`
          setBackdropAlpha(backdropAlpha, false)
        } else {
          sheet.style.transform = 'translate3d(0, 0, 0)'
          setBackdropAlpha(backdropAlpha, false)
        }
      })
    }

    const snapToState = (expanded) => {
      const targetCss = expanded ? '92dvh' : '70dvh'
      sheet.style.animation = 'none'
      sheet.style.transition =
        'height 0.3s cubic-bezier(0.22, 1, 0.36, 1), max-height 0.3s cubic-bezier(0.22, 1, 0.36, 1), transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)'
      sheet.style.height = targetCss
      sheet.style.maxHeight = targetCss
      sheet.style.transform = 'translate3d(0, 0, 0)'
      setBackdropAlpha(backdropAlpha, true)
      if (setIsExpanded) setIsExpanded(expanded)
      if (isExpandedRef) isExpandedRef.current = expanded
    }

    const finishDrag = () => {
      cancelPendingFrame()
      if (!isDragging) return
      isDragging = false
      if (lastDragEndTimeRef) {
        lastDragEndTimeRef.current = Date.now()
      }

      const minH = getMinHeight()
      const maxH = getMaxHeight()
      const midpoint = (minH + maxH) / 2
      const releaseVelocityY = performance.now() - lastTime > 100 ? 0 : velocityY

      // 1. Dismiss decision (sheet was dragged below minH)
      if (latestDismissOffset > 0) {
        const fastDownFlick = releaseVelocityY >= (isHandleTouch ? 0.45 : 0.6) && latestDismissOffset > 28
        const farEnough = latestDismissOffset >= (isHandleTouch ? 75 : 130)
        if (fastDownFlick || farEnough) {
          if (onClose) onClose()
          return
        }
        snapToState(false)
        return
      }

      // 2. Expand / Collapse decision
      if (!enableExpand) {
        snapToState(false)
        return
      }

      if (releaseVelocityY <= -0.4) {
        snapToState(true)
        return
      }
      if (releaseVelocityY >= 0.45) {
        // Fast downward flick from expanded snaps down to collapsed; from collapsed dismisses if pulled down
        if (startedExpanded) {
          snapToState(false)
        } else {
          if (onClose) onClose()
        }
        return
      }

      // Slow release: snap to nearest detent with slight bias in drag direction
      const pulledUpEnough = !startedExpanded && (latestHeight - minH) >= 34
      const pulledDownEnough = startedExpanded && (maxH - latestHeight) >= (isHandleTouch ? 40 : 75)

      if (pulledUpEnough) {
        snapToState(true)
      } else if (pulledDownEnough) {
        snapToState(false)
      } else {
        snapToState(latestHeight >= midpoint)
      }
    }

    const handleMoveCommon = (clientX, clientY, preventDefault) => {
      const now = performance.now()
      const dt = now - lastTime
      if (dt > 0) {
        const instantV = (clientY - lastY) / dt
        velocityY = velocityY * 0.35 + instantV * 0.65
        lastY = clientY
        lastTime = now
      }

      const deltaY = clientY - startY
      const deltaX = clientX - startX

      // Horizontal gesture (e.g. horizontal cards) -> yield to browser unless already dragging vertically
      if (!isDragging && Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10) {
        lockedToNativeScroll = true
        return
      }
      if (lockedToNativeScroll) return

      // Handle/header touch ALWAYS prevents background scroll immediately
      if (isHandleTouch) {
        preventDefault()
      }

      const minH = getMinHeight()
      const maxH = getMaxHeight()

      // Inside body (non-handle): let native inner scroll take priority whenever content can scroll
      if (!isHandleTouch) {
        if (!isDragging) {
          if (Math.abs(deltaY) < 6) return

          if (deltaY < 0) {
            // Swiping UP inside body:
            // If the body is scrollable, ALWAYS let user scroll content natively.
            // Only expand from body if sheet is collapsed AND body has nothing to scroll.
            if (bodyIsScrollable || !enableExpand || startedExpanded) {
              lockedToNativeScroll = true
              return
            }
          } else {
            // Swiping DOWN inside body:
            // If inner list is scrolled down, yield to native scroll-up-to-top.
            if (scrollableEl && scrollableEl.scrollTop > 1) {
              lockedToNativeScroll = true
              return
            }
            // Small 10px dead-zone before taking over pull-to-collapse/dismiss from body top
            if (deltaY < 10) return
          }
        }
      } else if (!isDragging && Math.abs(deltaY) < 3) {
        return
      }

      // Engage smooth unified drag
      preventDefault()
      isDragging = true

      const deadZoneOffset = isHandleTouch ? 0 : (deltaY > 0 ? 10 : 0)
      const effectiveDeltaY = deltaY > 0 ? Math.max(0, deltaY - deadZoneOffset) : deltaY
      const desiredHeight = initialHeight - effectiveDeltaY

      if (enableExpand && desiredHeight >= minH) {
        if (desiredHeight <= maxH) {
          scheduleVisualUpdate(Math.round(desiredHeight), 0, 0)
        } else {
          // Gentle rubber-band resistance above maxH (keeps page completely locked)
          const overshoot = Math.min(20, (desiredHeight - maxH) * 0.16)
          scheduleVisualUpdate(maxH, 0, overshoot)
        }
      } else {
        // Below minH: hold sheet at minH and slide smoothly down via GPU translate3d
        const dismissOffset = Math.max(0, minH - desiredHeight)
        scheduleVisualUpdate(minH, Math.round(dismissOffset), 0)
      }
    }

    const handleTouchStart = (e) => {
      isTracking = false
      isDragging = false
      lockedToNativeScroll = false
      velocityY = 0
      latestDismissOffset = 0
      latestOvershoot = 0

      if (!isMobileViewport()) return
      if (e.touches.length > 1 || isExcluded(e.target)) return

      const touch = e.touches[0]
      isTracking = true
      startY = touch.clientY
      startX = touch.clientX
      lastY = touch.clientY
      lastTime = performance.now()

      isHandleTouch = isHandleElement(e.target)
      scrollableEl = isHandleTouch ? null : findScrollableAncestor(e.target)
      bodyIsScrollable = Boolean(scrollableEl && scrollableEl.scrollHeight > scrollableEl.clientHeight + 2)
      startScrollTop = scrollableEl ? scrollableEl.scrollTop : 0

      if (!isHandleTouch && startScrollTop > 1) {
        lockedToNativeScroll = true
      }

      startedExpanded = Boolean(isExpandedRef?.current)
      initialHeight = Math.round(sheet.getBoundingClientRect().height) || (startedExpanded ? getMaxHeight() : getMinHeight())
      latestHeight = initialHeight
    }

    const handleTouchMove = (e) => {
      if (!isTracking || e.touches.length > 1) return
      const touch = e.touches[0]
      handleMoveCommon(touch.clientX, touch.clientY, () => {
        if (e.cancelable) e.preventDefault()
      })
    }

    const handleTouchEnd = () => {
      isTracking = false
      finishDrag()
    }

    // Prevent background scroll chaining on overlay backdrop & non-scrollable sheet chrome (iOS Safari + Android Chrome)
    const handleOverlayTouchMove = (e) => {
      if (!isMobileViewport()) return
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) {
        return
      }
      if (e.target === overlay) {
        if (e.cancelable) e.preventDefault()
        return
      }
      // If touch is inside sheet on a non-scrollable region (e.g. footer, search form padding), block page chaining
      if (sheet.contains(e.target)) {
        const scroller = findScrollableAncestor(e.target)
        const canScroll = scroller && scroller.contains(e.target) && scroller.scrollHeight > scroller.clientHeight + 2
        if (!canScroll && e.cancelable) {
          e.preventDefault()
        }
      }
    }

    const handleMouseDown = (e) => {
      if (!isMobileViewport()) return
      if (e.button !== 0 || isExcluded(e.target)) return
      if (e.target.closest('button') || e.target.closest('a')) return

      startY = e.clientY
      startX = e.clientX
      lastY = e.clientY
      lastTime = performance.now()
      velocityY = 0
      lockedToNativeScroll = false
      isDragging = false
      latestDismissOffset = 0
      latestOvershoot = 0

      isHandleTouch = isHandleElement(e.target)
      scrollableEl = isHandleTouch ? null : findScrollableAncestor(e.target)
      bodyIsScrollable = Boolean(scrollableEl && scrollableEl.scrollHeight > scrollableEl.clientHeight + 2)
      startScrollTop = scrollableEl ? scrollableEl.scrollTop : 0
      if (!isHandleTouch && startScrollTop > 1) {
        lockedToNativeScroll = true
      }

      startedExpanded = Boolean(isExpandedRef?.current)
      initialHeight = Math.round(sheet.getBoundingClientRect().height) || (startedExpanded ? getMaxHeight() : getMinHeight())
      latestHeight = initialHeight

      const handleMouseMove = (moveEvent) => {
        handleMoveCommon(moveEvent.clientX, moveEvent.clientY, () => {
          moveEvent.preventDefault()
        })
      }

      const handleMouseUp = () => {
        window.removeEventListener('mousemove', handleMouseMove)
        window.removeEventListener('mouseup', handleMouseUp)
        finishDrag()
      }

      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
    }

    sheet.addEventListener('touchstart', handleTouchStart, { passive: true })
    sheet.addEventListener('touchmove', handleTouchMove, { passive: false })
    sheet.addEventListener('touchend', handleTouchEnd, { passive: true })
    sheet.addEventListener('touchcancel', handleTouchEnd, { passive: true })
    sheet.addEventListener('mousedown', handleMouseDown)
    if (overlay) {
      overlay.addEventListener('touchmove', handleOverlayTouchMove, { passive: false })
    }

    return () => {
      cancelPendingFrame()
      sheet.removeEventListener('touchstart', handleTouchStart)
      sheet.removeEventListener('touchmove', handleTouchMove)
      sheet.removeEventListener('touchend', handleTouchEnd)
      sheet.removeEventListener('touchcancel', handleTouchEnd)
      sheet.removeEventListener('mousedown', handleMouseDown)
      if (overlay) {
        overlay.removeEventListener('touchmove', handleOverlayTouchMove)
      }
      touchedHandleNodes.forEach(([el, prevTouchAction]) => {
        el.style.touchAction = prevTouchAction
      })
      releaseScrollLock()
    }
  }, [
    isOpen,
    sheetRef,
    overlayRef,
    bodyRef,
    isExpandedRef,
    setIsExpanded,
    lastDragEndTimeRef,
    onClose,
    handleKey,
    excludeKey,
    backdropAlpha,
    mobileOnly,
    mobileBreakpoint,
    enableExpand,
  ])
}
