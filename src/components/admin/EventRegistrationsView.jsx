import { useState, useEffect, useMemo, useCallback } from 'react'
import { db } from '../../firebase'
import { collection, query, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore'
import {
  Calendar,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Trash2,
  Users,
  Zap,
  Mail,
  Phone,
  Building2,
  Briefcase,
  Factory,
  Target,
  Table2,
  LayoutGrid,
} from 'lucide-react'
import { EVENT_FORM_OPTIONS } from '../../config/events'
import { organicCardStyle } from '../utils'
import { downloadXlsx } from '../../utils/exportExcel'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'

function toTimestampMs(val) {
  if (!val) return 0
  if (typeof val.toDate === 'function') return val.toDate().getTime()
  const parsed = new Date(val).getTime()
  return Number.isNaN(parsed) ? 0 : parsed
}

function formatDateTime(val) {
  if (!val) return 'Just now'
  const d = typeof val.toDate === 'function' ? val.toDate() : new Date(val)
  if (Number.isNaN(d.getTime())) return 'Unknown'
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatWithOther(value, customText) {
  const custom = String(customText || '').trim()
  return custom ? `${value} — ${custom}` : value
}

export default function EventRegistrationsView({ showToast, showConfirm }) {
  const [backendRecords, setBackendRecords] = useState([])
  const [firestoreRecords, setFirestoreRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [industryFilter, setIndustryFilter] = useState('All')
  const [viewMode, setViewMode] = useState('table') // 'table' | 'cards'
  const [refreshing, setRefreshing] = useState(false)

  const fetchBackendRegistrations = useCallback(async () => {
    setRefreshing(true)
    try {
      const res = await fetch(`${BACKEND_URL}/api/events/registrations`)
      const data = await res.json()
      if (res.ok && data.success) {
        setBackendRecords(Array.isArray(data.registrations) ? data.registrations : [])
      }
    } catch (err) {
      console.warn('Backend event registrations fetch note:', err.message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetch(`${BACKEND_URL}/api/events/registrations`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return
        if (ok && data.success) {
          setBackendRecords(Array.isArray(data.registrations) ? data.registrations : [])
        }
      })
      .catch((err) => {
        console.warn('Backend event registrations fetch note:', err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    const q = query(collection(db, 'eventRegistrations'), orderBy('createdAt', 'desc'))
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          firestoreId: d.id,
          ...d.data(),
        }))
        setFirestoreRecords(rows)
        setLoading(false)
      },
      (err) => {
        console.warn('Firestore eventRegistrations note:', err.message)
        setLoading(false)
      }
    )

    return () => {
      active = false
      unsub()
    }
  }, [])

  const registrations = useMemo(() => {
    const mergedMap = new Map()

    const addRecord = (rec, source) => {
      const emailKey = (rec.workEmail || '').toLowerCase().trim()
      const tsBucket = Math.floor(toTimestampMs(rec.createdAt) / 300000)
      const dedupeKey = rec.submissionId
        ? `sub::${rec.submissionId}`
        : emailKey
          ? `legacy::${emailKey}::${tsBucket}`
          : rec.id

      const existing = mergedMap.get(dedupeKey)
      if (existing) {
        mergedMap.set(dedupeKey, {
          ...existing,
          createdAt: existing.createdAt || rec.createdAt,
          backendId: existing.backendId || (source === 'backend' ? rec.id : undefined),
          firestoreId: existing.firestoreId || (source === 'firestore' ? rec.firestoreId : undefined),
        })
      } else {
        mergedMap.set(dedupeKey, {
          ...rec,
          backendId: source === 'backend' ? rec.id : undefined,
          firestoreId: source === 'firestore' ? rec.firestoreId : undefined,
        })
      }
    }

    backendRecords.forEach((rec) => addRecord(rec, 'backend'))
    firestoreRecords.forEach((rec) => addRecord(rec, 'firestore'))

    return Array.from(mergedMap.values()).sort(
      (a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt)
    )
  }, [backendRecords, firestoreRecords])

  const filteredRegistrations = useMemo(() => {
    return registrations.filter((reg) => {
      if (industryFilter !== 'All' && reg.industry !== industryFilter) {
        return false
      }
      if (!searchQuery.trim()) return true
      const q = searchQuery.toLowerCase()
      return [
        reg.fullName,
        reg.workEmail,
        reg.mobileNumber,
        reg.companyName,
        reg.designation,
        reg.designationOther,
        reg.industry,
        reg.industryOther,
        reg.monthlyBill,
        reg.primaryObjective,
      ].some((field) => String(field || '').toLowerCase().includes(q))
    })
  }, [registrations, industryFilter, searchQuery])

  const totalCount = registrations.length
  const todayCount = registrations.filter((r) => {
    const ms = toTimestampMs(r.createdAt)
    if (!ms) return false
    return new Date(ms).toDateString() === new Date().toDateString()
  }).length
  const highBillCount = registrations.filter(
    (r) => r.monthlyBill === '₹5–20 lakh' || r.monthlyBill === 'Above ₹20 lakh'
  ).length

  const handleDelete = (reg) => {
    showConfirm?.(
      'Delete Event Registration?',
      `Remove registration for ${reg.fullName || reg.workEmail} (${reg.companyName || 'Company'})?`,
      async () => {
        const tasks = []
        if (reg.backendId) {
          tasks.push(
            fetch(`${BACKEND_URL}/api/events/registrations/${reg.backendId}`, {
              method: 'DELETE',
            })
          )
        }
        if (reg.firestoreId) {
          tasks.push(deleteDoc(doc(db, 'eventRegistrations', reg.firestoreId)))
        }
        try {
          await Promise.allSettled(tasks)
          setBackendRecords((prev) => prev.filter((item) => item.id !== reg.backendId))
          setFirestoreRecords((prev) => prev.filter((item) => item.firestoreId !== reg.firestoreId))
          showToast?.('Event registration removed', 'success')
        } catch (err) {
          showToast?.(`Failed to delete registration: ${err.message}`, 'error')
        }
      },
      'Delete Registration'
    )
  }

  const handleExportExcel = () => {
    if (filteredRegistrations.length === 0) {
      showToast?.('No registrations available to export', 'error')
      return
    }

    const headers = [
      'Registered At',
      'Event',
      'Full Name',
      'Work Email Address',
      'Mobile Number',
      'Company Name',
      'Designation',
      'Industry',
      'Approximate Monthly Electricity Bill',
      'Primary Objective',
    ]

    const rows = filteredRegistrations.map((reg) => [
      formatDateTime(reg.createdAt),
      reg.eventTitle || 'Live Webinar',
      reg.fullName || '',
      reg.workEmail || '',
      reg.mobileNumber || '',
      reg.companyName || '',
      formatWithOther(reg.designation || '', reg.designationOther),
      formatWithOther(reg.industry || '', reg.industryOther),
      reg.monthlyBill || '',
      reg.primaryObjective || '',
    ])

    downloadXlsx({
      filename: `sun-sutra-event-registrations-${new Date().toISOString().slice(0, 10)}.xlsx`,
      sheetName: 'Event Registrations',
      headers,
      rows,
    })

    showToast?.(`Exported ${filteredRegistrations.length} registrations to Excel (.xlsx)`, 'success')
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--muted-foreground)' }}>
        Loading event registrations...
      </div>
    )
  }

  return (
    <div>
      {/* Summary Cards */}
      <div className="admin-stat-grid" style={{ display: 'flex', gap: '1.5rem', marginBottom: '2.25rem', flexWrap: 'wrap' }}>
        {[
          { label: 'Total Registrations', value: totalCount, icon: <Users size={22} />, color: 'var(--primary)' },
          { label: 'Registered Today', value: todayCount, icon: <Calendar size={22} />, color: 'var(--secondary)' },
          { label: '₹5L+ Monthly Bill Leads', value: highBillCount, icon: <Zap size={22} />, color: '#10b981' },
        ].map((stat) => (
          <div
            key={stat.label}
            style={{ ...organicCardStyle, padding: '1.5rem 2rem', flex: '1 1 240px', borderRadius: '1.5rem' }}
            className="admin-stat-card"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div style={{ color: stat.color }}>{stat.icon}</div>
              <span style={{ fontSize: 12, color: 'var(--muted-foreground)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                {stat.label}
              </span>
            </div>
            <div style={{ fontSize: '2.5rem', fontWeight: 600, color: 'var(--foreground)', fontFamily: 'var(--ff-display)' }}>
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="admin-toolbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.75rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['All', ...EVENT_FORM_OPTIONS.industries].map((ind) => {
            const active = industryFilter === ind
            return (
              <button
                key={ind}
                type="button"
                onClick={() => setIndustryFilter(ind)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '9999px',
                  border: `1px solid ${active ? 'var(--primary)' : 'rgba(222,216,207,0.8)'}`,
                  background: active ? 'var(--primary)' : 'var(--surface)',
                  color: active ? 'var(--primary-foreground)' : 'var(--foreground)',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {ind}
              </button>
            )
          })}
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="admin-search-container" style={{ position: 'relative', width: '260px', maxWidth: '100%' }}>
            <input
              type="text"
              placeholder="Search registrant, company, bill..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 16px 10px 38px',
                background: 'var(--surface)',
                border: '1px solid rgba(222,216,207,0.8)',
                borderRadius: '9999px',
                fontSize: '13px',
                color: 'var(--foreground)',
                outline: 'none',
              }}
            />
            <Search size={15} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted-foreground)' }} />
          </div>

          <div style={{
            display: 'inline-flex',
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: '9999px',
            padding: '3px',
          }}>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              title="Table View"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 12px',
                borderRadius: '9999px',
                border: 'none',
                background: viewMode === 'table' ? 'var(--primary)' : 'transparent',
                color: viewMode === 'table' ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Table2 size={14} />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              title="Cards View"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 12px',
                borderRadius: '9999px',
                border: 'none',
                background: viewMode === 'cards' ? 'var(--primary)' : 'transparent',
                color: viewMode === 'cards' ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <LayoutGrid size={14} />
              <span>Cards</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => fetchBackendRegistrations()}
            disabled={refreshing}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '9px 16px',
              borderRadius: '9999px',
              border: '1px solid var(--border)',
              background: 'var(--surface)',
              color: 'var(--foreground)',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={14} />
            <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={filteredRegistrations.length === 0}
            title={filteredRegistrations.length === 0 ? 'No registrations to export yet' : 'Download Excel (.xlsx)'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '9px 18px',
              borderRadius: '9999px',
              border: `1px solid ${filteredRegistrations.length === 0 ? 'var(--border)' : '#059669'}`,
              background: filteredRegistrations.length === 0 ? 'var(--muted)' : '#059669',
              color: filteredRegistrations.length === 0 ? 'var(--muted-foreground)' : '#ffffff',
              fontSize: 13,
              fontWeight: 700,
              cursor: filteredRegistrations.length === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            <FileSpreadsheet size={15} />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* Registrations Display */}
      {filteredRegistrations.length === 0 ? (
        <div style={{ ...organicCardStyle, textAlign: 'center', padding: '4.5rem 2rem', borderStyle: 'dashed' }}>
          <Calendar size={42} color="var(--muted-foreground)" style={{ marginBottom: 12, opacity: 0.65 }} />
          <h3 style={{ fontFamily: 'var(--ff-display)', fontSize: '1.35rem', marginBottom: 6 }}>
            No Event Registrations Found
          </h3>
          <p style={{ color: 'var(--muted-foreground)', fontSize: 14, maxWidth: 440, margin: '0 auto' }}>
            {searchQuery.trim() || industryFilter !== 'All'
              ? 'No registrations match the current search or filter criteria.'
              : 'Submissions from the Event Registration Form will appear here automatically and can be exported to Excel.'}
          </p>
        </div>
      ) : viewMode === 'table' ? (
        <div style={{ ...organicCardStyle, padding: '1rem', borderRadius: '1.25rem', overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: '1050px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(222,216,207,0.9)' }}>
                <th style={{ padding: '0.85rem 0.9rem', color: 'var(--muted-foreground)', fontWeight: 700, whiteSpace: 'nowrap' }}>Full Name</th>
                <th style={{ padding: '0.85rem 0.9rem', color: 'var(--muted-foreground)', fontWeight: 700, whiteSpace: 'nowrap' }}>Work Email</th>
                <th style={{ padding: '0.85rem 0.9rem', color: 'var(--muted-foreground)', fontWeight: 700, whiteSpace: 'nowrap' }}>Mobile</th>
                <th style={{ padding: '0.85rem 0.9rem', color: 'var(--muted-foreground)', fontWeight: 700, whiteSpace: 'nowrap' }}>Company</th>
                <th style={{ padding: '0.85rem 0.9rem', color: 'var(--muted-foreground)', fontWeight: 700, whiteSpace: 'nowrap' }}>Designation</th>
                <th style={{ padding: '0.85rem 0.9rem', color: 'var(--muted-foreground)', fontWeight: 700, whiteSpace: 'nowrap' }}>Industry</th>
                <th style={{ padding: '0.85rem 0.9rem', color: 'var(--muted-foreground)', fontWeight: 700, whiteSpace: 'nowrap' }}>Monthly Bill</th>
                <th style={{ padding: '0.85rem 0.9rem', color: 'var(--muted-foreground)', fontWeight: 700 }}>Primary Objective</th>
                <th style={{ padding: '0.85rem 0.9rem', color: 'var(--muted-foreground)', fontWeight: 700, whiteSpace: 'nowrap' }}>Registered At</th>
                <th style={{ padding: '0.85rem 0.9rem', color: 'var(--muted-foreground)', fontWeight: 700, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRegistrations.map((reg) => (
                <tr
                  key={reg.id || reg.submissionId || `${reg.workEmail}_${reg.createdAt}`}
                  style={{ borderBottom: '1px solid rgba(222,216,207,0.45)' }}
                >
                  <td style={{ padding: '0.9rem', fontWeight: 700, color: 'var(--foreground)', whiteSpace: 'nowrap' }}>{reg.fullName}</td>
                  <td style={{ padding: '0.9rem', color: 'var(--foreground)' }}>{reg.workEmail}</td>
                  <td style={{ padding: '0.9rem', color: 'var(--foreground)', whiteSpace: 'nowrap' }}>{reg.mobileNumber}</td>
                  <td style={{ padding: '0.9rem', fontWeight: 600, color: 'var(--foreground)' }}>{reg.companyName}</td>
                  <td style={{ padding: '0.9rem', color: 'var(--foreground)' }}>{formatWithOther(reg.designation, reg.designationOther)}</td>
                  <td style={{ padding: '0.9rem', color: 'var(--foreground)' }}>{formatWithOther(reg.industry, reg.industryOther)}</td>
                  <td style={{ padding: '0.9rem', fontWeight: 600, color: '#065f46', whiteSpace: 'nowrap' }}>{reg.monthlyBill}</td>
                  <td style={{ padding: '0.9rem', color: 'var(--muted-foreground)', maxWidth: 260 }}>{reg.primaryObjective}</td>
                  <td style={{ padding: '0.9rem', color: 'var(--muted-foreground)', fontSize: 12, whiteSpace: 'nowrap' }}>{formatDateTime(reg.createdAt)}</td>
                  <td style={{ padding: '0.9rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button
                      type="button"
                      onClick={() => handleDelete(reg)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '6px 12px',
                        borderRadius: '9999px',
                        border: '1px solid rgba(220, 38, 38, 0.4)',
                        background: 'rgba(220, 38, 38, 0.08)',
                        color: '#dc2626',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {filteredRegistrations.map((reg) => (
            <article
              key={reg.id || reg.submissionId || `${reg.workEmail}_${reg.createdAt}`}
              style={{
                ...organicCardStyle,
                padding: '1.5rem 1.75rem',
                borderRadius: '1.35rem',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
                    <h4 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: 'var(--foreground)' }}>
                      {reg.fullName}
                    </h4>
                    <span style={{
                      padding: '3px 10px',
                      borderRadius: '9999px',
                      fontSize: 11,
                      fontWeight: 700,
                      background: 'rgba(16, 185, 129, 0.1)',
                      color: '#065f46',
                      border: '1px solid rgba(16, 185, 129, 0.25)',
                    }}>
                      {reg.eventTitle || 'Live Webinar'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem 1.25rem', fontSize: 13, color: 'var(--muted-foreground)' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Mail size={13} /> {reg.workEmail}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Phone size={13} /> {reg.mobileNumber}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Building2 size={13} /> {reg.companyName}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 12, color: 'var(--muted-foreground)', fontWeight: 600 }}>
                    {formatDateTime(reg.createdAt)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(reg)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '6px 12px',
                      borderRadius: '9999px',
                      border: '1px solid rgba(220, 38, 38, 0.4)',
                      background: 'rgba(220, 38, 38, 0.08)',
                      color: '#dc2626',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                </div>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '0.9rem 1.25rem',
                padding: '1rem 1.25rem',
                background: 'var(--background)',
                borderRadius: '1rem',
                border: '1px solid var(--border)',
              }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted-foreground)', display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
                    <Briefcase size={12} /> Designation
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--foreground)' }}>{formatWithOther(reg.designation, reg.designationOther)}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted-foreground)', display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
                    <Factory size={12} /> Industry
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--foreground)' }}>{formatWithOther(reg.industry, reg.industryOther)}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted-foreground)', display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
                    <Zap size={12} /> Monthly Electricity Bill
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--foreground)' }}>{reg.monthlyBill}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted-foreground)', display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
                    <Target size={12} /> Primary Objective
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--foreground)' }}>{reg.primaryObjective}</div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
