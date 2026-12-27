import { forwardRef } from 'react'
import navLogo from '../../assets/shared/logo_rectangle.png'
import circleLogo from '../../assets/shared/logo-circle.png'
import { PRONOUN_SETS, formatOrdinalDate, formatNumericDate } from './signatureUtils'

/**
 * Pure vertical A4 Portrait internship certificate / completion letter (794 x 1122 logical px).
 * Uses html2canvas-safe hex/rgba colors calibrated from an OKLCH archival stationery palette.
 */
const CertificateTemplate = forwardRef(function CertificateTemplate(
  {
    internName,
    internRole,
    institution,
    projectTitle,
    pronounKey = 'they',
    startDate,
    endDate,
    evaluationCopy,
    signerName,
    signerRole,
    signatureUrl,
    issueDate,
    certificateId,
    documentHeading = 'TO WHOM IT MAY CONCERN',
    showWatermark = true,
  },
  ref
) {
  const displayInternName = (internName || '').trim() || 'Intern Name'
  const displayInternRole = (internRole || '').trim() || 'Intern Role'
  const trimmedInstitution = (institution || '').trim()
  const trimmedProject = (projectTitle || '').trim()
  const displaySignerName = (signerName || '').trim() || 'Authorized Signatory'
  const displaySignerRole = (signerRole || '').trim() || 'Signatory Role'
  const displayRef = (certificateId || '').trim() || 'SS/INT/2026/001'
  const displayDate = formatNumericDate(issueDate) || 'DD/MM/YYYY'
  const displayHeading = (documentHeading || '').trim() || 'TO WHOM IT MAY CONCERN'
  const p = PRONOUN_SETS[pronounKey] || PRONOUN_SETS.they

  // Build grammatically natural date phrase matching the reference style ("23rd June to 25th July 2025")
  let datePhrase = null
  if (startDate && endDate) {
    const sameYear = startDate.slice(0, 4) === endDate.slice(0, 4)
    const startText = formatOrdinalDate(startDate, { includeYear: !sameYear })
    const endText = formatOrdinalDate(endDate, { includeYear: true })
    if (startText && endText) {
      datePhrase = (
        <>
          {' '}from <strong style={{ fontWeight: 700, color: '#142228' }}>{startText}</strong> to{' '}
          <strong style={{ fontWeight: 700, color: '#142228' }}>{endText}</strong>
        </>
      )
    }
  } else if (startDate) {
    const startText = formatOrdinalDate(startDate, { includeYear: true })
    if (startText) {
      datePhrase = (
        <>
          {' '}commencing on <strong style={{ fontWeight: 700, color: '#142228' }}>{startText}</strong>
        </>
      )
    }
  } else if (endDate) {
    const endText = formatOrdinalDate(endDate, { includeYear: true })
    if (endText) {
      datePhrase = (
        <>
          {' '}concluding on <strong style={{ fontWeight: 700, color: '#142228' }}>{endText}</strong>
        </>
      )
    }
  }

  const paragraphs = (evaluationCopy || '')
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)

  return (
    <div
      ref={ref}
      style={{
        width: '794px',
        height: '1122px',
        backgroundColor: '#FFFFFF',
        color: '#192228',
        position: 'relative',
        overflow: 'hidden',
        boxSizing: 'border-box',
        padding: '48px 78px 46px 78px',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        WebkitFontSmoothing: 'antialiased',
        userSelect: 'none',
      }}
    >
      {/* Top 4px brand spectrum hairline */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '4px',
          background: 'linear-gradient(90deg, #66A318 0%, #173429 52%, #1A9EE0 100%)',
          zIndex: 2,
        }}
      />

      {/* Subtle Centered Sun Sutra Watermark */}
      {showWatermark && (
        <img
          src={circleLogo}
          alt=""
          aria-hidden="true"
          crossOrigin="anonymous"
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '340px',
            height: '340px',
            objectFit: 'contain',
            opacity: 0.06,
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />
      )}

      {/* ─── Centered Sun Sutra Logo Header ─── */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          paddingTop: '8px',
          marginBottom: '48px',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <img
          src={navLogo}
          alt="Sun Sutra"
          crossOrigin="anonymous"
          style={{
            height: '56px',
            width: 'auto',
            objectFit: 'contain',
            display: 'block',
          }}
        />
      </div>

      {/* ─── Reference No. & Issue Date (Left-aligned letterhead metadata) ─── */}
      <div
        style={{
          marginBottom: '44px',
          fontSize: '14px',
          lineHeight: 1.6,
          color: '#192228',
          fontWeight: 500,
          fontVariantNumeric: 'tabular-nums',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div>{displayRef}</div>
        <div>DATE: {displayDate}</div>
      </div>

      {/* ─── Formal Heading ─── */}
      <div style={{ textAlign: 'center', marginBottom: '36px', position: 'relative', zIndex: 1 }}>
        <h1
          style={{
            margin: 0,
            fontFamily: "'Montserrat', sans-serif",
            fontSize: '16.5px',
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: '#142228',
          }}
        >
          {displayHeading}
        </h1>
      </div>

      {/* ─── Main Certification Body ─── */}
      <div
        style={{
          fontSize: '15px',
          lineHeight: 1.72,
          color: '#1F2A30',
          textAlign: 'left',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <p style={{ margin: 0 }}>
          This is to certify that{' '}
          <strong style={{ fontWeight: 700, color: '#142228' }}>
            {displayInternName.toUpperCase()}
          </strong>
          {trimmedInstitution ? (
            <>
              , student of{' '}
              <strong style={{ fontWeight: 700, color: '#142228' }}>
                “{trimmedInstitution}”
              </strong>
              ,
            </>
          ) : (
            ''
          )}{' '}
          has successfully completed {p.possessive} internship as{' '}
          <strong style={{ fontWeight: 700, color: '#142228' }}>{displayInternRole}</strong>
          {trimmedProject ? (
            <>
              {' '}working on{' '}
              <strong style={{ fontWeight: 700, color: '#142228' }}>
                “{trimmedProject}”
              </strong>
            </>
          ) : (
            ''
          )}{' '}
          at <strong style={{ fontWeight: 700, color: '#142228' }}>Sun Sutra Group</strong>
          {datePhrase}.
        </p>

        {paragraphs.map((para, idx) => (
          <p key={idx} style={{ margin: 0, whiteSpace: 'pre-line' }}>
            {para}
          </p>
        ))}
      </div>

      {/* ─── Authorized Signatory Block (Left-aligned, no verification stamp) ─── */}
      <div style={{ marginTop: '48px', textAlign: 'left', position: 'relative', zIndex: 1 }}>
        <div
          style={{
            height: '72px',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'flex-start',
            marginBottom: '12px',
          }}
        >
          {signatureUrl ? (
            <img
              src={signatureUrl}
              alt={`Signature of ${displaySignerName}`}
              crossOrigin="anonymous"
              style={{
                maxHeight: '68px',
                maxWidth: '220px',
                width: 'auto',
                height: 'auto',
                objectFit: 'contain',
                display: 'block',
              }}
            />
          ) : null}
        </div>

        <div
          style={{
            fontSize: '15.5px',
            fontWeight: 600,
            color: '#142228',
            lineHeight: 1.45,
          }}
        >
          {displaySignerName}
        </div>
        <div
          style={{
            fontSize: '14.5px',
            fontWeight: 500,
            color: '#344248',
            lineHeight: 1.45,
          }}
        >
          {displaySignerRole}
        </div>
        <div
          style={{
            fontSize: '14px',
            fontWeight: 400,
            color: '#526068',
            lineHeight: 1.45,
          }}
        >
          Sun Sutra Group
        </div>
      </div>

      {/* Push corporate footer cleanly to bottom margin */}
      <div style={{ flex: 1 }} />

      {/* ─── Centered Corporate Stationery Footer ─── */}
      <div
        style={{
          borderTop: '1px solid rgba(23, 52, 41, 0.16)',
          paddingTop: '16px',
          textAlign: 'center',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div
          style={{
            fontFamily: "'Montserrat', sans-serif",
            fontSize: '10.5px',
            fontWeight: 700,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: '#173429',
            marginBottom: '4px',
          }}
        >
          Sun Sutra Group
        </div>
        <div
          style={{
            fontSize: '10px',
            color: '#526068',
            lineHeight: 1.55,
          }}
        >
          Renewable Energy Aggregation &amp; Open-Access Procurement Solutions
        </div>
        <div
          style={{
            fontSize: '9.5px',
            color: '#526068',
            lineHeight: 1.55,
          }}
        >
          Mumbai, Maharashtra, India &nbsp;|&nbsp; contacts@sunsutragroup.com &nbsp;|&nbsp; www.sunsutragroup.com
        </div>
      </div>
    </div>
  )
})

export default CertificateTemplate
