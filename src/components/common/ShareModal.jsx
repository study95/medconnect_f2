import { useState, useRef, useEffect } from 'react'
import { Modal } from 'react-bootstrap'
import { QRCodeSVG } from 'qrcode.react'
import { 
  IconCopy, IconCheck, IconBrandWhatsapp, IconBrandFacebook, 
  IconBrandTelegram, IconMail, IconX, IconShare, IconDownload,
  IconMapPin, IconPhone, IconStethoscope, IconBuildingHospital, IconLoader2
} from '@tabler/icons-react'
import { getInitials, getColor } from '../../utils/avatar'

export default function ShareModal({ show, onHide, shareData }) {
  const [copied, setCopied] = useState(false)
  const [cardBusy, setCardBusy] = useState(false)
  const [cardFeedback, setCardFeedback] = useState('')
  const [imgFailed, setImgFailed] = useState(false)
  const cardRef = useRef(null)

  useEffect(() => {
    setImgFailed(false)
    setCardFeedback('')
  }, [shareData?.image, show])

  if (!shareData) return null

  const { title = 'Doctor Booklet', text = '', url = window.location.href, image = '', card = null } = shareData

  const renderCardBlob = async () => {
    if (!cardRef.current) return null
    const { default: html2canvas } = await import('html2canvas')
    const canvas = await html2canvas(cardRef.current, {
      scale: 2.5,
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#FFFFFF',
      logging: false,
    })
    return await new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0))
  }

  const getSafeFileName = () => {
    const base = String(card?.name || title || 'doctorbooklet')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'card'
    return `doctorbooklet-${base}.png`
  }

  const triggerBlobDownload = (blob) => {
    const objectUrl = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = objectUrl
    a.download = getSafeFileName()
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500)
  }

  const handleShareCardImage = async () => {
    if (cardBusy) return
    setCardBusy(true)
    setCardFeedback('')
    try {
      const blob = await renderCardBlob()
      if (!blob) throw new Error('Card render failed')
      const file = new File([blob], getSafeFileName(), { type: 'image/png' })

      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title,
          text: `${title}${text ? ` — ${text}` : ''}\n${url}`,
        })
        setCardFeedback('শেয়ার সম্পন্ন!')
      } else {
        triggerBlobDownload(blob)
        setCardFeedback('কার্ড ডাউনলোড হয়েছে!')
      }
      setTimeout(() => setCardFeedback(''), 2500)
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error('Card share error:', err)
        setCardFeedback('কার্ড তৈরি করতে সমস্যা হয়েছে')
        setTimeout(() => setCardFeedback(''), 2500)
      }
    } finally {
      setCardBusy(false)
    }
  }

  const handleDownloadCardImage = async () => {
    if (cardBusy) return
    setCardBusy(true)
    setCardFeedback('')
    try {
      const blob = await renderCardBlob()
      if (!blob) throw new Error('Card render failed')
      triggerBlobDownload(blob)
      setCardFeedback('কার্ড ডাউনলোড হয়েছে!')
      setTimeout(() => setCardFeedback(''), 2500)
    } catch (err) {
      console.error('Card download error:', err)
      setCardFeedback('ডাউনলোড ব্যর্থ হয়েছে')
      setTimeout(() => setCardFeedback(''), 2500)
    } finally {
      setCardBusy(false)
    }
  }

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url)
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = url
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
      }
      setCopied(true)
      
      setTimeout(() => setCopied(false), 3000)
    } catch (err) {
      console.error('Failed to copy link:', err)
      
    }
  }

  const encodedUrl = encodeURIComponent(url)
  const encodedText = encodeURIComponent(text ? `${title} - ${text}` : title)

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

  const handleImoShare = () => {
    const imoUrl = `imo://share?text=${encodeURIComponent(`${title}\n${text}\n${url}`)}`
    const isMobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)

    if (isMobile) {
      window.location.href = imoUrl
      setTimeout(() => {
        handleCopyLink()
        
      }, 1200)
    } else {
      handleCopyLink()
      
    }
    if (onHide) onHide()
  }

  const shareOptions = [
    {
      id: 'copy',
      name: 'কপি লিংক',
      icon: copied ? <IconCheck size={22} color="#10B981" /> : <IconCopy size={22} color="#00A88C" />,
      bg: copied ? '#ECFDF5' : '#E6F6F4',
      borderColor: copied ? '#10B981' : 'rgba(0, 168, 140, 0.2)',
      color: copied ? '#047857' : '#008a74',
      onClick: handleCopyLink
    },
    {
      id: 'whatsapp',
      name: 'WhatsApp',
      icon: <IconBrandWhatsapp size={22} color="#25D366" />,
      bg: '#DCFCE7',
      borderColor: 'rgba(37, 211, 102, 0.3)',
      color: '#15803D',
      href: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${title}\n${text}\n${url}`)}`
    },
    {
      id: 'messenger',
      name: 'Messenger',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path d="M12 2C6.477 2 2 6.145 2 11.258c0 2.91 1.455 5.512 3.735 7.21V22l3.39-1.862c.91.252 1.874.388 2.875.388 5.523 0 10-4.145 10-9.258C22 6.145 17.523 2 12 2zm1.06 12.443l-2.587-2.76-5.047 2.76 5.553-5.892 2.653 2.76 4.98-2.76-5.552 5.892z" fill="#0084FF"/>
        </svg>
      ),
      bg: '#EFF6FF',
      borderColor: 'rgba(0, 132, 255, 0.25)',
      color: '#0066CC',
      onClick: handleMessengerShare
    },
    {
      id: 'imo',
      name: 'IMO',
      icon: (
        <div style={{ width: 26, height: 26, borderRadius: 8, background: '#00A3E0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 900, fontSize: 11, fontFamily: 'sans-serif', boxShadow: '0 2px 6px rgba(0, 163, 224, 0.3)' }}>
          imo
        </div>
      ),
      bg: '#E0F2FE',
      borderColor: 'rgba(0, 163, 224, 0.3)',
      color: '#0284C7',
      onClick: handleImoShare
    },
    {
      id: 'facebook',
      name: 'Facebook',
      icon: <IconBrandFacebook size={22} color="#1877F2" />,
      bg: '#EFF6FF',
      borderColor: 'rgba(24, 119, 242, 0.25)',
      color: '#1D4ED8',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`
    },
    {
      id: 'telegram',
      name: 'Telegram',
      icon: <IconBrandTelegram size={22} color="#229ED9" />,
      bg: '#F0F9FF',
      borderColor: 'rgba(34, 158, 217, 0.25)',
      color: '#0369A1',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`
    },
    {
      id: 'email',
      name: 'Email',
      icon: <IconMail size={22} color="#EA4335" />,
      bg: '#FEF2F2',
      borderColor: 'rgba(234, 67, 53, 0.25)',
      color: '#B91C1C',
      href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${title}\n${text}\n\n${url}`)}`
    }
  ]

  const sheetRef = useRef(null)
  const isDragging = useRef(false)
  const startY = useRef(0)
  const currentDragY = useRef(0)

  useEffect(() => {
    if (!show) return
    const sheet = sheetRef.current
    if (!sheet) return

    const handleTouchStart = (e) => {
      if (e.target.tagName === 'INPUT' && e.target.type === 'text') return
      if (e.target.closest('button') || e.target.closest('a')) return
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
      const finalDeltaY = Math.max(currentDragY.current, endTouch ? endTouch.clientY - startY.current : currentDragY.current)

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
  }, [show, onHide])

  return (
    <Modal show={show} onHide={onHide} centered className="share-modal" contentClassName="border-0 shadow-lg" style={{ borderRadius: 20 }}>
      <style dangerouslySetInnerHTML={{ __html: `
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
            border-radius: 20px 20px 0 0 !important;
            border: none !important;
            animation: shareSheetSlideUp 0.28s cubic-bezier(0.16, 1, 0.3, 1) !important;
          }
          @keyframes shareSheetSlideUp {
            from { transform: translateY(100%); }
            to { transform: translateY(0); }
          }
        }
      ` }} />
      <div ref={sheetRef} style={{ background: 'white', borderRadius: 20, padding: '16px 24px 28px', overflow: 'hidden' }}>
        {/* Mobile Drag Indicator Handle */}
        <div
          className="share-drag-zone d-md-none"
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 0 14px 0',
            cursor: 'grab'
          }}
        >
          <div style={{ width: 44, height: 4.5, borderRadius: 999, background: '#CBD5E1' }} />
        </div>

        {/* Header */}
        <div className="d-flex align-items-center justify-content-between mb-3 pb-2" style={{ borderBottom: '1px solid #F1F5F9' }}>
          <div className="d-flex align-items-center gap-2">
            <div style={{ width: 36, height: 36, borderRadius: 10, background: '#E6F6F4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IconShare size={20} color="#00A88C" />
            </div>
            <h5 style={{ margin: 0, fontWeight: 900, fontSize: 18, color: '#0F172A', fontFamily: "'Hind Siliguri', sans-serif" }}>
              শেয়ার করুন
            </h5>
          </div>
          <button 
            onClick={onHide}
            style={{ border: 'none', background: '#F8FAFC', borderRadius: '50%', width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', cursor: 'pointer', transition: '0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.background = '#F1F5F9' }}
            onMouseLeave={e => { e.currentTarget.style.background = '#F8FAFC' }}
          >
            <IconX size={18} />
          </button>
        </div>

        {/* Branded Digital Visiting Card Preview (for Doctor / Hospital) OR Simple Preview */}
        {card ? (
          <div className="mb-3">
            <div
              ref={cardRef}
              style={{
                background: '#FFFFFF',
                borderRadius: 16,
                border: '1px solid #E2E8F0',
                overflow: 'hidden',
                boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
                fontFamily: "'Hind Siliguri', sans-serif",
              }}
            >
              {/* Brand Top Strip */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #007A65 0%, #00B875 100%)',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  color: '#FFFFFF',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 13, letterSpacing: '0.02em' }}>
                  <span>DOCTOR BOOKLET</span>
                </div>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    background: 'rgba(255,255,255,0.2)',
                    padding: '2px 9px',
                    borderRadius: 999,
                  }}
                >
                  {card.type === 'hospital' ? 'হাসপাতাল প্রোফাইল' : 'ডাক্তার প্রোফাইল'}
                </span>
              </div>

              {/* Card Body */}
              <div style={{ padding: '14px', display: 'flex', alignItems: 'center', gap: 12 }}>
                {/* Avatar / Logo */}
                <div
                  style={{
                    width: 62,
                    height: 62,
                    borderRadius: 14,
                    overflow: 'hidden',
                    flexShrink: 0,
                    background: !image || imgFailed ? getColor(card.name || title) : '#F8FAFC',
                    border: '2px solid #E2E8F0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: 22,
                  }}
                >
                  {image && !imgFailed ? (
                    <img
                      src={image}
                      alt={card.name || title}
                      crossOrigin="anonymous"
                      onError={() => setImgFailed(true)}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    getInitials(card.name || title)
                  )}
                </div>

                {/* Main Details */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15.5, fontWeight: 900, color: '#0F172A', lineHeight: 1.25, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {card.name || title}
                  </div>
                  {card.subtitle && (
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#059669', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {card.subtitle}
                    </div>
                  )}
                  {card.degree && (
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#64748B', marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {card.degree}
                    </div>
                  )}
                  {card.location && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#475569', fontWeight: 600, marginTop: 4 }}>
                      <IconMapPin size={12} color="#00A88C" style={{ flexShrink: 0 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.location}</span>
                    </div>
                  )}
                </div>

                {/* Scannable QR Code */}
                <div
                  style={{
                    flexShrink: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    background: '#F8FAFC',
                    padding: '6px',
                    borderRadius: 10,
                    border: '1px solid #E2E8F0',
                  }}
                >
                  <QRCodeSVG value={url} size={54} level="M" bgColor="#F8FAFC" fgColor="#0F172A" />
                  <span style={{ fontSize: 9, fontWeight: 700, color: '#64748B', marginTop: 3 }}>স্ক্যান করুন</span>
                </div>
              </div>

              {/* Card Footer Strip */}
              <div
                style={{
                  background: '#F8FAFC',
                  borderTop: '1px dashed #E2E8F0',
                  padding: '8px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  fontSize: 11.5,
                  fontWeight: 700,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#0F172A', minWidth: 0 }}>
                  {card.type === 'hospital' ? (
                    <>
                      <IconPhone size={13} color="#00A88C" style={{ flexShrink: 0 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {card.hotline ? `হটলাইন: ${card.hotline}` : 'অনলাইন অ্যাপয়েন্টমেন্ট'}
                      </span>
                    </>
                  ) : (
                    <>
                      <IconStethoscope size={13} color="#00A88C" style={{ flexShrink: 0 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {card.fee ? `পরামর্শ ফি: ৳${card.fee}` : 'অনলাইন সিরিয়াল বুকিং'}
                      </span>
                    </>
                  )}
                </div>
                <span style={{ color: '#059669', fontSize: 11, fontWeight: 800, flexShrink: 0 }}>
                  doctorbooklet.com
                </span>
              </div>
            </div>

            {/* Card Action Buttons (One Clean Row) */}
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <button
                type="button"
                onClick={handleShareCardImage}
                disabled={cardBusy}
                style={{
                  flex: 1.3,
                  height: 40,
                  borderRadius: 10,
                  border: 'none',
                  background: 'linear-gradient(135deg, #00A88C 0%, #059669 100%)',
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  cursor: cardBusy ? 'wait' : 'pointer',
                  fontFamily: "'Hind Siliguri', sans-serif",
                  boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                }}
              >
                {cardBusy ? <IconLoader2 size={16} className="animate-spin" /> : <IconShare size={16} />}
                <span>{cardFeedback || 'কার্ড ছবি শেয়ার করুন'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadCardImage}
                disabled={cardBusy}
                style={{
                  flex: 1,
                  height: 40,
                  borderRadius: 10,
                  border: '1.5px solid #CBD5E1',
                  background: '#F8FAFC',
                  color: '#0F172A',
                  fontSize: 13,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  cursor: cardBusy ? 'wait' : 'pointer',
                  fontFamily: "'Hind Siliguri', sans-serif",
                }}
              >
                <IconDownload size={16} color="#059669" />
                <span>ডাউনলোড</span>
              </button>
            </div>
          </div>
        ) : (title || image) && (
          <div className="p-3 mb-4 d-flex align-items-center gap-3" style={{ background: '#F8FAFC', borderRadius: 14, border: '1px solid #F1F5F9' }}>
            {image && (
              <img 
                src={image} 
                alt={title} 
                style={{ width: 52, height: 52, borderRadius: 12, objectFit: 'cover', border: '1px solid #E2E8F0', flexShrink: 0 }} 
                onError={e => { e.target.style.display = 'none' }}
              />
            )}
            <div style={{ minWidth: 0, flex: 1 }}>
              <h6 style={{ margin: 0, fontWeight: 800, fontSize: 15, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontFamily: "'Hind Siliguri', sans-serif" }}>
                {title}
              </h6>
              {text && (
                <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748B', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontFamily: "'Hind Siliguri', sans-serif" }}>
                  {text}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Share Options Grid (Responsive auto-fill grid) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(70px, 1fr))', gap: '14px 10px', marginBottom: 20 }}>
          {shareOptions.map(opt => {
            const content = (
              <div 
                style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  gap: 8,
                  textDecoration: 'none'
                }}
              >
                <div 
                  style={{ 
                    width: 52, 
                    height: 52, 
                    borderRadius: 16, 
                    background: opt.bg, 
                    border: `1.5px solid ${opt.borderColor}`,
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    transition: 'all 0.2s ease',
                    boxShadow: '0 4px 10px rgba(0,0,0,0.03)'
                  }}
                  className="share-opt-icon"
                >
                  {opt.icon}
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: opt.color, textAlign: 'center', fontFamily: "'Hind Siliguri', sans-serif" }}>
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
                  {content}
                </a>
              )
            }

            return (
              <button 
                key={opt.id} 
                onClick={opt.onClick} 
                style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
              >
                {content}
              </button>
            )
          })}
        </div>

        {/* Copy Link Input Bar */}
        <div className="d-flex align-items-center gap-2 p-2" style={{ background: '#F8FAFC', borderRadius: 12, border: '1px solid #E2E8F0' }}>
          <input 
            type="text" 
            readOnly 
            value={url} 
            style={{ 
              border: 'none', 
              background: 'transparent', 
              fontSize: 13, 
              color: '#334155', 
              fontWeight: 600, 
              flex: 1, 
              paddingLeft: 8,
              outline: 'none'
            }} 
          />
          <button 
            onClick={handleCopyLink}
            style={{ 
              background: copied ? '#10B981' : '#00A88C', 
              color: 'white', 
              border: 'none', 
              borderRadius: 8, 
              padding: '6px 16px', 
              fontSize: 13, 
              fontWeight: 800, 
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontFamily: "'Hind Siliguri', sans-serif"
            }}
          >
            {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
            <span>{copied ? 'কপি হয়েছে' : 'কপি'}</span>
          </button>
        </div>
      </div>
    </Modal>
  )
}
