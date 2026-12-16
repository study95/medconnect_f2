import { useRef, useCallback } from 'react'

const IGNORED_SELECTOR = 'iframe, input, textarea, select, [contenteditable="true"], [data-no-tab-swipe="true"]'

function shouldIgnoreTouchTarget(target, boundaryEl) {
  if (!target || typeof target !== 'object') return false
  let el = target.nodeType === 1 ? target : target.parentElement

  while (el && el !== boundaryEl && el !== document.body) {
    if (typeof el.matches === 'function' && el.matches(IGNORED_SELECTOR)) {
      return true
    }

    // Protect horizontally scrollable nested regions (e.g., filter strips, tables, carousels)
    if (el.scrollWidth > el.clientWidth + 4) {
      const style = window.getComputedStyle(el)
      if (style && (style.overflowX === 'auto' || style.overflowX === 'scroll')) {
        return true
      }
    }

    el = el.parentElement
  }

  return false
}

/**
 * Reusable mobile touch-swipe hook for switching between tab panels.
 *
 * Safeguards:
 * - Ignores edge swipes (< edgeGuardPx from viewport edges) so native browser Back/Forward gestures still work.
 * - Ignores multi-touch gestures, form inputs, iframes/maps, [data-no-tab-swipe="true"], and nested horizontal scrollbars.
 * - Cancels horizontal swipe if the gesture locks onto vertical scrolling.
 * - Requires a decisive horizontal movement (|dx| >= thresholdPx && |dx| > |dy| * ratio).
 */
export default function useTabSwipe({
  enabled = true,
  tabs = [],
  activeTab,
  onChangeTab,
  edgeGuardPx = 30,
  thresholdPx = 55,
  ratio = 1.5,
  maxDurationMs = 750,
}) {
  const touchStateRef = useRef(null)

  const onTouchStart = useCallback((e) => {
    if (!enabled || !Array.isArray(tabs) || tabs.length < 2) {
      touchStateRef.current = null
      return
    }
    if (!e.touches || e.touches.length !== 1) {
      touchStateRef.current = null
      return
    }

    const touch = e.touches[0]
    const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 0

    // Guard viewport edges so system Back/Forward swipe gestures are never hijacked
    if (touch.clientX < edgeGuardPx || (viewportWidth > 0 && touch.clientX > viewportWidth - edgeGuardPx)) {
      touchStateRef.current = null
      return
    }

    if (shouldIgnoreTouchTarget(e.target, e.currentTarget)) {
      touchStateRef.current = null
      return
    }

    touchStateRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      lastX: touch.clientX,
      lastY: touch.clientY,
      startTime: Date.now(),
      verticalLocked: false,
    }
  }, [enabled, tabs, edgeGuardPx])

  const onTouchMove = useCallback((e) => {
    const state = touchStateRef.current
    if (!state) return

    if (!e.touches || e.touches.length !== 1) {
      touchStateRef.current = null
      return
    }

    const touch = e.touches[0]
    state.lastX = touch.clientX
    state.lastY = touch.clientY

    const dx = Math.abs(touch.clientX - state.startX)
    const dy = Math.abs(touch.clientY - state.startY)

    // Once clearly scrolling vertically, lock out tab swipe for this gesture
    if (!state.verticalLocked && dy > 18 && dy > dx * 1.15) {
      state.verticalLocked = true
    }
  }, [])

  const onTouchEnd = useCallback((e) => {
    const state = touchStateRef.current
    touchStateRef.current = null
    if (!state || state.verticalLocked || !enabled) return

    // Respect user text selection
    if (typeof window !== 'undefined' && window.getSelection) {
      const sel = window.getSelection()
      if (sel && sel.toString().trim().length > 0) return
    }

    const changedTouch = e.changedTouches && e.changedTouches[0]
    const endX = changedTouch ? changedTouch.clientX : state.lastX
    const endY = changedTouch ? changedTouch.clientY : state.lastY
    const elapsed = Date.now() - state.startTime

    if (elapsed > maxDurationMs) return

    const dx = endX - state.startX
    const dy = endY - state.startY

    if (Math.abs(dx) < thresholdPx) return
    if (Math.abs(dx) <= Math.abs(dy) * ratio) return

    const currentIdx = tabs.indexOf(activeTab)
    if (currentIdx === -1) return

    if (dx < 0 && currentIdx < tabs.length - 1) {
      // Swipe left -> next tab (slides in from right)
      onChangeTab?.(tabs[currentIdx + 1], 'left')
    } else if (dx > 0 && currentIdx > 0) {
      // Swipe right -> previous tab (slides in from left)
      onChangeTab?.(tabs[currentIdx - 1], 'right')
    }
  }, [enabled, tabs, activeTab, onChangeTab, thresholdPx, ratio, maxDurationMs])

  const onTouchCancel = useCallback(() => {
    touchStateRef.current = null
  }, [])

  return {
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    onTouchCancel,
  }
}
