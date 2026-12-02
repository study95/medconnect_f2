import { useEffect } from 'react'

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
 * Shared YouTube-style 2-stage snap & scroll-aware force-dismiss gesture hook
 * for mobile bottom sheets (70dvh <-> 92dvh, native inner scroll priority,
 * force/flick or deliberate pull required to dismiss from body).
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

    let isTracking = false
    let startY = 0
    let startX = 0
    let lastY = 0
    let lastTime = 0
    let velocityY = 0
    let initialHeight = 0
    let isDragging = false
    let dragMode = null // 'expand' | 'collapse' | 'dismiss'
    let startScrollTop = 0
    let scrollableEl = null
    let lockedToNativeScroll = false
    let isHandleTouch = false
    let currentDeltaY = 0

    const getMinHeight = () => Math.round(window.innerHeight * 0.70)
    const getMaxHeight = () => Math.round(window.innerHeight * 0.92)

    const findScrollableAncestor = (target) => {
      let el = target
      while (el && el !== sheet) {
        if (el.scrollHeight > el.clientHeight + 1) {
          const oy = window.getComputedStyle(el).overflowY
          if (oy === 'auto' || oy === 'scroll' || oy === 'overlay') {
            return el
          }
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
      overlay.style.backgroundColor = `rgba(15, 23, 42, ${alpha.toFixed(3)})`
    }

    const finishDrag = () => {
      if (!isDragging) return
      isDragging = false
      if (lastDragEndTimeRef) {
        lastDragEndTimeRef.current = Date.now()
      }

      const finalDeltaY = currentDeltaY
      const releaseVelocityY = performance.now() - lastTime > 90 ? 0 : velocityY

      if (dragMode === 'expand') {
        sheet.style.transition = 'height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1)'
        if (finalDeltaY < -30) {
          sheet.style.height = '92dvh'
          sheet.style.maxHeight = '92dvh'
          if (setIsExpanded) setIsExpanded(true)
          if (isExpandedRef) isExpandedRef.current = true
        } else {
          sheet.style.height = '70dvh'
          sheet.style.maxHeight = '70dvh'
          if (setIsExpanded) setIsExpanded(false)
          if (isExpandedRef) isExpandedRef.current = false
        }
      } else if (dragMode === 'collapse') {
        sheet.style.transition = 'height 0.32s cubic-bezier(0.16, 1, 0.3, 1), max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1)'
        const shouldCollapse = isHandleTouch
          ? finalDeltaY > 45 || (finalDeltaY > 20 && releaseVelocityY >= 0.45)
          : finalDeltaY >= 120 || (finalDeltaY >= 55 && releaseVelocityY >= 0.65)
        if (shouldCollapse) {
          sheet.style.height = '70dvh'
          sheet.style.maxHeight = '70dvh'
          if (setIsExpanded) setIsExpanded(false)
          if (isExpandedRef) isExpandedRef.current = false
        } else {
          sheet.style.height = '92dvh'
          sheet.style.maxHeight = '92dvh'
          if (setIsExpanded) setIsExpanded(true)
          if (isExpandedRef) isExpandedRef.current = true
        }
      } else if (dragMode === 'dismiss') {
        const shouldDismiss = isHandleTouch
          ? finalDeltaY > 75 || (finalDeltaY > 35 && releaseVelocityY >= 0.45)
          : finalDeltaY >= 155 || (finalDeltaY >= 65 && releaseVelocityY >= 0.65)

        if (shouldDismiss) {
          if (onClose) onClose()
        } else {
          sheet.style.transition = 'transform 0.26s cubic-bezier(0.22, 1, 0.36, 1)'
          sheet.style.transform = ''
          setBackdropAlpha(backdropAlpha, true)
        }
      }
    }

    const handleMoveCommon = (clientX, clientY, preventDefault) => {
      const now = performance.now()
      const dt = now - lastTime
      if (dt > 0) {
        const instantV = (clientY - lastY) / dt
        velocityY = velocityY * 0.4 + instantV * 0.6
        lastY = clientY
        lastTime = now
      }

      const deltaY = clientY - startY
      const deltaX = clientX - startX

      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10 && !isDragging) {
        lockedToNativeScroll = true
        return
      }
      if (lockedToNativeScroll) return

      const minH = getMinHeight()
      const maxH = getMaxHeight()
      const isExpanded = Boolean(isExpandedRef?.current)

      // Drag UP: expand only from handle/header when enabled; in body lock to native scroll
      if (deltaY < -5) {
        if (enableExpand && !isExpanded && isHandleTouch) {
          preventDefault()
          isDragging = true
          dragMode = 'expand'
          currentDeltaY = deltaY
          const targetH = Math.min(maxH, initialHeight - deltaY)
          sheet.style.transition = 'none'
          sheet.style.height = `${targetH}px`
          sheet.style.maxHeight = `${targetH}px`
          sheet.style.transform = ''
        } else if (!isHandleTouch && !isDragging) {
          lockedToNativeScroll = true
        }
      }
      // Drag DOWN
      else if (deltaY > 5) {
        if (!isHandleTouch && scrollableEl && scrollableEl.scrollTop > 1) {
          lockedToNativeScroll = true
          return
        }

        const deadZone = isHandleTouch ? 5 : 18
        if (!isDragging && deltaY < deadZone) return
        const effectiveDelta = Math.max(0, deltaY - (isHandleTouch ? 0 : deadZone))

        if (isExpanded) {
          if (isHandleTouch || startScrollTop <= 1) {
            preventDefault()
            isDragging = true
            dragMode = 'collapse'
            currentDeltaY = effectiveDelta
            const targetH = Math.max(minH, initialHeight - effectiveDelta)
            sheet.style.transition = 'none'
            sheet.style.height = `${targetH}px`
            sheet.style.maxHeight = `${targetH}px`
            sheet.style.transform = ''
          }
        } else {
          if (isHandleTouch || startScrollTop <= 1) {
            preventDefault()
            isDragging = true
            dragMode = 'dismiss'
            currentDeltaY = effectiveDelta
            sheet.style.transition = 'none'
            sheet.style.transform = `translate3d(0, ${effectiveDelta}px, 0)`
            const alpha = Math.max(0, backdropAlpha * (1 - effectiveDelta / 320))
            setBackdropAlpha(alpha, false)
          }
        }
      }
    }

    const handleTouchStart = (e) => {
      isTracking = false
      isDragging = false
      dragMode = null
      lockedToNativeScroll = false
      currentDeltaY = 0
      velocityY = 0

      if (mobileOnly && window.innerWidth >= 768) return
      if (e.touches.length > 1 || isExcluded(e.target)) return

      const touch = e.touches[0]
      isTracking = true
      startY = touch.clientY
      startX = touch.clientX
      lastY = touch.clientY
      lastTime = performance.now()

      isHandleTouch = isHandleElement(e.target)
      scrollableEl = isHandleTouch ? null : findScrollableAncestor(e.target)
      startScrollTop = scrollableEl ? scrollableEl.scrollTop : 0
      if (!isHandleTouch && startScrollTop > 1) {
        lockedToNativeScroll = true
      }

      initialHeight = sheet.getBoundingClientRect().height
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

    const handleMouseDown = (e) => {
      if (mobileOnly && window.innerWidth >= 768) return
      if (e.button !== 0 || isExcluded(e.target)) return
      if (e.target.closest('button') || e.target.closest('a')) return

      startY = e.clientY
      startX = e.clientX
      lastY = e.clientY
      lastTime = performance.now()
      velocityY = 0
      currentDeltaY = 0
      lockedToNativeScroll = false
      isDragging = false
      dragMode = null

      isHandleTouch = isHandleElement(e.target)
      scrollableEl = isHandleTouch ? null : findScrollableAncestor(e.target)
      startScrollTop = scrollableEl ? scrollableEl.scrollTop : 0
      if (!isHandleTouch && startScrollTop > 1) {
        lockedToNativeScroll = true
      }

      initialHeight = sheet.getBoundingClientRect().height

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

    return () => {
      sheet.removeEventListener('touchstart', handleTouchStart)
      sheet.removeEventListener('touchmove', handleTouchMove)
      sheet.removeEventListener('touchend', handleTouchEnd)
      sheet.removeEventListener('touchcancel', handleTouchEnd)
      sheet.removeEventListener('mousedown', handleMouseDown)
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
    enableExpand,
  ])
}
