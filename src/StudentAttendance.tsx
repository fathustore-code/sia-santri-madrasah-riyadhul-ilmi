import { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase'
import './StudentAttendance.css'

type AttendanceStatus = 'present' | 'permission' | 'sick' | 'alpha'

type AttendanceRecord = {
  id: string
  attendance_status: AttendanceStatus
  individual_note: string | null
  meeting_date: string
  class_name: string | null
  subject_name: string | null
  teacher_name: string | null
}

const statusMeta: Record<AttendanceStatus, { label: string; className: string }> = {
  present: { label: 'Hadir', className: 'attendance-status-present' },
  permission: { label: 'Izin', className: 'attendance-status-permission' },
  sick: { label: 'Sakit', className: 'attendance-status-sick' },
  alpha: { label: 'Alpa', className: 'attendance-status-alpha' },
}

function currentMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default function StudentAttendance() {
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [month, setMonth] = useState(currentMonth)
  const [visibleCount, setVisibleCount] = useState(6)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadAttendance = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError('')

    try {
      const { data, error: functionError } = await supabase.functions.invoke(
        'student-attendance-history',
      )
      if (functionError) throw functionError
      if (data?.error) throw new Error(data.error)
      setRecords(Array.isArray(data?.records) ? data.records : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Riwayat absensi belum dapat dimuat.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    void loadAttendance()
  }, [])

  const monthRecords = useMemo(
    () => records
      .filter((record) => record.meeting_date?.slice(0, 7) === month)
      .sort((a, b) => b.meeting_date.localeCompare(a.meeting_date)),
    [records, month],
  )

  const summary = useMemo(() => ({
    present: monthRecords.filter((item) => item.attendance_status === 'present').length,
    permission: monthRecords.filter((item) => item.attendance_status === 'permission').length,
    sick: monthRecords.filter((item) => item.attendance_status === 'sick').length,
    alpha: monthRecords.filter((item) => item.attendance_status === 'alpha').length,
  }), [monthRecords])

  const total = monthRecords.length
  const percentage = total ? Math.round((summary.present / total) * 100) : 0
  const visibleRecords = monthRecords.slice(0, visibleCount)

  return (
    <section className="student-attendance">
      <div className="attendance-heading">
        <div>
          <span className="attendance-eyebrow">PRESENSI PEMBELAJARAN</span>
          <h2>Riwayat Absensi</h2>
          <p>Pantau kehadiran pada setiap pertemuan belajar.</p>
        </div>
        <button
          type="button"
          className="attendance-refresh"
          onClick={() => void loadAttendance(true)}
          disabled={loading || refreshing}
          aria-label="Muat ulang riwayat absensi"
        >
          <span aria-hidden="true">↻</span>
          {refreshing ? 'Memuat...' : 'Perbarui'}
        </button>
      </div>

      <div className="attendance-toolbar">
        <label htmlFor="attendance-month">Bulan</label>
        <input
          id="attendance-month"
          type="month"
          value={month}
          onChange={(event) => {
            setMonth(event.target.value)
            setVisibleCount(6)
          }}
        />
        <span className="attendance-total">{total} pertemuan tercatat</span>
      </div>

      {loading ? (
        <div className="attendance-state">
          <span className="attendance-loader" />
          <strong>Memuat riwayat absensi</strong>
          <span>Mohon tunggu sebentar.</span>
        </div>
      ) : error ? (
        <div className="attendance-state attendance-state-error">
          <strong>Riwayat belum dapat ditampilkan</strong>
          <span>{error}</span>
          <button type="button" onClick={() => void loadAttendance()}>Coba lagi</button>
        </div>
      ) : (
        <>
          <div className="attendance-overview">
            <div className="attendance-summary-grid">
              <SummaryCard label="Hadir" value={summary.present} tone="present" />
              <SummaryCard label="Izin" value={summary.permission} tone="permission" />
              <SummaryCard label="Sakit" value={summary.sick} tone="sick" />
              <SummaryCard label="Alpa" value={summary.alpha} tone="alpha" />
            </div>
            <div className="attendance-rate">
              <div className="attendance-rate-top">
                <span>Persentase kehadiran</span>
                <strong>{percentage}%</strong>
              </div>
              <div className="attendance-progress" aria-label={`Kehadiran ${percentage}%`}>
                <span style={{ width: `${percentage}%` }} />
              </div>
              <small>Hadir dibanding seluruh pertemuan yang tercatat pada bulan ini.</small>
            </div>
          </div>

          <div className="attendance-list-header">
            <div>
              <h3>Daftar Pertemuan</h3>
              <span>Urutan terbaru</span>
            </div>
            <span className="attendance-month-label">
              {new Date(`${month}-01T00:00:00`).toLocaleDateString('id-ID', {
                month: 'long',
                year: 'numeric',
              })}
            </span>
          </div>

          {monthRecords.length === 0 ? (
            <div className="attendance-empty">
              <span aria-hidden="true">▤</span>
              <strong>Belum ada catatan absensi</strong>
              <p>Tidak ditemukan catatan pertemuan untuk bulan yang dipilih.</p>
            </div>
          ) : (
            <div className="attendance-record-list">
              {visibleRecords.map((record) => {
                const status = statusMeta[record.attendance_status] || statusMeta.alpha
                return (
                  <article className="attendance-record" key={record.id}>
                    <div className="attendance-date">
                      <strong>{new Date(`${record.meeting_date}T00:00:00`).getDate()}</strong>
                      <span>{new Date(`${record.meeting_date}T00:00:00`).toLocaleDateString('id-ID', { month: 'short' })}</span>
                    </div>
                    <div className="attendance-record-main">
                      <strong>{record.subject_name || 'Mata pelajaran'}</strong>
                      <span>
                        {record.class_name || 'Kelas'}{record.teacher_name ? ` · ${record.teacher_name}` : ''}
                      </span>
                      {record.individual_note && (
                        <small className="attendance-note">{record.individual_note}</small>
                      )}
                    </div>
                    <span className={`attendance-status ${status.className}`}>{status.label}</span>
                  </article>
                )
              })}
              {monthRecords.length > visibleCount && (
                <button
                  type="button"
                  className="attendance-more"
                  onClick={() => setVisibleCount((count) => count + 6)}
                >
                  Tampilkan 6 pertemuan berikutnya
                </button>
              )}
            </div>
          )}
        </>
      )}
      <div className="attendance-footnote">
        Data ditampilkan berdasarkan catatan absensi resmi madrasah.
      </div>
    </section>
  )
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string
  value: number
  tone: 'present' | 'permission' | 'sick' | 'alpha'
}) {
  return (
    <div className={`attendance-summary-card attendance-summary-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}
