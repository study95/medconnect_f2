import { useState, useEffect, useRef } from 'react'
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Eye, Printer, Download, ArrowLeft, Edit2, SlidersHorizontal, Check, X, FileText } from 'lucide-react'
import { getPrescription } from '../../../api/adminApi'
import { queryKeys } from '../../../lib/queryKeys'
import PrescriptionPaper from '../../../components/common/PrescriptionPaper'
import { DetailSkeleton } from '../../../components/common/Skeletons'
import '../../../styles/prescription.css'

const DIGITAL_PRESCRIPTION_TEMPLATES = [
  {
    id: 'digital-qr-barcode',
    name: '১. ডিজিটাল প্রিন্ট (QR কোড ও বারকোড সহ)',
    badge: 'ডিজিটাল প্রিন্ট'
  },
  {
    id: 'pad-print-only-data',
    name: '২. ডাক্তারের হার্ড প্যাড (শুধু তথ্যগুলো প্রিন্ট হবে)',
    badge: 'প্যাড প্রিন্ট'
  },
  {
    id: 'smart-hospital',
    name: '৩. স্মার্ট হসপিটাল / ক্লিনিক লে-আউট',
    badge: 'হসপিটাল'
  },
  {
    id: 'classic-pad',
    name: '৪. ক্লাসিক বাংলা প্রেসক্রিপশন ডিজাইন',
    badge: 'স্ট্যান্ডার্ড'
  }
]

export default function PrescriptionViewPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const returnTo = searchParams.get('return_to') || '/admin/prescriptions'
  const [hideAll, setHideAll] = useState(false)
  const [mobilePreviewMode, setMobilePreviewMode] = useState('mobile') // 'mobile' | 'a4'
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false)
  const [pdfLoading, setPdfLoading] = useState(false)
  const paperRef = useRef(null)

  const { data: prescription = null, isLoading: loading } = useQuery({
    queryKey: queryKeys.prescriptions.detail(id || ''),
    queryFn: async () => {
      const res = await getPrescription(id)
      return res.data?.data || res.data || null
    },
    enabled: Boolean(id),
    staleTime: 60 * 1000,
  })

  const [selectedTemplate, setSelectedTemplate] = useState(() => {
    const urlTpl = searchParams.get('template')
    if (urlTpl) return urlTpl
    try {
      return localStorage.getItem('dr_rx_template') || 'classic-pad'
    } catch (e) {
      return 'classic-pad'
    }
  })

  const handleSelectTemplate = (templateId) => {
    setSelectedTemplate(templateId)
    try {
      localStorage.setItem('dr_rx_template', templateId)
    } catch (e) {}
  }

  // Direct A4 Print via isolated iframe
  const handlePrintNow = () => {
    if (!paperRef.current) {
      window.print()
      return
    }

    try {
      const paperClone = paperRef.current.cloneNode(true)
      paperClone.classList.add('rx-force-a4')
      const htmlContent = paperClone.outerHTML

      let stylesHtml = ''
      document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
        stylesHtml += node.outerHTML
      })

      const existingIframe = document.getElementById('dr-print-frame')
      if (existingIframe) {
        try { document.body.removeChild(existingIframe) } catch (e) {}
      }

      const printIframe = document.createElement('iframe')
      printIframe.id = 'dr-print-frame'
      printIframe.style.position = 'fixed'
      printIframe.style.top = '-9999px'
      printIframe.style.left = '-9999px'
      printIframe.style.width = '1024px'
      printIframe.style.height = '1448px'
      printIframe.style.border = '0px'
      printIframe.style.opacity = '0'
      printIframe.style.pointerEvents = 'none'
      printIframe.style.zIndex = '-9999'
      document.body.appendChild(printIframe)

      const doc = printIframe.contentWindow.document
      doc.open()
      doc.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Prescription Print</title>
            <meta charset="utf-8" />
            <link rel="preconnect" href="https://fonts.googleapis.com">
            <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
            <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
            ${stylesHtml}
            <style>
              * {
                box-sizing: border-box !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
                color-adjust: exact !important;
              }
              @page {
                size: A4 portrait;
                margin: 0 !important;
              }
              html, body {
                margin: 0 !important;
                padding: 0 !important;
                background: white !important;
                width: 210mm !important;
                min-height: 297mm !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              .rx-paper {
                margin: 0 auto !important;
                box-shadow: none !important;
                border: none !important;
                width: 210mm !important;
                min-height: 297mm !important;
                display: flex !important;
                flex-direction: column !important;
              }
              .rx-header,
              .rx-header-classic-bilingual {
                display: flex !important;
                flex-direction: row !important;
                justify-content: space-between !important;
                align-items: flex-start !important;
                width: 100% !important;
                min-height: 55mm !important;
                padding: 6mm 12mm 4mm 18mm !important;
                box-sizing: border-box !important;
                border-bottom: 3px solid #00A88C !important;
              }
              .rx-header-left {
                flex: 1.2 !important;
                text-align: left !important;
                min-width: 0 !important;
              }
              .rx-header-right {
                flex: 1.2 !important;
                text-align: right !important;
                min-width: 0 !important;
              }
              .rx-header-right .rx-degrees {
                align-items: flex-end !important;
              }
              .rx-body {
                display: flex !important;
                flex-direction: row !important;
                width: 100% !important;
                flex: 1 !important;
              }
              .rx-body-left {
                width: 32% !important;
                min-width: 65mm !important;
                max-width: 65mm !important;
                flex-shrink: 0 !important;
                background-color: #F0F7FF !important;
                border-right: 1.5px solid #D1D9E6 !important;
                border-bottom: none !important;
                padding: 6mm 4mm 6mm 18mm !important;
              }
              .rx-body-right {
                width: 68% !important;
                flex: 1 !important;
                padding: 6mm 12mm 6mm 8mm !important;
              }
              .rx-footer {
                display: flex !important;
                flex-direction: row !important;
                justify-content: space-between !important;
                align-items: center !important;
              }
              .rx-footer-right {
                text-align: right !important;
              }
              .rx-degrees, .rx-clinical-content, .rx-field-label {
                color: #1e293b !important;
              }
              .no-print {
                display: none !important;
              }
            </style>
          </head>
          <body>
            ${htmlContent}
          </body>
        </html>
      `)
      doc.close()

      const runPrint = () => {
        try {
          printIframe.contentWindow.focus()
          printIframe.contentWindow.print()
        } catch (e) {
          window.print()
        }
      }

      // Ensure web fonts are completely loaded in the iframe before printing
      // This prevents browser fallback fonts and synthetic smudgy bolding
      if (doc.fonts && doc.fonts.ready) {
        doc.fonts.ready.then(() => {
          setTimeout(runPrint, 250)
        }).catch(() => {
          setTimeout(runPrint, 400)
        })
      } else {
        setTimeout(runPrint, 500)
      }
    } catch (e) {
      window.print()
    }
  }

  // Auto-Print or Auto-Download trigger on load
  const hasTriggeredActionRef = useRef(false)
  useEffect(() => {
    if (!loading && prescription && !hasTriggeredActionRef.current) {
      const action = searchParams.get('action')
      if (action === 'print') {
        hasTriggeredActionRef.current = true
        setTimeout(() => {
          handlePrintNow()
        }, 400)
      } else if (action === 'download') {
        hasTriggeredActionRef.current = true
        handleOpenPDF()
      }
    }
  }, [loading, prescription, searchParams])

  // EFFECT: Handle auto-PDF generation for patient 'Download PDF' button
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('action') === 'download' && !loading && prescription) {
       handleOpenPDF();
    }
  }, [loading, prescription]);

  const handleOpenPDF = async () => {
    if (!paperRef.current || pdfLoading) return;
    setPdfLoading(true);
    
    // Standard A4 Dimensions at 96 DPI for perfect mapping
    const A4_WIDTH_PX = 794;
    const A4_HEIGHT_PX = 1123;
    
    // Create new tab immediately to avoid popup blockers
    const newTab = window.open('', '_blank');
    if (newTab) {
      newTab.document.write('<div style="height:100vh; display:flex; flex-direction:column; align-items:center; justify-content:center; font-family:sans-serif; color:#64748b; background:#f8fafc;">');
      newTab.document.write('<div style="width:40px; height:40px; border:4px solid #f1f5f9; border-top:4px solid #00A88C; border-radius:50%; animation:spin 1s linear infinite;"></div>');
      newTab.document.write('<h2 style="margin-top:20px; color:#1e293b;">Generating Ultra-Clear PDF...</h2>');
      newTab.document.write('<p>Please wait while we prepare your high-resolution prescription.</p>');
      newTab.document.write('<style>@keyframes spin { to { transform: rotate(360deg); } }</style>');
      newTab.document.write('</div>');
    }

    try {
      // Ensure web fonts are 100% loaded before taking canvas snapshot
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      // Pre-fetch signature image to Base64 to prevent CORS issues with html2canvas
      let signatureBase64 = null;
      if (prescription.doctor_signature && !prescription.doctor_signature.startsWith('data:image')) {
        try {
          const imgRes = await fetch(prescription.doctor_signature);
          const blob = await imgRes.blob();
          signatureBase64 = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.readAsDataURL(blob);
          });
        } catch (e) {
          console.warn('Failed to pre-fetch signature for PDF', e);
        }
      }

      const element = paperRef.current;
      // Dynamic imports: only load when user opens PDF (heavy libs, ~600KB)
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ])

      // Capture at scale 3 (300 DPI Ultra HD) for razor-sharp typography
      const canvas = await html2canvas(element, {
        scale: 3, 
        useCORS: true,
        backgroundColor: '#ffffff',
        width: A4_WIDTH_PX,
        height: A4_HEIGHT_PX,
        logging: false,
        imageTimeout: 0,
        onclone: (clonedDoc) => {
          const clonedPaper = clonedDoc.querySelector('.rx-paper');
          if (clonedPaper) {
             clonedPaper.classList.add('rx-force-a4');
             clonedPaper.style.width = '210mm';
             clonedPaper.style.height = '297mm';
             clonedPaper.style.margin = '0';
             clonedPaper.style.boxShadow = 'none';
             clonedPaper.style.border = 'none';
             clonedPaper.style.zoom = '1';
             clonedPaper.style.transform = 'none';
             if (signatureBase64 && prescription.doctor_signature) {
               clonedPaper.querySelectorAll('img').forEach((img) => {
                 if (img.src === prescription.doctor_signature || img.getAttribute('src') === prescription.doctor_signature) {
                   img.src = signatureBase64;
                 }
               });
             }
          }
          const style = clonedDoc.createElement('style');
          style.innerHTML = `
            * {
              -webkit-font-smoothing: antialiased !important;
              -moz-osx-font-smoothing: grayscale !important;
              text-rendering: optimizeLegibility !important;
            }
            .rx-degrees, .rx-clinical-content, .rx-field-label {
              color: #1e293b !important;
            }
          `;
          clonedDoc.head.appendChild(style);
        }
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      // Since we forced the canvas to A4 aspect ratio, we can fill the page exactly
      pdf.addImage(imgData, 'PNG', 0, 0, 210, 297);
      
      const pdfBlob = pdf.output('blob');
      const pdfUrl = URL.createObjectURL(pdfBlob);
      
      const params = new URLSearchParams(window.location.search);
      if (params.get('action') === 'download') {
        pdf.save(`Prescription_${id}.pdf`);
        // Small delay before closing to ensure the download is triggered
        setTimeout(() => window.close(), 1000);
      } else if (newTab) {
        newTab.location.href = pdfUrl;
      }
    } catch (err) {
      console.error('PDF Error:', err);
      if (newTab) newTab.close();
    } finally {
      setPdfLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ maxWidth: 960, margin: '20px auto', padding: '0 16px' }}>
        <DetailSkeleton />
      </div>
    )
  }
  if (!prescription) return <div className="admin-empty">Prescription not found</div>

  const rx = prescription
  const isFinalized = rx?.status === 'finalized' || rx?.status === 'locked'
  const rawPatientName = rx?.patient_name && !rx.patient_name.startsWith('Reg:')
    ? rx.patient_name
    : (rx?.patient?.name || rx?.walk_in_name || 'Prescription')
  const patientDisplayName = String(rawPatientName || 'Prescription').replace(/\s*\([A-Z0-9-]+\)$/i, '').trim()
  const rxCode = rx?.public_id || (id ? String(id) : '')
  const activeTemplateObj = DIGITAL_PRESCRIPTION_TEMPLATES.find((t) => t.id === selectedTemplate) || DIGITAL_PRESCRIPTION_TEMPLATES[3]

  return (
    <div className="dr-preview-page-container rxv-page" style={{ minHeight: '100vh', background: '#f1f5f9', padding: '16px 12px 80px' }}>
      {/* Mobile-Only Slim Sticky App Top Bar */}
      <div className="rxv-mob-appbar no-print">
        <button
          type="button"
          className="rxv-mob-icon-btn"
          onClick={() => navigate(returnTo)}
          aria-label="Back"
          title={returnTo.includes('serial-display') ? 'সিরিয়াল ডিসপ্লে' : 'Back'}
        >
          <ArrowLeft size={18} />
        </button>

        <div className="rxv-mob-appbar-center">
          <div className="rxv-mob-appbar-title">{patientDisplayName}</div>
          <div className="rxv-mob-appbar-meta">
            {rxCode && <span className="rxv-mob-code">{rxCode}</span>}
            {isFinalized ? (
              <span className="rxv-mob-status is-finalized">🔒 Finalized</span>
            ) : (
              <span className="rxv-mob-status is-draft">📝 Draft</span>
            )}
          </div>
        </div>

        <div className="rxv-mob-appbar-right">
          {rx?.status === 'draft' && (
            <Link
              to={`/admin/prescriptions/edit/${rx?.public_id || rx?.id || id}?return_to=${encodeURIComponent(returnTo)}`}
              className="rxv-mob-icon-btn is-edit"
              aria-label="Edit Prescription"
              title="Edit"
            >
              <Edit2 size={16} />
            </Link>
          )}
          <button
            type="button"
            className={`rxv-mob-icon-btn is-settings ${mobileSettingsOpen ? 'is-open' : ''}`}
            onClick={() => setMobileSettingsOpen((prev) => !prev)}
            aria-label="Print Settings"
            title="Template & Print Options"
          >
            {mobileSettingsOpen ? <X size={17} /> : <SlidersHorizontal size={17} />}
            {hideAll && !mobileSettingsOpen && <span className="rxv-mob-dot" />}
          </button>
        </div>
      </div>

      {/* Mobile-Only View Mode Bar (Mobile Readable vs Exact A4 + Active Template Chip) */}
      <div className="rxv-mob-mode-bar no-print">
        <div className="dr-mob-preview-toggle rxv-mob-segmented">
          <button
            type="button"
            className={mobilePreviewMode === 'mobile' ? 'active' : ''}
            onClick={() => setMobilePreviewMode('mobile')}
          >
            📱 Mobile View
          </button>
          <button
            type="button"
            className={mobilePreviewMode === 'a4' ? 'active' : ''}
            onClick={() => setMobilePreviewMode('a4')}
          >
            📄 A4 Paper
          </button>
        </div>
        <button
          type="button"
          className={`rxv-mob-tpl-chip ${mobileSettingsOpen ? 'active' : ''}`}
          onClick={() => setMobileSettingsOpen((prev) => !prev)}
        >
          <FileText size={12} />
          <span>{activeTemplateObj.badge}</span>
        </button>
      </div>

      {/* Mobile-Only Collapsible Print Settings Panel */}
      {mobileSettingsOpen && (
        <div className="rxv-mob-settings-panel no-print">
          <div className="rxv-mob-settings-head">
            <span>প্রিন্ট টেমপ্লেট নির্বাচন করুন</span>
            <button type="button" onClick={() => setMobileSettingsOpen(false)} aria-label="Close">
              <X size={15} />
            </button>
          </div>
          <div className="rxv-mob-tpl-grid">
            {DIGITAL_PRESCRIPTION_TEMPLATES.map((t) => {
              const isSelected = selectedTemplate === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`rxv-mob-tpl-item ${isSelected ? 'active' : ''}`}
                  onClick={() => handleSelectTemplate(t.id)}
                >
                  <span className="rxv-mob-tpl-name">{t.name}</span>
                  {isSelected && <Check size={15} className="rxv-mob-tpl-check" />}
                </button>
              )
            })}
          </div>
          <label className="rxv-mob-pad-switch">
            <div className="rxv-mob-pad-text">
              <span className="rxv-mob-pad-title">Hide Pad Header/Footer</span>
              <span className="rxv-mob-pad-sub">ডাক্তারের ছাপানো প্যাডে শুধু তথ্য প্রিন্ট হবে</span>
            </div>
            <input
              type="checkbox"
              checked={hideAll}
              onChange={(e) => setHideAll(e.target.checked)}
            />
            <span className={`rxv-mob-toggle-track ${hideAll ? 'on' : ''}`}>
              <span className="rxv-mob-toggle-thumb" />
            </span>
          </label>
        </div>
      )}

      <div 
        className="dr-preview-standalone-card rxv-card" 
        style={{ 
          maxWidth: 960, 
          margin: '0 auto', 
          background: '#ffffff', 
          borderRadius: 12, 
          boxShadow: '0 8px 30px rgba(15, 23, 42, 0.08)', 
          border: '1px solid #e2e8f0', 
          height: 'auto',
          maxHeight: 'none',
          overflow: 'visible' 
        }}
      >
        {/* Top Preview Action Bar matching Preview Modal (Desktop) */}
        <div 
          className="dr-modal-header no-print rxv-header" 
          style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            padding: '12px 20px', 
            borderBottom: '1px solid #e2e8f0', 
            background: '#ffffff', 
            flexWrap: 'wrap', 
            gap: 10 
          }}
        >
          <div className="dr-modal-title rxv-title-row" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16, fontWeight: 700, color: '#0f172a', flexWrap: 'wrap' }}>
            <Eye size={18} color="#2563eb" style={{ flexShrink: 0 }} />
            <span>Live Digital Prescription Preview</span>
            {isFinalized ? (
              <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 6, background: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0', fontWeight: 700 }}>
                🔒 Finalized
              </span>
            ) : (
              <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 6, background: '#eff6ff', color: '#2563eb', border: '1px solid #bfdbfe', fontWeight: 600 }}>
                📝 Draft
              </span>
            )}
          </div>

          <div className="rxv-controls" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="rxv-template-box" style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#f8fafc', padding: '4px 10px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#475569', flexShrink: 0 }}>Template:</span>
              <select 
                className="dr-select-box"
                style={{ height: 30, fontSize: 12, padding: '0 24px 0 8px', backgroundPosition: 'right 6px center' }}
                value={selectedTemplate}
                onChange={(e) => handleSelectTemplate(e.target.value)}
              >
                {DIGITAL_PRESCRIPTION_TEMPLATES.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>

            <label className="rxv-hide-toggle" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#475569', cursor: 'pointer', userSelect: 'none', background: '#f8fafc', padding: '4px 8px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
              <input type="checkbox" checked={hideAll} onChange={e => setHideAll(e.target.checked)} />
              <span>Hide Pad Header/Footer</span>
            </label>

            <div className="rxv-action-btns" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <button 
                type="button" 
                onClick={handlePrintNow}
                className="rxv-btn"
                style={{ 
                  background: '#2563eb', 
                  color: '#ffffff', 
                  border: 'none', 
                  borderRadius: 6, 
                  padding: '7px 16px', 
                  fontSize: 13, 
                  fontWeight: 600, 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  gap: 6, 
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(37,99,235,0.25)'
                }}
              >
                <Printer size={15} /> Print Now
              </button>

              <button 
                type="button" 
                onClick={handleOpenPDF}
                disabled={pdfLoading}
                className="rxv-btn"
                style={{ 
                  background: '#00A88C', 
                  color: '#ffffff', 
                  border: 'none', 
                  borderRadius: 6, 
                  padding: '7px 14px', 
                  fontSize: 13, 
                  fontWeight: 600, 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  gap: 6, 
                  cursor: pdfLoading ? 'wait' : 'pointer',
                  opacity: pdfLoading ? 0.7 : 1,
                  boxShadow: '0 2px 6px rgba(0,168,140,0.25)'
                }}
              >
                <Download size={14} /> {pdfLoading ? 'Creating...' : 'PDF'}
              </button>

              {rx?.status === 'draft' && (
                <Link 
                  to={`/admin/prescriptions/edit/${rx?.public_id || rx?.id || id}?return_to=${encodeURIComponent(returnTo)}`} 
                  className="rxv-btn"
                  style={{ 
                    background: '#ffffff', 
                    color: '#475569', 
                    border: '1px solid #cbd5e1', 
                    borderRadius: 6, 
                    padding: '6px 12px', 
                    fontSize: 13, 
                    fontWeight: 600, 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    gap: 6, 
                    textDecoration: 'none'
                  }}
                >
                  <Edit2 size={13} /> Edit
                </Link>
              )}

              <button 
                type="button" 
                onClick={() => navigate(returnTo)} 
                className="rxv-btn"
                style={{ 
                  background: '#ffffff', 
                  color: '#64748b', 
                  border: '1px solid #cbd5e1', 
                  borderRadius: 6, 
                  padding: '6px 12px', 
                  fontSize: 13, 
                  fontWeight: 600, 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  gap: 6, 
                  cursor: 'pointer' 
                }}
              >
                <ArrowLeft size={14} /> {returnTo.includes('serial-display') ? 'সিরিয়াল ডিসপ্লে' : 'Back'}
              </button>
            </div>
          </div>
        </div>

        {/* Prescription Paper Display */}
        <div 
          className={`dr-preview-body rxv-paper-wrap ${mobilePreviewMode === 'a4' ? 'is-a4-mode' : ''}`} 
          style={{ 
            background: '#f8fafc', 
            padding: '24px 16px 60px', 
            display: 'flex', 
            flexDirection: 'column',
            alignItems: 'center',
            overflow: 'visible',
            height: 'auto',
            maxHeight: 'none'
          }}
        >
          {mobilePreviewMode === 'a4' && (
            <div className="rxv-mob-a4-hint no-print">
              📄 Exact A4 Print Layout Preview
            </div>
          )}
          <div className={`dr-rx-scale-stage ${mobilePreviewMode === 'a4' ? 'is-a4-zoom' : ''}`}>
            <PrescriptionPaper ref={paperRef} prescription={prescription} template={selectedTemplate} hideAll={hideAll} forceA4={mobilePreviewMode === 'a4'} />
          </div>
        </div>
      </div>

      {/* Mobile-Only Fixed Bottom Action Bar */}
      <div className="rxv-mob-bottom-bar no-print">
        <button
          type="button"
          className="rxv-mob-pdf-btn"
          onClick={handleOpenPDF}
          disabled={pdfLoading}
        >
          <Download size={16} />
          <span>{pdfLoading ? 'তৈরি হচ্ছে...' : 'PDF ডাউনলোড'}</span>
        </button>
        <button
          type="button"
          className="rxv-mob-print-btn"
          onClick={handlePrintNow}
        >
          <Printer size={17} />
          <span>Print Now</span>
        </button>
      </div>

      <style>{`
        .rxv-mob-appbar,
        .rxv-mob-mode-bar,
        .rxv-mob-settings-panel,
        .rxv-mob-a4-hint,
        .rxv-mob-bottom-bar {
          display: none;
        }

        @media print {
          .rxv-mob-appbar,
          .rxv-mob-mode-bar,
          .rxv-mob-settings-panel,
          .rxv-mob-a4-hint,
          .rxv-mob-bottom-bar {
            display: none !important;
          }
        }

        @media screen and (max-width: 640px) {
          .rxv-page {
            padding: 8px 8px 86px !important;
            background: #f1f5f9 !important;
            min-height: 100vh !important;
          }
          .admin-content .rxv-page {
            padding: 0 0 82px !important;
            background: transparent !important;
            min-height: auto !important;
          }
          .rxv-page .rxv-header {
            display: none !important;
          }
          .rxv-page .rxv-card {
            background: transparent !important;
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
          }
          .rxv-page .rxv-paper-wrap {
            background: transparent !important;
            padding: 0 !important;
          }

          /* 1. Slim Sticky Mobile App Top Bar */
          .rxv-mob-appbar {
            display: flex !important;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 14px;
            padding: 7px 9px;
            margin-bottom: 8px;
            box-shadow: 0 2px 10px rgba(15, 23, 42, 0.05);
            position: sticky;
            top: 4px;
            z-index: 45;
          }
          .rxv-mob-icon-btn {
            position: relative;
            width: 36px;
            height: 36px;
            border-radius: 10px;
            border: 1px solid #e2e8f0;
            background: #f8fafc;
            color: #334155;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            text-decoration: none;
            cursor: pointer;
            flex-shrink: 0;
            transition: all 0.15s ease;
          }
          .rxv-mob-icon-btn.is-edit {
            background: #eff6ff;
            border-color: #bfdbfe;
            color: #2563eb;
          }
          .rxv-mob-icon-btn.is-settings {
            background: #ecfdf5;
            border-color: #a7f3d0;
            color: #059669;
          }
          .rxv-mob-icon-btn.is-settings.is-open {
            background: #059669;
            border-color: #059669;
            color: #ffffff;
          }
          .rxv-mob-dot {
            position: absolute;
            top: 5px;
            right: 5px;
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: #f59e0b;
            border: 1.5px solid #ffffff;
          }
          .rxv-mob-appbar-center {
            flex: 1 1 auto;
            min-width: 0;
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
            padding: 0 2px;
          }
          .rxv-mob-appbar-title {
            font-size: 14px;
            font-weight: 800;
            color: #0f172a;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 100%;
            line-height: 1.25;
          }
          .rxv-mob-appbar-meta {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            margin-top: 2px;
            max-width: 100%;
          }
          .rxv-mob-code {
            font-size: 10.5px;
            font-weight: 700;
            color: #64748b;
            letter-spacing: 0.02em;
          }
          .rxv-mob-status {
            font-size: 10px;
            font-weight: 800;
            padding: 1px 6px;
            border-radius: 999px;
            line-height: 1.4;
          }
          .rxv-mob-status.is-finalized {
            background: #ecfdf5;
            color: #059669;
            border: 1px solid #a7f3d0;
          }
          .rxv-mob-status.is-draft {
            background: #eff6ff;
            color: #2563eb;
            border: 1px solid #bfdbfe;
          }
          .rxv-mob-appbar-right {
            display: flex;
            align-items: center;
            gap: 6px;
            flex-shrink: 0;
          }

          /* 2. Compact View Mode Switch Strip */
          .rxv-mob-mode-bar {
            display: flex !important;
            align-items: center;
            gap: 8px;
            margin-bottom: 10px;
          }
          .rxv-mob-segmented {
            flex: 1 1 auto;
            min-width: 0;
          }
          .rxv-mob-tpl-chip {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            height: 34px;
            padding: 0 10px;
            border-radius: 9px;
            border: 1px solid #cbd5e1;
            background: #ffffff;
            color: #334155;
            font-size: 11px;
            font-weight: 700;
            white-space: nowrap;
            flex-shrink: 0;
            cursor: pointer;
            box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
          }
          .rxv-mob-tpl-chip.active {
            background: #ecfdf5;
            border-color: #6ee7b7;
            color: #047857;
          }

          /* 3. Collapsible Print Settings Panel */
          .rxv-mob-settings-panel {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
            background: #ffffff;
            border: 1.5px solid #dbeafe;
            border-radius: 14px;
            padding: 12px;
            margin-bottom: 10px;
            box-shadow: 0 8px 24px rgba(15, 23, 42, 0.08);
          }
          .rxv-mob-settings-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            font-size: 12px;
            font-weight: 800;
            color: #0f172a;
          }
          .rxv-mob-settings-head button {
            width: 26px;
            height: 26px;
            border-radius: 8px;
            border: 1px solid #e2e8f0;
            background: #f8fafc;
            color: #64748b;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
          }
          .rxv-mob-tpl-grid {
            display: flex;
            flex-direction: column;
            gap: 6px;
          }
          .rxv-mob-tpl-item {
            width: 100%;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 9px 11px;
            border-radius: 10px;
            border: 1px solid #e2e8f0;
            background: #f8fafc;
            color: #334155;
            font-size: 12px;
            font-weight: 600;
            text-align: left;
            cursor: pointer;
            transition: all 0.14s ease;
          }
          .rxv-mob-tpl-item.active {
            background: #eff6ff;
            border-color: #93c5fd;
            color: #1d4ed8;
            font-weight: 700;
          }
          .rxv-mob-tpl-name {
            flex: 1 1 auto;
            min-width: 0;
            line-height: 1.3;
          }
          .rxv-mob-tpl-check {
            flex-shrink: 0;
            color: #2563eb;
          }
          .rxv-mob-pad-switch {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            padding: 10px 11px;
            border-radius: 10px;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            cursor: pointer;
            user-select: none;
          }
          .rxv-mob-pad-switch input {
            display: none;
          }
          .rxv-mob-pad-text {
            display: flex;
            flex-direction: column;
            gap: 2px;
            min-width: 0;
          }
          .rxv-mob-pad-title {
            font-size: 12px;
            font-weight: 700;
            color: #0f172a;
          }
          .rxv-mob-pad-sub {
            font-size: 10.5px;
            font-weight: 500;
            color: #64748b;
          }
          .rxv-mob-toggle-track {
            width: 40px;
            height: 22px;
            border-radius: 999px;
            background: #cbd5e1;
            padding: 2px;
            display: inline-flex;
            align-items: center;
            transition: background 0.18s ease;
            flex-shrink: 0;
          }
          .rxv-mob-toggle-track.on {
            background: #00A88C;
          }
          .rxv-mob-toggle-thumb {
            width: 18px;
            height: 18px;
            border-radius: 50%;
            background: #ffffff;
            box-shadow: 0 1px 3px rgba(15, 23, 42, 0.25);
            transition: transform 0.18s ease;
          }
          .rxv-mob-toggle-track.on .rxv-mob-toggle-thumb {
            transform: translateX(18px);
          }

          /* 4. A4 Mode Hint */
          .rxv-mob-a4-hint {
            display: inline-flex !important;
            align-items: center;
            justify-content: center;
            font-size: 11px;
            font-weight: 700;
            color: #475569;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 999px;
            padding: 3px 12px;
            margin-bottom: 8px;
            box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
          }

          /* 5. Fixed 1-Row Mobile Bottom Action Bar */
          .rxv-mob-bottom-bar {
            display: flex !important;
            align-items: center;
            gap: 9px;
            position: fixed;
            left: 0;
            right: 0;
            bottom: 0;
            z-index: 900;
            background: rgba(255, 255, 255, 0.96);
            backdrop-filter: blur(8px);
            border-top: 1px solid #e2e8f0;
            padding: 9px 12px calc(9px + env(safe-area-inset-bottom, 0px));
            box-shadow: 0 -4px 18px rgba(15, 23, 42, 0.08);
          }
          .rxv-mob-pdf-btn {
            flex: 0.95 1 0;
            height: 43px;
            border-radius: 11px;
            border: 1.5px solid #99f6e4;
            background: #f0fdfa;
            color: #0f766e;
            font-size: 13px;
            font-weight: 800;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            cursor: pointer;
            white-space: nowrap;
          }
          .rxv-mob-pdf-btn:disabled {
            opacity: 0.65;
            cursor: wait;
          }
          .rxv-mob-print-btn {
            flex: 1.25 1 0;
            height: 43px;
            border-radius: 11px;
            border: none;
            background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
            color: #ffffff;
            font-size: 13.5px;
            font-weight: 800;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 7px;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
            white-space: nowrap;
          }
        }
      `}</style>
    </div>
  )
}
