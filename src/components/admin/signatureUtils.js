// Auto-discovers any signature image placed in frontend/src/assets/signatures/
const folderSignatureModules = import.meta.glob(
  '../../assets/signatures/*.{png,jpg,jpeg,webp,svg,PNG,JPG,JPEG,WEBP,SVG}',
  { eager: true, import: 'default' }
)

export const LEADERSHIP_PRESETS = [
  { name: 'Aryan Dhangar', role: 'Founder' },
  { name: 'Manmohan', role: 'Co-Founder' },
  { name: 'Aditya Kumar', role: 'Co-Founder' },
  { name: 'Rohit Bej', role: 'CTO' },
]

export const PRONOUN_SETS = {
  he: { label: 'He / Him', subject: 'he', possessive: 'his', object: 'him' },
  she: { label: 'She / Her', subject: 'she', possessive: 'her', object: 'her' },
  they: { label: 'They / Them', subject: 'they', possessive: 'their', object: 'them' },
}

export const STORAGE_KEYS = {
  uploadedSignatures: 'sunsutra_admin_uploaded_signatures_v1',
  signatoryPrefs: 'sunsutra_cert_signatory_prefs_v1',
}

/**
 * Formats a filename like "aryan-dhangar_sign.png" into "Aryan Dhangar".
 */
export function formatSignatureLabel(filePath) {
  const filename = (filePath || '').split('/').pop() || 'Signature'
  const base = filename.replace(/\.[^/.]+$/, '')
  const cleaned = base
    .replace(/[-_]+/g, ' ')
    .replace(/\b(sign|signature)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()

  if (!cleaned) return base
  return cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase())
}

/**
 * Returns folder-bundled signatures sorted alphabetically.
 */
export function getBundledSignatures() {
  return Object.entries(folderSignatureModules)
    .map(([path, url]) => {
      const label = formatSignatureLabel(path)
      return {
        id: `bundled:${path}`,
        label,
        url,
        source: 'folder',
        fileName: path.split('/').pop(),
      }
    })
    .sort((a, b) => a.label.localeCompare(b.label))
}

/**
 * Finds a signature matching a person's name (case-insensitive substring match).
 */
export function findMatchingSignature(signatures, personName) {
  if (!personName || !signatures?.length) return null
  const normalized = personName.toLowerCase().trim()
  const firstToken = normalized.split(/\s+/)[0]
  return (
    signatures.find((sig) => sig.label.toLowerCase() === normalized) ||
    signatures.find((sig) => sig.label.toLowerCase().includes(normalized)) ||
    (firstToken.length > 2
      ? signatures.find((sig) => sig.label.toLowerCase().includes(firstToken))
      : null)
  )
}

/**
 * Converts near-white paper backgrounds in raster signature images to smooth
 * alpha transparency so scanned or white-bg signatures sit cleanly on paper.
 */
export function cleanSignatureBackground(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve('')
      return
    }
    if (src.startsWith('data:image/svg+xml') || /\.svg(\?|$)/i.test(src)) {
      resolve(src)
      return
    }

    const img = new Image()
    img.crossOrigin = 'anonymous'

    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width
        const h = img.naturalHeight || img.height
        if (!w || !h) {
          resolve(src)
          return
        }

        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(src)
          return
        }

        ctx.drawImage(img, 0, 0)
        const imageData = ctx.getImageData(0, 0, w, h)
        const data = imageData.data

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i]
          const g = data[i + 1]
          const b = data[i + 2]
          const a = data[i + 3]

          if (a === 0) continue

          const minC = Math.min(r, g, b)
          const maxC = Math.max(r, g, b)
          const spread = maxC - minC

          if (minC > 228 && spread < 28) {
            data[i + 3] = 0
          } else if (minC > 188 && spread < 30) {
            const t = (minC - 188) / (228 - 188)
            data[i + 3] = Math.round(a * (1 - t))
            data[i] = Math.max(0, Math.round(r * 0.72))
            data[i + 1] = Math.max(0, Math.round(g * 0.72))
            data[i + 2] = Math.max(0, Math.round(b * 0.72))
          }
        }

        ctx.putImageData(imageData, 0, 0)
        resolve(canvas.toDataURL('image/png'))
      } catch {
        resolve(src)
      }
    }

    img.onerror = () => resolve(src)
    img.src = src
  })
}

/**
 * Validates and reads an uploaded signature file into a Data URL.
 */
export function readUploadedSignatureFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected.'))
      return
    }
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml']
    if (!validTypes.includes(file.type)) {
      reject(new Error('Please upload a PNG, JPG, WEBP, or SVG image.'))
      return
    }
    const MAX_BYTES = 2 * 1024 * 1024
    if (file.size > MAX_BYTES) {
      reject(new Error('Signature image must be smaller than 2 MB.'))
      return
    }

    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Failed to read the image file.'))
    reader.readAsDataURL(file)
  })
}

function getOrdinalSuffix(day) {
  if (day >= 11 && day <= 13) return 'th'
  switch (day % 10) {
    case 1:
      return 'st'
    case 2:
      return 'nd'
    case 3:
      return 'rd'
    default:
      return 'th'
  }
}

/**
 * Formats YYYY-MM-DD into natural English ordinal date like "23rd June 2025".
 */
export function formatOrdinalDate(dateStr, { includeYear = true } = {}) {
  if (!dateStr) return ''
  const parsed = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return ''
  const day = parsed.getDate()
  const month = parsed.toLocaleDateString('en-GB', { month: 'long' })
  const year = parsed.getFullYear()
  return includeYear
    ? `${day}${getOrdinalSuffix(day)} ${month} ${year}`
    : `${day}${getOrdinalSuffix(day)} ${month}`
}

/**
 * Formats YYYY-MM-DD into DD/MM/YYYY for the formal letterhead DATE line.
 */
export function formatNumericDate(dateStr) {
  if (!dateStr) return ''
  const parsed = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return dateStr
  const dd = String(parsed.getDate()).padStart(2, '0')
  const mm = String(parsed.getMonth() + 1).padStart(2, '0')
  const yyyy = parsed.getFullYear()
  return `${dd}/${mm}/${yyyy}`
}

export function generateCertificateId(dateStr) {
  const year = (dateStr && dateStr.slice(0, 4)) || String(new Date().getFullYear())
  const suffix = Math.floor(100 + Math.random() * 900)
  return `SS/INT/${year}/${suffix}`
}

export function getTodayInputDate() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Builds crisp, grammatically sound evaluation & closing paragraphs matching
 * the chosen pronoun set.
 */
export function buildDefaultEvaluation(pronounKey = 'they') {
  const p = PRONOUN_SETS[pronounKey] || PRONOUN_SETS.they
  const verbHave = p.subject === 'they' ? 'have' : 'has'

  return `During this period, ${p.subject} ${verbHave} demonstrated strong skills with self-motivation to learn and understand the work required to complete the assigned responsibilities successfully. The candidate is organized, reliable, and can work independently with positive enthusiasm.\n\nWe are confident that ${p.subject} will be a valuable asset to any organization and wish ${p.object} all the very best in ${p.possessive} future work, projects, and endeavors.`
}
