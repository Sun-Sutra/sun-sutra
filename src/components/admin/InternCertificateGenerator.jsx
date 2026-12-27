import { useState, useEffect, useRef, useMemo } from 'react'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import {
  Download,
  Image as ImageIcon,
  Upload,
  Trash2,
  RotateCcw,
  RefreshCw,
  Check,
  Loader2,
  PenTool,
  FolderOpen,
  Sparkles,
  FileCheck2,
  AlertCircle,
  Search,
  FileSpreadsheet,
  ArrowUpRight,
} from 'lucide-react'
import CertificateTemplate from './CertificateTemplate'
import {
  LEADERSHIP_PRESETS,
  PRONOUN_SETS,
  STORAGE_KEYS,
  getBundledSignatures,
  findMatchingSignature,
  cleanSignatureBackground,
  readUploadedSignatureFile,
  formatSignatureLabel,
  generateCertificateId,
  getTodayInputDate,
  buildDefaultEvaluation,
  formatOrdinalDate,
  formatNumericDate,
} from './signatureUtils'

const LOCAL_SAVED_CERTS_KEY = 'sunsutra_generated_certificates_fallback_v1'
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'

function loadStoredUploadedSignatures() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.uploadedSignatures)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function loadSignatoryPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.signatoryPrefs)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function loadFallbackCertificates() {
  try {
    const raw = localStorage.getItem(LOCAL_SAVED_CERTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveFallbackCertificates(records) {
  try {
    localStorage.setItem(LOCAL_SAVED_CERTS_KEY, JSON.stringify(records))
  } catch {
    // Ignore storage quota issues
  }
}

const PORTRAIT_WIDTH = 794
const PORTRAIT_HEIGHT = 1122

export default function InternCertificateGenerator({ showToast, showConfirm, currentUserEmail }) {
  const bundledSignatures = useMemo(() => getBundledSignatures(), [])
  const [uploadedSignatures, setUploadedSignatures] = useState(() => loadStoredUploadedSignatures())

  const allSignatures = useMemo(
    () => [...bundledSignatures, ...uploadedSignatures],
    [bundledSignatures, uploadedSignatures]
  )

  const initialPrefs = useMemo(() => loadSignatoryPrefs(), [])
  const todayDate = useMemo(() => getTodayInputDate(), [])

  // Intern details
  const [internName, setInternName] = useState('')
  const [internRole, setInternRole] = useState('')
  const [institution, setInstitution] = useState('')
  const [projectTitle, setProjectTitle] = useState('')
  const [pronounKey, setPronounKey] = useState('they')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [evaluationText, setEvaluationText] = useState(() => buildDefaultEvaluation('they'))
  const [evaluationEdited, setEvaluationEdited] = useState(false)

  // Signatory details (persisted for batch certificate generation)
  const [signerName, setSignerName] = useState(() => initialPrefs?.signerName ?? 'Aryan Dhangar')
  const [signerRole, setSignerRole] = useState(() => initialPrefs?.signerRole ?? 'Founder')
  const [selectedSignatureId, setSelectedSignatureId] = useState(() => {
    if (initialPrefs?.selectedSignatureId) return initialPrefs.selectedSignatureId
    return bundledSignatures[0]?.id || 'none'
  })
  const [removeWhiteBg, setRemoveWhiteBg] = useState(() => initialPrefs?.removeWhiteBg ?? true)

  // Letterhead metadata
  const [issueDate, setIssueDate] = useState(todayDate)
  const [certificateId, setCertificateId] = useState(() => generateCertificateId(todayDate))
  const [documentHeading, setDocumentHeading] = useState('TO WHOM IT MAY CONCERN')
  const [showWatermark, setShowWatermark] = useState(true)

  // Saved certificate records ("Generated PDFs")
  const [savedCertificates, setSavedCertificates] = useState([])
  const [loadingSaved, setLoadingSaved] = useState(true)
  const [savedSearch, setSavedSearch] = useState('')
  const [redownloadingId, setRedownloadingId] = useState(null)
  const [exportOverrideProps, setExportOverrideProps] = useState(null)

  // UI & export states
  const [cleanedCache, setCleanedCache] = useState({ source: '', result: '' })
  const [errors, setErrors] = useState({})
  const [exportingType, setExportingType] = useState(null) // 'pdf' | 'png' | null
  const [isDraggingOver, setIsDraggingOver] = useState(false)
  const [previewScale, setPreviewScale] = useState(0.72)

  const topStudioRef = useRef(null)
  const generatedSectionRef = useRef(null)
  const previewStageRef = useRef(null)
  const exportNodeRef = useRef(null)
  const fileInputRef = useRef(null)

  const effectiveEvaluationCopy = evaluationEdited
    ? evaluationText
    : buildDefaultEvaluation(pronounKey)

  // Load saved certificate records from backend API (with localStorage fallback)
  useEffect(() => {
    let active = true
    fetch(`${BACKEND_URL}/api/certificates`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return
        if (ok && data.success) {
          const list = data.certificates || []
          setSavedCertificates(list)
          saveFallbackCertificates(list)
        } else {
          setSavedCertificates(loadFallbackCertificates())
        }
      })
      .catch(() => {
        if (active) setSavedCertificates(loadFallbackCertificates())
      })
      .finally(() => {
        if (active) setLoadingSaved(false)
      })
    return () => {
      active = false
    }
  }, [])

  // Persist signatory defaults cleanly in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.signatoryPrefs,
        JSON.stringify({
          signerName,
          signerRole,
          selectedSignatureId,
          removeWhiteBg,
        })
      )
    } catch {
      // Ignore storage quota issues
    }
  }, [signerName, signerRole, selectedSignatureId, removeWhiteBg])

  // Fall back safely if a previously chosen signature was deleted
  const activeSignature = useMemo(
    () => allSignatures.find((s) => s.id === selectedSignatureId) || null,
    [allSignatures, selectedSignatureId]
  )

  const effectiveSignatureId =
    selectedSignatureId === 'none' || activeSignature
      ? selectedSignatureId
      : allSignatures[0]?.id || 'none'

  const effectiveSignature =
    effectiveSignatureId === 'none'
      ? null
      : allSignatures.find((s) => s.id === effectiveSignatureId) || null

  // Process signature background transparency asynchronously when selected image or toggle changes
  useEffect(() => {
    let cancelled = false
    const src = effectiveSignature?.url
    if (!src || !removeWhiteBg) return undefined

    cleanSignatureBackground(src).then((cleanUrl) => {
      if (!cancelled) {
        setCleanedCache({ source: src, result: cleanUrl || src })
      }
    })

    return () => {
      cancelled = true
    }
  }, [effectiveSignature?.url, removeWhiteBg])

  const processedSignatureUrl = !effectiveSignature?.url
    ? ''
    : !removeWhiteBg
      ? effectiveSignature.url
      : cleanedCache.source === effectiveSignature.url
        ? cleanedCache.result
        : effectiveSignature.url

  // Responsive WYSIWYG scaling for the vertical 794x1122 A4 portrait canvas
  useEffect(() => {
    const el = previewStageRef.current
    if (!el) return undefined

    const updateScale = () => {
      const available = el.clientWidth
      if (!available) return
      const next = Math.min(0.88, Math.max(0.32, available / PORTRAIT_WIDTH))
      setPreviewScale(next)
    }

    updateScale()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateScale)
      return () => window.removeEventListener('resize', updateScale)
    }

    const observer = new ResizeObserver(updateScale)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const clearFieldError = (field) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  const handleApplyLeadershipPreset = (preset) => {
    setSignerName(preset.name)
    setSignerRole(preset.role)
    clearFieldError('signerName')
    clearFieldError('signerRole')

    const matched = findMatchingSignature(allSignatures, preset.name)
    if (matched) {
      setSelectedSignatureId(matched.id)
    }
  }

  const handleUploadSignatureFiles = async (fileList) => {
    const files = Array.from(fileList || [])
    if (!files.length) return

    const newlyAdded = []
    for (const file of files) {
      try {
        const dataUrl = await readUploadedSignatureFile(file)
        const id = `uploaded:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
        newlyAdded.push({
          id,
          label: formatSignatureLabel(file.name),
          url: dataUrl,
          source: 'uploaded',
          fileName: file.name,
        })
      } catch (err) {
        showToast && showToast(err.message || 'Could not load signature image', 'error')
      }
    }

    if (!newlyAdded.length) return

    const updated = [...uploadedSignatures, ...newlyAdded]
    try {
      localStorage.setItem(STORAGE_KEYS.uploadedSignatures, JSON.stringify(updated))
      setUploadedSignatures(updated)
      setSelectedSignatureId(newlyAdded[newlyAdded.length - 1].id)
      showToast &&
        showToast(
          newlyAdded.length === 1
            ? `Signature "${newlyAdded[0].label}" added to selector`
            : `${newlyAdded.length} signatures added to selector`,
          'success'
        )
    } catch {
      setUploadedSignatures(updated)
      setSelectedSignatureId(newlyAdded[newlyAdded.length - 1].id)
      showToast && showToast('Added for this session (browser storage quota reached).', 'success')
    }
  }

  const handleDeleteUploadedSignature = (e, sig) => {
    e.stopPropagation()
    const remaining = uploadedSignatures.filter((item) => item.id !== sig.id)
    setUploadedSignatures(remaining)
    try {
      localStorage.setItem(STORAGE_KEYS.uploadedSignatures, JSON.stringify(remaining))
    } catch {
      // Ignore storage cleanup error
    }
    if (selectedSignatureId === sig.id) {
      setSelectedSignatureId(bundledSignatures[0]?.id || remaining[0]?.id || 'none')
    }
    showToast && showToast(`Removed signature "${sig.label}"`, 'success')
  }

  const validateForm = () => {
    const nextErrors = {}
    if (!internName.trim()) nextErrors.internName = 'Intern full name is required'
    if (!internRole.trim()) nextErrors.internRole = 'Internship role is required'
    if (!signerName.trim()) nextErrors.signerName = 'Signatory name is required'
    if (!signerRole.trim()) nextErrors.signerRole = 'Signatory role is required'
    if (startDate && endDate && endDate < startDate) {
      nextErrors.endDate = 'End date cannot be earlier than start date'
    }
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const waitForImagesAndFonts = async (container) => {
    if (document.fonts?.ready) {
      await document.fonts.ready
    }
    const imgs = Array.from(container.querySelectorAll('img'))
    await Promise.all(
      imgs.map(
        (img) =>
          new Promise((resolve) => {
            if (img.complete && img.naturalWidth > 0) {
              resolve()
              return
            }
            const done = () => resolve()
            img.addEventListener('load', done, { once: true })
            img.addEventListener('error', done, { once: true })
          })
      )
    )
    await new Promise((r) => setTimeout(r, 150))
  }

  const saveCertificateMetadata = async (format) => {
    const payload = {
      certificateId: certificateId.trim() || generateCertificateId(issueDate),
      internName: internName.trim(),
      internRole: internRole.trim(),
      institution: institution.trim(),
      projectTitle: projectTitle.trim(),
      pronounKey,
      startDate,
      endDate,
      evaluationCopy: effectiveEvaluationCopy,
      signerName: signerName.trim(),
      signerRole: signerRole.trim(),
      signatureId: effectiveSignatureId,
      signatureLabel: effectiveSignature?.label || (effectiveSignatureId === 'none' ? 'Blank Space' : ''),
      issueDate,
      documentHeading: documentHeading.trim() || 'TO WHOM IT MAY CONCERN',
      showWatermark,
      removeWhiteBg,
      exportFormat: format,
      createdBy: currentUserEmail || '',
    }

    try {
      const res = await fetch(`${BACKEND_URL}/api/certificates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (res.ok && data.success && data.certificate) {
        setSavedCertificates((prev) => {
          const withoutDup = prev.filter((item) => item.id !== data.certificate.id)
          const updated = [data.certificate, ...withoutDup]
          saveFallbackCertificates(updated)
          return updated
        })
        return true
      }
    } catch {
      // Fallback to localStorage if backend server is offline
    }

    const nowIso = new Date().toISOString()
    const fallbackRecord = {
      id: `local_${Date.now()}`,
      ...payload,
      createdAt: nowIso,
      updatedAt: nowIso,
    }
    setSavedCertificates((prev) => {
      const existingIdx = prev.findIndex(
        (r) => r.certificateId.toLowerCase() === payload.certificateId.toLowerCase()
      )
      let updated
      if (existingIdx >= 0) {
        updated = [...prev]
        updated[existingIdx] = { ...updated[existingIdx], ...payload, updatedAt: nowIso }
      } else {
        updated = [fallbackRecord, ...prev]
      }
      saveFallbackCertificates(updated)
      return updated
    })
    return false
  }

  const runCanvasExport = async (format, filenameSlug) => {
    const target = exportNodeRef.current
    if (!target) {
      throw new Error('Certificate canvas is not ready yet.')
    }

    const wrapper = target.parentElement
    const prevStyles = wrapper
      ? {
          left: wrapper.style.left,
          top: wrapper.style.top,
          zIndex: wrapper.style.zIndex,
          opacity: wrapper.style.opacity,
        }
      : null

    try {
      if (wrapper) {
        wrapper.style.left = '0px'
        wrapper.style.top = '0px'
        wrapper.style.zIndex = '-9999'
        wrapper.style.opacity = '1'
      }

      await waitForImagesAndFonts(target)

      const canvas = await html2canvas(target, {
        scale: 3,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#FFFFFF',
        width: PORTRAIT_WIDTH,
        height: PORTRAIT_HEIGHT,
        windowWidth: PORTRAIT_WIDTH,
        windowHeight: PORTRAIT_HEIGHT,
      })

      const safeSlug = (filenameSlug || 'Intern')
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '')

      if (format === 'png') {
        const pngUrl = canvas.toDataURL('image/png')
        const link = document.createElement('a')
        link.href = pngUrl
        link.download = `SunSutra-Intern-Certificate-${safeSlug}.png`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      } else {
        const imgData = canvas.toDataURL('image/png')
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
        pdf.addImage(imgData, 'PNG', 0, 0, 210, 297, undefined, 'FAST')
        pdf.save(`SunSutra-Intern-Certificate-${safeSlug}.pdf`)
      }
    } finally {
      if (wrapper && prevStyles) {
        wrapper.style.left = prevStyles.left
        wrapper.style.top = prevStyles.top
        wrapper.style.zIndex = prevStyles.zIndex
        wrapper.style.opacity = prevStyles.opacity
      }
    }
  }

  const handleExport = async (format) => {
    if (exportingType || redownloadingId) return
    if (!validateForm()) {
      showToast && showToast('Please check the highlighted intern and signatory fields.', 'error')
      return
    }

    setExportingType(format)
    try {
      await runCanvasExport(format, internName.trim())
      await saveCertificateMetadata(format)
      showToast &&
        showToast(
          `${format.toUpperCase()} exported & saved to Generated PDFs for ${internName.trim()}`,
          'success'
        )
    } catch (err) {
      console.error('Certificate export error:', err)
      showToast && showToast(`Export failed: ${err.message || 'Unknown error'}`, 'error')
    } finally {
      setExportingType(null)
    }
  }

  const resolveSignatureForRecord = async (record) => {
    if (!record || record.signatureId === 'none') return ''
    const matched =
      allSignatures.find((s) => s.id === record.signatureId) ||
      findMatchingSignature(allSignatures, record.signatureLabel || record.signerName)

    if (!matched?.url) return ''
    if (record.removeWhiteBg === false) return matched.url
    return (await cleanSignatureBackground(matched.url)) || matched.url
  }

  const handleLoadSavedRecord = (record) => {
    setInternName(record.internName || '')
    setInternRole(record.internRole || '')
    setInstitution(record.institution || '')
    setProjectTitle(record.projectTitle || '')
    const nextPronoun = PRONOUN_SETS[record.pronounKey] ? record.pronounKey : 'they'
    setPronounKey(nextPronoun)
    setStartDate(record.startDate || '')
    setEndDate(record.endDate || '')

    if (record.evaluationCopy) {
      const defaultForPronoun = buildDefaultEvaluation(nextPronoun)
      setEvaluationText(record.evaluationCopy)
      setEvaluationEdited(record.evaluationCopy !== defaultForPronoun)
    } else {
      setEvaluationEdited(false)
      setEvaluationText(buildDefaultEvaluation(nextPronoun))
    }

    setSignerName(record.signerName || '')
    setSignerRole(record.signerRole || '')
    setIssueDate(record.issueDate || todayDate)
    setCertificateId(record.certificateId || generateCertificateId(todayDate))
    setDocumentHeading(record.documentHeading || 'TO WHOM IT MAY CONCERN')
    setShowWatermark(record.showWatermark !== false)
    setRemoveWhiteBg(record.removeWhiteBg !== false)

    if (record.signatureId === 'none') {
      setSelectedSignatureId('none')
    } else {
      const matched =
        allSignatures.find((s) => s.id === record.signatureId) ||
        findMatchingSignature(allSignatures, record.signatureLabel || record.signerName)
      setSelectedSignatureId(matched?.id || 'none')
    }

    setErrors({})
    topStudioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    showToast && showToast(`Loaded certificate data for ${record.internName}`, 'success')
  }

  const handleRedownloadFromRecord = async (record, format = 'pdf') => {
    if (exportingType || redownloadingId) return
    setRedownloadingId(record.id)
    try {
      const sigUrl = await resolveSignatureForRecord(record)
      setExportOverrideProps({
        internName: record.internName,
        internRole: record.internRole,
        institution: record.institution,
        projectTitle: record.projectTitle,
        pronounKey: record.pronounKey || 'they',
        startDate: record.startDate,
        endDate: record.endDate,
        evaluationCopy: record.evaluationCopy || buildDefaultEvaluation(record.pronounKey || 'they'),
        signerName: record.signerName,
        signerRole: record.signerRole,
        signatureUrl: sigUrl,
        issueDate: record.issueDate,
        certificateId: record.certificateId,
        documentHeading: record.documentHeading || 'TO WHOM IT MAY CONCERN',
        showWatermark: record.showWatermark !== false,
      })

      // Allow React two animation frames to mount the override props onto the offscreen export template
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      )

      await runCanvasExport(format, record.internName)
      showToast &&
        showToast(
          `Re-generated ${format.toUpperCase()} for ${record.internName}`,
          'success'
        )
    } catch (err) {
      console.error('Re-export failed:', err)
      showToast && showToast(`Could not re-export certificate: ${err.message}`, 'error')
    } finally {
      setExportOverrideProps(null)
      setRedownloadingId(null)
    }
  }

  const handleDeleteSavedRecord = (record) => {
    const performDelete = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/certificates/${encodeURIComponent(record.id)}`, {
          method: 'DELETE',
        })
        if (res.ok) {
          setSavedCertificates((prev) => {
            const next = prev.filter((item) => item.id !== record.id)
            saveFallbackCertificates(next)
            return next
          })
          showToast && showToast(`Removed saved record for ${record.internName}`, 'success')
          return
        }
      } catch {
        // Fallback delete locally
      }

      setSavedCertificates((prev) => {
        const next = prev.filter((item) => item.id !== record.id)
        saveFallbackCertificates(next)
        return next
      })
      showToast && showToast(`Removed saved record for ${record.internName}`, 'success')
    }

    if (showConfirm) {
      showConfirm(
        'Delete Saved Certificate Data?',
        `Remove the saved certificate record for "${record.internName}" (${record.certificateId}) from Generated PDFs?`,
        performDelete,
        'Delete Record'
      )
    } else {
      performDelete()
    }
  }

  const handleResetInternFields = () => {
    setInternName('')
    setInternRole('')
    setInstitution('')
    setProjectTitle('')
    setStartDate('')
    setEndDate('')
    setEvaluationEdited(false)
    setEvaluationText(buildDefaultEvaluation(pronounKey))
    setCertificateId(generateCertificateId(issueDate))
    setErrors({})
    showToast && showToast('Cleared intern fields for next certificate', 'success')
  }

  const filteredSavedRecords = useMemo(() => {
    if (!savedSearch.trim()) return savedCertificates
    const q = savedSearch.toLowerCase()
    return savedCertificates.filter(
      (r) =>
        (r.internName || '').toLowerCase().includes(q) ||
        (r.internRole || '').toLowerCase().includes(q) ||
        (r.institution || '').toLowerCase().includes(q) ||
        (r.certificateId || '').toLowerCase().includes(q) ||
        (r.signerName || '').toLowerCase().includes(q)
    )
  }, [savedCertificates, savedSearch])

  const certProps = {
    internName,
    internRole,
    institution,
    projectTitle,
    pronounKey,
    startDate,
    endDate,
    evaluationCopy: effectiveEvaluationCopy,
    signerName,
    signerRole,
    signatureUrl: effectiveSignatureId === 'none' ? '' : processedSignatureUrl,
    issueDate,
    certificateId,
    documentHeading,
    showWatermark,
  }

  const offscreenExportProps = exportOverrideProps || certProps

  return (
    <div ref={topStudioRef} className="cert-studio">
      {/* Studio Top Bar */}
      <div className="cert-studio-header">
        <div>
          <div className="cert-studio-kicker">Credential Studio</div>
          <h3 className="cert-studio-title">Intern Certificate Generator</h3>
          <p className="cert-studio-subtitle">
            Compose, preview, and export vertical A4 Sun Sutra internship certificates with signatory name, role, and signature image.
          </p>
        </div>

        <div className="cert-header-actions">
          <button
            type="button"
            onClick={() =>
              generatedSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            className="cert-ghost-btn"
          >
            <FileSpreadsheet size={15} />
            Generated PDFs ({savedCertificates.length})
          </button>

          <button
            type="button"
            onClick={handleResetInternFields}
            className="cert-ghost-btn"
            title="Clear recipient details while keeping signatory selection"
          >
            <RotateCcw size={15} />
            New Intern
          </button>
        </div>
      </div>

      {/* Split Editorial Workbench */}
      <div className="cert-workbench">
        {/* Left: Form Rail */}
        <div className="cert-form-rail">
          {/* 1. Intern Details */}
          <section className="cert-section">
            <div className="cert-section-head">
              <span className="cert-step-num">01</span>
              <div>
                <h4 className="cert-section-title">Intern Details</h4>
                <p className="cert-section-desc">Recipient identity, role, and internship dates</p>
              </div>
            </div>

            <div className="cert-field-group">
              <div className="cert-field">
                <label htmlFor="cert-intern-name" className="cert-label">
                  Intern Full Name <span className="cert-req">*</span>
                </label>
                <input
                  id="cert-intern-name"
                  type="text"
                  value={internName}
                  onChange={(e) => {
                    setInternName(e.target.value)
                    clearFieldError('internName')
                  }}
                  placeholder="e.g. Aarav Mehta"
                  className={`cert-input ${errors.internName ? 'is-error' : ''}`}
                />
                {errors.internName && (
                  <span className="cert-error-msg">
                    <AlertCircle size={12} /> {errors.internName}
                  </span>
                )}
              </div>

              <div className="cert-field">
                <label htmlFor="cert-intern-role" className="cert-label">
                  Internship Role <span className="cert-req">*</span>
                </label>
                <input
                  id="cert-intern-role"
                  type="text"
                  value={internRole}
                  onChange={(e) => {
                    setInternRole(e.target.value)
                    clearFieldError('internRole')
                  }}
                  placeholder="e.g. Renewable Energy Analyst Intern"
                  className={`cert-input ${errors.internRole ? 'is-error' : ''}`}
                />
                {errors.internRole && (
                  <span className="cert-error-msg">
                    <AlertCircle size={12} /> {errors.internRole}
                  </span>
                )}
              </div>

              <div className="cert-field">
                <label htmlFor="cert-institution" className="cert-label">
                  Institution / University <span className="cert-opt">(optional)</span>
                </label>
                <input
                  id="cert-institution"
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="e.g. National Institute of Technology"
                  className="cert-input"
                />
              </div>

              <div className="cert-field">
                <span className="cert-label">Pronouns</span>
                <div className="cert-segmented is-full" role="group" aria-label="Certificate pronouns">
                  {Object.entries(PRONOUN_SETS).map(([key, item]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPronounKey(key)}
                      className={`cert-seg-btn ${pronounKey === key ? 'is-active' : ''}`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="cert-field">
                <label htmlFor="cert-project-title" className="cert-label">
                  Project / Focus Area <span className="cert-opt">(optional)</span>
                </label>
                <input
                  id="cert-project-title"
                  type="text"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  placeholder="e.g. Open-Access Solar Tariff Modeling"
                  className="cert-input"
                />
              </div>

              <div className="cert-field">
                <span className="cert-label">Internship Dates</span>
                <div className="cert-two-col">
                  <div>
                    <label htmlFor="cert-start-date" className="cert-sublabel">
                      From Date
                    </label>
                    <input
                      id="cert-start-date"
                      type="date"
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value)
                        clearFieldError('endDate')
                      }}
                      className="cert-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="cert-end-date" className="cert-sublabel">
                      To Date
                    </label>
                    <input
                      id="cert-end-date"
                      type="date"
                      value={endDate}
                      min={startDate || undefined}
                      onChange={(e) => {
                        setEndDate(e.target.value)
                        clearFieldError('endDate')
                      }}
                      className={`cert-input ${errors.endDate ? 'is-error' : ''}`}
                    />
                  </div>
                </div>
                {errors.endDate && (
                  <span className="cert-error-msg">
                    <AlertCircle size={12} /> {errors.endDate}
                  </span>
                )}
              </div>

              <div className="cert-field">
                <div className="cert-label-row">
                  <label htmlFor="cert-evaluation" className="cert-label">
                    Performance &amp; Closing Copy
                  </label>
                  {evaluationEdited && (
                    <button
                      type="button"
                      onClick={() => {
                        setEvaluationEdited(false)
                        setEvaluationText(buildDefaultEvaluation(pronounKey))
                      }}
                      className="cert-inline-action"
                    >
                      Reset wording
                    </button>
                  )}
                </div>
                <textarea
                  id="cert-evaluation"
                  rows={5}
                  value={effectiveEvaluationCopy}
                  onChange={(e) => {
                    setEvaluationEdited(true)
                    setEvaluationText(e.target.value)
                  }}
                  placeholder="Evaluation remarks..."
                  className="cert-textarea"
                />
              </div>
            </div>
          </section>

          {/* 2. Signatory & Signature Selector */}
          <section className="cert-section">
            <div className="cert-section-head">
              <span className="cert-step-num">02</span>
              <div>
                <h4 className="cert-section-title">Signatory &amp; Signature</h4>
                <p className="cert-section-desc">Authorized signer name, role, and signature image</p>
              </div>
            </div>

            <div className="cert-field-group">
              <div className="cert-field">
                <span className="cert-label">Leadership Quick-Fill</span>
                <div className="cert-chip-row">
                  {LEADERSHIP_PRESETS.map((preset) => {
                    const isActive =
                      signerName.trim().toLowerCase() === preset.name.toLowerCase() &&
                      signerRole.trim().toLowerCase() === preset.role.toLowerCase()
                    return (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => handleApplyLeadershipPreset(preset)}
                        className={`cert-chip ${isActive ? 'is-active' : ''}`}
                      >
                        {preset.name} · {preset.role}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="cert-two-col">
                <div className="cert-field">
                  <label htmlFor="cert-signer-name" className="cert-label">
                    Signing Person Name <span className="cert-req">*</span>
                  </label>
                  <input
                    id="cert-signer-name"
                    type="text"
                    value={signerName}
                    onChange={(e) => {
                      setSignerName(e.target.value)
                      clearFieldError('signerName')
                    }}
                    placeholder="e.g. Aryan Dhangar"
                    className={`cert-input ${errors.signerName ? 'is-error' : ''}`}
                  />
                  {errors.signerName && (
                    <span className="cert-error-msg">
                      <AlertCircle size={12} /> {errors.signerName}
                    </span>
                  )}
                </div>

                <div className="cert-field">
                  <label htmlFor="cert-signer-role" className="cert-label">
                    Signing Person Role <span className="cert-req">*</span>
                  </label>
                  <input
                    id="cert-signer-role"
                    type="text"
                    value={signerRole}
                    onChange={(e) => {
                      setSignerRole(e.target.value)
                      clearFieldError('signerRole')
                    }}
                    placeholder="e.g. Founder"
                    className={`cert-input ${errors.signerRole ? 'is-error' : ''}`}
                  />
                  {errors.signerRole && (
                    <span className="cert-error-msg">
                      <AlertCircle size={12} /> {errors.signerRole}
                    </span>
                  )}
                </div>
              </div>

              {/* Signature Image Selector */}
              <div className="cert-field">
                <div className="cert-label-row">
                  <span className="cert-label">Signature Selector</span>
                  <label className="cert-toggle-label">
                    <input
                      type="checkbox"
                      checked={removeWhiteBg}
                      onChange={(e) => setRemoveWhiteBg(e.target.checked)}
                    />
                    <Sparkles size={12} />
                    <span>Clean white background</span>
                  </label>
                </div>

                <div
                  className={`cert-sign-grid ${isDraggingOver ? 'is-dragging' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setIsDraggingOver(true)
                  }}
                  onDragLeave={() => setIsDraggingOver(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setIsDraggingOver(false)
                    handleUploadSignatureFiles(e.dataTransfer.files)
                  }}
                >
                  {/* Blank / Wet Sign Tile */}
                  <button
                    type="button"
                    onClick={() => setSelectedSignatureId('none')}
                    className={`cert-sign-tile ${effectiveSignatureId === 'none' ? 'is-selected' : ''}`}
                  >
                    <div className="cert-sign-thumb is-blank">
                      <PenTool size={18} />
                    </div>
                    <div className="cert-sign-meta">
                      <span className="cert-sign-name">Blank Space</span>
                      <span className="cert-sign-source">Manual sign</span>
                    </div>
                    {effectiveSignatureId === 'none' && (
                      <span className="cert-sign-check" aria-hidden="true">
                        <Check size={12} />
                      </span>
                    )}
                  </button>

                  {/* Bundled Folder & Uploaded Signatures */}
                  {allSignatures.map((sig) => {
                    const isSelected = effectiveSignatureId === sig.id
                    return (
                      <div
                        key={sig.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedSignatureId(sig.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            setSelectedSignatureId(sig.id)
                          }
                        }}
                        className={`cert-sign-tile ${isSelected ? 'is-selected' : ''}`}
                        aria-pressed={isSelected}
                      >
                        <div className="cert-sign-thumb">
                          <img src={sig.url} alt={sig.label} />
                        </div>
                        <div className="cert-sign-meta">
                          <span className="cert-sign-name" title={sig.label}>
                            {sig.label}
                          </span>
                          <span className="cert-sign-source">
                            {sig.source === 'folder' ? 'Assets folder' : 'Uploaded'}
                          </span>
                        </div>

                        {isSelected && (
                          <span className="cert-sign-check" aria-hidden="true">
                            <Check size={12} />
                          </span>
                        )}

                        {sig.source === 'uploaded' && (
                          <button
                            type="button"
                            onClick={(e) => handleDeleteUploadedSignature(e, sig)}
                            className="cert-sign-remove"
                            title={`Remove ${sig.label}`}
                            aria-label={`Remove signature ${sig.label}`}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    )
                  })}

                  {/* Upload Signature Tile */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="cert-sign-tile cert-sign-upload"
                  >
                    <div className="cert-sign-thumb is-upload">
                      <Upload size={18} />
                    </div>
                    <div className="cert-sign-meta">
                      <span className="cert-sign-name">Add Signature</span>
                      <span className="cert-sign-source">PNG, JPG, SVG</span>
                    </div>
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  multiple
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    handleUploadSignatureFiles(e.target.files)
                    e.target.value = ''
                  }}
                />

                <div className="cert-folder-hint">
                  <FolderOpen size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>
                    Drop signature images into <code>frontend/src/assets/signatures/</code> to auto-load them here, or drag &amp; drop files directly onto the selector above.
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Letterhead Metadata */}
          <section className="cert-section is-last">
            <div className="cert-section-head">
              <span className="cert-step-num">03</span>
              <div>
                <h4 className="cert-section-title">Letterhead Details</h4>
                <p className="cert-section-desc">Reference number, issue date, and heading</p>
              </div>
            </div>

            <div className="cert-field-group">
              <div className="cert-two-col">
                <div className="cert-field">
                  <label htmlFor="cert-issue-date" className="cert-label">
                    Date
                  </label>
                  <input
                    id="cert-issue-date"
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="cert-input"
                  />
                </div>

                <div className="cert-field">
                  <div className="cert-label-row">
                    <label htmlFor="cert-id" className="cert-label">
                      Reference No.
                    </label>
                    <button
                      type="button"
                      onClick={() => setCertificateId(generateCertificateId(issueDate))}
                      className="cert-inline-action"
                      title="Generate new reference number"
                    >
                      <RefreshCw size={11} /> New Ref
                    </button>
                  </div>
                  <input
                    id="cert-id"
                    type="text"
                    value={certificateId}
                    onChange={(e) => setCertificateId(e.target.value)}
                    className="cert-input cert-mono"
                  />
                </div>
              </div>

              <div className="cert-field">
                <div className="cert-label-row">
                  <label htmlFor="cert-heading" className="cert-label">
                    Document Heading
                  </label>
                  <label className="cert-toggle-label">
                    <input
                      type="checkbox"
                      checked={showWatermark}
                      onChange={(e) => setShowWatermark(e.target.checked)}
                    />
                    <span>Sun Sutra watermark</span>
                  </label>
                </div>
                <input
                  id="cert-heading"
                  type="text"
                  value={documentHeading}
                  onChange={(e) => setDocumentHeading(e.target.value)}
                  placeholder="TO WHOM IT MAY CONCERN"
                  className="cert-input"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right: Sticky Live Preview Stage */}
        <div className="cert-preview-column">
          <div className="cert-preview-toolbar">
            <div className="cert-preview-status">
              <FileCheck2 size={16} />
              <span>A4 Portrait Preview · 210 × 297 mm</span>
              <span className="cert-scale-readout">{Math.round(previewScale * 100)}%</span>
            </div>

            <div className="cert-export-actions">
              <button
                type="button"
                onClick={() => handleExport('png')}
                disabled={Boolean(exportingType || redownloadingId)}
                className="cert-secondary-btn"
              >
                {exportingType === 'png' ? (
                  <>
                    <Loader2 size={15} className="cert-spin" /> Exporting PNG…
                  </>
                ) : (
                  <>
                    <ImageIcon size={15} /> Download PNG
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleExport('pdf')}
                disabled={Boolean(exportingType || redownloadingId)}
                className="cert-primary-btn"
              >
                {exportingType === 'pdf' ? (
                  <>
                    <Loader2 size={15} className="cert-spin" /> Generating PDF…
                  </>
                ) : (
                  <>
                    <Download size={15} /> Download PDF
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="cert-mat">
            <div ref={previewStageRef} className="cert-stage-measure">
              <div
                className="cert-paper-frame"
                style={{
                  width: `${Math.round(PORTRAIT_WIDTH * previewScale)}px`,
                  height: `${Math.round(PORTRAIT_HEIGHT * previewScale)}px`,
                }}
              >
                <div
                  style={{
                    width: `${PORTRAIT_WIDTH}px`,
                    height: `${PORTRAIT_HEIGHT}px`,
                    transform: `scale(${previewScale})`,
                    transformOrigin: 'top left',
                  }}
                >
                  <CertificateTemplate {...certProps} />
                </div>
              </div>
            </div>
          </div>

          <div className="cert-preview-caption">
            <span>Rendered at 3× print scale (2382 × 3366 px) · Exports auto-save metadata to Generated PDFs.</span>
            {allSignatures.length === 0 && effectiveSignatureId === 'none' && (
              <span>No signature image selected yet — ready for manual wet ink or add an image on the left.</span>
            )}
          </div>
        </div>
      </div>

      {/* ─── Generated PDFs (Lightweight Saved Certificate Records) ─── */}
      <section ref={generatedSectionRef} id="generated-pdfs" className="cert-saved-section">
        <div className="cert-saved-header">
          <div>
            <h4 className="cert-saved-title">
              Generated PDFs ({savedCertificates.length})
            </h4>
            <p className="cert-saved-subtitle">
              Stores lightweight certificate data (no heavy PDF binaries). Re-open any entry in the editor or re-generate its PDF on demand.
            </p>
          </div>

          <div className="cert-saved-search">
            <Search size={15} className="cert-saved-search-icon" />
            <input
              type="text"
              value={savedSearch}
              onChange={(e) => setSavedSearch(e.target.value)}
              placeholder="Search by intern, role, ref no., or signer..."
              className="cert-input cert-saved-search-input"
            />
          </div>
        </div>

        <div className="cert-saved-card">
          {loadingSaved ? (
            <div className="cert-saved-empty">Loading saved certificate records…</div>
          ) : filteredSavedRecords.length === 0 ? (
            <div className="cert-saved-empty">
              {savedSearch.trim()
                ? `No generated certificate records match "${savedSearch}".`
                : 'No certificates generated yet. Download a PDF or PNG above and its metadata will be saved here automatically.'}
            </div>
          ) : (
            <div className="cert-saved-table-wrap">
              <table className="cert-saved-table">
                <thead>
                  <tr>
                    <th>Intern &amp; Role</th>
                    <th>Reference &amp; Dates</th>
                    <th>Signatory</th>
                    <th>Saved On</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSavedRecords.map((record) => {
                    const isBusy = redownloadingId === record.id
                    const periodStr =
                      record.startDate && record.endDate
                        ? `${formatOrdinalDate(record.startDate, { includeYear: false })} – ${formatOrdinalDate(record.endDate, { includeYear: true })}`
                        : formatNumericDate(record.issueDate) || '—'
                    const savedTimestamp = record.updatedAt || record.createdAt
                    const savedDateLabel = savedTimestamp
                      ? new Date(savedTimestamp).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })
                      : 'Just now'

                    return (
                      <tr key={record.id}>
                        <td>
                          <div className="cert-row-primary">{record.internName}</div>
                          <div className="cert-row-secondary">
                            {record.internRole}
                            {record.institution ? ` · ${record.institution}` : ''}
                          </div>
                        </td>
                        <td>
                          <div className="cert-mono cert-row-ref">{record.certificateId}</div>
                          <div className="cert-row-secondary">{periodStr}</div>
                        </td>
                        <td>
                          <div className="cert-row-primary">{record.signerName}</div>
                          <div className="cert-row-secondary">
                            {record.signerRole}
                            {record.signatureLabel ? ` · ${record.signatureLabel}` : ''}
                          </div>
                        </td>
                        <td className="cert-row-secondary">{savedDateLabel}</td>
                        <td>
                          <div className="cert-row-actions">
                            <button
                              type="button"
                              onClick={() => handleLoadSavedRecord(record)}
                              className="cert-row-btn"
                              title="Load certificate data into editor"
                            >
                              <ArrowUpRight size={13} /> Load
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRedownloadFromRecord(record, 'pdf')}
                              disabled={Boolean(exportingType || redownloadingId)}
                              className="cert-row-btn is-accent"
                              title="Re-generate PDF from saved data"
                            >
                              {isBusy ? (
                                <>
                                  <Loader2 size={13} className="cert-spin" /> PDF…
                                </>
                              ) : (
                                <>
                                  <Download size={13} /> PDF
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSavedRecord(record)}
                              className="cert-row-btn is-danger"
                              title="Delete saved record"
                            >
                              <Trash2 size={13} /> Delete
                            </button>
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
      </section>

      {/* Offscreen full-scale capture element for deterministic PDF & PNG output */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-12000px',
          top: 0,
          width: `${PORTRAIT_WIDTH}px`,
          height: `${PORTRAIT_HEIGHT}px`,
          pointerEvents: 'none',
          opacity: 0,
          zIndex: -1,
        }}
      >
        <CertificateTemplate ref={exportNodeRef} {...offscreenExportProps} />
      </div>

      <style>{`
        .cert-studio {
          --cs-ink: oklch(23% 0.024 210);
          --cs-muted: oklch(46% 0.02 205);
          --cs-accent: oklch(34% 0.055 162);
          --cs-accent-hover: oklch(28% 0.055 162);
          --cs-accent-tint: oklch(95% 0.018 162);
          --cs-brass: oklch(57% 0.11 72);
          --cs-surface: oklch(99.4% 0.003 85);
          --cs-input-bg: oklch(98% 0.004 190);
          --cs-mat: oklch(94.2% 0.008 195);
          --cs-rule: oklch(88% 0.012 165);
          --cs-danger: oklch(53% 0.2 25);
          color: var(--cs-ink);
          font-family: var(--ff-body);
        }

        .cert-studio-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 1.5rem;
          margin-bottom: 1.75rem;
          flex-wrap: wrap;
        }

        .cert-header-actions {
          display: flex;
          align-items: center;
          gap: 0.65rem;
          flex-wrap: wrap;
        }

        .cert-studio-kicker {
          font-family: var(--ff-display);
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--cs-brass);
          margin-bottom: 4px;
        }

        .cert-studio-title {
          margin: 0;
          font-family: var(--ff-display);
          font-size: 1.6rem;
          font-weight: 700;
          letter-spacing: -0.02em;
          color: var(--cs-ink);
        }

        .cert-studio-subtitle {
          margin: 4px 0 0;
          font-size: 0.9rem;
          color: var(--cs-muted);
          max-width: 64ch;
        }

        .cert-workbench {
          display: grid;
          grid-template-columns: minmax(320px, 400px) minmax(0, 1fr);
          gap: 1.5rem;
          align-items: start;
        }

        .cert-form-rail {
          background: var(--cs-surface);
          border: 1px solid var(--cs-rule);
          border-radius: 1.25rem;
          box-shadow: 0 8px 28px -8px rgba(20, 34, 40, 0.07);
          overflow: hidden;
        }

        .cert-section {
          padding: 1.5rem 1.5rem 1.65rem;
          border-bottom: 1px solid var(--cs-rule);
        }

        .cert-section.is-last {
          border-bottom: none;
        }

        .cert-section-head {
          display: flex;
          align-items: flex-start;
          gap: 0.85rem;
          margin-bottom: 1.25rem;
        }

        .cert-step-num {
          font-family: 'IBM Plex Mono', ui-monospace, monospace;
          font-size: 0.72rem;
          font-weight: 600;
          color: var(--cs-accent);
          background: var(--cs-accent-tint);
          border: 1px solid oklch(86% 0.035 162);
          border-radius: 6px;
          padding: 3px 7px;
          line-height: 1.2;
          margin-top: 2px;
        }

        .cert-section-title {
          margin: 0;
          font-family: var(--ff-display);
          font-size: 1rem;
          font-weight: 700;
          color: var(--cs-ink);
        }

        .cert-section-desc {
          margin: 2px 0 0;
          font-size: 0.78rem;
          color: var(--cs-muted);
        }

        .cert-field-group {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .cert-field {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .cert-label-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .cert-label {
          font-size: 0.78rem;
          font-weight: 600;
          color: var(--cs-ink);
          letter-spacing: 0.01em;
        }

        .cert-sublabel {
          display: block;
          font-size: 0.72rem;
          font-weight: 500;
          color: var(--cs-muted);
          margin-bottom: 4px;
        }

        .cert-req {
          color: var(--cs-danger);
        }

        .cert-opt {
          color: var(--cs-muted);
          font-weight: 400;
        }

        .cert-input,
        .cert-textarea {
          width: 100%;
          padding: 10px 13px;
          background: var(--cs-input-bg);
          border: 1px solid var(--cs-rule);
          border-radius: 10px;
          color: var(--cs-ink);
          font-family: var(--ff-body);
          font-size: 0.9rem;
          line-height: 1.45;
          outline: none;
          transition: border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
        }

        .cert-textarea {
          resize: vertical;
          min-height: 112px;
        }

        .cert-mono {
          font-family: 'IBM Plex Mono', ui-monospace, monospace;
          font-size: 0.85rem;
          font-variant-numeric: tabular-nums;
        }

        .cert-input:focus,
        .cert-textarea:focus {
          background: #ffffff;
          border-color: var(--cs-accent);
          box-shadow: 0 0 0 3px oklch(34% 0.055 162 / 0.14);
        }

        .cert-input.is-error {
          border-color: var(--cs-danger);
          box-shadow: 0 0 0 3px oklch(53% 0.2 25 / 0.12);
        }

        .cert-error-msg {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 0.75rem;
          font-weight: 500;
          color: var(--cs-danger);
        }

        .cert-two-col {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.75rem;
        }

        .cert-chip-row {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 2px;
        }

        .cert-chip {
          padding: 4px 10px;
          border-radius: 7px;
          border: 1px solid var(--cs-rule);
          background: transparent;
          color: var(--cs-muted);
          font-size: 0.74rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.16s ease;
          font-family: var(--ff-body);
        }

        .cert-chip:hover {
          border-color: var(--cs-accent);
          color: var(--cs-accent);
          background: var(--cs-accent-tint);
        }

        .cert-chip.is-active {
          border-color: var(--cs-accent);
          background: var(--cs-accent);
          color: #ffffff;
        }

        .cert-segmented {
          display: inline-flex;
          padding: 3px;
          background: var(--cs-mat);
          border-radius: 10px;
          border: 1px solid var(--cs-rule);
          height: 41px;
        }

        .cert-segmented.is-full {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          width: 100%;
        }

        .cert-seg-btn {
          border: none;
          background: transparent;
          padding: 4px 6px;
          border-radius: 7px;
          font-size: 0.72rem;
          font-weight: 600;
          color: var(--cs-muted);
          cursor: pointer;
          transition: all 0.15s ease;
          font-family: var(--ff-body);
          white-space: nowrap;
        }

        .cert-seg-btn.is-active {
          background: #ffffff;
          color: var(--cs-ink);
          box-shadow: 0 1px 3px rgba(20, 34, 40, 0.08);
        }

        .cert-inline-action {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          background: none;
          border: none;
          padding: 0;
          font-size: 0.73rem;
          font-weight: 600;
          color: var(--cs-accent);
          cursor: pointer;
          font-family: var(--ff-body);
        }

        .cert-inline-action:hover {
          text-decoration: underline;
        }

        .cert-toggle-label {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 0.74rem;
          font-weight: 600;
          color: var(--cs-muted);
          cursor: pointer;
          user-select: none;
        }

        .cert-toggle-label input {
          accent-color: var(--cs-accent);
          cursor: pointer;
        }

        /* Signature Selector Grid */
        .cert-sign-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
          gap: 0.65rem;
          padding: 6px;
          margin: -6px;
          border-radius: 14px;
          border: 1.5px dashed transparent;
          transition: border-color 0.2s ease, background-color 0.2s ease;
        }

        .cert-sign-grid.is-dragging {
          border-color: var(--cs-accent);
          background: var(--cs-accent-tint);
        }

        .cert-sign-tile {
          position: relative;
          display: flex;
          flex-direction: column;
          padding: 8px;
          border-radius: 12px;
          border: 1.5px solid var(--cs-rule);
          background: #ffffff;
          cursor: pointer;
          text-align: left;
          transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
          font-family: var(--ff-body);
          outline: none;
        }

        .cert-sign-tile:hover {
          border-color: oklch(65% 0.04 162);
          transform: translateY(-1px);
        }

        .cert-sign-tile:focus-visible {
          box-shadow: 0 0 0 3px oklch(34% 0.055 162 / 0.24);
        }

        .cert-sign-tile.is-selected {
          border-color: var(--cs-accent);
          box-shadow: 0 0 0 2px oklch(34% 0.055 162 / 0.16);
          background: oklch(98.5% 0.008 162);
        }

        .cert-sign-tile.cert-sign-upload {
          border-style: dashed;
          background: var(--cs-input-bg);
        }

        .cert-sign-thumb {
          height: 52px;
          width: 100%;
          border-radius: 7px;
          background: #FFFFFF;
          border: 1px solid oklch(92% 0.008 85);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 6px;
          margin-bottom: 7px;
          overflow: hidden;
        }

        .cert-sign-thumb img {
          max-width: 100%;
          max-height: 100%;
          object-fit: contain;
          display: block;
        }

        .cert-sign-thumb.is-blank,
        .cert-sign-thumb.is-upload {
          background: var(--cs-mat);
          border-color: transparent;
          color: var(--cs-muted);
        }

        .cert-sign-meta {
          display: flex;
          flex-direction: column;
          min-width: 0;
        }

        .cert-sign-name {
          font-size: 0.74rem;
          font-weight: 700;
          color: var(--cs-ink);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .cert-sign-source {
          font-size: 0.66rem;
          color: var(--cs-muted);
          margin-top: 1px;
        }

        .cert-sign-check {
          position: absolute;
          top: 6px;
          right: 6px;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: var(--cs-accent);
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .cert-sign-remove {
          position: absolute;
          top: 6px;
          left: 6px;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          border: 1px solid var(--cs-rule);
          background: #ffffff;
          color: var(--cs-danger);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          opacity: 0;
          transition: opacity 0.15s ease, background-color 0.15s ease;
        }

        .cert-sign-tile:hover .cert-sign-remove,
        .cert-sign-tile:focus-within .cert-sign-remove {
          opacity: 1;
        }

        .cert-sign-remove:hover {
          background: #fef2f2;
        }

        .cert-folder-hint {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          margin-top: 4px;
          padding: 9px 11px;
          border-radius: 9px;
          background: var(--cs-mat);
          font-size: 0.74rem;
          line-height: 1.45;
          color: var(--cs-muted);
        }

        .cert-folder-hint code {
          font-family: 'IBM Plex Mono', ui-monospace, monospace;
          font-size: 0.71rem;
          color: var(--cs-ink);
          background: rgba(255, 255, 255, 0.75);
          padding: 1px 5px;
          border-radius: 4px;
        }

        /* Right Column: Live Preview Stage */
        .cert-preview-column {
          position: sticky;
          top: 96px;
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
          min-width: 0;
        }

        .cert-preview-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          flex-wrap: wrap;
        }

        .cert-preview-status {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 0.82rem;
          font-weight: 600;
          color: var(--cs-muted);
        }

        .cert-scale-readout {
          font-family: 'IBM Plex Mono', ui-monospace, monospace;
          font-size: 0.72rem;
          padding: 2px 7px;
          border-radius: 6px;
          background: var(--cs-mat);
          border: 1px solid var(--cs-rule);
          color: var(--cs-ink);
          font-variant-numeric: tabular-nums;
        }

        .cert-export-actions {
          display: flex;
          align-items: center;
          gap: 0.65rem;
          flex-wrap: wrap;
        }

        .cert-primary-btn,
        .cert-secondary-btn,
        .cert-ghost-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 10px 18px;
          border-radius: 10px;
          font-size: 0.85rem;
          font-weight: 700;
          font-family: var(--ff-body);
          cursor: pointer;
          transition: transform 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
        }

        .cert-primary-btn {
          background: var(--cs-accent);
          color: #ffffff;
          border: 1px solid var(--cs-accent);
          box-shadow: 0 6px 16px -4px oklch(34% 0.055 162 / 0.35);
        }

        .cert-primary-btn:hover:not(:disabled) {
          background: var(--cs-accent-hover);
          transform: translateY(-1px);
        }

        .cert-secondary-btn,
        .cert-ghost-btn {
          background: #ffffff;
          color: var(--cs-ink);
          border: 1px solid var(--cs-rule);
        }

        .cert-secondary-btn:hover:not(:disabled),
        .cert-ghost-btn:hover:not(:disabled) {
          border-color: var(--cs-accent);
          color: var(--cs-accent);
        }

        .cert-primary-btn:disabled,
        .cert-secondary-btn:disabled {
          opacity: 0.65;
          cursor: wait;
        }

        .cert-mat {
          background: var(--cs-mat);
          border: 1px solid var(--cs-rule);
          border-radius: 1.25rem;
          padding: 1.5rem;
          display: flex;
          justify-content: center;
        }

        .cert-stage-measure {
          width: 100%;
          display: flex;
          justify-content: center;
          align-items: flex-start;
        }

        .cert-paper-frame {
          overflow: hidden;
          border-radius: 3px;
          box-shadow:
            0 20px 44px -14px rgba(20, 34, 40, 0.2),
            0 2px 6px rgba(20, 34, 40, 0.08);
          background: #FFFFFF;
        }

        .cert-preview-caption {
          display: flex;
          justify-content: space-between;
          gap: 1rem;
          flex-wrap: wrap;
          font-size: 0.76rem;
          color: var(--cs-muted);
          padding: 0 2px;
        }

        /* Generated PDFs Section */
        .cert-saved-section {
          margin-top: 3rem;
          padding-top: 2.25rem;
          border-top: 1px solid var(--cs-rule);
        }

        .cert-saved-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 1.25rem;
          margin-bottom: 1.25rem;
          flex-wrap: wrap;
        }

        .cert-saved-title {
          margin: 0;
          font-family: var(--ff-display);
          font-size: 1.35rem;
          font-weight: 700;
          color: var(--cs-ink);
        }

        .cert-saved-subtitle {
          margin: 4px 0 0;
          font-size: 0.85rem;
          color: var(--cs-muted);
        }

        .cert-saved-search {
          position: relative;
          width: 320px;
          max-width: 100%;
        }

        .cert-saved-search-icon {
          position: absolute;
          left: 13px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--cs-muted);
          pointer-events: none;
        }

        .cert-saved-search-input {
          padding-left: 36px;
          background: #ffffff;
        }

        .cert-saved-card {
          background: var(--cs-surface);
          border: 1px solid var(--cs-rule);
          border-radius: 1.25rem;
          box-shadow: 0 8px 28px -8px rgba(20, 34, 40, 0.06);
          overflow: hidden;
        }

        .cert-saved-empty {
          padding: 3rem 1.5rem;
          text-align: center;
          font-size: 0.9rem;
          color: var(--cs-muted);
        }

        .cert-saved-table-wrap {
          overflow-x: auto;
        }

        .cert-saved-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          font-size: 0.88rem;
        }

        .cert-saved-table th {
          padding: 0.95rem 1.25rem;
          font-size: 0.72rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--cs-muted);
          border-bottom: 1px solid var(--cs-rule);
          background: oklch(98.2% 0.004 190);
          white-space: nowrap;
        }

        .cert-saved-table td {
          padding: 1rem 1.25rem;
          border-bottom: 1px solid oklch(92% 0.008 165);
          vertical-align: middle;
        }

        .cert-saved-table tbody tr:last-child td {
          border-bottom: none;
        }

        .cert-saved-table tbody tr:hover {
          background: oklch(98.8% 0.005 162);
        }

        .cert-row-primary {
          font-weight: 700;
          color: var(--cs-ink);
        }

        .cert-row-secondary {
          font-size: 0.78rem;
          color: var(--cs-muted);
          margin-top: 2px;
        }

        .cert-row-ref {
          font-size: 0.82rem;
          font-weight: 600;
          color: var(--cs-accent);
        }

        .cert-row-actions {
          display: inline-flex;
          align-items: center;
          justify-content: flex-end;
          gap: 6px;
          width: 100%;
        }

        .cert-row-btn {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 6px 11px;
          border-radius: 8px;
          border: 1px solid var(--cs-rule);
          background: #ffffff;
          color: var(--cs-ink);
          font-size: 0.76rem;
          font-weight: 600;
          cursor: pointer;
          font-family: var(--ff-body);
          transition: all 0.15s ease;
          white-space: nowrap;
        }

        .cert-row-btn:hover:not(:disabled) {
          border-color: var(--cs-accent);
          color: var(--cs-accent);
        }

        .cert-row-btn.is-accent {
          background: var(--cs-accent);
          border-color: var(--cs-accent);
          color: #ffffff;
        }

        .cert-row-btn.is-accent:hover:not(:disabled) {
          background: var(--cs-accent-hover);
          color: #ffffff;
        }

        .cert-row-btn.is-danger {
          color: var(--cs-danger);
          border-color: oklch(86% 0.06 25);
        }

        .cert-row-btn.is-danger:hover:not(:disabled) {
          background: #fef2f2;
          border-color: var(--cs-danger);
          color: var(--cs-danger);
        }

        .cert-row-btn:disabled {
          opacity: 0.6;
          cursor: wait;
        }

        .cert-spin {
          animation: certSpin 0.9s linear infinite;
        }

        @keyframes certSpin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 920px) {
          .cert-workbench {
            grid-template-columns: 1fr;
          }
          .cert-preview-column {
            position: static;
          }
        }

        @media (max-width: 560px) {
          .cert-two-col {
            grid-template-columns: 1fr;
          }
          .cert-mat {
            padding: 0.75rem;
          }
        }
      `}</style>
    </div>
  )
}
