import { createPortal } from 'react-dom'
import { Calendar } from 'lucide-react'
import { UPCOMING_EVENT } from '../config/events'

export default function FloatingEventButton() {
  const handleClick = () => {
    const target = document.getElementById('ongoing-events')
    if (!target) return

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    target.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label={`Upcoming Event: scroll to ${UPCOMING_EVENT.title} in ${UPCOMING_EVENT.sectionHeading}`}
        className="floating-event-shortcut"
      >
        <span className="floating-event-icon-wrap" aria-hidden="true">
          <Calendar size={18} strokeWidth={2.2} />
          <span className="floating-event-status-dot" />
        </span>
        <span className="floating-event-label">Upcoming Event</span>
      </button>

      <style>{`
        .floating-event-shortcut {
          position: fixed;
          right: max(1.5rem, calc(env(safe-area-inset-right, 0px) + 1rem));
          bottom: max(1.5rem, calc(env(safe-area-inset-bottom, 0px) + 1rem));
          z-index: 40;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.65rem;
          height: 50px;
          padding: 0 20px 0 16px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-radius: 9999px;
          background: var(--primary);
          color: var(--primary-foreground);
          font-family: var(--ff-display);
          font-size: 0.78rem;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          white-space: nowrap;
          cursor: pointer;
          box-shadow: 0 14px 32px rgba(28, 29, 32, 0.28), 0 4px 12px rgba(28, 29, 32, 0.14);
          transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1),
                      box-shadow 0.25s cubic-bezier(0.16, 1, 0.3, 1),
                      background-color 0.25s ease,
                      opacity 0.25s ease;
        }

        .floating-event-shortcut:hover {
          transform: translateY(-3px) scale(1.02);
          box-shadow: 0 20px 40px rgba(28, 29, 32, 0.34), 0 8px 18px rgba(28, 29, 32, 0.18);
          background: #282a2f;
        }

        .floating-event-shortcut:active {
          transform: translateY(-1px) scale(0.99);
        }

        .floating-event-shortcut:focus-visible {
          outline: none;
          box-shadow: 0 0 0 3px var(--background),
                      0 0 0 5px var(--secondary),
                      0 18px 36px rgba(28, 29, 32, 0.32);
        }

        .floating-event-icon-wrap {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .floating-event-status-dot {
          position: absolute;
          top: -3px;
          right: -4px;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #10b981;
          border: 1.5px solid var(--primary);
        }

        /* Hide gracefully when the full-screen mobile navigation drawer is open */
        body:has(.mobile-nav-drawer.open) .floating-event-shortcut {
          opacity: 0;
          pointer-events: none;
        }

        @media (max-width: 640px) {
          .floating-event-shortcut {
            right: max(1rem, calc(env(safe-area-inset-right, 0px) + 0.75rem));
            bottom: max(1rem, calc(env(safe-area-inset-bottom, 0px) + 0.75rem));
            width: 52px;
            height: 52px;
            padding: 0;
            gap: 0;
          }

          .floating-event-label {
            display: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .floating-event-shortcut {
            transition: opacity 0.2s ease;
          }

          .floating-event-shortcut:hover,
          .floating-event-shortcut:active {
            transform: none;
          }
        }
      `}</style>
    </>,
    document.body
  )
}

