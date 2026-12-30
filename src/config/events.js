/**
 * Centralized event configuration & registration form options.
 *
 * To update the Ongoing Events section when details change,
 * edit the values in this file:
 *   1. WEBINAR_REGISTRATION_URL — Internal route ('/event-registration') or external URL.
 *   2. UPCOMING_EVENT.date      — Confirmed date (and time if available).
 *   3. UPCOMING_EVENT.posterSrc — Path to the poster inside /public/assets/events/.
 *
 * The event card automatically switches from "Registration opening soon" to an active
 * "Register Now" button when WEBINAR_REGISTRATION_URL is configured.
 */

export const WEBINAR_REGISTRATION_URL = '/event-registration'

export const UPCOMING_EVENT = {
  id: 'live-webinar',
  sectionHeading: 'Ongoing Events',
  label: 'LIVE WEBINAR',
  title: 'Stop Electricity Cost Leakage',
  date: '7 January 2027 · 11:00 AM IST',
  description:
    'How Manufacturers & MSMEs Are Cutting Power Costs with Renewable Energy. Hosted by Aryan Dhangar, Founder, Sun Sutra Group.',
  posterSrc: '/assets/events/stop-electricity-cost-leakage-webinar.jpg',
  posterAlt:
    'Sun Sutra Live Webinar: Stop Electricity Cost Leakage — 7 January 2027 at 11:00 AM IST with Aryan Dhangar',
  registrationUrl: WEBINAR_REGISTRATION_URL,
}

export const EVENT_FORM_OPTIONS = {
  designations: [
    'Owner / Founder / Director',
    'Plant / Operations Head',
    'Finance / Procurement',
    'Other',
  ],
  industries: [
    'Manufacturing',
    'Real Estate / Construction',
    'Commercial / Other',
  ],
  monthlyBills: [
    'Below ₹1 lakh',
    '₹1–5 lakh',
    '₹5–20 lakh',
    'Above ₹20 lakh',
    'Not sure',
  ],
  primaryObjectives: [
    'Reduce electricity costs',
    'Explore solar / wind Power Purchase Agreements (PPAs)',
    'Explore rooftop solar installation',
    'Understand renewable energy procurement options',
  ],
}

export function isInternalRegistrationPath(url) {
  if (typeof url !== 'string') return false
  const trimmed = url.trim()
  return trimmed.startsWith('/') && !trimmed.startsWith('//')
}

export function isRegistrationUrlConfigured(url) {
  if (typeof url !== 'string') return false
  const trimmed = url.trim()
  if (!trimmed) return false
  if (isInternalRegistrationPath(trimmed)) return true
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}
