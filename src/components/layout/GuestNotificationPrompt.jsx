import React, { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Bell,
  X,
  Activity,
  CalendarCheck,
  FileText,
  Lock,
  ArrowRight,
} from 'lucide-react'

const SAMPLE_NOTIFICATIONS = [
  {
    icon: Activity,
    color: '#00B875',
    bg: '#ECFDF5',
    dotColor: '#00B875',
    title: 'আপনার সিরিয়াল কাছাকাছি!',
    message: 'চেম্বারে এখন #১০ চলছে — আপনার সিরিয়াল #১২, প্রস্তুত থাকুন।',
    time: 'এখনই',
    isLive: true,
  },
  {
    icon: CalendarCheck,
    color: '#0284C7',
    bg: '#F0F9FF',
    dotColor: '#0EA5E9',
    title: 'অ্যাপয়েন্টমেন্ট নিশ্চিত হয়েছে',
    message: 'আজ বিকাল ৫:৩০ টায় আপনার ডাক্তার ভিজিট কনফার্ম হয়েছে।',
    time: '১০ মি. আগে',
    isLive: false,
  },
  {
    icon: FileText,
    color: '#7C3AED',
    bg: '#F5F3FF',
    dotColor: '#8B5CF6',
    title: 'নতুন ডিজিটাল প্রেসক্রিপশন',
    message: 'আপনার প্রেসক্রিপশন ও ওষুধের তালিকা প্রোফাইলে যুক্ত হয়েছে।',
    time: 'আজ',
    isLive: false,
  },
]

export default function GuestNotificationPrompt({ iconColor = '#003820', variant = 'mobile' }) {
  const [isOpen, setIsOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const sheetRef = useRef(null)
  const dragStartYRef = useRef(null)

  const isTopbar = variant === 'topbar'

  useEffect(() => {
    if (!isOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  useEffect(() => {
    setIsOpen(false)
  }, [location.pathname])

  const handleGoAuth = (path) => {
    setIsOpen(false)
    const from = `${location.pathname}${location.search || ''}`
    navigate(path, { state: { from } })
  }

  const handleTouchStart = (e) => {
    if (!e.touches || e.touches.length !== 1) return
    dragStartYRef.current = e.touches[0].clientY
  }

  const handleTouchMove = (e) => {
    if (dragStartYRef.current === null || !sheetRef.current) return
    const dy = e.touches[0].clientY - dragStartYRef.current
    if (dy > 0) {
      sheetRef.current.style.transition = 'none'
      sheetRef.current.style.transform = `translateY(${Math.min(dy, 220)}px)`
    }
  }

  const handleTouchEnd = (e) => {
    if (dragStartYRef.current === null || !sheetRef.current) return
    const dy = (e.changedTouches?.[0]?.clientY ?? dragStartYRef.current) - dragStartYRef.current
    dragStartYRef.current = null
    if (dy > 75) {
      setIsOpen(false)
    } else {
      sheetRef.current.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)'
      sheetRef.current.style.transform = 'translateY(0)'
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`guest-notif-bell-btn ${isTopbar ? 'topbar-bell' : ''} position-relative d-flex align-items-center justify-content-center`}
        style={
          isTopbar
            ? {
                width: 28,
                height: 28,
                borderRadius: '50%',
                border: isOpen ? '1px solid #FFFFFF' : '1px solid rgba(255, 255, 255, 0.38)',
                background: isOpen ? '#FFFFFF' : 'rgba(255, 255, 255, 0.18)',
                color: isOpen ? '#00803D' : '#FFFFFF',
                backdropFilter: 'blur(4px)',
                outline: 'none',
                cursor: 'pointer',
                padding: 0,
                transition: 'all 0.2s ease',
              }
            : {
                width: 36,
                height: 36,
                borderRadius: '50%',
                border: '1.5px solid rgba(0, 0, 0, 0.1)',
                background: isOpen ? 'rgba(0, 184, 117, 0.12)' : 'transparent',
                color: iconColor,
                outline: 'none',
                cursor: 'pointer',
                padding: 0,
                transition: 'all 0.2s ease',
              }
        }
        aria-label="নোটিফিকেশন দেখুন"
        aria-expanded={isOpen}
      >
        <Bell size={isTopbar ? 14 : 18} strokeWidth={2.1} />
      </button>

      {isOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="gnp-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gnp-sheet-title"
          onClick={() => setIsOpen(false)}
        >
          <style>{`
            @keyframes gnpBackdropIn {
              from { opacity: 0; }
              to { opacity: 1; }
            }
            @keyframes gnpSlideUp {
              from { opacity: 0; transform: translateY(100%); }
              to { opacity: 1; transform: translateY(0); }
            }
            @keyframes gnpPopIn {
              from { opacity: 0; transform: scale(0.95) translateY(10px); }
              to { opacity: 1; transform: scale(1) translateY(0); }
            }
            @keyframes gnpPulseDot {
              0%, 100% { transform: scale(1); opacity: 1; }
              50% { transform: scale(1.35); opacity: 0.65; }
            }
            .gnp-backdrop {
              position: fixed;
              inset: 0;
              z-index: 10050;
              background: rgba(15, 23, 42, 0.55);
              display: flex;
              align-items: flex-end;
              justify-content: center;
              animation: gnpBackdropIn 0.18s ease-out;
              font-family: 'Hind Siliguri', 'Noto Sans Bengali', sans-serif;
              -webkit-font-smoothing: antialiased;
            }
            .gnp-sheet {
              width: 100%;
              max-width: 480px;
              max-height: 90dvh;
              background: #FFFFFF;
              border-radius: 20px 20px 0 0;
              box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.22);
              display: flex;
              flex-direction: column;
              overflow: hidden;
              animation: gnpSlideUp 0.26s cubic-bezier(0.22, 1, 0.36, 1);
            }
            .gnp-top-zone {
              background: #FFFFFF;
              border-bottom: 1px solid #F1F5F9;
              flex-shrink: 0;
            }
            .gnp-drag-area {
              display: flex;
              justify-content: center;
              padding: 9px 0 4px;
              touch-action: none;
              cursor: grab;
              flex-shrink: 0;
            }
            .gnp-drag-pill {
              width: 40px;
              height: 4px;
              border-radius: 999px;
              background: #CBD5E1;
            }
            .gnp-header {
              padding: 4px 16px 12px;
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 10px;
              flex-shrink: 0;
            }
            .gnp-close-btn {
              width: 32px;
              height: 32px;
              border-radius: 50%;
              border: none;
              background: #F1F5F9;
              color: #475569;
              display: inline-flex;
              align-items: center;
              justify-content: center;
              cursor: pointer;
              flex-shrink: 0;
              transition: background-color 0.15s ease, color 0.15s ease;
            }
            .gnp-close-btn:hover {
              background: #E2E8F0;
              color: #0F172A;
            }
            .gnp-feed-wrap {
              padding: 12px 16px 10px;
              background: #F8FAFC;
              overflow-y: auto;
              flex: 1 1 auto;
              scrollbar-width: none;
            }
            .gnp-feed-wrap::-webkit-scrollbar {
              display: none;
            }
            .gnp-notif-item {
              background: #FFFFFF;
              border: 1px solid #E2E8F0;
              border-radius: 16px;
              padding: 11px 12px;
              display: flex;
              align-items: flex-start;
              gap: 11px;
              box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
              position: relative;
            }
            .gnp-notif-item.is-live {
              border-color: #A7F3D0;
              background: linear-gradient(180deg, #FFFFFF 0%, #F0FDF4 100%);
            }
            .gnp-live-dot {
              width: 7px;
              height: 7px;
              border-radius: 50%;
              display: inline-block;
              flex-shrink: 0;
              animation: gnpPulseDot 2s ease-in-out infinite;
            }
            .gnp-lock-strip {
              margin-top: 10px;
              padding: 9px 12px;
              border-radius: 12px;
              background: #ECFDF5;
              border: 1px dashed #6EE7B7;
              display: flex;
              align-items: center;
              gap: 8px;
              color: #065F46;
              font-size: 12.2px;
              font-weight: 600;
              line-height: 1.4;
            }
            .gnp-footer {
              padding: 12px 18px calc(16px + env(safe-area-inset-bottom, 0px));
              background: #FFFFFF;
              border-top: 1px solid #F1F5F9;
              display: flex;
              flex-direction: column;
              align-items: center;
              gap: 10px;
              flex-shrink: 0;
            }
            .gnp-btn-primary {
              width: 100%;
              padding: 12px 18px;
              border-radius: 13px;
              border: none;
              background: #00B875;
              color: #FFFFFF;
              font-size: 14.5px;
              font-weight: 700;
              display: inline-flex;
              align-items: center;
              justify-content: center;
              gap: 7px;
              cursor: pointer;
              box-shadow: 0 6px 18px rgba(0, 184, 117, 0.28);
              transition: background-color 0.16s ease, transform 0.14s ease;
            }
            .gnp-btn-primary:hover {
              background: #059669;
            }
            .gnp-btn-primary:active {
              transform: scale(0.985);
            }
            .gnp-register-row {
              font-size: 13px;
              color: #64748B;
              display: flex;
              align-items: center;
              justify-content: center;
              gap: 5px;
            }
            .gnp-register-link {
              background: none;
              border: none;
              padding: 0;
              color: #009B63;
              font-weight: 700;
              font-size: 13px;
              cursor: pointer;
              text-decoration: none;
            }
            .gnp-register-link:hover {
              text-decoration: underline;
            }
            @media (min-width: 768px) {
              .gnp-backdrop {
                align-items: center;
                padding: 20px;
              }
              .gnp-sheet {
                max-width: 420px;
                border-radius: 18px;
                box-shadow: 0 24px 60px rgba(15, 23, 42, 0.26);
                animation: gnpPopIn 0.22s cubic-bezier(0.22, 1, 0.36, 1);
              }
              .gnp-drag-area {
                display: none;
              }
              .gnp-header {
                padding: 14px 18px 12px;
              }
              .gnp-footer {
                padding: 14px 18px 16px;
              }
            }
          `}</style>

          <div
            ref={sheetRef}
            className="gnp-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="gnp-top-zone">
              {/* Mobile Drag Handle */}
              <div
                className="gnp-drag-area"
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
              >
                <div className="gnp-drag-pill" />
              </div>

              {/* App-Style Notification Center Header */}
              <div
                className="gnp-header"
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    background: '#DCFCE7',
                    border: '1px solid #BBF7D0',
                    color: '#009B63',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    <Bell size={17} strokeWidth={2.2} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <h3
                        id="gnp-sheet-title"
                        style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', margin: 0, lineHeight: 1.2 }}
                      >
                        নোটিফিকেশন
                      </h3>
                      <span style={{
                        fontSize: 10.5,
                        fontWeight: 600,
                        color: '#047857',
                        background: '#FFFFFF',
                        border: '1px solid #A7F3D0',
                        padding: '1px 8px',
                        borderRadius: 99,
                        lineHeight: 1.4,
                      }}>
                        প্রিভিউ
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="gnp-close-btn"
                  onClick={() => setIsOpen(false)}
                  aria-label="বন্ধ করুন"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            {/* Native App Push-Notification Feed Preview */}
            <div className="gnp-feed-wrap">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {SAMPLE_NOTIFICATIONS.map((item, idx) => {
                  const IconComp = item.icon
                  return (
                    <div
                      key={idx}
                      className={`gnp-notif-item ${item.isLive ? 'is-live' : ''}`}
                      style={idx === 2 ? { opacity: 0.82 } : undefined}
                    >
                      <div style={{
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        background: item.bg,
                        color: item.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: 1,
                      }}>
                        <IconComp size={17} strokeWidth={2.2} />
                      </div>

                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          marginBottom: 2,
                        }}>
                          <span style={{
                            fontSize: 13.5,
                            fontWeight: 700,
                            color: '#0F172A',
                            lineHeight: 1.25,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                          }}>
                            {item.isLive && (
                              <span className="gnp-live-dot" style={{ background: item.dotColor }} />
                            )}
                            <span>{item.title}</span>
                          </span>
                          <span style={{
                            fontSize: 11,
                            fontWeight: 600,
                            color: item.isLive ? '#059669' : '#94A3B8',
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                          }}>
                            {item.time}
                          </span>
                        </div>
                        <div style={{
                          fontSize: 12.2,
                          color: '#475569',
                          lineHeight: 1.45,
                        }}>
                          {item.message}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Crisp Login Notice Strip */}
              <div className="gnp-lock-strip">
                <Lock size={14} color="#059669" style={{ flexShrink: 0 }} />
                <span>আপনার নিজস্ব লাইভ সিরিয়াল ও বুকিং অ্যালার্ট পেতে লগইন করুন।</span>
              </div>
            </div>

            {/* Clean Native Footer */}
            <div className="gnp-footer">
              <button
                type="button"
                className="gnp-btn-primary"
                onClick={() => handleGoAuth('/login')}
              >
                <span>লগইন করে চালু করুন</span>
                <ArrowRight size={16} />
              </button>

              <div className="gnp-register-row">
                <span>নতুন ব্যবহারকারী?</span>
                <button
                  type="button"
                  className="gnp-register-link"
                  onClick={() => handleGoAuth('/register/patient')}
                >
                  ফ্রি অ্যাকাউন্ট খুলুন
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
