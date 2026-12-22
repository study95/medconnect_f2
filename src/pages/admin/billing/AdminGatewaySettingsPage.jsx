import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getAdminGateways,
  toggleAdminGateway,
  setAdminGatewaySandbox,
  updateAdminGatewayMerchant,
  updateAdminGatewayCredentials,
  clearAdminGatewayCredentials,
  getBillingSettings,
  updateBillingSettings,
} from '../../../api/billingAdminApi'
import AdminBillingTabs from '../../../components/admin/AdminBillingTabs'
import {
  Shield,
  Zap,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Lock,
  Unlock,
  Smartphone,
  Globe,
  Key,
  Trash2,
  Save,
  ToggleLeft,
  ToggleRight,
  Settings,
  Building2,
  Copy,
  Check,
} from 'lucide-react'
import '../../../styles/admin-billing.css'

// ── Gateway metadata (labels, icons, credential field definitions) ────────────
const GATEWAY_META = {
  bkash_checkout: {
    label: 'bKash',
    labelBn: 'বিকাশ',
    color: '#E2136E',
    bgColor: 'rgba(226,19,110,0.08)',
    borderColor: 'rgba(226,19,110,0.25)',
    description: 'bKash Tokenized Checkout API v1.2.0-beta — মোবাইল পেমেন্ট গেটওয়ে',
    credentialFields: [
      { key: 'app_key',    label: 'App Key',    placeholder: 'bKash App Key',    type: 'text' },
      { key: 'app_secret', label: 'App Secret', placeholder: 'bKash App Secret', type: 'password' },
      { key: 'username',   label: 'Username',   placeholder: 'bKash API Username', type: 'text' },
      { key: 'password',   label: 'Password',   placeholder: 'bKash API Password', type: 'password' },
    ],
  },
  nagad_pg: {
    label: 'Nagad',
    labelBn: 'নগদ',
    color: '#F05A28',
    bgColor: 'rgba(240,90,40,0.08)',
    borderColor: 'rgba(240,90,40,0.25)',
    description: 'Nagad Payment Gateway API — মোবাইল ফিন্যান্সিয়াল সার্ভিস',
    credentialFields: [
      { key: 'merchant_id',         label: 'Merchant ID',         placeholder: 'Nagad Merchant ID',          type: 'text' },
      { key: 'merchant_public_key', label: 'Merchant Public Key', placeholder: 'RSA Public Key (Base64)',     type: 'textarea' },
      { key: 'merchant_private_key',label: 'Merchant Private Key',placeholder: 'RSA Private Key (Base64)',   type: 'textarea' },
      { key: 'nagad_public_key',    label: 'Nagad Public Key',    placeholder: 'Nagad RSA Public Key (Base64)', type: 'textarea' },
    ],
  },
  manual_offline: {
    label: 'Manual Transfer',
    labelBn: 'ম্যানুয়াল ট্রান্সফার',
    color: '#3B82F6',
    bgColor: 'rgba(59,130,246,0.08)',
    borderColor: 'rgba(59,130,246,0.25)',
    description: 'ব্যাংক/মোবাইল ট্রান্সফার — স্লিপ আপলোড ও অ্যাডমিন অনুমোদন',
    credentialFields: [], // No API credentials needed
  },
  sslcommerz: {
    label: 'SSLCommerz',
    labelBn: 'এসএসএল কমার্জ',
    color: '#00A651',
    bgColor: 'rgba(0,166,81,0.08)',
    borderColor: 'rgba(0,166,81,0.25)',
    description: 'SSLCommerz Payment Gateway — কার্ড ও MFS পেমেন্ট',
    credentialFields: [
      { key: 'store_id',       label: 'Store ID',       placeholder: 'SSLCommerz Store ID',       type: 'text' },
      { key: 'store_password', label: 'Store Password', placeholder: 'SSLCommerz Store Password', type: 'password' },
    ],
  },
}

// ── Single Gateway Card ───────────────────────────────────────────────────────
function GatewayCard({ gateway, onRefresh }) {
  const key = gateway.gateway_key
  const meta = GATEWAY_META[key] || {
    label: gateway.display_name,
    labelBn: gateway.display_name,
    color: '#64748b',
    bgColor: 'rgba(100,116,139,0.08)',
    borderColor: 'rgba(100,116,139,0.25)',
    description: '',
    credentialFields: [],
  }

  const qc = useQueryClient()
  const [expanded, setExpanded] = useState(false)
  const [tab, setTab] = useState('merchant') // 'merchant' | 'credentials'
  const [showSuccess, setShowSuccess] = useState(null)
  const [showError, setShowError] = useState(null)
  const [showCredFields, setShowCredFields] = useState({})

  // Merchant form state
  const [merchantForm, setMerchantForm] = useState({
    merchant_number: gateway.merchant_number || '',
    merchant_account_name: gateway.merchant_account_name || '',
    checkout_instructions: gateway.checkout_instructions || '',
    display_name: gateway.display_name || meta.label,
  })

  // Credential form state
  const [credForm, setCredForm] = useState(
    Object.fromEntries(meta.credentialFields.map(f => [f.key, '']))
  )

  const flash = (type, msg) => {
    if (type === 'success') { setShowSuccess(msg); setShowError(null); setTimeout(() => setShowSuccess(null), 4000) }
    else { setShowError(msg); setShowSuccess(null); setTimeout(() => setShowError(null), 6000) }
  }

  // Toggle enable/disable
  const toggleMut = useMutation({
    mutationFn: (enabled) => toggleAdminGateway(key, enabled),
    onSuccess: () => { qc.invalidateQueries(['admin', 'billing', 'gateways']); flash('success', `${meta.label} ${gateway.is_enabled ? 'নিষ্ক্রিয়' : 'সক্রিয়'} করা হয়েছে`) },
    onError: (e) => flash('error', e?.response?.data?.message || 'পরিবর্তন সংরক্ষণ হয়নি'),
  })

  // Toggle sandbox
  const sandboxMut = useMutation({
    mutationFn: (sandbox) => setAdminGatewaySandbox(key, sandbox),
    onSuccess: () => { qc.invalidateQueries(['admin', 'billing', 'gateways']); flash('success', `${meta.label} ${gateway.is_sandbox ? 'Production' : 'Sandbox'} মোডে পরিবর্তিত হয়েছে`) },
    onError: (e) => flash('error', e?.response?.data?.message || 'মোড পরিবর্তন হয়নি'),
  })

  // Update merchant info
  const merchantMut = useMutation({
    mutationFn: (data) => updateAdminGatewayMerchant(key, data),
    onSuccess: () => { qc.invalidateQueries(['admin', 'billing', 'gateways']); flash('success', 'মার্চেন্ট তথ্য সংরক্ষিত হয়েছে') },
    onError: (e) => flash('error', e?.response?.data?.message || 'মার্চেন্ট তথ্য সংরক্ষণ হয়নি'),
  })

  // Update credentials
  const credMut = useMutation({
    mutationFn: (creds) => updateAdminGatewayCredentials(key, creds),
    onSuccess: () => {
      qc.invalidateQueries(['admin', 'billing', 'gateways'])
      setCredForm(Object.fromEntries(meta.credentialFields.map(f => [f.key, ''])))
      flash('success', 'API Credentials সুরক্ষিতভাবে সংরক্ষিত হয়েছে। Gateway এখন কনফিগার্ড।')
    },
    onError: (e) => flash('error', e?.response?.data?.message || e?.response?.data?.errors?.credentials?.[0] || 'Credentials সংরক্ষণ হয়নি'),
  })

  // Clear credentials
  const clearMut = useMutation({
    mutationFn: () => clearAdminGatewayCredentials(key),
    onSuccess: () => { qc.invalidateQueries(['admin', 'billing', 'gateways']); flash('success', 'Credentials মুছে ফেলা হয়েছে এবং Gateway নিষ্ক্রিয় করা হয়েছে') },
    onError: (e) => flash('error', e?.response?.data?.message || 'Credentials মুছতে পারা যায়নি'),
  })

  const isBusy = toggleMut.isPending || sandboxMut.isPending || merchantMut.isPending || credMut.isPending || clearMut.isPending

  return (
    <div
      className="ab-gw-card"
      style={{
        border: `1.5px solid ${gateway.is_enabled ? meta.borderColor : 'var(--ab-border)'}`,
        borderRadius: '16px',
        background: 'var(--ab-card)',
        overflow: 'hidden',
        transition: 'box-shadow 0.2s',
      }}
    >
      {/* ── Card Header ─────────────────────────────────── */}
      <div
        className="ab-gw-card-head"
        style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: '14px', background: gateway.is_enabled ? meta.bgColor : 'transparent' }}
      >
        
        {/* Color dot */}
        <div className="ab-gw-dot" style={{ width: '10px', height: '10px', borderRadius: '50%', background: meta.color, flexShrink: 0 }} />

        {/* Gateway name */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="ab-gw-badges-row" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span className="ab-gw-name" style={{ fontWeight: 800, fontSize: '15px', color: 'var(--ab-text)' }}>{meta.label}</span>
            <span style={{ fontSize: '12px', color: 'var(--ab-text-muted)', fontWeight: 500 }}>{meta.labelBn}</span>
            {gateway.is_enabled ? (
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#00b875', background: 'rgba(0,184,117,0.12)', padding: '2px 8px', borderRadius: '20px' }}>সক্রিয়</span>
            ) : (
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', background: 'rgba(148,163,184,0.12)', padding: '2px 8px', borderRadius: '20px' }}>নিষ্ক্রিয়</span>
            )}
            {gateway.is_sandbox && gateway.is_enabled && (
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#f59e0b', background: 'rgba(245,158,11,0.12)', padding: '2px 8px', borderRadius: '20px' }}>Sandbox</span>
            )}
            {!gateway.is_sandbox && gateway.is_enabled && (
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#ef4444', background: 'rgba(239,68,68,0.12)', padding: '2px 8px', borderRadius: '20px' }}>🔴 Production</span>
            )}
            {meta.credentialFields.length > 0 && (
              gateway.is_configured
                ? <span style={{ fontSize: '11px', color: '#00b875' }}>✓ কনফিগার্ড</span>
                : <span style={{ fontSize: '11px', color: '#f59e0b' }}>⚠ Credentials দেওয়া হয়নি</span>
            )}
          </div>
          <p className="ab-gw-desc" style={{ fontSize: '12px', color: 'var(--ab-text-muted)', margin: '2px 0 0 0' }}>{meta.description}</p>
        </div>

        {/* Controls */}
        <div className="ab-gw-card-ctrls" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          {/* Enable/Disable toggle */}
          <button
            type="button"
            onClick={() => toggleMut.mutate(!gateway.is_enabled)}
            disabled={isBusy}
            title={gateway.is_enabled ? 'নিষ্ক্রিয় করুন' : 'সক্রিয় করুন'}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: gateway.is_enabled ? '#00b875' : '#94a3b8', display: 'flex', alignItems: 'center', padding: '4px' }}
          >
            {gateway.is_enabled ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
          </button>

          {/* Expand / collapse */}
          <button
            type="button"
            onClick={() => setExpanded(v => !v)}
            className="ab-gw-expand-btn"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ab-text-muted)', display: 'flex', alignItems: 'center', padding: '4px' }}
            title="কনফিগার করুন"
          >
            {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
        </div>
      </div>

      {/* ── Flash messages ─────────────────────────────── */}
      {(showSuccess || showError) && (
        <div className="ab-gw-flash" style={{ padding: '8px 20px' }}>
          {showSuccess && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#00b875', fontSize: '13px', fontWeight: 600 }}>
              <CheckCircle2 size={15} style={{ flexShrink: 0 }} /> <span>{showSuccess}</span>
            </div>
          )}
          {showError && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ef4444', fontSize: '13px', fontWeight: 600 }}>
              <AlertTriangle size={15} style={{ flexShrink: 0 }} /> <span>{showError}</span>
            </div>
          )}
        </div>
      )}

      {/* ── Expandable config panel ─────────────────────── */}
      {expanded && (
        <div className="ab-gw-panel" style={{ borderTop: '1px solid var(--ab-border)', padding: '20px' }}>
          
          {/* ── Sandbox/Production toggle ─── */}
          {meta.credentialFields.length > 0 && (
            <div
              className="ab-gw-sandbox-box"
              style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', padding: '12px 16px', background: gateway.is_sandbox ? 'rgba(245,158,11,0.08)' : 'rgba(239,68,68,0.08)', borderRadius: '10px', border: `1px solid ${gateway.is_sandbox ? 'rgba(245,158,11,0.3)' : 'rgba(239,68,68,0.3)'}` }}
            >
              <div className="ab-gw-sandbox-info" style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', flex: 1 }}>
                <Shield size={16} color={gateway.is_sandbox ? '#f59e0b' : '#ef4444'} style={{ flexShrink: 0, marginTop: '2px' }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--ab-text)' }}>
                    {gateway.is_sandbox ? '⚡ Sandbox Mode (টেস্ট)' : '🔴 Production Mode (লাইভ)'}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--ab-text-muted)' }}>
                    {gateway.is_sandbox
                      ? 'এখন টেস্ট মোডে আছে — কোনো বাস্তব টাকা কাটবে না'
                      : 'Production মোডে আছে — বাস্তব টাকা লেনদেন হবে'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => sandboxMut.mutate(!gateway.is_sandbox)}
                disabled={isBusy}
                className="ab-gw-sandbox-btn"
                style={{
                  padding: '6px 14px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '12px',
                  background: gateway.is_sandbox ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)',
                  color: gateway.is_sandbox ? '#ef4444' : '#f59e0b',
                  flexShrink: 0,
                }}
              >
                {gateway.is_sandbox ? 'Production-এ Switch করুন' : 'Sandbox-এ ফিরুন'}
              </button>
            </div>
          )}

          {/* ── Tab buttons ─── */}
          <div
            className={`ab-gw-inner-tabs ${meta.credentialFields.length > 0 ? 'has-two' : 'has-one'}`}
            style={{ display: 'flex', gap: '6px', marginBottom: '18px' }}
          >
            <button
              type="button"
              onClick={() => setTab('merchant')}
              className="ab-gw-inner-tab"
              style={{
                padding: '7px 14px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '12.5px',
                background: tab === 'merchant' ? meta.color : 'var(--ab-card-header)',
                color: tab === 'merchant' ? '#fff' : 'var(--ab-text-muted)',
              }}
            >
              <Smartphone size={13} style={{ marginRight: '5px', verticalAlign: 'middle' }} />
              মার্চেন্ট তথ্য
            </button>
            {meta.credentialFields.length > 0 && (
              <button
                type="button"
                onClick={() => setTab('credentials')}
                className="ab-gw-inner-tab"
                style={{
                  padding: '7px 14px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '12.5px',
                  background: tab === 'credentials' ? meta.color : 'var(--ab-card-header)',
                  color: tab === 'credentials' ? '#fff' : 'var(--ab-text-muted)',
                }}
              >
                <Key size={13} style={{ marginRight: '5px', verticalAlign: 'middle' }} />
                API Credentials
              </button>
            )}
          </div>

          {/* ── Merchant Info Tab ─── */}
          {tab === 'merchant' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="ab-form-row">
                <div className="ab-form-group">
                  <label className="ab-form-label">Display Name</label>
                  <input className="ab-form-input" value={merchantForm.display_name} onChange={e => setMerchantForm(f => ({ ...f, display_name: e.target.value }))} />
                </div>
                <div className="ab-form-group">
                  <label className="ab-form-label">Merchant Number (যা user-কে দেখাবে)</label>
                  <input className="ab-form-input" value={merchantForm.merchant_number} onChange={e => setMerchantForm(f => ({ ...f, merchant_number: e.target.value }))} placeholder="01XXXXXXXXX" />
                </div>
              </div>
              <div className="ab-form-group">
                <label className="ab-form-label">Account Holder Name</label>
                <input className="ab-form-input" value={merchantForm.merchant_account_name} onChange={e => setMerchantForm(f => ({ ...f, merchant_account_name: e.target.value }))} placeholder="DoctorBooklet Health Technologies Ltd." />
              </div>
              <div className="ab-form-group">
                <label className="ab-form-label">Checkout Instructions (user-কে দেখানো হবে)</label>
                <textarea className="ab-form-textarea" rows={3} value={merchantForm.checkout_instructions} onChange={e => setMerchantForm(f => ({ ...f, checkout_instructions: e.target.value }))} placeholder={`এই নম্বরে পেমেন্ট পাঠান এবং Transaction ID জমা দিন`} />
              </div>
              <div className="ab-gw-save-row" style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => merchantMut.mutate(merchantForm)}
                  disabled={isBusy}
                  className="ab-btn-primary ab-gw-save-btn"
                  style={{ fontSize: '13px', padding: '8px 20px' }}
                >
                  {merchantMut.isPending ? <><RefreshCw size={14} className="animate-spin" /> সংরক্ষণ হচ্ছে...</> : <><Save size={14} /> তথ্য সংরক্ষণ করুন</>}
                </button>
              </div>
            </div>
          )}

          {/* ── Credentials Tab ─── */}
          {tab === 'credentials' && meta.credentialFields.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ padding: '12px 16px', background: 'rgba(99,91,255,0.08)', borderRadius: '10px', border: '1px solid rgba(99,91,255,0.2)', fontSize: '12.5px', color: 'var(--ab-text-muted)', lineHeight: 1.45 }}>
                <Lock size={13} style={{ marginRight: '6px', verticalAlign: 'middle', color: '#635BFF' }} />
                <strong>Write-only:</strong> Credentials একবার সংরক্ষণ করলে আর দেখা যাবে না — শুধু "কনফিগার্ড" দেখাবে। পরিবর্তন করতে নতুন করে সব field পূরণ করুন।
              </div>

              {gateway.is_configured && (
                <div
                  className="ab-gw-configured-bar"
                  style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 16px', background: 'rgba(0,184,117,0.08)', borderRadius: '10px', border: '1px solid rgba(0,184,117,0.2)' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
                    <CheckCircle2 size={15} color="#00b875" style={{ flexShrink: 0 }} />
                    <span style={{ fontSize: '13px', color: '#00b875', fontWeight: 600 }}>এই gateway-এর credentials সংরক্ষিত আছে এবং কনফিগার্ড।</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => { if (window.confirm('নিশ্চিত? Credentials মুছলে Gateway নিষ্ক্রিয় হয়ে যাবে।')) clearMut.mutate() }}
                    disabled={isBusy}
                    className="ab-gw-clear-btn"
                    style={{ marginLeft: 'auto', padding: '5px 12px', borderRadius: '7px', border: 'none', cursor: 'pointer', background: 'rgba(239,68,68,0.12)', color: '#ef4444', fontWeight: 700, fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}
                  >
                    <Trash2 size={12} /> মুছুন
                  </button>
                </div>
              )}

              {meta.credentialFields.map(field => (
                <div key={field.key} className="ab-form-group">
                  <label className="ab-form-label">{field.label}</label>
                  <div style={{ position: 'relative' }}>
                    {field.type === 'textarea' ? (
                      <textarea
                        className="ab-form-textarea"
                        rows={3}
                        value={credForm[field.key] || ''}
                        onChange={e => setCredForm(f => ({ ...f, [field.key]: e.target.value }))}
                        placeholder={field.placeholder}
                        style={{ fontFamily: 'monospace', fontSize: '12px' }}
                      />
                    ) : (
                      <input
                        className="ab-form-input"
                        type={field.type === 'password' && !showCredFields[field.key] ? 'password' : 'text'}
                        value={credForm[field.key] || ''}
                        onChange={e => setCredForm(f => ({ ...f, [field.key]: e.target.value }))}
                        placeholder={field.placeholder}
                        style={{ fontFamily: 'monospace', paddingRight: field.type === 'password' ? '40px' : undefined }}
                      />
                    )}
                    {field.type === 'password' && (
                      <button
                        type="button"
                        onClick={() => setShowCredFields(f => ({ ...f, [field.key]: !f[field.key] }))}
                        style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ab-text-muted)' }}
                      >
                        {showCredFields[field.key] ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <div className="ab-gw-save-row" style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                <button
                  type="button"
                  onClick={() => {
                    const filled = Object.fromEntries(
                      Object.entries(credForm).filter(([, v]) => v && v.trim())
                    )
                    credMut.mutate(filled)
                  }}
                  disabled={isBusy}
                  className="ab-btn-primary ab-gw-save-btn"
                  style={{ fontSize: '13px', padding: '8px 20px', background: meta.color }}
                >
                  {credMut.isPending ? <><RefreshCw size={14} className="animate-spin" /> সংরক্ষণ হচ্ছে...</> : <><Lock size={14} /> Credentials সুরক্ষিতভাবে সংরক্ষণ করুন</>}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AdminGatewaySettingsPage() {
  const queryClient = useQueryClient()
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin', 'billing', 'gateways'],
    queryFn: getAdminGateways,
    select: (res) => res?.data || [],
    staleTime: 30_000,
  })

  const { data: settingsRes, refetch: refetchSettings } = useQuery({
    queryKey: ['admin', 'billing', 'settings'],
    queryFn: getBillingSettings,
  })

  const masterOnlineMut = useMutation({
    mutationFn: (enabled) => updateBillingSettings({ online_payment_enabled: enabled }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'settings'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'gateways'] })
      refetchSettings()
      refetch()
    },
  })

  const isOnlineMasterEnabled = settingsRes?.data?.online_payment_enabled !== false

  const gateways = Array.isArray(data) ? data : []
  const manualGateway = gateways.find(gw => gw.gateway_key === 'manual_offline')
  const onlineGateways = gateways.filter(gw => gw.gateway_key !== 'manual_offline')

  const [copiedHook, setCopiedHook] = useState(null)

  const handleCopyWebhook = (key, url) => {
    navigator.clipboard?.writeText(url).catch(() => {})
    setCopiedHook(key)
    setTimeout(() => setCopiedHook(prev => (prev === key ? null : prev)), 2000)
  }

  const manualToggleMut = useMutation({
    mutationFn: (enabled) => toggleAdminGateway('manual_offline', enabled),
    onSuccess: () => refetch(),
  })

  return (
    <div className="ab-container ab-gw-page">
      {/* Header */}
      <div className="ab-header ab-gw-header">
        <div className="ab-gw-header-text">
          <h1 className="ab-title ab-gw-title">
            পেমেন্ট গেটওয়ে কন্ট্রোল প্যানেল
            <span className="ab-title-badge">Admin Only</span>
          </h1>
          <p className="ab-subtitle ab-gw-subtitle">
            bKash, Nagad ও অন্যান্য গেটওয়ে সক্রিয়/নিষ্ক্রিয় করুন, API credentials সুরক্ষিতভাবে সংরক্ষণ করুন এবং Sandbox/Production মোড নিয়ন্ত্রণ করুন।
          </p>
        </div>
        <div className="ab-header-actions ab-gw-header-actions">
          <button onClick={() => { refetchSettings(); refetch(); }} className="ab-btn-refresh" title="রিলোড করুন" aria-label="Reload gateways">
            <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      <AdminBillingTabs />

      {/* Security notice */}
      <div className="ab-gw-security-note" style={{ padding: '14px 18px', borderRadius: '12px', background: 'rgba(99,91,255,0.07)', border: '1px solid rgba(99,91,255,0.2)', marginBottom: '20px', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
        <Shield size={18} color="#635BFF" style={{ flexShrink: 0, marginTop: '1px' }} />
        <div>
          <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--ab-text)', marginBottom: '3px' }}>API Credentials সুরক্ষিত</div>
          <div style={{ fontSize: '12.5px', color: 'var(--ab-text-muted)', lineHeight: 1.45 }}>
            সব credentials AES-256 encryption দিয়ে database-এ সংরক্ষিত হয়। একবার সেভ করলে আর দেখা যাবে না (write-only)। প্রতিটি gateway default-এ Sandbox মোডে থাকে — production-এ switch করতে আলাদাভাবে toggle করতে হবে।
          </div>
        </div>
      </div>

      {/* ── Top Master Control Cards (2 Columns Grid) ── */}
      <div
        className="ab-gw-master-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '16px',
          marginBottom: '24px'
        }}
      >
        {/* Card 1: Master Online Payment Control */}
        <div
          className="ab-gw-master-card"
          style={{
            padding: '18px 20px',
            borderRadius: '16px',
            background: isOnlineMasterEnabled ? 'rgba(0,184,117,0.06)' : 'rgba(239,68,68,0.06)',
            border: `1px solid ${isOnlineMasterEnabled ? 'rgba(0,184,117,0.25)' : 'rgba(239,68,68,0.25)'}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '14px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              className="ab-gw-master-icon"
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: isOnlineMasterEnabled ? 'rgba(0,184,117,0.15)' : 'rgba(239,68,68,0.15)',
                color: isOnlineMasterEnabled ? '#00B875' : '#ef4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Zap size={22} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="ab-gw-master-title" style={{ fontWeight: 800, fontSize: '15px', color: 'var(--ab-text)' }}>
                অনলাইন পেমেন্ট মাস্টার কন্ট্রোল
              </div>
              <div className="ab-gw-master-sub" style={{ fontSize: '12px', color: 'var(--ab-text-muted)', marginTop: '2px' }}>
                bKash, Nagad ও SSLCommerz মাস্টার সুইচ
              </div>
            </div>
          </div>

          <div className="ab-gw-master-foot" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', paddingTop: '12px', borderTop: '1px solid rgba(0,0,0,0.06)' }}>
            <span
              className="ab-gw-master-pill"
              style={{
                fontSize: '12px',
                padding: '3px 10px',
                borderRadius: '6px',
                fontWeight: 700,
                background: isOnlineMasterEnabled ? 'rgba(0,184,117,0.15)' : 'rgba(239,68,68,0.15)',
                color: isOnlineMasterEnabled ? '#00B875' : '#ef4444'
              }}
            >
              {isOnlineMasterEnabled ? '⚡ মাস্টার অনলাইন সক্রিয় (ON)' : '🔴 মাস্টার অনলাইন বন্ধ (OFF)'}
            </span>

            <button
              type="button"
              onClick={() => masterOnlineMut.mutate(!isOnlineMasterEnabled)}
              disabled={masterOnlineMut.isPending}
              className="ab-gw-master-btn"
              style={{
                padding: '7px 16px',
                borderRadius: '10px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 800,
                fontSize: '12.5px',
                background: isOnlineMasterEnabled ? '#ef4444' : '#00B875',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
                flexShrink: 0,
                whiteSpace: 'nowrap',
              }}
            >
              {isOnlineMasterEnabled ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
              <span>{isOnlineMasterEnabled ? 'OFF করুন' : 'ON করুন'}</span>
            </button>
          </div>
        </div>

        {/* Card 2: Manual Transfer Gateway Control */}
        {manualGateway && (
          <div
            className="ab-gw-master-card"
            style={{
              padding: '18px 20px',
              borderRadius: '16px',
              background: manualGateway.is_enabled ? 'rgba(59,130,246,0.06)' : 'rgba(100,116,139,0.06)',
              border: `1px solid ${manualGateway.is_enabled ? 'rgba(59,130,246,0.25)' : 'rgba(100,116,139,0.25)'}`,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '14px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                className="ab-gw-master-icon"
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  background: manualGateway.is_enabled ? 'rgba(59,130,246,0.15)' : 'rgba(100,116,139,0.15)',
                  color: manualGateway.is_enabled ? '#3B82F6' : '#64748b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <Building2 size={22} />
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="ab-gw-master-title" style={{ fontWeight: 800, fontSize: '15px', color: 'var(--ab-text)' }}>
                  ম্যানুয়াল ট্রান্সফার কন্ট্রোল (Bank & Slips)
                </div>
                <div className="ab-gw-master-sub" style={{ fontSize: '12px', color: 'var(--ab-text-muted)', marginTop: '2px' }}>
                  ব্যাংক জমা, ম্যানুয়াল বিকাশ/নগদ ও স্লিপ ভেরিফিকেশন
                </div>
              </div>
            </div>

            <div className="ab-gw-master-foot" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', paddingTop: '12px', borderTop: '1px solid rgba(0,0,0,0.06)' }}>
              <span
                className="ab-gw-master-pill"
                style={{
                  fontSize: '12px',
                  padding: '3px 10px',
                  borderRadius: '6px',
                  fontWeight: 700,
                  background: manualGateway.is_enabled ? 'rgba(59,130,246,0.15)' : 'rgba(100,116,139,0.15)',
                  color: manualGateway.is_enabled ? '#3B82F6' : '#64748b'
                }}
              >
                {manualGateway.is_enabled ? '📋 ম্যানুয়াল ডিপোজিট সক্রিয় (ON)' : '⚪ ম্যানুয়াল ডিপোজিট বন্ধ (OFF)'}
              </span>

              <button
                type="button"
                onClick={() => manualToggleMut.mutate(!manualGateway.is_enabled)}
                disabled={manualToggleMut.isPending}
                className="ab-gw-master-btn"
                style={{
                  padding: '7px 16px',
                  borderRadius: '10px',
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 800,
                  fontSize: '12.5px',
                  background: manualGateway.is_enabled ? '#ef4444' : '#3B82F6',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                }}
              >
                {manualGateway.is_enabled ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                <span>{manualGateway.is_enabled ? 'OFF করুন' : 'ON করুন'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Online Gateway Sub-List (bKash, Nagad, SSLCommerz) ── */}
      <div className="ab-gw-section" style={{ marginTop: '16px' }}>
        <h3 className="ab-gw-section-title" style={{ fontWeight: 800, fontSize: '14.5px', marginBottom: '14px', color: 'var(--ab-text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Zap size={16} style={{ color: '#00B875', flexShrink: 0 }} />
          <span>ইনস্ট্যান্ট অনলাইন গেটওয়ে চ্যানেল কনফিগারেশন:</span>
        </h3>

        {isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[1, 2, 3].map(i => (
              <div key={i} style={{ height: '72px', background: 'var(--ab-card)', border: '1px solid var(--ab-border)', borderRadius: '16px' }} className="ab-skeleton" />
            ))}
          </div>
        ) : error ? (
          <div className="ab-error-state">
            <AlertTriangle size={20} />
            <span>Gateway তথ্য লোড হয়নি: {error?.message || 'অজানা ত্রুটি'}</span>
            <button onClick={() => refetch()} className="ab-btn-secondary">পুনরায় চেষ্টা করুন</button>
          </div>
        ) : !isOnlineMasterEnabled ? (
          <div style={{
            padding: '28px 18px',
            borderRadius: '16px',
            background: 'rgba(239, 68, 68, 0.04)',
            border: '1px dashed rgba(239, 68, 68, 0.25)',
            textAlign: 'center',
            color: 'var(--ab-text-muted)'
          }}>
            <Lock size={30} style={{ opacity: 0.5, marginBottom: '8px', color: '#ef4444' }} />
            <div style={{ fontWeight: 800, fontSize: '15px', color: 'var(--ab-text)' }}>
              অনলাইন পেমেন্ট মাস্টার কন্ট্রোল বন্ধ রাখা হয়েছে
            </div>
            <div style={{ fontSize: '12.5px', marginTop: '4px', color: 'var(--ab-text-muted)' }}>
              নিচের অনলাইন গেটওয়েসমূহ (bKash, Nagad, SSLCommerz) কনফিগার বা টগল করতে উপরের "Master Online ON" বাটনে ক্লিক করুন।
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {onlineGateways.map(gw => (
              <GatewayCard key={gw.gateway_key} gateway={gw} onRefresh={refetch} />
            ))}
            {onlineGateways.length === 0 && (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--ab-text-muted)' }}>
                <Settings size={32} style={{ opacity: 0.3, marginBottom: '10px' }} />
                <p>কোনো অনলাইন গেটওয়ে তথ্য পাওয়া যায়নি।</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Webhook reference */}
      <div className="ab-gw-webhook-card" style={{ marginTop: '28px', padding: '18px', background: 'var(--ab-card)', border: '1px solid var(--ab-border)', borderRadius: '16px' }}>
        <h3 style={{ fontWeight: 800, fontSize: '14px', margin: '0 0 12px 0', color: 'var(--ab-text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Globe size={15} style={{ flexShrink: 0 }} /> <span>Webhook / IPN URL (Gateway Dashboard-এ দিন)</span>
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12.5px', fontFamily: 'monospace' }}>
          {[
            { key: 'bkash', label: 'bKash', color: '#E2136E', url: `${window.location.origin}/api/v1/webhook/bkash` },
            { key: 'nagad', label: 'Nagad', color: '#F05A28', url: `${window.location.origin}/api/v1/webhook/nagad` },
          ].map(item => (
            <div key={item.key} className="ab-gw-webhook-row" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ color: item.color, fontWeight: 700, minWidth: '60px', flexShrink: 0 }}>{item.label}:</span>
              <div className="ab-gw-webhook-codebox" style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: 1, minWidth: 0 }}>
                <code className="ab-gw-webhook-code" style={{ background: 'var(--ab-card-header)', padding: '5px 10px', borderRadius: '6px', color: 'var(--ab-text)', wordBreak: 'break-all' }}>
                  {item.url}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopyWebhook(item.key, item.url)}
                  className="ab-gw-copy-btn"
                  title="URL কপি করুন"
                  aria-label={`Copy ${item.label} webhook URL`}
                >
                  {copiedHook === item.key ? <Check size={13} color="#00b875" /> : <Copy size={13} />}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ─── SCOPED STYLES (Desktop Helpers + Mobile ≤640px App Upgrade) ─── */}
      <style>{`
        .ab-gw-copy-btn {
          background: var(--ab-card-header);
          border: 1px solid var(--ab-border);
          color: var(--ab-text-muted);
          border-radius: 7px;
          width: 30px;
          height: 30px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
        }
        .ab-gw-copy-btn:hover {
          color: var(--ab-text);
          border-color: var(--ab-text-muted);
        }

        @media (max-width: 640px) {
          /* Remove double container padding inside .admin-content */
          .ab-container.ab-gw-page {
            padding: 0 0 28px !important;
            max-width: 100%;
            overflow-x: hidden;
          }

          /* 1. Compact 1-Row Header */
          .ab-gw-page .ab-gw-header {
            flex-direction: row !important;
            align-items: flex-start !important;
            justify-content: space-between !important;
            gap: 10px !important;
            margin-bottom: 12px !important;
          }
          .ab-gw-page .ab-gw-header-text {
            flex: 1;
            min-width: 0;
          }
          .ab-gw-page .ab-gw-title {
            font-size: 17px !important;
            line-height: 1.3 !important;
            gap: 6px !important;
            flex-wrap: wrap;
          }
          .ab-gw-page .ab-title-badge {
            font-size: 9.5px !important;
            padding: 2px 7px !important;
          }
          .ab-gw-page .ab-gw-subtitle {
            font-size: 11.5px !important;
            line-height: 1.45 !important;
            margin-top: 4px !important;
          }
          .ab-gw-page .ab-gw-header-actions {
            flex-shrink: 0;
            width: auto !important;
            margin-top: 1px;
          }
          .ab-gw-page .ab-btn-refresh {
            width: 36px !important;
            height: 36px !important;
            border-radius: 10px !important;
          }

          /* 2. Quick Nav Tabs */
          .ab-gw-page .ab-quick-nav {
            margin-bottom: 12px !important;
            gap: 6px !important;
          }
          .ab-gw-page .ab-quick-link {
            padding: 6px 11px !important;
            font-size: 11.5px !important;
            border-radius: 9px !important;
          }

          /* 3. Compact Security Notice */
          .ab-gw-page .ab-gw-security-note {
            padding: 11px 12px !important;
            border-radius: 11px !important;
            margin-bottom: 12px !important;
            gap: 9px !important;
          }
          .ab-gw-page .ab-gw-security-note > div > div:first-child {
            font-size: 12.5px !important;
          }
          .ab-gw-page .ab-gw-security-note > div > div:last-child {
            font-size: 11.5px !important;
          }

          /* 4. Master Control Cards */
          .ab-gw-page .ab-gw-master-grid {
            grid-template-columns: 1fr !important;
            gap: 10px !important;
            margin-bottom: 16px !important;
          }
          .ab-gw-page .ab-gw-master-card {
            padding: 13px !important;
            border-radius: 13px !important;
            gap: 11px !important;
          }
          .ab-gw-page .ab-gw-master-icon {
            width: 38px !important;
            height: 38px !important;
            border-radius: 10px !important;
          }
          .ab-gw-page .ab-gw-master-title {
            font-size: 14px !important;
            line-height: 1.3;
          }
          .ab-gw-page .ab-gw-master-sub {
            font-size: 11.5px !important;
            line-height: 1.35;
          }
          .ab-gw-page .ab-gw-master-foot {
            padding-top: 10px !important;
            gap: 8px !important;
            flex-wrap: nowrap !important;
          }
          .ab-gw-page .ab-gw-master-pill {
            font-size: 10.5px !important;
            padding: 4px 8px !important;
            line-height: 1.25;
            min-width: 0;
          }
          .ab-gw-page .ab-gw-master-btn {
            padding: 7px 12px !important;
            font-size: 12px !important;
            border-radius: 9px !important;
          }

          /* 5. Online Gateway Section & Cards */
          .ab-gw-page .ab-gw-section-title {
            font-size: 13.5px !important;
            margin-bottom: 10px !important;
          }
          .ab-gw-page .ab-gw-card {
            border-radius: 13px !important;
          }
          .ab-gw-page .ab-gw-card-head {
            padding: 12px 13px !important;
            align-items: flex-start !important;
            gap: 10px !important;
          }
          .ab-gw-page .ab-gw-dot {
            margin-top: 6px;
          }
          .ab-gw-page .ab-gw-badges-row {
            gap: 5px !important;
          }
          .ab-gw-page .ab-gw-name {
            font-size: 14.5px !important;
          }
          .ab-gw-page .ab-gw-desc {
            font-size: 11.5px !important;
            line-height: 1.4;
            margin-top: 4px !important;
          }
          .ab-gw-page .ab-gw-card-ctrls {
            gap: 4px !important;
          }
          .ab-gw-page .ab-gw-expand-btn {
            width: 30px;
            height: 30px;
            justify-content: center;
            border-radius: 8px;
            background: var(--ab-card-header, #f1f5f9) !important;
            border: 1px solid var(--ab-border, #e2e8f0) !important;
          }
          .ab-gw-page .ab-gw-flash {
            padding: 8px 13px !important;
          }

          /* Expanded Panel */
          .ab-gw-page .ab-gw-panel {
            padding: 13px !important;
          }
          .ab-gw-page .ab-gw-sandbox-box {
            flex-direction: column !important;
            align-items: stretch !important;
            padding: 11px 12px !important;
            margin-bottom: 14px !important;
            gap: 10px !important;
          }
          .ab-gw-page .ab-gw-sandbox-btn {
            width: 100% !important;
            padding: 9px 12px !important;
            text-align: center;
            font-size: 12px !important;
          }
          .ab-gw-page .ab-gw-inner-tabs.has-two {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 6px !important;
            margin-bottom: 14px !important;
          }
          .ab-gw-page .ab-gw-inner-tabs.has-one {
            display: flex !important;
            margin-bottom: 14px !important;
          }
          .ab-gw-page .ab-gw-inner-tab {
            display: inline-flex !important;
            align-items: center;
            justify-content: center;
            padding: 9px 8px !important;
            font-size: 12px !important;
            width: 100%;
          }
          .ab-gw-page .ab-gw-panel .ab-form-row {
            grid-template-columns: 1fr !important;
            gap: 0 !important;
          }
          .ab-gw-page .ab-gw-panel .ab-form-group {
            margin-bottom: 10px !important;
          }
          .ab-gw-page .ab-gw-panel .ab-form-label {
            font-size: 12px !important;
            margin-bottom: 4px !important;
          }
          .ab-gw-page .ab-gw-panel .ab-form-input,
          .ab-gw-page .ab-gw-panel .ab-form-textarea {
            font-size: 13.5px !important;
            padding: 9px 11px !important;
          }
          .ab-gw-page .ab-gw-configured-bar {
            flex-direction: column !important;
            align-items: stretch !important;
            padding: 10px 12px !important;
            gap: 8px !important;
          }
          .ab-gw-page .ab-gw-clear-btn {
            margin-left: 0 !important;
            width: 100% !important;
            justify-content: center !important;
            padding: 8px 12px !important;
          }
          .ab-gw-page .ab-gw-save-row {
            margin-top: 2px;
          }
          .ab-gw-page .ab-gw-save-btn {
            width: 100% !important;
            justify-content: center !important;
            min-height: 40px;
            padding: 9px 14px !important;
            font-size: 13px !important;
          }

          /* 6. Webhook URL Card (Zero Horizontal Overflow) */
          .ab-gw-page .ab-gw-webhook-card {
            margin-top: 16px !important;
            padding: 13px !important;
            border-radius: 13px !important;
          }
          .ab-gw-page .ab-gw-webhook-row {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 4px !important;
          }
          .ab-gw-page .ab-gw-webhook-codebox {
            width: 100%;
          }
          .ab-gw-page .ab-gw-webhook-code {
            flex: 1;
            min-width: 0;
            font-size: 11px !important;
            padding: 7px 9px !important;
            line-height: 1.4;
          }
        }
      `}</style>
    </div>
  )
}
