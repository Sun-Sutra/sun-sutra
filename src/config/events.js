/**
 * Centralized event configuration.
 *
 * To update the Ongoing Events section when details are finalized,
 * edit the values in this file only:
 *   1. WEBINAR_REGISTRATION_URL — Paste the live Google Form URL here.
 *   2. UPCOMING_EVENT.date      — Replace with the confirmed date (and time if available).
 *   3. UPCOMING_EVENT.posterSrc — Swap the path to the final poster inside /public/assets/events/.
 *
 * The event card automatically switches from "Registration opening soon" to an active
 * "Register Now" button as soon as a valid http(s) URL is set in WEBINAR_REGISTRATION_URL.
 */

export const WEBINAR_REGISTRATION_URL = ''

export const UPCOMING_EVENT = {
  id: 'live-webinar',
  sectionHeading: 'Ongoing Events',
  label: 'LIVE WEBINAR',
  title: 'Live Webinar',
  date: '7 January (Tentative)',
  description: 'Join us for an upcoming live webinar. Register now to secure your spot.',
  posterSrc: '/assets/events/live-webinar-poster.svg',
  posterAlt: 'Live Webinar scheduled for 7 January (Tentative Date)',
  registrationUrl: WEBINAR_REGISTRATION_URL,
}

export function isRegistrationUrlConfigured(url) {
  if (typeof url !== 'string') return false
  const trimmed = url.trim()
  if (!trimmed) return false
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

