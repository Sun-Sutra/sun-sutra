import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Calendar, Check, CheckCircle2, Copy, Mail, Share2, X } from 'lucide-react'

export default function EventRegistrationModal({
  open,
  onClose,
  event,
  record,
  emailDispatched,
}) {
  const dialogRef = useRef(null)
  const copyTimerRef = useRef(null)
  const closeTimerRef = useRef(null)
  const [copiedLink, setCopiedLink] = useState(false)
  const [isClosing, setIsClosing] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return undefined

    if (open) {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current)
        closeTimerRef.current = null
      }
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal()
      } else {
        dialog.setAttribute('open', '')
      }
    } else if (dialog.open) {
      dialog.close()
    }

    return undefined
  }, [open, record])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    }
  }, [])

  if (!record) return null

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/event-registration`
      : 'https://sunsutragroup.com/event-registration'

  const shareTitle = `${event.title} — Sun Sutra`
  const shareText = `I just registered for Sun Sutra's ${event.title} (${event.date}) on reducing electricity costs, solar/wind PPAs, rooftop solar, and renewable energy procurement. Register here:`
  const supportsNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  const handleImmediateClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    setIsClosing(false)
    setCopiedLink(false)
    onClose()
  }

  const handleClose = () => {
    if (isClosing) return
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReducedMotion) {
      handleImmediateClose()
      return
    }

    setIsClosing(true)
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null
      setIsClosing(false)
      setCopiedLink(false)
      onClose()
    }, 170)
  }

  const handleCancel = (e) => {
    e.preventDefault()
    handleClose()
  }

  const handleBackdropClick = (e) => {
    if (e.target === dialogRef.current) {
      handleClose()
    }
  }

  const handleCopyShareLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl)
      } else {
        const temp = document.createElement('textarea')
        temp.value = shareUrl
        temp.setAttribute('readonly', '')
        temp.style.position = 'absolute'
        temp.style.left = '-9999px'
        document.body.appendChild(temp)
        temp.select()
        document.execCommand('copy')
        document.body.removeChild(temp)
      }
      setCopiedLink(true)
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
      copyTimerRef.current = setTimeout(() => setCopiedLink(false), 2500)
    } catch (err) {
      console.warn('Clipboard copy failed:', err)
    }
  }

  const handleNativeShare = async () => {
    if (!supportsNativeShare) return
    try {
      await navigator.share({
        title: shareTitle,
        text: shareText,
        url: shareUrl,
      })
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.warn('Native share failed:', err)
      }
    }
  }

  const shareChannels = [
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      href: `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`,
      external: true,
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12.04 2a9.9 9.9 0 0 0-8.48 15.02L2 22l5.12-1.52A9.92 9.92 0 1 0 12.04 2m5.81 13.97c-.24.69-1.42 1.32-1.97 1.4-.52.08-1.19.11-1.92-.12-.44-.14-1.01-.33-1.74-.64-3.06-1.32-5.06-4.43-5.21-4.63-.15-.21-1.24-1.65-1.24-3.15s.78-2.24 1.06-2.54c.28-.3.61-.38.82-.38h.59c.19 0 .45-.07.7.54.26.63.88 2.16.96 2.32.08.16.13.35.02.56-.11.21-.16.34-.32.52-.15.18-.33.4-.47.54-.16.16-.32.33-.14.65.18.31.82 1.35 1.76 2.19 1.21 1.08 2.23 1.41 2.54 1.57.32.16.5.13.69-.08.19-.21.79-.92 1-1.24.21-.31.42-.26.71-.16.29.11 1.85.87 2.17 1.03.32.16.53.24.61.37.08.13.08.76-.16 1.45" />
        </svg>
      ),
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
      external: true,
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
        </svg>
      ),
    },
    {
      id: 'x',
      label: 'X',
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`,
      external: true,
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      ),
    },
    {
      id: 'email',
      label: 'Email',
      href: `mailto:?subject=${encodeURIComponent(`Join me at Sun Sutra's ${event.title}`)}&body=${encodeURIComponent(`${shareText}\n\n${shareUrl}`)}`,
      external: false,
      icon: <Mail size={16} strokeWidth={2} aria-hidden="true" />,
    },
  ]

  return (
    <dialog
      ref={dialogRef}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      aria-labelledby="ss-reg-modal-title"
      aria-describedby="ss-reg-modal-desc"
      className={`ss-reg-dialog ${isClosing ? 'is-closing' : ''}`}
    >
      <div className="ss-reg-shell">
        <div className="ss-reg-header">
          <div className="ss-reg-heading-row">
            <h2 id="ss-reg-modal-title" className="ss-reg-title">
              <CheckCircle2 size={24} strokeWidth={2.3} className="ss-reg-check" aria-hidden="true" />
              <span>Registration Completed</span>
            </h2>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close registration dialog"
              className="ss-reg-close"
            >
              <X size={18} strokeWidth={2.1} aria-hidden="true" />
            </button>
          </div>

          <p id="ss-reg-modal-desc" className="ss-reg-desc">
            Thank you, <strong>{record.fullName}</strong>. Your seat for{' '}
            <strong>{event.title}</strong> is confirmed
            {emailDispatched
              ? ` and confirmation has been sent to `
              : ` under `}
            <strong className="ss-reg-email">{record.workEmail}</strong>.
          </p>

          <div className="ss-reg-details-bar">
            <span className="ss-reg-detail-item">
              <Calendar size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>{event.date}</span>
            </span>
            <span className="ss-reg-detail-sep" aria-hidden="true">·</span>
            <span className="ss-reg-detail-item">{record.companyName}</span>
            <span className="ss-reg-detail-sep" aria-hidden="true">·</span>
            <span className="ss-reg-detail-item">{record.designation}</span>
          </div>
        </div>

        <div className="ss-reg-share-section">
          <h3 className="ss-reg-share-heading">Share with others</h3>
          <p className="ss-reg-share-copy">
            Invite plant heads, finance leads, or colleagues evaluating renewable energy options.
          </p>

          <div className="ss-reg-copy-bar">
            <span className="ss-reg-copy-url" title={shareUrl}>
              {shareUrl}
            </span>
            <button
              type="button"
              onClick={handleCopyShareLink}
              aria-live="polite"
              className={`ss-reg-copy-btn ${copiedLink ? 'is-copied' : ''}`}
            >
              {copiedLink ? (
                <>
                  <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy size={14} strokeWidth={2.1} aria-hidden="true" />
                  <span>Copy link</span>
                </>
              )}
            </button>
          </div>

          <div className="ss-reg-channels" role="group" aria-label="Share registration link">
            {shareChannels.map((channel) => (
              <a
                key={channel.id}
                href={channel.href}
                target={channel.external ? '_blank' : undefined}
                rel={channel.external ? 'noopener noreferrer' : undefined}
                className="ss-reg-channel-btn"
              >
                {channel.icon}
                <span>{channel.label}</span>
              </a>
            ))}
          </div>

          {supportsNativeShare && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="ss-reg-native-btn"
            >
              <Share2 size={15} strokeWidth={2.1} aria-hidden="true" />
              <span>More sharing options</span>
            </button>
          )}
        </div>

        <footer className="ss-reg-footer">
          <button type="button" onClick={handleClose} className="ss-reg-btn-secondary">
            View Summary
          </button>
          <Link to="/" onClick={handleImmediateClose} className="ss-reg-btn-primary">
            <ArrowLeft size={15} strokeWidth={2.2} aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </footer>
      </div>

      <style>{modalStyles}</style>
    </dialog>
  )
}

const modalStyles = `
  body:has(dialog.ss-reg-dialog[open]) {
    overflow: hidden;
  }

  dialog.ss-reg-dialog {
    margin: auto;
    padding: 0;
    width: min(560px, calc(100vw - 2rem));
    max-width: none;
    max-height: calc(100dvh - 2rem);
    border: 1px solid var(--border);
    border-radius: 32px;
    background: var(--surface);
    color: var(--foreground);
    box-shadow: 0 32px 64px -16px rgba(28, 29, 32, 0.24),
                0 12px 24px -8px rgba(28, 29, 32, 0.12);
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: var(--border) transparent;
    animation: ssDialogEnter 0.28s cubic-bezier(0.16, 1, 0.3, 1);
  }

  dialog.ss-reg-dialog.is-closing {
    animation: ssDialogExit 0.17s cubic-bezier(0.4, 0, 1, 1) forwards;
    pointer-events: none;
  }

  dialog.ss-reg-dialog::-webkit-scrollbar {
    width: 6px;
  }

  dialog.ss-reg-dialog::-webkit-scrollbar-thumb {
    background: var(--border);
    border-radius: 9999px;
  }

  dialog.ss-reg-dialog ::selection {
    background: rgba(193, 140, 93, 0.22);
    color: var(--foreground);
  }

  dialog.ss-reg-dialog::backdrop {
    background: rgba(28, 29, 32, 0.56);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    animation: ssBackdropEnter 0.22s ease;
  }

  dialog.ss-reg-dialog.is-closing::backdrop {
    animation: ssBackdropExit 0.17s ease forwards;
  }

  .ss-reg-shell {
    padding: clamp(1.75rem, 3.5vw, 2.25rem);
    text-align: left;
  }

  .ss-reg-header {
    padding-bottom: 1.4rem;
    border-bottom: 1px solid var(--border);
  }

  .ss-reg-heading-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 0.7rem;
  }

  .ss-reg-title {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    font-family: var(--ff-display);
    font-size: clamp(1.45rem, 2.6vw, 1.85rem);
    font-weight: 800;
    line-height: 1.15;
    letter-spacing: -0.025em;
    color: var(--foreground);
    text-wrap: balance;
    margin: 0;
  }

  .ss-reg-check {
    color: #059669;
    flex-shrink: 0;
    animation: ssCheckPop 0.36s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .ss-reg-close {
    width: 40px;
    height: 40px;
    border-radius: 9999px;
    border: 1px solid var(--border);
    background: var(--background);
    color: var(--foreground);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    transition: background-color 0.16s ease, border-color 0.16s ease, transform 0.12s ease;
  }

  .ss-reg-close:hover {
    background: var(--muted);
    border-color: rgba(28, 29, 32, 0.24);
  }

  .ss-reg-close:active {
    transform: scale(0.95);
  }

  .ss-reg-close:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--primary);
  }

  .ss-reg-desc {
    font-family: var(--ff-body);
    font-size: 0.96rem;
    line-height: 1.62;
    color: #4b525a;
    max-width: 58ch;
    margin: 0 0 1.15rem;
  }

  .ss-reg-desc strong {
    color: var(--foreground);
    font-weight: 600;
  }

  .ss-reg-email {
    word-break: break-word;
  }

  .ss-reg-details-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem 0.6rem;
    padding: 0.65rem 0.95rem;
    border-radius: 12px;
    border: 1px solid var(--border);
    background: var(--background);
    font-family: var(--ff-body);
    font-size: 0.84rem;
    font-weight: 500;
    color: #434950;
  }

  .ss-reg-detail-item {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
  }

  .ss-reg-detail-item svg {
    color: var(--secondary);
    flex-shrink: 0;
  }

  .ss-reg-detail-sep {
    color: #8a929a;
  }

  /* Share Section: strictly more space above heading than below */
  .ss-reg-share-section {
    padding-top: 1.5rem;
    padding-bottom: 1.5rem;
  }

  .ss-reg-share-heading {
    font-family: var(--ff-display);
    font-size: 1.05rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: var(--foreground);
    margin: 0 0 0.3rem;
  }

  .ss-reg-share-copy {
    font-family: var(--ff-body);
    font-size: 0.9rem;
    line-height: 1.55;
    color: #4b525a;
    max-width: 56ch;
    margin: 0 0 1rem;
  }

  .ss-reg-copy-bar {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.35rem 0.35rem 0.35rem 0.95rem;
    border-radius: 9999px;
    border: 1px solid var(--border);
    background: var(--background);
    margin-bottom: 0.85rem;
  }

  .ss-reg-copy-url {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: 'IBM Plex Mono', ui-monospace, monospace;
    font-size: 0.8rem;
    color: var(--foreground);
  }

  .ss-reg-copy-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    min-height: 38px;
    padding: 0.5rem 1.05rem;
    border-radius: 9999px;
    border: 1px solid var(--primary);
    background: var(--primary);
    color: var(--primary-foreground);
    font-family: var(--ff-display);
    font-size: 0.76rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    white-space: nowrap;
    cursor: pointer;
    flex-shrink: 0;
    transition: background-color 0.16s ease, border-color 0.16s ease, transform 0.12s ease;
  }

  .ss-reg-copy-btn:hover {
    background: #2b2d32;
    border-color: #2b2d32;
  }

  .ss-reg-copy-btn:active {
    transform: scale(0.97);
  }

  .ss-reg-copy-btn:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--background), 0 0 0 4px var(--primary);
  }

  .ss-reg-copy-btn.is-copied {
    background: #065f46;
    border-color: #065f46;
  }

  .ss-reg-channels {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.6rem;
  }

  .ss-reg-channel-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    min-height: 44px;
    padding: 0.65rem 0.75rem;
    border-radius: 14px;
    border: 1px solid var(--border);
    background: var(--background);
    color: var(--foreground);
    font-family: var(--ff-body);
    font-size: 0.85rem;
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
    transition: border-color 0.2s ease,
                background-color 0.2s ease,
                box-shadow 0.22s cubic-bezier(0.16, 1, 0.3, 1),
                transform 0.14s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .ss-reg-channel-btn svg {
    transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .ss-reg-channel-btn:hover {
    background: var(--surface);
    border-color: rgba(28, 29, 32, 0.35);
    box-shadow: 0 8px 18px -8px rgba(28, 29, 32, 0.18);
  }

  .ss-reg-channel-btn:hover svg {
    transform: scale(1.1);
  }

  .ss-reg-channel-btn:active {
    transform: scale(0.98);
    box-shadow: none;
  }

  .ss-reg-channel-btn:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--primary);
  }

  .ss-reg-native-btn {
    margin-top: 0.65rem;
    width: 100%;
    min-height: 44px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 0.6rem 1rem;
    border-radius: 14px;
    border: 1px dashed rgba(28, 29, 32, 0.25);
    background: transparent;
    color: var(--foreground);
    font-family: var(--ff-body);
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
    transition: border-color 0.16s ease, background-color 0.16s ease;
  }

  .ss-reg-native-btn:hover {
    border-color: var(--primary);
    background: var(--background);
  }

  .ss-reg-native-btn:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--primary);
  }

  .ss-reg-footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.75rem;
    padding-top: 1.25rem;
    border-top: 1px solid var(--border);
  }

  .ss-reg-btn-primary,
  .ss-reg-btn-secondary {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    min-height: 44px;
    padding: 0.7rem 1.35rem;
    border-radius: 9999px;
    font-family: var(--ff-display);
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    text-decoration: none;
    cursor: pointer;
    transition: transform 0.15s ease, box-shadow 0.18s ease, background-color 0.16s ease, border-color 0.16s ease;
  }

  .ss-reg-btn-primary {
    background: var(--primary);
    color: var(--primary-foreground);
    border: 1px solid var(--primary);
    box-shadow: 0 10px 22px -10px rgba(28, 29, 32, 0.35);
  }

  .ss-reg-btn-primary svg {
    transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .ss-reg-btn-primary:hover {
    background: #2b2d32;
    border-color: #2b2d32;
    box-shadow: 0 14px 28px -10px rgba(28, 29, 32, 0.45);
  }

  .ss-reg-btn-primary:hover svg {
    transform: translateX(-3px);
  }

  .ss-reg-btn-primary:active,
  .ss-reg-btn-secondary:active {
    transform: scale(0.985);
  }

  .ss-reg-btn-secondary {
    background: var(--surface);
    color: var(--foreground);
    border: 1px solid var(--border);
  }

  .ss-reg-btn-secondary:hover {
    background: var(--background);
    border-color: rgba(28, 29, 32, 0.3);
  }

  .ss-reg-btn-primary:focus-visible,
  .ss-reg-btn-secondary:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--primary);
  }

  @keyframes ssDialogEnter {
    from {
      opacity: 0;
      transform: translateY(10px) scale(0.98);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  @keyframes ssDialogExit {
    from {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
    to {
      opacity: 0;
      transform: translateY(6px) scale(0.985);
    }
  }

  @keyframes ssCheckPop {
    from {
      opacity: 0;
      transform: scale(0.68);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes ssBackdropEnter {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes ssBackdropExit {
    from { opacity: 1; }
    to { opacity: 0; }
  }

  @media (max-width: 540px) {
    dialog.ss-reg-dialog {
      width: calc(100vw - 1.25rem);
      border-radius: 22px;
    }

    .ss-reg-channels {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .ss-reg-footer {
      flex-direction: column-reverse;
      align-items: stretch;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    dialog.ss-reg-dialog {
      animation: ssBackdropEnter 0.14s ease;
    }

    dialog.ss-reg-dialog.is-closing {
      animation: ssBackdropExit 0.12s ease forwards;
    }

    .ss-reg-check {
      animation: none;
    }

    .ss-reg-close,
    .ss-reg-copy-btn,
    .ss-reg-channel-btn,
    .ss-reg-native-btn,
    .ss-reg-btn-primary,
    .ss-reg-btn-secondary {
      transition: opacity 0.14s ease, border-color 0.14s ease, background-color 0.14s ease, box-shadow 0.14s ease;
    }

    .ss-reg-channel-btn svg,
    .ss-reg-btn-primary svg {
      transition: none;
    }

    .ss-reg-channel-btn:hover svg,
    .ss-reg-btn-primary:hover svg,
    .ss-reg-close:active,
    .ss-reg-copy-btn:active,
    .ss-reg-channel-btn:active,
    .ss-reg-btn-primary:active,
    .ss-reg-btn-secondary:active {
      transform: none;
    }
  }
`
