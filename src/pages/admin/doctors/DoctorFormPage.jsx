import { getErrorMessage } from '../../../utils/errorHelper'
import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import { useAuth } from '../../../context/AuthContext'
import { useDialog } from '../../../hooks/useDialog'
import { DIALOG_MESSAGES } from '../../../utils/dialogMessages'
import { getDoctor } from '../../../api/adminApi'
import { markItemSeen } from '../../../utils/seenTracker'
import { useAdminDoctorLookups, useAdminDoctorMutations } from '../../../features/doctors/useAdminDoctors'
import { FormSkeleton } from '../../../components/common/Skeletons'
import { Award, Plus, Trash2, Eye, EyeOff, RefreshCw, Copy, Check } from 'lucide-react'
import { useActiveMedicalDegrees, useActiveDoctorDesignations } from '../../../features/credentials/useDoctorCredentials'

const generateStrongPassword = (length = 10) => {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const lower = 'abcdefghjkmnpqrstuvwxyz'
  const digits = '23456789'
  const all = upper + lower + digits
  const pick = (charset) => {
    const arr = new Uint32Array(1)
    window.crypto.getRandomValues(arr)
    return charset[arr[0] % charset.length]
  }
  const chars = [pick(upper), pick(lower), pick(digits)]
  while (chars.length < length) {
    chars.push(pick(all))
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const arr = new Uint32Array(1)
    window.crypto.getRandomValues(arr)
    const j = arr[0] % (i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

const formatValidationSummary = (errObj) => {
  const list = Object.values(errObj || {})
    .map(v => (Array.isArray(v) ? v[0] : v))
    .filter(Boolean)
  if (list.length === 0) return 'অনুগ্রহ করে লাল চিহ্নিত ফিল্ডগুলো সঠিকভাবে পূরণ করুন।'
  if (list.length === 1) return list[0]
  const shown = list.slice(0, 6).map(msg => `• ${msg}`)
  if (list.length > 6) shown.push(`• আরও ${list.length - 6}টি ফিল্ডে ত্রুটি রয়েছে।`)
  return shown.join('\n')
}

// Premium Searchable Select Component
function SearchableSelect({ id, label, options, value, onChange, placeholder, disabled = false, error = '' }) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const dropdownRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setIsOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const selectedOption = (options || []).find(opt => opt.id.toString() === (value || '').toString())
  const filteredOptions = (options || [])
    .filter(opt => (opt.name || '').toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''))

  const hasErr = !!error

  return (
    <div id={id} className="admin-form-group" ref={dropdownRef} style={{ position: 'relative', opacity: disabled ? 0.6 : 1 }}>
      <label className="admin-form-label">
        {typeof label === 'string' && label.trim().endsWith('*') ? (
          <>{label.trim().slice(0, -1).trimEnd()} <span style={{ color: '#EF4444', fontWeight: 700 }}>*</span></>
        ) : label}
      </label>
      <div 
        className={`admin-form-input ${hasErr ? 'has-error' : ''}`}
        style={{ 
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', 
          cursor: disabled ? 'not-allowed' : 'pointer', background: 'var(--admin-card-bg)', 
          height: 48, padding: '0 16px', borderRadius: 12, border: hasErr ? '1.5px solid #EF4444' : '1px solid var(--admin-border)',
          fontSize: 14, fontWeight: 500, transition: 'all 0.2s', color: 'var(--admin-text)'
        }}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span style={{ color: selectedOption ? 'var(--admin-text)' : 'var(--admin-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selectedOption ? selectedOption.name : placeholder}
        </span>
        <span style={{ fontSize: 10, color: 'var(--admin-text-muted)' }}>{isOpen ? '▲' : '▼'}</span>
      </div>

      {error && <div className="admin-form-error" style={{ marginTop: 4 }}>{error}</div>}

      {isOpen && (
        <div style={{ 
          position: 'absolute', top: '100%', left: 0, right: 0,
          background: 'var(--admin-card-bg)', border: '1px solid var(--admin-border)', borderRadius: 12, marginTop: 8,
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2)', overflow: 'hidden', zIndex: 1000
        }}>
          <div style={{ padding: '12px', borderBottom: '1px solid var(--admin-border)', background: 'rgba(0,0,0,0.02)' }}>
            <input 
              type="text" 
              autoFocus
              placeholder="Search..." 
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--admin-border)', outline: 'none', fontSize: 13, background: 'var(--admin-card-bg)', color: 'var(--admin-text)' }}
              value={search}
              onChange={e => setSearch(e.target.value)}
              onClick={e => e.stopPropagation()}
            />
          </div>
          <div style={{ maxHeight: 200, overflowY: 'auto' }}>
            {filteredOptions.length === 0 ? (
              <div style={{ padding: '16px', textAlign: 'center', color: 'var(--admin-text-muted)', fontSize: 13 }}>No results</div>
            ) : (
              filteredOptions.map(opt => (
                <div 
                  key={opt.id} 
                  style={{ 
                    padding: '10px 16px', fontSize: 14, cursor: 'pointer', 
                    background: (value || '').toString() === opt.id.toString() ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                    color: 'var(--admin-text)',
                    borderBottom: '1px solid var(--admin-border)'
                  }}
                  onMouseEnter={(e) => e.target.style.background = 'rgba(0,0,0,0.03)'}
                  onMouseLeave={(e) => e.target.style.background = (value || '').toString() === opt.id.toString() ? 'rgba(99, 102, 241, 0.1)' : 'transparent'}
                  onClick={() => {
                    onChange(opt.id.toString(), opt)
                    setIsOpen(false)
                    setSearch('')
                  }}
                >
                  {opt.name}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function calculateExperienceDuration(fromDate, toDate, isCurrent) {
  if (!fromDate) return ''

  let startYear, startMonth
  if (fromDate.includes('-')) {
    const parts = fromDate.split('-')
    startYear = parseInt(parts[0], 10)
    startMonth = parts[1] ? parseInt(parts[1], 10) : 1
  } else {
    startYear = parseInt(fromDate, 10)
    startMonth = 1
  }
  if (isNaN(startYear)) return ''

  let endYear, endMonth
  if (isCurrent) {
    const now = new Date()
    endYear = now.getFullYear()
    endMonth = now.getMonth() + 1
  } else if (toDate) {
    if (toDate.includes('-')) {
      const parts = toDate.split('-')
      endYear = parseInt(parts[0], 10)
      endMonth = parts[1] ? parseInt(parts[1], 10) : 12
    } else {
      endYear = parseInt(toDate, 10)
      endMonth = 12
    }
  } else {
    return ''
  }
  if (isNaN(endYear)) return ''

  let totalMonths = (endYear - startYear) * 12 + (endMonth - startMonth)
  if (totalMonths < 0) totalMonths = 0
  if (totalMonths === 0) totalMonths = 1

  const years = Math.floor(totalMonths / 12)
  const months = totalMonths % 12

  const parts = []
  if (years > 0) parts.push(`${years} ${years === 1 ? 'Year' : 'Years'}`)
  if (months > 0) parts.push(`${months} ${months === 1 ? 'Month' : 'Months'}`)

  return parts.length > 0 ? parts.join(' ') : '1 Month'
}

function formatExperiencePeriod(fromDate, toDate, isCurrent) {
  if (!fromDate) return ''
  const formatM = (str) => {
    if (!str) return ''
    if (str.includes('-')) {
      const [y, m] = str.split('-')
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      const mIdx = parseInt(m, 10) - 1
      return (monthNames[mIdx] ? `${monthNames[mIdx]} ` : '') + y
    }
    return str
  }
  const fromStr = formatM(fromDate)
  if (isCurrent) return `${fromStr} - Present`
  if (!toDate) return fromStr
  const toStr = formatM(toDate)
  return `${fromStr} - ${toStr}`
}

export default function DoctorFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAdmin, isDoctor, isManager, fetchCurrentUser } = useAuth()
  const { showSuccess, showError } = useDialog()
  const isEdit = !!id
  const canEditPhone = isAdmin || !isEdit
  const canEditBmdc = isAdmin || !isEdit

  const [form, setForm] = useState({
    name: '', name_bn: '', slug: '', slug_bn: '', 
    specialty_id: '',
    hospital_id: '',
    degree: '', degree_bn: '', 
    degree1: '', degree1_bn: '',
    degree2: '', degree2_bn: '',
    degree3: '', degree3_bn: '',
    degree4: '', degree4_bn: '',
    workplace: '', workplace_bn: '', 
    bmdc: '', experience: '', phone: '', email: '', password: '', bio: '',
    top_10_doctor: 'no', available_telemedicine: 'no', is_active: true,
    division_id: '', district_id: '', upazila_id: '', union_id: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [copiedPassword, setCopiedPassword] = useState(false)

  const emptyExperience = { 
    hospital_name: '', 
    designation: '', 
    department: '', 
    address: '', 
    from_date: '', 
    to_date: '', 
    is_current: false, 
    period: '', 
    duration: '' 
  }
  const [experiences, setExperiences] = useState([])
  
  // Dynamic Additional Degrees State
  const [additionalDegrees, setAdditionalDegrees] = useState([])

  const { degrees: activeDegrees = [] } = useActiveMedicalDegrees()
  const { designations: activeDesignations = [] } = useActiveDoctorDesignations()

  const handleAddDegree = () => {
    setAdditionalDegrees(prev => [
      ...prev,
      { id: `deg_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`, en: '', bn: '' }
    ])
  }

  const handleUpdateDegree = (id, field, value) => {
    setAdditionalDegrees(prev => prev.map(deg => {
      if (deg.id !== id) return deg
      const updated = { ...deg, [field]: value }
      if (field === 'en' && !deg.bn) {
        const matched = activeDegrees.find(d => d.title.toLowerCase() === (value || '').trim().toLowerCase())
        if (matched?.title_bn) updated.bn = matched.title_bn
      }
      return updated
    }))
  }

  const handleRemoveDegree = (id) => {
    setAdditionalDegrees(prev => prev.filter(deg => deg.id !== id))
  }
  
  const updateExperience = (idx, field, value) => {
    const updated = [...experiences]
    const currentItem = { ...updated[idx], [field]: value }

    if (field === 'from_date' || field === 'to_date' || field === 'is_current') {
      const from = field === 'from_date' ? value : currentItem.from_date
      const to = field === 'to_date' ? value : currentItem.to_date
      const curr = field === 'is_current' ? value : currentItem.is_current

      currentItem.duration = calculateExperienceDuration(from, to, curr)
      currentItem.period = formatExperiencePeriod(from, to, curr)
    }

    updated[idx] = currentItem
    setExperiences(updated)
  }

  // Media State & File Input Refs
  const [media, setMedia] = useState({
    photo: null, signature: null,
    photoPreview: null, signaturePreview: null,
    photoDims: null, signatureDims: null
  })
  const [removedMedia, setRemovedMedia] = useState({
    photo: false,
    signature: false
  })

  const fileInputRefs = {
    photo: useRef(null),
    signature: useRef(null)
  }

  const [expertise, setExpertise] = useState([])
  const [expertiseInput, setExpertiseInput] = useState('')

  const { divisions, specialties, districts, upazilas, unions, hospitals } = useAdminDoctorLookups({
    divisionId: form.division_id,
    districtId: form.district_id,
    upazilaId: form.upazila_id,
    includeHospitals: true,
  })
  const { createDoctor: saveNewDoctor, updateDoctor: saveUpdatedDoctor } = useAdminDoctorMutations()

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  useEffect(() => { 
    if (isEdit) loadDoctor()
  }, [id])

  const loadDoctor = async () => {
    setLoading(true)
    try {
      const res = await getDoctor(id)
      const d = res.data?.data || res.data
      markItemSeen('doctors', id, d?.id, d?.public_id)
      
      // Explicit mapping to keep state clean and avoid relation objects
      const mappedData = {
        name: d.name || '',
        name_bn: d.name_bn || '',
        slug: d.slug || '',
        slug_bn: d.slug_bn || '',
        specialty_id: (d.specialty_id ?? d.specialty?.id ?? '').toString(),
        hospital_id: (d.hospital_id ?? d.hospital?.id ?? '').toString(),
        degree: d.degree || '',
        degree_bn: d.degree_bn || '',
        degree1: d.degree1 || '',
        degree1_bn: d.degree1_bn || '',
        degree2: d.degree2 || '',
        degree2_bn: d.degree2_bn || '',
        degree3: d.degree3 || '',
        degree3_bn: d.degree3_bn || '',
        degree4: d.degree4 || '',
        degree4_bn: d.degree4_bn || '',
        workplace: d.workplace || '',
        workplace_bn: d.workplace_bn || '',
        bmdc: d.bmdc || '',
        experience: d.experience || '',
        phone: d.phone || '',
        email: d.email || '',
        bio: d.bio || '',
        top_10_doctor: d.top_10_doctor === 'yes' ? 'yes' : 'no',
        available_telemedicine: d.available_telemedicine === 'yes' ? 'yes' : 'no',
        is_active: d.is_active === 1 || d.is_active === true,
        division_id: (d.division_id ?? d.division?.id ?? '').toString(),
        district_id: (d.district_id ?? d.district?.id ?? '').toString(),
        upazila_id: (d.upazila_id ?? d.upazila?.id ?? '').toString(),
        union_id: (d.union_id ?? d.union?.id ?? '').toString()
      }
      
      setForm(mappedData)

      // Populate additional degrees dynamically from degree1..4
      const degArr = []
      for (let i = 1; i <= 4; i++) {
        const en = d[`degree${i}`] || ''
        const bn = d[`degree${i}_bn`] || ''
        if (en || bn) {
          degArr.push({ id: `deg_${i}_${Date.now()}`, en, bn })
        }
      }
      setAdditionalDegrees(degArr)

      // Load experiences
      if (d.experiences && Array.isArray(d.experiences)) {
        setExperiences(d.experiences.map(exp => ({
          hospital_name: exp.hospital_name || exp.hospital_name_bn || '',
          designation: exp.designation || exp.designation_bn || '',
          department: exp.department || exp.department_bn || '',
          address: exp.address || exp.address_bn || '',
          from_date: exp.from_date || '',
          to_date: exp.to_date || '',
          is_current: Boolean(exp.is_current),
          period: exp.period || exp.period_bn || '',
          duration: exp.duration || exp.duration_bn || calculateExperienceDuration(exp.from_date, exp.to_date, exp.is_current) || ''
        })))
      }
      
      if (d.photo) setMedia(m => ({ ...m, photoPreview: d.photo }))
      if (d.signature_photo) setMedia(m => ({ ...m, signaturePreview: d.signature_photo }))
      setRemovedMedia({ photo: false, signature: false })

      if (d.expertise) {
        try { 
          const parsed = Array.isArray(d.expertise) ? d.expertise : JSON.parse(d.expertise)
          setExpertise(parsed || [])
        } catch { 
          setExpertise(d.expertise ? [d.expertise] : []) 
        }
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }))
  }

  const handleHospitalChange = (hospitalId) => {
    const selected = (hospitals || []).find(h => h.id.toString() === hospitalId.toString())
    setForm(prev => {
      const updates = { ...prev, hospital_id: hospitalId }
      if (selected) {
        if (!prev.workplace || !prev.workplace.trim()) {
          updates.workplace = selected.name || ''
        }
        if (!prev.workplace_bn || !prev.workplace_bn.trim()) {
          updates.workplace_bn = selected.name_bn || selected.name || ''
        }
      }
      return updates
    })
    if (errors.hospital_id) setErrors(prev => ({ ...prev, hospital_id: '' }))
  }

  const handleMediaFile = (file, type) => {
    if (!file) return
    const errorKey = type === 'photo' ? 'photo' : 'signature_photo'
    const maxMb = 2

    // Client-side file type verification
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!validTypes.includes(file.type)) {
      const msg = 'File must be an image (JPG, PNG, WEBP, or GIF).'
      toast.error(msg)
      setErrors(prev => ({ ...prev, [errorKey]: msg }))
      return
    }

    // Client-side file size verification (2MB)
    if (file.size > maxMb * 1024 * 1024) {
      const msg = `${type === 'photo' ? 'Profile photo' : 'Signature photo'} must not exceed ${maxMb} MB.`
      toast.error(msg)
      setErrors(prev => ({ ...prev, [errorKey]: msg }))
      return
    }

    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setMedia(m => ({
        ...m,
        [type]: file,
        [`${type}Preview`]: objectUrl,
        [`${type}Dims`]: { width: img.naturalWidth, height: img.naturalHeight }
      }))
      setRemovedMedia(prev => ({ ...prev, [type]: false }))
      setErrors(prev => ({ ...prev, [errorKey]: '' }))
    }
    img.onerror = () => {
      setMedia(m => ({
        ...m,
        [type]: file,
        [`${type}Preview`]: objectUrl,
        [`${type}Dims`]: null
      }))
      setRemovedMedia(prev => ({ ...prev, [type]: false }))
      setErrors(prev => ({ ...prev, [errorKey]: '' }))
    }
    img.src = objectUrl
  }

  const handleMediaChange = (e, type) => {
    const file = e.target.files?.[0]
    if (file) {
      handleMediaFile(file, type)
    }
  }

  const handleDropMedia = (e, type) => {
    e.preventDefault()
    e.stopPropagation()
    const file = e.dataTransfer.files?.[0]
    if (file) {
      handleMediaFile(file, type)
    }
  }

  const handleRemoveMedia = (type) => {
    setMedia(m => ({
      ...m,
      [type]: null,
      [`${type}Preview`]: null,
      [`${type}Dims`]: null
    }))
    setRemovedMedia(prev => ({ ...prev, [type]: true }))
    if (fileInputRefs[type]?.current) {
      fileInputRefs[type].current.value = ''
    }
    const label = type === 'photo' ? 'Profile Photo' : 'Digital Signature'
    toast.success(`${label} removed`)
  }

  const scrollToFirstError = (errorObj) => {
    if (!errorObj || Object.keys(errorObj).length === 0) return

    const fieldOrder = [
      'name', 'name_bn', 'slug', 'slug_bn', 'specialty_id', 'hospital_id',
      'workplace', 'workplace_bn', 'bmdc', 'experience', 'degree',
      'photo', 'signature_photo',
      'division_id', 'district_id', 'upazila_id', 'union_id', 'phone', 'email', 'password'
    ]

    const firstErrField = fieldOrder.find(f => errorObj[f]) || Object.keys(errorObj)[0]
    if (!firstErrField) return

    setTimeout(() => {
      const el = document.querySelector(`[name="${firstErrField}"]`) || document.getElementById(`field-${firstErrField}`)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        if (typeof el.focus === 'function') el.focus()
      } else {
        const errorEl = document.querySelector('.admin-form-error')
        if (errorEl) {
          errorEl.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }
    }, 100)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    // Client-side mandatory field & format validation with field-specific messages
    const newErrors = {}
    if (!form.name || !form.name.trim()) newErrors.name = 'Doctor Name (English) is required.'
    if (!form.name_bn || !form.name_bn.trim()) newErrors.name_bn = 'Doctor Name (Bangla) is required.'
    if (!form.slug || !form.slug.trim()) newErrors.slug = 'Profile Slug is required.'
    if (!form.specialty_id) newErrors.specialty_id = 'Specialty selection is required.'
    if (!form.workplace || !form.workplace.trim()) newErrors.workplace = 'Current Workplace / Hospital is required.'
    if (!form.bmdc || !form.bmdc.trim()) {
      newErrors.bmdc = 'BMDC Registration Number is required.'
    } else if (form.bmdc.includes('@') || !/^[A-Za-z0-9\-\s]+$/.test(form.bmdc.trim())) {
      newErrors.bmdc = 'Please enter a valid BMDC registration number (e.g. A-12345). Email addresses are not allowed.'
    }

    // Phone validation
    if (!form.phone || !form.phone.trim()) {
      newErrors.phone = 'Phone Number is required.'
    } else {
      const bdPhoneRegex = /^01[3-9]\d{8}$/
      if (!bdPhoneRegex.test(form.phone.trim())) {
        newErrors.phone = 'Mobile number must be a valid 11-digit number starting with 013-019.'
      }
    }

    // Email validation
    if (!form.email || !form.email.trim()) {
      newErrors.email = 'Email Address is required.'
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(form.email.trim())) {
        newErrors.email = 'Please enter a valid email address (e.g. doctor@example.com).'
      }
    }

    // Account Password validation (Admin manual create only)
    if (!isEdit && isAdmin) {
      if (!form.password) {
        newErrors.password = 'ডাক্তার অ্যাকাউন্টের জন্য লগইন পাসওয়ার্ড দেওয়া বাধ্যতামূলক।'
      } else if (form.password.length < 8) {
        newErrors.password = 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।'
      } else if (!/[A-Z]/.test(form.password) || !/[a-z]/.test(form.password)) {
        newErrors.password = 'পাসওয়ার্ডে অন্তত একটি বড় হাতের (A-Z) এবং একটি ছোট হাতের (a-z) অক্ষর থাকতে হবে।'
      } else if (!/[0-9]/.test(form.password)) {
        newErrors.password = 'পাসওয়ার্ডে অন্তত একটি সংখ্যা (0-9) থাকতে হবে।'
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      showError({
        title: 'তথ্য পূরণে ত্রুটি রয়েছে',
        message: formatValidationSummary(newErrors)
      })
      scrollToFirstError(newErrors)
      return
    }

    // Auto-compute total experience from experience entries
    let totalExpMonths = 0
    experiences.forEach(exp => {
      const d = (exp.duration || '').toLowerCase()
      const yr = d.match(/(\d+)\s*year/)
      const mo = d.match(/(\d+)\s*month/)
      if (yr) totalExpMonths += parseInt(yr[1]) * 12
      if (mo) totalExpMonths += parseInt(mo[1])
    })
    const computedExpYears = totalExpMonths > 0 ? Math.floor(totalExpMonths / 12) || 1 : (form.experience || 0)

    setSaving(true)
    const formData = new FormData()
    
    // Clean submission: only send flat values and handle booleans for PHP/Laravel
    Object.keys(form).forEach(key => {
      if (key === 'password' && (isEdit || !isAdmin)) return

      let value = form[key]
      
      // Override experience with auto-computed value from experiences entries
      if (key === 'experience') value = computedExpYears

      // Convert boolean to 1/0 for consistent Laravel handling via FormData
      if (key === 'is_active') value = value ? '1' : '0'
      
      // Only append if value is present (avoids overwriting with empty/null unless intended)
      if (value !== null && value !== undefined && value !== '') {
        formData.append(key, value)
      }
    })

    // Sync dynamic additional degrees into degree1..4 and degree1_bn..4_bn
    for (let i = 1; i <= 4; i++) {
      const item = additionalDegrees[i - 1]
      const enVal = item && item.en ? item.en.trim() : ''
      const bnVal = item && item.bn ? item.bn.trim() : ''
      formData.set(`degree${i}`, enVal)
      formData.set(`degree${i}_bn`, bnVal)
    }

    // If hospital_id was explicitly cleared to empty string, send null/empty
    if (!form.hospital_id && isEdit) {
      formData.append('hospital_id', '')
    }

    if (expertise.length > 0) formData.append('expertise', JSON.stringify(expertise))
    if (experiences.length > 0) formData.append('experiences', JSON.stringify(experiences))

    // Handle photo upload / removal
    if (media.photo) {
      formData.append('photo', media.photo)
    } else if (removedMedia.photo) {
      formData.append('remove_photo', '1')
    }

    // Handle signature upload / removal
    if (media.signature) {
      formData.append('signature_photo', media.signature)
    } else if (removedMedia.signature) {
      formData.append('remove_signature_photo', '1')
    }

    if (isEdit) formData.append('_method', 'PUT')

    try {
      if (isEdit) {
        await saveUpdatedDoctor({ id, formData })
        if (typeof fetchCurrentUser === 'function') {
          fetchCurrentUser().catch(() => {})
        }
        showSuccess({
          title: DIALOG_MESSAGES.UPDATE_SUCCESS.title,
          message: DIALOG_MESSAGES.DOCTOR_SAVE_SUCCESS.message,
        })
      } else {
        await saveNewDoctor(formData)
        setForm(f => ({ ...f, password: '' }))
        showSuccess({
          title: DIALOG_MESSAGES.SAVE_SUCCESS.title,
          message: DIALOG_MESSAGES.DOCTOR_SAVE_SUCCESS.message,
        })
      }
      
      const returnPath = isDoctor ? '/doctor/my-profile' : (isManager ? '/hospital/doctors' : '/admin/doctors')
      setTimeout(() => navigate(returnPath), 700)
    } catch (err) {
      if (err.response?.data?.errors) {
        const errs = err.response.data.errors
        setErrors(errs)
        showError({
          title: 'তথ্য যাচাইয়ে ত্রুটি রয়েছে',
          message: formatValidationSummary(errs)
        })
        scrollToFirstError(errs)
      } else {
        const message = err.response?.data?.message || getErrorMessage(err, 'Failed to save doctor profile.')
        showError({
          title: DIALOG_MESSAGES.ERROR.title,
          message,
        })
      }
    } finally {
      setSaving(false)
    }
  }

  const renderFieldError = (fieldKey) => {
    const err = errors[fieldKey]
    if (!err) return null
    const message = Array.isArray(err) ? err[0] : err
    return <div className="admin-form-error">{message}</div>
  }

  if (loading) {
    return (
      <div className="admin-container" style={{ maxWidth: 1100, margin: '20px auto', padding: '0 16px' }}>
        <FormSkeleton />
      </div>
    )
  }

  return (
    <div className="admin-container" style={{ maxWidth: 1100, margin: '0 auto' }}>
      <div className="admin-page-header">
        <div>
          <h2 className="admin-page-title" style={{ color: 'var(--admin-text)' }}>{isEdit ? '🩺 Edit Doctor Profile' : '👨‍⚕️ Register New Doctor'}</h2>
          <p className="admin-page-subtitle" style={{ color: 'var(--admin-text-muted)' }}>Manage professional credentials, media, and geographical presence</p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (window.history.state && window.history.state.idx > 0) {
              navigate(-1)
            } else {
              navigate(isDoctor ? '/doctor/my-profile' : (isManager ? '/hospital/doctors' : '/admin/doctors'))
            }
          }}
          className="admin-btn admin-btn-outline"
          style={{ borderRadius: 12, cursor: 'pointer' }}
        >
          ← Back
        </button>
      </div>

      <form onSubmit={handleSubmit} className="df-main-form" style={{ display: 'grid', gap: 32 }}>
        
        {/* Core Profile Section */}
        <div className="admin-card" style={{ borderTop: '4px solid #0EA5E9', overflow: 'visible' }}>
          <div className="admin-card-body df-core-grid" style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 36, overflow: 'visible' }}>
            
            {/* Left: Enterprise Media Dropzones */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              
              {/* Profile Photo Dropzone */}
              <div id="field-photo">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                  <label className="admin-form-label" style={{ margin: 0, fontWeight: 700 }}>
                    Profile Photo <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--admin-text-muted)' }}>(Max 2 MB)</span>
                  </label>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#0EA5E9', background: 'rgba(14, 165, 233, 0.1)', padding: '2px 6px', borderRadius: 6 }}>
                    1:1 (600×600 px)
                  </span>
                </div>

                <div 
                  className="media-dropzone"
                  onDragOver={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = '#0EA5E9'; }}
                  onDragLeave={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = errors.photo ? '#EF4444' : 'var(--admin-border)'; }}
                  onDrop={(e) => { e.currentTarget.style.borderColor = errors.photo ? '#EF4444' : 'var(--admin-border)'; handleDropMedia(e, 'photo'); }}
                  style={{ 
                    border: `2px dashed ${errors.photo ? '#EF4444' : 'var(--admin-border)'}`, 
                    borderRadius: 16, 
                    padding: 16, 
                    textAlign: 'center', 
                    background: errors.photo ? 'rgba(239, 68, 68, 0.03)' : 'rgba(0,0,0,0.02)',
                    position: 'relative',
                    transition: 'border-color 0.2s'
                  }}
                >
                  {media.photoPreview ? (
                    <div style={{ position: 'relative', display: 'inline-block', marginBottom: 8 }} className="media-preview-container">
                      <img 
                        src={media.photoPreview} 
                        alt="Profile Preview" 
                        style={{ width: 140, height: 140, borderRadius: 16, objectFit: 'cover', display: 'block', margin: '0 auto', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} 
                      />
                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={() => handleRemoveMedia('photo')}
                        title="Remove Photo"
                        aria-label="Remove Photo"
                        style={{
                          position: 'absolute',
                          top: -8,
                          right: -8,
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          background: '#EF4444',
                          color: '#FFFFFF',
                          border: '2px solid #FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          boxShadow: '0 4px 10px rgba(239, 68, 68, 0.4)',
                          padding: 0
                        }}
                      >
                        <span style={{ fontSize: 13, fontWeight: 900, lineHeight: 1 }}>✕</span>
                      </button>

                      {media.photoDims && (
                        <div style={{
                          marginTop: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          color: Math.abs(media.photoDims.width - media.photoDims.height) < 40 ? '#059669' : '#D97706',
                          background: Math.abs(media.photoDims.width - media.photoDims.height) < 40 ? '#ECFDF5' : '#FFFBEB',
                          padding: '2px 8px',
                          borderRadius: 6,
                          display: 'inline-block',
                          border: `1px solid ${Math.abs(media.photoDims.width - media.photoDims.height) < 40 ? '#A7F3D0' : '#FDE68A'}`
                        }}>
                          {media.photoDims.width} × {media.photoDims.height} px
                          {Math.abs(media.photoDims.width - media.photoDims.height) < 40 ? ' ✓ Ideal' : ' (Square Recommended)'}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ padding: '16px 0 10px 0', color: 'var(--admin-text-muted)' }}>
                      <div style={{ fontSize: 32, marginBottom: 4 }}>👨‍⚕️</div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>No Photo Selected</div>
                      <div style={{ fontSize: 11, color: '#94A3B8' }}>Drag & drop or browse below (600×600 px)</div>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 8 }}>
                    <button
                      type="button"
                      onClick={() => fileInputRefs.photo.current?.click()}
                      className="admin-btn admin-btn-outline"
                      style={{ fontSize: 12, padding: '6px 14px', borderRadius: 8 }}
                    >
                      {media.photoPreview ? '🔄 Replace Photo' : '📁 Browse Photo'}
                    </button>
                    {media.photoPreview && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMedia('photo')}
                        className="admin-btn"
                        style={{ fontSize: 12, padding: '6px 12px', borderRadius: 8, background: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', border: 'none' }}
                      >
                        🗑️ Remove
                      </button>
                    )}
                  </div>

                  <input 
                    ref={fileInputRefs.photo}
                    type="file" 
                    onChange={(e) => handleMediaChange(e, 'photo')} 
                    accept="image/jpeg,image/png,image/webp,image/gif" 
                    style={{ display: 'none' }} 
                  />
                </div>
                {renderFieldError('photo')}
              </div>

              {/* Digital Signature Dropzone */}
              <div id="field-signature_photo">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                  <label className="admin-form-label" style={{ margin: 0, fontWeight: 700 }}>
                    Digital Signature <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--admin-text-muted)' }}>(Max 2 MB)</span>
                  </label>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#8B5CF6', background: 'rgba(139, 92, 246, 0.1)', padding: '2px 6px', borderRadius: 6 }}>
                    3:1 (300×100 px)
                  </span>
                </div>

                <div 
                  className="media-dropzone"
                  onDragOver={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = '#8B5CF6'; }}
                  onDragLeave={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = errors.signature_photo ? '#EF4444' : 'var(--admin-border)'; }}
                  onDrop={(e) => { e.currentTarget.style.borderColor = errors.signature_photo ? '#EF4444' : 'var(--admin-border)'; handleDropMedia(e, 'signature'); }}
                  style={{ 
                    border: `2px dashed ${errors.signature_photo ? '#EF4444' : 'var(--admin-border)'}`, 
                    borderRadius: 16, 
                    padding: 14, 
                    textAlign: 'center', 
                    background: errors.signature_photo ? 'rgba(239, 68, 68, 0.03)' : 'rgba(0,0,0,0.02)',
                    position: 'relative',
                    transition: 'border-color 0.2s'
                  }}
                >
                  {media.signaturePreview ? (
                    <div style={{ position: 'relative', display: 'inline-block', marginBottom: 6 }} className="media-preview-container">
                      <img 
                        src={media.signaturePreview} 
                        alt="Signature Preview" 
                        style={{ width: 180, height: 60, borderRadius: 8, objectFit: 'contain', display: 'block', margin: '0 auto', background: '#FFFFFF', padding: 4, border: '1px solid var(--admin-border)' }} 
                      />
                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={() => handleRemoveMedia('signature')}
                        title="Remove Signature"
                        aria-label="Remove Signature"
                        style={{
                          position: 'absolute',
                          top: -6,
                          right: -6,
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          background: '#EF4444',
                          color: '#FFFFFF',
                          border: '2px solid #FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          boxShadow: '0 4px 10px rgba(239, 68, 68, 0.4)',
                          padding: 0
                        }}
                      >
                        <span style={{ fontSize: 12, fontWeight: 900, lineHeight: 1 }}>✕</span>
                      </button>

                      {media.signatureDims && (
                        <div style={{
                          marginTop: 4,
                          fontSize: 10.5,
                          fontWeight: 700,
                          color: '#6B7280',
                          background: 'rgba(0,0,0,0.04)',
                          padding: '1px 6px',
                          borderRadius: 4,
                          display: 'inline-block'
                        }}>
                          {media.signatureDims.width} × {media.signatureDims.height} px (Transparent PNG Recommended)
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ padding: '12px 0 8px 0', color: 'var(--admin-text-muted)' }}>
                      <div style={{ fontSize: 24, marginBottom: 2 }}>✍️</div>
                      <div style={{ fontSize: 12, fontWeight: 600 }}>No Signature Uploaded</div>
                      <div style={{ fontSize: 10.5, color: '#94A3B8' }}>Transparent PNG (300×100 px)</div>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 6 }}>
                    <button
                      type="button"
                      onClick={() => fileInputRefs.signature.current?.click()}
                      className="admin-btn admin-btn-outline"
                      style={{ fontSize: 11.5, padding: '5px 12px', borderRadius: 8 }}
                    >
                      {media.signaturePreview ? '🔄 Replace Signature' : '📁 Browse Signature'}
                    </button>
                    {media.signaturePreview && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMedia('signature')}
                        className="admin-btn"
                        style={{ fontSize: 11.5, padding: '5px 10px', borderRadius: 8, background: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', border: 'none' }}
                      >
                        🗑️ Remove
                      </button>
                    )}
                  </div>

                  <input 
                    ref={fileInputRefs.signature}
                    type="file" 
                    onChange={(e) => handleMediaChange(e, 'signature')} 
                    accept="image/jpeg,image/png,image/webp,image/gif" 
                    style={{ display: 'none' }} 
                  />
                </div>
                {renderFieldError('signature_photo')}
              </div>

            </div>

            {/* Right: Personal & Professional Details */}
            <div style={{ display: 'grid', gap: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div className="admin-form-group">
                  <label className="admin-form-label">Doctor Name (English) <span style={{ color: '#EF4444', fontWeight: 700 }}>*</span></label>
                  <input className={`admin-form-input ${errors.name ? 'has-error' : ''}`} name="name" value={form.name} onChange={handleChange} placeholder="Dr. John Doe" />
                  {renderFieldError('name')}
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Doctor Name (Bangla) <span style={{ color: '#EF4444', fontWeight: 700 }}>*</span></label>
                  <input className={`admin-form-input ${errors.name_bn ? 'has-error' : ''}`} name="name_bn" value={form.name_bn} onChange={handleChange} placeholder="ডাঃ জন ডো" style={{ fontFamily: "'Hind Siliguri', sans-serif" }} />
                  {renderFieldError('name_bn')}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div className="admin-form-group">
                  <label className="admin-form-label">Profile Slug (URL) <span style={{ color: '#EF4444', fontWeight: 700 }}>*</span></label>
                  <input className={`admin-form-input ${errors.slug ? 'has-error' : ''}`} name="slug" value={form.slug} onChange={handleChange} placeholder="dr-john-doe" />
                  {renderFieldError('slug')}
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Bangla Slug</label>
                  <input className={`admin-form-input ${errors.slug_bn ? 'has-error' : ''}`} name="slug_bn" value={form.slug_bn} onChange={handleChange} placeholder="ডাঃ-জন-ডো" style={{ fontFamily: "'Hind Siliguri', sans-serif" }} />
                  {renderFieldError('slug_bn')}
                </div>
              </div>

              {/* Specialty */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 20 }}>
                <SearchableSelect id="field-specialty_id" label="Specialty *" options={specialties} value={form.specialty_id} onChange={(v) => { setForm(f => ({...f, specialty_id: v})); if (errors.specialty_id) setErrors(e => ({...e, specialty_id: ''})); }} placeholder="Select Specialty" error={errors.specialty_id} />
              </div>

              {/* Affiliated Primary Hospital */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 20 }}>
                <SearchableSelect 
                  id="field-hospital_id" 
                  label="Affiliated Hospital (Primary Institutional Link)" 
                  options={hospitals} 
                  value={form.hospital_id} 
                  onChange={(val) => handleHospitalChange(val)} 
                  placeholder="Search & select affiliated hospital (Optional)..." 
                  error={errors.hospital_id} 
                />
              </div>

              {/* Workplace & Workplace BN */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div className="admin-form-group">
                  <label className="admin-form-label">Current Workplace / Hospital (English) <span style={{ color: '#EF4444', fontWeight: 700 }}>*</span></label>
                  <input className={`admin-form-input ${errors.workplace ? 'has-error' : ''}`} name="workplace" value={form.workplace} onChange={handleChange} placeholder="e.g. Dhaka Medical College Hospital" />
                  {renderFieldError('workplace')}
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">বর্তমান কর্মস্থল (Bangla)</label>
                  <input className={`admin-form-input ${errors.workplace_bn ? 'has-error' : ''}`} name="workplace_bn" value={form.workplace_bn} onChange={handleChange} placeholder="যেমনঃ ঢাকা মেডিকেল কলেজ হাসপাতাল" style={{ fontFamily: "'Hind Siliguri', sans-serif" }} />
                  {renderFieldError('workplace_bn')}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div className="admin-form-group">
                  <label className="admin-form-label">
                    BMDC Reg No. <span style={{ color: '#EF4444', fontWeight: 700 }}>*</span> {(!canEditBmdc) && <span style={{ fontSize: 11, fontWeight: 600, color: '#00B875', marginLeft: 4 }}>✓ (Registered — Non-editable)</span>}
                  </label>
                  <input 
                    className={`admin-form-input ${errors.bmdc ? 'has-error' : ''}`} 
                    name="bmdc" 
                    value={form.bmdc} 
                    onChange={handleChange} 
                    autoComplete="off"
                    placeholder="A-12345"
                    disabled={!canEditBmdc}
                    readOnly={!canEditBmdc}
                    title={!canEditBmdc ? "BMDC Registration Number cannot be changed after registration" : ""}
                    style={!canEditBmdc ? { background: 'rgba(0,0,0,0.04)', cursor: 'not-allowed', color: 'var(--admin-text-muted)' } : {}}
                  />
                  {renderFieldError('bmdc')}
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Experience (Auto-Calculated)</label>
                  <input
                    type="text"
                    className="admin-form-input"
                    readOnly
                    value={(() => {
                      let totalMonths = 0
                      experiences.forEach(exp => {
                        const d = (exp.duration || '').toLowerCase()
                        const yr = d.match(/(\d+)\s*year/)
                        const mo = d.match(/(\d+)\s*month/)
                        if (yr) totalMonths += parseInt(yr[1]) * 12
                        if (mo) totalMonths += parseInt(mo[1])
                      })
                      if (totalMonths === 0) return form.experience ? `${form.experience} Years` : '—'
                      const yrs = Math.floor(totalMonths / 12)
                      const mos = totalMonths % 12
                      if (yrs === 0) return `${mos} Month${mos !== 1 ? 's' : ''}`
                      if (mos === 0) return `${yrs} Year${yrs !== 1 ? 's' : ''}`
                      return `${yrs} Year${yrs !== 1 ? 's' : ''} ${mos} Month${mos !== 1 ? 's' : ''}`
                    })()}
                    style={{ background: '#F1FFF8', color: '#065F46', fontWeight: 700, cursor: 'not-allowed', border: '1.5px solid #A7F3D0' }}
                    placeholder="Auto-calculated from experience entries"
                  />
                  <small style={{ color: '#6B7280', fontSize: 11 }}>Auto-calculated from Work History entries below</small>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Qualifications & Degrees (Dynamic Bilingual Credentials) */}
        <div className="admin-card">
          <div className="admin-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h3 className="admin-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Award size={18} color="#2563eb" /> Professional Credentials &amp; Degrees (পেশাগত বিবরণ ও ডিগ্রীসমূহ)
              </h3>
              <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--admin-text-muted)' }}>
                Medical qualifications in English &amp; Bengali. Synchronized across doctor profile and prescription pads.
              </p>
            </div>
            <button
              type="button"
              className="admin-btn admin-btn-outline df-add-deg-btn"
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 13, padding: '7px 16px', fontWeight: 600 }}
              onClick={handleAddDegree}
            >
              <Plus size={15} /> + Add Additional Degree
            </button>
          </div>

          <div className="admin-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Primary Degree Row */}
            <div style={{ background: '#f8fafc', padding: '16px', borderRadius: 10, border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: '#2563eb', letterSpacing: '0.5px', display: 'block', marginBottom: 12 }}>
                Primary Medical Degree (মূল ডিগ্রী)
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div className="admin-form-group" style={{ margin: 0 }}>
                  <label className="admin-form-label" style={{ fontSize: 12, fontWeight: 600 }}>Primary Degree (English)</label>
                  <input
                    className={`admin-form-input ${errors.degree ? 'has-error' : ''}`}
                    name="degree"
                    value={form.degree}
                    onChange={handleChange}
                    placeholder="e.g. MBBS, FCPS"
                  />
                  {renderFieldError('degree')}
                </div>

                <div className="admin-form-group" style={{ margin: 0 }}>
                  <label className="admin-form-label" style={{ fontSize: 12, fontWeight: 600 }}>মূল ডিগ্রী (বাংলায়)</label>
                  <input
                    className={`admin-form-input ${errors.degree_bn ? 'has-error' : ''}`}
                    name="degree_bn"
                    value={form.degree_bn}
                    onChange={handleChange}
                    placeholder="যেমন: এমবিবিএস, এফসিপিএস"
                    style={{ fontFamily: "'Hind Siliguri', sans-serif" }}
                  />
                  {renderFieldError('degree_bn')}
                </div>
              </div>
            </div>

            {/* Additional Degrees Dynamic List */}
            {additionalDegrees.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  Additional Post-Graduate / Fellowship Degrees ({additionalDegrees.length})
                </span>

                {additionalDegrees.map((item, index) => (
                  <div 
                    key={item.id} 
                    style={{ 
                      display: 'grid', 
                      gridTemplateColumns: '1fr 1fr auto', 
                      gap: 16, 
                      alignItems: 'center', 
                      padding: '12px 16px', 
                      background: '#ffffff', 
                      borderRadius: 10, 
                      border: '1px solid #cbd5e1' 
                    }}
                  >
                    <div className="admin-form-group" style={{ margin: 0 }}>
                      <label className="admin-form-label" style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>
                        Additional Degree {index + 1} (English)
                      </label>
                      <input
                        list="medical-degrees-datalist"
                        className="admin-form-input"
                        placeholder="e.g. MBBS, FCPS, MD (Cardiology)"
                        value={item.en}
                        onChange={(e) => handleUpdateDegree(item.id, 'en', e.target.value)}
                      />
                    </div>

                    <div className="admin-form-group" style={{ margin: 0 }}>
                      <label className="admin-form-label" style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>
                        অতিরিক্ত ডিগ্রী {index + 1} (বাংলা)
                      </label>
                      <input
                        className="admin-form-input"
                        placeholder="যেমন: বিসিএস (স্বাস্থ্য), এমডি (কার্ডিওলজি)"
                        value={item.bn}
                        onChange={(e) => handleUpdateDegree(item.id, 'bn', e.target.value)}
                        style={{ fontFamily: "'Hind Siliguri', sans-serif" }}
                      />
                    </div>

                    <button
                      type="button"
                      title="Remove this degree"
                      className="df-remove-deg-btn"
                      style={{ 
                        marginTop: 18, 
                        height: 40, 
                        width: 40, 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        gap: 6,
                        borderRadius: 8, 
                        border: '1px solid #fecaca', 
                        color: '#dc2626', 
                        background: '#fef2f2',
                        cursor: 'pointer' 
                      }}
                      onClick={() => handleRemoveDegree(item.id)}
                    >
                      <Trash2 size={16} />
                      <span className="df-remove-deg-label">Remove Degree</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {additionalDegrees.length === 0 && (
              <div style={{ textAlign: 'center', padding: '20px 16px', background: '#f8fafc', borderRadius: 8, border: '1px dashed #cbd5e1' }}>
                <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
                  No additional degrees added yet. Click <strong>"+ Add Additional Degree"</strong> to add post-graduate degrees, fellowships, or special trainings.
                </p>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
              <button
                type="button"
                className="admin-btn admin-btn-outline df-add-deg-btn"
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 13, padding: '8px 18px', fontWeight: 600 }}
                onClick={handleAddDegree}
              >
                <Plus size={15} /> + Add Another Degree
              </button>
            </div>
          </div>
        </div>

        {/* Location & Contact Section */}
        <div className="admin-card" style={{ overflow: 'visible' }}>
          <div className="admin-card-header" style={{ background: 'rgba(16, 185, 129, 0.05)' }}>
            <h3 className="admin-card-title" style={{ color: '#10B981' }}>Location & Contact Hub</h3>
          </div>
          <div className="admin-card-body" style={{ overflow: 'visible' }}>
             <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 24 }}>
                <SearchableSelect label="Division" options={divisions} value={form.division_id} onChange={(v) => setForm(f => ({...f, division_id: v, district_id: '', upazila_id: '', union_id: ''}))} placeholder="All Divisions" error={errors.division_id} />
                <SearchableSelect label="District" options={districts} value={form.district_id} onChange={(v) => setForm(f => ({...f, district_id: v, upazila_id: '', union_id: ''}))} placeholder="All Districts" disabled={!form.division_id} error={errors.district_id} />
                <SearchableSelect label="Upazila" options={upazilas} value={form.upazila_id} onChange={(v) => setForm(f => ({...f, upazila_id: v, union_id: ''}))} placeholder="All Upazilas" disabled={!form.district_id} error={errors.upazila_id} />
                <SearchableSelect label="Union" options={unions} value={form.union_id} onChange={(v) => setForm(f => ({...f, union_id: v}))} placeholder="All Unions" disabled={!form.upazila_id} error={errors.union_id} />
             </div>

             <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 24 }}>
                 <div className="admin-form-group">
                   <label className="admin-form-label">
                     Phone <span style={{ color: '#EF4444', fontWeight: 700 }}>*</span> {(!canEditPhone) && <span style={{ fontSize: 11, fontWeight: 600, color: '#00B875', marginLeft: 4 }}>✓ (OTP Verified — Non-editable)</span>}
                   </label>
                   <input 
                     className={`admin-form-input ${errors.phone ? 'has-error' : ''}`} 
                     name="phone" 
                     value={form.phone} 
                     onChange={handleChange} 
                     placeholder="+880..." 
                     disabled={!canEditPhone}
                     readOnly={!canEditPhone}
                     title={!canEditPhone ? "Verified phone number cannot be changed" : ""}
                     style={!canEditPhone ? { background: 'rgba(0,0,0,0.04)', cursor: 'not-allowed', color: 'var(--admin-text-muted)' } : {}}
                   />
                   {renderFieldError('phone')}
                 </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Email <span style={{ color: '#EF4444', fontWeight: 700 }}>*</span></label>
                  <input className={`admin-form-input ${errors.email ? 'has-error' : ''}`} type="email" name="email" value={form.email} onChange={handleChange} placeholder="doctor@doctorbooklet.com" />
                  {renderFieldError('email')}
                </div>
                {!isEdit && isAdmin && (
                  <div className="admin-form-group">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                      <label className="admin-form-label" style={{ marginBottom: 0 }}>Login Password <span style={{ color: '#EF4444', fontWeight: 700 }}>*</span></label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => {
                            const pwd = generateStrongPassword(10)
                            setForm(f => ({ ...f, password: pwd }))
                            setShowPassword(true)
                            setCopiedPassword(false)
                            setErrors(prev => {
                              if (!prev.password) return prev
                              const next = { ...prev }
                              delete next.password
                              return next
                            })
                          }}
                          style={{
                            border: '1px solid #CBD5E1',
                            background: '#F8FAFC',
                            color: '#0F172A',
                            borderRadius: 6,
                            padding: '2px 8px',
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4
                          }}
                          title="Generate strong password"
                        >
                          <RefreshCw size={11} /> Generate
                        </button>
                        {form.password && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(form.password)
                                setCopiedPassword(true)
                                toast.success('পাসওয়ার্ড কপি হয়েছে')
                                setTimeout(() => setCopiedPassword(false), 2000)
                              } catch {
                                toast.error('কপি করা যায়নি')
                              }
                            }}
                            style={{
                              border: '1px solid #BBF7D0',
                              background: '#F0FDF4',
                              color: '#15803D',
                              borderRadius: 6,
                              padding: '2px 8px',
                              fontSize: 11,
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4
                            }}
                            title="Copy password"
                          >
                            {copiedPassword ? <Check size={11} /> : <Copy size={11} />} {copiedPassword ? 'Copied' : 'Copy'}
                          </button>
                        )}
                      </div>
                    </div>
                    <div style={{ position: 'relative' }}>
                      <input
                        className={`admin-form-input ${errors.password ? 'has-error' : ''}`}
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        autoComplete="new-password"
                        placeholder="কমপক্ষে ৮ অক্ষর (A-z, 0-9)"
                        style={{ paddingRight: 38 }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(s => !s)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        style={{
                          position: 'absolute',
                          right: 8,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          border: 'none',
                          background: 'transparent',
                          color: '#64748B',
                          cursor: 'pointer',
                          padding: 4,
                          display: 'flex',
                          alignItems: 'center'
                        }}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 4 }}>
                      এই মোবাইল নম্বর ও পাসওয়ার্ড দিয়ে ডাক্তার লগইন করতে পারবেন।
                    </div>
                    {renderFieldError('password')}
                  </div>
                )}
             </div>
          </div>
        </div>

        {/* Expertise Tags */}
        <div className="admin-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Areas of Expertise</h3>
          </div>
          <div className="admin-card-body">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              {expertise.map((exp, idx) => (
                <span key={idx} style={{ background: 'rgba(99, 102, 241, 0.1)', color: '#6366F1', padding: '6px 14px', borderRadius: 20, fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, border: '1px solid rgba(99, 102, 241, 0.2)' }}>
                  {exp}
                  <button type="button" onClick={() => setExpertise(expertise.filter((_, i) => i !== idx))} style={{ border: 'none', background: 'transparent', color: '#6366F1', cursor: 'pointer', fontWeight: 800 }}>✕</button>
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <input 
                className="admin-form-input" 
                value={expertiseInput} 
                onChange={(e) => setExpertiseInput(e.target.value)} 
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (expertiseInput.trim()) { setExpertise([...expertise, expertiseInput.trim()]); setExpertiseInput(''); } } }}
                placeholder="Type expertise (e.g. Heart Surgery) and press Enter" 
              />
            </div>
          </div>
        </div>

        {/* Work History / Experiences */}
        <div className="admin-card" style={{ borderTop: '4px solid #8B5CF6' }}>
          <div className="admin-card-header df-work-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 className="admin-card-title" style={{ color: '#8B5CF6' }}>🏥 Work History / Experiences</h3>
              <p style={{ fontSize: 13, color: 'var(--admin-text-muted)', margin: '2px 0 0' }}>Add past and current hospital appointments, designations, and dynamic duration</p>
            </div>
            <button type="button" onClick={() => setExperiences([{ ...emptyExperience }, ...experiences])} className="admin-btn admin-btn-outline df-add-exp-btn" style={{ borderRadius: 10, fontSize: 13, padding: '8px 18px', borderColor: '#8B5CF6', color: '#8B5CF6' }}>
              + Add Experience
            </button>
          </div>
          <div className="admin-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {experiences.length === 0 && (
              <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--admin-text-muted)', fontSize: 14 }}>
                No work history added yet. Click "+ Add Experience" to begin.
              </div>
            )}
            {experiences.map((exp, idx) => (
              <div key={idx} style={{ background: 'rgba(139,92,246,0.03)', border: '1px solid rgba(139,92,246,0.18)', borderRadius: 16, padding: 22, position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 14, fontWeight: 800, color: '#8B5CF6', background: 'rgba(139,92,246,0.1)', padding: '4px 10px', borderRadius: 8 }}>
                      Experience #{idx + 1}
                    </span>
                    {exp.duration && (
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#00B875', background: 'rgba(0, 184, 117, 0.1)', padding: '3px 8px', borderRadius: 6 }}>
                        ⏱️ {exp.duration}
                      </span>
                    )}
                  </div>
                  <button type="button" onClick={() => setExperiences(experiences.filter((_, i) => i !== idx))} style={{ border: 'none', background: 'rgba(239,68,68,0.1)', color: '#EF4444', borderRadius: 8, padding: '6px 14px', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}>
                    ✕ Remove
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
                  {/* Hospital / Institute */}
                  <div className="admin-form-group">
                    <label className="admin-form-label">Hospital / Institute</label>
                    <input 
                      className="admin-form-input" 
                      value={exp.hospital_name || ''} 
                      onChange={e => updateExperience(idx, 'hospital_name', e.target.value)} 
                      placeholder="e.g. Dhaka Medical College & Hospital" 
                    />
                  </div>

                  {/* Designation */}
                  <div className="admin-form-group">
                    <label className="admin-form-label">Designation</label>
                    <input 
                      list="doctor-designations-datalist"
                      className="admin-form-input" 
                      value={exp.designation || ''} 
                      onChange={e => updateExperience(idx, 'designation', e.target.value)} 
                      placeholder="e.g. Senior Consultant / Assistant Professor" 
                    />
                  </div>

                  {/* Department */}
                  <div className="admin-form-group">
                    <label className="admin-form-label">Department</label>
                    <input 
                      className="admin-form-input" 
                      value={exp.department || ''} 
                      onChange={e => updateExperience(idx, 'department', e.target.value)} 
                      placeholder="e.g. Cardiology / Internal Medicine" 
                    />
                  </div>

                  {/* Address / Location */}
                  <div className="admin-form-group">
                    <label className="admin-form-label">Address / Location</label>
                    <input 
                      className="admin-form-input" 
                      value={exp.address || ''} 
                      onChange={e => updateExperience(idx, 'address', e.target.value)} 
                      placeholder="e.g. Ramna, Dhaka, Bangladesh" 
                    />
                  </div>

                  {/* Time (From) */}
                  <div className="admin-form-group">
                    <label className="admin-form-label">Time (From)</label>
                    <input 
                      type="month"
                      className="admin-form-input" 
                      value={exp.from_date || ''} 
                      onChange={e => updateExperience(idx, 'from_date', e.target.value)} 
                    />
                  </div>

                  {/* Time (To / Continue) */}
                  <div className="admin-form-group">
                    <label className="admin-form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Time (To / Continue)</span>
                      {exp.is_current && <span style={{ color: '#00B875', fontWeight: 800, fontSize: 11 }}>Present</span>}
                    </label>
                    <input 
                      type="month"
                      className="admin-form-input" 
                      value={exp.is_current ? '' : (exp.to_date || '')} 
                      disabled={exp.is_current}
                      onChange={e => updateExperience(idx, 'to_date', e.target.value)} 
                      placeholder={exp.is_current ? 'Present' : 'Select end date'}
                      style={{ opacity: exp.is_current ? 0.6 : 1 }}
                    />
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: 12, fontWeight: 700, color: '#8B5CF6', cursor: 'pointer' }}>
                      <input 
                        type="checkbox" 
                        style={{ accentColor: '#8B5CF6' }}
                        checked={Boolean(exp.is_current)} 
                        onChange={e => updateExperience(idx, 'is_current', e.target.checked)} 
                      />
                      Currently Working Here (Continue)
                    </label>
                  </div>

                  {/* Total Duration / Experience (Dynamic Count) */}
                  <div className="admin-form-group">
                    <label className="admin-form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>Total Duration / Experience</span>
                      <span style={{ fontSize: 11, color: '#00B875', fontWeight: 800 }}>⚡ Dynamic Count</span>
                    </label>
                    <input 
                      className="admin-form-input" 
                      value={exp.duration || ''} 
                      onChange={e => updateExperience(idx, 'duration', e.target.value)} 
                      placeholder="e.g. 4 Years 2 Months" 
                      style={{ fontWeight: 700, color: 'var(--admin-text)' }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bio & Content (Single Clean Plain-Text Bio - SSOT) */}
        <div className="admin-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Doctor Biography & Profile Overview</h3>
            <p style={{ fontSize: 13, color: 'var(--admin-text-muted)', margin: '2px 0 0' }}>Provide professional background, clinical expertise, qualifications, and patient care philosophy (clean semantic text only)</p>
          </div>
          <div className="admin-card-body">
            <div className="admin-form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                <label className="admin-form-label" style={{ margin: 0, fontWeight: 700 }}>
                  Doctor Biography (ডাক্তার পরিচিতি)
                </label>
                <span style={{ 
                  fontSize: 12, 
                  fontWeight: 600,
                  color: (form.bio?.length || 0) > 2000 ? '#EF4444' : (form.bio?.length || 0) > 1800 ? '#D97706' : 'var(--admin-text-muted)' 
                }}>
                  {form.bio?.length || 0} / 2,000 characters
                </span>
              </div>
              <textarea 
                className={`admin-form-textarea ${errors.bio ? 'has-error' : ''}`} 
                name="bio" 
                value={form.bio} 
                onChange={(e) => {
                  handleChange(e)
                  // Auto-resize height dynamically
                  e.target.style.height = 'auto'
                  e.target.style.height = `${Math.min(Math.max(e.target.scrollHeight, 140), 450)}px`
                }}
                rows={6}
                maxLength={2000}
                placeholder="Enter comprehensive doctor biography, clinical focus, educational background, hospital affiliations, and achievements. Line breaks will be cleanly preserved on the public profile without messy HTML tags..." 
                style={{ 
                  lineHeight: 1.65, 
                  fontSize: 14.5,
                  minHeight: 140,
                  resize: 'vertical',
                  transition: 'border-color 0.2s, box-shadow 0.2s'
                }}
              />
              <div className="df-bio-hint" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginTop: 6, fontSize: 11.5, color: 'var(--admin-text-muted)' }}>
                <span>💡 Plain text only. Paragraphs and line breaks are automatically rendered cleanly on public profile views.</span>
                <span style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>Max 2,000 characters</span>
              </div>
              {renderFieldError('bio')}
            </div>
          </div>
        </div>

        {/* Global Settings — Only visible to and controllable by Administrators */}
        {isAdmin && (
          <div className="admin-card df-promo-card" style={{ border: '1px solid rgba(245, 158, 11, 0.25)', background: 'rgba(245, 158, 11, 0.03)' }}>
            <div className="admin-card-body df-promo-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <div className="df-promo-header" style={{ flex: 1 }}>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: '#D97706', margin: 0 }}>⭐ Profile Promotion & Visibility</h3>
                <p style={{ fontSize: 13, color: 'var(--admin-text-muted)', margin: '4px 0 0' }}>Configure telemedicine access and platform status</p>
              </div>
              <div className="df-promo-controls" style={{ display: 'flex', gap: 40, alignItems: 'center' }}>
                <label className="df-promo-item" style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', margin: 0 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#D97706' }}>Top 10 Doctor</span>
                  <input type="checkbox" style={{ width: 20, height: 20, accentColor: '#D97706', cursor: 'pointer' }} checked={form.top_10_doctor === 'yes'} onChange={(e) => setForm(f => ({ ...f, top_10_doctor: e.target.checked ? 'yes' : 'no' }))} />
                </label>
                <label className="df-promo-item" style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', margin: 0 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#6366F1' }}>Telemedicine</span>
                  <input type="checkbox" style={{ width: 20, height: 20, accentColor: '#6366F1', cursor: 'pointer' }} checked={form.available_telemedicine === 'yes'} onChange={(e) => setForm(f => ({ ...f, available_telemedicine: e.target.checked ? 'yes' : 'no' }))} />
                </label>
                <div className="df-promo-item" onClick={() => setForm(f => ({ ...f, is_active: !f.is_active }))} style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#10B981' }}>Active Profile</span>
                  <div 
                    style={{
                      width: 48, height: 26, borderRadius: 14, padding: 3, cursor: 'pointer',
                      background: form.is_active ? '#10B981' : '#CBD5E1',
                      display: 'flex', transition: '0.3s', flexShrink: 0,
                      justifyContent: form.is_active ? 'flex-end' : 'flex-start'
                    }}
                  >
                    <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'white', boxShadow: '0 1px 2px rgba(0,0,0,0.15)' }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="df-submit-bar" style={{ display: 'flex', gap: 16, justifyContent: 'flex-end', marginBottom: 60 }}>
          <button
            type="button"
            onClick={() => {
              if (window.history.state && window.history.state.idx > 0) {
                navigate(-1)
              } else {
                navigate(isDoctor ? '/doctor/my-profile' : (isManager ? '/hospital/doctors' : '/admin/doctors'))
              }
            }}
            className="admin-btn admin-btn-outline df-submit-btn"
            style={{ padding: '14px 32px', cursor: 'pointer', justifyContent: 'center' }}
          >
            Discard Changes
          </button>
          <button type="submit" className="admin-btn admin-btn-primary df-submit-btn" disabled={saving} style={{ padding: '14px 48px', fontSize: 16, fontWeight: 800, borderRadius: 14, boxShadow: '0 10px 15px -3px rgba(16, 185, 129, 0.2)', justifyContent: 'center' }}>
            {saving ? 'Processing...' : isEdit ? '💾 Update Profile' : '🚀 Register Doctor'}
          </button>
        </div>

      </form>

      {/* Dynamic DataLists for Medical Degrees and Designations */}
      <datalist id="medical-degrees-datalist">
        {activeDegrees.map(d => (
          <option key={d.id} value={d.title}>{d.full_name || d.title_bn ? `${d.title} — ${d.title_bn || d.full_name}` : d.title}</option>
        ))}
      </datalist>

      <datalist id="doctor-designations-datalist">
        {activeDesignations.map(d => (
          <option key={d.id} value={d.title}>{d.title_bn ? `${d.title} (${d.title_bn})` : d.title}</option>
        ))}
      </datalist>

      <style dangerouslySetInnerHTML={{ __html: `
        .admin-container { animation: fadeIn 0.4s ease-out; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .media-dropzone:hover { border-color: #0EA5E9 !important; }
        .has-error { border-color: #EF4444 !important; }
        .df-remove-deg-label { display: none; }

        @media (max-width: 768px) {
          .df-main-form {
            gap: 16px !important;
          }
          .df-core-grid {
            gap: 20px !important;
          }
          .df-promo-body {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 14px !important;
          }
          .df-promo-header {
            padding-bottom: 10px;
            border-bottom: 1px dashed rgba(217, 119, 6, 0.22);
          }
          .df-promo-controls {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 8px !important;
            width: 100%;
          }
          .df-promo-item {
            width: 100%;
            justify-content: space-between !important;
            padding: 10px 12px;
            border-radius: 10px;
            background: var(--admin-card-bg, #ffffff);
            border: 1px solid var(--admin-border, #e2e8f0);
            box-sizing: border-box;
          }
        }

        @media (max-width: 640px) {
          .df-work-header {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 10px !important;
          }
          .df-add-exp-btn {
            width: 100%;
            justify-content: center;
          }
          .df-bio-hint {
            flex-direction: column !important;
            gap: 4px !important;
          }
          .df-main-form .admin-card {
            border-radius: 14px !important;
          }
          .df-main-form .admin-card-header {
            padding: 12px 14px !important;
          }
          .df-main-form .admin-card-body {
            padding: 14px !important;
          }
          .df-add-deg-btn {
            width: 100%;
            font-size: 12.5px !important;
          }
          .df-remove-deg-btn {
            width: 100% !important;
            margin-top: 4px !important;
            height: 36px !important;
            font-size: 12.5px !important;
            font-weight: 700 !important;
          }
          .df-remove-deg-label {
            display: inline !important;
          }
          .df-submit-bar {
            flex-direction: column-reverse !important;
            gap: 10px !important;
            margin-bottom: 24px !important;
          }
          .df-submit-btn {
            width: 100% !important;
            padding: 12px 16px !important;
            font-size: 14.5px !important;
          }
        }
      `}} />
    </div>
  )
}
