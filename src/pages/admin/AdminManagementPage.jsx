import { useState, useEffect, useMemo, useCallback } from 'react'
import { useAuth } from '../../context/AuthContext'
import { getUsers, createAdminUser, resetUserTwoFactor, toggleBlockUser } from '../../api/adminApi'
import { useDialog } from '../../hooks/useDialog'
import toast from 'react-hot-toast'
import {
  ShieldCheck, ShieldAlert, Plus, Search, RefreshCw, KeyRound, Lock, Eye, EyeOff,
  User, Mail, Phone, Crown, CheckCircle2, AlertTriangle, X, Loader2, Ban, Check,
  Shield, Users, Filter, Stethoscope, Building2, UserCheck, HeartHandshake, UserPlus
} from 'lucide-react'

export default function AdminManagementPage() {
  const { user: currentUser, isSuperAdmin } = useAuth()
  const { showSuccess, showError } = useDialog()

  // Active Tab: 'admins' (Staff Management) or 'two_factor' (All 2FA Enrolled Users)
  const [activeTab, setActiveTab] = useState('admins')

  // Lists and loading
  const [listData, setListData] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [page, setPage] = useState(1)
  const [perPage] = useState(25)

  // Counts
  const [adminCount, setAdminCount] = useState(0)
  const [twoFaCount, setTwoFaCount] = useState(0)

  // Filters
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')

  // Create Admin Modal State
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createLoading, setCreateLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'admin',
    password: '',
    password_confirmation: ''
  })
  const [formErrors, setFormErrors] = useState({})

  // Action Loading
  const [actionLoadingId, setActionLoadingId] = useState(null)

  // 2FA Reset Confirmation Modal State
  const [resetModalUser, setResetModalUser] = useState(null)
  const [resetLoading, setResetLoading] = useState(false)

  // Block/Unblock Confirmation Modal State
  const [blockModalUser, setBlockModalUser] = useState(null)
  const [blockLoading, setBlockLoading] = useState(false)

  // Fetch Data based on activeTab
  const fetchData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)

    try {
      if (activeTab === 'admins') {
        const params = {
          page,
          per_page: perPage,
          scope: 'admins',
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(roleFilter ? { role: roleFilter } : { role: 'admin,super-admin' })
        }
        const res = await getUsers(params)
        const data = res.data?.data || []
        const meta = res.data?.meta || {}

        const filtered = data.filter(u => 
          u.role === 'admin' || u.role === 'super-admin' || 
          u.registration_type === 'admin' ||
          (u.roles && (u.roles.includes('admin') || u.roles.includes('super-admin')))
        )
        setListData(filtered)
        if (!search.trim() && !roleFilter) {
          setAdminCount(meta.total ?? filtered.length)
        }
      } else {
        // Tab 2: All 2FA Users across the entire system
        const params = {
          page,
          per_page: perPage,
          two_factor: 1, // Only users with google2fa_enabled = true
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(roleFilter ? { role: roleFilter } : {})
        }
        const res = await getUsers(params)
        const data = res.data?.data || []
        const meta = res.data?.meta || {}

        setListData(data)
        if (!search.trim() && !roleFilter) {
          setTwoFaCount(meta.total ?? data.length)
        }
      }
    } catch {
      toast.error('তথ্য লোড করা যায়নি। অনুগ্রহ করে রিফ্রেশ করুন।')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [activeTab, page, perPage, search, roleFilter])

  // Fetch initial global tab counts
  const fetchTabCounts = useCallback(async () => {
    try {
      const [adminRes, twoFaRes] = await Promise.all([
        getUsers({ per_page: 1, scope: 'admins', role: 'admin,super-admin' }),
        getUsers({ per_page: 1, two_factor: 1 })
      ])
      if (adminRes.data?.meta?.total !== undefined) {
        setAdminCount(adminRes.data.meta.total)
      }
      if (twoFaRes.data?.meta?.total !== undefined) {
        setTwoFaCount(twoFaRes.data.meta.total)
      }
    } catch {
      // non-blocking
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    fetchTabCounts()
  }, [fetchTabCounts])

  // Reset page and filters on tab change
  const handleTabChange = (tab) => {
    setActiveTab(tab)
    setPage(1)
    setSearch('')
    setRoleFilter('')
  }

  // Handle Form Change
  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: '' }))
    }
  }

  // Handle Create Admin
  const handleCreateSubmit = async (e) => {
    e.preventDefault()
    const errors = {}

    if (!formData.name.trim()) errors.name = 'অ্যাডমিনের পুরো নাম লিখুন।'
    if (!formData.email.trim()) errors.email = 'ইমেইল ঠিকানা লিখুন।'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) errors.email = 'সঠিক ইমেইল ফরম্যাট দিন।'

    if (!formData.phone.trim()) errors.phone = 'মোবাইল নম্বর দিন।'
    else if (!/^01[3-9]\d{8}$/.test(formData.phone.trim())) errors.phone = '১১ সংখ্যার সঠিক মোবাইল নম্বর লিখুন (যেমন: 017XXXXXXXX)।'

    if (!formData.password) errors.password = 'পাসওয়ার্ড দিন।'
    else if (formData.password.length < 8) errors.password = 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।'

    if (formData.password !== formData.password_confirmation) {
      errors.password_confirmation = 'পাসওয়ার্ড দুটি মেলেনি।'
    }

    if (formData.role === 'super-admin' && !isSuperAdmin) {
      errors.role = 'শুধুমাত্র সুপার-অ্যাডমিন নতুন সুপার-অ্যাডমিন তৈরি করতে পারেন।'
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    setCreateLoading(true)
    try {
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        role: formData.role,
        password: formData.password
      }
      const res = await createAdminUser(payload)
      if (res.data?.success) {
        showSuccess({
          title: 'অ্যাকাউন্ট তৈরি সম্পন্ন',
          message: `${formData.role === 'super-admin' ? 'সুপার-অ্যাডমিন' : 'অ্যাডমিন'} (${formData.name}) অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে।`,
          confirmText: 'ঠিক আছে'
        })
        setShowCreateModal(false)
        setFormData({
          name: '',
          email: '',
          phone: '',
          role: 'admin',
          password: '',
          password_confirmation: ''
        })
        fetchData(true)
        fetchTabCounts()
      }
    } catch (err) {
      const errData = err.response?.data
      if (errData?.errors) {
        const mapped = {}
        for (const [k, v] of Object.entries(errData.errors)) {
          mapped[k] = Array.isArray(v) ? v[0] : v
        }
        setFormErrors(mapped)
      } else {
        toast.error(errData?.message || 'অ্যাডমিন অ্যাকাউন্ট তৈরি ব্যর্থ হয়েছে।')
      }
    } finally {
      setCreateLoading(false)
    }
  }

  // Open 2FA Reset Modal (Works for ANY user: Doctor, Hospital, Agent, Admin, etc.)
  const handleOpenReset2Fa = (targetUser) => {
    const isSuper = targetUser.role === 'super-admin' || (targetUser.roles && targetUser.roles.includes('super-admin'))
    if (isSuper && !isSuperAdmin) {
      showError({
        title: 'অনুমতি নেই',
        message: 'সুপার-অ্যাডমিনের ২-ধাপ যাচাই (2FA) শুধুমাত্র অন্য সুপার-অ্যাডমিন রিসেট করতে পারবেন।'
      })
      return
    }
    setResetModalUser(targetUser)
  }

  // Confirm and Execute 2FA Reset
  const handleConfirmReset2Fa = async () => {
    if (!resetModalUser) return
    setResetLoading(true)
    try {
      const res = await resetUserTwoFactor(resetModalUser.id)
      if (res.data?.success) {
        toast.success(res.data.message || '২FA সফলভাবে রিসেট করা হয়েছে।')
        setResetModalUser(null)
        fetchData(true)
      } else {
        toast.error(res.data?.message || '২FA রিসেট সম্পন্ন হয়নি।')
      }
    } catch (err) {
      toast.error(err.response?.data?.message || '২FA রিসেট ব্যর্থ হয়েছে।')
    } finally {
      setResetLoading(false)
    }
  }

  // Open Block / Unblock Modal (for Admins tab)
  const handleOpenBlockModal = (targetAdmin) => {
    if (targetAdmin.id === currentUser?.id) {
      toast.error('আপনি নিজের অ্যাকাউন্ট স্থগিত (Block) করতে পারবেন না।')
      return
    }

    if (targetAdmin.role === 'super-admin' || (targetAdmin.roles && targetAdmin.roles.includes('super-admin'))) {
      toast.error('সুপার-অ্যাডমিন অ্যাকাউন্ট স্থগিত করা যায় না।')
      return
    }

    setBlockModalUser(targetAdmin)
  }

  // Confirm and Execute Block / Unblock
  const handleConfirmToggleBlock = async () => {
    if (!blockModalUser) return
    const isBlocking = !blockModalUser.is_blocked
    setBlockLoading(true)
    try {
      const res = await toggleBlockUser(blockModalUser.id, isBlocking)
      if (res.data?.success) {
        toast.success(isBlocking ? 'অ্যাকাউন্ট স্থগিত করা হয়েছে।' : 'অ্যাকাউন্ট পুনরায় সক্রিয় করা হয়েছে।')
        setBlockModalUser(null)
        fetchData(true)
      } else {
        toast.error(err.response?.data?.message || 'অপারেশন ব্যর্থ হয়েছে।')
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'অপারেশন ব্যর্থ হয়েছে।')
    } finally {
      setBlockLoading(false)
    }
  }

  // Render Role Badge dynamically based on roles/type
  const renderRoleBadge = (u) => {
    const roles = u.roles || []
    const isSuper = u.role === 'super-admin' || roles.includes('super-admin')
    const isAdminRole = u.role === 'admin' || roles.includes('admin')
    const isDoctor = u.role === 'doctor' || roles.includes('doctor') || u.registration_type === 'doctor'
    const isHospital = u.role === 'hospital' || roles.includes('hospital') || u.registration_type === 'hospital' || roles.includes('manager')
    const isAgent = u.role === 'agent' || roles.includes('agent') || u.registration_type === 'agent'

    if (isSuper) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 6, background: '#FEF3C7', color: '#92400E', fontWeight: 700, fontSize: 12 }}>
          <Crown size={13} /> সুপার অ্যাডমিন
        </span>
      )
    }
    if (isAdminRole) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 6, background: '#E0F2FE', color: '#075985', fontWeight: 700, fontSize: 12 }}>
          <Shield size={13} /> সিস্টেম অ্যাডমিন
        </span>
      )
    }
    if (isDoctor) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 6, background: '#CCFBF1', color: '#0F766E', fontWeight: 700, fontSize: 12 }}>
          <Stethoscope size={13} /> ডাক্তার (Doctor)
        </span>
      )
    }
    if (isHospital) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 6, background: '#E0E7FF', color: '#3730A3', fontWeight: 700, fontSize: 12 }}>
          <Building2 size={13} /> হাসপাতাল (Hospital)
        </span>
      )
    }
    if (isAgent) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 6, background: '#F3E8FF', color: '#6B21A8', fontWeight: 700, fontSize: 12 }}>
          <HeartHandshake size={13} /> এজেন্ট (Agent)
        </span>
      )
    }
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 6, background: '#F1F5F9', color: '#475569', fontWeight: 600, fontSize: 12 }}>
        <User size={13} /> সাধারণ ইউজার
      </span>
    )
  }

  const formatDateTime = (iso) => {
    if (!iso) return '—'
    try {
      return new Date(iso).toLocaleDateString('bn-BD', {
        day: '2-digit', month: 'short', year: 'numeric'
      })
    } catch {
      return iso
    }
  }

  return (
    <div className="admin-page-container" style={{ padding: '24px 28px', maxWidth: 1400, margin: '0 auto' }}>
      {/* Page Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 16,
        marginBottom: 20
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            background: 'linear-gradient(135deg, #0284C7 0%, #0369A1 100%)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 14px rgba(2, 132, 199, 0.25)'
          }}>
            <ShieldCheck size={26} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: 'var(--admin-text, #0F172A)' }}>
              {activeTab === 'admins' ? 'Admins & Staff (অ্যাডমিন ব্যবস্থাপনা)' : 'Two-Factor Security Desk (সকল ২FA ব্যবহারকারী)'}
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--admin-text-muted, #64748B)' }}>
              {activeTab === 'admins'
                ? 'সিস্টেমের সমস্ত অ্যাডমিন ও সুপার-অ্যাডমিন অ্যাকাউন্ট নিয়ন্ত্রণ ও নতুন অ্যাকাউন্ট তৈরি করুন'
                : 'সিস্টেমের যেসকল ডাক্তার, হাসপাতাল, এজেন্ট ও অ্যাডমিনের Google 2FA চালু রয়েছে তাদের তালিকা ও রিসেট ডেস্ক'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => fetchData(true)}
            disabled={loading || refreshing}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '9px 14px',
              borderRadius: 10,
              border: '1px solid var(--admin-border, #E2E8F0)',
              background: 'var(--admin-card-bg, #FFFFFF)',
              color: 'var(--admin-text, #334155)',
              fontSize: 13,
              fontWeight: 600,
              cursor: loading || refreshing ? 'wait' : 'pointer'
            }}
          >
            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
            রিফ্রেশ
          </button>

          {activeTab === 'admins' && (
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '9px 18px',
                borderRadius: 10,
                border: 'none',
                background: 'linear-gradient(135deg, #0D9488 0%, #0F766E 100%)',
                color: '#FFFFFF',
                fontSize: 13.5,
                fontWeight: 700,
                boxShadow: '0 4px 12px rgba(13, 148, 136, 0.25)',
                cursor: 'pointer'
              }}
            >
              <Plus size={16} />
              নতুন অ্যাডমিন তৈরি করুন
            </button>
          )}
        </div>
      </div>

      {/* Tabs Navigation */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        borderBottom: '2px solid #E2E8F0',
        marginBottom: 20
      }}>
        <button
          type="button"
          onClick={() => handleTabChange('admins')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 18px',
            border: 'none',
            borderBottom: activeTab === 'admins' ? '3px solid #0284C7' : '3px solid transparent',
            marginBottom: -2,
            background: 'transparent',
            color: activeTab === 'admins' ? '#0284C7' : '#64748B',
            fontWeight: activeTab === 'admins' ? 800 : 600,
            fontSize: 14,
            cursor: 'pointer',
            transition: 'all 0.15s'
          }}
        >
          <UserPlus size={17} />
          অ্যাডমিন ও স্টাফ (Admins & Staff)
          {adminCount > 0 && (
            <span style={{
              fontSize: 11,
              fontWeight: 800,
              padding: '2px 8px',
              borderRadius: 99,
              background: activeTab === 'admins' ? '#E0F2FE' : '#F1F5F9',
              color: activeTab === 'admins' ? '#0369A1' : '#64748B'
            }}>
              {adminCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('two_factor')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 18px',
            border: 'none',
            borderBottom: activeTab === 'two_factor' ? '3px solid #0D9488' : '3px solid transparent',
            marginBottom: -2,
            background: 'transparent',
            color: activeTab === 'two_factor' ? '#0D9488' : '#64748B',
            fontWeight: activeTab === 'two_factor' ? 800 : 600,
            fontSize: 14,
            cursor: 'pointer',
            transition: 'all 0.15s'
          }}
        >
          <KeyRound size={17} />
          সকল ২FA ব্যবহারকারী (All 2FA Security Desk)
          <span style={{
            fontSize: 11,
            fontWeight: 800,
            padding: '2px 8px',
            borderRadius: 99,
            background: activeTab === 'two_factor' ? '#CCFBF1' : '#F1F5F9',
            color: activeTab === 'two_factor' ? '#0F766E' : '#64748B'
          }}>
            {twoFaCount > 0 ? twoFaCount : 'লাইভ'}
          </span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div style={{
        background: 'var(--admin-card-bg, #FFFFFF)',
        border: '1px solid var(--admin-border, #E2E8F0)',
        borderRadius: 14,
        padding: '16px 20px',
        marginBottom: 20,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 14,
        boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 320px', maxWidth: 450 }}>
          <div style={{ position: 'relative', width: '100%' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
            <input
              type="text"
              placeholder={activeTab === 'admins' ? "নাম, ইমেইল বা ফোন নম্বর দিয়ে অ্যাডমিন খুঁজুন..." : "নাম, ইমেইল বা মোবাইল দিয়ে ২FA ব্যবহারকারী খুঁজুন..."}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              style={{
                width: '100%',
                padding: '9px 14px 9px 36px',
                borderRadius: 8,
                border: '1px solid var(--admin-border, #CBD5E1)',
                background: 'transparent',
                fontSize: 13,
                color: 'var(--admin-text, #0F172A)',
                outline: 'none'
              }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Filter size={15} color="#64748B" />
            <span style={{ fontSize: 12.5, fontWeight: 600, color: '#64748B' }}>ভূমিকা:</span>
            {activeTab === 'admins' ? (
              <select
                value={roleFilter}
                onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
                style={{
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1px solid var(--admin-border, #CBD5E1)',
                  background: 'var(--admin-card-bg, #FFFFFF)',
                  fontSize: 13,
                  color: 'var(--admin-text, #0F172A)',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="">সব অ্যাডমিন (All Staff)</option>
                <option value="super-admin">👑 সুপার-অ্যাডমিন (Super Admin)</option>
                <option value="admin">🛡️ সিস্টেম অ্যাডমিন (Admin)</option>
              </select>
            ) : (
              <select
                value={roleFilter}
                onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
                style={{
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1px solid var(--admin-border, #CBD5E1)',
                  background: 'var(--admin-card-bg, #FFFFFF)',
                  fontSize: 13,
                  color: 'var(--admin-text, #0F172A)',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="">সকল ২FA ইউজার (All 2FA Users)</option>
                <option value="doctor">👨‍⚕️ ডাক্তার (Doctor)</option>
                <option value="hospital">🏥 হাসপাতাল (Hospital)</option>
                <option value="agent">🤝 এজেন্ট (Agent)</option>
                <option value="super-admin">👑 সুপার অ্যাডমিন (Super Admin)</option>
                <option value="admin">🛡️ সিস্টেম অ্যাডমিন (Admin)</option>
                <option value="patient">👤 সাধারণ রোগী (Patient)</option>
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div style={{
        background: 'var(--admin-card-bg, #FFFFFF)',
        border: '1px solid var(--admin-border, #E2E8F0)',
        borderRadius: 14,
        overflow: 'hidden',
        boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
      }}>
        {loading ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#64748B' }}>
            <Loader2 size={28} className="animate-spin" style={{ margin: '0 auto 10px', color: '#0D9488' }} />
            <p style={{ margin: 0, fontSize: 13.5 }}>তথ্য লোড হচ্ছে...</p>
          </div>
        ) : listData.length === 0 ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#64748B' }}>
            <Users size={36} style={{ margin: '0 auto 10px', color: '#CBD5E1' }} />
            <h4 style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 700, color: '#334155' }}>
              {activeTab === 'admins' ? 'কোনো অ্যাডমিন পাওয়া যায়নি' : '২FA সক্রিয় কোনো ব্যবহারকারী পাওয়া যায়নি'}
            </h4>
            <p style={{ margin: 0, fontSize: 13 }}>ফিল্টার পরিবর্তন করুন অথবা সার্চ করে পুনরায় চেষ্টা করুন।</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto', width: '100%' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  <th style={{ padding: '14px 18px', fontWeight: 700 }}>ব্যবহারকারীর তথ্য</th>
                  <th style={{ padding: '14px 18px', fontWeight: 700 }}>মোবাইল নম্বর</th>
                  <th style={{ padding: '14px 18px', fontWeight: 700 }}>ভূমিকা (Role)</th>
                  <th style={{ padding: '14px 18px', fontWeight: 700 }}>Google 2FA</th>
                  {activeTab === 'two_factor' && (
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>নিবন্ধন তারিখ</th>
                  )}
                  {activeTab === 'admins' && (
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>স্ট্যাটাস</th>
                  )}
                  <th style={{ padding: '14px 18px', fontWeight: 700, textAlign: 'right' }}>২FA রিসেট / অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {listData.map((u) => {
                  const isSelf = u.id === currentUser?.id
                  const isSuper = u.role === 'super-admin' || (u.roles && u.roles.includes('super-admin'))
                  const isBlocked = u.is_blocked

                  return (
                    <tr
                      key={u.id}
                      style={{
                        borderBottom: '1px solid #F1F5F9',
                        transition: 'background 0.15s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#F8FAFC'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{
                            width: 38,
                            height: 38,
                            borderRadius: '50%',
                            background: isSuper ? '#FEF3C7' : '#E0F2FE',
                            color: isSuper ? '#D97706' : '#0284C7',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: 14,
                            flexShrink: 0
                          }}>
                            {isSuper ? <Crown size={18} /> : (u.name ? u.name.charAt(0).toUpperCase() : 'U')}
                          </div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span style={{ fontWeight: 700, color: '#0F172A' }}>{u.name}</span>
                              {isSelf && (
                                <span style={{
                                  fontSize: 10.5,
                                  fontWeight: 700,
                                  padding: '1px 7px',
                                  borderRadius: 99,
                                  background: '#E2E8F0',
                                  color: '#334155'
                                }}>
                                  আপনি
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>{u.email || 'ইমেইল নেই'}</div>
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '14px 18px', color: '#334155', fontWeight: 600 }}>
                        {u.phone || '—'}
                      </td>

                      <td style={{ padding: '14px 18px' }}>
                        {renderRoleBadge(u)}
                      </td>

                      <td style={{ padding: '14px 18px' }}>
                        {u.google2fa_enabled ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '3px 9px',
                            borderRadius: 6,
                            background: '#ECFDF5',
                            color: '#065F46',
                            fontWeight: 700,
                            fontSize: 12
                          }}>
                            <CheckCircle2 size={13} /> সক্রিয় (Active)
                          </span>
                        ) : (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '3px 9px',
                            borderRadius: 6,
                            background: '#FFFBEB',
                            color: '#92400E',
                            fontWeight: 600,
                            fontSize: 12
                          }}>
                            <AlertTriangle size={13} /> নিষ্ক্রিয়
                          </span>
                        )}
                      </td>

                      {activeTab === 'two_factor' && (
                        <td style={{ padding: '14px 18px', color: '#64748B', fontSize: 12.5 }}>
                          {formatDateTime(u.created_at)}
                        </td>
                      )}

                      {activeTab === 'admins' && (
                        <td style={{ padding: '14px 18px' }}>
                          {isBlocked ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 6, background: '#FEF2F2', color: '#991B1B', fontWeight: 600, fontSize: 12 }}>
                              <Ban size={13} /> স্থগিত
                            </span>
                          ) : (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 6, background: '#F0FDF4', color: '#166534', fontWeight: 600, fontSize: 12 }}>
                              <Check size={13} /> সক্রিয়
                            </span>
                          )}
                        </td>
                      )}

                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          {/* 2FA Reset Button (Available for ANY user with 2FA enabled!) */}
                          {u.google2fa_enabled && (
                            <button
                              type="button"
                              onClick={() => handleOpenReset2Fa(u)}
                              disabled={actionLoadingId === u.id || (isSuper && !isSuperAdmin)}
                              title={isSuper && !isSuperAdmin ? 'শুধুমাত্র সুপার-অ্যাডমিন এটি করতে পারেন' : 'Google Authenticator 2FA রিসেট করুন'}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                padding: '6px 12px',
                                borderRadius: 8,
                                border: '1px solid #FCD34D',
                                background: '#FFFBEB',
                                color: '#92400E',
                                fontSize: 12,
                                fontWeight: 700,
                                cursor: isSuper && !isSuperAdmin ? 'not-allowed' : 'pointer',
                                opacity: isSuper && !isSuperAdmin ? 0.6 : 1,
                                boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                              }}
                            >
                              <KeyRound size={13} />
                              2FA রিসেট
                            </button>
                          )}

                          {/* Block Button in Admins tab */}
                          {activeTab === 'admins' && !isSelf && !isSuper && (
                            <button
                              type="button"
                              onClick={() => handleOpenBlockModal(u)}
                              disabled={actionLoadingId === u.id}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                padding: '6px 11px',
                                borderRadius: 8,
                                border: isBlocked ? '1px solid #86EFAC' : '1px solid #FCA5A5',
                                background: isBlocked ? '#F0FDF4' : '#FEF2F2',
                                color: isBlocked ? '#166534' : '#991B1B',
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                            >
                              <Ban size={13} />
                              {isBlocked ? 'সক্রিয় করুন' : 'স্থগিত'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Admin Modal */}
      {showCreateModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: 16
        }}>
          <div style={{
            background: '#FFFFFF',
            borderRadius: 18,
            maxWidth: 500,
            width: '100%',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            border: '1px solid #E2E8F0',
            overflow: 'hidden'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '18px 24px',
              borderBottom: '1px solid #F1F5F9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#F8FAFC'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: '#0D9488',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
                    নতুন অ্যাডমিন অ্যাকাউন্ট তৈরি
                  </h3>
                  <p style={{ margin: 0, fontSize: 12, color: '#64748B' }}>সিস্টেম অ্যাডমিন বা সুপার-অ্যাডমিন যোগ করুন</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: 4 }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleCreateSubmit} style={{ padding: 24 }}>
              {/* Name */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                  পুরো নাম (Full Name) *
                </label>
                <input
                  type="text"
                  placeholder="যেমন: মো: রফিকুল ইসলাম"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 8,
                    border: formErrors.name ? '1px solid #EF4444' : '1px solid #CBD5E1',
                    fontSize: 13,
                    outline: 'none'
                  }}
                />
                {formErrors.name && <div style={{ fontSize: 11.5, color: '#DC2626', marginTop: 3 }}>{formErrors.name}</div>}
              </div>

              {/* Email */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                  ইমেইল ঠিকানা (Email) *
                </label>
                <input
                  type="email"
                  placeholder="admin@example.com"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 8,
                    border: formErrors.email ? '1px solid #EF4444' : '1px solid #CBD5E1',
                    fontSize: 13,
                    outline: 'none'
                  }}
                />
                {formErrors.email && <div style={{ fontSize: 11.5, color: '#DC2626', marginTop: 3 }}>{formErrors.email}</div>}
              </div>

              {/* Mobile */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                  মোবাইল নম্বর (11-Digit Mobile for 2FA) *
                </label>
                <input
                  type="text"
                  maxLength={11}
                  placeholder="017XXXXXXXX"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value.replace(/\D/g, ''))}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 8,
                    border: formErrors.phone ? '1px solid #EF4444' : '1px solid #CBD5E1',
                    fontSize: 13,
                    outline: 'none'
                  }}
                />
                {formErrors.phone && <div style={{ fontSize: 11.5, color: '#DC2626', marginTop: 3 }}>{formErrors.phone}</div>}
              </div>

              {/* Role Selection */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                  ভূমিকা / পজিশন (Role) *
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => handleInputChange('role', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 8,
                    border: formErrors.role ? '1px solid #EF4444' : '1px solid #CBD5E1',
                    fontSize: 13,
                    outline: 'none',
                    cursor: 'pointer',
                    background: '#FFFFFF'
                  }}
                >
                  <option value="admin">🛡️ সিস্টেম অ্যাডমিন (System Administrator)</option>
                  <option value="super-admin" disabled={!isSuperAdmin}>
                    👑 সুপার-অ্যাডমিন (Super-Admin) {!isSuperAdmin ? '(শুধুমাত্র সুপার-অ্যাডমিনের জন্য)' : ''}
                  </option>
                </select>
                {formErrors.role && <div style={{ fontSize: 11.5, color: '#DC2626', marginTop: 3 }}>{formErrors.role}</div>}
              </div>

              {/* Password */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                    পাসওয়ার্ড *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="কমপক্ষে ৮ অক্ষর"
                      value={formData.password}
                      onChange={(e) => handleInputChange('password', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '9px 34px 9px 12px',
                        borderRadius: 8,
                        border: formErrors.password ? '1px solid #EF4444' : '1px solid #CBD5E1',
                        fontSize: 13,
                        outline: 'none'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {formErrors.password && <div style={{ fontSize: 11.5, color: '#DC2626', marginTop: 3 }}>{formErrors.password}</div>}
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                    কনফার্ম পাসওয়ার্ড *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="পুনরায় লিখুন"
                      value={formData.password_confirmation}
                      onChange={(e) => handleInputChange('password_confirmation', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '9px 34px 9px 12px',
                        borderRadius: 8,
                        border: formErrors.password_confirmation ? '1px solid #EF4444' : '1px solid #CBD5E1',
                        fontSize: 13,
                        outline: 'none'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}
                    >
                      {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {formErrors.password_confirmation && <div style={{ fontSize: 11.5, color: '#DC2626', marginTop: 3 }}>{formErrors.password_confirmation}</div>}
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  style={{
                    padding: '9px 16px',
                    borderRadius: 8,
                    border: '1px solid #CBD5E1',
                    background: '#FFFFFF',
                    color: '#475569',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={createLoading}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '9px 20px',
                    borderRadius: 8,
                    border: 'none',
                    background: 'linear-gradient(135deg, #0D9488 0%, #0F766E 100%)',
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: createLoading ? 'wait' : 'pointer'
                  }}
                >
                  {createLoading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                  তৈরি করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2FA Reset Confirmation Modal */}
      {resetModalUser && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: 16
        }}>
          <div style={{
            background: '#FFFFFF',
            borderRadius: 16,
            width: '100%',
            maxWidth: 500,
            overflow: 'hidden',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            border: '1px solid #E2E8F0',
            animation: 'fadeIn 0.15s ease-out'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '18px 24px',
              borderBottom: '1px solid #FEF3C7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#FFFBEB'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  background: '#FEF3C7',
                  border: '1px solid #FCD34D',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#D97706',
                  flexShrink: 0
                }}>
                  <KeyRound size={22} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#92400E' }}>
                    ২-ধাপ যাচাই (2FA) রিসেট নিশ্চিতকরণ
                  </h3>
                  <p style={{ margin: 0, fontSize: 12, color: '#B45309', marginTop: 2 }}>
                    Google Authenticator রি-লিংক অথবা অপসারণ
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !resetLoading && setResetModalUser(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  padding: 4,
                  borderRadius: 6
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '20px 24px' }}>
              {/* Target User Info Card */}
              <div style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: 12,
                padding: '14px 16px',
                marginBottom: 16
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, flexWrap: 'wrap', gap: 6 }}>
                  <span style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                    {resetModalUser.name}
                  </span>
                  <div>
                    {renderRoleBadge(resetModalUser)}
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 12.5, color: '#64748B' }}>
                  {resetModalUser.email && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Mail size={13} color="#94A3B8" /> {resetModalUser.email}
                    </div>
                  )}
                  {resetModalUser.phone && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Phone size={13} color="#94A3B8" /> {resetModalUser.phone}
                    </div>
                  )}
                </div>
                <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px dashed #E2E8F0', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#0F766E', fontWeight: 600 }}>
                  <ShieldCheck size={14} /> বর্তমান স্ট্যাটাস: Google Authenticator সক্রিয় রয়েছে
                </div>
              </div>

              {/* Warning Notice Box */}
              <div style={{
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                borderRadius: 10,
                padding: '12px 14px',
                display: 'flex',
                gap: 10,
                alignItems: 'flex-start',
                marginBottom: 20
              }}>
                <AlertTriangle size={18} color="#DC2626" style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ fontSize: 12.5, color: '#991B1B', lineHeight: 1.55 }}>
                  <strong>সতর্কতা:</strong> আপনি কি নিশ্চিতভাবে এই ব্যবহারকারীর ২-ধাপ যাচাই (2FA) রিসেট করতে চান?
                  রিসেট সম্পন্ন হলে ব্যবহারকারীর বর্তমান Google Authenticator কোড ও ব্যাকআপ কোডগুলো বাতিল হয়ে যাবে এবং তিনি পাসওয়ার্ড দিয়ে সরাসরি লগইন করতে পারবেন।
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setResetModalUser(null)}
                  disabled={resetLoading}
                  style={{
                    padding: '9px 18px',
                    borderRadius: 8,
                    border: '1px solid #CBD5E1',
                    background: '#FFFFFF',
                    color: '#475569',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: resetLoading ? 'not-allowed' : 'pointer'
                  }}
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReset2Fa}
                  disabled={resetLoading}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '9px 20px',
                    borderRadius: 8,
                    border: 'none',
                    background: 'linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)',
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: resetLoading ? 'wait' : 'pointer',
                    boxShadow: '0 2px 4px rgba(220, 38, 38, 0.25)'
                  }}
                >
                  {resetLoading ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
                  {resetLoading ? 'রিসেট হচ্ছে...' : 'হ্যাঁ, 2FA রিসেট করুন'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Block / Unblock Modal */}
      {blockModalUser && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: 16
        }}>
          <div style={{
            background: '#FFFFFF',
            borderRadius: 16,
            width: '100%',
            maxWidth: 460,
            overflow: 'hidden',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            border: '1px solid #E2E8F0'
          }}>
            <div style={{
              padding: '18px 24px',
              borderBottom: '1px solid #F1F5F9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: blockModalUser.is_blocked ? '#F0FDF4' : '#FEF2F2'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: blockModalUser.is_blocked ? '#DCFCE7' : '#FEE2E2',
                  border: blockModalUser.is_blocked ? '1px solid #86EFAC' : '1px solid #FCA5A5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: blockModalUser.is_blocked ? '#166534' : '#991B1B'
                }}>
                  {blockModalUser.is_blocked ? <Check size={20} /> : <Ban size={20} />}
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: blockModalUser.is_blocked ? '#166534' : '#991B1B' }}>
                    {blockModalUser.is_blocked ? 'অ্যাকাউন্ট সক্রিয় নিশ্চিতকরণ' : 'অ্যাকাউন্ট স্থগিত নিশ্চিতকরণ'}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !blockLoading && setBlockModalUser(null)}
                style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: 4 }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '20px 24px' }}>
              <p style={{ margin: 0, fontSize: 13.5, color: '#334155', lineHeight: 1.6, marginBottom: 20 }}>
                আপনি কি নিশ্চিতভাবে <strong>{blockModalUser.name}</strong>-এর অ্যাকাউন্টটি{' '}
                {blockModalUser.is_blocked ? 'পুনরায় সক্রিয় (Unblock)' : 'সাময়িকভাবে স্থগিত (Block)'} করতে চান?
              </p>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setBlockModalUser(null)}
                  disabled={blockLoading}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 8,
                    border: '1px solid #CBD5E1',
                    background: '#FFFFFF',
                    color: '#475569',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={handleConfirmToggleBlock}
                  disabled={blockLoading}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 18px',
                    borderRadius: 8,
                    border: 'none',
                    background: blockModalUser.is_blocked ? '#16A34A' : '#DC2626',
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: blockLoading ? 'wait' : 'pointer'
                  }}
                >
                  {blockLoading ? <Loader2 size={15} className="animate-spin" /> : (blockModalUser.is_blocked ? <Check size={15} /> : <Ban size={15} />)}
                  {blockLoading ? 'প্রক্রিয়াধীন...' : (blockModalUser.is_blocked ? 'সক্রিয় করুন' : 'স্থগিত করুন')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
