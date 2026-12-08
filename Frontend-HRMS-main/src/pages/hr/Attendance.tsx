import { useEffect, useState } from 'react'
import { Download, RefreshCw, Smartphone, Laptop, MapPin, CalendarX2, Trash2, X, AlertTriangle } from 'lucide-react'
import { attendanceApi, AttendanceItem, MeetingAbsenceScope } from '../../api/attendance.api'
import { employeeApi, Employee } from '../../api/employee.api'
import { calendarApi, CalendarDayInfo } from '../../api/calendar.api'
import { LoadingSpinner } from '../../components/shared/LoadingSpinner'
import { parseLoginMethodMeta } from '../../utils/deviceLocation'

function getIdleBadge(idleMinutes: number) {
  if (idleMinutes <= 10) {
    return { label: `${idleMinutes} min`, bg: 'rgba(16,185,129,0.12)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }
  } else if (idleMinutes <= 30) {
    return { label: `${idleMinutes} min`, bg: 'rgba(251,191,36,0.12)', color: '#f59e0b', border: '1px solid rgba(251,191,36,0.3)' }
  } else {
    return { label: `${idleMinutes} min`, bg: 'rgba(239,68,68,0.12)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)' }
  }
}

function calcActiveHours(totalHours: number | undefined, idleMinutes: number) {
  if (!totalHours) return null
  return Math.max(0, totalHours - idleMinutes / 60).toFixed(2)
}

const getPhotoUrl = (url?: string) => {
  if (!url) return undefined
  if (url.startsWith('http') || url.startsWith('data:')) return url
  if (typeof window !== 'undefined' && window.location.hostname.includes('hrmsvrpigroup.com')) {
    return url.startsWith('/') ? url : `/${url}`
  }
  const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api$/, '')
  return `${base}${url}`
}

// ── Face Photo Thumbnail ──────────────────────────────────────────────────
function FaceThumb({ photo, name, onExpand }: { photo?: string; name: string; onExpand: () => void }) {
  if (!photo) {
    return (
      <div style={{
        width: '44px', height: '44px', borderRadius: '50%',
        background: 'linear-gradient(135deg, #e2e8f0, #cbd5e1)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '1.1rem', color: '#94a3b8', border: '2px solid #e2e8f0',
        flexShrink: 0,
      }} title="No face capture for this session">
        👤
      </div>
    )
  }
  return (
    <button
      onClick={onExpand}
      title={`View face capture of ${name}`}
      style={{
        padding: 0, border: 'none', background: 'none', cursor: 'pointer',
        position: 'relative', flexShrink: 0,
      }}
    >
      <img
        src={getPhotoUrl(photo)}
        alt={`Face capture – ${name}`}
        style={{
          width: '44px', height: '44px', borderRadius: '50%',
          objectFit: 'cover',
          border: '2px solid #10b981',
          boxShadow: '0 0 0 3px rgba(16,185,129,0.2)',
          display: 'block',
          transition: 'box-shadow 0.2s, transform 0.2s',
        }}
        onMouseEnter={e => {
          e.currentTarget.style.boxShadow = '0 0 0 4px rgba(16,185,129,0.5)'
          e.currentTarget.style.transform = 'scale(1.08)'
        }}
        onMouseLeave={e => {
          e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16,185,129,0.2)'
          e.currentTarget.style.transform = 'scale(1)'
        }}
      />
      {/* Verified badge */}
      <span style={{
        position: 'absolute', bottom: '-2px', right: '-2px',
        background: '#10b981', borderRadius: '50%',
        width: '16px', height: '16px',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '9px', border: '2px solid white',
        lineHeight: 1,
      }}>✓</span>
    </button>
  )
}

// ── Face Detail Modal ─────────────────────────────────────────────────────
function FaceModal({ log, onClose }: { log: AttendanceItem; onClose: () => void }) {
  const name = `${log.employee?.firstName ?? ''} ${log.employee?.lastName ?? ''}`.trim()
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        background: 'rgba(0,0,0,0.75)',
        backdropFilter: 'blur(10px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'linear-gradient(145deg, #0f172a, #1e293b)',
          borderRadius: '24px',
          padding: '2rem',
          maxWidth: '420px',
          width: '90%',
          border: '1px solid rgba(16,185,129,0.3)',
          boxShadow: '0 0 60px rgba(16,185,129,0.15), 0 25px 60px rgba(0,0,0,0.5)',
          position: 'relative',
        }}
      >
        {/* Close */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute', top: '1rem', right: '1rem',
            background: 'rgba(255,255,255,0.08)', border: 'none',
            borderRadius: '50%', width: '32px', height: '32px',
            cursor: 'pointer', color: '#94a3b8', fontSize: '1rem',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >✕</button>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
          <div style={{
            width: '10px', height: '10px', borderRadius: '50%',
            background: '#10b981', boxShadow: '0 0 8px #10b981',
            animation: 'facePulse 1.5s ease-in-out infinite',
          }} />
          <span style={{ color: '#10b981', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            Face Verified at Clock-In
          </span>
        </div>

        {/* Photo */}
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div style={{
            display: 'inline-block',
            padding: '4px',
            borderRadius: '20px',
            background: 'linear-gradient(135deg, #10b981, #059669)',
            boxShadow: '0 0 30px rgba(16,185,129,0.35)',
          }}>
            <img
              src={getPhotoUrl(log.clockInPhoto)}
              alt={`Face capture – ${name}`}
              style={{
                width: '260px',
                height: '260px',
                objectFit: 'cover',
                borderRadius: '16px',
                display: 'block',
              }}
            />
          </div>
        </div>

        {/* Employee Info */}
        <div style={{
          background: 'rgba(255,255,255,0.04)',
          borderRadius: '14px',
          padding: '1rem 1.25rem',
          border: '1px solid rgba(255,255,255,0.07)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
            <span style={{ color: '#64748b', fontSize: '0.78rem', fontWeight: 600 }}>EMPLOYEE</span>
            <span style={{ color: '#f1f5f9', fontWeight: 700, fontSize: '0.95rem' }}>{name}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
            <span style={{ color: '#64748b', fontSize: '0.78rem', fontWeight: 600 }}>CODE</span>
            <span style={{ color: '#10b981', fontWeight: 700, fontSize: '0.9rem', fontFamily: 'monospace' }}>
              {log.employee?.employeeCode}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
            <span style={{ color: '#64748b', fontSize: '0.78rem', fontWeight: 600 }}>SHIFT DATE</span>
            <span style={{ color: '#f1f5f9', fontSize: '0.88rem' }}>{new Date(log.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#64748b', fontSize: '0.78rem', fontWeight: 600 }}>CLOCK IN</span>
            <span style={{ color: '#10b981', fontWeight: 700, fontSize: '0.88rem' }}>
              {log.clockIn ? new Date(log.clockIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '--'}
            </span>
          </div>
        </div>

        <p style={{ color: '#475569', fontSize: '0.75rem', textAlign: 'center', marginTop: '1rem', marginBottom: 0 }}>
          🔒 Captured at the moment of facial clock-in. Click outside to close.
        </p>

        <style>{`
          @keyframes facePulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.4; }
          }
        `}</style>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
export default function Attendance() {
  const readCachedLogs = (): AttendanceItem[] => {
    try {
      const raw = localStorage.getItem('hrms_cached_attendance_v1')
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  }

  const [logs, setLogs] = useState<AttendanceItem[]>(readCachedLogs)
  const [filteredLogs, setFilteredLogs] = useState<AttendanceItem[]>(readCachedLogs)
  const [employees, setEmployees] = useState<Employee[]>(() => {
    try {
      const raw = localStorage.getItem('hrms_cached_employees_v2') || sessionStorage.getItem('hrms_cached_employees_v2')
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })
  const [calendarDaysMap, setCalendarDaysMap] = useState<Record<string, CalendarDayInfo>>({})
  const [loading, setLoading] = useState(() => readCachedLogs().length === 0)   // only when no cached rows exist
  const [error, setError] = useState('')

  // Per-row loading: tracks which attendance IDs have an action in-flight
  const [actionLoading, setActionLoading] = useState<Set<string>>(new Set())
  const setRowLoading = (id: string, on: boolean) =>
    setActionLoading(prev => { const s = new Set(prev); on ? s.add(id) : s.delete(id); return s })

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [dateFilter, setDateFilter] = useState('')

  // Face preview modal state
  const [previewLog, setPreviewLog] = useState<AttendanceItem | null>(null)

  // Meeting / Session absence modal state
  const [absenceModalLog, setAbsenceModalLog] = useState<AttendanceItem | null>(null)
  const [absenceScope, setAbsenceScope] = useState<MeetingAbsenceScope>('SESSION_ONLY')
  const [meetingTitle, setMeetingTitle] = useState('')
  const [absenceComment, setAbsenceComment] = useState('')
  const [submittingAbsence, setSubmittingAbsence] = useState(false)
  const [absenceError, setAbsenceError] = useState('')

  const handleOpenAbsenceModal = (log: AttendanceItem) => {
    setAbsenceModalLog(log)
    setAbsenceScope('SESSION_ONLY')
    setMeetingTitle('')
    setAbsenceComment('')
    setAbsenceError('')
  }

  const handleSaveMeetingAbsence = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!absenceModalLog) return
    if (!meetingTitle.trim() || !absenceComment.trim()) {
      setAbsenceError('Please enter both the Meeting / Section Name and HR Comment.')
      return
    }
    setSubmittingAbsence(true)
    setAbsenceError('')
    try {
      const res = await attendanceApi.markMeetingAbsence(absenceModalLog.id, {
        meetingTitle: meetingTitle.trim(),
        scope: absenceScope,
        comment: absenceComment.trim(),
      })
      const data = res.data?.data
      if (data) {
        const patchLog = (item: AttendanceItem): AttendanceItem =>
          item.id === absenceModalLog.id
            ? {
                ...item,
                status: data.attendanceStatus || item.status,
                sessionAbsences: data.sessionAbsences,
                missedMeetingCount: data.missedMeetingCount,
              }
            : item
        setLogs((prev) => prev.map(patchLog))
        setAbsenceModalLog((prev) => (prev ? patchLog(prev) : null))
        setMeetingTitle('')
        setAbsenceComment('')
        setSyncNotice(`✅ ${res.data.message || 'Meeting absence recorded'}`)
      }
    } catch (err: any) {
      setAbsenceError(err?.response?.data?.message || 'Failed to record meeting absence')
    } finally {
      setSubmittingAbsence(false)
    }
  }

  const handleRemoveMeetingAbsence = async (absenceId: string) => {
    if (!absenceModalLog) return
    setSubmittingAbsence(true)
    setAbsenceError('')
    try {
      const res = await attendanceApi.deleteMeetingAbsence(absenceId)
      const data = res.data?.data
      if (data) {
        const patchLog = (item: AttendanceItem): AttendanceItem =>
          item.id === data.attendanceId
            ? {
                ...item,
                status: data.attendanceStatus || item.status,
                sessionAbsences: data.sessionAbsences,
                missedMeetingCount: data.missedMeetingCount,
              }
            : item
        setLogs((prev) => prev.map(patchLog))
        setAbsenceModalLog((prev) => (prev ? patchLog(prev) : null))
        setSyncNotice('✅ Meeting absence entry removed')
      }
    } catch (err: any) {
      setAbsenceError(err?.response?.data?.message || 'Failed to remove entry')
    } finally {
      setSubmittingAbsence(false)
    }
  }

  // Google Sheets manual sync state
  const [syncingSheets, setSyncingSheets] = useState(false)
  const [syncNotice, setSyncNotice] = useState('')

  const handleSyncSheets = async () => {
    try {
      setSyncingSheets(true)
      setSyncNotice('')
      const res = await attendanceApi.syncGoogleSheets()
      setSyncNotice(`✅ ${res.data.message || `Synced ${res.data.data.synced} records to Google Sheets`}`)
    } catch (err: any) {
      setSyncNotice(`❌ ${err.response?.data?.message || 'Failed to trigger Google Sheets sync'}`)
    } finally {
      setSyncingSheets(false)
    }
  }

  // Fetch attendance records from backend (accepts optional targetDate filter)
  const fetchLogs = async (targetDate?: string, silent = false) => {
    try {
      if (!silent) setLoading(true)
      const params: any = {}
      if (targetDate) {
        params.date = targetDate
      }
      const res = await attendanceApi.list(params)
      const data = res.data.data || []
      setLogs(data)
      setFilteredLogs(data)
      setError('')
      if (!targetDate) {
        try {
          localStorage.setItem('hrms_cached_attendance_v1', JSON.stringify(data))
        } catch {}
      }
    } catch {
      if (logs.length === 0) {
        setError('Could not retrieve company attendance log sheets.')
      }
    } finally {
      setLoading(false)
    }
  }

  // Silent background refresh — keeps table visible while syncing
  const silentRefresh = async () => {
    try {
      const params: any = {}
      if (dateFilter) {
        params.date = dateFilter
      }
      const res = await attendanceApi.list(params)
      const data = res.data.data || []
      setLogs(data)
      setFilteredLogs(data)
    } catch {
      // silently ignore
    }
  }

  // Reset warning confirmation modal state
  const [resetConfirmLog, setResetConfirmLog] = useState<AttendanceItem | null>(null)

  const handleReset = async (id: string) => {
    setResetConfirmLog(null)
    setRowLoading(id, true)
    setSyncNotice('')
    try {
      await attendanceApi.reset(id)
      // Optimistic: remove the row immediately
      setLogs(prev => prev.filter(item => item.id !== id))
      setSyncNotice('✅ Attendance record reset successfully')
      // Then silently sync with server in background
      silentRefresh()
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to reset attendance record'
      setSyncNotice(`❌ ${msg}`)
    } finally {
      setRowLoading(id, false)
    }
  }

  const handleContinue = async (id: string) => {
    if (!window.confirm('Are you sure you want this employee to continue their shift? This will clear their clock-out record.')) return
    setRowLoading(id, true)
    setSyncNotice('')
    try {
      await attendanceApi.continueShift(id)
      // Optimistic: clear clockOut so the row shows as active immediately
      setLogs(prev => prev.map(item =>
        item.id === id
          ? { ...item, clockOut: undefined, totalHours: undefined, status: 'PRESENT' as const }
          : item
      ))
      setSyncNotice('✅ Employee shift resumed successfully')
      // Then silently sync with server in background
      silentRefresh()
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to resume shift'
      setSyncNotice(`❌ ${msg}`)
    } finally {
      setRowLoading(id, false)
    }
  }

  // Load active employee roster once for Absent detection (cached + background refresh)
  useEffect(() => {
    employeeApi.list()
      .then((res) => {
        const list = res.data?.data || []
        setEmployees(list)
        try {
          localStorage.setItem('hrms_cached_employees_v2', JSON.stringify(list))
        } catch {}
      })
      .catch(() => {})
  }, [])

  // Re-query backend whenever dateFilter changes (e.g. user selects any past date or resets)
  useEffect(() => {
    fetchLogs(dateFilter, logs.length > 0)
  }, [dateFilter])

  // Fetch HR calendar config for the active date's month so holidays & week-offs are excluded from Absent
  useEffect(() => {
    const targetDate = dateFilter || (statusFilter === 'ABSENT' ? new Date().toLocaleDateString('en-CA') : '')
    if (!targetDate) return
    const [yStr, mStr] = targetDate.split('-')
    const y = Number(yStr)
    const m = Number(mStr)
    if (!y || !m) return
    calendarApi.getMonth(y, m)
      .then((res) => {
        if (res.data?.data?.days) {
          setCalendarDaysMap((prev) => ({ ...prev, ...res.data.data.days }))
        }
      })
      .catch(() => {})
  }, [dateFilter, statusFilter])

  // Handle local text search, status filter, and virtual ABSENT rows for active employees without logs
  useEffect(() => {
    let result = [...logs]
    const effectiveDate = dateFilter || (statusFilter === 'ABSENT' ? new Date().toLocaleDateString('en-CA') : '')
    const daySchedule = effectiveDate ? calendarDaysMap[effectiveDate] : undefined
    const isWorkingDay = daySchedule ? daySchedule.isWorkingDay : true

    if (effectiveDate && isWorkingDay && employees.length > 0 && (dateFilter !== '' || statusFilter === 'ABSENT')) {
      const logsForDate = result.filter(item => String(item.date).startsWith(effectiveDate))
      const presentEmpIds = new Set(logsForDate.map(l => l.employeeId))
      const presentCodes = new Set(logsForDate.map(l => l.employee?.employeeCode).filter(Boolean))

      const absentRows: AttendanceItem[] = employees
        .filter(emp => emp.status !== 'INACTIVE' && emp.status !== 'TERMINATED')
        .filter(emp => !presentEmpIds.has(emp.id) && (!emp.employeeCode || !presentCodes.has(emp.employeeCode)))
        .map(emp => ({
          id: `absent-${emp.id}-${effectiveDate}`,
          employeeId: emp.id,
          date: `${effectiveDate}T00:00:00.000Z`,
          status: 'ABSENT' as const,
          idleMinutes: 0,
          employee: {
            firstName: emp.firstName,
            lastName: emp.lastName,
            employeeCode: emp.employeeCode,
            email: emp.email,
          },
        }))

      result = [...result, ...absentRows]
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim()
      result = result.filter(item =>
        item.employee?.firstName?.toLowerCase().includes(term) ||
        item.employee?.lastName?.toLowerCase().includes(term) ||
        item.employee?.employeeCode?.toLowerCase().includes(term)
      )
    }
    if (statusFilter !== 'ALL') result = result.filter(item => item.status === statusFilter)
    if (effectiveDate) result = result.filter(item => String(item.date).startsWith(effectiveDate))
    setFilteredLogs(result)
  }, [searchTerm, statusFilter, dateFilter, logs, employees, calendarDaysMap])

  const totalIdleToday = filteredLogs.reduce((s, l) => s + (l.idleMinutes ?? 0), 0)
  const totalActiveHrs = filteredLogs.reduce((s, l) => {
    if (!l.totalHours) return s
    return s + Math.max(0, l.totalHours - (l.idleMinutes ?? 0) / 60)
  }, 0)
  const faceVerifiedCount = filteredLogs.filter(l => !!l.clockInPhoto).length

  if (loading) return <LoadingSpinner />

  return (
    <div>
      {/* Face Preview Modal */}
      {previewLog && <FaceModal log={previewLog} onClose={() => setPreviewLog(null)} />}

      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div className="page-header-title">
          <h1>Workforce Attendance Sheet</h1>
          <p>Supervise chronological clocking entries, shift duration tallies, and workforce active rosters.</p>
        </div>
        <div className="no-print" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button
            onClick={handleSyncSheets}
            disabled={syncingSheets}
            className="btn-secondary"
            style={{
              padding: '10px 18px',
              background: 'linear-gradient(135deg, #10b981, #059669)',
              border: 'none',
              borderRadius: '10px',
              color: '#fff',
              fontWeight: 700,
              cursor: syncingSheets ? 'not-allowed' : 'pointer',
              fontSize: '14px',
              boxShadow: '0 4px 14px rgba(16,185,129,0.35)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              opacity: syncingSheets ? 0.7 : 1,
            }}
          >
            <RefreshCw size={15} style={{ animation: syncingSheets ? 'spin 1s linear infinite' : 'none' }} />
            {syncingSheets ? 'Syncing...' : 'Sync Google Sheets'}
          </button>
          <button
            onClick={() => window.print()}
            className="btn-primary"
            style={{
              padding: '10px 20px',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              border: 'none',
              borderRadius: '10px',
              color: '#fff',
              fontWeight: 700,
              cursor: 'pointer',
              fontSize: '14px',
              boxShadow: '0 4px 14px rgba(99,102,241,0.35)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <Download size={15} /> Export PDF
          </button>
        </div>
      </div>

      {syncNotice && (
        <div style={{
          padding: '0.8rem 1.2rem',
          marginBottom: '1.2rem',
          borderRadius: '10px',
          background: syncNotice.startsWith('✅') ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
          border: syncNotice.startsWith('✅') ? '1px solid rgba(16,185,129,0.3)' : '1px solid rgba(239,68,68,0.3)',
          color: syncNotice.startsWith('✅') ? '#059669' : '#dc2626',
          fontSize: '14px',
          fontWeight: 600,
        }}>
          {syncNotice}
        </div>
      )}

      {/* Summary Stats */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <div className="card" style={{ flex: 1, minWidth: '160px', padding: '1.2rem 1.5rem' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Records</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.2rem' }}>{filteredLogs.length}</div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: '160px', padding: '1.2rem 1.5rem' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Active Hours</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#10b981', marginTop: '0.2rem' }}>{totalActiveHrs.toFixed(1)} hrs</div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: '160px', padding: '1.2rem 1.5rem' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Total Idle</div>
          <div style={{
            fontSize: '2rem', fontWeight: 800, marginTop: '0.2rem',
            color: totalIdleToday > 60 ? '#ef4444' : totalIdleToday > 20 ? '#f59e0b' : '#10b981'
          }}>
            {totalIdleToday} min
          </div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: '160px', padding: '1.2rem 1.5rem', borderLeft: '3px solid #10b981' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Face Verified</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#10b981', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span>🧑‍💼</span> {faceVerifiedCount}
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="card attendance-filters no-print" style={{ marginBottom: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
        <div style={{ flex: 2, minWidth: '220px' }}>
          <input
            type="text"
            placeholder="Search employee by name or code..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={{ width: '100%' }}
          />
        </div>
        <div style={{ flex: 1, minWidth: '150px' }}>
          <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} style={{ width: '100%' }} />
        </div>
        <div style={{ flex: 1, minWidth: '150px' }}>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: '100%' }}>
            <option value="ALL">All States</option>
            <option value="PRESENT">Present</option>
            <option value="ABSENT">Absent</option>
            <option value="LATE">Late</option>
            <option value="HALF_DAY">Half Day</option>
            <option value="ON_LEAVE">On Leave</option>
          </select>
        </div>
        <button className="btn-secondary" onClick={() => { setSearchTerm(''); setStatusFilter('ALL'); setDateFilter('') }} style={{ padding: '0.8rem 1rem' }}>
          Reset Filters
        </button>
      </div>

      {error && (
        <div style={{
          padding: '0.8rem 1.2rem',
          marginBottom: '1.2rem',
          borderRadius: '10px',
          background: 'rgba(239,68,68,0.12)',
          border: '1px solid rgba(239,68,68,0.3)',
          color: '#dc2626',
          fontSize: '14px',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <span>⚠️ {error}</span>
          <button onClick={() => setError('')} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontWeight: 800 }}>✕</button>
        </div>
      )}

      <div className="card table-container" style={{ marginTop: 0 }}>
          <table>
            <thead>
              <tr>
                <th style={{ width: '60px' }}>Face</th>
                <th>Code</th>
                <th>Employee Name</th>
                <th>Shift Date</th>
                <th>Clock In</th>
                <th>Device &amp; Location</th>
                <th>Clock Out</th>
                <th>Total Hours</th>
                <th style={{ color: '#10b981' }}>Active Hours</th>
                <th>Idle Time</th>
                <th>Status</th>
                <th className="no-print">Continue</th>
                <th className="no-print">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map(log => {
                const idle = log.idleMinutes ?? 0
                const badge = getIdleBadge(idle)
                const activeHrs = calcActiveHours(log.totalHours, idle)
                const name = `${log.employee?.firstName ?? ''} ${log.employee?.lastName ?? ''}`.trim()
                return (
                  <tr key={log.id}>
                    {/* ── Face column ── */}
                    <td style={{ textAlign: 'center' }}>
                      <FaceThumb
                        photo={log.clockInPhoto}
                        name={name}
                        onExpand={() => setPreviewLog(log)}
                      />
                    </td>

                    <td style={{ fontWeight: 700, fontFamily: 'var(--font-heading)' }}>
                      {log.employee?.employeeCode || 'N/A'}
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{name}</td>
                    <td>{new Date(log.date).toLocaleDateString()}</td>
                    <td style={{ color: 'var(--success)', fontWeight: 600 }}>
                      {log.clockIn ? new Date(log.clockIn).toLocaleTimeString() : '--'}
                    </td>
                    <td>
                      {(() => {
                        if (!log.clockIn) return <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>—</span>
                        const meta = parseLoginMethodMeta(log.loginMethod)
                        const isMobile = meta.device === 'Mobile' || meta.device === 'Tablet'
                        const hasCoords = typeof meta.lat === 'number' && typeof meta.lng === 'number'
                        const deviceLabel = [
                          meta.device,
                          meta.os && meta.os !== 'Other' ? meta.os : null,
                        ].filter(Boolean).join(' · ')
                        const detailSub = [meta.model, meta.browser].filter(Boolean).join(' · ')
                        return (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                width: 'fit-content',
                                padding: '2px 8px',
                                borderRadius: '999px',
                                fontSize: '0.73rem',
                                fontWeight: 700,
                                background: isMobile ? '#f5f3ff' : '#eff6ff',
                                color: isMobile ? '#6d28d9' : '#1d4ed8',
                                border: `1px solid ${isMobile ? '#ddd6fe' : '#bfdbfe'}`,
                              }}
                              title={detailSub ? `${deviceLabel} (${detailSub})` : deviceLabel}
                            >
                              {isMobile ? <Smartphone size={11} /> : <Laptop size={11} />}
                              <span>{deviceLabel}{meta.model ? ` (${meta.model})` : ''}</span>
                            </span>
                            {(hasCoords || meta.address) && (
                              <a
                                href={hasCoords ? `https://www.google.com/maps?q=${meta.lat},${meta.lng}` : '#'}
                                target={hasCoords ? '_blank' : undefined}
                                rel="noopener noreferrer"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  fontSize: '0.71rem',
                                  fontWeight: 600,
                                  color: meta.locationSource === 'IP' ? '#64748b' : '#0f766e',
                                  textDecoration: 'none',
                                }}
                                title={hasCoords ? `${meta.lat}, ${meta.lng} (${meta.locationSource || 'GPS'})` : meta.address}
                              >
                                <MapPin size={11} />
                                <span>
                                  {meta.address || `${meta.lat?.toFixed(4)}, ${meta.lng?.toFixed(4)}`}
                                  {meta.locationSource === 'IP' ? ' (Approx)' : ''}
                                </span>
                              </a>
                            )}
                          </div>
                        )
                      })()}
                    </td>
                    <td style={{ color: log.clockOut ? 'var(--secondary)' : 'var(--text-muted)', fontWeight: 600 }}>
                      {log.clockOut ? new Date(log.clockOut).toLocaleTimeString() : '--'}
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {log.totalHours ? `${log.totalHours} hrs` : '--'}
                    </td>
                    <td style={{ fontWeight: 700, color: '#10b981' }}>
                      {activeHrs ? `✅ ${activeHrs} hrs` : '--'}
                    </td>
                    <td>
                      {idle > 0 ? (
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: '4px',
                          padding: '3px 10px', borderRadius: '999px', fontSize: '0.78rem',
                          fontWeight: 700, background: badge.bg, color: badge.color, border: badge.border,
                        }}>
                          {idle > 30 ? '🔴' : idle > 10 ? '🟡' : '🟢'} {badge.label}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>—</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          padding: '4px 12px',
                          borderRadius: '9999px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          ...(
                            log.status === 'PRESENT'
                              ? { background: 'rgba(16, 185, 129, 0.12)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.3)' }
                              : log.status === 'LATE'
                              ? { background: 'rgba(251, 191, 36, 0.12)', color: '#f59e0b', border: '1px solid rgba(251, 191, 36, 0.3)' }
                              : log.status === 'HALF_DAY'
                              ? { background: 'rgba(249, 115, 22, 0.12)', color: '#ea580c', border: '1px solid rgba(249, 115, 22, 0.35)' }
                              : log.status === 'ON_LEAVE'
                              ? { background: 'rgba(139, 92, 246, 0.12)', color: '#8b5cf6', border: '1px solid rgba(139, 92, 246, 0.3)' }
                              : { background: 'rgba(239, 68, 68, 0.12)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)' }
                          )
                        }}>
                          {log.status || 'ABSENT'}
                        </span>
                        {(log.missedMeetingCount || 0) > 0 && (
                          <span
                            onClick={() => handleOpenAbsenceModal(log)}
                            title="View / manage missed meetings"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '2px 8px',
                              borderRadius: 999,
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              background: '#fef2f2',
                              color: '#b91c1c',
                              border: '1px solid #fecaca',
                              cursor: 'pointer',
                            }}
                          >
                            {log.missedMeetingCount} {log.missedMeetingCount === 1 ? 'Meeting' : 'Meetings'} Missed
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="no-print">
                      {log.clockOut ? (
                        <button 
                          onClick={() => handleContinue(log.id)}
                          disabled={actionLoading.has(log.id)}
                          className="btn-secondary" 
                          style={{
                            padding: '4px 8px', fontSize: '0.75rem',
                            color: actionLoading.has(log.id) ? '#94a3b8' : '#10b981',
                            borderColor: actionLoading.has(log.id) ? '#94a3b8' : '#10b981',
                            background: 'transparent',
                            cursor: actionLoading.has(log.id) ? 'not-allowed' : 'pointer',
                            opacity: actionLoading.has(log.id) ? 0.6 : 1,
                          }}
                          title="Continue Shift"
                        >
                          {actionLoading.has(log.id) ? '...' : 'Continue'}
                        </button>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>—</span>
                      )}
                    </td>
                    <td className="no-print">
                      {!String(log.id).startsWith('absent-') ? (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => handleOpenAbsenceModal(log)}
                            className="btn-secondary"
                            style={{
                              padding: '4px 8px',
                              fontSize: '0.75rem',
                              color: '#b45309',
                              borderColor: '#fcd34d',
                              background: '#fffbeb',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              whiteSpace: 'nowrap',
                            }}
                            title="Mark Meeting / Half-Day / Full-Day Absence"
                          >
                            <CalendarX2 size={12} />
                            Mark Absent{(log.missedMeetingCount || 0) > 0 ? ` (${log.missedMeetingCount})` : ''}
                          </button>
                          <button 
                            type="button"
                            onClick={() => setResetConfirmLog(log)}
                            disabled={actionLoading.has(log.id)}
                            className="btn-secondary" 
                            style={{
                              padding: '4px 8px', fontSize: '0.75rem',
                              color: actionLoading.has(log.id) ? '#94a3b8' : '#ef4444',
                              borderColor: actionLoading.has(log.id) ? '#94a3b8' : '#ef4444',
                              background: 'transparent',
                              cursor: actionLoading.has(log.id) ? 'not-allowed' : 'pointer',
                              opacity: actionLoading.has(log.id) ? 0.6 : 1,
                            }}
                            title="Reset Shift"
                          >
                            {actionLoading.has(log.id) ? '...' : 'Reset'}
                          </button>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>—</span>
                      )}
                    </td>
                  </tr>
                )
              })}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={12} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>
                    No matching shift attendance records logged.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      {/* Reset Shift Warning Modal */}
      {resetConfirmLog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Attendance Reset"
          onClick={(e) => { if (e.target === e.currentTarget) setResetConfirmLog(null) }}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            zIndex: 1250,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div style={{
            background: '#ffffff',
            borderRadius: 18,
            width: '100%',
            maxWidth: 440,
            overflow: 'hidden',
            boxShadow: '0 24px 64px rgba(15, 23, 42, 0.3)',
            border: '1px solid #fecaca',
          }}>
            <div style={{ height: 5, background: '#dc2626' }} />
            <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: '#fef2f2',
                  color: '#dc2626',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 800, color: '#0f172a' }}>
                    Warning: Reset Attendance Record?
                  </h3>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                    {resetConfirmLog.employee?.firstName} {resetConfirmLog.employee?.lastName} ({resetConfirmLog.employee?.employeeCode}) · {new Date(resetConfirmLog.date).toLocaleDateString('en-GB')}
                  </div>
                </div>
              </div>

              <div style={{
                padding: '11px 13px',
                borderRadius: 10,
                background: '#fef2f2',
                border: '1px solid #fecaca',
                fontSize: 12.8,
                color: '#7f1d1d',
                lineHeight: 1.5,
              }}>
                This will permanently delete this shift&apos;s clock-in / clock-out entry (and any meeting absence remarks for this shift) and allow the employee to clock in again. This action cannot be undone.
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setResetConfirmLog(null)}
                  style={{
                    padding: '8px 15px',
                    borderRadius: 9,
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#334155',
                    fontSize: 12.8,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleReset(resetConfirmLog.id)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 9,
                    border: 'none',
                    background: '#dc2626',
                    color: '#ffffff',
                    fontSize: 12.8,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Yes, Reset Shift
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mark Meeting / Session Absence Modal */}
      {absenceModalLog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mark Meeting or Day Absence"
          onClick={(e) => { if (e.target === e.currentTarget) setAbsenceModalLog(null) }}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(4px)',
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div style={{
            background: '#ffffff',
            borderRadius: 18,
            width: '100%',
            maxWidth: 560,
            maxHeight: '88vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: '0 24px 64px rgba(15, 23, 42, 0.28)',
            border: '1px solid #e2e8f0',
          }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 800, color: '#0f172a' }}>
                  Mark Meeting / Shift Absence
                </h3>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                  {absenceModalLog.employee?.firstName} {absenceModalLog.employee?.lastName} ({absenceModalLog.employee?.employeeCode}) · {new Date(absenceModalLog.date).toLocaleDateString('en-GB')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAbsenceModalLog(null)}
                style={{ width: 30, height: 30, borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', color: '#475569', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                aria-label="Close modal"
              >
                <X size={15} />
              </button>
            </div>

            <div style={{ padding: '16px 20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {(absenceModalLog.sessionAbsences?.length || 0) > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a' }}>
                    Recorded Missed Meetings Today ({absenceModalLog.sessionAbsences!.length})
                  </div>
                  {absenceModalLog.sessionAbsences!.map((sa) => (
                    <div key={sa.id} style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid #fecaca', background: '#fef2f2', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                      <div style={{ fontSize: 12 }}>
                        <div style={{ fontWeight: 800, color: '#991b1b' }}>
                          {sa.meetingTitle}{' '}
                          <span style={{ fontSize: 10.5, padding: '1px 6px', borderRadius: 999, background: '#ffffff', border: '1px solid #fca5a5', marginLeft: 4 }}>
                            {sa.scope === 'FULL_DAY' ? 'Full Day Absent' : sa.scope === 'HALF_DAY' ? 'Half Day Absent' : 'Section Only'}
                          </span>
                        </div>
                        <div style={{ color: '#475569', marginTop: 3 }}>{sa.comment}</div>
                      </div>
                      <button
                        type="button"
                        disabled={submittingAbsence}
                        onClick={() => handleRemoveMeetingAbsence(sa.id)}
                        title="Remove this entry"
                        style={{ border: 'none', background: '#ffffff', color: '#dc2626', borderRadius: 7, padding: 5, cursor: 'pointer', flexShrink: 0 }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleSaveMeetingAbsence} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                {absenceError && (
                  <div style={{ padding: '8px 11px', borderRadius: 9, background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 12, fontWeight: 600 }}>
                    {absenceError}
                  </div>
                )}

                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                    Absence Option *
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
                    {[
                      { value: 'SESSION_ONLY', label: 'Section / Meeting Only', desc: 'Keeps day Present, counts missed meeting' },
                      { value: 'HALF_DAY', label: 'Half Day Absent', desc: 'Marks day as Half Day' },
                      { value: 'FULL_DAY', label: 'Full Day Absent', desc: 'Marks whole day Absent' },
                    ].map((opt) => {
                      const active = absenceScope === opt.value
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setAbsenceScope(opt.value as MeetingAbsenceScope)}
                          style={{
                            padding: '8px 9px',
                            borderRadius: 10,
                            border: active ? '2px solid #4f46e5' : '1px solid #cbd5e1',
                            background: active ? '#eef2ff' : '#ffffff',
                            textAlign: 'left',
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ fontSize: 11.5, fontWeight: 800, color: active ? '#3730a3' : '#0f172a' }}>{opt.label}</div>
                          <div style={{ fontSize: 10.5, color: '#64748b', marginTop: 2, lineHeight: 1.3 }}>{opt.desc}</div>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <label style={{ fontSize: 11.5, fontWeight: 700, color: '#334155' }}>
                  Meeting / Section Name *
                  <input
                    type="text"
                    required
                    placeholder="e.g. 11:00 AM Daily Standup / Client Review"
                    value={meetingTitle}
                    onChange={(e) => setMeetingTitle(e.target.value)}
                    style={{ width: '100%', marginTop: 4, padding: '8px 11px', borderRadius: 9, border: '1px solid #cbd5e1', fontSize: 13, color: '#0f172a' }}
                  />
                </label>

                <label style={{ fontSize: 11.5, fontWeight: 700, color: '#334155' }}>
                  HR Comment / Reason (shown on Employee Calendar) *
                  <textarea
                    required
                    rows={3}
                    placeholder="Explain why HR marked this absence..."
                    value={absenceComment}
                    onChange={(e) => setAbsenceComment(e.target.value)}
                    style={{ width: '100%', marginTop: 4, padding: '8px 11px', borderRadius: 9, border: '1px solid #cbd5e1', fontSize: 13, color: '#0f172a', resize: 'vertical' }}
                  />
                </label>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                  <button
                    type="button"
                    onClick={() => setAbsenceModalLog(null)}
                    style={{ padding: '8px 14px', borderRadius: 9, border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={submittingAbsence}
                    style={{ padding: '8px 16px', borderRadius: 9, border: 'none', background: '#4f46e5', color: '#ffffff', fontSize: 12.5, fontWeight: 700, cursor: submittingAbsence ? 'not-allowed' : 'pointer' }}
                  >
                    {submittingAbsence ? 'Saving...' : 'Save Absence Entry'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @media print {
          .no-print,
          .sidebar,
          .mobile-header,
          .mobile-overlay,
          .shell-topbar,
          .attendance-filters,
          th:last-child,
          td:last-child {
            display: none !important;
          }

          body {
            background: white !important;
            color: black !important;
          }

          .app-shell {
            display: block !important;
          }

          main.content {
            padding: 0 !important;
            margin: 0 !important;
            width: 100% !important;
          }

          .card {
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
            background: transparent !important;
          }

          .table-container {
            overflow: visible !important;
            margin-top: 1rem !important;
          }

          table {
            border: 1px solid #cbd5e1 !important;
            width: 100% !important;
          }

          th {
            background: #f1f5f9 !important;
            color: #0f172a !important;
            border-bottom: 2px solid #cbd5e1 !important;
          }

          td {
            border-bottom: 1px solid #e2e8f0 !important;
          }
        }
      `}</style>
    </div>
  )
}
