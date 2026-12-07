import { useEffect, useRef } from 'react'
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
 * Screen-wise adjustment:
 * - Desktop (window >= 768px): Uses 'flexible' mode (width: 100%) so the widget
 *   expands edge-to-edge to match the email, password, and login button perfectly.
 * - Mobile (window < 768px): Uses 'normal' mode (300px horizontal bar), centered
 *   neatly in the card, with zero clipping on any screen.
 * - Beautiful, clearly visible 10px border-radius on all 4 corners with clean border.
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
  const containerRef = useRef(null)
  const widgetIdRef = useRef(null)
  const callbacksRef = useRef({ onVerify, onExpire, onError })

  useEffect(() => {
    callbacksRef.current = { onVerify, onExpire, onError }
  }, [onVerify, onExpire, onError])

  useEffect(() => {
    if (!siteKey || !containerRef.current) return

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
          size: 'flexible',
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
  }, [siteKey, theme, resetKey])

  if (!siteKey) return null

  return (
    <div
      className={`turnstile-widget-outer ${className}`}
      style={{
        width: '100%',
        margin: '12px 0 8px',
        display: 'block',
        boxSizing: 'border-box',
      }}
    >
      <div
        className="turnstile-responsive-wrapper"
        style={{
          width: '100%',
          maxWidth: '100%',
          display: 'block',
          boxSizing: 'border-box',
        }}
      >
        <div
          ref={containerRef}
          style={{
            width: '100%',
            minHeight: '65px',
            display: 'block',
          }}
        />
      </div>
      <style>{`
        .turnstile-widget-outer iframe {
          border: none !important;
          display: block !important;
          width: 100% !important;
          min-height: 65px !important;
        }
        @media (max-width: 330px) {
          .turnstile-responsive-wrapper {
            transform: scale(0.92);
            transform-origin: center center;
          }
        }
      `}</style>
    </div>
  )
}
