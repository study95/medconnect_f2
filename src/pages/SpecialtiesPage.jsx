import React, { useState, useMemo, useEffect } from 'react'
import { Container, Row, Col } from 'react-bootstrap'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import {
  IconSearch,
  IconStethoscope,
  IconHeart,
  IconBrain,
  IconBabyCarriage,
  IconDroplet,
  IconBone,
  IconDental,
  IconChevronRight,
  IconUsers,
  IconBuildingHospital,
  IconActivity,
  IconEye,
  IconEar,
  IconMoodSmile,
  IconLungs,
  IconRibbonHealth,
  IconGenderFemale,
  IconX,
  IconSparkles,
  IconArrowRight,
} from '@tabler/icons-react'
import useSpecialties from '../hooks/useSpecialties'
import SeoHead from '../components/common/SeoHead'
import ErrorState from '../components/common/ErrorState'

const EN_TO_BN = {
  '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
  '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯',
}

const toBnNum = (val) =>
  val !== null && val !== undefined && val !== ''
    ? String(val).replace(/\d/g, (d) => EN_TO_BN[d] || d)
    : '০'

function getSpecialtyTheme(spec) {
  const key = `${spec?.slug || ''} ${spec?.name || ''} ${spec?.name_bn || ''} ${spec?.bangla_name || ''}`.toLowerCase()

  if (key.includes('cardio') || key.includes('heart') || key.includes('হৃদ')) {
    return { icon: IconHeart, color: '#DC2626', bg: '#FEF2F2', border: '#FECACA' }
  }
  if (key.includes('neuro') || key.includes('brain') || key.includes('স্নায়ু') || key.includes('স্নায়ু')) {
    return { icon: IconBrain, color: '#7C3AED', bg: '#F5F3FF', border: '#DDD6FE' }
  }
  if (key.includes('pedia') || key.includes('child') || key.includes('শিশু')) {
    return { icon: IconBabyCarriage, color: '#0284C7', bg: '#F0F9FF', border: '#BAE6FD' }
  }
  if (key.includes('gyne') || key.includes('gynae') || key.includes('obstet') || key.includes('female') || key.includes('স্ত্রী') || key.includes('প্রসূতি')) {
    return { icon: IconGenderFemale, color: '#DB2777', bg: '#FDF2F8', border: '#FBCFE8' }
  }
  if (key.includes('ortho') || key.includes('bone') || key.includes('অর্থো') || key.includes('হাড়') || key.includes('হাড়')) {
    return { icon: IconBone, color: '#EA580C', bg: '#FFF7ED', border: '#FED7AA' }
  }
  if (key.includes('derma') || key.includes('skin') || key.includes('চর্ম') || key.includes('যৌন')) {
    return { icon: IconDroplet, color: '#D97706', bg: '#FFFBEB', border: '#FDE68A' }
  }
  if (key.includes('dent') || key.includes('দন্ত') || key.includes('দাঁত')) {
    return { icon: IconDental, color: '#0891B2', bg: '#ECFEFF', border: '#A5F3FC' }
  }
  if (key.includes('eye') || key.includes('ophthalm') || key.includes('চক্ষু') || key.includes('চোখ')) {
    return { icon: IconEye, color: '#2563EB', bg: '#EFF6FF', border: '#BFDBFE' }
  }
  if (key.includes('ent') || key.includes('ear') || key.includes('nose') || key.includes('throat') || key.includes('ইএনটি') || key.includes('কান')) {
    return { icon: IconEar, color: '#4F46E5', bg: '#EEF2FF', border: '#C7D2FE' }
  }
  if (key.includes('psych') || key.includes('mind') || key.includes('mental') || key.includes('মানসিক') || key.includes('মনো')) {
    return { icon: IconMoodSmile, color: '#9333EA', bg: '#FAF5FF', border: '#E9D5FF' }
  }
  if (key.includes('chest') || key.includes('pulmo') || key.includes('respira') || key.includes('বক্ষ') || key.includes('ফুসফুস')) {
    return { icon: IconLungs, color: '#0D9488', bg: '#F0FDFA', border: '#99F6E4' }
  }
  if (key.includes('onco') || key.includes('cancer') || key.includes('ক্যান্সার') || key.includes('টিউমার')) {
    return { icon: IconRibbonHealth, color: '#E11D48', bg: '#FFF1F2', border: '#FECDD3' }
  }
  if (key.includes('gastro') || key.includes('liver') || key.includes('hepato') || key.includes('uro') || key.includes('kidney') || key.includes('nephro') || key.includes('কিডনি') || key.includes('লিভার') || key.includes('সার্জারি') || key.includes('surgery')) {
    return { icon: IconActivity, color: '#0F766E', bg: '#F0FDFA', border: '#99F6E4' }
  }

  return { icon: IconStethoscope, color: '#059669', bg: '#ECFDF5', border: '#A7F3D0' }
}

const FILTER_TABS = [
  { key: 'all', label: 'সকল বিভাগ' },
  { key: 'active', label: 'ডাক্তার উপলব্ধ' },
  { key: 'popular', label: 'সর্বাধিক ডাক্তার' },
]

export default function SpecialtiesPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { specialties, loading, error } = useSpecialties()
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get('search') || searchParams.get('q') || '')
  const [activeFilter, setActiveFilter] = useState('all')

  // Sync state when URL changes externally (Back / Forward)
  useEffect(() => {
    const q = searchParams.get('search') || searchParams.get('q') || ''
    if (q !== searchTerm) {
      setSearchTerm(q)
    }
  }, [searchParams])

  // Sync searchTerm to URL
  useEffect(() => {
    const next = new URLSearchParams()
    if (searchTerm.trim()) {
      next.set('search', searchTerm.trim())
    }
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true })
    }
  }, [searchTerm, searchParams, setSearchParams])

  const totalDoctorsCount = useMemo(() => {
    return (specialties || []).reduce((sum, s) => sum + (Number(s.doctors_count) || 0), 0)
  }, [specialties])

  const activeSpecialtiesCount = useMemo(() => {
    return (specialties || []).filter((s) => (Number(s.doctors_count) || 0) > 0).length
  }, [specialties])

  const filteredSpecialties = useMemo(() => {
    let list = Array.isArray(specialties) ? [...specialties] : []

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim()
      list = list.filter((s) =>
        (s.name || '').toLowerCase().includes(q) ||
        (s.name_bn || '').toLowerCase().includes(q) ||
        (s.bangla_name || '').toLowerCase().includes(q) ||
        (s.slug || '').toLowerCase().includes(q) ||
        (s.description || '').toLowerCase().includes(q)
      )
    }

    if (activeFilter === 'active') {
      list = list.filter((s) => (Number(s.doctors_count) || 0) > 0)
    } else if (activeFilter === 'popular') {
      list.sort((a, b) => (Number(b.doctors_count) || 0) - (Number(a.doctors_count) || 0))
    }

    return list
  }, [specialties, searchTerm, activeFilter])

  const seoData = useMemo(() => {
    const title = 'সকল মেডিকেল স্পেশালিটি ও বিশেষজ্ঞ বিভাগ | Doctor Booklet'
    const description = 'বাংলাদেশের সকল মেডিকেল স্পেশালিটি, বিশেষজ্ঞ ডাক্তার এবং সংশ্লিষ্ট হাসপাতালের তালিকা। আপনার প্রয়োজনীয় বিভাগের বিশেষজ্ঞ ডাক্তার খুঁজুন।'
    const siteOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://doctorbooklet.com'
    const canonicalUrl = `${siteOrigin}/specialties`

    const collectionSchema = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: title,
      description: description,
      url: canonicalUrl,
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: (specialties || []).map((spec, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: spec.bangla_name || spec.name_bn || spec.name,
          url: `${siteOrigin}/specialties/${spec.slug || spec.id}`,
        })),
      },
    }

    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteOrigin}/` },
        { '@type': 'ListItem', position: 2, name: 'Specialties', item: canonicalUrl },
      ],
    }

    return { title, description, canonicalUrl, schema: [collectionSchema, breadcrumbSchema] }
  }, [specialties])

  return (
    <div
      className="page-wrapper specialties-page-root"
      style={{
        background: '#F8FAFC',
        minHeight: '100vh',
        paddingBottom: 64,
        fontFamily: "'Hind Siliguri', 'Noto Sans Bengali', 'Inter', sans-serif",
      }}
    >
      <SeoHead
        title={seoData.title}
        description={seoData.description}
        canonicalUrl={seoData.canonicalUrl}
        schema={seoData.schema}
      />

      {/* ── HERO HEADER SECTION ── */}
      <section className="spec-hero-section">
        <Container>
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="spec-breadcrumb">
            <Link to="/" className="spec-breadcrumb-link">হোম</Link>
            <IconChevronRight size={14} color="#94A3B8" />
            <span className="spec-breadcrumb-current">বিশেষজ্ঞ বিভাগ</span>
          </nav>

          <div className="spec-hero-content">
            <span className="spec-hero-eyebrow">
              <IconSparkles size={14} stroke={2.2} />
              <span>মেডিকেল স্পেশালিটি ডিরেক্টরি</span>
            </span>

            <h1 className="spec-hero-title">সকল বিশেষজ্ঞ বিভাগ</h1>

            <p className="spec-hero-subtitle">
              রোগ বা লক্ষণ অনুযায়ী সঠিক বিশেষজ্ঞ বিভাগ বেছে নিন এবং যাচাইকৃত ডাক্তার ও হাসপাতালের তথ্য দেখুন।
            </p>

            {/* Search Input */}
            <div className="spec-search-wrap">
              <div className="spec-search-box">
                <IconSearch size={19} className="spec-search-icon" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="বিভাগ খুঁজুন... (যেমন: মেডিসিন, হৃদরোগ, শিশু, Cardiology)"
                  aria-label="বিশেষজ্ঞ বিভাগ খুঁজুন"
                  className="spec-search-input"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    aria-label="অনুসন্ধান মুছুন"
                    className="spec-search-clear"
                  >
                    <IconX size={15} stroke={2.2} />
                  </button>
                )}
              </div>
            </div>

            {/* Live Directory Stats */}
            {!loading && specialties.length > 0 && (
              <div className="spec-stats-strip">
                <span className="spec-stat-chip">
                  <IconStethoscope size={14} color="#059669" />
                  <span><strong>{toBnNum(specialties.length)}</strong>টি বিশেষজ্ঞ বিভাগ</span>
                </span>
                {totalDoctorsCount > 0 && (
                  <span className="spec-stat-chip">
                    <IconUsers size={14} color="#059669" />
                    <span><strong>{toBnNum(totalDoctorsCount)}</strong> জন তালিকাভুক্ত ডাক্তার</span>
                  </span>
                )}
              </div>
            )}
          </div>
        </Container>
      </section>

      {/* ── MAIN DIRECTORY BODY ── */}
      <Container className="spec-main-container">
        {/* Toolbar: Result Count + Filter Pills */}
        {!loading && !error && specialties.length > 0 && (
          <div className="spec-toolbar">
            <div className="spec-result-count">
              {searchTerm.trim() ? (
                <>
                  <strong>{toBnNum(filteredSpecialties.length)}</strong>টি বিভাগ পাওয়া গেছে
                </>
              ) : (
                <>
                  মোট <strong>{toBnNum(filteredSpecialties.length)}</strong>টি বিভাগ
                </>
              )}
            </div>

            <div className="spec-filter-pills" role="tablist" aria-label="বিভাগ ফিল্টার">
              {FILTER_TABS.map((tab) => {
                const isActive = activeFilter === tab.key
                const countBadge = tab.key === 'active' ? activeSpecialtiesCount : null
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveFilter(tab.key)}
                    className={`spec-filter-pill ${isActive ? 'is-active' : ''}`}
                  >
                    <span>{tab.label}</span>
                    {countBadge !== null && countBadge > 0 && (
                      <span className="spec-filter-pill-cnt">{toBnNum(countBadge)}</span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Loading Skeletons */}
        {loading && (
          <Row className="g-2 g-sm-3">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Col key={i} xs={6} sm={6} md={4} lg={3}>
                <div className="spec-skel-card">
                  <div className="spec-skel-icon" />
                  <div className="spec-skel-line w-75" />
                  <div className="spec-skel-line w-50" />
                  <div className="spec-skel-foot" />
                </div>
              </Col>
            ))}
          </Row>
        )}

        {/* Error State */}
        {error && !loading && <ErrorState message={error} />}

        {/* Empty Search / Filter State */}
        {!loading && !error && filteredSpecialties.length === 0 && (
          <div className="spec-empty-card">
            <div className="spec-empty-icon">
              <IconStethoscope size={32} color="#64748B" />
            </div>
            <h5 className="spec-empty-title">কোনো বিশেষজ্ঞ বিভাগ পাওয়া যায়নি</h5>
            <p className="spec-empty-desc">
              {searchTerm.trim()
                ? `"${searchTerm}" দিয়ে কোনো বিভাগ মেলেনি। ভিন্ন বানান বা ইংরেজি নাম দিয়ে চেষ্টা করুন।`
                : 'এই ফিল্টারে বর্তমানে কোনো বিভাগ পাওয়া যায়নি।'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('')
                setActiveFilter('all')
              }}
              className="spec-primary-btn"
            >
              সকল বিভাগ দেখুন
            </button>
          </div>
        )}

        {/* Specialties Responsive Grid (2-col Mobile, 3-col Tablet, 4-col Desktop) */}
        {!loading && !error && filteredSpecialties.length > 0 && (
          <Row className="g-2 g-sm-3">
            {filteredSpecialties.map((spec) => {
              const theme = getSpecialtyTheme(spec)
              const IconComponent = theme.icon
              const detailUrl = `/specialties/${spec.slug || spec.id}`
              const primaryTitle = (spec.bangla_name || spec.name_bn || spec.name || '').trim()
              const secondaryTitle =
                spec.name && spec.name.trim() !== primaryTitle
                  ? spec.name.trim()
                  : 'বিশেষজ্ঞ চিকিৎসা ও পরামর্শ'
              const docCount = Number(spec.doctors_count) || 0

              return (
                <Col key={spec.id} xs={6} sm={6} md={4} lg={3}>
                  <Link to={detailUrl} className="spec-card-link">
                    <article className="spec-card">
                      <div className="spec-card-top">
                        <div
                          className="spec-card-icon"
                          style={{
                            background: theme.bg,
                            color: theme.color,
                            border: `1px solid ${theme.border}`,
                          }}
                        >
                          <IconComponent size={22} stroke={1.9} />
                        </div>
                        <span className="spec-card-arrow" aria-hidden="true">
                          <IconChevronRight size={16} stroke={2.2} />
                        </span>
                      </div>

                      <div className="spec-card-body">
                        <h2 className="spec-card-title" title={primaryTitle}>
                          {primaryTitle}
                        </h2>
                        <p className="spec-card-sub" title={secondaryTitle}>
                          {secondaryTitle}
                        </p>
                      </div>

                      <div className="spec-card-footer">
                        <span className={`spec-doc-badge ${docCount > 0 ? 'has-docs' : ''}`}>
                          <IconUsers size={13} stroke={2} />
                          <span>{toBnNum(docCount)} জন ডাক্তার</span>
                        </span>
                        <span className="spec-card-cta-label d-none d-sm-inline">দেখুন</span>
                      </div>
                    </article>
                  </Link>
                </Col>
              )
            })}
          </Row>
        )}

        {/* ── BOTTOM GUIDANCE CTA BANNER ── */}
        {!loading && !error && (
          <div className="spec-help-banner">
            <div className="spec-help-left">
              <div className="spec-help-icon">
                <IconStethoscope size={24} color="#059669" />
              </div>
              <div>
                <h3 className="spec-help-title">কোন বিভাগের ডাক্তার দেখাবেন বুঝতে পারছেন না?</h3>
                <p className="spec-help-desc">
                  সরাসরি সকল বিশেষজ্ঞ ডাক্তারের তালিকা থেকে খুঁজুন অথবা আপনার নিকটবর্তী হাসপাতাল দেখুন।
                </p>
              </div>
            </div>

            <div className="spec-help-actions">
              <button
                type="button"
                onClick={() => navigate('/doctors')}
                className="spec-primary-btn"
              >
                <span>সকল ডাক্তার দেখুন</span>
                <IconArrowRight size={16} stroke={2.2} />
              </button>
              <button
                type="button"
                onClick={() => navigate('/hospitals')}
                className="spec-secondary-btn"
              >
                <IconBuildingHospital size={16} stroke={2} />
                <span>হাসপাতাল তালিকা</span>
              </button>
            </div>
          </div>
        )}
      </Container>

      <style>{`
        .spec-hero-section {
          background: linear-gradient(180deg, #ECFDF5 0%, #F4FBF8 55%, #F8FAFC 100%);
          border-bottom: 1px solid #E2E8F0;
          padding: 18px 0 28px;
          margin-bottom: 24px;
        }

        .spec-breadcrumb {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12.5px;
          font-weight: 600;
          margin-bottom: 16px;
        }

        .spec-breadcrumb-link {
          color: #059669;
          text-decoration: none;
        }

        .spec-breadcrumb-link:hover {
          text-decoration: underline;
        }

        .spec-breadcrumb-current {
          color: #64748B;
        }

        .spec-hero-content {
          text-align: center;
          max-width: 680px;
          margin: 0 auto;
        }

        .spec-hero-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 13px;
          border-radius: 999px;
          background: #FFFFFF;
          color: #047857;
          border: 1px solid #A7F3D0;
          font-size: 12px;
          font-weight: 700;
          box-shadow: 0 2px 8px rgba(5, 150, 105, 0.08);
          margin-bottom: 12px;
        }

        .spec-hero-title {
          font-size: clamp(1.55rem, 3.6vw, 2.3rem);
          font-weight: 800;
          color: #0F172A;
          line-height: 1.22;
          letter-spacing: -0.02em;
          margin: 0 0 10px;
        }

        .spec-hero-subtitle {
          font-size: clamp(0.88rem, 1.8vw, 0.98rem);
          color: #475569;
          line-height: 1.6;
          margin: 0 auto 20px;
          max-width: 560px;
        }

        .spec-search-wrap {
          max-width: 540px;
          margin: 0 auto;
        }

        .spec-search-box {
          position: relative;
          display: flex;
          align-items: center;
          background: #FFFFFF;
          border: 1.5px solid #CBD5E1;
          border-radius: 14px;
          box-shadow: 0 8px 24px -8px rgba(15, 23, 42, 0.08);
          transition: border-color 0.18s ease, box-shadow 0.18s ease;
        }

        .spec-search-box:focus-within {
          border-color: #00B875;
          box-shadow: 0 0 0 4px rgba(0, 184, 117, 0.12), 0 8px 24px -8px rgba(15, 23, 42, 0.08);
        }

        .spec-search-icon {
          position: absolute;
          left: 15px;
          color: #94A3B8;
          pointer-events: none;
          flex-shrink: 0;
        }

        .spec-search-input {
          width: 100%;
          border: none;
          background: transparent;
          padding: 13px 42px 13px 44px;
          font-size: 14.5px;
          font-weight: 500;
          color: #0F172A;
          outline: none;
          font-family: inherit;
        }

        .spec-search-input::placeholder {
          color: #94A3B8;
        }

        .spec-search-clear {
          position: absolute;
          right: 10px;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          border: none;
          background: #F1F5F9;
          color: #64748B;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background-color 0.15s ease, color 0.15s ease;
        }

        .spec-search-clear:hover {
          background: #E2E8F0;
          color: #0F172A;
        }

        .spec-stats-strip {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 16px;
        }

        .spec-stat-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 12px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.9);
          border: 1px solid #E2E8F0;
          font-size: 12.5px;
          color: #475569;
          font-weight: 500;
        }

        .spec-stat-chip strong {
          color: #0F172A;
          font-weight: 700;
        }

        /* Toolbar */
        .spec-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 18px;
          flex-wrap: wrap;
        }

        .spec-result-count {
          font-size: 13.5px;
          color: #475569;
          font-weight: 600;
        }

        .spec-result-count strong {
          color: #0F172A;
          font-weight: 800;
        }

        .spec-filter-pills {
          display: flex;
          align-items: center;
          gap: 6px;
          overflow-x: auto;
          scrollbar-width: none;
          -webkit-overflow-scrolling: touch;
          max-width: 100%;
          padding: 2px 0;
        }

        .spec-filter-pills::-webkit-scrollbar {
          display: none;
        }

        .spec-filter-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 13px;
          border-radius: 999px;
          border: 1px solid #E2E8F0;
          background: #FFFFFF;
          color: #475569;
          font-size: 12.5px;
          font-weight: 600;
          white-space: nowrap;
          flex-shrink: 0;
          cursor: pointer;
          transition: all 0.16s ease;
          font-family: inherit;
        }

        .spec-filter-pill:hover {
          border-color: #00B875;
          color: #047857;
        }

        .spec-filter-pill.is-active {
          background: #00B875;
          border-color: #00B875;
          color: #FFFFFF;
          box-shadow: 0 4px 12px -2px rgba(0, 184, 117, 0.35);
        }

        .spec-filter-pill-cnt {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 1px 6px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 700;
          background: #F1F5F9;
          color: #334155;
        }

        .spec-filter-pill.is-active .spec-filter-pill-cnt {
          background: rgba(255, 255, 255, 0.22);
          color: #FFFFFF;
        }

        /* Specialty Card */
        .spec-card-link {
          text-decoration: none;
          color: inherit;
          display: block;
          height: 100%;
        }

        .spec-card {
          height: 100%;
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 14px;
          padding: 16px;
          display: flex;
          flex-direction: column;
          box-shadow: 0 2px 10px rgba(15, 23, 42, 0.03);
          transition: transform 0.18s ease, box-shadow 0.2s ease, border-color 0.2s ease;
        }

        .spec-card:hover {
          transform: translateY(-3px);
          border-color: #00B875;
          box-shadow: 0 12px 26px -8px rgba(0, 184, 117, 0.18);
        }

        .spec-card-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 13px;
        }

        .spec-card-icon {
          width: 46px;
          height: 46px;
          border-radius: 12px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: transform 0.18s ease;
        }

        .spec-card:hover .spec-card-icon {
          transform: scale(1.05);
        }

        .spec-card-arrow {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: #F8FAFC;
          border: 1px solid #F1F5F9;
          color: #94A3B8;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: background-color 0.18s ease, color 0.18s ease, transform 0.18s ease, border-color 0.18s ease;
        }

        .spec-card:hover .spec-card-arrow {
          background: #ECFDF5;
          border-color: #A7F3D0;
          color: #059669;
          transform: translateX(2px);
        }

        .spec-card-body {
          flex: 1;
          min-width: 0;
          margin-bottom: 12px;
        }

        .spec-card-title {
          font-size: 15.5px;
          font-weight: 700;
          color: #0F172A;
          line-height: 1.42;
          max-height: 2.84em;
          margin: 0 0 4px;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .spec-card-sub {
          font-size: 12px;
          color: #64748B;
          font-weight: 500;
          margin: 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .spec-card-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          padding-top: 11px;
          border-top: 1px solid #F1F5F9;
          margin-top: auto;
        }

        .spec-doc-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 12px;
          font-weight: 600;
          color: #64748B;
          padding: 3px 8px;
          border-radius: 999px;
          background: #F8FAFC;
          white-space: nowrap;
        }

        .spec-doc-badge.has-docs {
          background: #ECFDF5;
          color: #047857;
        }

        .spec-card-cta-label {
          font-size: 12px;
          font-weight: 700;
          color: #059669;
          opacity: 0.85;
          transition: opacity 0.15s ease;
        }

        .spec-card:hover .spec-card-cta-label {
          opacity: 1;
        }

        /* Empty & Skeleton */
        .spec-empty-card {
          text-align: center;
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 16px;
          padding: 48px 20px;
          max-width: 480px;
          margin: 24px auto;
        }

        .spec-empty-icon {
          width: 64px;
          height: 64px;
          border-radius: 50%;
          background: #F1F5F9;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 14px;
        }

        .spec-empty-title {
          font-size: 17px;
          font-weight: 800;
          color: #0F172A;
          margin: 0 0 6px;
        }

        .spec-empty-desc {
          font-size: 13.5px;
          color: #64748B;
          margin: 0 0 18px;
        }

        .spec-skel-card {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 14px;
          padding: 16px;
          height: 168px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .spec-skel-icon {
          width: 46px;
          height: 46px;
          border-radius: 12px;
          background: #E2E8F0;
          animation: specPulse 1.4s ease-in-out infinite;
        }

        .spec-skel-line {
          height: 12px;
          border-radius: 999px;
          background: #E2E8F0;
          animation: specPulse 1.4s ease-in-out infinite;
        }

        .spec-skel-foot {
          height: 20px;
          width: 65%;
          margin-top: auto;
          border-radius: 999px;
          background: #F1F5F9;
          animation: specPulse 1.4s ease-in-out infinite;
        }

        @keyframes specPulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }

        /* Bottom Help Banner */
        .spec-help-banner {
          margin-top: 32px;
          background: linear-gradient(135deg, #FFFFFF 0%, #F0FDF4 100%);
          border: 1px solid #D1FAE5;
          border-radius: 16px;
          padding: 22px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          flex-wrap: wrap;
          box-shadow: 0 4px 16px rgba(5, 150, 105, 0.06);
        }

        .spec-help-left {
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 0;
          flex: 1 1 320px;
        }

        .spec-help-icon {
          width: 48px;
          height: 48px;
          border-radius: 14px;
          background: #ECFDF5;
          border: 1px solid #A7F3D0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .spec-help-title {
          font-size: 16px;
          font-weight: 800;
          color: #0F172A;
          margin: 0 0 3px;
          line-height: 1.3;
        }

        .spec-help-desc {
          font-size: 13px;
          color: #475569;
          margin: 0;
          line-height: 1.5;
        }

        .spec-help-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .spec-primary-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 10px 20px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(135deg, #00B875 0%, #059669 100%);
          color: #FFFFFF;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          box-shadow: 0 6px 16px -3px rgba(0, 184, 117, 0.36);
          transition: filter 0.16s ease, box-shadow 0.16s ease;
          font-family: inherit;
        }

        .spec-primary-btn:hover {
          filter: brightness(1.04);
          box-shadow: 0 8px 20px -3px rgba(0, 184, 117, 0.44);
        }

        .spec-secondary-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 9.5px 18px;
          border-radius: 999px;
          border: 1.5px solid #CBD5E1;
          background: #FFFFFF;
          color: #0F172A;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: border-color 0.16s ease, color 0.16s ease, background-color 0.16s ease;
          font-family: inherit;
        }

        .spec-secondary-btn:hover {
          border-color: #00B875;
          color: #047857;
          background: #F0FDF4;
        }

        /* Mobile Refinements (< 576px) */
        @media (max-width: 575.98px) {
          .specialties-page-root {
            padding-bottom: 88px !important;
          }

          .spec-hero-section {
            padding: 14px 0 20px;
            margin-bottom: 16px;
          }

          .spec-breadcrumb {
            margin-bottom: 10px;
            font-size: 12px;
          }

          .spec-hero-eyebrow {
            font-size: 11px;
            padding: 4px 10px;
            margin-bottom: 8px;
          }

          .spec-hero-subtitle {
            margin-bottom: 14px;
            font-size: 13px;
          }

          .spec-search-input {
            padding: 11px 38px 11px 40px;
            font-size: 13.5px;
          }

          .spec-search-icon {
            left: 13px;
          }

          .spec-stats-strip {
            margin-top: 12px;
            gap: 6px;
          }

          .spec-stat-chip {
            font-size: 11.5px;
            padding: 3px 10px;
          }

          .spec-toolbar {
            margin-bottom: 12px;
            gap: 8px;
          }

          .spec-result-count {
            font-size: 12.5px;
          }

          .spec-filter-pill {
            padding: 5px 11px;
            font-size: 12px;
          }

          .spec-card {
            padding: 12px;
            border-radius: 12px;
          }

          .spec-card-top {
            margin-bottom: 10px;
          }

          .spec-card-icon {
            width: 40px;
            height: 40px;
            border-radius: 10px;
          }

          .spec-card-arrow {
            width: 24px;
            height: 24px;
          }

          .spec-card-body {
            margin-bottom: 10px;
          }

          .spec-card-title {
            font-size: 14px;
          }

          .spec-card-sub {
            font-size: 11px;
          }

          .spec-card-footer {
            padding-top: 9px;
          }

          .spec-doc-badge {
            font-size: 11px;
            padding: 2px 7px;
          }

          .spec-help-banner {
            margin-top: 22px;
            padding: 16px;
            border-radius: 14px;
            gap: 14px;
          }

          .spec-help-icon {
            width: 42px;
            height: 42px;
            border-radius: 12px;
          }

          .spec-help-title {
            font-size: 14.5px;
          }

          .spec-help-desc {
            font-size: 12px;
          }

          .spec-help-actions {
            width: 100%;
          }

          .spec-primary-btn,
          .spec-secondary-btn {
            flex: 1 1 0%;
            padding: 9px 12px;
            font-size: 12.5px;
          }
        }
      `}</style>
    </div>
  )
}
