import React from 'react'
import { Modal } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import {
  IconLock, IconHeart, IconBuildingStore, IconAmbulance, IconX,
  IconArrowRight, IconUserPlus, IconLogin, IconCheck, IconShieldCheck
} from '@tabler/icons-react'

export default function AuthPromptModal({
  show,
  onHide,
  targetUrl = '/login',
  type = 'default', // 'pharmacy' | 'blood' | 'default'
  title,
  subtitle,
}) {
  const navigate = useNavigate()

  const isPharmacy = type === 'pharmacy'
  const isBlood = type === 'blood'
  const isAmbulance = type === 'ambulance'

  const themeColor = isPharmacy ? '#059669' : isBlood ? '#E11D48' : isAmbulance ? '#DC2626' : '#00B875'
  const lightBg = isPharmacy ? '#ECFDF5' : isBlood ? '#FFF1F2' : isAmbulance ? '#FEF2F2' : '#E6F8F0'
  const borderCol = isPharmacy ? '#A7F3D0' : isBlood ? '#FECDD3' : isAmbulance ? '#FECACA' : '#B2EBD0'

  const defaultTitle = isPharmacy
    ? 'ফার্মেসি যুক্ত করতে লগইন প্রয়োজন'
    : isBlood
      ? 'রক্তদাতা হিসেবে যোগ দিতে লগইন প্রয়োজন'
      : isAmbulance
        ? 'অ্যাম্বুলেন্স তালিকাভুক্ত করতে লগইন প্রয়োজন'
        : 'লগইন বা অ্যাকাউন্ট প্রয়োজন'

  const defaultSubtitle = isPharmacy
    ? 'আপনার ফার্মেসি যুক্ত করে ডিজিটাল ওষুধ সেবা ও রোগীদের কাছে সরাসরি পৌঁছাতে একটি যাচাইকৃত অ্যাকাউন্টে লগইন থাকা আবশ্যক।'
    : isBlood
      ? 'জরুরি প্রয়োজনে মুমূর্ষু রোগীদের পাশে দাঁড়াতে এবং আপনার রক্তদানের তথ্য সহজে পরিচালনা করতে অনুগ্রহ করে অ্যাকাউন্টে লগইন করুন।'
      : isAmbulance
        ? 'আপনার অ্যাম্বুলেন্স সার্ভিস তালিকাভুক্ত করতে এবং ড্যাশবোর্ড থেকে তা পরিচালনা করতে অনুগ্রহ করে অ্যাকাউন্টে লগইন করুন বা নতুন অ্যাকাউন্ট তৈরি করুন।'
        : 'এই সেবাটি গ্রহণ বা পরিচালনা করতে আপনার অ্যাকাউন্টে লগইন করুন অথবা নতুন অ্যাকাউন্ট তৈরি করুন।'

  const handleLoginClick = () => {
    onHide()
    try {
      if (targetUrl) sessionStorage.setItem('post_login_return_url', targetUrl)
    } catch {}
    navigate('/login', { state: { from: targetUrl } })
  }

  const handleRegisterClick = () => {
    onHide()
    try {
      if (targetUrl) sessionStorage.setItem('post_login_return_url', targetUrl)
    } catch {}
    navigate('/register', { state: { from: targetUrl } })
  }

  return (
    <Modal
      show={show}
      onHide={onHide}
      centered
      backdrop="static"
      keyboard={true}
      className="auth-prompt-modal-root"
      dialogClassName="auth-prompt-modal-dialog"
      contentClassName="auth-prompt-modal-content"
    >
      <style>{`
        .modal.auth-prompt-modal-root {
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          padding-left: 16px !important;
          padding-right: 16px !important;
          padding-top: 16px !important;
          padding-bottom: 16px !important;
        }
        .modal.auth-prompt-modal-root .modal-dialog {
          width: 100% !important;
          max-width: 400px !important;
          margin-left: auto !important;
          margin-right: auto !important;
          margin-top: auto !important;
          margin-bottom: auto !important;
        }
        @media (max-width: 576px) {
          .modal.auth-prompt-modal-root {
            padding-left: 16px !important;
            padding-right: 16px !important;
          }
          .modal.auth-prompt-modal-root .modal-dialog {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 auto !important;
          }
          .auth-prompt-inner-card {
            padding: 26px 18px 22px !important;
          }
        }
        .auth-prompt-modal-content {
          width: 100% !important;
          border: none !important;
          border-radius: 24px !important;
          box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.25) !important;
          overflow: hidden;
          background: #FFFFFF;
          font-family: 'Hind Siliguri', sans-serif;
        }
        .auth-prompt-btn-primary {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          padding: 12px 20px;
          border-radius: 12px;
          font-size: 15px;
          font-weight: 700;
          color: #FFFFFF;
          background: ${themeColor};
          border: none;
          cursor: pointer;
          transition: all 0.2s ease;
          box-shadow: 0 4px 14px ${isPharmacy ? 'rgba(5, 150, 105, 0.28)' : isBlood ? 'rgba(225, 29, 72, 0.28)' : 'rgba(0, 184, 117, 0.28)'};
        }
        .auth-prompt-btn-primary:hover {
          opacity: 0.95;
          transform: translateY(-1.5px);
          box-shadow: 0 6px 18px ${isPharmacy ? 'rgba(5, 150, 105, 0.35)' : isBlood ? 'rgba(225, 29, 72, 0.35)' : 'rgba(0, 184, 117, 0.35)'};
        }
        .auth-prompt-btn-secondary {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          padding: 11px 20px;
          border-radius: 12px;
          font-size: 14.5px;
          font-weight: 700;
          color: #334155;
          background: #F8FAFC;
          border: 1.5px solid #E2E8F0;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .auth-prompt-btn-secondary:hover {
          background: #F1F5F9;
          border-color: #CBD5E1;
          color: #0F172A;
        }
      `}</style>

      <div className="auth-prompt-inner-card" style={{ position: 'relative', padding: '32px 28px 28px', textAlign: 'center' }}>
        {/* Close Button */}
        <button
          type="button"
          onClick={onHide}
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            width: 32,
            height: 32,
            borderRadius: '50%',
            background: '#F1F5F9',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#64748B',
            cursor: 'pointer',
            transition: 'all 0.18s ease'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = '#E2E8F0'; e.currentTarget.style.color = '#0F172A' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = '#F1F5F9'; e.currentTarget.style.color = '#64748B' }}
          title="বন্ধ করুন"
        >
          <IconX size={18} stroke={2.2} />
        </button>

        {/* Top Glow Icon Badge */}
        <div style={{
          width: 68,
          height: 68,
          borderRadius: 22,
          background: lightBg,
          border: `2px solid ${borderCol}`,
          color: themeColor,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 18,
          position: 'relative',
          boxShadow: `0 8px 20px ${lightBg}`
        }}>
          {isPharmacy ? (
            <IconBuildingStore size={34} stroke={1.8} />
          ) : isBlood ? (
            <IconHeart size={34} stroke={1.8} fill={themeColor} color={themeColor} />
          ) : isAmbulance ? (
            <IconAmbulance size={34} stroke={1.8} />
          ) : (
            <IconLock size={34} stroke={1.8} />
          )}
          
          <div style={{
            position: 'absolute',
            bottom: -4,
            right: -4,
            width: 22,
            height: 22,
            borderRadius: '50%',
            background: '#0F172A',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '2px solid #FFFFFF'
          }}>
            <IconLock size={12} stroke={2.5} />
          </div>
        </div>

        {/* Title & Subtitle */}
        <h3 style={{
          fontSize: 19,
          fontWeight: 800,
          color: '#0F172A',
          marginBottom: 8,
          lineHeight: 1.3
        }}>
          {title || defaultTitle}
        </h3>

        <p style={{
          fontSize: 13.5,
          color: '#64748B',
          lineHeight: 1.55,
          marginBottom: 20,
          padding: '0 8px'
        }}>
          {subtitle || defaultSubtitle}
        </p>

        {/* Trust Badges Row */}
        <div style={{
          background: '#F8FAFC',
          borderRadius: 14,
          padding: '12px 14px',
          marginBottom: 22,
          border: '1px solid #E2E8F0',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          textAlign: 'left'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: '#334155', fontWeight: 600 }}>
            <IconShieldCheck size={16} color={themeColor} stroke={2.2} />
            <span>নিরাপদ ও তাৎক্ষণিক অ্যাকাউন্ট অ্যাক্টিভেশন</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: '#334155', fontWeight: 600 }}>
            <IconCheck size={16} color={themeColor} stroke={2.5} />
            <span>প্রোফাইল থেকে তথ্য আপডেট ও সরাসরি কন্ট্রোল</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            type="button"
            className="auth-prompt-btn-primary"
            onClick={handleLoginClick}
          >
            <IconLogin size={18} stroke={2.2} />
            <span>লগইন করুন</span>
            <IconArrowRight size={16} stroke={2.5} />
          </button>

          <button
            type="button"
            className="auth-prompt-btn-secondary"
            onClick={handleRegisterClick}
          >
            <IconUserPlus size={17} stroke={2} />
            <span>নতুন অ্যাকাউন্ট তৈরি করুন</span>
          </button>
        </div>

        {/* Dismiss Link */}
        <div style={{ marginTop: 14 }}>
          <button
            type="button"
            onClick={onHide}
            style={{
              background: 'none',
              border: 'none',
              color: '#94A3B8',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              padding: '4px 8px'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.color = '#64748B' }}
            onMouseLeave={(e) => { e.currentTarget.style.color = '#94A3B8' }}
          >
            পরে করব
          </button>
        </div>
      </div>
    </Modal>
  )
}
