import { Link } from 'react-router-dom'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { UPCOMING_EVENT } from '../config/events'
import EventRegistrationForm from '../components/EventRegistrationForm'

const ATTENDEE_GAINS = [
  'Compare PPA, rooftop solar, and open-access procurement economics',
  'Understand eligibility and savings potential across monthly bill tiers',
  "Get practical answers directly from Sun Sutra's energy procurement team",
]

export default function EventRegistrationPage() {
  return (
    <section className="erp-split-stage" aria-label="Event registration">
      {/* Left Dark Architectural Rail */}
      <aside className="erp-dark-rail">
        <div className="erp-rail-sticky">
          <Link to="/#ongoing-events" className="erp-back-link">
            <ArrowLeft size={15} strokeWidth={2.2} aria-hidden="true" />
            <span>Ongoing Events</span>
          </Link>

          <div className="erp-rail-identity">
            <div className="erp-poster-frame">
              <img
                src={UPCOMING_EVENT.posterSrc}
                alt={UPCOMING_EVENT.posterAlt}
                width={1920}
                height={1080}
                className="erp-poster-img"
              />
            </div>

            <div className="erp-rail-copy">
              <h1 className="erp-event-title">{UPCOMING_EVENT.title}</h1>

              <p className="erp-event-lead">
                Practical guidance for I&amp;C and MSME leaders reducing industrial power costs with solar, wind PPAs, and open access.
              </p>
            </div>
          </div>

          <ul className="erp-gains-list">
            {ATTENDEE_GAINS.map((item) => (
              <li key={item}>
                <span className="erp-gain-dot" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="erp-trust-row">
            <ShieldCheck size={15} strokeWidth={2.1} aria-hidden="true" />
            <span>Registration takes under 60 seconds · Confidential details</span>
          </div>
        </div>
      </aside>

      {/* Right Crisp White Registration Sheet */}
      <div className="erp-form-sheet">
        <div className="erp-sheet-inner">
          <EventRegistrationForm event={UPCOMING_EVENT} />

          {/* Preserved Event Highlights & Trust Reassurance on Tablet/Mobile */}
          <div className="erp-mobile-highlights">
            <h3 className="erp-mobile-highlights-title">What You Will Gain</h3>
            <ul className="erp-mobile-gains-list">
              {ATTENDEE_GAINS.map((item) => (
                <li key={item}>
                  <span className="erp-gain-dot" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="erp-mobile-trust-row">
              <ShieldCheck size={15} strokeWidth={2.1} aria-hidden="true" />
              <span>Registration takes under 60 seconds · Confidential details</span>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .erp-split-stage {
          display: grid;
          grid-template-columns: minmax(380px, 460px) minmax(0, 1fr);
          min-height: calc(100vh - 84px);
          background: var(--surface);
          position: relative;
          z-index: 2;
        }

        .erp-dark-rail {
          background: #141619;
          color: #f8f9fa;
          padding: clamp(1.5rem, 2.5vw, 2.25rem) clamp(1.5rem, 2.8vw, 2.35rem);
          display: flex;
          flex-direction: column;
          border-right: 1px solid rgba(255, 255, 255, 0.08);
        }

        .erp-dark-rail ::selection {
          background: rgba(193, 140, 93, 0.32);
          color: #ffffff;
        }

        .erp-rail-sticky {
          position: sticky;
          top: 96px;
          display: flex;
          flex-direction: column;
        }

        .erp-back-link {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          align-self: flex-start;
          font-family: var(--ff-display);
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #cbd5e1;
          text-decoration: none;
          margin-bottom: 0.95rem;
          transition: color 0.2s ease;
        }

        .erp-back-link svg {
          transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .erp-back-link:hover {
          color: #ffffff;
        }

        .erp-back-link:hover svg {
          transform: translateX(-3px);
        }

        .erp-back-link:focus-visible {
          outline: none;
          box-shadow: 0 0 0 2px #141619, 0 0 0 4px #c18c5d;
          border-radius: 6px;
        }

        .erp-rail-identity {
          display: flex;
          flex-direction: column;
        }

        .erp-poster-frame {
          width: 100%;
          aspect-ratio: 16 / 9;
          border-radius: 16px;
          overflow: hidden;
          background: var(--background);
          border: 1px solid rgba(255, 255, 255, 0.16);
          margin-bottom: 1rem;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .erp-poster-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.55s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .erp-poster-frame:hover .erp-poster-img {
          transform: scale(1.02);
        }

        .erp-rail-copy {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
        }

        .erp-event-title {
          font-family: var(--ff-display);
          font-size: clamp(1.75rem, 2.5vw, 2.2rem);
          font-weight: 800;
          line-height: 1.08;
          letter-spacing: -0.025em;
          color: #ffffff;
          margin: 0.2rem 0 0.5rem;
          text-wrap: balance;
        }

        .erp-event-lead {
          font-family: var(--ff-body);
          font-size: 0.9rem;
          line-height: 1.54;
          color: #cbd5e1;
          max-width: 44ch;
          margin: 0 0 1rem;
        }

        .erp-gains-list {
          list-style: none;
          padding: 0.95rem 0 0;
          margin: 0;
          border-top: 1px solid rgba(255, 255, 255, 0.12);
          display: flex;
          flex-direction: column;
          gap: 0.58rem;
        }

        .erp-gains-list li {
          display: flex;
          align-items: flex-start;
          gap: 0.65rem;
          font-family: var(--ff-body);
          font-size: 0.85rem;
          line-height: 1.44;
          color: #cbd5e1;
        }

        .erp-gain-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #10b981;
          margin-top: 0.38rem;
          flex-shrink: 0;
        }

        .erp-trust-row {
          display: flex;
          align-items: center;
          gap: 0.55rem;
          margin-top: 1rem;
          padding-top: 0.9rem;
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          font-family: var(--ff-body);
          font-size: 0.8rem;
          font-weight: 500;
          color: #cbd5e1;
        }

        .erp-trust-row svg {
          color: #10b981;
          flex-shrink: 0;
        }

        .erp-form-sheet {
          background: var(--surface);
          padding: clamp(2rem, 3.8vw, 3.25rem) clamp(1.5rem, 4.2vw, 4rem);
          display: flex;
          justify-content: center;
        }

        .erp-sheet-inner {
          width: 100%;
          max-width: 720px;
          display: flex;
          flex-direction: column;
        }

        .erp-mobile-highlights {
          display: none;
        }

        @media (max-width: 960px) {
          .erp-split-stage {
            grid-template-columns: 1fr;
            min-height: auto;
          }

          .erp-dark-rail {
            padding: 1.35rem clamp(1.25rem, 4vw, 2rem);
            border-right: none;
            border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          }

          .erp-rail-sticky {
            position: static;
          }

          .erp-back-link {
            margin-bottom: 0.9rem;
          }

          .erp-rail-identity {
            display: grid;
            grid-template-columns: 128px minmax(0, 1fr);
            gap: 1.05rem;
            align-items: center;
          }

          .erp-poster-frame {
            aspect-ratio: 16 / 9;
            margin-bottom: 0;
            border-radius: 12px;
          }

          .erp-event-title {
            font-size: clamp(1.45rem, 4vw, 1.85rem);
            margin: 0 0 0.3rem;
          }

          .erp-event-lead {
            font-size: 0.88rem;
            margin: 0;
          }

          .erp-gains-list,
          .erp-trust-row {
            display: none;
          }

          .erp-form-sheet {
            padding: 1.75rem clamp(1.25rem, 4vw, 2rem) 2.5rem;
          }

          .erp-mobile-highlights {
            display: block;
            margin-top: 2rem;
            padding: 1.25rem 1.35rem;
            border-radius: 16px;
            border: 1px solid var(--border);
            background: var(--background);
          }

          .erp-mobile-highlights-title {
            font-family: var(--ff-display);
            font-size: 0.95rem;
            font-weight: 700;
            color: var(--foreground);
            margin: 0 0 0.75rem;
          }

          .erp-mobile-gains-list {
            list-style: none;
            padding: 0;
            margin: 0 0 1rem;
            display: flex;
            flex-direction: column;
            gap: 0.6rem;
          }

          .erp-mobile-gains-list li {
            display: flex;
            align-items: flex-start;
            gap: 0.6rem;
            font-family: var(--ff-body);
            font-size: 0.87rem;
            line-height: 1.48;
            color: #434950;
          }

          .erp-mobile-trust-row {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            padding-top: 0.85rem;
            border-top: 1px solid var(--border);
            font-family: var(--ff-body);
            font-size: 0.82rem;
            font-weight: 500;
            color: #434950;
          }

          .erp-mobile-trust-row svg {
            color: #059669;
            flex-shrink: 0;
          }
        }

        @media (max-width: 540px) {
          .erp-rail-identity {
            grid-template-columns: 96px minmax(0, 1fr);
            gap: 0.85rem;
            align-items: start;
          }

          .erp-poster-frame {
            aspect-ratio: 16 / 9;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .erp-back-link {
            transition: color 0.14s ease;
          }

          .erp-back-link svg,
          .erp-poster-img {
            transition: none;
          }

          .erp-back-link:hover svg,
          .erp-poster-frame:hover .erp-poster-img {
            transform: none;
          }
        }
      `}</style>
    </section>
  )
}
