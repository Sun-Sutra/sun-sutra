import { Link } from 'react-router-dom'
import { ArrowRight, Calendar, Clock, ExternalLink } from 'lucide-react'
import {
  UPCOMING_EVENT,
  isInternalRegistrationPath,
  isRegistrationUrlConfigured,
} from '../config/events'
import { SectionHeading, SectionLabel, container, sectionPad } from './utils'

export default function OngoingEvents() {
  const isRegistrationOpen = isRegistrationUrlConfigured(UPCOMING_EVENT.registrationUrl)
  const registrationUrl = isRegistrationOpen ? UPCOMING_EVENT.registrationUrl.trim() : ''
  const isInternalRoute = isInternalRegistrationPath(registrationUrl)

  return (
    <section
      id="ongoing-events"
      aria-labelledby="ongoing-events-heading"
      className="ongoing-events-section"
      style={{
        ...sectionPad,
        background: 'transparent',
        borderTop: '1px solid var(--border)',
      }}
    >
      <div style={container}>
        <div className="ongoing-events-header">
          <SectionLabel>Featured Announcement</SectionLabel>
          <SectionHeading
            id="ongoing-events-heading"
            style={{
              fontFamily: 'var(--ff-display)',
              fontWeight: 800,
              marginBottom: 0,
            }}
          >
            {UPCOMING_EVENT.sectionHeading}
          </SectionHeading>
        </div>

        <article className="ongoing-event-card" aria-labelledby="featured-event-title">
          {/* Poster visual (left on desktop, top on mobile) */}
          <div className="ongoing-event-poster-frame">
            <img
              src={UPCOMING_EVENT.posterSrc}
              alt={UPCOMING_EVENT.posterAlt}
              width={1920}
              height={1080}
              loading="eager"
              decoding="async"
              className="ongoing-event-poster-img"
            />
          </div>

          {/* Event details (right on desktop, below poster on mobile) */}
          <div className="ongoing-event-content">
            <div className="ongoing-event-badge">
              <span className="ongoing-event-dot" aria-hidden="true" />
              <span>{UPCOMING_EVENT.label}</span>
            </div>

            <h3 id="featured-event-title" className="ongoing-event-title">
              {UPCOMING_EVENT.title}
            </h3>

            <div className="ongoing-event-date">
              <Calendar size={17} strokeWidth={2.2} aria-hidden="true" />
              <span>{UPCOMING_EVENT.date}</span>
            </div>

            <p className="ongoing-event-desc">{UPCOMING_EVENT.description}</p>

            <div className="ongoing-event-actions">
              {isRegistrationOpen ? (
                isInternalRoute ? (
                  <Link to={registrationUrl} className="ongoing-event-cta">
                    <span>Register Now</span>
                    <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
                  </Link>
                ) : (
                  <a
                    href={registrationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ongoing-event-cta"
                  >
                    <span>Register Now</span>
                    <ExternalLink size={16} strokeWidth={2.2} aria-hidden="true" />
                    <span className="ongoing-sr-only"> (opens in a new tab)</span>
                  </a>
                )
              ) : (
                <div
                  role="status"
                  aria-live="polite"
                  className="ongoing-event-pending"
                >
                  <Clock size={16} strokeWidth={2.2} aria-hidden="true" />
                  <span>Registration opening soon</span>
                </div>
              )}
            </div>
          </div>
        </article>
      </div>

      <style>{`
        .ongoing-events-section {
          scroll-margin-top: clamp(92px, 10vw, 112px);
        }

        .ongoing-events-header {
          margin-bottom: clamp(1.75rem, 3.5vw, 2.75rem);
        }

        .ongoing-event-card {
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
          gap: clamp(1.75rem, 4vw, 3.5rem);
          align-items: center;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 36px;
          padding: clamp(1.25rem, 2.6vw, 2.25rem);
          box-shadow: var(--shadow-card);
          transition: box-shadow 0.32s cubic-bezier(0.16, 1, 0.3, 1),
                      border-color 0.25s ease;
        }

        .ongoing-event-card:hover {
          box-shadow: var(--shadow-float);
          border-color: rgba(28, 29, 32, 0.2);
        }

        .ongoing-event-poster-frame {
          position: relative;
          width: 100%;
          aspect-ratio: 16 / 9;
          border-radius: 24px;
          overflow: hidden;
          background: var(--background);
          border: 1px solid rgba(28, 29, 32, 0.08);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .ongoing-event-poster-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.55s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .ongoing-event-card:hover .ongoing-event-poster-img {
          transform: scale(1.02);
        }

        .ongoing-event-content {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          padding: 0.25rem 0.5rem 0.25rem 0;
          min-width: 0;
        }

        .ongoing-event-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.55rem;
          padding: 0.42rem 0.95rem;
          border-radius: 9999px;
          background: rgba(16, 185, 129, 0.09);
          border: 1px solid rgba(16, 185, 129, 0.28);
          color: #065f46;
          font-family: var(--ff-display);
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          margin-bottom: 1.25rem;
        }

        .ongoing-event-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #10b981;
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2);
          animation: ongoingPulse 2.4s ease-in-out infinite;
          flex-shrink: 0;
        }

        .ongoing-event-title {
          font-family: var(--ff-display);
          font-size: clamp(1.9rem, 3.3vw, 2.65rem);
          font-weight: 800;
          line-height: 1.12;
          letter-spacing: -0.025em;
          color: var(--foreground);
          margin: 0 0 1.1rem;
        }

        .ongoing-event-date {
          display: inline-flex;
          align-items: center;
          gap: 0.55rem;
          padding: 0.5rem 1rem;
          border-radius: 9999px;
          background: var(--background);
          border: 1px solid var(--border);
          color: var(--foreground);
          font-family: var(--ff-body);
          font-size: 0.92rem;
          font-weight: 600;
          margin-bottom: 1.35rem;
        }

        .ongoing-event-date svg {
          color: var(--secondary);
          flex-shrink: 0;
        }

        .ongoing-event-desc {
          font-family: var(--ff-body);
          font-size: clamp(0.98rem, 1.4vw, 1.08rem);
          line-height: 1.72;
          color: var(--muted-foreground);
          max-width: 46ch;
          margin: 0 0 2rem;
        }

        .ongoing-event-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 1rem;
          width: 100%;
        }

        .ongoing-event-cta {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.6rem;
          padding: 15px 30px;
          border-radius: 9999px;
          background: var(--primary);
          color: var(--primary-foreground);
          font-family: var(--ff-display);
          font-size: 0.88rem;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          text-decoration: none;
          box-shadow: var(--shadow-soft);
          transition: transform 0.14s cubic-bezier(0.16, 1, 0.3, 1),
                      box-shadow 0.24s cubic-bezier(0.16, 1, 0.3, 1),
                      background-color 0.2s ease;
        }

        .ongoing-event-cta svg {
          transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .ongoing-event-cta:hover {
          background: #2b2d32;
          box-shadow: var(--shadow-deep);
        }

        .ongoing-event-cta:hover svg {
          transform: translateX(3px);
        }

        .ongoing-event-cta:active {
          transform: scale(0.985);
        }

        .ongoing-event-pending {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.6rem;
          padding: 14px 26px;
          border-radius: 9999px;
          background: var(--muted);
          border: 1px solid var(--border);
          color: var(--muted-foreground);
          font-family: var(--ff-display);
          font-size: 0.84rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          cursor: default;
          user-select: none;
        }

        .ongoing-sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }

        @keyframes ongoingPulse {
          0%, 100% { box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2); }
          50% { box-shadow: 0 0 0 6px rgba(16, 185, 129, 0.06); }
        }

        @media (max-width: 900px) {
          .ongoing-event-card {
            grid-template-columns: 1fr;
            gap: 1.5rem;
            border-radius: 28px;
          }

          .ongoing-event-poster-frame {
            border-radius: 20px;
          }

          .ongoing-event-content {
            padding: 0 0.25rem 0.5rem;
          }
        }

        @media (max-width: 640px) {
          .ongoing-event-card {
            padding: 1rem;
            border-radius: 22px;
            gap: 1.35rem;
          }

          .ongoing-event-poster-frame {
            border-radius: 16px;
          }

          .ongoing-event-desc {
            margin-bottom: 1.5rem;
          }

          .ongoing-event-cta,
          .ongoing-event-pending {
            width: 100%;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ongoing-event-card,
          .ongoing-event-cta {
            transition: background-color 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease;
          }

          .ongoing-event-poster-img,
          .ongoing-event-cta svg {
            transition: none;
          }

          .ongoing-event-card:hover .ongoing-event-poster-img,
          .ongoing-event-cta:hover svg,
          .ongoing-event-cta:active {
            transform: none;
          }

          .ongoing-event-dot {
            animation: none;
          }
        }
      `}</style>
    </section>
  )
}

