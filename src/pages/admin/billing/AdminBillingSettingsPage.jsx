import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getBillingSettings, updateBillingSettings } from '../../../api/billingAdminApi'
import { useAuth } from '../../../context/AuthContext'
import {
  Settings,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Grid,
  Layers,
  Sparkles,
  Users,
  Receipt,
  CreditCard,
  Tag,
  DollarSign,
  Clock,
  Smartphone,
  Building,
  FileText,
  ShieldCheck,
} from 'lucide-react'
import '../../../styles/admin-billing.css'
import AdminBillingTabs from '../../../components/admin/AdminBillingTabs'


export default function AdminBillingSettingsPage() {
  const { hasPermission } = useAuth()
  const queryClient = useQueryClient()

  const [settings, setSettings] = useState(null)
  const [saving, setSaving] = useState(false)
  const [savedSuccess, setSavedSuccess] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [activeTab, setActiveTab] = useState('financial') // 'financial' | 'lifecycle' | 'manual' | 'invoice'

  const [form, setForm] = useState({
    default_currency: 'BDT',
    tax_rate_percent: 0,
    invoice_prefix: 'INV-',
    trial_period_days: 14,
    grace_period_days: 7,
    auto_retry_past_due: true,
    invoice_company_name: '',
    invoice_company_address: '',
    invoice_company_tax_id: '',
    offline_instructions: '',
    // Phase 4.4 Enterprise Manual Billing
    manual_payment_enabled: true,
    manual_payment_amount_tolerance: 0,
    manual_payment_expiration_days: 7,
    manual_payment_instructions: '',
    bkash_number: '',
    nagad_number: '',
    rocket_number: '',
    bank_name: '',
    bank_account_name: '',
    bank_account_number: '',
    bank_branch: '',
    bank_routing_number: '',
    support_contact: '',
  })

  const { data: settingsData, isLoading: loading, error: queryError, refetch: loadSettings } = useQuery({
    queryKey: ['admin', 'billing', 'settings'],
    queryFn: async () => {
      const res = await getBillingSettings()
      return res.data || {}
    },
    staleTime: 5 * 60 * 1000,
  })

  useEffect(() => {
    if (settingsData) {
      setSettings(settingsData)
      setForm(prev => ({
        ...prev,
        ...settingsData
      }))
    }
  }, [settingsData])

  const error = saveError || queryError?.response?.data?.message || queryError?.message || null

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      setSavedSuccess(false)
      setSaveError(null)
      await updateBillingSettings(form)
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'settings'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'plans'] })
      queryClient.invalidateQueries({ queryKey: ['public-billing-plans'] })
      queryClient.invalidateQueries({ queryKey: ['doctor-billing'] })
      queryClient.invalidateQueries({ queryKey: ['hospital-billing'] })
      setSavedSuccess(true)
      setTimeout(() => setSavedSuccess(false), 4000)

    } catch (err) {
      setSaveError(err?.response?.data?.message || 'বিলিং কনফিগারেশন সংরক্ষণে ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="ab-container ab-set-page">
      {/* ─── 1. PAGE HEADER ─── */}
      <div className="ab-header ab-set-header">
        <div className="ab-set-header-text">
          <h1 className="ab-title ab-set-title">
            বিলিং ইঞ্জিন কনফিগারেশন
            <span className="ab-title-badge">সার্বজনীন নীতিমালা</span>
          </h1>
          <p className="ab-subtitle ab-set-subtitle">
            সিস্টেমের মুদ্রা, ভ্যাট/ট্যাক্স হার, ট্রায়াল ও গ্রেস পিরিয়ড, অফলাইন পেমেন্ট গেটওয়ে এবং লিগ্যাল ইনভয়েসের তথ্য কনফিগার করুন।
          </p>
        </div>

        <div className="ab-header-actions ab-set-header-actions">
          <button
            type="button"
            onClick={loadSettings}
            className="ab-btn-refresh"
            title="কনফিগ রিলোড করুন"
            aria-label="Reload billing configuration"
            disabled={loading || saving}
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving || loading || !hasPermission('billing.plans.manage')}
            title={!hasPermission('billing.plans.manage') ? 'পর্যাপ্ত অনুমতি নেই' : undefined}
            className="ab-btn-primary ab-set-save-top"
            aria-label="Save billing configuration"
          >
            <Save size={16} />
            <span className="ab-set-desktop-label">{saving ? 'সংরক্ষণ হচ্ছে...' : 'কনফিগারেশন সংরক্ষণ করুন'}</span>
            <span className="ab-set-mobile-label">{saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
          </button>
        </div>
      </div>

      {/* ─── 2. QUICK NAVIGATION BAR ─── */}
      <AdminBillingTabs />

      {/* ─── SUCCESS ALERT BANNER ─── */}
      {savedSuccess && (
        <div
          role="status"
          aria-live="polite"
          className="ab-fade-in ab-set-success-banner"
        >
          <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
          <span>বিলিং প্যারামিটার ও পেমেন্ট গেটওয়ের তথ্য সফলভাবে সংরক্ষিত হয়েছে এবং সমগ্র সিস্টেমে কার্যকর করা হয়েছে!</span>
        </div>
      )}

      {/* ─── ERROR BANNER ─── */}
      {error && (
        <div className="ab-error-state" role="alert">
          <AlertTriangle size={20} />
          <span>{error}</span>
          <button onClick={loadSettings} className="ab-btn-secondary">পুনরায় চেষ্টা করুন</button>
        </div>
      )}

      {/* ─── 3. TAB NAVIGATION ─── */}
      <div className="ab-toolbar ab-set-tabs-bar">
        <div className="ab-segmented-group ab-set-tabs-grid">
          <button
            type="button"
            onClick={() => setActiveTab('financial')}
            className={`ab-segmented-btn ${activeTab === 'financial' ? 'active' : ''}`}
          >
            <DollarSign size={14} />
            <span>আর্থিক নীতিমালা</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('lifecycle')}
            className={`ab-segmented-btn ${activeTab === 'lifecycle' ? 'active' : ''}`}
          >
            <Clock size={14} />
            <span>সাবস্ক্রিপশন নীতি</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('manual')}
            className={`ab-segmented-btn ${activeTab === 'manual' ? 'active' : ''}`}
          >
            <Smartphone size={14} />
            <span className="ab-set-desktop-label">অফলাইন পেমেন্ট গেটওয়ে</span>
            <span className="ab-set-mobile-label">অফলাইন গেটওয়ে</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('invoice')}
            className={`ab-segmented-btn ${activeTab === 'invoice' ? 'active' : ''}`}
          >
            <FileText size={14} />
            <span className="ab-set-desktop-label">ইনভয়েস লিগ্যাল ব্র্যান্ডিং</span>
            <span className="ab-set-mobile-label">ইনভয়েস ব্র্যান্ডিং</span>
          </button>
        </div>
      </div>

      {/* ─── 4. SETTINGS PANELS ─── */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="ab-set-card" style={{ height: '180px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="ab-skeleton ab-skeleton-text" style={{ width: '40%', height: '18px' }} />
            <div className="ab-skeleton ab-skeleton-text" style={{ width: '65%', height: '13px' }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '4px' }}>
              <div className="ab-skeleton" style={{ height: '40px', borderRadius: '8px' }} />
              <div className="ab-skeleton" style={{ height: '40px', borderRadius: '8px' }} />
            </div>
          </div>
          <div className="ab-set-card" style={{ height: '80px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="ab-skeleton" style={{ width: '36px', height: '36px', borderRadius: '8px', flexShrink: 0 }} />
            <div className="ab-skeleton ab-skeleton-text" style={{ width: '55%' }} />
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="ab-fade-in ab-set-form">
          {/* TAB 1: FINANCIAL RULES */}
          {activeTab === 'financial' && (
            <div className="ab-set-card">
              <h2 className="ab-set-card-title">
                মুদ্রা ও কর সংক্রান্ত প্যারামিটার
              </h2>
              <p className="ab-set-card-desc">
                প্ল্যাটফর্মের মুদ্রা প্রতীক, স্ট্যান্ডার্ড ভ্যাট হার এবং ইনভয়েস ক্রমিক নম্বরের প্রিফিক্স নির্ধারণ করুন।
              </p>

              <div className="ab-form-row">
                <div className="ab-form-group">
                  <label className="ab-form-label">মূল অপারেটিং মুদ্রা (Currency) *</label>
                  <input
                    type="text"
                    required
                    value={form.default_currency}
                    onChange={(e) => setForm({ ...form, default_currency: e.target.value.toUpperCase() })}
                    className="ab-form-input"
                  />
                  <span className="ab-set-hint">ডিফল্ট: BDT (বাংলাদেশী টাকা)</span>
                </div>

                <div className="ab-form-group">
                  <label className="ab-form-label">স্ট্যান্ডার্ড ভ্যাট / ট্যাক্স হার (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={form.tax_rate_percent}
                    onChange={(e) => setForm({ ...form, tax_rate_percent: parseFloat(e.target.value) || 0 })}
                    className="ab-form-input"
                  />
                  <span className="ab-set-hint">ইনভয়েস গণনার সময় স্বয়ংক্রিয়ভাবে যুক্ত হবে</span>
                </div>
              </div>

              <div className="ab-form-group">
                <label className="ab-form-label">ইনভয়েস নম্বরের প্রিফিক্স</label>
                <input
                  type="text"
                  value={form.invoice_prefix}
                  onChange={(e) => setForm({ ...form, invoice_prefix: e.target.value })}
                  placeholder="যেমন: INV-"
                  className="ab-form-input"
                  style={{ fontFamily: 'monospace' }}
                />
                <span className="ab-set-hint">যেমন: INV-2026-0001 আকারে ইনভয়েস নম্বর তৈরি হবে</span>
              </div>
            </div>
          )}

          {/* TAB 2: SUBSCRIPTION POLICIES */}
          {activeTab === 'lifecycle' && (
            <div className="ab-set-card">
              <h2 className="ab-set-card-title">
                সাবস্ক্রিপশন মেয়াদকাল ও গ্রেস পিরিয়ড
              </h2>
              <p className="ab-set-card-desc">
                মূল্যায়ন ট্রায়াল সময়সীমা, গ্রেস পিরিয়ড সহনশীলতা এবং স্বয়ংক্রিয় নবায়ন রুটিন নির্ধারণ করুন।
              </p>

              <div className="ab-form-row">
                <div className="ab-form-group">
                  <label className="ab-form-label">ডিফল্ট ফ্রি ট্রায়াল সময়সীমা (দিন)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.trial_period_days}
                    onChange={(e) => setForm({ ...form, trial_period_days: parseInt(e.target.value) || 0 })}
                    className="ab-form-input"
                  />
                  <span className="ab-set-hint">নতুন রেজিস্ট্রেশনে প্রদত্ত ফ্রি ট্রায়াল দিন সংখ্যা</span>
                </div>

                <div className="ab-form-group">
                  <label className="ab-form-label">গ্রেস পিরিয়ডের সীমা (দিন)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.grace_period_days}
                    onChange={(e) => setForm({ ...form, grace_period_days: parseInt(e.target.value) || 0 })}
                    className="ab-form-input"
                  />
                  <span className="ab-set-hint">মেয়াদোত্তীর্ণ হওয়ার পর সেবা স্থগিত করার পূর্ববর্তী অতিরিক্ত দিন সংখ্যা</span>
                </div>
              </div>

              <label htmlFor="auto_retry_past_due" className="ab-set-toggle-card">
                <input
                  type="checkbox"
                  id="auto_retry_past_due"
                  checked={form.auto_retry_past_due}
                  onChange={(e) => setForm({ ...form, auto_retry_past_due: e.target.checked })}
                  className="ab-set-checkbox"
                />
                <span>বকেয়া সাবস্ক্রিপশনসমূহ কিউ শিডিউলে স্বয়ংক্রিয়ভাবে পুনঃচেষ্টা করুন</span>
              </label>
            </div>
          )}

          {/* TAB 3: MANUAL & OFFLINE PAYMENT GATEWAYS */}
          {activeTab === 'manual' && (
            <div className="ab-set-card">
              <h2 className="ab-set-card-title">
                অফলাইন পেমেন্ট চ্যানেল ও মার্চেন্ট অ্যাকাউন্ট
              </h2>
              <p className="ab-set-card-desc">
                ম্যানুয়াল স্লিপ জমার জন্য মোবাইল ফিন্যান্সিয়াল সার্ভিস (বিকাশ, নগদ, রকেট) এবং কর্পোরেট ব্যাংক অ্যাকাউন্টের বিবরণ কনফিগার করুন।
              </p>

              <label htmlFor="manual_payment_enabled" className="ab-set-toggle-card ab-set-toggle-highlight">
                <input
                  type="checkbox"
                  id="manual_payment_enabled"
                  checked={form.manual_payment_enabled}
                  onChange={(e) => setForm({ ...form, manual_payment_enabled: e.target.checked })}
                  className="ab-set-checkbox"
                />
                <span>চেকআউট ও সাবস্ক্রিপশন পোর্টালে অফলাইন ম্যানুয়াল পেমেন্ট চালু রাখুন</span>
              </label>

              <div className="ab-form-row">
                <div className="ab-form-group">
                  <label className="ab-form-label">পেমেন্ট টাকার সহনশীলতা মার্জিন (টাকা)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.manual_payment_amount_tolerance}
                    onChange={(e) => setForm({ ...form, manual_payment_amount_tolerance: parseFloat(e.target.value) || 0 })}
                    className="ab-form-input"
                  />
                  <span className="ab-set-hint">হিসাবকৃত ও জমাকৃত টাকার সামান্য পার্থক্যের অনুমোদন (যদি প্রযোজ্য হয়)</span>
                </div>

                <div className="ab-form-group">
                  <label className="ab-form-label">স্লিপ যাচাইয়ের মেয়াদকাল (দিন)</label>
                  <input
                    type="number"
                    min="1"
                    value={form.manual_payment_expiration_days}
                    onChange={(e) => setForm({ ...form, manual_payment_expiration_days: parseInt(e.target.value) || 7 })}
                    className="ab-form-input"
                  />
                  <span className="ab-set-hint">কতদিন পর পেন্ডিং ভেরিফিকেশন রিকোয়েস্ট মেয়াদোত্তীর্ণ হবে</span>
                </div>
              </div>

              <h3 className="ab-set-subheading">
                মোবাইল ফিন্যান্সিয়াল সার্ভিসেস (MFS)
              </h3>

              <div className="ab-form-row">
                <div className="ab-form-group">
                  <label className="ab-form-label">বিকাশ মার্চেন্ট / পার্সোনাল নম্বর (bKash)</label>
                  <input
                    type="text"
                    value={form.bkash_number}
                    onChange={(e) => setForm({ ...form, bkash_number: e.target.value })}
                    placeholder="017xxxxxxxx"
                    className="ab-form-input"
                  />
                </div>

                <div className="ab-form-group">
                  <label className="ab-form-label">নগদ মার্চেন্ট নম্বর (Nagad)</label>
                  <input
                    type="text"
                    value={form.nagad_number}
                    onChange={(e) => setForm({ ...form, nagad_number: e.target.value })}
                    placeholder="018xxxxxxxx"
                    className="ab-form-input"
                  />
                </div>
              </div>

              <div className="ab-form-group">
                <label className="ab-form-label">রকেট অ্যাকাউন্ট নম্বর (Rocket)</label>
                <input
                  type="text"
                  value={form.rocket_number}
                  onChange={(e) => setForm({ ...form, rocket_number: e.target.value })}
                  placeholder="019xxxxxxxx"
                  className="ab-form-input"
                />
              </div>

              <h3 className="ab-set-subheading">
                কর্পোরেট ব্যাংক ট্রান্সফার বিবরণ
              </h3>

              <div className="ab-form-row">
                <div className="ab-form-group">
                  <label className="ab-form-label">ব্যাংকের নাম</label>
                  <input
                    type="text"
                    value={form.bank_name}
                    onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
                    placeholder="যেমন: City Bank / BRAC Bank / Dutch-Bangla Bank"
                    className="ab-form-input"
                  />
                </div>

                <div className="ab-form-group">
                  <label className="ab-form-label">অ্যাকাউন্ট হোল্ডারের নাম</label>
                  <input
                    type="text"
                    value={form.bank_account_name}
                    onChange={(e) => setForm({ ...form, bank_account_name: e.target.value })}
                    placeholder="Doctor Booklet Technologies Ltd"
                    className="ab-form-input"
                  />
                </div>
              </div>

              <div className="ab-form-row">
                <div className="ab-form-group">
                  <label className="ab-form-label">অ্যাকাউন্ট নম্বর</label>
                  <input
                    type="text"
                    value={form.bank_account_number}
                    onChange={(e) => setForm({ ...form, bank_account_number: e.target.value })}
                    placeholder="1234567890"
                    className="ab-form-input"
                    style={{ fontFamily: 'monospace' }}
                  />
                </div>

                <div className="ab-form-group">
                  <label className="ab-form-label">শাখা ও রাউটিং কোড</label>
                  <input
                    type="text"
                    value={form.bank_branch}
                    onChange={(e) => setForm({ ...form, bank_branch: e.target.value })}
                    placeholder="গুলশান শাখা (রাউটিং: ২২৫২...)"
                    className="ab-form-input"
                  />
                </div>
              </div>

              <div className="ab-form-group">
                <label className="ab-form-label">গ্রাহকদের জন্য চেকআউট নির্দেশনা</label>
                <textarea
                  rows={3}
                  value={form.manual_payment_instructions}
                  onChange={(e) => setForm({ ...form, manual_payment_instructions: e.target.value })}
                  placeholder="অফলাইন ম্যানুয়াল ট্রান্সফার নির্বাচন করলে ডাক্তার ও হাসপাতালদের প্রদর্শিত নির্দেশনা..."
                  className="ab-form-textarea"
                />
              </div>
            </div>
          )}

          {/* TAB 4: INVOICE BRANDING */}
          {activeTab === 'invoice' && (
            <div className="ab-set-card">
              <h2 className="ab-set-card-title">
                ইনভয়েসের লিগ্যাল প্রতিষ্ঠানের বিবরণ
              </h2>
              <p className="ab-set-card-desc">
                গ্রাহকের ট্যাক্স ইনভয়েস, রসিদ এবং পিডিএফ কপিতে মুদ্রিত প্রয়োজনীয় তথ্য।
              </p>

              <div className="ab-form-group">
                <label className="ab-form-label">কোম্পানির নিবন্ধিত নাম</label>
                <input
                  type="text"
                  value={form.invoice_company_name}
                  onChange={(e) => setForm({ ...form, invoice_company_name: e.target.value })}
                  placeholder="Doctor Booklet Healthcare Solutions Ltd."
                  className="ab-form-input"
                />
              </div>

              <div className="ab-form-group">
                <label className="ab-form-label">প্রধান কার্যালয়ের নিবন্ধিত ঠিকানা</label>
                <textarea
                  rows={2}
                  value={form.invoice_company_address}
                  onChange={(e) => setForm({ ...form, invoice_company_address: e.target.value })}
                  placeholder="প্লট #১২, রোড #৪, বনানী, ঢাকা-১২১৩, বাংলাদেশ"
                  className="ab-form-textarea"
                />
              </div>

              <div className="ab-form-row">
                <div className="ab-form-group">
                  <label className="ab-form-label">ট্যাক্স / বিন / টিন (BIN / TIN) নম্বর</label>
                  <input
                    type="text"
                    value={form.invoice_company_tax_id}
                    onChange={(e) => setForm({ ...form, invoice_company_tax_id: e.target.value })}
                    placeholder="BIN: 002345678-0101"
                    className="ab-form-input"
                  />
                </div>

                <div className="ab-form-group">
                  <label className="ab-form-label">বিলিং সহায়তা ইমেইল / হটলাইন</label>
                  <input
                    type="text"
                    value={form.support_contact}
                    onChange={(e) => setForm({ ...form, support_contact: e.target.value })}
                    placeholder="billing@doctorbooklet.com / +880 9612-xxxxxx"
                    className="ab-form-input"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="ab-set-submit-bar">
            <button
              type="submit"
              disabled={saving || !hasPermission('billing.plans.manage')}
              title={!hasPermission('billing.plans.manage') ? 'পর্যাপ্ত অনুমতি নেই' : undefined}
              className="ab-btn-primary ab-set-submit-btn"
              aria-label="Save billing configuration"
            >
              {saving ? (
                <>
                  <RefreshCw size={15} className="animate-spin" /> পরিবর্তনসমূহ সংরক্ষণ হচ্ছে...
                </>
              ) : (
                <>
                  <Save size={16} /> কনফিগারেশন সংরক্ষণ করুন
                </>
              )}
            </button>
          </div>

        </form>
      )}

      {/* ─── SCOPED STYLES (Desktop Defaults + Mobile ≤640px App Upgrade) ─── */}
      <style>{`
        .ab-set-mobile-label {
          display: none;
        }
        .ab-set-tabs-bar {
          margin-bottom: 24px;
        }
        .ab-set-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .ab-set-card {
          background: var(--ab-card);
          border: 1px solid var(--ab-border);
          border-radius: 16px;
          padding: 24px;
        }
        .ab-set-card-title {
          font-size: 16px;
          font-weight: 800;
          margin: 0 0 4px 0;
          color: var(--ab-text);
        }
        .ab-set-card-desc {
          font-size: 13px;
          color: var(--ab-text-muted);
          margin: 0 0 20px 0;
          line-height: 1.5;
        }
        .ab-set-hint {
          display: block;
          font-size: 11.5px;
          color: var(--ab-text-dim);
          margin-top: 4px;
          line-height: 1.4;
        }
        .ab-set-subheading {
          font-size: 13.5px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--ab-text-muted);
          margin: 20px 0 12px 0;
        }
        .ab-set-toggle-card {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: 10px;
          font-size: 13.5px;
          font-weight: 600;
          color: var(--ab-text);
          cursor: pointer;
        }
        .ab-set-toggle-highlight {
          margin-top: 0;
          margin-bottom: 20px;
          padding: 12px;
          background: var(--ab-card-header);
          border-radius: 10px;
          border: 1px solid var(--ab-border);
          font-weight: 700;
        }
        .ab-set-checkbox {
          width: 16px;
          height: 16px;
          accent-color: #00b875;
          flex-shrink: 0;
        }
        .ab-set-success-banner {
          padding: 14px 18px;
          border-radius: 12px;
          margin-bottom: 20px;
          font-size: 13.5px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 10px;
          background: rgba(0, 184, 117, 0.12);
          color: #00b875;
          border: 1px solid rgba(0, 184, 117, 0.3);
        }
        .ab-set-submit-bar {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 10px;
        }
        .ab-set-submit-btn {
          padding: 10px 24px;
          font-size: 14px;
        }

        @media (max-width: 640px) {
          /* Remove double container padding inside .admin-content */
          .ab-container.ab-set-page {
            padding: 0 0 28px !important;
            max-width: 100%;
            overflow-x: hidden;
          }

          .ab-set-desktop-label {
            display: none !important;
          }
          .ab-set-mobile-label {
            display: inline !important;
          }

          /* 1. Compact Header + 1-Row Action Bar */
          .ab-set-page .ab-set-header {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 10px !important;
            margin-bottom: 12px !important;
          }
          .ab-set-page .ab-set-title {
            font-size: 17px !important;
            line-height: 1.3 !important;
            gap: 6px !important;
            flex-wrap: wrap;
          }
          .ab-set-page .ab-title-badge {
            font-size: 9.5px !important;
            padding: 2px 7px !important;
          }
          .ab-set-page .ab-set-subtitle {
            font-size: 11.5px !important;
            line-height: 1.45 !important;
            margin-top: 4px !important;
          }
          .ab-set-page .ab-set-header-actions {
            display: flex !important;
            flex-direction: row !important;
            align-items: center !important;
            gap: 8px !important;
            width: 100% !important;
          }
          .ab-set-page .ab-btn-refresh {
            width: 38px !important;
            height: 38px !important;
            border-radius: 10px !important;
            flex-shrink: 0;
          }
          .ab-set-page .ab-set-save-top {
            flex: 1 !important;
            justify-content: center !important;
            min-height: 38px;
            font-size: 13px !important;
            border-radius: 10px !important;
          }

          /* 2. Quick Nav Tabs */
          .ab-set-page .ab-quick-nav {
            margin-bottom: 12px !important;
            gap: 6px !important;
          }
          .ab-set-page .ab-quick-link {
            padding: 6px 11px !important;
            font-size: 11.5px !important;
            border-radius: 9px !important;
          }

          /* Success banner */
          .ab-set-success-banner {
            padding: 11px 12px;
            border-radius: 11px;
            margin-bottom: 12px;
            font-size: 12px;
            align-items: flex-start;
            line-height: 1.45;
          }

          /* 3. Crisp 2x2 Section Tab Switcher */
          .ab-set-page .ab-set-tabs-bar {
            padding: 8px !important;
            border-radius: 12px !important;
            margin-bottom: 12px !important;
          }
          .ab-set-page .ab-set-tabs-grid {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            width: 100% !important;
            gap: 5px !important;
            padding: 3px !important;
          }
          .ab-set-page .ab-set-tabs-grid .ab-segmented-btn {
            justify-content: center !important;
            padding: 9px 6px !important;
            font-size: 11.5px !important;
            gap: 5px !important;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            border-radius: 8px !important;
          }
          .ab-set-page .ab-set-tabs-grid .ab-segmented-btn svg {
            flex-shrink: 0;
          }

          /* 4. Compact Settings Panel Cards */
          .ab-set-form {
            gap: 12px;
          }
          .ab-set-card {
            padding: 14px;
            border-radius: 13px;
          }
          .ab-set-card-title {
            font-size: 15px;
            line-height: 1.3;
          }
          .ab-set-card-desc {
            font-size: 12px;
            margin-bottom: 14px;
            line-height: 1.45;
          }
          .ab-set-card .ab-form-row {
            grid-template-columns: 1fr !important;
            gap: 0 !important;
          }
          .ab-set-card .ab-form-group {
            margin-bottom: 12px !important;
          }
          .ab-set-card .ab-form-label {
            font-size: 12px !important;
            margin-bottom: 5px !important;
          }
          .ab-set-card .ab-form-input,
          .ab-set-card .ab-form-textarea {
            font-size: 14px !important;
            padding: 9px 11px !important;
            border-radius: 9px !important;
          }
          .ab-set-hint {
            font-size: 11px;
          }
          .ab-set-subheading {
            font-size: 12px;
            margin: 16px 0 10px 0;
            padding-top: 12px;
            border-top: 1px dashed var(--ab-border, #e2e8f0);
          }
          .ab-set-toggle-card {
            background: var(--ab-card-header, #f8fafc);
            border: 1px solid var(--ab-border, #e2e8f0);
            border-radius: 10px;
            padding: 10px 12px;
            align-items: flex-start;
            font-size: 12.5px;
            line-height: 1.4;
            margin-top: 4px;
            margin-bottom: 4px;
          }
          .ab-set-toggle-highlight {
            margin-bottom: 14px;
          }
          .ab-set-checkbox {
            margin-top: 2px;
          }

          /* 5. Full-width Bottom Save CTA */
          .ab-set-submit-bar {
            margin-top: 2px;
          }
          .ab-set-submit-btn {
            width: 100% !important;
            justify-content: center !important;
            padding: 11px 16px !important;
            min-height: 44px;
            font-size: 13.5px !important;
            border-radius: 11px !important;
          }
        }
      `}</style>
    </div>
  )
}
