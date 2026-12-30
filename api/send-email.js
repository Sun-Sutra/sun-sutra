/* global process */
import nodemailer from 'nodemailer'

// ─── Constants ───
const MAX_PAYLOAD_BYTES = 10_000 // 10 KB hard limit on request body
const ALLOWED_ORIGINS = [
  'https://sunsutragroup.com',
  'https://www.sunsutragroup.com',
]

// ─── Input Validation ───
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

function validateContactInput({ name, email, message }) {
  const errors = []
  if (!name || !name.trim()) errors.push('Name is required')
  if (!email || !email.trim()) {
    errors.push('Email is required')
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.push('A valid email address is required')
  }
  if (!message || !message.trim()) errors.push('Message is required')
  return errors
}

function validateEventRegistrationInput(payload = {}) {
  const errors = []
  const requiredFields = [
    ['fullName', 'Full name is required'],
    ['workEmail', 'Work email address is required'],
    ['mobileNumber', 'Mobile number is required'],
    ['companyName', 'Company name is required'],
    ['designation', 'Designation is required'],
    ['industry', 'Industry is required'],
    ['monthlyBill', 'Approximate monthly electricity bill is required'],
    ['primaryObjective', 'Primary objective is required'],
  ]

  for (const [key, msg] of requiredFields) {
    if (typeof payload[key] !== 'string' || !payload[key].trim()) {
      errors.push(msg)
    }
  }

  if (payload.designation === 'Other' && !String(payload.designationOther || '').trim()) {
    errors.push('Please write your designation')
  }

  if (payload.workEmail && !EMAIL_REGEX.test(payload.workEmail.trim())) {
    errors.push('A valid work email address is required')
  }

  return errors
}

function formatWithOther(value, customText) {
  const custom = typeof customText === 'string' ? customText.trim() : ''
  return custom ? `${value} — ${custom}` : value
}

// ─── Sanitize user input to prevent HTML injection in emails ───
function escapeHtml(str) {
  if (str === null || str === undefined) return ''
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function renderSummaryRows(rows) {
  return rows
    .filter(([, value]) => Boolean(value))
    .map(([label, value], idx, arr) => {
      const border = idx < arr.length - 1 ? 'border-bottom: 1px solid #F0EBE5;' : ''
      return `
        <tr>
          <td style="padding: 12px 16px; ${border} font-weight: 600; color: #5D7052; width: 38%; vertical-align: top;">${escapeHtml(label)}</td>
          <td style="padding: 12px 16px; ${border} color: #2C2C24; white-space: pre-wrap;">${escapeHtml(value)}</td>
        </tr>
      `
    })
    .join('')
}

// ─── SMTP Transporter ───
function createTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw new Error('Missing SMTP environment variables (SMTP_HOST, SMTP_USER, SMTP_PASS)')
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: parseInt(SMTP_PORT || '587', 10),
    secure: false, // false for port 587 (STARTTLS)
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
    tls: {
      rejectUnauthorized: true,
    },
  })
}

// ─── Contact Email Templates ───
function buildAdminNotification({ name, email, company, phone, bill, location, message }) {
  const rowsHtml = renderSummaryRows([
    ['Name', name],
    ['Email', email],
    ['Phone', phone],
    ['Company', company],
    ['Location', location],
    ['Monthly Bill', bill],
    ['Message', message],
  ])

  return {
    subject: 'New Contact Form Submission',
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #FDFCF8; border: 1px solid #DED8CF; border-radius: 12px; overflow: hidden;">
        <div style="background: #5D7052; padding: 24px 32px;">
          <h1 style="margin: 0; color: #F3F4F1; font-size: 20px; font-weight: 600;">New Contact Form Submission</h1>
        </div>
        <div style="padding: 32px;">
          <table style="width: 100%; border-collapse: collapse;">${rowsHtml}</table>
        </div>
        <div style="padding: 16px 32px; background: #F0EBE5; text-align: center;">
          <p style="margin: 0; font-size: 12px; color: #78786C;">Sent from the Sun Sutra website contact form</p>
        </div>
      </div>
    `,
  }
}

function buildAutoReply({ name }) {
  const s = escapeHtml
  return {
    subject: 'We received your message',
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #FDFCF8; border: 1px solid #DED8CF; border-radius: 12px; overflow: hidden;">
        <div style="background: #5D7052; padding: 24px 32px;">
          <h1 style="margin: 0; color: #F3F4F1; font-size: 20px; font-weight: 600;">Sun Sutra</h1>
        </div>
        <div style="padding: 32px;">
          <p style="font-size: 16px; color: #2C2C24; margin-top: 0;">Hello ${s(name)},</p>
          <p style="font-size: 15px; color: #2C2C24; line-height: 1.7;">
            Thank you for contacting Sun Sutra. We have received your message and will get back to you shortly.
          </p>
          <p style="font-size: 15px; color: #2C2C24; line-height: 1.7;">
            Our team typically responds within 48 business hours. If your matter is urgent, please reach us directly at
            <a href="mailto:contact@sunsutragroup.com" style="color: #C18C5D; text-decoration: none;">contact@sunsutragroup.com</a>.
          </p>
          <hr style="border: 0; border-top: 1px solid #DED8CF; margin: 28px 0;" />
          <p style="font-size: 14px; color: #78786C; margin-bottom: 0;">
            Best regards,<br />
            <strong style="color: #2C2C24;">Sun Sutra Team</strong>
          </p>
        </div>
        <div style="padding: 16px 32px; background: #F0EBE5; text-align: center;">
          <p style="margin: 0; font-size: 12px; color: #78786C;">© ${new Date().getFullYear()} Sun Sutra Group. All rights reserved.</p>
        </div>
      </div>
    `,
  }
}

// ─── Event Registration Email Templates ───
function buildEventRegistrationAdminEmail(payload) {
  const {
    eventTitle,
    eventDate,
    fullName,
    workEmail,
    mobileNumber,
    companyName,
    designation,
    designationOther,
    industry,
    industryOther,
    monthlyBill,
    primaryObjective,
  } = payload

  const eventLabel = [eventTitle || 'Live Webinar', eventDate].filter(Boolean).join(' — ')
  const rowsHtml = renderSummaryRows([
    ['Event', eventLabel],
    ['Full Name', fullName],
    ['Work Email', workEmail],
    ['Mobile Number', mobileNumber],
    ['Company Name', companyName],
    ['Designation', formatWithOther(designation, designationOther)],
    ['Industry', formatWithOther(industry, industryOther)],
    ['Monthly Electricity Bill', monthlyBill],
    ['Primary Objective', primaryObjective],
  ])

  return {
    subject: `New Event Registration: ${fullName.trim()} (${companyName.trim()})`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 620px; margin: 0 auto; background: #FDFCF8; border: 1px solid #DED8CF; border-radius: 12px; overflow: hidden;">
        <div style="background: #1C1D20; padding: 24px 32px;">
          <h1 style="margin: 0; color: #F8F9FA; font-size: 20px; font-weight: 600;">New Event Registration</h1>
          <p style="margin: 6px 0 0; color: #C18C5D; font-size: 13px; font-weight: 600;">${escapeHtml(eventLabel)}</p>
        </div>
        <div style="padding: 28px 32px;">
          <table style="width: 100%; border-collapse: collapse;">${rowsHtml}</table>
        </div>
        <div style="padding: 16px 32px; background: #F0EBE5; text-align: center;">
          <p style="margin: 0; font-size: 12px; color: #78786C;">Submitted via Sun Sutra Event Registration Form</p>
        </div>
      </div>
    `,
  }
}

function buildEventRegistrationAttendeeEmail(payload) {
  const s = escapeHtml
  const {
    eventTitle,
    eventDate,
    fullName,
    companyName,
    designation,
    designationOther,
    industry,
    industryOther,
    monthlyBill,
    primaryObjective,
  } = payload
  const eventName = eventTitle || 'Sun Sutra Live Webinar'

  const rowsHtml = renderSummaryRows([
    ['Event', eventDate ? `${eventName} (${eventDate})` : eventName],
    ['Company', companyName],
    ['Designation', formatWithOther(designation, designationOther)],
    ['Industry', formatWithOther(industry, industryOther)],
    ['Monthly Electricity Bill', monthlyBill],
    ['Primary Objective', primaryObjective],
  ])

  return {
    subject: `Registration Confirmed: ${eventName}`,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #FDFCF8; border: 1px solid #DED8CF; border-radius: 12px; overflow: hidden;">
        <div style="background: #1C1D20; padding: 24px 32px;">
          <h1 style="margin: 0; color: #F8F9FA; font-size: 20px; font-weight: 600;">Sun Sutra — Registration Confirmed</h1>
        </div>
        <div style="padding: 32px;">
          <p style="font-size: 16px; color: #2C2C24; margin-top: 0;">Hello ${s(fullName)},</p>
          <p style="font-size: 15px; color: #2C2C24; line-height: 1.7;">
            Thank you for registering for <strong>${s(eventName)}</strong>${eventDate ? ` (${s(eventDate)})` : ''}.
            We have recorded your registration and will share joining details before the session.
          </p>
          <div style="margin: 24px 0; border: 1px solid #DED8CF; border-radius: 10px; overflow: hidden; background: #FFFFFF;">
            <table style="width: 100%; border-collapse: collapse;">${rowsHtml}</table>
          </div>
          <p style="font-size: 14px; color: #78786C; line-height: 1.6;">
            Questions ahead of the webinar? Reach us at
            <a href="mailto:contact@sunsutragroup.com" style="color: #C18C5D; text-decoration: none;">contact@sunsutragroup.com</a>.
          </p>
          <hr style="border: 0; border-top: 1px solid #DED8CF; margin: 24px 0;" />
          <p style="font-size: 14px; color: #78786C; margin-bottom: 0;">
            Best regards,<br />
            <strong style="color: #2C2C24;">Sun Sutra Team</strong>
          </p>
        </div>
        <div style="padding: 16px 32px; background: #F0EBE5; text-align: center;">
          <p style="margin: 0; font-size: 12px; color: #78786C;">© ${new Date().getFullYear()} Sun Sutra Group. All rights reserved.</p>
        </div>
      </div>
    `,
  }
}

// ─── API Handler ───
export default async function handler(req, res) {
  const origin = req.headers.origin || ''
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
  }
  res.setHeader('Access-Control-Allow-Credentials', 'true')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') {
    return res.status(204).end()
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' })
  }

  const bodyStr = JSON.stringify(req.body || {})
  if (bodyStr.length > MAX_PAYLOAD_BYTES) {
    return res.status(413).json({ success: false, error: 'Request payload too large' })
  }

  const payload = req.body || {}
  const isEventRegistration = payload.formType === 'event_registration'

  const validationErrors = isEventRegistration
    ? validateEventRegistrationInput(payload)
    : validateContactInput(payload)

  if (validationErrors.length > 0) {
    console.warn('[send-email] Validation failed:', validationErrors)
    return res.status(400).json({ success: false, errors: validationErrors })
  }

  const fromAddress = `"Sun Sutra" <${process.env.SMTP_USER}>`

  try {
    const transporter = createTransporter()
    await transporter.verify()
    console.log('[send-email] SMTP connection verified successfully')

    const recipientEmail = isEventRegistration
      ? payload.workEmail.trim()
      : payload.email.trim()

    const adminEmail = isEventRegistration
      ? buildEventRegistrationAdminEmail(payload)
      : buildAdminNotification(payload)

    const replyEmail = isEventRegistration
      ? buildEventRegistrationAttendeeEmail(payload)
      : buildAutoReply(payload)

    const [adminResult, replyResult] = await Promise.all([
      transporter.sendMail({
        from: fromAddress,
        to: process.env.SMTP_USER,
        replyTo: recipientEmail,
        subject: adminEmail.subject,
        html: adminEmail.html,
      }),
      transporter.sendMail({
        from: fromAddress,
        to: recipientEmail,
        subject: replyEmail.subject,
        html: replyEmail.html,
      }),
    ])

    console.log('[send-email] Admin notification sent:', adminResult.messageId)
    console.log('[send-email] Confirmation sent to:', recipientEmail, '—', replyResult.messageId)

    return res.status(200).json({
      success: true,
      message: 'Emails sent successfully',
    })
  } catch (error) {
    console.error('[send-email] SMTP Error:', {
      code: error.code,
      command: error.command,
      message: error.message,
    })

    return res.status(500).json({
      success: false,
      error: 'Failed to send email. Please try again later.',
    })
  }
}
