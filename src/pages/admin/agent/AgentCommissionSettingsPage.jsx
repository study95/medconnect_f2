import React, { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  Percent,
  Save,
  RefreshCw,
  Stethoscope,
  Building2,
  Gift,
  Info,
  CheckCircle2,
  AlertCircle,
  Users,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  useAdminCommissionConfig,
  useSaveGlobalCommissionConfig,
} from '../../../features/adminAgent/useAdminAgentQueries'

export default function AgentCommissionSettingsPage() {
  const {
    config,
    dataUpdatedAt,
    isLoading: loading,
    isFetching,
    isError,
    error,
    refetch: loadConfig,
  } = useAdminCommissionConfig()

  const saveMutation = useSaveGlobalCommissionConfig()
  const saving = saveMutation.isPending
  const lastHydratedAtRef = useRef(0)

  const [onboarding, setOnboarding] = useState({
    doctor: { amount: 0, is_active: true },
    hospital: { amount: 0, is_active: true },
  })
  const [entityDefaults, setEntityDefaults] = useState({
    doctor: { reward_value: 0, is_active: true },
    hospital: { reward_value: 0, is_active: true },
  })
  const [plans, setPlans] = useState([])

  useEffect(() => {
    if (isError) {
      toast.error(error?.response?.data?.message || 'Failed to load commission settings', {
        id: 'commission-config-error',
      })
    }
  }, [isError, error])

  useEffect(() => {
    if (!config || dataUpdatedAt === lastHydratedAtRef.current) return
    lastHydratedAtRef.current = dataUpdatedAt
    if (config.onboarding) {
      setOnboarding({
        doctor: {
          amount: config.onboarding.doctor?.amount ?? 0,
          is_active: config.onboarding.doctor?.is_active ?? true,
        },
        hospital: {
          amount: config.onboarding.hospital?.amount ?? 0,
          is_active: config.onboarding.hospital?.is_active ?? true,
        },
      })
    }
    if (config.entity_defaults) {
      setEntityDefaults({
        doctor: {
          reward_value: config.entity_defaults.doctor?.reward_value ?? 0,
          is_active: config.entity_defaults.doctor?.is_active ?? true,
        },
        hospital: {
          reward_value: config.entity_defaults.hospital?.reward_value ?? 0,
          is_active: config.entity_defaults.hospital?.is_active ?? true,
        },
      })
    }
    setPlans(Array.isArray(config.plans) ? config.plans : [])
  }, [config, dataUpdatedAt])

  const handlePlanChange = (planId, field, value) => {
    setPlans((prev) =>
      prev.map((p) => (p.plan_id === planId ? { ...p, [field]: value } : p))
    )
  }

  const handleSave = async (e) => {
    e.preventDefault()

    for (const p of plans) {
      const val = Number(p.reward_value || 0)
      if (val < 0) {
        toast.error(`${p.name}: Commission value cannot be negative`)
        return
      }
      if (p.reward_type === 'percentage' && val > 100) {
        toast.error(`${p.name}: Percentage cannot exceed 100%`)
        return
      }
    }

    try {
      await saveMutation.mutateAsync({
        onboarding: {
          doctor: {
            amount: Number(onboarding.doctor.amount || 0),
            is_active: Boolean(onboarding.doctor.is_active),
          },
          hospital: {
            amount: Number(onboarding.hospital.amount || 0),
            is_active: Boolean(onboarding.hospital.is_active),
          },
        },
        entity_defaults: {
          doctor: {
            reward_value: Number(entityDefaults.doctor.reward_value || 0),
            is_active: Boolean(entityDefaults.doctor.is_active),
          },
          hospital: {
            reward_value: Number(entityDefaults.hospital.reward_value || 0),
            is_active: Boolean(entityDefaults.hospital.is_active),
          },
        },
        plans: plans.map((p) => ({
          plan_id: p.plan_id,
          reward_type: p.reward_type || 'percentage',
          reward_value: Number(p.reward_value || 0),
          is_active: Boolean(p.is_active),
        })),
      })
      toast.success('Global commission rules saved successfully')
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save commission rules')
    }
  }

  const doctorPlans = plans.filter((p) => p.target_entity === 'doctor')
  const hospitalPlans = plans.filter((p) => p.target_entity === 'hospital')

  const renderPlanTable = (title, icon, items, fallbackKey) => (
    <div
      className="admin-card ac-plan-section"
      style={{
        background: 'var(--admin-card-bg, #FFFFFF)',
        border: '1px solid var(--admin-border, #E2E8F0)',
        borderRadius: 14,
        overflow: 'hidden',
        marginBottom: 22,
      }}
    >
      <div
        className="ac-plan-header"
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--admin-border, #E2E8F0)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, minWidth: 0, flex: '1 1 240px' }}>
          <span style={{ flexShrink: 0, marginTop: 2 }}>{icon}</span>
          <div style={{ minWidth: 0 }}>
            <h3 className="ac-section-title" style={{ margin: 0, fontSize: 15.5, fontWeight: 800, color: 'var(--admin-text, #0F172A)', lineHeight: 1.3 }}>
              {title}
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--admin-text-muted, #64748B)', lineHeight: 1.4 }}>
              Paid on initial purchase and every confirmed renewal (online auto or admin-approved offline)
            </p>
          </div>
        </div>

        <div className="ac-fallback-box" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
          <span style={{ color: 'var(--admin-text-muted, #64748B)', fontWeight: 600 }}>Default Fallback %:</span>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <input
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={entityDefaults[fallbackKey].reward_value}
              onChange={(e) =>
                setEntityDefaults((prev) => ({
                  ...prev,
                  [fallbackKey]: { ...prev[fallbackKey], reward_value: e.target.value },
                }))
              }
              style={{
                width: 78,
                height: 34,
                padding: '0 10px',
                borderRadius: 8,
                border: '1px solid var(--admin-border, #CBD5E1)',
                background: 'var(--admin-bg, #F8FAFC)',
                color: 'var(--admin-text, #0F172A)',
                fontWeight: 700,
                textAlign: 'right',
                boxSizing: 'border-box',
              }}
            />
            <span style={{ fontWeight: 700, color: 'var(--admin-text-muted, #64748B)' }}>%</span>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <div style={{ padding: 28, textAlign: 'center', color: '#64748B', fontSize: 13 }}>
          No billing plans found for this category.
        </div>
      ) : (
        <>
        {/* Mobile Plan Cards (≤ 640px) */}
        <div className="ac-plan-mobile-list">
          {items.map((plan) => (
            <div key={plan.plan_id} className="ac-plan-mobile-card">
              <div className="ac-plan-mobile-top">
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--admin-text, #0F172A)', lineHeight: 1.25 }}>
                    {plan.name}
                  </div>
                  {plan.name_bn && (
                    <div style={{ fontSize: 11.5, color: 'var(--admin-text-muted, #64748B)', marginTop: 2 }}>
                      {plan.name_bn}
                    </div>
                  )}
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: '#0284C7', marginTop: 4 }}>
                    ৳{Number(plan.price_monthly || 0).toLocaleString()}/mo • ৳{Number(plan.price_annual || 0).toLocaleString()}/yr
                  </div>
                </div>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, fontWeight: 700, color: plan.is_active ? '#059669' : '#64748B', cursor: 'pointer', flexShrink: 0, margin: 0, padding: '4px 8px', borderRadius: 8, background: plan.is_active ? 'rgba(16, 185, 129, 0.1)' : 'var(--admin-card-bg, #ffffff)', border: `1px solid ${plan.is_active ? 'rgba(16, 185, 129, 0.25)' : 'var(--admin-border, #e2e8f0)'}` }}>
                  <input
                    type="checkbox"
                    checked={Boolean(plan.is_active)}
                    onChange={(e) => handlePlanChange(plan.plan_id, 'is_active', e.target.checked)}
                    style={{ width: 15, height: 15, accentColor: '#059669', cursor: 'pointer', margin: 0 }}
                  />
                  Active
                </label>
              </div>

              <div className="ac-plan-mobile-inputs">
                <div>
                  <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: 'var(--admin-text-muted, #64748B)', textTransform: 'uppercase', marginBottom: 4 }}>
                    Reward Type
                  </label>
                  <select
                    value={plan.reward_type || 'percentage'}
                    onChange={(e) => handlePlanChange(plan.plan_id, 'reward_type', e.target.value)}
                    style={{
                      width: '100%',
                      height: 36,
                      padding: '0 8px',
                      borderRadius: 8,
                      border: '1px solid var(--admin-border, #CBD5E1)',
                      background: 'var(--admin-card-bg, #FFFFFF)',
                      color: 'var(--admin-text, #0F172A)',
                      fontSize: 12,
                      fontWeight: 600,
                      boxSizing: 'border-box',
                    }}
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed (৳ BDT)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: 'var(--admin-text-muted, #64748B)', textTransform: 'uppercase', marginBottom: 4 }}>
                    Commission Value
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <input
                      type="number"
                      min="0"
                      max={plan.reward_type === 'percentage' ? 100 : 1000000}
                      step="0.5"
                      value={plan.reward_value}
                      onChange={(e) => handlePlanChange(plan.plan_id, 'reward_value', e.target.value)}
                      style={{
                        width: '100%',
                        minWidth: 0,
                        height: 36,
                        padding: '0 10px',
                        borderRadius: 8,
                        border: '1.5px solid var(--admin-border, #CBD5E1)',
                        background: 'var(--admin-card-bg, #FFFFFF)',
                        color: 'var(--admin-text, #0F172A)',
                        fontWeight: 700,
                        fontSize: 13,
                        textAlign: 'right',
                        boxSizing: 'border-box',
                      }}
                    />
                    <span style={{ fontWeight: 800, fontSize: 13, color: '#059669', flexShrink: 0 }}>
                      {plan.reward_type === 'percentage' ? '%' : '৳'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="ac-plan-desktop-table" style={{ overflowX: 'auto' }}>
          <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--admin-bg, #F8FAFC)', fontSize: 11.5, textTransform: 'uppercase', color: '#64748B' }}>
                <th style={{ textAlign: 'left', padding: '12px 20px' }}>Package / Plan</th>
                <th style={{ textAlign: 'right', padding: '12px 14px' }}>Monthly / Annual</th>
                <th style={{ textAlign: 'center', padding: '12px 14px' }}>Reward Type</th>
                <th style={{ textAlign: 'right', padding: '12px 14px' }}>Commission Value</th>
                <th style={{ textAlign: 'center', padding: '12px 20px' }}>Active</th>
              </tr>
            </thead>
            <tbody>
              {items.map((plan) => (
                <tr key={plan.plan_id} style={{ borderTop: '1px solid var(--admin-border, #E2E8F0)' }}>
                  <td style={{ padding: '14px 20px' }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--admin-text, #0F172A)' }}>
                      {plan.name}
                    </div>
                    {plan.name_bn && (
                      <div style={{ fontSize: 11.5, color: '#64748B' }}>{plan.name_bn}</div>
                    )}
                  </td>
                  <td style={{ padding: '14px', textAlign: 'right', fontSize: 12.5, color: '#475569' }}>
                    ৳{Number(plan.price_monthly || 0).toLocaleString()} / ৳{Number(plan.price_annual || 0).toLocaleString()}
                  </td>
                  <td style={{ padding: '14px', textAlign: 'center' }}>
                    <select
                      value={plan.reward_type || 'percentage'}
                      onChange={(e) => handlePlanChange(plan.plan_id, 'reward_type', e.target.value)}
                      style={{
                        height: 36,
                        padding: '0 10px',
                        borderRadius: 8,
                        border: '1px solid var(--admin-border, #CBD5E1)',
                        background: 'var(--admin-card-bg, #FFFFFF)',
                        color: 'var(--admin-text, #0F172A)',
                        fontSize: 12.5,
                        fontWeight: 600,
                      }}
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed (৳ BDT)</option>
                    </select>
                  </td>
                  <td style={{ padding: '14px', textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <input
                        type="number"
                        min="0"
                        max={plan.reward_type === 'percentage' ? 100 : 1000000}
                        step="0.5"
                        value={plan.reward_value}
                        onChange={(e) => handlePlanChange(plan.plan_id, 'reward_value', e.target.value)}
                        style={{
                          width: 100,
                          height: 36,
                          padding: '0 10px',
                          borderRadius: 8,
                          border: '1.5px solid var(--admin-border, #CBD5E1)',
                          background: 'var(--admin-card-bg, #FFFFFF)',
                          color: 'var(--admin-text, #0F172A)',
                          fontWeight: 700,
                          textAlign: 'right',
                        }}
                      />
                      <span style={{ fontWeight: 700, fontSize: 13, color: '#475569', minWidth: 20 }}>
                        {plan.reward_type === 'percentage' ? '%' : '৳'}
                      </span>
                    </div>
                  </td>
                  <td style={{ padding: '14px 20px', textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(plan.is_active)}
                      onChange={(e) => handlePlanChange(plan.plan_id, 'is_active', e.target.checked)}
                      style={{ width: 17, height: 17, accentColor: '#059669', cursor: 'pointer' }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  )

  return (
    <div className="ac-page-container" style={{ padding: '20px 24px 48px', maxWidth: 1120, margin: '0 auto' }}>
      {/* Page Header */}
      <div
        className="ac-page-header"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
          marginBottom: 22,
        }}
      >
        <div className="ac-header-left" style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: '1 1 240px' }}>
          <div
            className="ac-header-icon"
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #059669, #0284C7)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Percent size={22} />
          </div>
          <div style={{ minWidth: 0 }}>
            <h1 className="ac-header-title" style={{ margin: 0, fontSize: 22, fontWeight: 900, color: 'var(--admin-text, #0F172A)', lineHeight: 1.25 }}>
              Agent Commission Rules
            </h1>
            <p className="ac-header-sub" style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--admin-text-muted, #64748B)' }}>
              Configure registration approval bonuses and package-wise purchase &amp; renewal commissions
            </p>
          </div>
        </div>

        <div className="ac-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link
            to="/admin/agents"
            className="admin-btn admin-btn-sm ac-override-btn"
            style={{
              height: 38,
              padding: '0 14px',
              borderRadius: 10,
              border: '1px solid var(--admin-border, #CBD5E1)',
              background: 'var(--admin-card-bg, #FFFFFF)',
              color: 'var(--admin-text, #0F172A)',
              fontWeight: 700,
              fontSize: 13,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            <Users size={15} />
            Agent-Wise Overrides
          </Link>
          <button
            type="button"
            className="ac-refresh-btn"
            onClick={() => loadConfig()}
            disabled={isFetching}
            style={{
              height: 38,
              padding: '0 12px',
              borderRadius: 10,
              border: '1px solid var(--admin-border, #CBD5E1)',
              background: 'var(--admin-card-bg, #FFFFFF)',
              color: 'var(--admin-text, #0F172A)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              fontWeight: 600,
              fontSize: 13,
              whiteSpace: 'nowrap',
            }}
          >
            <RefreshCw size={15} className={isFetching ? 'animate-spin' : ''} />
            <span className="ac-refresh-label">Refresh</span>
          </button>
        </div>
      </div>

      {/* Info Banner */}
      <div
        className="ac-info-banner"
        style={{
          padding: '13px 16px',
          borderRadius: 12,
          background: 'rgba(2, 132, 199, 0.07)',
          border: '1px solid rgba(2, 132, 199, 0.2)',
          color: '#0369A1',
          fontSize: 12.8,
          display: 'flex',
          alignItems: 'flex-start',
          gap: 10,
          marginBottom: 22,
          lineHeight: 1.55,
        }}
      >
        <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>How Commission Priority Works:</strong> Online gateway payments credit commissions automatically; offline/manual payments credit when Admin approves or marks the invoice paid. Every renewal earns commission. If you set a custom rate for a specific agent from <strong>Agent Directory → Commission</strong>, that agent-specific rate overrides these global defaults.
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 60, textAlign: 'center', color: '#64748B' }}>
          <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 10px' }} />
          Loading commission configuration...
        </div>
      ) : (
        <form onSubmit={handleSave}>
          {/* Section 1: First Registration Bonus */}
          <div
            className="admin-card ac-bonus-card"
            style={{
              background: 'var(--admin-card-bg, #FFFFFF)',
              border: '1px solid var(--admin-border, #E2E8F0)',
              borderRadius: 14,
              padding: 20,
              marginBottom: 22,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 16 }}>
              <Gift size={20} color="#059669" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <h3 className="ac-section-title" style={{ margin: 0, fontSize: 15.5, fontWeight: 800, color: 'var(--admin-text, #0F172A)', lineHeight: 1.3 }}>
                  First Registration Bonus (On Onboarding Approval)
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748B', lineHeight: 1.4 }}>
                  Fixed BDT credited to the agent wallet when Admin approves a new Doctor or Hospital registration. Set 0 to disable bonus.
                </p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
              {[
                { key: 'doctor', label: 'Doctor Registration Bonus (৳ BDT)', icon: <Stethoscope size={16} color="#0284C7" style={{ flexShrink: 0 }} /> },
                { key: 'hospital', label: 'Hospital Registration Bonus (৳ BDT)', icon: <Building2 size={16} color="#7C3AED" style={{ flexShrink: 0 }} /> },
              ].map((item) => (
                <div
                  key={item.key}
                  className="ac-bonus-item"
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    border: '1px solid var(--admin-border, #E2E8F0)',
                    background: 'var(--admin-bg, #F8FAFC)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 13, minWidth: 0 }}>
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, cursor: 'pointer', flexShrink: 0, margin: 0 }}>
                      <input
                        type="checkbox"
                        checked={Boolean(onboarding[item.key].is_active)}
                        onChange={(e) =>
                          setOnboarding((prev) => ({
                            ...prev,
                            [item.key]: { ...prev[item.key], is_active: e.target.checked },
                          }))
                        }
                        style={{ accentColor: '#059669' }}
                      />
                      Active
                    </label>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontWeight: 800, fontSize: 16, color: '#059669' }}>৳</span>
                    <input
                      type="number"
                      min="0"
                      max="1000000"
                      step="1"
                      value={onboarding[item.key].amount}
                      onChange={(e) =>
                        setOnboarding((prev) => ({
                          ...prev,
                          [item.key]: { ...prev[item.key], amount: e.target.value },
                        }))
                      }
                      style={{
                        flex: 1,
                        height: 40,
                        padding: '0 12px',
                        borderRadius: 8,
                        border: '1.5px solid var(--admin-border, #CBD5E1)',
                        background: 'var(--admin-card-bg, #FFFFFF)',
                        color: 'var(--admin-text, #0F172A)',
                        fontSize: 15,
                        fontWeight: 700,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Doctor Packages */}
          {renderPlanTable(
            'Doctor Subscription Packages Commission',
            <Stethoscope size={20} color="#0284C7" />,
            doctorPlans,
            'doctor'
          )}

          {/* Section 3: Hospital Packages */}
          {renderPlanTable(
            'Hospital Subscription Packages Commission',
            <Building2 size={20} color="#7C3AED" />,
            hospitalPlans,
            'hospital'
          )}

          {/* Save Footer */}
          <div className="ac-save-footer" style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
            <button
              type="submit"
              className="ac-save-btn"
              disabled={saving}
              style={{
                height: 44,
                padding: '0 24px',
                borderRadius: 10,
                border: 'none',
                background: 'linear-gradient(135deg, #059669, #047857)',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: 14,
                cursor: saving ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
              }}
            >
              {saving ? <RefreshCw size={16} className="animate-spin" /> : <Save size={16} />}
              <span>{saving ? 'Saving...' : 'Save Global Commission Rules'}</span>
            </button>
          </div>
        </form>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        .ac-plan-mobile-list {
          display: none !important;
        }

        @media (max-width: 768px) {
          .ac-page-container {
            padding: 0 0 28px !important;
          }
        }

        @media (max-width: 640px) {
          .ac-page-header {
            margin-bottom: 14px !important;
            gap: 12px !important;
          }
          .ac-header-left {
            align-items: flex-start !important;
          }
          .ac-header-icon {
            width: 38px !important;
            height: 38px !important;
            border-radius: 10px !important;
            margin-top: 2px;
          }
          .ac-header-title {
            font-size: 18px !important;
          }
          .ac-header-sub {
            font-size: 12px !important;
          }
          .ac-header-actions {
            width: 100%;
            gap: 8px !important;
          }
          .ac-override-btn {
            flex: 1 1 auto !important;
            height: 38px !important;
            font-size: 12.5px !important;
          }
          .ac-refresh-btn {
            width: 38px !important;
            height: 38px !important;
            padding: 0 !important;
            flex-shrink: 0 !important;
          }
          .ac-refresh-label {
            display: none !important;
          }
          .ac-info-banner {
            padding: 11px 12px !important;
            font-size: 12px !important;
            margin-bottom: 14px !important;
          }
          .ac-bonus-card {
            padding: 14px !important;
            margin-bottom: 14px !important;
          }
          .ac-bonus-item {
            padding: 12px !important;
          }
          .ac-section-title {
            font-size: 14.5px !important;
          }
          .ac-plan-section {
            margin-bottom: 14px !important;
          }
          .ac-plan-header {
            padding: 14px !important;
            gap: 10px !important;
          }
          .ac-fallback-box {
            width: 100%;
            justify-content: space-between;
            padding: 8px 10px;
            border-radius: 9px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
            box-sizing: border-box;
          }
          .ac-plan-desktop-table {
            display: none !important;
          }
          .ac-plan-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
            background: var(--admin-card-bg, #ffffff);
          }
          .ac-plan-mobile-card {
            display: flex;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
            border-radius: 12px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
          }
          .ac-plan-mobile-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
          }
          .ac-plan-mobile-inputs {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
            padding-top: 8px;
            border-top: 1px dashed var(--admin-border, #e2e8f0);
          }
          .ac-save-btn {
            width: 100% !important;
          }
        }
      `}} />
    </div>
  )
}
