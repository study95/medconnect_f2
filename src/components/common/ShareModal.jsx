import { useState, useRef, useEffect } from 'react'
import { Modal } from 'react-bootstrap'
import {
  IconCopy,
  IconCheck,
  IconBrandWhatsapp,
  IconBrandFacebook,
  IconBrandTelegram,
  IconX,
  IconShare,
} from '@tabler/icons-react'
import { getInitials, getColor } from '../../utils/avatar'
import { buildShareMessage } from '../../hooks/useShare'

export default function ShareModal({ show, onHide, shareData }) {
  const [copied, setCopied] = useState(false)
  const [imgFailed, setImgFailed] = useState(false)
  const sheetRef = useRef(null)
  const isDragging = useRef(false)
  const startY = useRef(0)
  const currentDragY = useRef(0)

  useEffect(() => {
    setImgFailed(false)
    setCopied(false)
  }, [shareData?.image, shareData?.url, show])

  useEffect(() => {
    if (!show || !shareData) return
    const sheet = sheetRef.current
    if (!sheet) return

    const handleTouchStart = (e) => {
      if (e.target.closest('button') || e.target.closest('a') || e.target.closest('input')) return
      const touch = e.touches[0]
      startY.current = touch.clientY
      currentDragY.current = 0
      isDragging.current = false
    }

    const handleTouchMove = (e) => {
      if (e.touches.length > 1) return
      const touch = e.touches[0]
      const deltaY = touch.clientY - startY.current
      if (deltaY > 5) {
        if (e.cancelable) e.preventDefault()
        isDragging.current = true
        currentDragY.current = deltaY
        sheet.style.transition = 'none'
        sheet.style.transform = `translateY(${deltaY}px)`
      }
    }

    const handleTouchEnd = (e) => {
      if (!isDragging.current) return
      isDragging.current = false
      const endTouch = e.changedTouches ? e.changedTouches[0] : null
      const finalDeltaY = Math.max(
        currentDragY.current,
        endTouch ? endTouch.clientY - startY.current : currentDragY.current
      )

      if (finalDeltaY > 55) {
        sheet.style.transition = 'transform 0.25s cubic-bezier(0.32, 0.72, 0, 1)'
        sheet.style.transform = 'translateY(100%)'
        setTimeout(() => {
          if (onHide) onHide()
          if (sheet) sheet.style.transform = ''
        }, 250)
      } else {
        sheet.style.transition = 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)'
        sheet.style.transform = ''
      }
    }

    sheet.addEventListener('touchstart', handleTouchStart, { passive: true })
    sheet.addEventListener('touchmove', handleTouchMove, { passive: false })
    sheet.addEventListener('touchend', handleTouchEnd, { passive: true })
    sheet.addEventListener('touchcancel', handleTouchEnd, { passive: true })

    return () => {
      sheet.removeEventListener('touchstart', handleTouchStart)
      sheet.removeEventListener('touchmove', handleTouchMove)
      sheet.removeEventListener('touchend', handleTouchEnd)
      sheet.removeEventListener('touchcancel', handleTouchEnd)
    }
  }, [show, shareData, onHide])

  if (!shareData) return null

  const { image = '' } = shareData
  const { title, details, url, textWithoutUrl, fullText } = buildShareMessage(shareData)

  const copyText = async (value) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value)
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = value
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
      }
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch (err) {
      console.error('Failed to copy share text:', err)
    }
  }

  const encodedUrl = encodeURIComponent(url)
  const encodedFullText = encodeURIComponent(fullText)
  const encodedTextOnly = encodeURIComponent(textWithoutUrl)

  const handleMessengerShare = () => {
    const isMobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    const messengerUrl = `fb-messenger://share/?link=${encodedUrl}`
    const webFallbackUrl = `https://www.facebook.com/dialog/send?link=${encodedUrl}&app_id=291494419107518&redirect_uri=${encodedUrl}`

    if (isMobile) {
      window.location.href = messengerUrl
      setTimeout(() => {
        window.open(webFallbackUrl, '_blank', 'noopener,noreferrer')
      }, 1000)
    } else {
      window.open(webFallbackUrl, '_blank', 'noopener,noreferrer')
    }
    if (onHide) onHide()
  }

  const shareOptions = [
    {
      id: 'whatsapp',
      name: 'WhatsApp',
      icon: <IconBrandWhatsapp size={22} color="#25D366" />,
      bg: '#DCFCE7',
      color: '#15803D',
      href: `https://api.whatsapp.com/send?text=${encodedFullText}`,
    },
    {
      id: 'messenger',
      name: 'Messenger',
      icon: (
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 2C6.477 2 2 6.145 2 11.258c0 2.91 1.455 5.512 3.735 7.21V22l3.39-1.862c.91.252 1.874.388 2.875.388 5.523 0 10-4.145 10-9.258C22 6.145 17.523 2 12 2zm1.06 12.443l-2.587-2.76-5.047 2.76 5.553-5.892 2.653 2.76 4.98-2.76-5.552 5.892z"
            fill="#0084FF"
          />
        </svg>
      ),
      bg: '#EFF6FF',
      color: '#0066CC',
      onClick: handleMessengerShare,
    },
    {
      id: 'facebook',
      name: 'Facebook',
      icon: <IconBrandFacebook size={22} color="#1877F2" />,
      bg: '#EFF6FF',
      color: '#1D4ED8',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
    {
      id: 'telegram',
      name: 'Telegram',
      icon: <IconBrandTelegram size={22} color="#229ED9" />,
      bg: '#F0F9FF',
      color: '#0369A1',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTextOnly}`,
    },
    {
      id: 'copy',
      name: copied ? 'কপি হয়েছে' : 'কপি',
      icon: copied ? <IconCheck size={22} color="#059669" /> : <IconCopy size={21} color="#00A88C" />,
      bg: copied ? '#D1FAE5' : '#E6F6F4',
      color: copied ? '#047857' : '#008A74',
      onClick: () => copyText(fullText),
    },
  ]

  let displayHost = 'doctorbooklet.com'
  try {
    displayHost = new URL(url).hostname.replace(/^www\./, '')
  } catch {
    // keep default
  }

  return (
    <Modal
      show={show}
      onHide={onHide}
      centered
      className="share-modal"
      contentClassName="border-0 shadow-lg"
      style={{ borderRadius: 20 }}
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media (max-width: 767.98px) {
          .share-modal .modal-dialog {
            margin: 0 !important;
            position: fixed !important;
            bottom: 0 !important;
            left: 0 !important;
            right: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            transform: none !important;
          }
          .share-modal .modal-content {
            border-radius: 22px 22px 0 0 !important;
            border: none !important;
            animation: shareSheetSlideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1) !important;
          }
          @keyframes shareSheetSlideUp {
            from { transform: translateY(100%); }
            to { transform: translateY(0); }
          }
        }
      `,
        }}
      />

      <div ref={sheetRef} style={{ background: '#FFFFFF', borderRadius: 22, padding: '14px 20px 22px' }}>
        {/* Mobile Drag Handle */}
        <div
          className="d-md-none"
          style={{
            display: 'flex',
            justifyContent: 'center',
            paddingBottom: 12,
          }}
        >
          <div style={{ width: 40, height: 4, borderRadius: 999, background: '#CBD5E1' }} />
        </div>

        {/* Clean Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                background: '#ECFDF5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IconShare size={17} color="#00A88C" />
            </div>
            <h6 style={{ margin: 0, fontWeight: 800, fontSize: 16, color: '#0F172A' }}>
              শেয়ার করুন
            </h6>
          </div>
          <button
            type="button"
            aria-label="বন্ধ করুন"
            onClick={onHide}
            style={{
              border: 'none',
              background: '#F1F5F9',
              borderRadius: '50%',
              width: 32,
              height: 32,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#64748B',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            <IconX size={17} />
          </button>
        </div>

        {/* Clean Compact Link Preview Card */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '12px',
            borderRadius: 14,
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            marginBottom: 18,
          }}
        >
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 12,
              overflow: 'hidden',
              flexShrink: 0,
              background: !image || imgFailed ? getColor(title) : '#FFFFFF',
              border: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: 19,
            }}
          >
            {image && !imgFailed ? (
              <img
                src={image}
                alt={title}
                onError={() => setImgFailed(true)}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            ) : (
              getInitials(title)
            )}
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontSize: 14.5,
                fontWeight: 800,
                color: '#0F172A',
                lineHeight: 1.3,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {title}
            </div>
            {details && (
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: '#475569',
                  marginTop: 2,
                  lineHeight: 1.35,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {details}
              </div>
            )}
            <div style={{ fontSize: 11, fontWeight: 600, color: '#059669', marginTop: 3 }}>
              {displayHost}
            </div>
          </div>
        </div>

        {/* Clean 5-Icon Share Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: 8,
            marginBottom: 16,
          }}
        >
          {shareOptions.map((opt) => {
            const inner = (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    background: opt.bg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'transform 0.15s ease',
                  }}
                >
                  {opt.icon}
                </div>
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: opt.color,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {opt.name}
                </span>
              </div>
            )

            if (opt.href) {
              return (
                <a
                  key={opt.id}
                  href={opt.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onHide}
                  style={{ textDecoration: 'none' }}
                >
                  {inner}
                </a>
              )
            }

            return (
              <button
                key={opt.id}
                type="button"
                onClick={opt.onClick}
                style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
              >
                {inner}
              </button>
            )
          })}
        </div>

        {/* Simple One-Tap Copy Full Message Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 6px 6px 12px',
            background: '#F8FAFC',
            borderRadius: 12,
            border: '1px solid #E2E8F0',
          }}
        >
          <input
            type="text"
            readOnly
            value={url}
            aria-label="শেয়ার লিংক"
            style={{
              border: 'none',
              background: 'transparent',
              fontSize: 12.5,
              color: '#475569',
              fontWeight: 500,
              flex: 1,
              minWidth: 0,
              outline: 'none',
            }}
          />
          <button
            type="button"
            onClick={() => copyText(fullText)}
            style={{
              background: copied ? '#059669' : '#00A88C',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: 9,
              padding: '7px 14px',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              flexShrink: 0,
              transition: 'background 0.2s ease',
            }}
          >
            {copied ? <IconCheck size={15} /> : <IconCopy size={15} />}
            <span>{copied ? 'কপি হয়েছে' : 'কপি'}</span>
          </button>
        </div>
      </div>
    </Modal>
  )
}
