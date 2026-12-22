import { DetailSkeleton } from '../../../components/common/Skeletons'
// AppointmentViewPage.jsx — Premium Detailed Appointment View
import { useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useAdminAppointmentDetail, useAdminAppointmentMutations } from '../../../features/appointments/useAdminAppointments'
import { useAuth } from '../../../context/AuthContext'
import StatusBadge from '../../../components/admin/StatusBadge'
import CompactUlid from '../../../components/common/CompactUlid'
import { markItemSeen } from '../../../utils/seenTracker'

export default function AppointmentViewPage() {
  const { id } = useParams()
  const { isAdmin, isDoctor, isManager } = useAuth()
  const navigate = useNavigate()
  const { appointment: appt, isLoading: loading } = useAdminAppointmentDetail(id)
  const { updateAppointmentStatus, isUpdatingStatus: updating } = useAdminAppointmentMutations()

  useEffect(() => {
    markItemSeen('appointments', id, appt?.id, appt?.public_id)
  }, [id, appt?.id, appt?.public_id])

  const handleCashCollect = async () => {
    try {
      const fee = Number(appt?.amount || appt?.chamber?.fee || 500)
      const collectorRole = isManager ? 'hospital' : (isDoctor ? 'doctor' : (appt?.hospital_id ? 'hospital' : 'doctor'))
      await updateAppointmentStatus({
        id,
        payment_status: 'Paid',
        payment_method: 'Cash',
        amount: fee,
        payment_collected_by_role: collectorRole,
        status: appt?.status === 'pending' ? 'confirmed' : appt?.status
      })
    } catch (err) {
      console.error('Failed to collect cash:', err)
    }
  }

  const handleStatusUpdate = async (newStatus) => {
    try {
      await updateAppointmentStatus({ id, status: newStatus })
    } catch (err) {
      console.error('Failed to update appointment status:', err)
    }
  }

  if (loading) return (
    <div className="admin-container" style={{ maxWidth: 800, margin: '20px auto', padding: '0 16px' }}>
      <DetailSkeleton />
    </div>
  )
  if (!appt) return <div className="admin-empty">Appointment not found.</div>

  return (
    <div className="avp-page" style={{ maxWidth: 900, margin: '0 auto', animation: 'fadeIn 0.5s ease-out', paddingBottom: 40 }}>
      <div className="admin-page-header avp-header">
        <div>
          <h2 className="admin-page-title avp-title" style={{ color: 'var(--admin-text)' }}>
            <span style={{ marginRight: 10 }}>📅</span>
            Appointment Detail
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
            <span style={{ color: 'var(--admin-text-muted)', fontSize: 13, fontWeight: 600 }}>Appointment ID:</span>
            <CompactUlid value={appt.public_id || appt.id || id} />
          </div>
        </div>
        <div className="avp-header-actions" style={{ display: 'flex', gap: 12 }}>
          <button type="button" onClick={() => { if (window.history.state && window.history.state.idx > 0) { navigate(-1) } else { navigate('/admin/appointments') } }} className="admin-btn admin-btn-outline" style={{ borderRadius: 12, cursor: 'pointer' }}>← List</button>
          {isAdmin && (
            <Link to={`/admin/appointments/edit/${appt.public_id || appt.id || id}`} className="admin-btn admin-btn-outline" style={{ borderRadius: 12 }}>✏️ Edit</Link>
          )}
        </div>
      </div>

      <div className="avp-main-grid" style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 24 }}>
        
        {/* Left Column: Core Info */}
        <div className="avp-col" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          
          {/* Status & Actions Card */}
          <div className="admin-card" style={{ borderTop: '4px solid #10B981' }}>
            <div className="admin-card-body avp-status-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div className="avp-status-head">
                <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--admin-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Current Status</span>
                <div style={{ marginTop: 8 }}><StatusBadge status={appt.status} /></div>
              </div>
              
              {appt.is_payment_locked ? (
                <div className="avp-locked-pill" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: 8, color: '#059669', fontSize: 12, fontWeight: 700 }}>
                  🔒 Prescription Finalized & Payment Paid
                </div>
              ) : (isAdmin || isDoctor || isManager) && (
                <div className="avp-status-actions" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  {appt.payment_status !== 'Paid' && (
                    <button
                      disabled={updating}
                      onClick={handleCashCollect}
                      className="admin-btn admin-btn-sm avp-cash-btn"
                      style={{ background: 'linear-gradient(135deg, #00A88C, #00C9A7)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
                      title="চেম্বার কাউন্টারে ক্যাশ ফি গ্রহণ করুন"
                    >
                      💵 Collect Cash (৳{appt.amount || appt.chamber?.fee || 500})
                    </button>
                  )}
                  <div className="avp-status-btn-row" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button 
                      disabled={updating || appt.status === 'confirmed'} 
                      onClick={() => handleStatusUpdate('confirmed')}
                      className="admin-btn admin-btn-sm" 
                      style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.2)', borderRadius: 8, fontWeight: 700 }}
                    >
                      Confirm
                    </button>
                    <button 
                      disabled={updating || appt.status === 'completed'} 
                      onClick={() => handleStatusUpdate('completed')}
                      className="admin-btn admin-btn-sm" 
                      style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', borderColor: 'rgba(59, 130, 246, 0.2)', borderRadius: 8, fontWeight: 700 }}
                    >
                      Complete
                    </button>
                    <button 
                      disabled={updating || appt.status === 'cancelled'} 
                      onClick={() => handleStatusUpdate('cancelled')}
                      className="admin-btn admin-btn-sm" 
                      style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.2)', borderRadius: 8, fontWeight: 700 }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Schedule Details */}
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">📅 Consultation Schedule</h3>
            </div>
            <div className="admin-card-body">
              <div className="avp-schedule-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 20 }}>
                <div className="avp-sched-item">
                  <label style={{ fontSize: 11, fontWeight: 800, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>Visit Date</label>
                  <p style={{ fontSize: 16, fontWeight: 800, color: 'var(--admin-text)', margin: '4px 0' }}>
                    {appt.date ? new Date(appt.date).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                  </p>
                </div>
                <div className="avp-sched-item">
                  <label style={{ fontSize: 11, fontWeight: 800, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>Arrival Time</label>
                  <p style={{ fontSize: 16, fontWeight: 800, color: 'var(--admin-text)', margin: '4px 0' }}>{appt.time || '—'}</p>
                </div>
                <div className="avp-sched-item">
                  <label style={{ fontSize: 11, fontWeight: 800, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>Serial Number</label>
                  <p style={{ fontSize: 16, fontWeight: 800, color: '#00A88C', margin: '4px 0' }}>
                    {appt.serial_number ? `Serial-${appt.serial_number}` : '—'}
                  </p>
                </div>
                <div className="avp-sched-item">
                  <label style={{ fontSize: 11, fontWeight: 800, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>Fee & Payment</label>
                  <p style={{ fontSize: 16, fontWeight: 800, color: 'var(--admin-text)', margin: '4px 0' }}>
                    ৳{appt.amount || appt.chamber?.fee || 500}
                  </p>
                  <span style={{
                    display: 'inline-block',
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 6,
                    background: appt.payment_status === 'Paid' ? '#DCFCE7' : '#FEF3C7',
                    color: appt.payment_status === 'Paid' ? '#15803D' : '#92400E'
                  }}>
                    {appt.payment_status === 'Paid' ? `✓ Paid (${appt.payment_method || 'Cash'})` : '⏳ Unpaid (Cash at chamber)'}
                  </span>
                </div>
              </div>

              <div className="avp-venue-box" style={{ marginTop: 32, padding: '20px', background: 'var(--admin-bg)', borderRadius: 16, border: '1px solid var(--admin-border)' }}>
                <div className="avp-venue-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 800, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>Venue / Hospital</label>
                    <h4 style={{ fontWeight: 800, color: 'var(--admin-text)', margin: '6px 0 2px' }}>{appt.chamber?.name || appt.chamber?.chamber_name || appt.chamber_name || appt.hospital?.name || appt.hospital_name || 'General Facility'}</h4>
                    <p style={{ fontSize: 13, color: 'var(--admin-text-muted)', margin: 0 }}>{appt.chamber?.address || appt.hospital_address || appt.chamber_address || (appt.chamber_id ? 'Doctor Specialized Chamber' : 'Outpatient Department')}</p>
                  </div>
                  {(appt.hospital_public_id || appt.hospital?.public_id || appt.chamber_public_id || appt.chamber?.public_id) && (
                    <CompactUlid value={appt.hospital_public_id || appt.hospital?.public_id || appt.chamber_public_id || appt.chamber?.public_id} />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Patient Notes */}
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">📝 Clinical Notes & Symptoms</h3>
            </div>
            <div className="admin-card-body">
              <div style={{ minHeight: 100, padding: 20, background: 'rgba(245, 158, 11, 0.05)', borderRadius: 16, color: 'var(--admin-warning)', fontSize: 15, lineHeight: 1.6, border: '1px solid rgba(245, 158, 11, 0.1)' }}>
                {appt.notes || 'No specific clinical notes provided for this visit.'}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Entity Details */}
        <div className="avp-col" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          
          {/* Patient Profile */}
          <div className="admin-card" style={{ overflow: 'hidden' }}>
            <div style={{ height: 60, background: 'linear-gradient(135deg, var(--admin-primary), #00C9A7)' }} />
            <div className="admin-card-body" style={{ marginTop: -40, textAlign: 'center' }}>
              {(() => {
                const isRelative = appt.booking_for && appt.booking_for !== 'myself';
                const displayName = isRelative ? (appt.patient_name || appt.patient?.name || 'Relative Patient') : (appt.patient?.name || appt.user_name || 'Patient');
                const bookerId = appt.booker_patient_public_id || appt.booker?.patient_public_id || appt.user?.patient_public_id || appt.user_id;

                return (
                  <>
                    <div className="avp-patient-avatar" style={{ width: 80, height: 80, borderRadius: 24, background: 'var(--admin-card-bg)', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 900, color: 'var(--admin-primary)', boxShadow: 'var(--admin-shadow-lg)', border: '4px solid var(--admin-card-bg)' }}>
                      {displayName.charAt(0)?.toUpperCase() || 'P'}
                    </div>
                    <h4 style={{ fontWeight: 800, color: 'var(--admin-text)', fontSize: 18, marginTop: 16, marginBottom: 4 }}>{displayName}</h4>
                    
                    {isRelative ? (
                      <div style={{ display: 'inline-block', marginBottom: 16 }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          padding: '3px 10px',
                          borderRadius: 8,
                          fontSize: 12,
                          fontWeight: 700,
                          background: '#FEF3C7',
                          color: '#92400E',
                          border: '1px solid #FDE68A',
                          fontFamily: "'Hind Siliguri', sans-serif"
                        }}>
                          আত্মীয় ({appt.patient_relation || appt.patient?.patient_relation || 'Relative'})
                        </span>
                      </div>
                    ) : (
                      <p style={{ fontSize: 12, color: 'var(--admin-text-muted)', marginBottom: 20 }}>Patient Identity Profile</p>
                    )}
                    
                    <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {isRelative ? (
                        <>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '8px 0', borderBottom: '1px solid var(--admin-border)' }}>
                            <span style={{ color: 'var(--admin-text-muted)', fontWeight: 600 }}>বুকিংকারী</span>
                            {bookerId ? (
                              <Link to={`/admin/patients/view/${bookerId}`} style={{ fontWeight: 700, color: 'var(--admin-primary)', textDecoration: 'none' }}>
                                {appt.user_name || appt.booker?.name || 'Account Holder'}
                              </Link>
                            ) : (
                              <span style={{ fontWeight: 700, color: 'var(--admin-text)' }}>{appt.user_name || 'Account Holder'}</span>
                            )}
                          </div>
                          {(appt.patient_phone || appt.patient?.phone) && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '8px 0', borderBottom: '1px solid var(--admin-border)' }}>
                              <span style={{ color: 'var(--admin-text-muted)', fontWeight: 600 }}>রোগীর ফোন</span>
                              <span style={{ fontWeight: 700, color: 'var(--admin-text)' }}>{appt.patient_phone || appt.patient?.phone}</span>
                            </div>
                          )}
                          {(appt.patient_age || appt.patient?.patient_age) && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '8px 0', borderBottom: '1px solid var(--admin-border)' }}>
                              <span style={{ color: 'var(--admin-text-muted)', fontWeight: 600 }}>বয়স / লিঙ্গ</span>
                              <span style={{ fontWeight: 700, color: 'var(--admin-text)' }}>
                                {appt.patient_age || appt.patient?.patient_age} বছর {appt.patient_gender ? `• ${appt.patient_gender}` : ''}
                              </span>
                            </div>
                          )}
                        </>
                      ) : (
                        <>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13, padding: '8px 0', borderBottom: '1px solid var(--admin-border)' }}>
                            <span style={{ color: 'var(--admin-text-muted)', fontWeight: 600, flexShrink: 0 }}>Email</span>
                            <span style={{ fontWeight: 700, color: 'var(--admin-text)', overflowWrap: 'anywhere', textAlign: 'right' }}>{appt.user_email || '—'}</span>
                          </div>
                          {(appt.patient_public_id || appt.patient?.public_id) && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, padding: '8px 0', borderBottom: '1px solid var(--admin-border)' }}>
                              <span style={{ color: 'var(--admin-text-muted)', fontWeight: 600 }}>Patient ID</span>
                              <CompactUlid value={appt.patient_public_id || appt.patient?.public_id} />
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>

          {/* Doctor Profile */}
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">👨‍⚕️ Attending Doctor</h3>
            </div>
            <div className="admin-card-body">
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
                <div style={{ width: 50, height: 50, borderRadius: 12, background: 'rgba(0, 168, 140, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🩺</div>
                <div>
                  <h4 style={{ fontWeight: 800, color: 'var(--admin-text)', fontSize: 15, marginBottom: 2 }}>{appt.doctor_name}</h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--admin-primary)', textTransform: 'uppercase' }}>Medical Specialist</span>
                    {(appt.doctor_public_id || appt.doctor?.public_id) && (
                      <CompactUlid value={appt.doctor_public_id || appt.doctor?.public_id} />
                    )}
                  </div>
                </div>
              </div>
              <Link to={`/admin/doctors/view/${appt.doctor_public_id || appt.doctor_id}`} className="admin-btn admin-btn-outline admin-btn-sm" style={{ width: '100%', borderRadius: 10, justifyContent: 'center', textAlign: 'center', fontWeight: 700 }}>View Full Profile</Link>
            </div>
          </div>

          {/* Booking Economics */}
          {isAdmin && (
            <div className="admin-card" style={{ background: 'var(--admin-bg)' }}>
              <div className="admin-card-header">
                <h3 className="admin-card-title">💰 Economic Summary</h3>
              </div>
              <div className="admin-card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                  <span style={{ fontSize: 13, color: 'var(--admin-text-muted)' }}>Total Amount</span>
                  <span style={{ fontSize: 16, fontWeight: 900, color: 'var(--admin-text)' }}>৳{appt.amount || '0'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                  <span style={{ fontSize: 13, color: 'var(--admin-text-muted)' }}>Payment Status</span>
                  <span style={{ 
                    fontSize: 12, 
                    fontWeight: 800, 
                    padding: '2px 8px', 
                    borderRadius: 6,
                    background: appt.payment_status === 'Paid' ? '#DCFCE7' : '#FEF3C7',
                    color: appt.payment_status === 'Paid' ? '#15803D' : '#92400E'
                  }}>
                    {appt.payment_status === 'Paid' ? `✓ Paid (${appt.payment_method || 'Cash'})` : '⏳ Unpaid'}
                  </span>
                </div>
                {appt.payment_collector_name && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                    <span style={{ fontSize: 13, color: 'var(--admin-text-muted)' }}>Collected By</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--admin-text)' }}>
                      {appt.payment_collected_by_role === 'hospital' ? '🏦' : (appt.payment_collected_by_role === 'doctor' ? '🩺' : '🛡️')} {appt.payment_collector_name}
                    </span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
                  <span style={{ fontSize: 13, color: 'var(--admin-text-muted)' }}>Platform Fee</span>
                  <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--admin-primary)' }}>৳{appt.commission_amount || '0'} ({appt.commission_rate || 0}%)</span>
                </div>
                <div style={{ padding: '12px', background: 'var(--admin-card-bg)', borderRadius: 12, border: '1px dashed var(--admin-border)', fontSize: 12, color: 'var(--admin-text-muted)' }}>
                  Booking Source: <strong>{appt.created_via?.replace('_', ' ')}</strong> via <strong>{appt.created_by_name || 'System'}</strong>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          {(isDoctor || isAdmin) && (() => {
            const prescId = appt.prescription?.public_id || appt.prescription_public_id || appt.prescription_id
            const rawDate = appt.appointment_date || appt.date
            const isFuture = (() => {
              if (!rawDate) return false
              const d = new Date(rawDate)
              if (isNaN(d.getTime())) return false
              const today = new Date()
              today.setHours(0, 0, 0, 0)
              d.setHours(0, 0, 0, 0)
              return d.getTime() > today.getTime()
            })()

            if (prescId) {
              return (
                <button 
                  type="button"
                  onClick={() => navigate(`/admin/prescriptions/view/${prescId}`)}
                  className="admin-btn admin-btn-primary avp-rx-cta" 
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    padding: '14px 20px',
                    borderRadius: 14,
                    fontWeight: 800,
                    fontSize: 15,
                    letterSpacing: '0.01em',
                    textAlign: 'center',
                    background: 'linear-gradient(135deg, #00B875 0%, #059669 100%)',
                    border: 'none',
                    color: '#FFFFFF',
                    boxShadow: '0 8px 20px rgba(0, 184, 117, 0.28)',
                    cursor: 'pointer'
                  }}
                >
                  <span>👁️</span>
                  <span>View Prescription</span>
                </button>
              )
            }

            if (isFuture) {
              return (
                <button 
                  type="button"
                  disabled
                  className="admin-btn avp-rx-cta" 
                  style={{ 
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    textAlign: 'center',
                    padding: '14px 18px', 
                    borderRadius: 14, 
                    fontWeight: 700, 
                    fontSize: 13.5, 
                    background: '#f1f5f9', 
                    color: '#64748b', 
                    border: '1.5px dashed #cbd5e1', 
                    cursor: 'not-allowed' 
                  }}
                  title="Cannot write prescription before the scheduled appointment date"
                >
                  🔒 Prescription Locked (Scheduled for {new Date(rawDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })})
                </button>
              )
            }

            return (
              <button 
                type="button"
                onClick={() => navigate(`/admin/prescriptions/create?appointment_id=${appt.public_id || appt.id}`)}
                className="admin-btn admin-btn-primary avp-rx-cta" 
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  padding: '14px 20px',
                  borderRadius: 14,
                  fontWeight: 800,
                  fontSize: 15,
                  letterSpacing: '0.01em',
                  textAlign: 'center',
                  background: 'linear-gradient(135deg, #00B875 0%, #059669 100%)',
                  border: 'none',
                  color: '#FFFFFF',
                  boxShadow: '0 8px 20px rgba(0, 184, 117, 0.28)',
                  cursor: 'pointer'
                }}
              >
                <span>✍️</span>
                <span>Write Prescription</span>
              </button>
            )
          })()}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @media (max-width: 640px) {
          .avp-page { padding-bottom: 24px !important; }
          .avp-header {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 10px !important;
            margin-bottom: 14px !important;
          }
          .avp-title { font-size: 19px !important; }
          .avp-header-actions {
            width: 100% !important;
            gap: 8px !important;
          }
          .avp-header-actions > * {
            flex: 1 1 0 !important;
            justify-content: center !important;
            text-align: center !important;
            padding: 8px 12px !important;
            font-size: 13px !important;
          }
          .avp-main-grid { gap: 14px !important; }
          .avp-col { gap: 14px !important; }
          .avp-page .admin-card-header { padding: 12px 14px !important; }
          .avp-page .admin-card-title { font-size: 14.5px !important; }
          .avp-page .admin-card-body { padding: 14px !important; }
          .avp-status-body {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 12px !important;
          }
          .avp-status-head {
            display: flex !important;
            align-items: center !important;
            justify-content: space-between !important;
          }
          .avp-status-head > div { margin-top: 0 !important; }
          .avp-locked-pill { justify-content: center !important; text-align: center !important; font-size: 11.5px !important; }
          .avp-status-actions {
            flex-direction: column !important;
            align-items: stretch !important;
            width: 100% !important;
            gap: 8px !important;
          }
          .avp-cash-btn { width: 100% !important; padding: 9px 12px !important; font-size: 12.5px !important; }
          .avp-status-btn-row {
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
            gap: 6px !important;
            width: 100% !important;
          }
          .avp-status-btn-row button {
            width: 100% !important;
            justify-content: center !important;
            padding: 7px 6px !important;
            font-size: 12px !important;
          }
          .admin-content .avp-page .avp-schedule-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 10px !important;
          }
          .avp-sched-item {
            background: var(--admin-bg, #F8FAFC);
            border: 1px solid var(--admin-border, #E2E8F0);
            border-radius: 10px;
            padding: 9px 10px;
          }
          .avp-sched-item p { font-size: 13.5px !important; }
          .avp-venue-box { margin-top: 14px !important; padding: 12px 14px !important; border-radius: 12px !important; }
          .avp-venue-box h4 { font-size: 14.5px !important; }
          .avp-patient-avatar { width: 64px !important; height: 64px !important; font-size: 26px !important; border-radius: 18px !important; }
        }
      `}} />
    </div>
  )
}
