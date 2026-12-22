import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { getRuntimeConfig, useRuntimeConfig } from '../../utils/runtimeConfig'

const TURNSTILE_SCRIPT_ID = 'cf-turnstile-script'
const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

export function isTurnstileEnabled(runtime = null) {
  if (runtime?._loaded) {
    return Boolean(runtime.turnstile?.enabled && runtime.turnstile?.site_key)
  }
  const cfg = getRuntimeConfig()
  if (cfg?._loaded) {
    return Boolean(cfg.turnstile?.enabled && cfg.turnstile?.site_key)
  }
  return Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY)
}

/**
 * Reusable Cloudflare Turnstile anti-bot widget.
 *
 * Official Cloudflare-compliant responsive behavior (NO CSS transform: scale):
 * - Container >= 300px: Uses official 'flexible' mode (100% width, 65px height).
 * - Container < 300px (e.g. 320px mini screens or narrow modals): Uses official
 *   'compact' mode (150px x 140px, centered) so Cloudflare's clickjacking /
 *   coordinate-integrity check is never triggered and verification always works.
 */
export default function TurnstileWidget({
  onVerify,
  onExpire,
  onError,
  resetKey = 0,
  theme = 'light',
  className = '',
}) {
  const runtime = useRuntimeConfig()
  const enabled = runtime?._loaded
    ? Boolean(runtime.turnstile?.enabled && runtime.turnstile?.site_key)
    : Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY)
  const siteKey = enabled ? (runtime?.turnstile?.site_key || import.meta.env.VITE_TURNSTILE_SITE_KEY || '') : ''
  const outerRef = useRef(null)
  const containerRef = useRef(null)
  const widgetIdRef = useRef(null)
  const callbacksRef = useRef({ onVerify, onExpire, onError })
  const [widgetSize, setWidgetSize] = useState(null)

  useEffect(() => {
    callbacksRef.current = { onVerify, onExpire, onError }
  }, [onVerify, onExpire, onError])

  // Measure container width before rendering so Turnstile mounts directly in the
  // right official size ('flexible' vs 'compact') with zero CSS transform scaling.
  useLayoutEffect(() => {
    const el = outerRef.current
    if (!el || !siteKey) return

    const updateSize = () => {
      const width = el.clientWidth
      if (!width) return
      const nextSize = width < 300 ? 'compact' : 'flexible'
      setWidgetSize((prev) => (prev === nextSize ? prev : nextSize))
    }

    updateSize()

    let ro = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateSize)
      ro.observe(el)
    }
    window.addEventListener('resize', updateSize)

    return () => {
      if (ro) ro.disconnect()
      window.removeEventListener('resize', updateSize)
    }
  }, [siteKey])

  useEffect(() => {
    if (!siteKey || !widgetSize || !containerRef.current) return

    let cancelled = false

    const renderWidget = () => {
      if (cancelled || !containerRef.current || !window.turnstile) return

      if (widgetIdRef.current !== null) {
        try {
          window.turnstile.remove(widgetIdRef.current)
        } catch {}
        widgetIdRef.current = null
      }

      if (containerRef.current) {
        containerRef.current.innerHTML = ''
      }

      try {
        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme,
          size: widgetSize,
          callback: (token) => {
            callbacksRef.current.onVerify?.(token)
          },
          'expired-callback': () => {
            callbacksRef.current.onVerify?.('')
            callbacksRef.current.onExpire?.()
          },
          'error-callback': () => {
            callbacksRef.current.onVerify?.('')
            callbacksRef.current.onError?.()
          },
        })
      } catch (err) {
        console.warn('Turnstile render error:', err)
      }
    }

    let script = null
    let pollInterval = null

    const tryRender = () => {
      if (cancelled) return false
      if (window.turnstile && typeof window.turnstile.render === 'function') {
        renderWidget()
        return true
      }
      return false
    }

    if (!tryRender()) {
      script = document.getElementById(TURNSTILE_SCRIPT_ID)
      if (!script) {
        script = document.createElement('script')
        script.id = TURNSTILE_SCRIPT_ID
        script.src = TURNSTILE_SCRIPT_SRC
        document.head.appendChild(script)
      }
      script.addEventListener('load', tryRender)

      let attempts = 0
      pollInterval = setInterval(() => {
        attempts++
        if (tryRender()) {
          clearInterval(pollInterval)
          pollInterval = null
        } else if (attempts >= 50) {
          clearInterval(pollInterval)
          pollInterval = null
        }
      }, 100)
    }

    return () => {
      cancelled = true
      if (pollInterval) clearInterval(pollInterval)
      if (script) script.removeEventListener('load', tryRender)
      if (widgetIdRef.current !== null && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current)
        } catch {}
        widgetIdRef.current = null
      }
      if (containerRef.current) {
        containerRef.current.innerHTML = ''
      }
    }
  }, [siteKey, theme, resetKey, widgetSize])

  if (!siteKey) return null

  const isCompact = widgetSize === 'compact'

  return (
    <div
      ref={outerRef}
      className={`turnstile-widget-outer ${isCompact ? 'turnstile-size-compact' : 'turnstile-size-flexible'} ${className}`}
      style={{
        width: '100%',
        maxWidth: '100%',
        margin: '12px 0 8px',
        display: isCompact ? 'flex' : 'block',
        justifyContent: isCompact ? 'center' : undefined,
        boxSizing: 'border-box',
      }}
    >
      <div
        ref={containerRef}
        style={{
          width: isCompact ? 'auto' : '100%',
          minHeight: isCompact ? '140px' : '65px',
          display: 'block',
        }}
      />
      <style>{`
        .turnstile-widget-outer iframe {
          border: none !important;
          display: block !important;
        }
        .turnstile-size-flexible iframe {
          width: 100% !important;
          min-height: 65px !important;
        }
      `}</style>
    </div>
  )
}
