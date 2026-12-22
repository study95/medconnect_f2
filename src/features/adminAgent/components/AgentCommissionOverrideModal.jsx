import React, { useState, useEffect, useRef } from 'react'
import { X, Percent, Save, RotateCcw, RefreshCw, Stethoscope, Building2, Gift } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  useAdminAgentCommissionOverrides,
  useSaveAgentCommissionOverrides,
} from '../useAdminAgentQueries'

export default function AgentCommissionOverrideModal({ agent, isOpen, onClose, onSaved }) {
  const {
    overrideData,
    dataUpdatedAt,
    isLoading: loading,
    isError,
    error,
  } = useAdminAgentCommissionOverrides(isOpen ? agent?.id : null, {
    enabled: Boolean(isOpen && agent?.id),
  })
  const saveOverridesMutation = useSaveAgentCommissionOverrides()
  const saving = saveOverridesMutation.isPending
  const lastHydratedKeyRef = useRef(null)

  const [onboarding, setOnboarding] = useState({
    doctor: { global_amount: 0, override_amount: '', is_active: true },
    hospital: { global_amount: 0, override_amount: '', is_active: true },
  })
  const [plans, setPlans] = useState([])

  useEffect(() => {
    if (!isOpen) {
      lastHydratedKeyRef.current = null
    }
  }, [isOpen])

  useEffect(() => {
    if (isOpen && isError) {
      toast.error(error?.response?.data?.message || 'Failed to load agent overrides', {
        id: 'agent-overrides-error',
      })
    }
  }, [isOpen, isError, error])

  useEffect(() => {
    if (!isOpen || !agent?.id || !overrideData) return
    const hydrationKey = `${agent.id}:${dataUpdatedAt}`
    if (lastHydratedKeyRef.current === hydrationKey) return
    lastHydratedKeyRef.current = hydrationKey

    const d = overrideData || {}
    setOnboarding({
      doctor: {
        global_amount: d.onboarding?.doctor?.global_amount ?? 0,
        override_amount: d.onboarding?.doctor?.override_amount ?? '',
        is_active: d.onboarding?.doctor?.is_active ?? true,
      },
      hospital: {
        global_amount: d.onboarding?.hospital?.global_amount ?? 0,
        override_amount: d.onboarding?.hospital?.override_amount ?? '',
        is_active: d.onboarding?.hospital?.is_active ?? true,
      },
    })
    setPlans(
      (d.plans || []).map((p) => ({
        ...p,
        override_reward_value: p.override_reward_value ?? '',
      }))
    )
  }, [isOpen, agent?.id, overrideData, dataUpdatedAt])

  if (!isOpen || !agent) return null

  const handlePlanChange = (planId, field, value) => {
    setPlans((prev) =>
      prev.map((p) => (p.plan_id === planId ? { ...p, [field]: value } : p))
    )
  }

  const handleResetAll = () => {
    setOnboarding((prev) => ({
      doctor: { ...prev.doctor, override_amount: '' },
      hospital: { ...prev.hospital, override_amount: '' },
    }))
    setPlans((prev) => prev.map((p) => ({ ...p, override_reward_value: '' })))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    for (const p of plans) {
      if (p.override_reward_value !== '' && p.override_reward_value !== null) {
        const num = Number(p.override_reward_value)
        if (num < 0) {
          toast.error(`${p.name}: Commission cannot be negative`)
          return
        }
        if ((p.override_reward_type || 'percentage') === 'percentage' && num > 100) {
          toast.error(`${p.name}: Percentage cannot exceed 100%`)
          return
        }
      }
    }

    try {
      await saveOverridesMutation.mutateAsync({
        agentId: agent.id,
        payload: {
          onboarding: {
            doctor: {
              override_amount:
                onboarding.doctor.override_amount === '' ? null : Number(onboarding.doctor.override_amount),
              is_active: Boolean(onboarding.doctor.is_active),
            },
            hospital: {
              override_amount:
                onboarding.hospital.override_amount === '' ? null : Number(onboarding.hospital.override_amount),
              is_active: Boolean(onboarding.hospital.is_active),
            },
          },
          plans: plans.map((p) => ({
            plan_id: p.plan_id,
            override_reward_type: p.override_reward_type || 'percentage',
            override_reward_value:
              p.override_reward_value === '' ? null : Number(p.override_reward_value),
            is_active: Boolean(p.is_active),
          })),
        },
      })
      toast.success(`Custom commission saved for ${agent.user?.name || agent.agent_code}`)
      if (onSaved) onSaved()
      onClose()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save agent overrides')
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1050,
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="acom-modal-box"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 780,
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 16,
          background: 'var(--admin-card-bg, #FFFFFF)',
          border: '1px solid var(--admin-border, #E2E8F0)',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.25)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          className="acom-modal-header"
          style={{
            padding: '16px 22px',
            borderBottom: '1px solid var(--admin-border, #E2E8F0)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div className="acom-header-left" style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
            <div
              className="acom-header-icon"
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'rgba(5, 150, 105, 0.12)',
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Percent size={18} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <h3 className="acom-header-title" style={{ margin: 0, fontSize: 16, fontWeight: 800, color: 'var(--admin-text, #0F172A)', lineHeight: 1.25 }}>
                Custom Commission — {agent.user?.name || 'Agent'}
              </h3>
              <p className="acom-header-sub" style={{ margin: '2px 0 0', fontSize: 12, color: '#64748B', lineHeight: 1.35 }}>
                Code: <strong>{agent.public_id || agent.agent_code}</strong> • Leave any field blank to use the Global Default rate
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#64748B',
              cursor: 'pointer',
              padding: 4,
              flexShrink: 0,
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}>
          <div className="acom-modal-body" style={{ padding: 20, overflowY: 'auto', flex: 1 }}>
            {loading ? (
              <div style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>
                <RefreshCw size={22} className="animate-spin" style={{ margin: '0 auto 8px' }} />
                Loading overrides...
              </div>
            ) : (
              <>
                {/* Registration Bonus Overrides */}
                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 13.5, marginBottom: 10, color: 'var(--admin-text, #0F172A)' }}>
                    <Gift size={16} color="#059669" />
                    Registration Bonus Override (৳ BDT)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    {[
                      { key: 'doctor', label: 'Doctor Registration', icon: <Stethoscope size={14} color="#0284C7" /> },
                      { key: 'hospital', label: 'Hospital Registration', icon: <Building2 size={14} color="#7C3AED" /> },
                    ].map((item) => (
                      <div
                        key={item.key}
                        style={{
                          padding: 12,
                          borderRadius: 10,
                          border: '1px solid var(--admin-border, #E2E8F0)',
                          background: 'var(--admin-bg, #F8FAFC)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700 }}>
                            {item.icon}
                            {item.label}
                          </span>
                          <span style={{ color: '#64748B' }}>
                            Global: ৳{onboarding[item.key].global_amount}
                          </span>
                        </div>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          placeholder={`Use global (৳${onboarding[item.key].global_amount})`}
                          value={onboarding[item.key].override_amount}
                          onChange={(e) =>
                            setOnboarding((prev) => ({
                              ...prev,
                              [item.key]: { ...prev[item.key], override_amount: e.target.value },
                            }))
                          }
                          style={{
                            width: '100%',
                            height: 36,
                            padding: '0 10px',
                            borderRadius: 8,
                            border: '1px solid var(--admin-border, #CBD5E1)',
                            background: 'var(--admin-card-bg, #FFFFFF)',
                            color: 'var(--admin-text, #0F172A)',
                            fontSize: 13,
                            fontWeight: 700,
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Package-Wise Overrides */}
                <div>
                  <div style={{ fontWeight: 800, fontSize: 13.5, marginBottom: 10, color: 'var(--admin-text, #0F172A)' }}>
                    Package-Wise Purchase &amp; Renewal Override
                  </div>

                  {/* Mobile Plan Override Cards (≤ 640px) */}
                  <div className="acom-plan-mobile-list">
                    {plans.map((p) => (
                      <div key={p.plan_id} className="acom-plan-mobile-card">
                        <div className="acom-plan-mobile-top">
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontWeight: 800, fontSize: 13.5, color: 'var(--admin-text, #0F172A)', lineHeight: 1.25 }}>
                              {p.name}
                            </div>
                            <span style={{ fontSize: 10, textTransform: 'uppercase', color: p.target_entity === 'hospital' ? '#7C3AED' : '#0284C7', fontWeight: 800 }}>
                              {p.target_entity}
                            </span>
                          </div>
                          <span className="acom-global-pill">
                            Global: {p.global_reward_type === 'percentage' ? `${p.global_reward_value}%` : `৳${p.global_reward_value}`}
                          </span>
                        </div>

                        <div className="acom-plan-mobile-inputs">
                          <div>
                            <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: 4 }}>
                              Type
                            </label>
                            <select
                              value={p.override_reward_type || 'percentage'}
                              onChange={(e) => handlePlanChange(p.plan_id, 'override_reward_type', e.target.value)}
                              style={{
                                width: '100%',
                                height: 34,
                                padding: '0 8px',
                                borderRadius: 7,
                                border: '1px solid var(--admin-border, #CBD5E1)',
                                background: 'var(--admin-card-bg, #FFFFFF)',
                                color: 'var(--admin-text, #0F172A)',
                                fontSize: 12,
                                fontWeight: 600,
                                boxSizing: 'border-box',
                              }}
                            >
                              <option value="percentage">% Percent</option>
                              <option value="fixed">৳ BDT</option>
                            </select>
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: 4 }}>
                              Custom Override
                            </label>
                            <input
                              type="number"
                              min="0"
                              max={(p.override_reward_type || 'percentage') === 'percentage' ? 100 : 1000000}
                              step="0.5"
                              placeholder="Use global"
                              value={p.override_reward_value}
                              onChange={(e) => handlePlanChange(p.plan_id, 'override_reward_value', e.target.value)}
                              style={{
                                width: '100%',
                                height: 34,
                                padding: '0 8px',
                                borderRadius: 7,
                                border: '1px solid var(--admin-border, #CBD5E1)',
                                background: 'var(--admin-card-bg, #FFFFFF)',
                                color: 'var(--admin-text, #0F172A)',
                                fontSize: 12.5,
                                fontWeight: 700,
                                textAlign: 'right',
                                boxSizing: 'border-box',
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="acom-plan-desktop-table" style={{ border: '1px solid var(--admin-border, #E2E8F0)', borderRadius: 10, overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                      <thead>
                        <tr style={{ background: 'var(--admin-bg, #F8FAFC)', color: '#64748B', fontSize: 11, textTransform: 'uppercase' }}>
                          <th style={{ textAlign: 'left', padding: '10px 12px' }}>Package</th>
                          <th style={{ textAlign: 'right', padding: '10px 10px' }}>Global Rate</th>
                          <th style={{ textAlign: 'center', padding: '10px 10px' }}>Type</th>
                          <th style={{ textAlign: 'right', padding: '10px 12px' }}>Custom Override</th>
                        </tr>
                      </thead>
                      <tbody>
                        {plans.map((p) => (
                          <tr key={p.plan_id} style={{ borderTop: '1px solid var(--admin-border, #E2E8F0)' }}>
                            <td style={{ padding: '10px 12px' }}>
                              <div style={{ fontWeight: 700, color: 'var(--admin-text, #0F172A)' }}>{p.name}</div>
                              <span style={{ fontSize: 10.5, textTransform: 'uppercase', color: p.target_entity === 'hospital' ? '#7C3AED' : '#0284C7', fontWeight: 700 }}>
                                {p.target_entity}
                              </span>
                            </td>
                            <td style={{ padding: '10px', textAlign: 'right', color: '#64748B', fontWeight: 600 }}>
                              {p.global_reward_type === 'percentage' ? `${p.global_reward_value}%` : `৳${p.global_reward_value}`}
                            </td>
                            <td style={{ padding: '10px', textAlign: 'center' }}>
                              <select
                                value={p.override_reward_type || 'percentage'}
                                onChange={(e) => handlePlanChange(p.plan_id, 'override_reward_type', e.target.value)}
                                style={{
                                  height: 32,
                                  padding: '0 8px',
                                  borderRadius: 6,
                                  border: '1px solid var(--admin-border, #CBD5E1)',
                                  background: 'var(--admin-card-bg, #FFFFFF)',
                                  color: 'var(--admin-text, #0F172A)',
                                  fontSize: 12,
                                }}
                              >
                                <option value="percentage">%</option>
                                <option value="fixed">৳ BDT</option>
                              </select>
                            </td>
                            <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                              <input
                                type="number"
                                min="0"
                                max={(p.override_reward_type || 'percentage') === 'percentage' ? 100 : 1000000}
                                step="0.5"
                                placeholder="Use global"
                                value={p.override_reward_value}
                                onChange={(e) => handlePlanChange(p.plan_id, 'override_reward_value', e.target.value)}
                                style={{
                                  width: 110,
                                  height: 32,
                                  padding: '0 8px',
                                  borderRadius: 6,
                                  border: '1px solid var(--admin-border, #CBD5E1)',
                                  background: 'var(--admin-card-bg, #FFFFFF)',
                                  color: 'var(--admin-text, #0F172A)',
                                  fontWeight: 700,
                                  textAlign: 'right',
                                }}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div
            className="acom-modal-footer"
            style={{
              padding: '14px 22px',
              borderTop: '1px solid var(--admin-border, #E2E8F0)',
              background: 'var(--admin-bg, #F8FAFC)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <button
              type="button"
              className="acom-btn-reset"
              onClick={handleResetAll}
              disabled={saving || loading}
              style={{
                height: 36,
                padding: '0 12px',
                borderRadius: 8,
                border: '1px solid var(--admin-border, #CBD5E1)',
                background: 'transparent',
                color: '#64748B',
                fontWeight: 600,
                fontSize: 12.5,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                whiteSpace: 'nowrap',
              }}
            >
              <RotateCcw size={14} style={{ flexShrink: 0 }} />
              Reset All to Global
            </button>

            <div className="acom-footer-right" style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="acom-btn-cancel"
                onClick={onClose}
                style={{
                  height: 36,
                  padding: '0 16px',
                  borderRadius: 8,
                  border: '1px solid var(--admin-border, #CBD5E1)',
                  background: 'var(--admin-card-bg, #FFFFFF)',
                  color: 'var(--admin-text, #0F172A)',
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="acom-btn-save"
                disabled={saving || loading}
                style={{
                  height: 36,
                  padding: '0 18px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#059669',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: saving ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  whiteSpace: 'nowrap',
                }}
              >
                {saving ? <RefreshCw size={14} className="animate-spin" style={{ flexShrink: 0 }} /> : <Save size={14} style={{ flexShrink: 0 }} />}
                <span>{saving ? 'Saving...' : 'Save Overrides'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .acom-plan-mobile-list {
          display: none !important;
        }

        @media (max-width: 640px) {
          .acom-modal-box {
            border-radius: 16px !important;
          }
          .acom-modal-header {
            padding: 13px 14px !important;
            align-items: flex-start !important;
          }
          .acom-header-left {
            align-items: flex-start !important;
          }
          .acom-header-icon {
            width: 34px !important;
            height: 34px !important;
            margin-top: 2px;
          }
          .acom-header-title {
            font-size: 14.5px !important;
          }
          .acom-header-sub {
            font-size: 11px !important;
          }
          .acom-modal-body {
            padding: 14px !important;
          }
          .acom-plan-desktop-table {
            display: none !important;
          }
          .acom-plan-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 8px;
          }
          .acom-plan-mobile-card {
            display: flex;
            flex-direction: column;
            gap: 8px;
            padding: 10px 11px;
            border-radius: 10px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
          }
          .acom-plan-mobile-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
          }
          .acom-global-pill {
            font-size: 10.5px;
            font-weight: 700;
            color: #475569;
            background: var(--admin-card-bg, #ffffff);
            border: 1px solid var(--admin-border, #e2e8f0);
            padding: 2px 8px;
            border-radius: 999px;
            white-space: nowrap;
            flex-shrink: 0;
          }
          .acom-plan-mobile-inputs {
            display: grid;
            grid-template-columns: 0.9fr 1.1fr;
            gap: 8px;
            padding-top: 7px;
            border-top: 1px dashed var(--admin-border, #e2e8f0);
          }
          .acom-modal-footer {
            padding: 10px 14px 12px !important;
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 8px !important;
          }
          .acom-btn-reset {
            width: 100% !important;
            height: 34px !important;
            font-size: 12px !important;
          }
          .acom-footer-right {
            display: grid !important;
            grid-template-columns: 1fr 1.6fr !important;
            gap: 8px !important;
            width: 100%;
          }
          .acom-btn-cancel,
          .acom-btn-save {
            width: 100% !important;
            height: 38px !important;
            padding: 0 12px !important;
            font-size: 12.5px !important;
          }
        }
      `}} />
    </div>
  )
}
