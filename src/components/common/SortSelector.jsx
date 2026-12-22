import React, { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  IconArrowsSort,
  IconChevronDown,
  IconCheck,
  IconSparkles,
  IconClock,
  IconMapPin,
  IconArrowUp,
  IconArrowDown,
  IconAward,
  IconX,
} from '@tabler/icons-react'

export const DOCTOR_SORT_OPTIONS = [
  {
    value: 'relevance',
    label: 'প্রাসঙ্গিকতা',
    desc: 'সেরা ম্যাচ অনুযায়ী সাজানো',
    icon: IconSparkles,
    color: '#059669',
    bg: '#ECFDF5',
  },
  {
    value: 'newest',
    label: 'নতুন যুক্ত',
    desc: 'সম্প্রতি যুক্ত ডাক্তার আগে',
    icon: IconClock,
    color: '#0284C7',
    bg: '#F0F9FF',
  },
  {
    value: 'nearest',
    label: 'নিকটবর্তী চেম্বার',
    desc: 'আপনার কাছের চেম্বার আগে',
    icon: IconMapPin,
    color: '#E11D48',
    bg: '#FFF1F2',
  },
  {
    value: 'fee_low',
    label: 'ফি: কম থেকে বেশি',
    desc: 'কম ভিজিট ফি আগে দেখুন',
    icon: IconArrowUp,
    color: '#0D9488',
    bg: '#F0FDFA',
  },
  {
    value: 'fee_high',
    label: 'ফি: বেশি থেকে কম',
    desc: 'উচ্চতর ভিজিট ফি আগে',
    icon: IconArrowDown,
    color: '#D97706',
    bg: '#FFFBEB',
  },
  {
    value: 'exp_high',
    label: 'অভিজ্ঞতা: বেশি থেকে কম',
    desc: 'সর্বাধিক অভিজ্ঞ চিকিৎসক আগে',
    icon: IconAward,
    color: '#7C3AED',
    bg: '#F5F3FF',
  },
]

export default function SortSelector({
  value = 'relevance',
  onChange,
  options = DOCTOR_SORT_OPTIONS,
  title = 'ডাক্তার সাজান',
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767.98px)').matches : false
  )
  const wrapperRef = useRef(null)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(max-width: 767.98px)')
    const onChangeMq = (e) => setIsMobile(e.matches)
    setIsMobile(mq.matches)
    if (mq.addEventListener) {
      mq.addEventListener('change', onChangeMq)
      return () => mq.removeEventListener('change', onChangeMq)
    }
    mq.addListener(onChangeMq)
    return () => mq.removeListener(onChangeMq)
  }, [])

  // Close desktop popover on outside click / Escape
  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    const handleClickOutside = (e) => {
      if (!isMobile && wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('keydown', handleKey)
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen, isMobile])

  // Lock background scroll when mobile sheet is open
  useEffect(() => {
    if (!isOpen || !isMobile || typeof document === 'undefined') return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [isOpen, isMobile])

  const activeOption = options.find((opt) => opt.value === value) || options[0]
  const isCustomActive = value && value !== options[0]?.value

  const handleSelect = (optValue) => {
    setIsOpen(false)
    if (optValue !== value && onChange) {
      onChange(optValue)
    }
  }

  return (
    <div ref={wrapperRef} className="ss-sort-root">
      <button
        type="button"
        className={`ss-sort-trigger${isOpen ? ' is-open' : ''}${isCustomActive ? ' is-active-sort' : ''}`}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className="ss-sort-trigger-left">
          <span className="ss-sort-trigger-icon">
            <IconArrowsSort size={15} stroke={2.3} />
          </span>
          <span className="ss-sort-trigger-prefix">সাজান:</span>
          <span className="ss-sort-trigger-val">{activeOption?.label}</span>
        </span>
        <IconChevronDown
          size={15}
          stroke={2.3}
          className={`ss-sort-chevron${isOpen ? ' is-rotated' : ''}`}
        />
      </button>

      {/* Desktop Floating Glass Popover (>= 768px) */}
      {isOpen && !isMobile && (
        <div className="ss-sort-popover" role="listbox" aria-label={title}>
          <div className="ss-sort-popover-head">{title}</div>
          <div className="ss-sort-list">
            {options.map((opt) => {
              const IconComp = opt.icon
              const selected = opt.value === value
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`ss-sort-option${selected ? ' is-selected' : ''}`}
                  onClick={() => handleSelect(opt.value)}
                >
                  <span
                    className="ss-sort-opt-icon"
                    style={{ background: opt.bg, color: opt.color }}
                  >
                    <IconComp size={15} stroke={2.2} />
                  </span>
                  <span className="ss-sort-opt-text">
                    <span className="ss-sort-opt-label">{opt.label}</span>
                    {opt.desc && <span className="ss-sort-opt-desc">{opt.desc}</span>}
                  </span>
                  {selected && (
                    <span className="ss-sort-check">
                      <IconCheck size={14} stroke={2.8} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Mobile Native-App Slide-Up Bottom Sheet (< 768px) */}
      {isOpen && isMobile && typeof document !== 'undefined' && createPortal(
        <div
          className="ss-sheet-backdrop"
          onClick={() => setIsOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <div
            className="ss-sheet-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ss-sheet-handle-wrap">
              <div className="ss-sheet-handle" />
            </div>

            <div className="ss-sheet-header">
              <div className="ss-sheet-title-wrap">
                <span className="ss-sheet-header-icon">
                  <IconArrowsSort size={17} stroke={2.3} />
                </span>
                <div>
                  <h5 className="ss-sheet-title">{title}</h5>
                  <div className="ss-sheet-sub">আপনার প্রয়োজন অনুযায়ী তালিকা সাজিয়ে নিন</div>
                </div>
              </div>
              <button
                type="button"
                className="ss-sheet-close"
                onClick={() => setIsOpen(false)}
                aria-label="বন্ধ করুন"
              >
                <IconX size={18} stroke={2.3} />
              </button>
            </div>

            <div className="ss-sheet-list" role="listbox">
              {options.map((opt) => {
                const IconComp = opt.icon
                const selected = opt.value === value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={`ss-sheet-option${selected ? ' is-selected' : ''}`}
                    onClick={() => handleSelect(opt.value)}
                  >
                    <span
                      className="ss-sheet-opt-icon"
                      style={{ background: opt.bg, color: opt.color }}
                    >
                      <IconComp size={18} stroke={2.1} />
                    </span>
                    <span className="ss-sheet-opt-text">
                      <span className="ss-sheet-opt-label">{opt.label}</span>
                      {opt.desc && <span className="ss-sheet-opt-desc">{opt.desc}</span>}
                    </span>
                    <span className={`ss-sheet-radio${selected ? ' is-selected' : ''}`}>
                      {selected && <IconCheck size={13} stroke={3} color="#FFFFFF" />}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>,
        document.body
      )}

      <style>{`
        .ss-sort-root {
          position: relative;
          display: inline-flex;
          font-family: 'Hind Siliguri', 'Noto Sans Bengali', sans-serif;
        }

        .ss-sort-trigger {
          display: inline-flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          height: 36px;
          padding: 0 12px 0 10px;
          border-radius: 11px;
          border: 1px solid #E2E8F0;
          background: #FFFFFF;
          color: #0F172A;
          cursor: pointer;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          transition: border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
          white-space: nowrap;
          user-select: none;
          -webkit-tap-highlight-color: transparent;
        }

        .ss-sort-trigger:hover {
          border-color: #CBD5E1;
          background: #F8FAFC;
        }

        .ss-sort-trigger.is-open,
        .ss-sort-trigger.is-active-sort {
          border-color: #10B981;
          background: #F0FDF4;
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.12);
        }

        .ss-sort-trigger-left {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          min-width: 0;
        }

        .ss-sort-trigger-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: #059669;
          flex-shrink: 0;
        }

        .ss-sort-trigger-prefix {
          font-size: 12.5px;
          font-weight: 600;
          color: #64748B;
        }

        .ss-sort-trigger-val {
          font-size: 13px;
          font-weight: 700;
          color: #0F172A;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .ss-sort-trigger.is-active-sort .ss-sort-trigger-val {
          color: #047857;
        }

        .ss-sort-chevron {
          color: #64748B;
          flex-shrink: 0;
          transition: transform 0.2s ease, color 0.2s ease;
        }

        .ss-sort-chevron.is-rotated {
          transform: rotate(180deg);
          color: #059669;
        }

        /* Desktop Popover */
        .ss-sort-popover {
          position: absolute;
          top: calc(100% + 7px);
          right: 0;
          min-width: 256px;
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 16px;
          box-shadow: 0 16px 36px -8px rgba(15, 23, 42, 0.16), 0 4px 10px -2px rgba(15, 23, 42, 0.05);
          padding: 6px;
          z-index: 1200;
          animation: ssPopIn 0.16s cubic-bezier(0.22, 1, 0.36, 1);
        }

        @keyframes ssPopIn {
          from { opacity: 0; transform: translateY(-6px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        .ss-sort-popover-head {
          font-size: 11px;
          font-weight: 700;
          color: #94A3B8;
          padding: 5px 10px 6px;
          letter-spacing: 0.02em;
        }

        .ss-sort-list {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .ss-sort-option {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 10px;
          border-radius: 11px;
          border: none;
          background: transparent;
          text-align: left;
          cursor: pointer;
          transition: background-color 0.14s ease;
        }

        .ss-sort-option:hover {
          background: #F8FAFC;
        }

        .ss-sort-option.is-selected {
          background: #ECFDF5;
        }

        .ss-sort-opt-icon {
          width: 30px;
          height: 30px;
          border-radius: 9px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .ss-sort-opt-text {
          display: flex;
          flex-direction: column;
          flex: 1;
          min-width: 0;
        }

        .ss-sort-opt-label {
          font-size: 13px;
          font-weight: 700;
          color: #1E293B;
          line-height: 1.25;
        }

        .ss-sort-option.is-selected .ss-sort-opt-label {
          color: #047857;
        }

        .ss-sort-opt-desc {
          font-size: 11px;
          font-weight: 500;
          color: #64748B;
          line-height: 1.3;
        }

        .ss-sort-check {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #059669;
          color: #FFFFFF;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        /* Mobile Full-Width Clean Trigger */
        @media (max-width: 767.98px) {
          .ss-sort-root {
            width: 100%;
          }
          .ss-sort-trigger {
            width: 100%;
            height: 38px;
            padding: 0 12px;
            border-radius: 12px;
            border-color: #E2E8F0;
            background: #FFFFFF;
          }
        }

        /* Mobile Slide-Up Bottom Sheet */
        .ss-sheet-backdrop {
          position: fixed;
          inset: 0;
          z-index: 99999;
          background: rgba(15, 23, 42, 0.45);
          backdrop-filter: blur(3px);
          -webkit-backdrop-filter: blur(3px);
          display: flex;
          align-items: flex-end;
          justify-content: center;
          animation: ssFadeIn 0.18s ease-out;
          font-family: 'Hind Siliguri', 'Noto Sans Bengali', sans-serif;
        }

        @keyframes ssFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .ss-sheet-panel {
          width: 100%;
          max-width: 480px;
          background: #FFFFFF;
          border-radius: 22px 22px 0 0;
          padding: 0 16px calc(18px + env(safe-area-inset-bottom, 0px));
          box-shadow: 0 -10px 36px rgba(15, 23, 42, 0.18);
          animation: ssSlideUp 0.24s cubic-bezier(0.22, 1, 0.36, 1);
          max-height: 82dvh;
          display: flex;
          flex-direction: column;
        }

        @keyframes ssSlideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }

        .ss-sheet-handle-wrap {
          display: flex;
          justify-content: center;
          padding: 10px 0 6px;
        }

        .ss-sheet-handle {
          width: 38px;
          height: 4px;
          border-radius: 99px;
          background: #CBD5E1;
        }

        .ss-sheet-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 4px 2px 12px;
          border-bottom: 1px solid #F1F5F9;
          margin-bottom: 10px;
        }

        .ss-sheet-title-wrap {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .ss-sheet-header-icon {
          width: 34px;
          height: 34px;
          border-radius: 11px;
          background: #ECFDF5;
          color: #059669;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .ss-sheet-title {
          margin: 0;
          font-size: 16px;
          font-weight: 800;
          color: #0F172A;
          line-height: 1.25;
        }

        .ss-sheet-sub {
          font-size: 11.5px;
          font-weight: 500;
          color: #64748B;
          margin-top: 1px;
        }

        .ss-sheet-close {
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
        }

        .ss-sheet-list {
          display: flex;
          flex-direction: column;
          gap: 6px;
          overflow-y: auto;
          padding-bottom: 4px;
        }

        .ss-sheet-option {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 11px 12px;
          border-radius: 14px;
          border: 1.2px solid #F1F5F9;
          background: #FFFFFF;
          text-align: left;
          cursor: pointer;
          transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
          -webkit-tap-highlight-color: transparent;
        }

        .ss-sheet-option:active {
          transform: scale(0.985);
        }

        .ss-sheet-option.is-selected {
          background: #ECFDF5;
          border-color: #A7F3D0;
        }

        .ss-sheet-opt-icon {
          width: 36px;
          height: 36px;
          border-radius: 11px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .ss-sheet-opt-text {
          display: flex;
          flex-direction: column;
          flex: 1;
          min-width: 0;
        }

        .ss-sheet-opt-label {
          font-size: 14px;
          font-weight: 700;
          color: #0F172A;
          line-height: 1.3;
        }

        .ss-sheet-option.is-selected .ss-sheet-opt-label {
          color: #047857;
        }

        .ss-sheet-opt-desc {
          font-size: 11.5px;
          font-weight: 500;
          color: #64748B;
          margin-top: 1px;
        }

        .ss-sheet-radio {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          border: 1.8px solid #CBD5E1;
          background: #FFFFFF;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: all 0.16s ease;
        }

        .ss-sheet-radio.is-selected {
          border-color: #059669;
          background: #059669;
        }
      `}</style>
    </div>
  )
}
