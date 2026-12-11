// MedicineListPage.jsx — Admin medicine list with search, filter, pagination & bulk delete
import { useState, useEffect, useRef, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  useAdminMedicines,
  useAdminMedicinesPendingCount,
  useAdminMedicineMutations,
  useMedicineCompanies,
} from '../../../features/medicines/useAdminMedicines'
import { Search, ChevronDown, X } from 'lucide-react'
import useDebounce from '../../../hooks/useDebounce'
import useTableUrlFilters from '../../../hooks/useTableUrlFilters'
import DeleteModal from '../../../components/admin/DeleteModal'
import ListToolbar from '../../../components/admin/ListToolbar'
import ImportMedicineCsvModal from './ImportMedicineCsvModal'
import { TableSkeleton } from '../../../components/common/Skeletons'
import EmptyState from '../../../components/common/EmptyState'
import TableFooter from '../../../components/admin/TableFooter'
import { useAuth } from '../../../context/AuthContext'
import { getErrorMessage } from '../../../utils/errorHelper'
import { useActiveDosageTypes } from '../../../features/pharma/useAdminDosageTypes'

const DOSAGE_TYPES = [
  'ALL',
  'Tablet',
  'Capsule',
  'Syrup',
  'Suspension',
  'Injection',
  'Drop',
  'Eye Drop',
  'Ear Drop',
  'Cream',
  'Ointment',
  'Suppository',
  'IV Infusion',
  'Inhaler',
  'Gel',
  'Spray',
  'Nasal Spray',
  'Lotion',
  'Solution',
  'Powder'
]

const dosageColors = {
  TAB: { bg: '#DBEAFE', color: '#2563EB' },
  TABLET: { bg: '#DBEAFE', color: '#2563EB' },
  'TABLET (TAB)': { bg: '#DBEAFE', color: '#2563EB' },
  SYP: { bg: '#FEF3C7', color: '#D97706' },
  SYRUP: { bg: '#FEF3C7', color: '#D97706' },
  'SYRUP (SYP)': { bg: '#FEF3C7', color: '#D97706' },
  DROP: { bg: '#D1FAE5', color: '#059669' },
  DROPS: { bg: '#D1FAE5', color: '#059669' },
  'DROP (DROP)': { bg: '#D1FAE5', color: '#047857' },
  CAP: { bg: '#EDE9FE', color: '#7C3AED' },
  CAPSULE: { bg: '#EDE9FE', color: '#7C3AED' },
  'CAPSULE (CAP)': { bg: '#EDE9FE', color: '#7C3AED' },
  INJ: { bg: '#FEE2E2', color: '#DC2626' },
  INJECTION: { bg: '#FEE2E2', color: '#DC2626' },
  'INJECTION (INJ)': { bg: '#FEE2E2', color: '#DC2626' },
  SUSP: { bg: '#E0F2FE', color: '#0284C7' },
  SUSPENSION: { bg: '#E0F2FE', color: '#0284C7' },
  'SUSPENSION (SUSP)': { bg: '#E0F2FE', color: '#0284C7' },
  SUPP: { bg: '#FCE7F3', color: '#DB2777' },
  SUPPOSITORY: { bg: '#FCE7F3', color: '#DB2777' },
  'SUPPOSITORY (SUPP)': { bg: '#FCE7F3', color: '#DB2777' },
  OINT: { bg: '#F3E8FF', color: '#7E22CE' },
  OINTMENT: { bg: '#F3E8FF', color: '#7E22CE' },
  'OINTMENT (OINT)': { bg: '#F3E8FF', color: '#7E22CE' },
  CREAM: { bg: '#ECFCCB', color: '#4D7C0F' },
  'CREAM (CREAM)': { bg: '#ECFCCB', color: '#4D7C0F' },
  GEL: { bg: '#E0E7FF', color: '#4338CA' },
  'GEL (GEL)': { bg: '#E0E7FF', color: '#4338CA' },
  SPRAY: { bg: '#CCFBF1', color: '#0F766E' },
  'SPRAY (SPRAY)': { bg: '#CCFBF1', color: '#0F766E' },
  INHALER: { bg: '#FEE2E2', color: '#991B1B' },
  'INHALER (INHALER)': { bg: '#FEE2E2', color: '#991B1B' },
}

function TableCheckbox({ checked, indeterminate, onChange, title }) {
  return (
    <label
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        margin: 0,
        position: 'relative',
        userSelect: 'none',
        verticalAlign: 'middle',
      }}
      title={title}
      onClick={(e) => e.stopPropagation()}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        style={{
          position: 'absolute',
          opacity: 0,
          width: 0,
          height: 0,
          margin: 0,
          pointerEvents: 'none',
        }}
      />
      <span
        style={{
          width: 18,
          height: 18,
          borderRadius: 5,
          border: checked || indeterminate ? '1.5px solid #10B981' : '1.5px solid #D1D5DB',
          background: checked || indeterminate ? '#10B981' : '#FFFFFF',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.15s ease-in-out',
          boxShadow: checked || indeterminate ? '0 1px 3px rgba(16, 185, 129, 0.3)' : '0 1px 2px rgba(0,0,0,0.04)',
        }}
      >
        {checked && (
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
        {!checked && indeterminate && (
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        )}
      </span>
    </label>
  )
}

function MedicineDetailModal({ medicine, onClose, onEdit, canEdit, dosageColors, getFullName }) {
  if (!medicine) return null

  const typeColor = dosageColors[medicine.dosage_type] || { bg: '#F1F5F9', color: '#475569' }

  return (
    <div
      className="db-dialog-overlay"
      onClick={onClose}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(15, 23, 42, 0.6)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--admin-card-bg, #ffffff)',
          borderRadius: 16,
          border: '1px solid var(--admin-border, #e2e8f0)',
          maxWidth: 520,
          width: '100%',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.15), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          overflow: 'hidden',
          animation: 'fadeInSlide 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--admin-border, #e2e8f0)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--admin-bg, #f8fafc)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: 'linear-gradient(135deg, #10B981, #059669)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 18,
              }}
            >
              💊
            </div>
            <div>
              <h3
                style={{
                  margin: 0,
                  fontSize: 16,
                  fontWeight: 700,
                  color: 'var(--admin-text, #0f172a)',
                }}
              >
                Medicine Details
              </h3>
              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  color: 'var(--admin-text-muted, #64748b)',
                  marginTop: 2,
                }}
              >
                Medicine #{medicine.id}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              fontSize: 18,
              color: 'var(--admin-text-muted, #64748b)',
              cursor: 'pointer',
              padding: '4px 8px',
              borderRadius: 6,
              lineHeight: 1,
            }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Medicine Title Card (Live Preview Style) */}
          <div
            style={{
              background: 'linear-gradient(135deg, #F0FDF4 0%, #F8FAFC 100%)',
              border: '1.5px solid #BBF7D0',
              borderRadius: 14,
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 2px 8px rgba(16, 185, 129, 0.05)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, flex: 1 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  minWidth: 44,
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, #10B981, #059669)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 22,
                  color: '#FFFFFF',
                  boxShadow: '0 3px 8px rgba(16, 185, 129, 0.25)',
                }}
              >
                💊
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span
                    style={{
                      fontSize: 18,
                      fontWeight: 800,
                      color: 'var(--admin-text, #0F172A)',
                      lineHeight: 1.2,
                    }}
                  >
                    {getFullName(medicine)}
                  </span>
                  {medicine.strength && (
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: '#475569',
                        background: '#F1F5F9',
                        padding: '2px 8px',
                        borderRadius: 6,
                        border: '1px solid #E2E8F0',
                      }}
                    >
                      {medicine.strength}
                    </span>
                  )}
                  {medicine.dosage_type && (
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        background: typeColor.bg,
                        color: typeColor.color,
                        border: `1px solid ${typeColor.border || 'transparent'}`,
                        padding: '2px 8px',
                        borderRadius: 6,
                        letterSpacing: '0.04em',
                      }}
                    >
                      {medicine.dosage_type.replace(/\s*\(.*?\)/, '').trim()}
                    </span>
                  )}
                </div>
                {(medicine.generic_name || medicine.company_name) && (
                  <div
                    style={{
                      fontSize: 12,
                      color: 'var(--admin-text-muted, #64748B)',
                      marginTop: 5,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      flexWrap: 'wrap',
                    }}
                  >
                    {medicine.generic_name && (
                      <span>
                        Generic: <strong style={{ color: 'var(--admin-text, #334155)' }}>{medicine.generic_name}</strong>
                      </span>
                    )}
                    {medicine.generic_name && medicine.company_name && <span>•</span>}
                    {medicine.company_name && (
                      <span>
                        Company: <strong style={{ color: 'var(--admin-text, #334155)' }}>{medicine.company_name}</strong>
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Details Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 12,
            }}
          >
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 10,
                border: '1px solid var(--admin-border, #e2e8f0)',
                background: 'var(--admin-card-bg, #ffffff)',
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'var(--admin-text-muted, #64748b)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: 4,
                }}
              >
                Strength
              </div>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--admin-text, #0f172a)',
                }}
              >
                {medicine.strength || '—'}
              </div>
            </div>

            <div
              style={{
                padding: '12px 14px',
                borderRadius: 10,
                border: '1px solid var(--admin-border, #e2e8f0)',
                background: 'var(--admin-card-bg, #ffffff)',
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'var(--admin-text-muted, #64748b)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: 4,
                }}
              >
                Company / Manufacturer
              </div>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--admin-text, #0f172a)',
                }}
              >
                {medicine.company_name || '—'}
              </div>
            </div>

            <div
              style={{
                padding: '12px 14px',
                borderRadius: 10,
                border: '1px solid var(--admin-border, #e2e8f0)',
                background: 'var(--admin-card-bg, #ffffff)',
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'var(--admin-text-muted, #64748b)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: 4,
                }}
              >
                Dosage Type
              </div>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--admin-text, #0f172a)',
                }}
              >
                {medicine.dosage_type || '—'}
              </div>
            </div>

            <div
              style={{
                padding: '12px 14px',
                borderRadius: 10,
                border: '1px solid var(--admin-border, #e2e8f0)',
                background: 'var(--admin-card-bg, #ffffff)',
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'var(--admin-text-muted, #64748b)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: 4,
                }}
              >
                Database ID
              </div>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--admin-text, #0f172a)',
                }}
              >
                #{medicine.id}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '14px 20px',
            borderTop: '1px solid var(--admin-border, #e2e8f0)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 10,
            background: 'var(--admin-bg, #f8fafc)',
          }}
        >
          <button
            type="button"
            className="admin-btn admin-btn-outline"
            onClick={onClose}
          >
            Close
          </button>
          {canEdit && (
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={() => {
                onClose()
                onEdit(medicine.id)
              }}
            >
              Edit Medicine
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function SearchableCompanyDropdown({ value, onChange, companies = [] }) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const dropdownRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const normalizedCompanies = useMemo(() => {
    return companies.map(c => {
      if (typeof c === 'string') return { name: c, count: null }
      return { name: c.name || '', count: c.count || null }
    }).filter(c => c.name.trim() !== '')
  }, [companies])

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return normalizedCompanies
    const q = searchQuery.toLowerCase().trim()
    return normalizedCompanies.filter(c => c.name.toLowerCase().includes(q))
  }, [normalizedCompanies, searchQuery])

  const handleSelect = (compName) => {
    onChange(compName)
    setIsOpen(false)
    setSearchQuery('')
  }

  const handleClear = (e) => {
    e.stopPropagation()
    onChange('')
    setSearchQuery('')
  }

  return (
    <div ref={dropdownRef} style={{ position: 'relative', minWidth: 200, maxWidth: 300, flex: '1 1 200px' }}>
      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>
        Company
      </label>
      <div
        onClick={() => {
          setIsOpen(!isOpen)
          setTimeout(() => inputRef.current?.focus(), 50)
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 38,
          padding: '0 10px',
          borderRadius: 8,
          border: isOpen ? '1px solid #6366f1' : '1px solid var(--admin-border)',
          background: 'var(--admin-card-bg)',
          color: value ? 'var(--admin-text)' : 'var(--admin-text-muted)',
          fontSize: 13,
          cursor: 'pointer',
          userSelect: 'none',
          boxShadow: isOpen ? '0 0 0 3px rgba(99, 102, 241, 0.12)' : 'none',
          transition: 'all 0.15s ease'
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: value ? 600 : 400 }}>
          {value || 'All Companies'}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {value && (
            <button
              type="button"
              onClick={handleClear}
              style={{
                background: 'none',
                border: 'none',
                padding: 2,
                cursor: 'pointer',
                color: 'var(--admin-text-muted)',
                display: 'flex',
                alignItems: 'center'
              }}
              title="Clear company"
            >
              <X size={14} />
            </button>
          )}
          <ChevronDown size={14} style={{ color: 'var(--admin-text-muted)', transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
        </div>
      </div>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            zIndex: 9999,
            background: 'var(--admin-card-bg, #ffffff)',
            borderRadius: 8,
            border: '1px solid var(--admin-border, #e2e8f0)',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
            overflow: 'hidden',
            minWidth: 260
          }}
        >
          <div style={{ padding: 8, borderBottom: '1px solid var(--admin-border)' }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Search size={14} style={{ position: 'absolute', left: 8, color: 'var(--admin-text-muted)' }} />
              <input
                ref={inputRef}
                type="text"
                placeholder="Search 400+ companies..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onClick={e => e.stopPropagation()}
                style={{
                  width: '100%',
                  height: 32,
                  paddingLeft: 28,
                  paddingRight: 10,
                  fontSize: 12,
                  borderRadius: 6,
                  border: '1px solid var(--admin-border)',
                  background: 'var(--admin-input-bg, #f8fafc)',
                  color: 'var(--admin-text)',
                  outline: 'none'
                }}
              />
            </div>
          </div>
          <div style={{ maxHeight: 220, overflowY: 'auto' }}>
            <div
              onClick={() => handleSelect('')}
              style={{
                padding: '8px 12px',
                fontSize: 12,
                cursor: 'pointer',
                fontWeight: !value ? 700 : 500,
                color: !value ? '#6366f1' : 'var(--admin-text)',
                background: !value ? 'rgba(99, 102, 241, 0.08)' : 'transparent',
                borderBottom: '1px solid var(--admin-border)'
              }}
            >
              All Companies (Reset)
            </div>
            {filtered.length === 0 ? (
              <div style={{ padding: 12, fontSize: 12, color: 'var(--admin-text-muted)', textAlign: 'center' }}>
                No company found matching "{searchQuery}"
              </div>
            ) : (
              filtered.map((item) => {
                const isSelected = value === item.name
                return (
                  <div
                    key={item.name}
                    onClick={() => handleSelect(item.name)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      fontSize: 12,
                      cursor: 'pointer',
                      fontWeight: isSelected ? 700 : 500,
                      color: isSelected ? '#6366f1' : 'var(--admin-text)',
                      background: isSelected ? 'rgba(99, 102, 241, 0.08)' : 'transparent',
                      transition: 'background 0.1s ease',
                      gap: 8,
                    }}
                    onMouseEnter={e => {
                      if (!isSelected) e.currentTarget.style.background = 'var(--admin-hover-bg, #f1f5f9)'
                    }}
                    onMouseLeave={e => {
                      if (!isSelected) e.currentTarget.style.background = 'transparent'
                    }}
                    title={item.name}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                      {item.name}
                    </span>
                    {item.count !== null && item.count !== undefined && (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: isSelected ? '#4338ca' : 'var(--admin-text-muted, #64748b)',
                          background: isSelected ? 'rgba(99, 102, 241, 0.16)' : 'rgba(0, 0, 0, 0.05)',
                          padding: '1px 7px',
                          borderRadius: 9999,
                          flexShrink: 0,
                        }}
                      >
                        {item.count.toLocaleString()}
                      </span>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function ReviewApproveModal({ medicine, onClose, onSuccess }) {
  if (!medicine) return null

  const [form, setForm] = useState({
    medicine_name: medicine.medicine_name || '',
    generic_name: medicine.generic_name || '',
    dosage_type: medicine.dosage_type || 'Tablet',
    strength: medicine.strength || '',
    company_name: medicine.company_name || ''
  })
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.medicine_name.trim()) {
      toast.error('Medicine name is required')
      return
    }

    setSubmitting(true)
    try {
      await approveMedicine(medicine.id, form)
      toast.success(`"${form.medicine_name}" approved & added to official medicine database!`)
      onSuccess()
      onClose()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to approve medicine'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="db-dialog-overlay" onClick={onClose} style={{ zIndex: 99999 }}>
      <div className="db-dialog-card" onClick={e => e.stopPropagation()} style={{ maxWidth: 520, padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--admin-text)' }}>Review & Approve Medicine</h3>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--admin-text-muted)' }}>
              Suggested by: <strong>{medicine.suggested_by_doctor?.name || 'Doctor'}</strong> • Prescribed: <strong>{medicine.prescribed_count || 1} time(s)</strong>
            </p>
          </div>
          <button type="button" className="admin-btn-close" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20 }}>×</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--admin-text)', marginBottom: 4 }}>
                Medicine Brand Name <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="text"
                className="admin-form-input"
                value={form.medicine_name}
                onChange={e => setForm({ ...form, medicine_name: e.target.value })}
                required
                style={{ width: '100%', height: 38, padding: '0 12px', borderRadius: 8, border: '1px solid var(--admin-border)', background: 'var(--admin-card-bg)', color: 'var(--admin-text)' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--admin-text)', marginBottom: 4 }}>
                Generic / Molecule Name
              </label>
              <input
                type="text"
                className="admin-form-input"
                placeholder="e.g. Paracetamol, Esomeprazole"
                value={form.generic_name}
                onChange={e => setForm({ ...form, generic_name: e.target.value })}
                style={{ width: '100%', height: 38, padding: '0 12px', borderRadius: 8, border: '1px solid var(--admin-border)', background: 'var(--admin-card-bg)', color: 'var(--admin-text)' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--admin-text)', marginBottom: 4 }}>
                  Dosage Type / Form
                </label>
                <select
                  className="status-select"
                  value={form.dosage_type}
                  onChange={e => setForm({ ...form, dosage_type: e.target.value })}
                  style={{ width: '100%', height: 38, padding: '0 10px', borderRadius: 8, border: '1px solid var(--admin-border)', background: 'var(--admin-card-bg)', color: 'var(--admin-text)' }}
                >
                  {['Tablet', 'Capsule', 'Syrup', 'Injection', 'Drop', 'Suspension', 'Suppository', 'Ointment', 'Cream', 'Inhaler'].map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--admin-text)', marginBottom: 4 }}>
                  Strength
                </label>
                <input
                  type="text"
                  className="admin-form-input"
                  placeholder="e.g. 500mg, 20mg"
                  value={form.strength}
                  onChange={e => setForm({ ...form, strength: e.target.value })}
                  style={{ width: '100%', height: 38, padding: '0 12px', borderRadius: 8, border: '1px solid var(--admin-border)', background: 'var(--admin-card-bg)', color: 'var(--admin-text)' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--admin-text)', marginBottom: 4 }}>
                Pharmaceutical Company / Manufacturer
              </label>
              <input
                type="text"
                className="admin-form-input"
                placeholder="e.g. Square Pharmaceuticals, Beximco, Incepta"
                value={form.company_name}
                onChange={e => setForm({ ...form, company_name: e.target.value })}
                style={{ width: '100%', height: 38, padding: '0 12px', borderRadius: 8, border: '1px solid var(--admin-border)', background: 'var(--admin-card-bg)', color: 'var(--admin-text)' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24, paddingTop: 14, borderTop: '1px solid var(--admin-border)' }}>
            <button type="button" className="admin-btn admin-btn-outline" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="admin-btn admin-btn-primary" style={{ background: '#16a34a', borderColor: '#16a34a', color: '#fff' }} disabled={submitting}>
              {submitting ? 'Approving...' : '✓ Approve & Add to Database'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function MedicineListPage() {
  const navigate = useNavigate()
  const { isAdmin, hasPermission } = useAuth()
  const [reviewTarget, setReviewTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [viewTarget, setViewTarget] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)

  // Dynamic Dosage Types from database master
  const { dosageTypes: activeDosageTypesList = [] } = useActiveDosageTypes()
  const dynamicDosageFilterOptions = useMemo(() => {
    if (activeDosageTypesList && activeDosageTypesList.length > 0) {
      return ['ALL', ...activeDosageTypesList.map((d) => d.name)]
    }
    return DOSAGE_TYPES
  }, [activeDosageTypesList])

  // Filters State synchronized with URL Query Parameters & SessionStorage
  const {
    filters,
    setFilter,
    setFilters,
    resetFilters,
    search,
    setSearch,
    debouncedSearch,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    hasActiveFilters
  } = useTableUrlFilters({
    initialFilters: {
      activeTab: 'active',
      dosageFilter: 'ALL',
      companyFilter: '',
      genericFilter: '',
      strengthFilter: '',
      sortBy: 'id',
      sortDir: 'desc'
    },
    defaultPerPage: 25,
    aliases: {
      activeTab: ['tab', 'status'],
      dosageFilter: ['dosage', 'dosage_type'],
      companyFilter: ['company', 'company_name'],
      genericFilter: ['generic', 'generic_name'],
      strengthFilter: ['strength'],
      sortBy: ['sort', 'sort_by'],
      sortDir: ['dir', 'sort_dir']
    },
    storageKey: 'admin_medicines_filters'
  })

  const {
    activeTab,
    dosageFilter,
    companyFilter,
    genericFilter,
    strengthFilter,
    sortBy,
    sortDir
  } = filters

  const setActiveTab = (val) => setFilter('activeTab', val)
  const setDosageFilter = (val) => setFilter('dosageFilter', val)
  const setCompanyFilter = (val) => setFilter('companyFilter', val)
  const setGenericFilter = (val) => setFilter('genericFilter', val)
  const setStrengthFilter = (val) => setFilter('strengthFilter', val)
  const setSortBy = (val) => setFilter('sortBy', val)
  const setSortDir = (val) => setFilter('sortDir', val)

  const { companies = [] } = useMedicineCompanies()

  const [showFilters, setShowFilters] = useState(Boolean(
    (dosageFilter && dosageFilter !== 'ALL') ||
    companyFilter ||
    genericFilter ||
    strengthFilter ||
    sortBy !== 'id' ||
    sortDir !== 'desc'
  ))

  // Query Parameters
  const queryParams = useMemo(() => {
    const params = {
      page: currentPage,
      per_page: perPage,
      status: activeTab,
    }
    if (debouncedSearch && debouncedSearch.trim()) params.search = debouncedSearch.trim()
    if (dosageFilter && dosageFilter !== 'ALL') params.dosage_type = dosageFilter
    if (companyFilter && companyFilter.trim()) params.company_name = companyFilter.trim()
    if (genericFilter && genericFilter.trim()) params.generic_name = genericFilter.trim()
    if (strengthFilter && strengthFilter.trim()) params.strength = strengthFilter.trim()
    if (sortBy) params.sort_by = sortBy
    if (sortDir) params.sort_dir = sortDir
    return params
  }, [currentPage, perPage, activeTab, debouncedSearch, dosageFilter, companyFilter, genericFilter, strengthFilter, sortBy, sortDir])

  // TanStack Query Hooks
  const {
    items,
    pagination,
    isLoading: loading,
    isFetching: refreshing,
    refetch,
  } = useAdminMedicines(queryParams)

  const {
    pendingCount,
    refetch: refetchPendingCount,
  } = useAdminMedicinesPendingCount()

  const {
    deleteMedicine,
    isDeleting: deleting,
    bulkDeleteMedicines,
    isBulkDeleting: bulkDeleting,
    rejectMedicine,
    isRejecting: rejecting,
    importMedicinesCsv,
    isImporting,
  } = useAdminMedicineMutations()

  const handleTabChange = (tab) => {
    setActiveTab(tab)
    setSelectedIds([])
  }

  const handleReject = async (med) => {
    if (!window.confirm(`Are you sure you want to reject suggestion "${med.medicine_name}"?`)) return
    try {
      await rejectMedicine(med.id)
      toast.success(`"${med.medicine_name}" suggestion rejected.`)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to reject suggestion'))
    }
  }

  // Selection handlers
  const isAllSelected = items.length > 0 && items.every(m => selectedIds.includes(m.id))
  const isSomeSelected = items.length > 0 && items.some(m => selectedIds.includes(m.id))

  const toggleSelectAll = () => {
    if (isAllSelected) {
      const pageItemIds = new Set(items.map(m => m.id))
      setSelectedIds(prev => prev.filter(id => !pageItemIds.has(id)))
    } else {
      const pageItemIds = items.map(m => m.id)
      setSelectedIds(prev => Array.from(new Set([...prev, ...pageItemIds])))
    }
  }

  const toggleSelect = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    )
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteMedicine(deleteTarget.id)
      toast.success('Medicine deleted successfully')
      setSelectedIds(prev => prev.filter(id => id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete medicine'))
      console.error(err)
    }
  }

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return
    try {
      const res = await bulkDeleteMedicines(selectedIds)
      toast.success(res?.data?.message || `Successfully deleted ${selectedIds.length} medicine(s)`)
      setSelectedIds([])
      setShowBulkDeleteModal(false)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete selected medicines'))
      console.error(err)
    }
  }

  const getFullName = (med) => {
    if (!med) return '—'
    let name = med.medicine_name || ''
    const cleanType = (med.dosage_type || '').replace(/\s*\(.*?\)/, '').trim()
    const prefix = cleanType ? `${cleanType}|` : ''
    const regex = new RegExp(`^(${prefix}tab|cap|syp|inj|drop|susp|supp|tablet|capsule|syrup|injection)\\s+`, 'i')
    name = name.replace(regex, '').trim()

    // Clean duplicate strength from brand name if strength is already provided separately
    if (med.strength) {
      const cleanStrength = String(med.strength).trim()
      if (cleanStrength) {
        const escaped = cleanStrength.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const flexible = escaped.replace(/\\\s+/g, '\\s*')
        const strengthRegex = new RegExp(`\\s*${flexible}\\s*$`, 'i')
        const stripped = name.replace(strengthRegex, '').trim()
        if (stripped.length > 0) {
          name = stripped
        }
      }
    }

    return name || med.medicine_name || '—'
  }

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h2 className="admin-page-title">💊 Medicines</h2>
          <p className="admin-page-subtitle">{pagination.total} medicine(s) in database</p>
        </div>
        {(isAdmin || hasPermission('medicine.create')) && (
          <div className="med-header-actions" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {isAdmin && (
              <button
                type="button"
                className="admin-btn admin-btn-secondary med-header-btn"
                onClick={() => setShowImportModal(true)}
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
              >
                📥 Import CSV
              </button>
            )}
            <Link to="/admin/medicines/create" className="admin-btn admin-btn-primary med-header-btn" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>+ Add Medicine</Link>
          </div>
        )}
      </div>

      <ListToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search medicine or generic name..."
        onRefresh={() => { refetch(); refetchPendingCount(); }}
        refreshing={loading || refreshing}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters(p => !p)}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={resetFilters}
        activeFilters={[
          dosageFilter !== 'ALL' && { key: 'dosage', label: `Type: ${dosageFilter}`, onRemove: () => setDosageFilter('ALL') },
          companyFilter && { key: 'company', label: `Company: ${companyFilter}`, onRemove: () => setCompanyFilter('') },
          genericFilter && { key: 'generic', label: `Generic: ${genericFilter}`, onRemove: () => setGenericFilter('') },
          strengthFilter && { key: 'strength', label: `Strength: ${strengthFilter}`, onRemove: () => setStrengthFilter('') },
          (sortBy !== 'id' || sortDir !== 'desc') && { key: 'sort', label: `Sort: ${sortBy} (${sortDir})`, onRemove: () => { setSortBy('id'); setSortDir('desc'); } },
        ].filter(Boolean)}
      >
        {/* Dosage Type Filter */}
        <div style={{ minWidth: 140, flex: '1 1 140px' }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>Dosage Type</label>
          <select className="status-select" value={dosageFilter} onChange={e => { setDosageFilter(e.target.value); setCurrentPage(1); }} style={{ width: '100%', height: 38, background: 'var(--admin-card-bg)', border: '1px solid var(--admin-border)', color: 'var(--admin-text)', borderRadius: 8 }}>
            {dynamicDosageFilterOptions.map(t => <option key={t} value={t}>{t === 'ALL' ? 'All Types' : t}</option>)}
          </select>
        </div>

        {/* Searchable Company Dropdown */}
        <SearchableCompanyDropdown
          value={companyFilter}
          onChange={(val) => { setCompanyFilter(val); setCurrentPage(1); }}
          companies={companies}
        />

        {/* Generic / Molecule Filter */}
        <div style={{ minWidth: 160, flex: '1 1 160px' }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>Generic / Molecule</label>
          <input
            type="text"
            placeholder="e.g. Paracetamol, Cefixime..."
            value={genericFilter}
            onChange={e => { setGenericFilter(e.target.value); setCurrentPage(1); }}
            className="admin-form-input"
            style={{ width: '100%', height: 38, padding: '0 10px', borderRadius: 8, border: '1px solid var(--admin-border)', background: 'var(--admin-card-bg)', color: 'var(--admin-text)' }}
          />
        </div>

        {/* Strength Filter */}
        <div style={{ minWidth: 120, flex: '1 1 120px' }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>Strength</label>
          <input
            type="text"
            placeholder="e.g. 500 mg, 20 mg..."
            value={strengthFilter}
            onChange={e => { setStrengthFilter(e.target.value); setCurrentPage(1); }}
            className="admin-form-input"
            style={{ width: '100%', height: 38, padding: '0 10px', borderRadius: 8, border: '1px solid var(--admin-border)', background: 'var(--admin-card-bg)', color: 'var(--admin-text)' }}
          />
        </div>

        {/* Sort Order */}
        <div style={{ minWidth: 150, flex: '1 1 150px' }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>Sort Order</label>
          <select
            className="status-select"
            value={`${sortBy}_${sortDir}`}
            onChange={e => {
              const [s, d] = e.target.value.split('_')
              setSortBy(s)
              setSortDir(d)
              setCurrentPage(1)
            }}
            style={{ width: '100%', height: 38, background: 'var(--admin-card-bg)', border: '1px solid var(--admin-border)', color: 'var(--admin-text)', borderRadius: 8 }}
          >
            <option value="id_desc">Newest First</option>
            <option value="id_asc">Oldest First</option>
            <option value="name_asc">Name (A → Z)</option>
            <option value="name_desc">Name (Z → A)</option>
            <option value="prescribed_desc">Most Prescribed</option>
            <option value="company_asc">Company (A → Z)</option>
            <option value="generic_asc">Generic (A → Z)</option>
          </select>
        </div>
      </ListToolbar>

      <div className="admin-card med-list-card">
        <div
          className="admin-card-header med-card-header"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            padding: '14px 20px',
          }}
        >
          <div className="med-card-header-left" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div className="med-title-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <h3 className="admin-card-title" style={{ margin: 0 }}>Medicine Database</h3>
              <div
                className="med-records-pill-mobile"
                style={{
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: '#059669',
                  background: 'rgba(16, 185, 129, 0.12)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  padding: '3px 10px',
                  borderRadius: 999,
                  whiteSpace: 'nowrap',
                }}
              >
                {pagination.total} records
              </div>
            </div>
            <div className="med-tabs-group" style={{ display: 'flex', alignItems: 'center', background: 'var(--admin-bg, #f1f5f9)', borderRadius: 8, padding: 3, border: '1px solid var(--admin-border, #e2e8f0)' }}>
              <button
                type="button"
                className="med-tab-btn"
                onClick={() => handleTabChange('active')}
                style={{
                  padding: '5px 14px',
                  borderRadius: 6,
                  border: 'none',
                  background: activeTab === 'active' ? 'var(--admin-card-bg, #ffffff)' : 'transparent',
                  color: activeTab === 'active' ? '#1e40af' : '#64748b',
                  fontWeight: 700,
                  fontSize: 12,
                  cursor: 'pointer',
                  boxShadow: activeTab === 'active' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap'
                }}
              >
                Verified Medicines
              </button>
              <button
                type="button"
                className="med-tab-btn"
                onClick={() => handleTabChange('pending')}
                style={{
                  padding: '5px 14px',
                  borderRadius: 6,
                  border: 'none',
                  background: activeTab === 'pending' ? 'var(--admin-card-bg, #ffffff)' : 'transparent',
                  color: activeTab === 'pending' ? '#b45309' : '#64748b',
                  fontWeight: 700,
                  fontSize: 12,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  boxShadow: activeTab === 'pending' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap'
                }}
              >
                <span>Pending Review</span>
                {pendingCount > 0 && (
                  <span style={{
                    background: '#ef4444',
                    color: '#ffffff',
                    fontSize: 10,
                    fontWeight: 700,
                    padding: '1px 6px',
                    borderRadius: 10,
                    lineHeight: '14px'
                  }}>
                    {pendingCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="med-card-header-right" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {selectedIds.length > 0 && (
              <div
                className="med-bulk-bar"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 12,
                  background: 'linear-gradient(135deg, #FEF2F2 0%, #FFF1F2 100%)',
                  border: '1px solid #FECDD3',
                  borderRadius: 20,
                  padding: '4px 6px 4px 14px',
                  boxShadow: '0 2px 6px rgba(225, 29, 72, 0.08)',
                  animation: 'fadeInSlide 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: '50%',
                      background: '#E11D48',
                      color: '#ffffff',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 10,
                      fontWeight: 800,
                    }}
                  >
                    ✓
                  </span>
                  <span style={{ fontWeight: 700, fontSize: 13, color: '#9F1239', letterSpacing: '-0.01em' }}>
                    {selectedIds.length} <span style={{ fontWeight: 600, color: '#BE123C' }}>selected</span>
                  </span>
                </div>

                <div style={{ width: 1, height: 16, background: '#FDA4AF', opacity: 0.6 }} />

                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#9F1239',
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: 600,
                    padding: '3px 8px',
                    borderRadius: 12,
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(225, 29, 72, 0.1)'
                    e.currentTarget.style.color = '#881337'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent'
                    e.currentTarget.style.color = '#9F1239'
                  }}
                >
                  Deselect
                </button>

                {(isAdmin || hasPermission('medicine.delete')) && (
                  <button
                    type="button"
                    onClick={() => setShowBulkDeleteModal(true)}
                    style={{
                      background: 'linear-gradient(135deg, #E11D48 0%, #BE123C 100%)',
                      color: '#ffffff',
                      border: 'none',
                      padding: '5px 14px',
                      borderRadius: 16,
                      fontSize: 12,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      cursor: 'pointer',
                      boxShadow: '0 2px 4px rgba(225, 29, 72, 0.25)',
                      transition: 'transform 0.1s ease, box-shadow 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.boxShadow = '0 4px 8px rgba(225, 29, 72, 0.35)'
                      e.currentTarget.style.transform = 'translateY(-0.5px)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow = '0 2px 4px rgba(225, 29, 72, 0.25)'
                      e.currentTarget.style.transform = 'translateY(0)'
                    }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      <line x1="10" y1="11" x2="10" y2="17" />
                      <line x1="14" y1="11" x2="14" y2="17" />
                    </svg>
                    <span>Delete ({selectedIds.length})</span>
                  </button>
                )}
              </div>
            )}
            <div
              className="med-records-pill-desktop"
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--admin-text-muted, #64748B)',
                background: 'var(--admin-bg, #F8FAFC)',
                padding: '4px 10px',
                borderRadius: 8,
                border: '1px solid var(--admin-border, #E2E8F0)',
              }}
            >
              <strong style={{ color: 'var(--admin-text, #0F172A)' }}>{pagination.total}</strong> records
            </div>
          </div>
        </div>
        {(loading && items.length === 0) ? (
          <TableSkeleton
            rowCount={8}
            columnWidths={['44px', '60px', '25%', '22%', '10%', '15%', '16%', '8%']}
            headers={['', 'SL', 'Medicine Name', 'Generic Name', 'Type', 'Strength', 'Company', 'Actions']}
          />
        ) : items.length === 0 ? (
          <EmptyState hasFilters={Boolean(dosageFilter !== 'ALL' || companyFilter || search)} searchQuery={search} onClearFilters={() => { setDosageFilter('ALL'); setCompanyFilter(''); fetchData(1, '', 'ALL', '', perPage) }} onClearSearch={() => handleSearch('')} icon="💊" title="No medicines found" description="Try searching with a generic name or clear dosage filters." primaryAction={(isAdmin || hasPermission('medicine.create')) ? { label: '+ Add Medicine', to: '/admin/medicines/create' } : undefined} />
        ) : (
          <>
            {/* Mobile Card List View (<= 640px) */}
            <div className="med-mobile-list">
              <div className="med-mobile-selectbar">
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, color: 'var(--admin-text-muted)', cursor: 'pointer', margin: 0 }}>
                  <TableCheckbox
                    checked={isAllSelected}
                    indeterminate={isSomeSelected && !isAllSelected}
                    onChange={toggleSelectAll}
                    title={isAllSelected ? 'Deselect all' : 'Select all on this page'}
                  />
                  <span>{isAllSelected ? 'Deselect all on page' : 'Select all on page'}</span>
                </label>
                <span style={{ fontSize: 11.5, color: 'var(--admin-text-muted)', fontWeight: 600 }}>
                  Page {pagination.current_page || currentPage}
                </span>
              </div>

              {items.map((med, index) => {
                const isSelected = selectedIds.includes(med.id)
                const typeColor = dosageColors[med.dosage_type] || { bg: '#F1F5F9', color: '#475569' }
                const serialNumber = (pagination.current_page - 1) * perPage + index + 1
                return (
                  <div
                    key={med.id}
                    className="med-mobile-item"
                    style={{
                      background: isSelected ? 'rgba(16, 185, 129, 0.08)' : undefined,
                      borderColor: isSelected ? 'rgba(16, 185, 129, 0.45)' : undefined
                    }}
                  >
                    <div className="med-mobile-top">
                      <div className="med-mobile-title-wrap">
                        <div style={{ marginTop: 2 }} onClick={e => e.stopPropagation()}>
                          <TableCheckbox
                            checked={isSelected}
                            onChange={() => toggleSelect(med.id)}
                          />
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div className="med-mobile-name">{getFullName(med)}</div>
                          <div className="med-mobile-generic">{med.generic_name || 'No generic specified'}</div>
                        </div>
                      </div>
                      <span
                        className="med-type-pill"
                        style={{ background: typeColor.bg, color: typeColor.color }}
                      >
                        {med.dosage_type || '—'}
                      </span>
                    </div>

                    <div className="med-mobile-chips">
                      {activeTab === 'pending' ? (
                        <>
                          <span className="med-info-chip">
                            👨‍⚕️ {med.suggested_by_doctor?.name ? `Dr. ${med.suggested_by_doctor.name}` : 'Doctor'}
                          </span>
                          <span className="med-info-chip" style={{ background: '#EFF6FF', color: '#2563EB', borderColor: '#BFDBFE' }}>
                            {med.prescribed_count || 1}x prescribed
                          </span>
                          {med.strength && <span className="med-info-chip">⚖️ {med.strength}</span>}
                        </>
                      ) : (
                        <>
                          {med.strength && <span className="med-info-chip">⚖️ {med.strength}</span>}
                          {med.company_name && <span className="med-info-chip">🏭 {med.company_name}</span>}
                        </>
                      )}
                    </div>

                    <div className="med-mobile-footer">
                      <span className="med-sl-badge">#{serialNumber}</span>
                      {activeTab === 'pending' ? (
                        <div className="admin-actions" style={{ gap: 6 }}>
                          <button
                            type="button"
                            className="admin-btn admin-btn-primary"
                            style={{ height: 32, padding: '0 11px', fontSize: 12, background: '#16a34a', borderColor: '#16a34a', color: '#fff', borderRadius: 8, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            onClick={() => setReviewTarget(med)}
                          >
                            ✓ Approve
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn-outline"
                            style={{ height: 32, padding: '0 10px', fontSize: 12, color: '#dc2626', borderColor: '#fca5a5', borderRadius: 8 }}
                            onClick={() => handleReject(med)}
                            disabled={rejecting}
                          >
                            ✕ Reject
                          </button>
                        </div>
                      ) : (
                        <div className="admin-actions med-mobile-actions">
                          <button
                            className="admin-action-btn admin-action-btn-view"
                            title="View Medicine Details"
                            onClick={() => setViewTarget(med)}
                          >
                            <img src="/icons/view.png" alt="View" />
                          </button>
                          {(isAdmin || hasPermission('medicine.update')) && (
                            <button
                              className="admin-action-btn admin-action-btn-edit"
                              title="Edit Medicine"
                              onClick={() => navigate(`/admin/medicines/edit/${med.id}`)}
                            >
                              <img src="/icons/edit.png" alt="Edit" />
                            </button>
                          )}
                          {(isAdmin || hasPermission('medicine.delete')) && (
                            <button
                              className="admin-action-btn admin-action-btn-delete"
                              title="Delete Medicine"
                              onClick={() => setDeleteTarget(med)}
                            >
                              <img src="/icons/delete.png" alt="Delete" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Desktop Table View (> 640px) */}
            <div className="admin-table-wrapper med-desktop-table">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ width: 44, textAlign: 'center' }}>
                      <TableCheckbox
                        checked={isAllSelected}
                        indeterminate={isSomeSelected && !isAllSelected}
                        onChange={toggleSelectAll}
                        title={isAllSelected ? 'Deselect all' : 'Select all on this page'}
                      />
                    </th>
                    <th style={{ width: 60, textAlign: 'center' }}>SL</th>
                    <th>Medicine Name</th>
                    <th>Generic Name</th>
                    <th>Dosage Type</th>
                    {activeTab === 'pending' ? (
                      <>
                        <th>Suggested By</th>
                        <th style={{ textAlign: 'center' }}>Prescribed</th>
                      </>
                    ) : (
                      <>
                        <th>Strength</th>
                        <th>Company</th>
                      </>
                    )}
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((med, index) => {
                    const isSelected = selectedIds.includes(med.id)
                    const typeColor = dosageColors[med.dosage_type] || { bg: '#F1F5F9', color: '#475569' }
                    const serialNumber = (pagination.current_page - 1) * perPage + index + 1
                    return (
                      <tr
                        key={med.id}
                        style={{
                          background: isSelected ? 'rgba(16, 185, 129, 0.06)' : undefined,
                          transition: 'background 0.15s'
                        }}
                      >
                        <td style={{ width: 44, textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                          <TableCheckbox
                            checked={isSelected}
                            onChange={() => toggleSelect(med.id)}
                          />
                        </td>
                        <td style={{ width: 60, textAlign: 'center', fontWeight: 600, color: 'var(--admin-text-muted)', fontSize: 13 }}>
                          {serialNumber}
                        </td>
                        <td>
                          <span style={{ fontWeight: 700, color: 'var(--admin-text)' }}>{getFullName(med)}</span>
                        </td>
                        <td style={{ color: 'var(--admin-text-muted)' }}>{med.generic_name || '—'}</td>
                        <td>
                          <span style={{
                            background: typeColor.bg,
                            color: typeColor.color,
                            padding: '4px 10px',
                            borderRadius: 6,
                            fontWeight: 700,
                            fontSize: 12,
                            letterSpacing: 0.5
                          }}>
                            {med.dosage_type || '—'}
                          </span>
                          {med.strength && activeTab === 'pending' && (
                            <span style={{ marginLeft: 6, fontSize: 12, fontWeight: 600, color: 'var(--admin-text)' }}>
                              {med.strength}
                            </span>
                          )}
                        </td>
                        {activeTab === 'pending' ? (
                          <>
                            <td style={{ color: 'var(--admin-text)' }}>
                              <span style={{ fontWeight: 600, fontSize: 13 }}>
                                {med.suggested_by_doctor?.name ? `Dr. ${med.suggested_by_doctor.name}` : 'Doctor'}
                              </span>
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <span style={{
                                padding: '3px 9px',
                                borderRadius: 12,
                                background: '#eff6ff',
                                color: '#2563eb',
                                fontWeight: 700,
                                fontSize: 12
                              }}>
                                {med.prescribed_count || 1}x
                              </span>
                            </td>
                          </>
                        ) : (
                          <>
                            <td style={{ fontWeight: 600, color: 'var(--admin-text)' }}>{med.strength || '—'}</td>
                            <td style={{ color: 'var(--admin-text-muted)' }}>{med.company_name || '—'}</td>
                          </>
                        )}
                        <td>
                          {activeTab === 'pending' ? (
                            <div className="admin-actions" style={{ gap: 8 }}>
                              <button
                                type="button"
                                className="admin-btn admin-btn-primary"
                                style={{ height: 30, padding: '0 10px', fontSize: 12, background: '#16a34a', borderColor: '#16a34a', color: '#fff', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                onClick={() => setReviewTarget(med)}
                                title="Review & Approve"
                              >
                                ✓ Approve
                              </button>
                              <button
                                type="button"
                                className="admin-btn admin-btn-outline"
                                style={{ height: 30, padding: '0 10px', fontSize: 12, color: '#dc2626', borderColor: '#fca5a5', borderRadius: 6 }}
                                onClick={() => handleReject(med)}
                                disabled={rejecting}
                                title="Reject Suggestion"
                              >
                                ✕ Reject
                              </button>
                            </div>
                          ) : (
                            <div className="admin-actions">
                              <button
                                className="admin-action-btn admin-action-btn-view"
                                title="View Medicine Details"
                                onClick={() => setViewTarget(med)}
                              >
                                <img src="/icons/view.png" alt="View" />
                              </button>
                              {(isAdmin || hasPermission('medicine.update')) && (
                                <button
                                  className="admin-action-btn admin-action-btn-edit"
                                  title="Edit Medicine"
                                  onClick={() => navigate(`/admin/medicines/edit/${med.id}`)}
                                >
                                  <img src="/icons/edit.png" alt="Edit" />
                                </button>
                              )}
                              {(isAdmin || hasPermission('medicine.delete')) && (
                                <button
                                  className="admin-action-btn admin-action-btn-delete"
                                  title="Delete Medicine"
                                  onClick={() => setDeleteTarget(med)}
                                >
                                  <img src="/icons/delete.png" alt="Delete" />
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        <TableFooter
          total={pagination.total || 0}
          currentPage={pagination.current_page || currentPage}
          setCurrentPage={(p) => setCurrentPage(p)}
          perPage={perPage}
          setPerPage={(n) => { setPerPage(n); setCurrentPage(1); }}
          perPageOptions={[10, 25, 50, 100, 500]}
        />
      </div>

      <MedicineDetailModal
        medicine={viewTarget}
        onClose={() => setViewTarget(null)}
        onEdit={(id) => navigate(`/admin/medicines/edit/${id}`)}
        canEdit={isAdmin || hasPermission('medicine.update')}
        dosageColors={dosageColors}
        getFullName={getFullName}
      />

      <DeleteModal
        show={!!deleteTarget}
        title="Delete Medicine"
        message={`Are you sure you want to delete "${deleteTarget?.medicine_name || ''}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />

      <DeleteModal
        show={showBulkDeleteModal}
        title="Bulk Delete Medicines"
        message={`Are you sure you want to delete ${selectedIds.length} selected medicine(s)? This action cannot be undone.`}
        onConfirm={handleBulkDelete}
        onCancel={() => setShowBulkDeleteModal(false)}
        loading={bulkDeleting}
      />

      {reviewTarget && (
        <ReviewApproveModal
          medicine={reviewTarget}
          onClose={() => setReviewTarget(null)}
          onSuccess={() => {
            refetch()
            refetchPendingCount()
          }}
        />
      )}

      <ImportMedicineCsvModal
        show={showImportModal}
        onClose={() => {
          setShowImportModal(false)
          refetch()
        }}
        onImport={importMedicinesCsv}
        loading={isImporting}
      />

      <style dangerouslySetInnerHTML={{ __html: `
        .med-mobile-list,
        .med-records-pill-mobile {
          display: none !important;
        }

        @media (max-width: 640px) {
          .med-header-actions {
            width: 100%;
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px !important;
          }
          .med-header-btn {
            width: 100%;
            padding: 9px 10px !important;
            font-size: 12.5px !important;
            white-space: nowrap;
          }
          .med-list-card {
            border-radius: 14px !important;
            overflow: hidden;
          }
          .med-card-header {
            padding: 12px 14px !important;
            gap: 10px !important;
            flex-direction: column !important;
            align-items: stretch !important;
          }
          .med-card-header-left {
            width: 100%;
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 10px !important;
          }
          .med-title-row {
            width: 100%;
          }
          .med-records-pill-mobile {
            display: inline-flex !important;
          }
          .med-records-pill-desktop {
            display: none !important;
          }
          .med-tabs-group {
            width: 100%;
            display: grid !important;
            grid-template-columns: 1fr 1fr;
          }
          .med-tab-btn {
            padding: 7px 8px !important;
            font-size: 12px !important;
            text-align: center;
          }
          .med-card-header-right {
            width: 100%;
            gap: 8px !important;
          }
          .med-bulk-bar {
            width: 100%;
            justify-content: space-between;
            flex-wrap: wrap;
            padding: 6px 10px !important;
            border-radius: 12px !important;
          }
          .med-desktop-table {
            display: none !important;
          }
          .med-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
            background: var(--admin-card-bg, #ffffff);
          }
          .med-mobile-selectbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 6px 10px;
            border-radius: 10px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
          }
          .med-mobile-item {
            display: flex;
            flex-direction: column;
            gap: 8px;
            padding: 12px;
            border-radius: 12px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
            transition: background 0.15s, border-color 0.15s;
          }
          .med-mobile-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
          }
          .med-mobile-title-wrap {
            display: flex;
            align-items: flex-start;
            gap: 9px;
            min-width: 0;
            flex: 1;
          }
          .med-mobile-name {
            font-size: 14.5px;
            font-weight: 800;
            color: var(--admin-text, #0f172a);
            line-height: 1.25;
            word-break: break-word;
          }
          .med-mobile-generic {
            font-size: 12px;
            font-weight: 500;
            color: var(--admin-text-muted, #64748b);
            margin-top: 2px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .med-type-pill {
            font-size: 10.5px;
            font-weight: 800;
            padding: 3px 8px;
            border-radius: 999px;
            white-space: nowrap;
            flex-shrink: 0;
          }
          .med-mobile-chips {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 6px;
          }
          .med-info-chip {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 11px;
            font-weight: 600;
            color: var(--admin-text, #334155);
            background: var(--admin-card-bg, #ffffff);
            border: 1px solid var(--admin-border, #e2e8f0);
            padding: 2px 8px;
            border-radius: 999px;
            max-width: 100%;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .med-mobile-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding-top: 8px;
            border-top: 1px dashed var(--admin-border, #e2e8f0);
          }
          .med-sl-badge {
            font-size: 11.5px;
            font-weight: 800;
            color: var(--admin-text-muted, #64748b);
            background: var(--admin-card-bg, #ffffff);
            border: 1px solid var(--admin-border, #e2e8f0);
            padding: 3px 8px;
            border-radius: 7px;
            font-variant-numeric: tabular-nums;
          }
          .med-mobile-actions {
            display: flex;
            align-items: center;
            gap: 6px;
          }
          .med-mobile-actions .admin-action-btn {
            width: 34px !important;
            height: 34px !important;
            border-radius: 9px !important;
          }
        }
      `}} />
    </div>
  )
}
