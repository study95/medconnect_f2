import { useEffect, useRef } from 'react'
import { getRuntimeConfig, useRuntimeConfig } from '../../utils/runtimeConfig'

const TURNSTILE_SCRIPT_ID = 'cf-turnstile-script'
const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

export function isTurnstileEnabled() {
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
 * - Desktop: Renders in flexible mode (100% width) matching form inputs edge-to-edge.
 * - Mobile / Tablet: Uses normal mode (300px horizontal bar) with responsive scaling,
 *   so on any mobile screen (down to 280px) the complete bar with checkbox, text,
 *   and Cloudflare branding is fully visible with ZERO clipping.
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

      // Check whether we are on a desktop-width form or mobile
      const isDesktop = window.innerWidth >= 768

      try {
        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme,
          size: isDesktop ? 'flexible' : 'normal',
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
    if (window.turnstile) {
      renderWidget()
    } else {
      script = document.getElementById(TURNSTILE_SCRIPT_ID)
      if (!script) {
        script = document.createElement('script')
        script.id = TURNSTILE_SCRIPT_ID
        script.src = TURNSTILE_SCRIPT_SRC
        script.async = true
        script.defer = true
        document.head.appendChild(script)
      }
      script.addEventListener('load', renderWidget)
    }

    return () => {
      cancelled = true
      if (script) script.removeEventListener('load', renderWidget)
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
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        boxSizing: 'border-box',
        overflow: 'visible',
      }}
    >
      <div
        className="turnstile-responsive-wrapper"
        style={{
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          overflow: 'visible',
        }}
      >
        <div
          ref={containerRef}
          style={{
            display: 'inline-block',
            overflow: 'visible',
            minHeight: '65px',
          }}
        />
      </div>
      <style>{`
        .turnstile-widget-outer iframe {
          border: none !important;
          display: block !important;
        }
        @media (max-width: 350px) {
          .turnstile-responsive-wrapper {
            transform: scale(0.92);
            transform-origin: center center;
          }
        }
        @media (max-width: 320px) {
          .turnstile-responsive-wrapper {
            transform: scale(0.85);
            transform-origin: center center;
          }
        }
      `}</style>
    </div>
  )
}
