import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { ChevronDown, ArrowRight } from 'lucide-react'
import { useFadeIn, SectionLabel, SectionHeading, SectionBody, sectionPad, container } from './utils'

const faqs = [
  {
    question: 'What renewable energy solutions in India does Sun Sutra provide?',
    answer:
      'Sun Sutra is a clean energy solutions and demand-aggregation company in India. We help industrial and commercial (I&C) consumers transition to industrial solar energy, group captive solar power, open access renewable energy, and rooftop RESCO/CAPEX models with zero operational complexity.',
  },
  {
    question: 'How does industrial solar energy help reduce industrial electricity costs?',
    answer:
      'Grid electricity tariffs for industries often range between ₹9 and ₹15 per unit. By procuring solar power for industries through aggregated open access or group captive PPAs, businesses can lock in tariffs around ₹6.50 per unit and reduce industrial electricity costs by 20% to 35% for 10 to 15 years.',
  },
  {
    question: 'What is group captive solar power and who is eligible?',
    answer:
      'Group captive renewable energy allows multiple industrial consumers to jointly hold at least 26% equity in a dedicated solar or wind plant and consume at least 51% of its generated power. This structure waives Cross-Subsidy Surcharge (CSS) and Additional Surcharge, delivering the lowest landed tariff.',
  },
  {
    question: 'How does open access renewable energy work for MSMEs?',
    answer:
      'Under the Green Energy Open Access Rules (GEOAR), factories and commercial facilities with a connected load of 100 kW or more can procure open access solar power directly from utility-scale generators via the state grid—making renewable energy for MSMEs accessible without needing large factory roof space.',
  },
  {
    question: 'Is upfront capital investment required to switch to clean energy solutions?',
    answer:
      'No. With our third-party open access PPA and rooftop RESCO/OPEX models, there is zero upfront CAPEX. Sun Sutra manages load modeling, regulatory approvals, and monthly DISCOM bill reconciliation so you only pay for verified clean energy delivered.',
  },
]

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState(0)
  const headerRef = useFadeIn()

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  }

  return (
    <section
      id="faq"
      style={{
        ...sectionPad,
        background: 'var(--background)',
        borderTop: '1px solid var(--border)',
      }}
    >
      <Helmet>
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
      </Helmet>

      <div style={{ ...container, maxWidth: 900 }}>
        <div ref={headerRef} style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <SectionLabel>Frequently Asked Questions</SectionLabel>
          <SectionHeading style={{ maxWidth: 700, margin: '0 auto 1rem' }}>
            Renewable Energy Solutions for Industries & MSMEs
          </SectionHeading>
          <SectionBody style={{ margin: '0 auto', maxWidth: 640 }}>
            Everything you need to know about industrial solar energy, group captive solar power, and open access renewable energy in India.
          </SectionBody>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {faqs.map((item, idx) => {
            const isOpen = openIndex === idx
            return (
              <div
                key={item.question}
                style={{
                  background: 'var(--surface)',
                  border: `1px solid ${isOpen ? 'var(--primary)' : 'var(--border)'}`,
                  borderRadius: '18px',
                  overflow: 'hidden',
                  transition: 'border-color 0.25s ease, box-shadow 0.25s ease',
                  boxShadow: isOpen ? 'var(--shadow-soft)' : 'none',
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    padding: '1.25rem 1.5rem',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                    color: 'var(--foreground)',
                    fontFamily: 'var(--ff-display)',
                    fontSize: '1.05rem',
                    fontWeight: 700,
                    lineHeight: 1.4,
                  }}
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    size={20}
                    style={{
                      flexShrink: 0,
                      color: isOpen ? 'var(--primary)' : 'var(--muted-foreground)',
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.25s ease',
                    }}
                  />
                </button>
                {isOpen && (
                  <div
                    style={{
                      padding: '0 1.5rem 1.35rem',
                      color: 'var(--muted-foreground)',
                      fontFamily: 'var(--ff-body)',
                      fontSize: '0.96rem',
                      lineHeight: 1.7,
                    }}
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div
          style={{
            marginTop: '2.5rem',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '1rem',
          }}
        >
          <Link
            to="/analysis"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'var(--foreground)',
              color: 'var(--background)',
              padding: '14px 28px',
              borderRadius: '9999px',
              textDecoration: 'none',
              fontFamily: 'var(--ff-display)',
              fontWeight: 700,
              fontSize: '0.9rem',
            }}
          >
            Calculate Industrial Solar Savings <ArrowRight size={16} />
          </Link>
          <Link
            to="/solutions"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'var(--surface)',
              color: 'var(--foreground)',
              border: '1px solid var(--border)',
              padding: '14px 28px',
              borderRadius: '9999px',
              textDecoration: 'none',
              fontFamily: 'var(--ff-display)',
              fontWeight: 700,
              fontSize: '0.9rem',
            }}
          >
            Explore Group Captive & Open Access Solutions <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  )
}
