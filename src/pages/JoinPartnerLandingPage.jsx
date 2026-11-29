import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams, useParams, Link } from 'react-router-dom'
import { 
  Stethoscope, 
  Building2, 
  ShieldCheck, 
  ArrowRight, 
  Phone,
  Check,
  Sparkles,
  Headphones,
  CheckCircle2,
  Lock
} from 'lucide-react'
import axiosInstance from '../api/axiosInstance'

export default function JoinPartnerLandingPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const params = useParams()

  const rawRef = searchParams.get('ref') || params.agentCode || ''
  const cleanRef = rawRef.trim().toUpperCase()

  const [agentData, setAgentData] = useState(null)
  const [loadingAgent, setLoadingAgent] = useState(false)

  // 1. Persist referral code to localStorage and Cookie for 30 days
  useEffect(() => {
    if (cleanRef) {
      try {
        localStorage.setItem('doctorbooklet_agent_ref', cleanRef)
        localStorage.setItem('doctorbooklet_agent_ref_time', Date.now().toString())
        document.cookie = `agent_ref=${cleanRef}; path=/; max-age=2592000; SameSite=Lax`
      } catch (e) {
        console.warn('Could not store agent ref:', e)
      }

      // Fetch agent public info
      setLoadingAgent(true)
      axiosInstance.get(`/public/partner/${cleanRef}`)
        .then((res) => {
          if (res.data?.success && res.data?.data) {
            setAgentData(res.data.data)
          }
        })
        .catch((err) => {
          console.warn('Agent public lookup failed:', err)
        })
        .finally(() => setLoadingAgent(false))
    }
  }, [cleanRef])

  const handleSelectRole = (role) => {
    const targetUrl = role === 'hospital' 
      ? `/register/hospital${cleanRef ? `?ref=${cleanRef}` : ''}`
      : `/register/doctor${cleanRef ? `?ref=${cleanRef}` : ''}`
    navigate(targetUrl)
  }

  return (
    <div className="join-page-wrapper">
      <style>{`
        .join-page-wrapper {
          min-height: 100vh;
          background: radial-gradient(circle at 50% 12%, #E6FBF2 0%, #F0FDF4 35%, #F8FAFC 90%);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-start;
          position: relative;
          overflow-x: hidden;
          box-sizing: border-box;
          /* Desktop: ample spacing from fixed top navbar */
          padding-top: calc(var(--header-height, 104px) + 32px);
          padding-bottom: 50px;
        }

        /* ── Ambient Background Lighting ── */
        .join-ambient-glow-1 {
          position: absolute;
          top: 100px;
          left: -80px;
          width: 320px;
          height: 320px;
          border-radius: 50%;
          background: rgba(0, 184, 117, 0.16);
          filter: blur(80px);
          pointer-events: none;
        }
        .join-ambient-glow-2 {
          position: absolute;
          top: 260px;
          right: -80px;
          width: 280px;
          height: 280px;
          border-radius: 50%;
          background: rgba(2, 132, 199, 0.14);
          filter: blur(80px);
          pointer-events: none;
        }

        .join-main {
          max-width: 480px;
          width: 100%;
          margin: auto 0;
          padding: 0 16px;
          box-sizing: border-box;
          position: relative;
          z-index: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 18px;
        }

        /* ── Unified Frosted Portal Card ── */
        .join-portal-card {
          width: 100%;
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border-radius: 24px;
          border: 1.5px solid rgba(255, 255, 255, 0.95);
          box-shadow: 0 20px 48px -12px rgba(0, 184, 117, 0.16), 0 4px 18px rgba(15, 23, 42, 0.04);
          padding: 24px 22px 22px;
          display: flex;
          flex-direction: column;
          gap: 18px;
          position: relative;
          overflow: hidden;
          box-sizing: border-box;
        }
        .join-card-accent-bar {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 5px;
          background: linear-gradient(90deg, #00B875 0%, #059669 45%, #0284c7 100%);
        }

        /* ── Embedded Agent Profile Bar ── */
        .join-agent-box {
          background: linear-gradient(135deg, #F0FDF4 0%, #FFFFFF 65%, #F8FAFC 100%);
          border: 1.5px solid #A7F3D0;
          border-radius: 18px;
          padding: 12px 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          box-shadow: 0 2px 10px rgba(0, 184, 117, 0.06);
        }
        .join-agent-left {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
          flex: 1;
        }
        .join-agent-avatar-wrap {
          position: relative;
          flex-shrink: 0;
        }
        .join-agent-avatar {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: #ECFDF5;
          color: #00B875;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          font-weight: 900;
          border: 2.5px solid #00B875;
          box-shadow: 0 4px 10px rgba(0, 184, 117, 0.22);
        }
        .join-agent-verified-badge {
          position: absolute;
          bottom: -1px;
          right: -1px;
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: #00B875;
          border: 2px solid #FFFFFF;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .join-agent-meta {
          min-width: 0;
          flex: 1;
        }
        .join-agent-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 10px;
          font-weight: 800;
          color: #059669;
          background: #ECFDF5;
          border: 1px solid #A7F3D0;
          padding: 2px 8px;
          border-radius: 12px;
          margin-bottom: 3px;
          white-space: nowrap;
        }
        .join-agent-title {
          font-size: 15.5px;
          font-weight: 900;
          color: #0F172A;
          margin: 0;
          line-height: 1.25;
          word-break: break-word;
        }
        .join-agent-call-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #FFFFFF;
          border: 1.5px solid #00B875;
          color: #065F46;
          padding: 7px 14px;
          border-radius: 20px;
          text-decoration: none;
          font-size: 12px;
          font-weight: 800;
          white-space: nowrap;
          flex-shrink: 0;
          transition: all 0.2s ease;
          box-shadow: 0 2px 8px rgba(0, 184, 117, 0.14);
        }
        .join-agent-call-btn:hover {
          background: #00B875;
          color: #FFFFFF;
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 184, 117, 0.25);
        }

        /* ── Section Title ── */
        .join-heading-wrap {
          text-align: center;
          padding: 2px 0 0;
        }
        .join-heading {
          font-size: 19px;
          font-weight: 900;
          color: #0F172A;
          margin: 0 0 4px;
          letter-spacing: -0.02em;
        }
        .join-heading-sub {
          font-size: 12.5px;
          color: #64748B;
          margin: 0;
          line-height: 1.4;
        }

        /* ── Themed Role Cards ── */
        .join-roles-grid {
          display: flex;
          flex-direction: column;
          gap: 13px;
        }
        .join-role-card {
          border-radius: 18px;
          padding: 16px 16px;
          cursor: pointer;
          transition: all 0.22s cubic-bezier(0.4, 0, 0.2, 1);
          display: flex;
          align-items: center;
          gap: 14px;
          text-align: left;
          position: relative;
        }
        .join-role-card.doctor {
          background: linear-gradient(135deg, #FFFFFF 0%, #F0FDF4 100%);
          border: 1.5px solid #86EFAC;
          box-shadow: 0 4px 14px rgba(0, 184, 117, 0.08);
        }
        .join-role-card.doctor:hover {
          background: #DCFCE7;
          border-color: #00B875;
          transform: translateY(-2px);
          box-shadow: 0 10px 24px rgba(0, 184, 117, 0.18);
        }

        .join-role-card.hospital {
          background: linear-gradient(135deg, #FFFFFF 0%, #F0F9FF 100%);
          border: 1.5px solid #93C5FD;
          box-shadow: 0 4px 14px rgba(2, 132, 199, 0.08);
        }
        .join-role-card.hospital:hover {
          background: #E0F2FE;
          border-color: #0284c7;
          transform: translateY(-2px);
          box-shadow: 0 10px 24px rgba(2, 132, 199, 0.18);
        }

        .join-role-icon {
          width: 50px;
          height: 50px;
          border-radius: 15px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #FFFFFF;
          flex-shrink: 0;
        }
        .join-role-icon.doctor {
          background: linear-gradient(135deg, #00B875 0%, #059669 100%);
          box-shadow: 0 4px 14px rgba(0, 184, 117, 0.32);
        }
        .join-role-icon.hospital {
          background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
          box-shadow: 0 4px 14px rgba(2, 132, 199, 0.32);
        }

        .join-role-content {
          flex: 1;
          min-width: 0;
        }
        .join-role-title {
          font-size: 16px;
          font-weight: 900;
          color: #0F172A;
          margin: 0;
          line-height: 1.25;
        }
        .join-role-desc {
          font-size: 12px;
          color: #475569;
          margin: 3px 0 0;
          line-height: 1.35;
        }

        /* ── Modern Circular Action Arrows ── */
        .join-role-arrow {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          width: 34px;
          height: 34px;
          border-radius: 50%;
          color: #FFFFFF;
          transition: transform 0.2s ease;
        }
        .join-role-card.doctor .join-role-arrow {
          background: linear-gradient(135deg, #00B875 0%, #059669 100%);
          box-shadow: 0 2px 8px rgba(0, 184, 117, 0.35);
        }
        .join-role-card.hospital .join-role-arrow {
          background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
          box-shadow: 0 2px 8px rgba(2, 132, 199, 0.35);
        }
        .join-role-card:hover .join-role-arrow {
          transform: translateX(4px);
        }

        /* ── Polished Reassuring Trust Pill & Footer ── */
        .join-card-footer {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 14px;
          padding-top: 14px;
          border-top: 1px solid #F1F5F9;
        }

        .join-perks-row {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 8px;
          width: 100%;
        }
        .join-perk-pill {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 10.5px;
          font-weight: 700;
          color: #065F46;
          background: #ECFDF5;
          border: 1px solid #D1FAE5;
          padding: 3px 9px;
          border-radius: 20px;
        }

        .join-login-bar {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 12.5px;
          color: #64748B;
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          padding: 6px 16px;
          border-radius: 999px;
        }
        .join-login-link {
          color: #00B875;
          font-weight: 800;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 2px;
          transition: color 0.15s ease;
        }
        .join-login-link:hover {
          color: #059669;
          text-decoration: underline;
        }

        /* ── Elegant Bottom Support & Trust Strip ── */
        .join-bottom-anchor {
          width: 100%;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
        }
        .join-help-pill {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-size: 12px;
          color: #475569;
          background: rgba(255, 255, 255, 0.8);
          backdrop-filter: blur(8px);
          border: 1px solid rgba(226, 232, 240, 0.9);
          padding: 6px 16px;
          border-radius: 999px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
        }
        .join-help-tel {
          color: #00B875;
          font-weight: 800;
          text-decoration: none;
        }
        .join-help-tel:hover {
          text-decoration: underline;
        }
        .join-official-note {
          font-size: 11px;
          color: #94A3B8;
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }

        /* ── Responsive Viewports ── */
        @media screen and (max-width: 991px) {
          .join-page-wrapper {
            /* Account for mobile fixed topbar (~58px) + ample spacing */
            padding-top: calc(var(--header-height, 58px) + 18px) !important;
            /* Account for mobile FloatingBottomNav (~70px) + safe area + breathing room */
            padding-bottom: calc(92px + env(safe-area-inset-bottom, 20px)) !important;
            justify-content: flex-start !important;
          }
          .join-main {
            margin: 0 auto !important;
            gap: 14px !important;
          }
        }

        @media screen and (max-width: 640px) {
          .join-main {
            padding: 0 12px !important;
          }
          .join-portal-card {
            border-radius: 20px !important;
            padding: 18px 14px 16px !important;
            gap: 13px !important;
          }
          .join-agent-box {
            padding: 9px 12px !important;
            border-radius: 15px !important;
          }
          .join-agent-avatar {
            width: 42px !important;
            height: 42px !important;
            font-size: 17px !important;
          }
          .join-agent-title {
            font-size: 14px !important;
          }
          .join-heading {
            font-size: 16.5px !important;
          }
          .join-heading-sub {
            font-size: 11.5px !important;
          }
          .join-role-card {
            padding: 13px 13px !important;
            border-radius: 15px !important;
            gap: 12px !important;
          }
          .join-role-icon {
            width: 44px !important;
            height: 44px !important;
            border-radius: 12px !important;
          }
          .join-role-title {
            font-size: 15px !important;
          }
          .join-role-desc {
            font-size: 11px !important;
          }
          .join-role-arrow {
            width: 30px !important;
            height: 30px !important;
          }
          .join-card-footer {
            padding-top: 12px !important;
            gap: 10px !important;
          }
          .join-perks-row {
            gap: 6px !important;
          }
          .join-perk-pill {
            font-size: 9.5px !important;
            padding: 2.5px 7px !important;
          }
          .join-login-bar {
            width: 100%;
            justify-content: center;
            box-sizing: border-box;
            font-size: 11.5px !important;
            padding: 5px 12px !important;
          }
          .join-help-pill {
            font-size: 11px !important;
            padding: 5px 12px !important;
          }
          .join-official-note {
            font-size: 10px !important;
          }
        }
      `}</style>
      
      {/* ── Ambient Background Glows ── */}
      <div className="join-ambient-glow-1" />
      <div className="join-ambient-glow-2" />

      {/* ── Main Centered Container ── */}
      <main className="join-main">

        {/* ── Unified Portal Card ── */}
        <div className="join-portal-card">
          <div className="join-card-accent-bar" />

          {/* Embedded Agent Profile Bar */}
          <div className="join-agent-box">
            <div className="join-agent-left">
              <div className="join-agent-avatar-wrap">
                <div className="join-agent-avatar">
                  {agentData?.photo ? (
                    <img src={agentData.photo} alt={agentData.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <span>{agentData?.name ? agentData.name.charAt(0).toUpperCase() : (cleanRef ? 'A' : 'P')}</span>
                  )}
                </div>
                <div className="join-agent-verified-badge">
                  <Check size={9} strokeWidth={3.5} color="#FFFFFF" />
                </div>
              </div>

              <div className="join-agent-meta">
                <div className="join-agent-badge">
                  <ShieldCheck size={11} color="#059669" />
                  <span>ভেরিফাইড ফিল্ড পার্টনার</span>
                </div>
                <h1 className="join-agent-title">
                  {agentData?.name || (cleanRef ? 'ফিল্ড পার্টনার প্রতিনিধি' : 'ডক্টরবুকলেট পার্টনার')}
                </h1>
              </div>
            </div>

            {agentData?.phone && (
              <a
                href={`tel:${agentData.phone}`}
                className="join-agent-call-btn"
                title={`সরাসরি কল করুন: ${agentData.phone}`}
              >
                <Phone size={12} color="#00B875" />
                <span>কল</span>
              </a>
            )}
          </div>

          {/* Section Heading inside Unified Card */}
          <div className="join-heading-wrap">
            <h2 className="join-heading">
              যুক্ত হতে নির্বাচন করুন
            </h2>
            <p className="join-heading-sub">
              আপনার পেশাদার বা প্রাতিষ্ঠানিক প্রোফাইল অনুযায়ী যেকোনো একটি অপশন বেছে নিন
            </p>
          </div>

          {/* Connected Themed Role Cards */}
          <div className="join-roles-grid">
            
            {/* Card 1: Doctor (Themed Mint BG) */}
            <div 
              onClick={() => handleSelectRole('doctor')}
              className="join-role-card doctor"
            >
              <div className="join-role-icon doctor">
                <Stethoscope size={24} />
              </div>
              <div className="join-role-content">
                <h3 className="join-role-title">চিকিৎসক (Doctor)</h3>
                <p className="join-role-desc">চেম্বার ও রোগী সিরিয়াল ম্যানেজমেন্ট</p>
              </div>
              <div className="join-role-arrow">
                <ArrowRight size={16} strokeWidth={2.5} />
              </div>
            </div>

            {/* Card 2: Hospital (Themed Sky Blue BG) */}
            <div 
              onClick={() => handleSelectRole('hospital')}
              className="join-role-card hospital"
            >
              <div className="join-role-icon hospital">
                <Building2 size={24} />
              </div>
              <div className="join-role-content">
                <h3 className="join-role-title">হাসপাতাল ও ক্লিনিক</h3>
                <p className="join-role-desc">বেড, কেবিন ও বিশেষজ্ঞ ডাক্তার তালিকা</p>
              </div>
              <div className="join-role-arrow">
                <ArrowRight size={16} strokeWidth={2.5} />
              </div>
            </div>

          </div>

          {/* Reassuring Trust Badges & Login Footer */}
          <div className="join-card-footer">
            <div className="join-perks-row">
              <span className="join-perk-pill">
                <CheckCircle2 size={11} color="#059669" />
                ১০০% ভেরিফাইড
              </span>
              <span className="join-perk-pill">
                <Sparkles size={11} color="#059669" />
                ইনস্ট্যান্ট সেটআপ
              </span>
              <span className="join-perk-pill">
                <Lock size={11} color="#059669" />
                সম্পূর্ণ সুরক্ষিত
              </span>
            </div>

            <div className="join-login-bar">
              <span>ইতিমধ্যে অ্যাকাউন্ট আছে?</span>
              <Link to="/login" className="join-login-link">
                লগইন করুন →
              </Link>
            </div>
          </div>

        </div>

        {/* ── Balanced Bottom Support & Guarantee Anchor ── */}
        <div className="join-bottom-anchor">
          <div className="join-help-pill">
            <Headphones size={13} color="#00B875" />
            <span>যেকোনো প্রয়োজনে সরাসরি সহায়তা: <a href="tel:09613868438" className="join-help-tel">09613-868438</a></span>
          </div>
          <div className="join-official-note">
            <ShieldCheck size={12} color="#94A3B8" />
            <span>Doctor Booklet Partner Network • অফিসিয়াল অনবোর্ডিং গেটওয়ে</span>
          </div>
        </div>

      </main>
    </div>
  )
}
