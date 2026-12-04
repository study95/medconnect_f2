import React, { useState, useEffect } from 'react'
import { Ban, CheckCircle2, X, AlertTriangle, Loader2 } from 'lucide-react'

const SUSPEND_PRESETS = [
  'ভুয়া বা অসম্পূর্ণ তথ্য/ডকুমেন্ট দাখিল করা হয়েছে।',
  'প্ল্যাটফর্মের নীতিমালা ও শর্তাবলী লঙ্ঘন করা হয়েছে।',
  'সন্দেহজনক বা অস্বাভাবিক কার্যক্রম শনাক্ত হয়েছে।',
  'অ্যাকাউন্ট ভেরিফিকেশন ও অডিট পর্যালোচনার জন্য সাময়িকভাবে স্থগিত।',
]

export default function AgentStatusActionModal({
  agent,
  targetStatus,
  isOpen,
  submitting,
  onClose,
  onConfirm,
}) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  const isSuspending = targetStatus === 'suspended'

  useEffect(() => {
    if (isOpen) {
      setReason('')
      setError('')
    }
  }, [isOpen, agent?.id, targetStatus])

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && isOpen && !submitting) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [isOpen, submitting, onClose])

  if (!isOpen || !agent) return null

  const agentName = agent.user?.name || 'Field Agent'
  const agentCode = agent.agent_code || agent.public_id || `#${agent.id}`

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = reason.trim()
    if (isSuspending && trimmed.length < 5) {
      setError('অনুগ্রহ করে সাসপেন্ড করার সুস্পষ্ট কারণ লিখুন (কমপক্ষে ৫ অক্ষর)।')
      return
    }
    setError('')
    onConfirm(trimmed)
  }

  return (
    <div
      onClick={() => !submitting && onClose()}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
        zIndex: 1100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 480,
          background: 'var(--admin-card-bg, #FFFFFF)',
          color: 'var(--admin-text, #0F172A)',
          borderRadius: 18,
          border: '1px solid var(--admin-border, #E2E8F0)',
          boxShadow: '0 24px 48px -12px rgba(15, 23, 42, 0.28)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 20px',
            borderBottom: '1px solid var(--admin-border, #E2E8F0)',
            background: isSuspending ? 'rgba(239, 68, 68, 0.06)' : 'rgba(16, 185, 129, 0.06)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: isSuspending ? 'rgba(239, 68, 68, 0.14)' : 'rgba(16, 185, 129, 0.14)',
                color: isSuspending ? '#DC2626' : '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {isSuspending ? <Ban size={20} /> : <CheckCircle2 size={20} />}
            </div>
            <div style={{ minWidth: 0 }}>
              <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 800, color: 'var(--admin-text, #0F172A)' }}>
                {isSuspending ? 'এজেন্ট অ্যাকাউন্ট সাসপেন্ড করুন' : 'এজেন্ট অ্যাকাউন্ট সক্রিয় করুন'}
              </h3>
              <div style={{ fontSize: 12.5, color: 'var(--admin-text-muted, #64748B)', marginTop: 2 }}>
                {agentName} • <strong style={{ fontFamily: 'monospace' }}>{agentCode}</strong>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close"
            style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              border: 'none',
              background: 'var(--admin-bg-alt, #F1F5F9)',
              color: 'var(--admin-text-muted, #64748B)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: submitting ? 'not-allowed' : 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} style={{ padding: '18px 20px 20px' }}>
          {isSuspending && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 10,
                background: 'rgba(239, 68, 68, 0.08)',
                border: '1px solid rgba(239, 68, 68, 0.22)',
                color: '#B91C1C',
                fontSize: 12.5,
                lineHeight: 1.45,
                marginBottom: 14,
              }}
            >
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                সাসপেন্ড করলে এজেন্টের চলমান সেশন বন্ধ হবে এবং আপনার লেখা কারণটি সরাসরি এজেন্টের নোটিফিকেশনে পাঠানো হবে।
              </span>
            </div>
          )}

          {/* Quick Preset Chips for Suspend */}
          {isSuspending && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--admin-text-muted, #64748B)', marginBottom: 7 }}>
                কুইক কারণ সিলেক্ট করুন (অথবা নিচে লিখুন):
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {SUSPEND_PRESETS.map((preset) => {
                  const selected = reason.trim() === preset
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setReason(preset)
                        setError('')
                      }}
                      style={{
                        border: selected ? '1px solid #DC2626' : '1px solid var(--admin-border, #CBD5E1)',
                        background: selected ? 'rgba(239, 68, 68, 0.1)' : 'var(--admin-bg-alt, #F8FAFC)',
                        color: selected ? '#B91C1C' : 'var(--admin-text, #334155)',
                        padding: '5px 10px',
                        borderRadius: 8,
                        fontSize: 11.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {preset}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Reason / Note Input */}
          <div style={{ marginBottom: 16 }}>
            <label
              htmlFor="agent-status-reason"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: 12.5,
                fontWeight: 700,
                marginBottom: 6,
                color: 'var(--admin-text, #0F172A)',
              }}
            >
              <span>
                {isSuspending ? 'সাসপেন্ড করার কারণ' : 'সক্রিয় করার নোট (ঐচ্ছিক)'}{' '}
                {isSuspending && <span style={{ color: '#EF4444' }}>*</span>}
              </span>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--admin-text-muted, #94A3B8)' }}>
                {reason.length}/500
              </span>
            </label>
            <textarea
              id="agent-status-reason"
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value)
                if (error) setError('')
              }}
              placeholder={
                isSuspending
                  ? 'কেন এই এজেন্টকে সাসপেন্ড করা হচ্ছে তা স্পষ্টভাবে লিখুন...'
                  : 'ঐচ্ছিক নোট লিখুন (যেমন: রিভিউ শেষে অ্যাকাউন্ট পুনরায় চালু করা হলো)...'
              }
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 10,
                border: error ? '1.5px solid #EF4444' : '1px solid var(--admin-border, #CBD5E1)',
                background: 'var(--admin-bg, #FFFFFF)',
                color: 'var(--admin-text, #0F172A)',
                fontSize: 13,
                lineHeight: 1.5,
                outline: 'none',
                resize: 'vertical',
                boxSizing: 'border-box',
              }}
            />
            {error && (
              <div style={{ marginTop: 6, fontSize: 12, fontWeight: 600, color: '#DC2626' }}>
                {error}
              </div>
            )}
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              style={{
                padding: '9px 16px',
                borderRadius: 10,
                border: '1px solid var(--admin-border, #CBD5E1)',
                background: 'var(--admin-card-bg, #FFFFFF)',
                color: 'var(--admin-text, #475569)',
                fontSize: 13,
                fontWeight: 600,
                cursor: submitting ? 'not-allowed' : 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={submitting || (isSuspending && reason.trim().length < 5)}
              style={{
                padding: '9px 18px',
                borderRadius: 10,
                border: 'none',
                background: isSuspending
                  ? (submitting || reason.trim().length < 5 ? '#FCA5A5' : '#DC2626')
                  : (submitting ? '#6EE7B7' : '#059669'),
                color: '#FFFFFF',
                fontSize: 13,
                fontWeight: 800,
                cursor: submitting || (isSuspending && reason.trim().length < 5) ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                whiteSpace: 'nowrap',
                boxShadow: isSuspending
                  ? '0 2px 8px rgba(220, 38, 38, 0.25)'
                  : '0 2px 8px rgba(5, 150, 105, 0.25)',
              }}
            >
              {submitting && <Loader2 size={14} className="animate-spin" />}
              <span>{isSuspending ? 'নিশ্চিত সাসপেন্ড করুন' : 'নিশ্চিত সক্রিয় করুন'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
