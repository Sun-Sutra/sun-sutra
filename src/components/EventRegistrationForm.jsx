import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ArrowLeft,
  Loader2,
  AlertCircle,
  RotateCcw,
  Share2,
} from 'lucide-react'
import { db } from '../firebase'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3'
import posthog from 'posthog-js'
import { EVENT_FORM_OPTIONS, UPCOMING_EVENT } from '../config/events'
import EventRegistrationModal from './EventRegistrationModal'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
const PHONE_CHARS_REGEX = /^\+?[\d\s\-()]{10,20}$/

const INITIAL_FORM_STATE = {
  fullName: '',
  workEmail: '',
  mobileNumber: '',
  companyName: '',
  designation: '',
  designationOther: '',
  industry: '',
  industryOther: '',
  monthlyBill: '',
  primaryObjective: '',
}

function isValidMobileNumber(value) {
  const trimmed = value.trim()
  if (!PHONE_CHARS_REGEX.test(trimmed)) return false
  const digits = trimmed.replace(/\D/g, '')
  return digits.length >= 10 && digits.length <= 15
}

async function fetchWithTimeout(url, options, timeoutMs = 10000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

export default function EventRegistrationForm({ event = UPCOMING_EVENT }) {
  const [formData, setFormData] = useState(INITIAL_FORM_STATE)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submittedRecord, setSubmittedRecord] = useState(null)
  const [showCompletionModal, setShowCompletionModal] = useState(false)
  const [emailDispatched, setEmailDispatched] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const formRef = useRef(null)
  const shareButtonRef = useRef(null)
  const { executeRecaptcha } = useGoogleReCaptcha()

  const handleFieldChange = (field) => (e) => {
    const value = e.target.value
    setFormData((prev) => {
      const next = { ...prev, [field]: value }
      if (field === 'designation' && value !== 'Other') {
        next.designationOther = ''
      }
      if (field === 'industry' && value !== 'Commercial / Other') {
        next.industryOther = ''
      }
      return next
    })

    if (errors[field] || (field === 'designation' && errors.designationOther)) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        if (field === 'designation') delete next.designationOther
        if (field === 'industry') delete next.industryOther
        return next
      })
    }
    if (submitError) setSubmitError('')
  }

  const validate = () => {
    const nextErrors = {}

    if (!formData.fullName.trim()) {
      nextErrors.fullName = 'Full name is required'
    }

    if (!formData.workEmail.trim()) {
      nextErrors.workEmail = 'Work email address is required'
    } else if (!EMAIL_REGEX.test(formData.workEmail.trim())) {
      nextErrors.workEmail = 'Please enter a valid work email address'
    }

    if (!formData.mobileNumber.trim()) {
      nextErrors.mobileNumber = 'Mobile number is required'
    } else if (!isValidMobileNumber(formData.mobileNumber)) {
      nextErrors.mobileNumber = 'Please enter a valid 10–15 digit mobile number'
    }

    if (!formData.companyName.trim()) {
      nextErrors.companyName = 'Company name is required'
    }

    if (!formData.designation) {
      nextErrors.designation = 'Please select your designation'
    } else if (formData.designation === 'Other' && !formData.designationOther.trim()) {
      nextErrors.designationOther = 'Please write your designation'
    }

    if (!formData.industry) {
      nextErrors.industry = 'Please select your industry'
    }

    if (!formData.monthlyBill) {
      nextErrors.monthlyBill = 'Please select your approximate monthly electricity bill'
    }

    if (!formData.primaryObjective) {
      nextErrors.primaryObjective = 'Please select your primary objective for attending'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0 && formRef.current) {
      const firstKey = Object.keys(nextErrors)[0]
      const target = formRef.current.querySelector(`[data-field="${firstKey}"]`)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' })
        const focusable = target.querySelector('input, button, select, textarea')
        if (focusable && typeof focusable.focus === 'function') {
          focusable.focus({ preventScroll: true })
        }
      }
    }

    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || submittedRecord) return
    if (!validate()) return

    setSubmitting(true)
    setSubmitError('')

    const submissionId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `sub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`

    const payload = {
      submissionId,
      eventId: event.id,
      eventTitle: event.title,
      eventDate: event.date,
      fullName: formData.fullName.trim(),
      workEmail: formData.workEmail.trim(),
      mobileNumber: formData.mobileNumber.trim(),
      companyName: formData.companyName.trim(),
      designation: formData.designation,
      designationOther:
        formData.designation === 'Other' ? formData.designationOther.trim() : '',
      industry: formData.industry,
      industryOther:
        formData.industry === 'Commercial / Other' ? formData.industryOther.trim() : '',
      monthlyBill: formData.monthlyBill,
      primaryObjective: formData.primaryObjective,
    }

    try {
      const recaptchaKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY
      if (executeRecaptcha && recaptchaKey && recaptchaKey !== 'dummy_key') {
        try {
          await executeRecaptcha('event_registration_submit')
        } catch (recaptchaErr) {
          console.warn('reCAPTCHA execution skipped or failed:', recaptchaErr)
        }
      }

      const [backendResult, firestoreResult, emailResult] = await Promise.allSettled([
        fetchWithTimeout(
          `${BACKEND_URL}/api/events/register`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          },
          8000
        ).then(async (res) => {
          const data = await res.json().catch(() => ({}))
          return { ok: res.ok && data.success, status: res.status, data }
        }),
        addDoc(collection(db, 'eventRegistrations'), {
          ...payload,
          createdAt: serverTimestamp(),
          status: 'registered',
        }),
        fetchWithTimeout(
          '/api/send-email',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              formType: 'event_registration',
              ...payload,
            }),
          },
          10000
        ).then(async (res) => {
          const data = await res.json().catch(() => ({}))
          return { ok: res.ok && data.success, data }
        }),
      ])

      const backendSaved =
        backendResult.status === 'fulfilled' && Boolean(backendResult.value?.ok)
      const firestoreSaved = firestoreResult.status === 'fulfilled'
      const emailSent =
        emailResult.status === 'fulfilled' && Boolean(emailResult.value?.ok)

      if (!backendSaved && !firestoreSaved && !emailSent) {
        const backendMsg =
          backendResult.status === 'fulfilled'
            ? backendResult.value?.data?.error ||
              backendResult.value?.data?.errors?.[0]
            : ''
        setSubmitError(
          backendMsg ||
            'Unable to submit your registration right now. Please check your connection and try again.'
        )
        return
      }

      posthog.capture('event_registration_completed', {
        eventId: event.id,
        eventTitle: event.title,
        designation: payload.designation,
        industry: payload.industry,
        monthlyBill: payload.monthlyBill,
        primaryObjective: payload.primaryObjective,
      })

      setEmailDispatched(emailSent)
      setSubmittedRecord(payload)
      setShowCompletionModal(true)
    } catch (err) {
      console.error('Event registration submission error:', err)
      setSubmitError('Something went wrong while submitting your registration. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleModalClose = () => {
    setShowCompletionModal(false)
    requestAnimationFrame(() => {
      shareButtonRef.current?.focus()
    })
  }

  const handleReset = () => {
    setFormData(INITIAL_FORM_STATE)
    setErrors({})
    setSubmittedRecord(null)
    setShowCompletionModal(false)
    setEmailDispatched(false)
    setSubmitError('')
  }

  if (submittedRecord) {
    const displayDesignation =
      submittedRecord.designation === 'Other' && submittedRecord.designationOther
        ? `Other — ${submittedRecord.designationOther}`
        : submittedRecord.designation

    const displayIndustry =
      submittedRecord.industry === 'Commercial / Other' && submittedRecord.industryOther
        ? `${submittedRecord.industry} — ${submittedRecord.industryOther}`
        : submittedRecord.industry

    const summaryRows = [
      { label: 'Full Name', value: submittedRecord.fullName },
      { label: 'Work Email Address', value: submittedRecord.workEmail },
      { label: 'Mobile Number', value: submittedRecord.mobileNumber },
      { label: 'Company Name', value: submittedRecord.companyName },
      { label: 'Your Designation', value: displayDesignation },
      { label: 'Industry', value: displayIndustry },
      { label: 'Approximate Monthly Electricity Bill', value: submittedRecord.monthlyBill },
      { label: 'Primary Objective', value: submittedRecord.primaryObjective },
    ]

    return (
      <div className="erf-sheet erf-success-sheet">
        <div className="erf-success-head" role="status" aria-live="polite">
          <h2 className="erf-title erf-success-title">
            <CheckCircle2 size={26} strokeWidth={2.3} className="erf-success-check" aria-hidden="true" />
            <span>Registration Confirmed</span>
          </h2>
          <p className="erf-subtitle">
            Thank you, <strong>{submittedRecord.fullName}</strong>. Your seat for{' '}
            <strong>{event.title}</strong> ({event.date}) is reserved.
          </p>
          <p className="erf-confirmation-note">
            {emailDispatched
              ? `Confirmation email sent to ${submittedRecord.workEmail}.`
              : `Registered under ${submittedRecord.workEmail}.`}
          </p>
        </div>

        <dl className="erf-summary-grid">
          {summaryRows.map((row) => (
            <div key={row.label} className="erf-summary-item">
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>

        <div className="erf-success-actions">
          <button
            ref={shareButtonRef}
            type="button"
            onClick={() => setShowCompletionModal(true)}
            className="erf-btn-primary"
          >
            <Share2 size={16} aria-hidden="true" />
            <span>Share with Others</span>
          </button>
          <Link to="/" className="erf-btn-secondary">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
          <button type="button" onClick={handleReset} className="erf-btn-secondary">
            <RotateCcw size={15} aria-hidden="true" />
            <span>Register Another Attendee</span>
          </button>
        </div>

        <EventRegistrationModal
          open={showCompletionModal}
          onClose={handleModalClose}
          event={event}
          record={{
            ...submittedRecord,
            designation: displayDesignation,
          }}
          emailDispatched={emailDispatched}
        />
        <style>{formStyles}</style>
      </div>
    )
  }

  const isOtherDesignation = formData.designation === 'Other'
  const isOtherIndustry = formData.industry === 'Commercial / Other'

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="erf-sheet">
      <div className="erf-header">
        <h2 className="erf-title">Event Registration</h2>
        <p className="erf-subtitle">
          Fill in your details below to register. Fields marked{' '}
          <span className="erf-required">*</span> are required.
        </p>
      </div>

      <div className="erf-grid">
        <div className="erf-field" data-field="fullName">
          <label htmlFor="erf-fullName" className="erf-label">
            Full Name <span className="erf-required">*</span>
          </label>
          <input
            id="erf-fullName"
            name="fullName"
            type="text"
            autoComplete="name"
            placeholder="e.g., Rajesh Kulkarni"
            value={formData.fullName}
            onChange={handleFieldChange('fullName')}
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? 'erf-fullName-err' : undefined}
            className={`erf-control ${errors.fullName ? 'is-error' : ''}`}
          />
          {errors.fullName && (
            <span id="erf-fullName-err" className="erf-error">
              {errors.fullName}
            </span>
          )}
        </div>

        <div className="erf-field" data-field="workEmail">
          <label htmlFor="erf-workEmail" className="erf-label">
            Work Email Address <span className="erf-required">*</span>
          </label>
          <input
            id="erf-workEmail"
            name="workEmail"
            type="email"
            autoComplete="email"
            placeholder="e.g., rajesh@company.in"
            value={formData.workEmail}
            onChange={handleFieldChange('workEmail')}
            aria-invalid={Boolean(errors.workEmail)}
            aria-describedby={errors.workEmail ? 'erf-workEmail-err' : undefined}
            className={`erf-control ${errors.workEmail ? 'is-error' : ''}`}
          />
          {errors.workEmail && (
            <span id="erf-workEmail-err" className="erf-error">
              {errors.workEmail}
            </span>
          )}
        </div>

        <div className="erf-field" data-field="mobileNumber">
          <label htmlFor="erf-mobileNumber" className="erf-label">
            Mobile Number <span className="erf-required">*</span>
          </label>
          <input
            id="erf-mobileNumber"
            name="mobileNumber"
            type="tel"
            autoComplete="tel"
            placeholder="e.g., +91 98765 43210"
            value={formData.mobileNumber}
            onChange={handleFieldChange('mobileNumber')}
            aria-invalid={Boolean(errors.mobileNumber)}
            aria-describedby={errors.mobileNumber ? 'erf-mobileNumber-err' : undefined}
            className={`erf-control ${errors.mobileNumber ? 'is-error' : ''}`}
          />
          {errors.mobileNumber && (
            <span id="erf-mobileNumber-err" className="erf-error">
              {errors.mobileNumber}
            </span>
          )}
        </div>

        <div className="erf-field" data-field="companyName">
          <label htmlFor="erf-companyName" className="erf-label">
            Company Name <span className="erf-required">*</span>
          </label>
          <input
            id="erf-companyName"
            name="companyName"
            type="text"
            autoComplete="organization"
            placeholder="e.g., Precision Castings Pvt Ltd"
            value={formData.companyName}
            onChange={handleFieldChange('companyName')}
            aria-invalid={Boolean(errors.companyName)}
            aria-describedby={errors.companyName ? 'erf-companyName-err' : undefined}
            className={`erf-control ${errors.companyName ? 'is-error' : ''}`}
          />
          {errors.companyName && (
            <span id="erf-companyName-err" className="erf-error">
              {errors.companyName}
            </span>
          )}
        </div>

        <div className="erf-field" data-field="designation">
          <label htmlFor="erf-designation" className="erf-label">
            Your Designation <span className="erf-required">*</span>
          </label>
          <SimpleSelect
            id="erf-designation"
            value={formData.designation}
            options={EVENT_FORM_OPTIONS.designations}
            placeholder="Select your designation"
            onChange={(val) => handleFieldChange('designation')({ target: { value: val } })}
            error={Boolean(errors.designation)}
            errorId="erf-designation-err"
          />
          {errors.designation && (
            <span id="erf-designation-err" className="erf-error">
              {errors.designation}
            </span>
          )}
        </div>

        <div className="erf-field" data-field="industry">
          <label htmlFor="erf-industry" className="erf-label">
            Industry <span className="erf-required">*</span>
          </label>
          <SimpleSelect
            id="erf-industry"
            value={formData.industry}
            options={EVENT_FORM_OPTIONS.industries}
            placeholder="Select your industry"
            onChange={(val) => handleFieldChange('industry')({ target: { value: val } })}
            error={Boolean(errors.industry)}
            errorId="erf-industry-err"
          />
          {errors.industry && (
            <span id="erf-industry-err" className="erf-error">
              {errors.industry}
            </span>
          )}
        </div>

        <div className="erf-profile-stack erf-span-full">
          <div
            className={`erf-expandable ${isOtherDesignation ? 'is-open' : ''}`}
            aria-hidden={!isOtherDesignation}
          >
            <div className="erf-expandable-inner">
              <div className="erf-expandable-pad">
                <div className="erf-field" data-field="designationOther">
                  <label htmlFor="erf-designationOther" className="erf-label">
                    Write Your Designation <span className="erf-required">*</span>
                  </label>
                  <input
                    id="erf-designationOther"
                    name="designationOther"
                    type="text"
                    placeholder="e.g., Energy Manager, Facility Engineer"
                    value={formData.designationOther}
                    onChange={handleFieldChange('designationOther')}
                    disabled={!isOtherDesignation}
                    tabIndex={isOtherDesignation ? undefined : -1}
                    aria-invalid={Boolean(errors.designationOther)}
                    aria-describedby={errors.designationOther ? 'erf-designationOther-err' : undefined}
                    className={`erf-control ${errors.designationOther ? 'is-error' : ''}`}
                  />
                  {isOtherDesignation && errors.designationOther && (
                    <span id="erf-designationOther-err" className="erf-error">
                      {errors.designationOther}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div
            className={`erf-expandable ${isOtherIndustry ? 'is-open' : ''}`}
            aria-hidden={!isOtherIndustry}
          >
            <div className="erf-expandable-inner">
              <div className="erf-expandable-pad">
                <div className="erf-field" data-field="industryOther">
                  <label htmlFor="erf-industryOther" className="erf-label">
                    Write Your Industry / Business Type
                  </label>
                  <input
                    id="erf-industryOther"
                    name="industryOther"
                    type="text"
                    placeholder="e.g., Cold storage, Hospitality, Commercial IT park"
                    value={formData.industryOther}
                    onChange={handleFieldChange('industryOther')}
                    disabled={!isOtherIndustry}
                    tabIndex={isOtherIndustry ? undefined : -1}
                    className="erf-control"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="erf-field erf-bill-field" data-field="monthlyBill">
            <label htmlFor="erf-monthlyBill" className="erf-label">
              Approximate Monthly Electricity Bill <span className="erf-required">*</span>
            </label>
            <SimpleSelect
              id="erf-monthlyBill"
              value={formData.monthlyBill}
              options={EVENT_FORM_OPTIONS.monthlyBills}
              placeholder="Select monthly electricity bill range"
              onChange={(val) => handleFieldChange('monthlyBill')({ target: { value: val } })}
              error={Boolean(errors.monthlyBill)}
              errorId="erf-monthlyBill-err"
            />
            {errors.monthlyBill && (
              <span id="erf-monthlyBill-err" className="erf-error">
                {errors.monthlyBill}
              </span>
            )}
          </div>

          <div className="erf-field" data-field="primaryObjective">
            <label htmlFor="erf-primaryObjective" className="erf-label">
              What is your primary objective for attending this webinar?{' '}
              <span className="erf-required">*</span>
            </label>
            <SimpleSelect
              id="erf-primaryObjective"
              value={formData.primaryObjective}
              options={EVENT_FORM_OPTIONS.primaryObjectives}
              placeholder="Select your primary objective"
              onChange={(val) => handleFieldChange('primaryObjective')({ target: { value: val } })}
              error={Boolean(errors.primaryObjective)}
              errorId="erf-primaryObjective-err"
            />
            {errors.primaryObjective && (
              <span id="erf-primaryObjective-err" className="erf-error">
                {errors.primaryObjective}
              </span>
            )}
          </div>
        </div>
      </div>

      {submitError && (
        <div className="erf-form-alert" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="erf-submit-row">
        <button type="submit" disabled={submitting} className="erf-submit-btn">
          {submitting ? (
            <>
              <Loader2 size={18} className="erf-spin" aria-hidden="true" />
              <span>Submitting...</span>
            </>
          ) : (
            <span>Register Now</span>
          )}
        </button>
      </div>

      <style>{formStyles}</style>
    </form>
  )
}

function SimpleSelect({
  id,
  value,
  options,
  placeholder,
  onChange,
  error = false,
  errorId,
}) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(() => {
    const idx = options.indexOf(value)
    return idx >= 0 ? idx : 0
  })
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('focusin', handleOutside)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('focusin', handleOutside)
    }
  }, [open])

  const handleToggle = () => {
    setOpen((prev) => {
      const next = !prev
      if (next) {
        const idx = options.indexOf(value)
        setActiveIndex(idx >= 0 ? idx : 0)
      }
      return next
    })
  }

  const handleSelectOption = (option) => {
    onChange(option)
    setOpen(false)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!open) {
        setOpen(true)
        const idx = options.indexOf(value)
        setActiveIndex(idx >= 0 ? idx : 0)
      } else {
        setActiveIndex((prev) => Math.min(options.length - 1, prev + 1))
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) {
        setOpen(true)
      } else {
        setActiveIndex((prev) => Math.max(0, prev - 1))
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (open) {
        e.preventDefault()
        const picked = options[activeIndex]
        if (picked) handleSelectOption(picked)
      }
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault()
        setOpen(false)
      }
    }
  }

  return (
    <div ref={wrapRef} className={`erf-select-wrap ${open ? 'is-open' : ''}`}>
      <button
        id={id}
        type="button"
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={error}
        aria-describedby={error ? errorId : undefined}
        className={`erf-control erf-select-btn ${!value ? 'is-placeholder' : ''} ${open ? 'is-open' : ''} ${error ? 'is-error' : ''}`}
      >
        <span className="erf-select-value">{value || placeholder}</span>
        <ChevronDown
          size={16}
          strokeWidth={2.1}
          aria-hidden="true"
          className={`erf-select-chevron ${open ? 'is-open' : ''}`}
        />
      </button>

      <div
        role="listbox"
        aria-labelledby={id}
        aria-hidden={!open}
        className={`erf-select-menu ${open ? 'is-open' : ''}`}
      >
        {options.map((opt, idx) => {
          const selected = opt === value
          const highlighted = idx === activeIndex
          return (
            <button
              key={opt}
              type="button"
              role="option"
              aria-selected={selected}
              tabIndex={open ? 0 : -1}
              onMouseEnter={() => setActiveIndex(idx)}
              onClick={() => handleSelectOption(opt)}
              className={`erf-select-option ${selected ? 'is-selected' : ''} ${highlighted ? 'is-highlighted' : ''}`}
            >
              <span className="erf-select-option-label">{opt}</span>
              {selected && (
                <Check size={15} strokeWidth={2.5} aria-hidden="true" className="erf-select-check" />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const formStyles = `
  .erf-sheet {
    width: 100%;
    max-width: 680px;
    color: var(--foreground);
  }

  .erf-sheet ::selection {
    background: rgba(193, 140, 93, 0.22);
    color: var(--foreground);
  }

  .erf-header {
    margin-bottom: 1.5rem;
  }

  .erf-title {
    font-family: var(--ff-display);
    font-size: clamp(1.6rem, 2.6vw, 2rem);
    font-weight: 800;
    line-height: 1.15;
    letter-spacing: -0.025em;
    color: var(--foreground);
    margin: 0 0 0.4rem;
    text-wrap: balance;
  }

  .erf-subtitle {
    font-family: var(--ff-body);
    font-size: 0.94rem;
    line-height: 1.55;
    color: #4b525a;
    max-width: 56ch;
    margin: 0;
  }

  .erf-required {
    color: #b91c1c;
    font-weight: 700;
    margin-left: 2px;
  }

  .erf-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.1rem 1.2rem;
  }

  .erf-field {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }

  .erf-span-full {
    grid-column: 1 / -1;
  }

  .erf-profile-stack {
    display: flex;
    flex-direction: column;
  }

  .erf-bill-field {
    margin-bottom: 1.1rem;
  }

  .erf-expandable {
    display: grid;
    grid-template-rows: 0fr;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    margin-top: 0;
    transition: grid-template-rows 0.22s cubic-bezier(0.4, 0, 1, 1),
                opacity 0.16s cubic-bezier(0.4, 0, 1, 1),
                margin-top 0.22s cubic-bezier(0.4, 0, 1, 1),
                visibility 0s linear 0.22s;
  }

  .erf-expandable.is-open {
    grid-template-rows: 1fr;
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    margin-top: -4px;
    transition: grid-template-rows 0.32s cubic-bezier(0.16, 1, 0.3, 1),
                opacity 0.24s cubic-bezier(0.16, 1, 0.3, 1) 0.04s,
                margin-top 0.32s cubic-bezier(0.16, 1, 0.3, 1),
                visibility 0s linear 0s;
  }

  .erf-expandable-inner {
    min-height: 0;
    overflow: hidden;
    margin-inline: -4px;
    transform: translateY(-6px);
    transition: transform 0.22s cubic-bezier(0.4, 0, 1, 1);
  }

  .erf-expandable.is-open .erf-expandable-inner {
    transform: translateY(0);
    transition: transform 0.32s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .erf-expandable-pad {
    padding: 4px 4px 1.1rem;
  }

  .erf-label {
    display: block;
    font-family: var(--ff-body);
    font-size: 0.88rem;
    font-weight: 600;
    color: var(--foreground);
    line-height: 1.4;
  }

  .erf-control {
    width: 100%;
    min-height: 46px;
    padding: 10px 14px;
    border-radius: 10px;
    border: 1px solid #cbd2d9;
    background-color: var(--background);
    color: var(--foreground);
    caret-color: var(--primary);
    font-family: var(--ff-body);
    font-size: 0.94rem;
    outline: none;
    transition: border-color 0.2s ease,
                box-shadow 0.24s cubic-bezier(0.16, 1, 0.3, 1),
                background-color 0.2s ease;
  }

  .erf-control::placeholder {
    color: #666e77;
    opacity: 1;
  }

  .erf-select-wrap {
    position: relative;
    width: 100%;
  }

  .erf-select-wrap.is-open {
    z-index: 40;
  }

  .erf-select-btn {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    text-align: left;
    cursor: pointer;
  }

  .erf-select-btn.is-placeholder .erf-select-value {
    color: #5c646d;
  }

  .erf-select-btn.is-open {
    background-color: var(--surface);
    border-color: var(--primary);
  }

  .erf-select-value {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .erf-select-chevron {
    color: #4b525a;
    flex-shrink: 0;
    transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1), color 0.16s ease;
  }

  .erf-select-chevron.is-open {
    transform: rotate(180deg);
    color: var(--primary);
  }

  .erf-select-menu {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    right: 0;
    z-index: 60;
    background: var(--surface);
    border: 1px solid #cbd2d9;
    border-radius: 12px;
    padding: 5px;
    box-shadow: 0 18px 36px -10px rgba(28, 29, 32, 0.18);
    max-height: 260px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 2px;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transform: translateY(-6px) scale(0.985);
    transform-origin: top center;
    transition: opacity 0.15s cubic-bezier(0.4, 0, 1, 1),
                transform 0.16s cubic-bezier(0.4, 0, 1, 1),
                visibility 0s linear 0.16s;
  }

  .erf-select-menu.is-open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: translateY(0) scale(1);
    transition: opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1),
                transform 0.26s cubic-bezier(0.16, 1, 0.3, 1),
                visibility 0s linear 0s;
  }

  .erf-select-option {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 10px 12px;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: var(--foreground);
    font-family: var(--ff-body);
    font-size: 0.92rem;
    font-weight: 500;
    line-height: 1.38;
    text-align: left;
    cursor: pointer;
    transition: background-color 0.14s ease, color 0.14s ease;
  }

  .erf-select-option-label {
    transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .erf-select-option.is-highlighted .erf-select-option-label {
    transform: translateX(3px);
  }

  .erf-select-check {
    flex-shrink: 0;
    animation: erfCheckPop 0.22s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .erf-select-option:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 2px var(--primary);
  }

  .erf-select-option.is-highlighted {
    background: var(--background);
  }

  .erf-select-option.is-selected {
    background: rgba(28, 29, 32, 0.08);
    font-weight: 600;
    color: var(--foreground);
  }

  .erf-control:hover {
    border-color: #8b949e;
  }

  .erf-control:focus {
    background-color: var(--surface);
    border-color: var(--primary);
    box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--primary);
  }

  .erf-control.is-error {
    border-color: #b91c1c;
    box-shadow: 0 0 0 3px rgba(185, 28, 28, 0.1);
  }

  .erf-error {
    font-family: var(--ff-body);
    font-size: 0.81rem;
    font-weight: 500;
    color: #b91c1c;
    animation: erfRevealDown 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .erf-form-alert {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    padding: 0.85rem 1.1rem;
    border-radius: 10px;
    background: rgba(220, 38, 38, 0.07);
    border: 1px solid rgba(185, 28, 28, 0.28);
    color: #b91c1c;
    font-size: 0.9rem;
    font-weight: 500;
    margin-top: 1.25rem;
    animation: erfRevealDown 0.24s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .erf-submit-row {
    margin-top: 1.5rem;
  }

  .erf-submit-btn {
    width: 100%;
    min-height: 48px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.6rem;
    padding: 13px 26px;
    border-radius: 9999px;
    border: 1px solid var(--primary);
    background: var(--primary);
    color: var(--primary-foreground);
    font-family: var(--ff-display);
    font-size: 0.86rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    cursor: pointer;
    box-shadow: 0 12px 24px -12px rgba(28, 29, 32, 0.45);
    transition: transform 0.14s cubic-bezier(0.16, 1, 0.3, 1),
                box-shadow 0.24s cubic-bezier(0.16, 1, 0.3, 1),
                background-color 0.2s ease,
                border-color 0.2s ease;
  }

  .erf-submit-btn:hover:not(:disabled) {
    background: #2b2d32;
    border-color: #2b2d32;
    box-shadow: 0 16px 30px -12px rgba(28, 29, 32, 0.56);
  }

  .erf-submit-btn:active:not(:disabled) {
    transform: scale(0.985);
    box-shadow: 0 8px 18px -10px rgba(28, 29, 32, 0.45);
  }

  .erf-submit-btn:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--primary);
  }

  .erf-submit-btn:disabled {
    opacity: 0.7;
    cursor: wait;
  }

  .erf-spin {
    animation: erfSpin 0.9s linear infinite;
  }

  @keyframes erfSpin {
    to { transform: rotate(360deg); }
  }

  @keyframes erfRevealDown {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes erfCheckPop {
    from {
      opacity: 0;
      transform: scale(0.7);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes erfSheetEnter {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes erfItemReveal {
    from {
      opacity: 0;
      transform: translateY(6px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  /* Post-submission Summary State */
  .erf-success-sheet {
    padding-top: 0.5rem;
    animation: erfSheetEnter 0.34s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .erf-success-head {
    padding-bottom: 1.5rem;
    border-bottom: 1px solid var(--border);
    margin-bottom: 1.5rem;
  }

  .erf-success-title {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }

  .erf-success-check {
    color: #059669;
    flex-shrink: 0;
    animation: erfCheckPop 0.36s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .erf-confirmation-note {
    margin: 0.65rem 0 0;
    font-size: 0.88rem;
    font-weight: 600;
    color: #065f46;
  }

  .erf-summary-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1rem 1.5rem;
    padding: 1.35rem 1.5rem;
    border-radius: 16px;
    border: 1px solid var(--border);
    background: var(--background);
    margin: 0 0 1.75rem;
  }

  .erf-summary-item {
    animation: erfItemReveal 0.28s cubic-bezier(0.16, 1, 0.3, 1) backwards;
  }

  .erf-summary-item:nth-child(2) { animation-delay: 25ms; }
  .erf-summary-item:nth-child(3) { animation-delay: 50ms; }
  .erf-summary-item:nth-child(4) { animation-delay: 75ms; }
  .erf-summary-item:nth-child(5) { animation-delay: 100ms; }
  .erf-summary-item:nth-child(6) { animation-delay: 125ms; }
  .erf-summary-item:nth-child(7) { animation-delay: 150ms; }
  .erf-summary-item:nth-child(8) { animation-delay: 175ms; }

  .erf-summary-item dt {
    font-size: 0.78rem;
    font-weight: 600;
    color: #4b525a;
    margin-bottom: 0.2rem;
  }

  .erf-summary-item dd {
    margin: 0;
    font-size: 0.93rem;
    font-weight: 600;
    color: var(--foreground);
    word-break: break-word;
  }

  .erf-success-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
  }

  .erf-btn-primary,
  .erf-btn-secondary {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    min-height: 44px;
    padding: 0.7rem 1.4rem;
    border-radius: 9999px;
    font-family: var(--ff-display);
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    text-decoration: none;
    cursor: pointer;
    transition: transform 0.14s cubic-bezier(0.16, 1, 0.3, 1),
                box-shadow 0.22s cubic-bezier(0.16, 1, 0.3, 1),
                background-color 0.2s ease,
                border-color 0.2s ease;
  }

  .erf-btn-primary {
    background: var(--primary);
    color: var(--primary-foreground);
    border: 1px solid var(--primary);
    box-shadow: 0 10px 20px -10px rgba(28, 29, 32, 0.4);
  }

  .erf-btn-primary:hover {
    background: #2b2d32;
    border-color: #2b2d32;
    box-shadow: 0 14px 26px -10px rgba(28, 29, 32, 0.5);
  }

  .erf-btn-secondary {
    background: var(--surface);
    color: var(--foreground);
    border: 1px solid var(--border);
  }

  .erf-btn-secondary:hover {
    background: var(--background);
    border-color: rgba(28, 29, 32, 0.35);
  }

  .erf-btn-primary:active,
  .erf-btn-secondary:active {
    transform: scale(0.985);
  }

  .erf-btn-primary:focus-visible,
  .erf-btn-secondary:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--primary);
  }

  @media (max-width: 720px) {
    .erf-grid,
    .erf-summary-grid {
      grid-template-columns: 1fr;
    }

    .erf-success-actions > * {
      width: 100%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .erf-expandable,
    .erf-expandable.is-open {
      transition: opacity 0.14s ease, visibility 0s linear 0s;
    }

    .erf-expandable-inner,
    .erf-expandable.is-open .erf-expandable-inner {
      transform: none;
      transition: none;
    }

    .erf-select-menu,
    .erf-select-menu.is-open {
      transform: none;
      transition: opacity 0.14s ease, visibility 0s linear 0s;
    }

    .erf-select-chevron,
    .erf-select-option-label {
      transition: color 0.14s ease;
    }

    .erf-select-option.is-highlighted .erf-select-option-label {
      transform: none;
    }

    .erf-control,
    .erf-select-option,
    .erf-submit-btn,
    .erf-btn-primary,
    .erf-btn-secondary {
      transition: opacity 0.14s ease, border-color 0.14s ease, background-color 0.14s ease, box-shadow 0.14s ease;
    }

    .erf-submit-btn:active:not(:disabled),
    .erf-btn-primary:active,
    .erf-btn-secondary:active {
      transform: none;
    }

    .erf-error,
    .erf-form-alert,
    .erf-select-check,
    .erf-success-sheet,
    .erf-success-check,
    .erf-summary-item {
      animation: none;
    }
  }
`
