import React, { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import {
  IconMicrophone,
  IconMicrophoneOff,
  IconX,
  IconCheck,
  IconRefresh,
  IconAlertCircle,
} from '@tabler/icons-react'

const LANG_STORAGE_KEY = 'doctorbooklet_voice_lang'

function getInitialLang() {
  try {
    const saved = sessionStorage.getItem(LANG_STORAGE_KEY)
    if (saved === 'bn-BD' || saved === 'en-US') return saved
  } catch {}
  return 'bn-BD'
}

export default function VoiceSearchModal({
  isOpen,
  onClose,
  onTranscript,
  onComplete,
  hint = 'যেমন: মেডিসিন বিশেষজ্ঞ, হৃদরোগ ডাক্তার...',
}) {
  const [lang, setLang] = useState(getInitialLang)
  const [status, setStatus] = useState('idle') // 'idle' | 'listening' | 'done' | 'error' | 'unsupported'
  const [transcript, setTranscript] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const recognitionRef = useRef(null)
  const latestTranscriptRef = useRef('')
  const manualCancelRef = useRef(false)
  const hasErrorRef = useRef(false)
  const closeTimerRef = useRef(null)
  const onTranscriptRef = useRef(onTranscript)
  const onCompleteRef = useRef(onComplete)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onTranscriptRef.current = onTranscript
    onCompleteRef.current = onComplete
    onCloseRef.current = onClose
  }, [onTranscript, onComplete, onClose])

  const stopRecognition = useCallback((isCancel = false) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    manualCancelRef.current = isCancel
    const rec = recognitionRef.current
    if (rec) {
      try {
        rec.onstart = null
        rec.onresult = null
        rec.onerror = null
        rec.onend = null
        rec.abort()
      } catch {}
      recognitionRef.current = null
    }
  }, [])

  const finishWithText = useCallback((text) => {
    const clean = (text || '').trim()
    stopRecognition(true)
    if (clean) {
      onTranscriptRef.current?.(clean)
      onCompleteRef.current?.(clean)
    }
    onCloseRef.current?.()
  }, [stopRecognition])

  const startListening = useCallback((targetLang) => {
    stopRecognition(false)
    latestTranscriptRef.current = ''
    hasErrorRef.current = false
    manualCancelRef.current = false
    setTranscript('')
    setErrorMessage('')

    if (typeof window === 'undefined') return

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setStatus('unsupported')
      setErrorMessage('আপনার এই ব্রাউজার ভয়েস সার্চ সমর্থন করে না। Chrome বা Edge ব্রাউজার ব্যবহার করুন।')
      return
    }

    if (window.isSecureContext === false) {
      setStatus('error')
      setErrorMessage('নিরাপদ (HTTPS) সংযোগ ছাড়া মাইক্রোফোন ব্যবহার করা যায় না।')
      return
    }

    try {
      const recognition = new SpeechRecognition()
      recognition.lang = targetLang || lang
      recognition.continuous = false
      recognition.interimResults = true
      recognition.maxAlternatives = 1

      recognition.onstart = () => {
        setStatus('listening')
        setErrorMessage('')
      }

      recognition.onresult = (event) => {
        let finalText = ''
        let interimText = ''
        for (let i = 0; i < event.results.length; i++) {
          const piece = event.results[i]?.[0]?.transcript || ''
          if (event.results[i]?.isFinal) {
            finalText += piece
          } else {
            interimText += piece
          }
        }
        const combined = (finalText + interimText).trim()
        if (combined) {
          latestTranscriptRef.current = combined
          setTranscript(combined)
          onTranscriptRef.current?.(combined)
        }
      }

      recognition.onerror = (event) => {
        if (manualCancelRef.current) return
        hasErrorRef.current = true
        const code = event?.error || ''
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setErrorMessage('মাইক্রোফোন পারমিশন দেওয়া হয়নি। ব্রাউজার সেটিংস থেকে মাইক্রোফোন Allow করে আবার চেষ্টা করুন।')
        } else if (code === 'no-speech') {
          setErrorMessage('কোনো কথা শোনা যায়নি। নিচের মাইক্রোফোনে ট্যাপ করে স্পষ্টভাবে আবার বলুন।')
        } else if (code === 'audio-capture') {
          setErrorMessage('কোনো মাইক্রোফোন পাওয়া যায়নি। আপনার ডিভাইসের মাইক্রোফোন চেক করুন।')
        } else if (code === 'network') {
          setErrorMessage('ভয়েস সার্ভিসে সংযোগ পাওয়া যাচ্ছে না। ইন্টারনেট সংযোগ চেক করে আবার চেষ্টা করুন।')
        } else if (code === 'aborted') {
          return
        } else {
          setErrorMessage('ভয়েস শোনা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।')
        }
        setStatus('error')
      }

      recognition.onend = () => {
        recognitionRef.current = null
        if (manualCancelRef.current || hasErrorRef.current) return

        const captured = latestTranscriptRef.current.trim()
        if (captured) {
          setStatus('done')
          onTranscriptRef.current?.(captured)
          closeTimerRef.current = setTimeout(() => {
            onCompleteRef.current?.(captured)
            onCloseRef.current?.()
          }, 420)
        } else {
          setStatus('error')
          setErrorMessage('কোনো কথা শোনা যায়নি। মাইক্রোফোনে ট্যাপ করে আবার বলুন।')
        }
      }

      recognitionRef.current = recognition
      setStatus('listening')
      recognition.start()
    } catch (err) {
      hasErrorRef.current = true
      setStatus('error')
      setErrorMessage('মাইক্রোফোন চালু করা যায়নি। অনুগ্রহ করে পারমিশন চেক করে আবার চেষ্টা করুন।')
    }
  }, [lang, stopRecognition])

  // Start immediately when opened; cleanup when closed
  useEffect(() => {
    if (!isOpen) {
      stopRecognition(true)
      setStatus('idle')
      setTranscript('')
      setErrorMessage('')
      return
    }

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    startListening(lang)

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        stopRecognition(true)
        onCloseRef.current?.()
      }
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
      stopRecognition(true)
    }
  }, [isOpen]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleLangChange = (nextLang) => {
    if (nextLang === lang && status === 'listening') return
    setLang(nextLang)
    try {
      sessionStorage.setItem(LANG_STORAGE_KEY, nextLang)
    } catch {}
    startListening(nextLang)
  }

  const handleCancel = () => {
    stopRecognition(true)
    onCloseRef.current?.()
  }

  const handleOrbClick = () => {
    if (status === 'listening') {
      const captured = latestTranscriptRef.current.trim()
      if (captured) {
        finishWithText(captured)
      } else {
        stopRecognition(true)
        setStatus('error')
        setErrorMessage('শোনা বন্ধ করা হয়েছে। আবার বলতে মাইক্রোফোনে ট্যাপ করুন।')
      }
    } else if (status !== 'unsupported') {
      startListening(lang)
    }
  }

  if (!isOpen || typeof document === 'undefined') return null

  return createPortal(
    <>
      <style>{`
        .voice-sheet-overlay {
          position: fixed;
          inset: 0;
          z-index: 10060;
          background: rgba(15, 23, 42, 0.52);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          display: flex;
          align-items: flex-end;
          justify-content: center;
          animation: voiceFadeIn 0.2s ease-out;
          font-family: 'Hind Siliguri', 'Inter', sans-serif;
        }
        @keyframes voiceFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .voice-sheet-card {
          width: 100%;
          max-width: 460px;
          background: #FFFFFF;
          border-radius: 26px 26px 0 0;
          padding: 10px 18px calc(20px + env(safe-area-inset-bottom, 0px)) 18px;
          box-shadow: 0 -14px 40px rgba(15, 23, 42, 0.2);
          animation: voiceSlideUp 0.26s cubic-bezier(0.22, 1, 0.36, 1);
          display: flex;
          flex-direction: column;
          align-items: center;
          -webkit-user-select: none;
          user-select: none;
        }
        @keyframes voiceSlideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
        @keyframes voicePopIn {
          from { opacity: 0; transform: translateY(12px) scale(0.96); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .voice-sheet-drag-bar {
          width: 38px;
          height: 4px;
          border-radius: 999px;
          background: #CBD5E1;
          margin-bottom: 10px;
        }
        @media (min-width: 768px) {
          .voice-sheet-overlay {
            align-items: center;
            justify-content: center;
            padding: 24px;
          }
          .voice-sheet-card {
            max-width: 440px;
            border-radius: 24px;
            padding: 22px 24px 24px 24px;
            box-shadow: 0 24px 60px -12px rgba(15, 23, 42, 0.28), 0 0 0 1px rgba(15, 23, 42, 0.06);
            animation: voicePopIn 0.22s cubic-bezier(0.16, 1, 0.3, 1);
          }
          .voice-sheet-drag-bar {
            display: none;
          }
        }
        .voice-sheet-header {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 14px;
        }
        .voice-sheet-title {
          font-size: 16px;
          font-weight: 700;
          color: #0F172A;
          display: flex;
          align-items: center;
          gap: 7px;
        }
        .voice-sheet-close {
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
          padding: 0;
          transition: background 0.15s ease, color 0.15s ease;
        }
        .voice-sheet-close:hover {
          background: #E2E8F0;
          color: #0F172A;
        }
        .voice-sheet-close:active {
          background: #CBD5E1;
        }
        .voice-lang-switch {
          display: inline-flex;
          background: #F1F5F9;
          border-radius: 999px;
          padding: 3px;
          gap: 3px;
          margin-bottom: 22px;
        }
        .voice-lang-btn {
          border: none;
          background: transparent;
          color: #64748B;
          font-size: 12.5px;
          font-weight: 600;
          padding: 5px 14px;
          border-radius: 999px;
          cursor: pointer;
          font-family: 'Hind Siliguri', 'Inter', sans-serif;
          transition: all 0.18s ease;
        }
        .voice-lang-btn.active {
          background: #FFFFFF;
          color: #059669;
          font-weight: 700;
          box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
        }
        .voice-orb-stage {
          position: relative;
          width: 112px;
          height: 112px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 16px;
        }
        .voice-pulse-ring {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          background: rgba(16, 185, 129, 0.22);
          animation: voiceRipple 1.7s cubic-bezier(0.2, 0.8, 0.4, 1) infinite;
          pointer-events: none;
        }
        .voice-pulse-ring.ring-2 {
          animation-delay: 0.55s;
        }
        @keyframes voiceRipple {
          0% { transform: scale(0.68); opacity: 0.78; }
          100% { transform: scale(1.22); opacity: 0; }
        }
        .voice-orb-btn {
          position: relative;
          z-index: 2;
          width: 76px;
          height: 76px;
          border-radius: 50%;
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: #FFFFFF;
          transition: transform 0.16s ease, box-shadow 0.2s ease, background 0.2s ease;
        }
        .voice-orb-btn:hover {
          transform: scale(1.04);
        }
        .voice-orb-btn:active {
          transform: scale(0.94);
        }
        .voice-orb-btn.is-listening {
          background: linear-gradient(135deg, #10B981 0%, #059669 100%);
          box-shadow: 0 10px 26px -4px rgba(5, 150, 105, 0.5);
        }
        .voice-orb-btn.is-done {
          background: linear-gradient(135deg, #059669 0%, #047857 100%);
          box-shadow: 0 8px 20px -4px rgba(5, 150, 105, 0.45);
        }
        .voice-orb-btn.is-error,
        .voice-orb-btn.is-unsupported {
          background: linear-gradient(135deg, #F43F5E 0%, #E11D48 100%);
          box-shadow: 0 8px 20px -4px rgba(225, 29, 72, 0.38);
        }
        .voice-bars {
          display: inline-flex;
          align-items: center;
          gap: 3.5px;
          height: 16px;
          margin-bottom: 6px;
        }
        .voice-bar {
          width: 3px;
          border-radius: 999px;
          background: #059669;
          animation: voiceWave 0.85s ease-in-out infinite;
        }
        .voice-bar:nth-child(1) { height: 6px; animation-delay: 0s; }
        .voice-bar:nth-child(2) { height: 14px; animation-delay: 0.14s; }
        .voice-bar:nth-child(3) { height: 10px; animation-delay: 0.28s; }
        .voice-bar:nth-child(4) { height: 15px; animation-delay: 0.42s; }
        .voice-bar:nth-child(5) { height: 7px; animation-delay: 0.56s; }
        @keyframes voiceWave {
          0%, 100% { transform: scaleY(0.45); opacity: 0.65; }
          50% { transform: scaleY(1.15); opacity: 1; }
        }
        .voice-status-text {
          font-size: 14.5px;
          font-weight: 700;
          color: #0F172A;
          margin-bottom: 10px;
          text-align: center;
        }
        .voice-transcript-box {
          width: 100%;
          min-height: 54px;
          padding: 12px 14px;
          border-radius: 14px;
          background: #F8FAFC;
          border: 1.5px solid #E2E8F0;
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          font-size: 15px;
          font-weight: 600;
          color: #0F172A;
          line-height: 1.4;
          margin-bottom: 14px;
          word-break: break-word;
        }
        .voice-transcript-box.has-text {
          background: #ECFDF5;
          border-color: #A7F3D0;
          color: #065F46;
        }
        .voice-transcript-placeholder {
          font-size: 13px;
          font-weight: 500;
          color: #64748B;
        }
        .voice-error-box {
          width: 100%;
          padding: 11px 13px;
          border-radius: 14px;
          background: #FFF1F2;
          border: 1px solid #FECDD3;
          color: #BE123C;
          font-size: 12.8px;
          font-weight: 600;
          line-height: 1.45;
          display: flex;
          align-items: flex-start;
          gap: 8px;
          margin-bottom: 14px;
        }
        .voice-actions-row {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .voice-btn-secondary {
          flex: 1;
          height: 44px;
          border-radius: 13px;
          border: 1px solid #E2E8F0;
          background: #F8FAFC;
          color: #334155;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          font-family: 'Hind Siliguri', sans-serif;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }
        .voice-btn-secondary:hover {
          background: #F1F5F9;
          border-color: #CBD5E1;
          color: #0F172A;
        }
        .voice-btn-primary {
          flex: 1.3;
          height: 44px;
          border-radius: 13px;
          border: none;
          background: linear-gradient(135deg, #10B981 0%, #059669 100%);
          color: #FFFFFF;
          font-size: 13.8px;
          font-weight: 700;
          cursor: pointer;
          font-family: 'Hind Siliguri', sans-serif;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          box-shadow: 0 6px 16px -4px rgba(5, 150, 105, 0.42);
          transition: filter 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
        }
        .voice-btn-primary:hover {
          filter: brightness(1.04);
          transform: translateY(-1px);
          box-shadow: 0 10px 20px -4px rgba(5, 150, 105, 0.48);
        }
      `}</style>

      <div className="voice-sheet-overlay" onClick={handleCancel}>
        <div className="voice-sheet-card" onClick={(e) => e.stopPropagation()}>
          <div className="voice-sheet-drag-bar" />

          <div className="voice-sheet-header">
            <div className="voice-sheet-title">
              <IconMicrophone size={18} color="#059669" stroke={2.3} />
              <span>ভয়েস সার্চ</span>
            </div>
            <button
              type="button"
              className="voice-sheet-close"
              onClick={handleCancel}
              aria-label="বন্ধ করুন"
            >
              <IconX size={17} stroke={2.2} />
            </button>
          </div>

          {/* Language Switcher */}
          {status !== 'unsupported' && (
            <div className="voice-lang-switch" role="group" aria-label="ভয়েস ভাষা">
              <button
                type="button"
                className={`voice-lang-btn ${lang === 'bn-BD' ? 'active' : ''}`}
                onClick={() => handleLangChange('bn-BD')}
              >
                বাংলা
              </button>
              <button
                type="button"
                className={`voice-lang-btn ${lang === 'en-US' ? 'active' : ''}`}
                onClick={() => handleLangChange('en-US')}
              >
                English
              </button>
            </div>
          )}

          {/* Animated Mic Orb */}
          <div className="voice-orb-stage">
            {status === 'listening' && (
              <>
                <span className="voice-pulse-ring" />
                <span className="voice-pulse-ring ring-2" />
              </>
            )}
            <button
              type="button"
              onClick={handleOrbClick}
              className={`voice-orb-btn is-${status}`}
              aria-label={status === 'listening' ? 'শোনা বন্ধ করুন' : 'আবার বলুন'}
            >
              {status === 'done' ? (
                <IconCheck size={34} stroke={2.6} />
              ) : status === 'error' || status === 'unsupported' ? (
                <IconMicrophoneOff size={32} stroke={2.1} />
              ) : (
                <IconMicrophone size={34} stroke={2.1} />
              )}
            </button>
          </div>

          {/* Live Equalizer + Status Label */}
          {status === 'listening' && (
            <div className="voice-bars" aria-hidden="true">
              <span className="voice-bar" />
              <span className="voice-bar" />
              <span className="voice-bar" />
              <span className="voice-bar" />
              <span className="voice-bar" />
            </div>
          )}

          <div className="voice-status-text">
            {status === 'listening' && (lang === 'bn-BD' ? 'শুনছি... এখন বলুন' : 'Listening... Speak now')}
            {status === 'done' && 'কথা শোনা হয়েছে!'}
            {status === 'error' && 'আবার চেষ্টা করুন'}
            {status === 'unsupported' && 'ভয়েস সার্চ সমর্থিত নয়'}
          </div>

          {/* Live Transcript or Error */}
          {(status === 'error' || status === 'unsupported') ? (
            <div className="voice-error-box">
              <IconAlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{errorMessage}</span>
            </div>
          ) : (
            <div className={`voice-transcript-box ${transcript ? 'has-text' : ''}`}>
              {transcript ? (
                <span>“{transcript}”</span>
              ) : (
                <span className="voice-transcript-placeholder">{hint}</span>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="voice-actions-row">
            <button type="button" className="voice-btn-secondary" onClick={handleCancel}>
              বাতিল
            </button>
            {status === 'listening' && transcript && (
              <button
                type="button"
                className="voice-btn-primary"
                onClick={() => finishWithText(transcript)}
              >
                <IconCheck size={16} stroke={2.5} />
                <span>টেক্সট বসান</span>
              </button>
            )}
            {status === 'error' && (
              <button
                type="button"
                className="voice-btn-primary"
                onClick={() => startListening(lang)}
              >
                <IconRefresh size={16} stroke={2.3} />
                <span>আবার বলুন</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </>,
    document.body
  )
}
