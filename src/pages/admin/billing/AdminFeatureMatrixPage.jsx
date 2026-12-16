import React, { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getFeatureMatrix, updateFeatureMatrix } from '../../../api/billingAdminApi'
import { useAuth } from '../../../context/AuthContext'
import {
  Check,
  X,
  Save,
  RefreshCw,
  Layers,
  Search,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  Grid,
  Users,
  Receipt,
  CreditCard,
  Tag,
  Settings,
  Building2,
  Stethoscope,
  Info,
} from 'lucide-react'
import '../../../styles/admin-billing.css'
import AdminBillingTabs from '../../../components/admin/AdminBillingTabs'

export default function AdminFeatureMatrixPage() {
  const { hasPermission } = useAuth()
  const queryClient = useQueryClient()

  const [plans, setPlans] = useState([])
  const [matrix, setMatrix] = useState([])
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState(null)

  // Filters
  const [search, setSearch] = useState('')
  const [entityFilter, setEntityFilter] = useState('all') // 'all' | 'doctor' | 'hospital'

  const {
    data: matrixData,
    isLoading: loading,
    isFetching,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['admin', 'billing', 'feature-matrix'],
    queryFn: async () => {
      const res = await getFeatureMatrix()
      return res.data || {}
    },
    staleTime: 60 * 1000,
  })

  const error = queryError?.response?.data?.message || (queryError ? 'ফিচার ম্যাট্রিক্স লোড করা সম্ভব হয়নি। পুনরায় চেষ্টা করুন।' : null)

  useEffect(() => {
    if (matrixData) {
      setPlans(matrixData.plans || [])
      setMatrix(matrixData.matrix || [])
    }
  }, [matrixData])

  // Toggle feature enablement for a specific plan
  const handleToggle = (featureKey, planId) => {
    setMatrix(prev => prev.map(item => {
      if (item.feature_key !== featureKey) return item
      const current = item.plans[planId] || { is_enabled: false, quota_limit: -1 }
      return {
        ...item,
        plans: {
          ...item.plans,
          [planId]: {
            ...current,
            is_enabled: !current.is_enabled,
          },
        },
      }
    }))
  }

  // Handle numeric quota limit change
  const handleLimitChange = (featureKey, planId, value) => {
    const quota = parseInt(value, 10)
    setMatrix(prev => prev.map(item => {
      if (item.feature_key !== featureKey) return item
      const current = item.plans[planId] || { is_enabled: true, quota_limit: -1 }
      return {
        ...item,
        plans: {
          ...item.plans,
          [planId]: {
            ...current,
            quota_limit: isNaN(quota) ? -1 : quota,
          },
        },
      }
    }))
  }

  // Save bulk matrix payload
  const handleSave = async () => {
    try {
      setSaving(true)
      setFeedback(null)
      const payload = []

      matrix.forEach(row => {
        plans.forEach(plan => {
          const pf = row.plans[plan.id] || { is_enabled: false, quota_limit: -1 }
          payload.push({
            plan_id: plan.id,
            feature_key: row.feature_key,
            feature_name: row.feature_name,
            is_enabled: pf.is_enabled,
            quota_limit: pf.quota_limit,
            reset_period: pf.reset_period || 'monthly',
          })
        })
      })

      await updateFeatureMatrix(payload)
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'feature-matrix'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing', 'plans'] })
      setFeedback({ type: 'success', text: 'সকল সক্রিয় প্ল্যানে ফিচার সুবিধা ও কোটা সফলভাবে সংরক্ষিত ও সিঙ্ক করা হয়েছে!' })
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'ফিচার ম্যাট্রিক্স সংরক্ষণে সমস্যা হয়েছে।' })
    } finally {
      setSaving(false)
    }
  }

  // Filtered plans based on entity
  const filteredPlans = useMemo(() => {
    if (entityFilter === 'all') return plans
    return plans.filter(p => (p.target_entity || '').toLowerCase() === entityFilter)
  }, [plans, entityFilter])

  // Filtered matrix rows based on search
  const filteredMatrix = useMemo(() => {
    if (!search.trim()) return matrix
    const q = search.toLowerCase()
    return matrix.filter(row =>
      (row.feature_name || '').toLowerCase().includes(q) ||
      (row.feature_key || '').toLowerCase().includes(q)
    )
  }, [matrix, search])

  // Summary Metrics
  const summaryMetrics = useMemo(() => {
    const totalFeatures = matrix.length
    const totalPlans = plans.length
    let totalUnlimited = 0
    let totalCapped = 0

    matrix.forEach(row => {
      Object.values(row.plans || {}).forEach(pf => {
        if (pf.is_enabled) {
          if (pf.quota_limit === -1) totalUnlimited++
          else totalCapped++
        }
      })
    })

    return { totalFeatures, totalPlans, totalUnlimited, totalCapped }
  }, [matrix, plans])

  return (
    <div className="ab-container ab-mx-page">
      {/* ─── 1. PAGE HEADER ─── */}
      <div className="ab-header ab-mx-header">
        <div style={{ minWidth: 0 }}>
          <h1 className="ab-title ab-mx-title">
            <span>প্ল্যান ফিচার সুবিধা ম্যাট্রিক্স</span>
            <span className="ab-title-badge">অ্যাক্সেস কন্ট্রোল</span>
          </h1>
          <p className="ab-subtitle ab-mx-subtitle">
            সকল টিয়ারের প্ল্যানে ফিচারের অনুমতি, ব্যবহার সীমা এবং কোটা কনফিগার ও সিঙ্ক করুন।
          </p>
        </div>

        <div className="ab-header-actions ab-mx-header-actions">
          <button
            onClick={() => refetch()}
            className="ab-btn-refresh"
            title="ম্যাট্রিক্স রিফ্রেশ করুন"
            aria-label="Refresh feature matrix"
            disabled={loading || saving || isFetching}
          >
            <RefreshCw size={15} className={loading || isFetching ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={handleSave}
            disabled={saving || loading || !hasPermission('billing.plans.manage')}
            title={!hasPermission('billing.plans.manage') ? 'অনুমতি নেই' : undefined}
            className="ab-btn-primary ab-mx-save-btn"
            aria-label="Save matrix changes"
          >
            <Save size={16} /> {saving ? 'সংরক্ষণ হচ্ছে...' : 'ম্যাট্রিক্স পরিবর্তন সংরক্ষণ করুন'}
          </button>
        </div>
      </div>

      {/* ─── 2. QUICK NAVIGATION BAR ─── */}
      <AdminBillingTabs />

      {/* ─── 3. KPI METRICS DECK ─── */}
      <div className="ab-kpi-deck">
        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>মোট নির্ধারিত সুবিধা</span>
            <Sparkles size={15} color="#8b5cf6" />
          </div>
          <div className="ab-kpi-value">{summaryMetrics.totalFeatures}</div>
          <div className="ab-kpi-footnote">প্ল্যাটফর্ম মডিউল ও পারমিশন</div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>পরিচালিত সাবস্ক্রিপশন টিয়ার</span>
            <Layers size={15} color="#3b82f6" />
          </div>
          <div className="ab-kpi-value">{summaryMetrics.totalPlans}</div>
          <div className="ab-kpi-footnote">ডাক্তার ও হাসপাতাল উভয় ক্যাটাগরিতে</div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>আনলিমিটেড সুবিধা</span>
            <CheckCircle2 size={15} color="#00b875" />
          </div>
          <div className="ab-kpi-value">{summaryMetrics.totalUnlimited}</div>
          <div className="ab-kpi-footnote">সীমাহীন কোটা বরাদ্দ (-১ প্যারামিটার)</div>
        </div>

        <div className="ab-kpi-card">
          <div className="ab-kpi-label">
            <span>নির্দিষ্ট কোটা সীমা</span>
            <Info size={15} color="#f59e0b" />
          </div>
          <div className="ab-kpi-value">{summaryMetrics.totalCapped}</div>
          <div className="ab-kpi-footnote">মাসিক/দৈনিক নির্ধারিত সংখ্যাগত সীমা</div>
        </div>
      </div>

      {/* ─── FEEDBACK BANNER ─── */}
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="ab-fade-in"
          style={{
            padding: '14px 18px',
            borderRadius: '12px',
            marginBottom: '20px',
            fontSize: '13.5px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            background: feedback.type === 'success' ? 'rgba(0, 184, 117, 0.1)' : 'rgba(239, 68, 68, 0.07)',
            color: feedback.type === 'success' ? '#00b875' : '#dc2626',
            border: `1px solid ${feedback.type === 'success' ? 'rgba(0, 184, 117, 0.3)' : 'rgba(239, 68, 68, 0.25)'}`,
          }}
        >
          {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* ─── ERROR STATE ─── */}
      {error && (
        <div className="ab-error-state" role="alert">
          <AlertTriangle size={20} />
          <span>{error}</span>
          <button onClick={() => refetch()} className="ab-btn-secondary">পুনরায় চেষ্টা</button>
        </div>
      )}

      {/* ─── 4. TOOLBAR ─── */}
      <div className="ab-toolbar">
        <div className="ab-toolbar-left">
          {/* Target Entity Segmented Control */}
          <div className="ab-segmented-group" role="group" aria-label="Filter by entity type">
            <button
              onClick={() => setEntityFilter('all')}
              className={`ab-segmented-btn ${entityFilter === 'all' ? 'active' : ''}`}
              aria-pressed={entityFilter === 'all'}
            >
              সকল প্ল্যান
              <span style={{ fontSize: '11px', fontWeight: 700, background: 'var(--ab-pill-bg)', borderRadius: '99px', padding: '1px 7px', marginLeft: '4px' }}>
                {plans.length}
              </span>
            </button>
            <button
              onClick={() => setEntityFilter('doctor')}
              className={`ab-segmented-btn ${entityFilter === 'doctor' ? 'active' : ''}`}
              aria-pressed={entityFilter === 'doctor'}
            >
              <Stethoscope size={13} />
              ডাক্তার প্ল্যান
            </button>
            <button
              onClick={() => setEntityFilter('hospital')}
              className={`ab-segmented-btn ${entityFilter === 'hospital' ? 'active' : ''}`}
              aria-pressed={entityFilter === 'hospital'}
            >
              <Building2 size={13} />
              হাসপাতাল প্ল্যান
            </button>
          </div>
        </div>

        <div className="ab-toolbar-right">
          <div className="ab-search-box">
            <Search size={14} aria-hidden="true" />
            <input
              type="search"
              placeholder="ফিচারের নাম বা কোড খুঁজুন..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="ab-search-input"
              aria-label="Search features"
            />

          </div>
        </div>
      </div>

      {/* ─── 5. MATRIX TABLE ─── */}
      {loading ? (
        <div className="ab-card-table" style={{ height: '350px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <RefreshCw size={24} className="animate-spin" color="var(--ab-text-muted)" />
        </div>
      ) : matrix.length === 0 ? (
        <div className="ab-card-table" style={{ padding: '60px 20px', textAlign: 'center' }}>
          <Sparkles size={40} color="#94a3b8" style={{ margin: '0 auto 12px auto' }} />
          <h3 style={{ margin: '0 0 6px 0', fontSize: '17px', fontWeight: 700 }}>কোনো ফিচার সুবিধা পাওয়া যায়নি</h3>
          <p style={{ color: 'var(--ab-text-muted)', fontSize: '13px' }}>
            সাবস্ক্রিপশন প্ল্যানে ফিচার সীমা যুক্ত করা হলে স্বয়ংক্রিয়ভাবে ম্যাট্রিক্সে প্রদর্শিত হবে।
          </p>
        </div>
      ) : (
        <div className="ab-card-table ab-fade-in">
          <div className="ab-table-responsive ab-mx-desktop-table">
            <table className="ab-table">
              <thead>
                <tr>
                  <th style={{ minWidth: '260px', position: 'sticky', left: 0, zIndex: 2, background: 'var(--ab-table-head)' }}>
                    ফিচার ও পারমিশন
                  </th>
                  {filteredPlans.map(plan => {
                    const isDoctor = (plan.target_entity || '').toLowerCase() === 'doctor'
                    return (
                      <th key={plan.id} style={{ textAlign: 'center', minWidth: '150px' }}>
                        <div style={{ fontWeight: 800, color: 'var(--ab-text)' }}>{plan.name}</div>
                        <div style={{ fontSize: '10.5px', textTransform: 'uppercase', color: isDoctor ? '#3b82f6' : '#8b5cf6', marginTop: '2px' }}>
                          {plan.tier} • {plan.target_entity}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--ab-text-dim)', fontWeight: 500 }}>
                          ৳{Number(plan.price).toLocaleString()}
                        </div>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {filteredMatrix.map(row => (
                  <tr key={row.feature_key}>
                    <td style={{ position: 'sticky', left: 0, zIndex: 1, background: 'var(--ab-card)' }}>
                      <div style={{ fontWeight: 700, color: 'var(--ab-text)', fontSize: '13.5px' }}>{row.feature_name}</div>
                      <div style={{ fontFamily: 'monospace', fontSize: '11px', color: 'var(--ab-text-dim)', marginTop: '2px' }}>
                        {row.feature_key}
                      </div>
                    </td>

                    {filteredPlans.map(plan => {
                      const pf = row.plans[plan.id] || { is_enabled: false, quota_limit: -1 }
                      const canManage = hasPermission('billing.plans.manage')
                      return (
                        <td key={plan.id} style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                            <button
                              type="button"
                              onClick={() => handleToggle(row.feature_key, plan.id)}
                              disabled={!canManage}
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '8px',
                                border: 'none',
                                cursor: canManage ? 'pointer' : 'not-allowed',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'all 0.15s ease',
                                background: pf.is_enabled ? 'rgba(0, 184, 117, 0.15)' : 'var(--ab-pill-bg)',
                                color: pf.is_enabled ? '#00b875' : 'var(--ab-text-dim)',
                                opacity: canManage ? 1 : 0.6,
                              }}
                              title={!canManage ? 'Insufficient permissions' : pf.is_enabled ? 'Feature Enabled (click to disable)' : 'Feature Disabled (click to enable)'}
                              aria-label={`${pf.is_enabled ? 'Disable' : 'Enable'} ${row.feature_name} for ${plan.name}`}
                              aria-pressed={pf.is_enabled}
                            >
                              {pf.is_enabled ? <Check size={16} strokeWidth={3} /> : <X size={15} />}
                            </button>

                            {pf.is_enabled && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <input
                                  type="number"
                                  title="Enter quota limit or -1 for unlimited"
                                  aria-label={`Quota for ${row.feature_name} on ${plan.name}`}
                                  value={pf.quota_limit}
                                  onChange={e => handleLimitChange(row.feature_key, plan.id, e.target.value)}
                                  disabled={!canManage}
                                  style={{
                                    width: '64px',
                                    textAlign: 'center',
                                    fontSize: '11.5px',
                                    fontWeight: 700,
                                    padding: '4px 6px',
                                    borderRadius: '6px',
                                    border: '1px solid var(--ab-input-border)',
                                    background: 'var(--ab-input-bg)',
                                    color: pf.quota_limit === -1 ? '#00b875' : 'var(--ab-text)',
                                  }}
                                />
                                {pf.quota_limit === -1 && (
                                  <span style={{ fontSize: '10px', fontWeight: 800, color: '#00b875' }}>∞</span>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>

            </table>
          </div>

          {/* Native Mobile Feature Control Cards */}
          <div className="ab-mx-mobile-list">
            {filteredMatrix.length === 0 ? (
              <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--ab-text-muted)', fontSize: '13px' }}>
                কোনো মিল পাওয়া যায়নি
              </div>
            ) : (
              filteredMatrix.map((row) => {
                const enabledCount = filteredPlans.filter((p) => row.plans[p.id]?.is_enabled).length
                const canManage = hasPermission('billing.plans.manage')

                return (
                  <div key={row.feature_key} className="ab-mx-mob-card">
                    <div className="ab-mx-mob-head">
                      <div style={{ minWidth: 0 }}>
                        <div className="ab-mx-mob-fname">{row.feature_name}</div>
                        <div className="ab-mx-mob-fkey">{row.feature_key}</div>
                      </div>
                      <span className="ab-mx-mob-count">
                        {enabledCount}/{filteredPlans.length} চালু
                      </span>
                    </div>

                    <div className="ab-mx-mob-plans">
                      {filteredPlans.map((plan) => {
                        const pf = row.plans[plan.id] || { is_enabled: false, quota_limit: -1 }
                        const isDoctor = (plan.target_entity || '').toLowerCase() === 'doctor'
                        return (
                          <div key={plan.id} className={`ab-mx-mob-plan-row ${pf.is_enabled ? 'is-on' : ''}`}>
                            <div className="ab-mx-mob-plan-info">
                              <div className="ab-mx-mob-plan-name">{plan.name}</div>
                              <div className="ab-mx-mob-plan-meta">
                                <span style={{ color: isDoctor ? '#3b82f6' : '#8b5cf6', fontWeight: 700, textTransform: 'uppercase' }}>
                                  {plan.tier} • {isDoctor ? 'ডাক্তার' : 'হাসপাতাল'}
                                </span>
                                <span>• ৳{Number(plan.price).toLocaleString()}</span>
                              </div>
                            </div>

                            <div className="ab-mx-mob-controls">
                              {pf.is_enabled && (
                                <div className="ab-mx-mob-quota-wrap">
                                  <input
                                    type="number"
                                    title="Enter quota limit or -1 for unlimited"
                                    aria-label={`Quota for ${row.feature_name} on ${plan.name}`}
                                    value={pf.quota_limit}
                                    onChange={(e) => handleLimitChange(row.feature_key, plan.id, e.target.value)}
                                    disabled={!canManage}
                                    className={`ab-mx-mob-quota-input ${pf.quota_limit === -1 ? 'is-inf' : ''}`}
                                  />
                                  {pf.quota_limit === -1 && <span className="ab-mx-mob-inf">∞</span>}
                                </div>
                              )}
                              <button
                                type="button"
                                onClick={() => handleToggle(row.feature_key, plan.id)}
                                disabled={!canManage}
                                className={`ab-mx-mob-toggle ${pf.is_enabled ? 'is-on' : ''}`}
                                aria-pressed={pf.is_enabled}
                              >
                                {pf.is_enabled ? <Check size={15} strokeWidth={3} /> : <X size={14} />}
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      <style>{`
        .ab-mx-mobile-list {
          display: none;
        }
        @media (max-width: 640px) {
          .ab-mx-page {
            padding: 0 0 28px !important;
          }
          .ab-mx-header {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 10px !important;
            margin-bottom: 12px !important;
          }
          .ab-mx-title {
            font-size: 1.08rem !important;
            line-height: 1.3 !important;
            flex-wrap: wrap !important;
            gap: 6px !important;
          }
          .ab-mx-title .ab-title-badge {
            font-size: 10px !important;
            padding: 2px 7px !important;
          }
          .ab-mx-subtitle {
            font-size: 11.5px !important;
            line-height: 1.4 !important;
            margin-top: 4px !important;
          }
          .ab-mx-header-actions {
            width: 100% !important;
            display: flex !important;
            align-items: center !important;
            gap: 8px !important;
          }
          .ab-mx-header-actions .ab-btn-refresh {
            width: 38px !important;
            height: 38px !important;
            flex-shrink: 0 !important;
          }
          .ab-mx-save-btn {
            flex: 1 1 auto !important;
            height: 38px !important;
            justify-content: center !important;
            font-size: 12.5px !important;
          }
          .ab-mx-page .abt-quick-nav {
            margin-bottom: 14px !important;
            padding: 4px 2px 10px 2px !important;
          }
          .ab-mx-page .abt-nav-link {
            padding: 6px 11px !important;
            font-size: 11.5px !important;
          }

          /* 2x2 KPI Deck */
          .ab-mx-page .ab-kpi-deck {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 8px !important;
            margin-bottom: 14px !important;
          }
          .ab-mx-page .ab-kpi-card {
            padding: 10px 11px !important;
            border-radius: 12px !important;
          }
          .ab-mx-page .ab-kpi-label {
            font-size: 10px !important;
            gap: 4px !important;
          }
          .ab-mx-page .ab-kpi-value {
            font-size: 1.35rem !important;
            margin: 4px 0 2px !important;
          }
          .ab-mx-page .ab-kpi-footnote {
            font-size: 10px !important;
            line-height: 1.3 !important;
          }

          /* Toolbar */
          .ab-mx-page .ab-toolbar {
            gap: 8px !important;
            margin-bottom: 12px !important;
          }
          .ab-mx-page .ab-segmented-group {
            width: 100% !important;
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
            gap: 3px !important;
            padding: 3px !important;
          }
          .ab-mx-page .ab-segmented-btn {
            width: 100% !important;
            justify-content: center !important;
            padding: 7px 4px !important;
            font-size: 10.5px !important;
            white-space: nowrap !important;
          }
          .ab-mx-page .ab-search-box {
            width: 100% !important;
          }

          /* Swap Sticky Wide Matrix Table for Clean Feature Cards */
          .ab-mx-desktop-table {
            display: none !important;
          }
          .ab-mx-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
            padding: 10px;
          }
          .ab-mx-mob-card {
            background: var(--ab-card, #ffffff);
            border: 1px solid var(--ab-border, #e2e8f0);
            border-radius: 13px;
            overflow: hidden;
            box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
          }
          .ab-mx-mob-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 10px 12px;
            background: var(--ab-card-header, #f8fafc);
            border-bottom: 1px solid var(--ab-border, #e2e8f0);
          }
          .ab-mx-mob-fname {
            font-size: 13.5px;
            font-weight: 800;
            color: var(--ab-text, #0f172a);
            line-height: 1.25;
          }
          .ab-mx-mob-fkey {
            font-family: monospace;
            font-size: 10.5px;
            color: var(--ab-text-dim, #64748b);
            margin-top: 1px;
          }
          .ab-mx-mob-count {
            font-size: 10px;
            font-weight: 800;
            padding: 3px 8px;
            border-radius: 999px;
            background: rgba(0, 184, 117, 0.12);
            color: #009661;
            white-space: nowrap;
            flex-shrink: 0;
          }
          .ab-mx-mob-plans {
            display: flex;
            flex-direction: column;
          }
          .ab-mx-mob-plan-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 9px 12px;
            border-bottom: 1px solid var(--ab-border, #f1f5f9);
          }
          .ab-mx-mob-plan-row:last-child {
            border-bottom: none;
          }
          .ab-mx-mob-plan-row.is-on {
            background: rgba(0, 184, 117, 0.025);
          }
          .ab-mx-mob-plan-info {
            min-width: 0;
            flex: 1 1 auto;
          }
          .ab-mx-mob-plan-name {
            font-size: 12.5px;
            font-weight: 700;
            color: var(--ab-text, #0f172a);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .ab-mx-mob-plan-meta {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 4px;
            font-size: 10px;
            color: var(--ab-text-dim, #64748b);
            margin-top: 2px;
          }
          .ab-mx-mob-controls {
            display: flex;
            align-items: center;
            gap: 7px;
            flex-shrink: 0;
          }
          .ab-mx-mob-quota-wrap {
            position: relative;
            display: inline-flex;
            align-items: center;
            gap: 3px;
          }
          .ab-mx-mob-quota-input {
            width: 58px;
            height: 30px;
            text-align: center;
            font-size: 11.5px;
            font-weight: 800;
            padding: 3px 5px;
            border-radius: 7px;
            border: 1px solid var(--ab-input-border, #cbd5e1);
            background: var(--ab-input-bg, #ffffff);
            color: var(--ab-text, #0f172a);
          }
          .ab-mx-mob-quota-input.is-inf {
            color: #00b875;
            border-color: rgba(0, 184, 117, 0.4);
          }
          .ab-mx-mob-inf {
            font-size: 11px;
            font-weight: 800;
            color: #00b875;
          }
          .ab-mx-mob-toggle {
            width: 32px;
            height: 32px;
            border-radius: 8px;
            border: 1px solid var(--ab-border, #e2e8f0);
            background: var(--ab-pill-bg, #f1f5f9);
            color: var(--ab-text-dim, #64748b);
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
          }
          .ab-mx-mob-toggle.is-on {
            background: rgba(0, 184, 117, 0.16);
            border-color: rgba(0, 184, 117, 0.35);
            color: #00b875;
          }
        }
      `}</style>
    </div>
  )
}
