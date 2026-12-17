import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

type AttendanceRecord = {
  attendance_status: 'present' | 'permission' | 'sick' | 'alpha'
}

export default function StudentDashboardAttendance() {
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const { data, error } = await supabase.functions.invoke('student-attendance-history')
        if (error) throw error
        if (data?.error) throw new Error(data.error)
        if (!cancelled) {
          setRecords(Array.isArray(data?.records) ? data.records : [])
          setFailed(false)
        }
      } catch {
        if (!cancelled) setFailed(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => { cancelled = true }
  }, [])

  const present = records.filter((item) => item.attendance_status === 'present').length
  const total = records.length
  const percentage = total ? Math.round((present / total) * 100) : 0

  return (
    <article className="summary-card">
      <div className="card-icon green">▦</div>
      <span>KEHADIRAN</span>
      <strong>{loading ? '…' : failed ? '—' : `${percentage}%`}</strong>
      <small>{loading ? 'Memuat rekap kehadiran' : failed ? 'Rekap belum tersedia' : `${present} hadir dari ${total} pertemuan`}</small>
    </article>
  )
}
