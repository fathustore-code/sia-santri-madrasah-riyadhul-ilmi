import { useEffect, useState, type FormEvent } from 'react'
import './App.css'
import { supabase } from './lib/supabase'
import StudentAttendance from './StudentAttendance'
import StudentReport from './StudentReport'

type Student = {
  id: string
  student_number: string
  full_name: string
}

type StudentProfile = {
  student_number: string | null
  full_name: string | null
  gender: string | null
  birth_place: string | null
  birth_date: string | null
  address: string | null
  guardian_name: string | null
  guardian_phone: string | null
  guardian_relationship: string | null
  enrollment_date: string | null
  status: string | null
}

type AttendanceSummary = {
  month: string
  total: number
  present: number
  permission: number
  sick: number
  alpha: number
  percentage: number
}

type SPPObligation = {
  id: string
  hijri_year?: number
  hijri_month?: number
  hijri_month_name?: string
  period_start_date?: string
  tariff_amount?: number
  discount_amount?: number
  billed_amount?: number
  paid_amount?: number
  allocated_amount?: number
  remaining_amount?: number
  status?: string
  notes?: string | null
}

type SPPPayment = {
  id: string
  payment_no?: string
  receipt_date?: string
  total_amount?: number
  cash_amount?: number
  transfer_amount?: number
  allocated_amount?: number
  notes?: string | null
}

type CalendarEvent = {
  id: string
  title: string
  description?: string | null
  category: string
  start_date: string
  end_date: string
}

type AcademicYearInfo = {
  id: string
  name: string
  start_date: string
  end_date: string
  is_active?: boolean
}

type HijriDateInfo = {
  gregorian_date: string
  hijri_year: number
  hijri_month: number
  hijri_day: number
  hijri_month_name: string
  notes?: string | null
}

type CalendarInformation = {
  academic_years?: AcademicYearInfo[]
  active_academic_year?: AcademicYearInfo | null
  events?: CalendarEvent[]
  hijri_dates?: HijriDateInfo[]
}

type StudentClassSchedule = {
  id: string
  day_of_week: number
  start_time: string
  end_time: string
  effective_from: string
  effective_until?: string | null
  subject_name: string
  teacher_name?: string | null
}

type StudentScheduleInformation = {
  academic_year?: AcademicYearInfo | null
  student_class?: { id: string; class_name: string; program_name?: string | null } | null
  items?: StudentClassSchedule[]
}

type AcademicResult = {
  academic_year_id: string
  semester_id: string
  semester_number: number
  subject_id: string
  subject_name: string
  semester_final_score: number | string | null
  annual_final_score: number | string | null
  is_annual_complete: boolean
}

type SPPInformation = {
  academic_year?: { id: string; name: string; start_date: string; end_date: string } | null
  summary?: {
    total_billed?: number
    total_allocated?: number
    total_paid?: number
    total_remaining?: number
    remaining_amount?: number
    total_periods?: number
    paid_periods?: number
    partial_periods?: number
    unpaid_periods?: number
  }
  obligations?: SPPObligation[]
  payments?: SPPPayment[]
}

const menuItems = [
  { id: 'beranda', icon: '⌂', label: 'Beranda' },
  { id: 'profil', icon: '♙', label: 'Profil Santri' },
  { id: 'absensi', icon: '▦', label: 'Absensi' },
  { id: 'nilai', icon: '✎', label: 'Nilai Akademik' },
  { id: 'jadwal', icon: '▤', label: 'Jadwal Pelajaran' },
  { id: 'rapor', icon: '▧', label: 'Rapor Digital' },
  { id: 'quran', icon: '۞', label: "Evaluasi Al-Qur'an" },
  { id: 'pembinaan', icon: '♡', label: 'Catatan Pembinaan' },
  { id: 'kalender', icon: '▣', label: 'Kalender Akademik' },
  { id: 'spp', icon: '◈', label: 'SPP Santri' },
]

const logoPath = '/logo-madrasah.png'

function App() {
  const [student, setStudent] = useState<Student | null>(null)
  const [mustChangePassword, setMustChangePassword] = useState(false)
  const [loading, setLoading] = useState(true)
  const [nis, setNis] = useState('')
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [activeMenu, setActiveMenu] = useState('beranda')
  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [attendanceSummary, setAttendanceSummary] = useState<AttendanceSummary | null>(null)
  const [attendanceSummaryLoading, setAttendanceSummaryLoading] = useState(false)
  const [sppInformation, setSppInformation] = useState<SPPInformation | null>(null)
  const [sppLoading, setSppLoading] = useState(false)
  const [sppError, setSppError] = useState('')
  const [calendarInformation, setCalendarInformation] = useState<CalendarInformation | null>(null)
  const [calendarLoading, setCalendarLoading] = useState(false)
  const [calendarError, setCalendarError] = useState('')
  const [scheduleInformation, setScheduleInformation] = useState<StudentScheduleInformation | null>(null)
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [scheduleError, setScheduleError] = useState('')
  const [academicResults, setAcademicResults] = useState<AcademicResult[]>([])
  const [academicResultsLoading, setAcademicResultsLoading] = useState(false)
  const [academicResultsError, setAcademicResultsError] = useState('')
  const [publishedReportCount, setPublishedReportCount] = useState<number | null>(null)
  const [reportStatusLoading, setReportStatusLoading] = useState(false)
  const [reportStatusError, setReportStatusError] = useState(false)
  const [calendarMonth, setCalendarMonth] = useState(() => new Date())
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(() => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()))

  useEffect(() => {
    let mounted = true

    const restoreSession = async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession()
        if (sessionData.session) {
          const { data, error } = await supabase.functions.invoke('student-login', {
            body: { action: 'me' },
          })

          if (error || !data?.student) {
            await supabase.auth.signOut()
          } else if (mounted) {
            setStudent(data.student)
            setMustChangePassword(Boolean(data.must_change_password))
          }
        }
      } catch (error) {
        if (mounted) {
          setMessage(error instanceof Error ? error.message : 'Gagal memulihkan sesi login.')
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void restoreSession()
    return () => { mounted = false }
  }, [])

  useEffect(() => {
    if (activeMenu !== 'profil' || !student) return

    let cancelled = false

    const loadProfile = async () => {
      setProfileLoading(true)
      setProfileError('')

      try {
        const { data, error } = await supabase.functions.invoke('student-profile')
        if (error) throw error
        if (data?.error) throw new Error(data.error)
        if (!data?.profile) throw new Error('Data profil belum tersedia.')
        if (!cancelled) setProfile(data.profile as StudentProfile)
      } catch (error) {
        if (!cancelled) {
          setProfileError(
            error instanceof Error ? error.message : 'Profil santri gagal dimuat.',
          )
        }
      } finally {
        if (!cancelled) setProfileLoading(false)
      }
    }

    void loadProfile()
    return () => { cancelled = true }
  }, [activeMenu, student?.id])

  // Ringkasan dashboard dimuat dari Edge Function yang sama dengan halaman Absensi.
  // Saat pengguna kembali ke Beranda, ringkasan dimuat ulang agar data tetap mutakhir.
  useEffect(() => {
    if (activeMenu !== 'beranda' || !student) return

    let cancelled = false

    const loadAttendanceSummary = async () => {
      setAttendanceSummaryLoading(true)

      try {
        const { data, error } = await supabase.functions.invoke(
          'student-attendance-history',
        )

        if (error) throw error
        if (data?.error) throw new Error(data.error)

        if (!cancelled) {
          setAttendanceSummary(
            data?.summary ? data.summary as AttendanceSummary : null,
          )
        }
      } catch (error) {
        console.error('Gagal memuat ringkasan absensi dashboard:', error)
        if (!cancelled) setAttendanceSummary(null)
      } finally {
        if (!cancelled) setAttendanceSummaryLoading(false)
      }
    }

    void loadAttendanceSummary()
    return () => { cancelled = true }
  }, [activeMenu, student?.id])

  // SPP dan Kalender tetap menggunakan Edge Function informasi portal yang sudah berjalan.
  useEffect(() => {
    if (!student || (activeMenu !== 'spp' && activeMenu !== 'beranda' && activeMenu !== 'kalender')) return
    let cancelled = false

    const loadPortalInformation = async () => {
      if (activeMenu === 'spp' || activeMenu === 'beranda') setSppLoading(true)
      if (activeMenu === 'kalender' || activeMenu === 'beranda') setCalendarLoading(true)
      setSppError('')
      setCalendarError('')
      try {
        const { data, error } = await supabase.functions.invoke('student-portal-information')
        if (error) throw error
        if (data?.error) throw new Error(data.error)
        if (!cancelled) {
          setSppInformation(data?.spp || null)
          setCalendarInformation(data?.calendar || null)
        }
      } catch (error) {
        if (!cancelled) {
          const message = error instanceof Error ? error.message : 'Informasi portal gagal dimuat.'
          if (activeMenu === 'spp' || activeMenu === 'beranda') { setSppError(message); setSppInformation(null) }
          if (activeMenu === 'kalender' || activeMenu === 'beranda') { setCalendarError(message); setCalendarInformation(null) }
        }
      } finally {
        if (!cancelled) { setSppLoading(false); setCalendarLoading(false) }
      }
    }

    void loadPortalInformation()
    return () => { cancelled = true }
  }, [activeMenu, student?.id])

  // Nilai akhir dibaca melalui RPC khusus santri; komponen mentah tidak dikirim ke aplikasi.
  useEffect(() => {
    if (!student || (activeMenu !== 'nilai' && activeMenu !== 'beranda')) return
    let cancelled = false
    const loadAcademicResults = async () => {
      setAcademicResultsLoading(true)
      setAcademicResultsError('')
      try {
        const { data, error } = await supabase.rpc('get_student_academic_results_v1')
        if (error) throw error
        if (!cancelled) setAcademicResults((data || []) as AcademicResult[])
      } catch (error) {
        if (!cancelled) {
          setAcademicResults([])
          setAcademicResultsError(error instanceof Error ? error.message : 'Nilai akademik gagal dimuat.')
        }
      } finally {
        if (!cancelled) setAcademicResultsLoading(false)
      }
    }
    void loadAcademicResults()
    return () => { cancelled = true }
  }, [activeMenu, student?.id])

  // Status rapor dashboard hanya menghitung arsip yang sudah berstatus published.
  useEffect(() => {
    if (!student || activeMenu !== 'beranda') return
    let cancelled = false
    const loadPublishedReportStatus = async () => {
      setReportStatusLoading(true)
      setReportStatusError(false)
      try {
        const { count, error } = await supabase
          .from('student_report_cards')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'published')
        if (error) throw error
        if (!cancelled) setPublishedReportCount(count ?? 0)
      } catch (error) {
        console.error('Gagal memuat status rapor dashboard:', error)
        if (!cancelled) {
          setPublishedReportCount(null)
          setReportStatusError(true)
        }
      } finally {
        if (!cancelled) setReportStatusLoading(false)
      }
    }
    void loadPublishedReportStatus()
    return () => { cancelled = true }
  }, [activeMenu, student?.id])

  // Jadwal pelajaran diambil dari Edge Function khusus, terpisah dari SPP dan Kaldik.
  useEffect(() => {
    if (!student || activeMenu !== 'jadwal') return
    let cancelled = false
    const loadStudentSchedule = async () => {
      setScheduleLoading(true)
      setScheduleError('')
      try {
        const { data, error } = await supabase.functions.invoke('student-class-schedule')
        if (error) throw error
        if (data?.error) throw new Error(data.error)
        if (!data?.schedule) throw new Error('Data jadwal pelajaran belum tersedia.')
        if (!cancelled) setScheduleInformation(data.schedule as StudentScheduleInformation)
      } catch (error) {
        if (!cancelled) {
          setScheduleError(error instanceof Error ? error.message : 'Jadwal pelajaran gagal dimuat.')
          setScheduleInformation(null)
        }
      } finally {
        if (!cancelled) setScheduleLoading(false)
      }
    }
    void loadStudentSchedule()
    return () => { cancelled = true }
  }, [activeMenu, student?.id])

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    setBusy(true)

    try {
      const { data, error } = await supabase.functions.invoke('student-login', {
        body: { action: 'login', nis: nis.trim(), password },
      })

      if (error) throw error
      if (!data?.session?.access_token || !data?.session?.refresh_token || !data?.student) {
        throw new Error(data?.error || 'NIS atau kata sandi tidak valid.')
      }

      const { error: sessionError } = await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      })
      if (sessionError) throw sessionError

      setStudent(data.student)
      setMustChangePassword(Boolean(data.must_change_password))
      setPassword('')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Login gagal. Periksa NIS dan kata sandi.')
    } finally {
      setBusy(false)
    }
  }

  const handleChangePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')

    if (newPassword.length < 8) {
      setMessage('Kata sandi baru minimal 8 karakter.')
      return
    }
    if (newPassword !== confirmPassword) {
      setMessage('Konfirmasi kata sandi belum sama.')
      return
    }

    setBusy(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword })
      if (updateError) throw updateError

      const { data, error } = await supabase.functions.invoke('student-login', {
        body: { action: 'password_changed' },
      })
      if (error) throw error
      if (data?.error) throw new Error(data.error)

      setMustChangePassword(false)
      setNewPassword('')
      setConfirmPassword('')
      setMessage('Kata sandi berhasil diperbarui.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Kata sandi belum berhasil diperbarui.')
    } finally {
      setBusy(false)
    }
  }

  const handleLogout = async () => {
    setBusy(true)
    await supabase.auth.signOut()
    setStudent(null)
    setMustChangePassword(false)
    setNis('')
    setPassword('')
    setProfile(null)
    setProfileError('')
    setAttendanceSummary(null)
    setSppInformation(null)
    setSppError('')
    setCalendarInformation(null)
    setCalendarError('')
    setActiveMenu('beranda')
    setMessage('')
    setBusy(false)
  }

  if (loading) {
    return (
      <main style={authScreen}>
        <section style={authCard}>
          <img src={logoPath} alt="Logo Madrasah Riyadhul Ilmi" style={authLogo} />
          <h1 style={authTitle}>SIA SANTRI</h1>
          <p style={authSubtitle}>Menyiapkan portal akademik santri...</p>
        </section>
      </main>
    )
  }

  if (!student) {
    return (
      <main style={authScreen}>
        <section style={authCard}>
          <img src={logoPath} alt="Logo Madrasah Riyadhul Ilmi" style={authLogo} />
          <span style={authEyebrow}>MADRASAH RIYADHUL ILMI</span>
          <h1 style={authTitle}>SIA SANTRI</h1>
          <p style={authSubtitle}>Sistem Informasi Akademik Santri</p>

          <form onSubmit={handleLogin} style={authForm}>
            <label style={authLabel}>
              Nomor Induk Santri (NIS)
              <input
                value={nis}
                onChange={(event) => setNis(event.target.value)}
                required
                autoComplete="username"
                placeholder="Masukkan NIS"
                style={authInput}
              />
            </label>
            <label style={authLabel}>
              Kata Sandi
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                style={authInput}
              />
            </label>
            {message && <p role="alert" style={authAlert}>{message}</p>}
            <button type="submit" disabled={busy} style={authPrimaryButton}>
              {busy ? 'Memeriksa...' : 'Masuk ke SIA SANTRI'}
            </button>
          </form>
          <p style={authFootnote}>Akses khusus santri Madrasah Riyadhul Ilmi</p>
        </section>
      </main>
    )
  }

  if (mustChangePassword) {
    return (
      <main style={authScreen}>
        <section style={authCard}>
          <img src={logoPath} alt="Logo Madrasah Riyadhul Ilmi" style={{ ...authLogo, width: 82, height: 82 }} />
          <span style={authEyebrow}>KEAMANAN AKUN SANTRI</span>
          <h1 style={{ ...authTitle, fontSize: 23 }}>Buat Kata Sandi Baru</h1>
          <p style={authSubtitle}>
            Halo, {student.full_name}. Demi keamanan akun, silakan ganti kata sandi awal sebelum melanjutkan.
          </p>
          <form onSubmit={handleChangePassword} style={authForm}>
            <label style={authLabel}>
              Kata sandi baru
              <input
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Minimal 8 karakter"
                style={authInput}
              />
            </label>
            <label style={authLabel}>
              Ulangi kata sandi baru
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                autoComplete="new-password"
                placeholder="Ketik ulang kata sandi"
                style={authInput}
              />
            </label>
            {message && <p role="status" style={authAlert}>{message}</p>}
            <button type="submit" disabled={busy} style={authPrimaryButton}>
              {busy ? 'Menyimpan...' : 'Simpan Kata Sandi'}
            </button>
            <button type="button" onClick={handleLogout} disabled={busy} style={authSecondaryButton}>
              Keluar
            </button>
          </form>
        </section>
      </main>
    )
  }

  const activeItem = menuItems.find((item) => item.id === activeMenu) || menuItems[0]

  const formatProfileDate = (value: string | null) => {
    if (!value) return 'Belum diisi'
    const date = new Date(`${value}T00:00:00`)
    if (Number.isNaN(date.getTime())) return value
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
  }

  const profileValue = (value: string | null) => value?.trim() || 'Belum diisi'

  const attendanceMonthLabel = attendanceSummary?.month
    ? new Date(`${attendanceSummary.month}-01T00:00:00`).toLocaleDateString('id-ID', {
        month: 'long',
        year: 'numeric',
      })
    : 'bulan ini'

  const formatRupiah = (value: unknown) => {
    const amount = Number(value || 0)
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
      .format(Number.isFinite(amount) ? amount : 0)
  }
  const formatCalendarDate = (value: string) => {
    if (!value) return 'Tanggal belum tersedia'
    const date = new Date(`${value}T00:00:00`)
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
  }
  const calendarCategoryLabel = (category: string) => ({
    exam: 'Ujian',
    activity: 'Kegiatan Madrasah',
    madrasah_holiday: 'Libur Madrasah',
    national_day: 'Hari Nasional',
  } as Record<string, string>)[category] || category
  const activeCalendarYear = calendarInformation?.active_academic_year
    || calendarInformation?.academic_years?.find((year) => year.is_active)
    || null
  const todayJakarta = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  const hijriToday = calendarInformation?.hijri_dates?.find((item) => item.gregorian_date === todayJakarta)
  const calendarEvents = (calendarInformation?.events || []).slice().sort((a, b) => a.start_date.localeCompare(b.start_date))

  const calendarMonthYear = calendarMonth.getFullYear()
  const calendarMonthIndex = calendarMonth.getMonth()
  const calendarMonthLabel = calendarMonth.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
  const firstCalendarWeekday = (new Date(calendarMonthYear, calendarMonthIndex, 1).getDay() + 6) % 7
  const daysInCalendarMonth = new Date(calendarMonthYear, calendarMonthIndex + 1, 0).getDate()
  const calendarCells = [...Array(firstCalendarWeekday).fill(null), ...Array.from({ length: daysInCalendarMonth }, (_, i) => i + 1)]
  while (calendarCells.length % 7 !== 0) calendarCells.push(null)
  const dateKey = (day: number) => `${calendarMonthYear}-${String(calendarMonthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  const eventsForSelectedDate = calendarEvents.filter(event => event.start_date <= selectedCalendarDate && event.end_date >= selectedCalendarDate)
  const eventsForDate = (key: string) => calendarEvents.filter(event => event.start_date <= key && event.end_date >= key)
  const selectedHijriDate = calendarInformation?.hijri_dates?.find(item => item.gregorian_date === selectedCalendarDate)
  const scheduleDays = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
  const scheduleItems = (scheduleInformation?.items || []).slice().sort((a, b) => a.day_of_week - b.day_of_week || a.start_time.localeCompare(b.start_time))
  const schedulesByDay = scheduleDays.map((label, dayIndex) => ({ label, dayIndex, items: scheduleItems.filter(item => item.day_of_week === dayIndex) }))
  const hijriMonthNames = ['Muharam', 'Safar', 'Rabiul Awal', 'Rabiul Akhir', 'Jumadil Awal', 'Jumadil Akhir', 'Rajab', 'Syaban', 'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah']
  const sppSummary = sppInformation?.summary || {}
  const sppRemaining = Number(sppSummary.total_remaining ?? sppSummary.remaining_amount ?? 0)
  const sppPaid = Number(sppSummary.total_allocated ?? sppSummary.total_paid ?? 0)
  const sppBilled = Number(sppSummary.total_billed ?? 0)
  const academicScoreLabel = (value: number | string | null) => {
    if (value === null || value === undefined || value === '') return '—'
    const score = Number(value)
    return Number.isFinite(score) ? score.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'
  }
  const semesterOneResults = academicResults.filter(item => item.semester_number === 1)
  const semesterTwoResults = academicResults.filter(item => item.semester_number === 2)
  const uniqueSubjects = (items: AcademicResult[]) => Array.from(new Map(items.map(item => [`${item.academic_year_id}:${item.subject_id}`, item])).values())
  const annualResults = uniqueSubjects(academicResults.filter(item => item.is_annual_complete && item.annual_final_score !== null))

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <img src={logoPath} alt="Logo Madrasah Riyadhul Ilmi" />
          </div>
          <div>
            <strong>RIYADHUL ILMI</strong>
            <span>SISTEM INFORMASI SANTRI</span>
          </div>
        </div>

        <div className="sidebar-label">MENU UTAMA</div>

        <nav className="menu-list">
          {menuItems.map((item) => (
            <button
              key={item.id}
              className={`menu-item ${activeMenu === item.id ? 'active' : ''}`}
              onClick={() => setActiveMenu(item.id)}
            >
              <span className="menu-icon">{item.icon}</span>
              <span>{item.label}</span>
              {activeMenu === item.id && <span className="active-dot" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="footer-emblem">✦</div>
          <p>Menuntut Ilmu<br />Meraih Keberkahan</p>
          <span>Madrasah Riyadhul Ilmi</span>
        </div>
        <button
          onClick={handleLogout}
          disabled={busy}
          style={{
            width: '100%',
            marginTop: 14,
            padding: '11px 12px',
            border: '1px solid rgba(255,255,255,.22)',
            borderRadius: 9,
            background: 'rgba(255,255,255,.08)',
            color: '#f1e7cd',
            fontSize: 12,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {busy ? 'Keluar...' : 'Keluar dari Akun'}
        </button>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="mobile-brand">
            <div className="brand-mark small">
              <img src={logoPath} alt="Logo Madrasah Riyadhul Ilmi" />
            </div>
            <strong>RIYADHUL ILMI</strong>
          </div>
          <div className="breadcrumb">
            MADRASAH <span>/</span> {activeItem.label.toUpperCase()}
          </div>
          <button className="profile-button" onClick={() => setActiveMenu('profil')}>
            <span className="avatar">{student.full_name.charAt(0).toUpperCase()}</span>
            <span className="profile-text">
              <strong>{student.full_name}</strong>
              <small>NIS: {student.student_number}</small>
            </span>
            <span className="profile-arrow">⌄</span>
          </button>
        </header>

        {activeMenu === 'beranda' ? (
          <div className="content">
            <section className="welcome-banner">
              <div className="welcome-content">
                <span className="eyebrow">PORTAL SANTRI DIGITAL</span>
                <h1>Assalamu’alaikum,<br /><em>{student.full_name}</em></h1>
                <p>
                  Selamat datang di Sistem Informasi Santri
                  Madrasah Riyadhul Ilmi.
                </p>
                <div className="banner-line" />
                <span className="banner-school">MADRASAH RIYADHUL ILMI</span>
              </div>
              <div className="banner-decoration">
                <div className="ornament" aria-label="Ilustrasi kitab terbuka" role="img">
                  <svg viewBox="0 0 120 96" width="112" height="90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M60 27C47 17 30 14 12 19v52c19-5 35-2 48 9 13-11 29-14 48-9V19C90 14 73 17 60 27Z" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M60 27v53M20 29c13-2 25 1 34 7M20 42c12-2 23 1 33 6M100 29c-13-2-25 1-34 7M100 42c-12-2-23 1-33 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".82" />
                    <path d="M12 19c-3 1-5 4-5 8v48c19-5 37-2 53 10 16-12 34-15 53-10V27c0-4-2-7-5-8" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity=".45" />
                  </svg>
                </div>
                <span>عِلْمٌ نَافِعٌ</span>
                <small>Ilmu yang bermanfaat</small>
              </div>
            </section>

            <section style={quoteCard} aria-label="Kutipan motivasi menuntut ilmu">
              <div style={quoteMark}>“</div>
              <p style={quoteText}>
                Barangsiapa yang tak sanggup memikul letihnya menuntut ilmu, maka bersiaplah ia untuk memikul pedihnya kebodohan sepanjang hidupnya.
              </p>
              <div style={quoteRule} />
              <span style={quoteAuthor}>NASEHAT ULAMA</span>
              <span style={quoteCaption}>RENUNGAN PENUNTUT ILMU</span>
            </section>

            <div className="section-heading">
              <div>
                <span className="eyebrow dark">RINGKASAN INFORMASI</span>
                <h2>Dashboard Santri</h2>
                <p>Pantau informasi pendidikan Anda dalam satu tempat.</p>
              </div>
              <div className="academic-chip">TAHUN PELAJARAN</div>
            </div>

            <section className="summary-grid">
              <article className="summary-card">
                <div className="card-icon green">▦</div>
                <span>KEHADIRAN</span>
                <strong>
                  {attendanceSummaryLoading && !attendanceSummary
                    ? '...'
                    : attendanceSummary
                      ? `${attendanceSummary.present}/${attendanceSummary.total}`
                      : '—'}
                </strong>
                <small>
                  {attendanceSummary
                    ? `${attendanceSummary.percentage}% hadir · ${attendanceMonthLabel}`
                    : 'Rekap kehadiran bulan ini'}
                </small>
                <button
                  type="button"
                  onClick={() => setActiveMenu('absensi')}
                  style={{
                    marginTop: 10,
                    padding: '7px 10px',
                    border: '1px solid #dce8df',
                    borderRadius: 8,
                    background: '#f5f8f5',
                    color: '#245b46',
                    fontSize: 11,
                    fontWeight: 700,
                    textAlign: 'left',
                    width: 'fit-content',
                  }}
                >
                  Lihat riwayat <span aria-hidden="true">↗</span>
                </button>
              </article>
              <article className="summary-card">
                <div className="card-icon gold">✎</div>
                <span>NILAI AKADEMIK</span>
                <strong>
                  {academicResultsLoading && academicResults.length === 0
                    ? '...'
                    : new Set(academicResults.map(item => item.subject_id)).size > 0
                      ? `${new Set(academicResults.map(item => item.subject_id)).size} Mapel`
                      : academicResultsError
                        ? 'Belum tersedia'
                        : 'Belum ada nilai'}
                </strong>
                <small>
                  {academicResultsError
                    ? 'Nilai belum dapat dimuat'
                    : academicResults.length > 0
                      ? `Nilai akhir tersedia · ${new Set(academicResults.map(item => item.semester_number)).size} semester`
                      : 'Menunggu nilai akhir dari guru'}
                </small>
                <button type="button" onClick={() => setActiveMenu('nilai')} style={{ marginTop: 10, padding: '7px 10px', border: '1px solid #e8e2cf', borderRadius: 8, background: '#fbf9f1', color: '#725d2d', fontSize: 11, fontWeight: 700, textAlign: 'left', width: 'fit-content' }}>
                  Lihat nilai <span aria-hidden="true">↗</span>
                </button>
              </article>
              <article className="summary-card">
                <div className="card-icon blue">▧</div>
                <span>RAPOR DIGITAL</span>
                <strong>
                  {reportStatusLoading && publishedReportCount === null
                    ? '...'
                    : reportStatusError
                      ? 'Tidak diketahui'
                      : (publishedReportCount || 0) > 0
                        ? 'Sudah terbit'
                        : 'Belum terbit'}
                </strong>
                <small>
                  {reportStatusError
                    ? 'Status belum dapat diperiksa'
                    : (publishedReportCount || 0) > 0
                      ? `${publishedReportCount} rapor resmi tersedia`
                      : 'Menunggu penerbitan Kepala Madrasah'}
                </small>
                <button type="button" onClick={() => setActiveMenu('rapor')} style={{ marginTop: 10, padding: '7px 10px', border: '1px solid #dce7ef', borderRadius: 8, background: '#f5f8fb', color: '#315b78', fontSize: 11, fontWeight: 700, textAlign: 'left', width: 'fit-content' }}>
                  Lihat rapor <span aria-hidden="true">↗</span>
                </button>
              </article>
              <article className="summary-card">
                <div className="card-icon purple">◈</div>
                <span>INFORMASI SPP</span>
                <strong>{sppLoading && !sppInformation ? '...' : sppInformation ? formatRupiah(sppRemaining) : '—'}</strong>
                <small>{sppInformation ? `Sisa tagihan · ${formatRupiah(sppPaid)} telah dibayar` : sppError ? 'Informasi belum dapat dimuat' : 'Pembayaran dan tunggakan'}</small>
                <button type="button" onClick={() => setActiveMenu('spp')} style={{ marginTop: 10, padding: '7px 10px', border: '1px solid #e6def0', borderRadius: 8, background: '#faf7fc', color: '#65427c', fontSize: 11, fontWeight: 700, textAlign: 'left', width: 'fit-content' }}>
                  Lihat rincian <span aria-hidden="true">↗</span>
                </button>
              </article>
            </section>

            <div className="section-heading module-heading">
              <div>
                <span className="eyebrow dark">LAYANAN DIGITAL</span>
                <h2>Layanan Santri</h2>
                <p>Pilih layanan untuk melihat informasi Anda.</p>
              </div>
            </div>

            <section className="module-grid">
              {menuItems.slice(1).map((item) => (
                <button
                  className="module-card"
                  key={item.id}
                  onClick={() => setActiveMenu(item.id)}
                >
                  <span className="module-icon">{item.icon}</span>
                  <strong>{item.label}</strong>
                  <span className="module-arrow">↗</span>
                </button>
              ))}
            </section>

            <footer className="page-footer">
              <span>© Madrasah Riyadhul Ilmi</span>
              <span>Sistem Informasi Santri</span>
            </footer>
          </div>
        ) : activeMenu === 'profil' ? (
          <div className="content">
            <div className="section-heading">
              <div>
                <span className="eyebrow dark">IDENTITAS SANTRI</span>
                <h2>Profil Santri</h2>
                <p>Informasi identitas yang tercatat pada data resmi madrasah.</p>
              </div>
            </div>

            {profileLoading ? (
              <section className="empty-panel">
                <div className="empty-icon">♙</div>
                <h3>Memuat Profil Santri</h3>
                <p>Mohon tunggu, data profil sedang diambil dengan aman.</p>
              </section>
            ) : profileError ? (
              <section className="empty-panel">
                <div className="empty-icon">!</div>
                <h3>Profil Belum Dapat Ditampilkan</h3>
                <p>{profileError}</p>
                <button className="back-button" onClick={() => setActiveMenu('beranda')}>
                  ← Kembali ke Beranda
                </button>
              </section>
            ) : profile ? (
              <section style={profileCard}>
                <div style={profileHeader}>
                  <div style={profileAvatar}>♙</div>
                  <div style={{ minWidth: 0 }}>
                    <span style={profileEyebrow}>DATA RESMI SANTRI</span>
                    <h3 style={profileName}>{profileValue(profile.full_name)}</h3>
                    <p style={profileNis}>NIS: {profileValue(profile.student_number)}</p>
                  </div>
                </div>

                <div style={profileSectionTitle}>IDENTITAS PRIBADI</div>
                <div style={profileGrid}>
                  <ProfileField label="Jenis Kelamin" value={profileValue(profile.gender)} />
                  <ProfileField label="Tempat Lahir" value={profileValue(profile.birth_place)} />
                  <ProfileField label="Tanggal Lahir" value={formatProfileDate(profile.birth_date)} />
                  <ProfileField label="Tanggal Masuk" value={formatProfileDate(profile.enrollment_date)} />
                  <ProfileField label="Status Santri" value={profileValue(profile.status)} />
                  <ProfileField label="Alamat" value={profileValue(profile.address)} wide />
                </div>

                <div style={profileSectionTitle}>DATA ORANG TUA / WALI</div>
                <div style={profileGrid}>
                  <ProfileField label="Nama Orang Tua / Wali" value={profileValue(profile.guardian_name)} />
                  <ProfileField label="Hubungan dengan Santri" value={profileValue(profile.guardian_relationship)} />
                  <ProfileField label="Nomor Telepon Wali" value={profileValue(profile.guardian_phone)} />
                </div>

                <div style={profileNotice}>
                  <strong>Informasi hanya dapat dilihat.</strong>
                  <span>Jika terdapat data yang kurang tepat, silakan hubungi Admin Madrasah untuk pengajuan koreksi.</span>
                </div>
              </section>
            ) : (
              <section className="empty-panel">
                <div className="empty-icon">♙</div>
                <h3>Data Profil Belum Tersedia</h3>
                <p>Data profil santri belum dapat ditemukan. Silakan hubungi Admin Madrasah.</p>
                <button className="back-button" onClick={() => setActiveMenu('beranda')}>
                  ← Kembali ke Beranda
                </button>
              </section>
            )}

            <button className="back-button" onClick={() => setActiveMenu('beranda')} style={{ marginTop: 18 }}>
              ← Kembali ke Beranda
            </button>
          </div>
        ) : activeMenu === 'absensi' ? (
          <div className="content attendance-page-content">
            <button
              type="button"
              className="back-button"
              onClick={() => setActiveMenu('beranda')}
              style={{ marginBottom: 16 }}
            >
              ← Kembali ke Beranda
            </button>
            <StudentAttendance />
          </div>
        ) : activeMenu === 'nilai' ? (
          <div className="content">
            <button type="button" className="back-button" onClick={() => setActiveMenu('beranda')} style={{ marginBottom: 16 }}>
              ← Kembali ke Beranda
            </button>
            <div className="section-heading">
              <div>
                <span className="eyebrow dark">HASIL PENILAIAN SANTRI</span>
                <h2>Nilai Akademik</h2>
                <p>Nilai akhir setiap mata pelajaran ditampilkan setelah seluruh komponen penilaian pada semester tersebut lengkap.</p>
              </div>
            </div>
            {academicResultsLoading ? (
              <section className="empty-panel"><div className="empty-icon">✎</div><h3>Memuat Nilai Akademik</h3><p>Mohon tunggu, hasil penilaian sedang diambil dengan aman.</p></section>
            ) : academicResultsError ? (
              <section className="empty-panel"><div className="empty-icon">!</div><h3>Nilai Belum Dapat Ditampilkan</h3><p>{academicResultsError}</p></section>
            ) : academicResults.length === 0 ? (
              <section className="empty-panel"><div className="empty-icon">✎</div><h3>Nilai Belum Tersedia</h3><p>Belum ada mata pelajaran dengan nilai akhir semester yang lengkap. Nilai akan muncul satu per satu setelah penilaian setiap mata pelajaran diselesaikan oleh guru.</p></section>
            ) : (
              <>
                {[{ number: 1, title: 'Semester 1', items: uniqueSubjects(semesterOneResults) }, { number: 2, title: 'Semester 2', items: uniqueSubjects(semesterTwoResults) }].map(group => (
                  <section key={group.number} style={{ ...calendarPanel, marginTop: 12 }}>
                    <div style={calendarPanelHeader}>
                      <div><span style={calendarEyebrow}>HASIL PER SEMESTER</span><h3 style={calendarPanelTitle}>{group.title}</h3></div>
                      <span style={calendarCount}>{group.items.length} mata pelajaran</span>
                    </div>
                    {group.items.length === 0 ? (
                      <p style={calendarEmpty}>Belum ada nilai akhir yang lengkap untuk {group.title.toLowerCase()}.</p>
                    ) : (
                      <div style={{ display: 'grid', gap: 8 }}>
                        {group.items.map(item => (
                          <article key={`${item.academic_year_id}:${item.subject_id}`} style={scheduleItemCard}>
                            <div style={{ minWidth: 0, flex: 1 }}><strong style={scheduleSubject}>{item.subject_name}</strong><span style={scheduleTeacher}>Nilai akhir {group.title}</span></div>
                            <strong style={{ ...sppMetricValue, color: '#236b4b', fontSize: 19 }}>{academicScoreLabel(item.semester_final_score)}</strong>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                ))}
                <section style={{ ...calendarPanel, marginTop: 12 }}>
                  <div style={calendarPanelHeader}><div><span style={calendarEyebrow}>REKAP TAHUNAN</span><h3 style={calendarPanelTitle}>Nilai Tahunan</h3></div><span style={calendarCount}>{annualResults.length} mata pelajaran</span></div>
                  {annualResults.length === 0 ? (
                    <p style={calendarEmpty}>Nilai tahunan akan muncul setelah nilai Semester 1 dan Semester 2 pada mata pelajaran yang sama lengkap.</p>
                  ) : (
                    <div style={{ display: 'grid', gap: 8 }}>
                      {annualResults.map(item => (
                        <article key={`${item.academic_year_id}:${item.subject_id}`} style={scheduleItemCard}>
                          <div style={{ minWidth: 0, flex: 1 }}><strong style={scheduleSubject}>{item.subject_name}</strong><span style={scheduleTeacher}>Nilai akhir tahunan</span></div>
                          <strong style={{ ...sppMetricValue, color: '#236b4b', fontSize: 19 }}>{academicScoreLabel(item.annual_final_score)}</strong>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
                <p style={{ ...sppReadOnlyNote, marginTop: 14 }}>Halaman ini hanya menampilkan nilai akhir. Rincian nilai UKD dan UAS tidak ditampilkan. Rapor Digital tetap diterbitkan secara terpisah setelah pemeriksaan Admin/Principal dan penerbitan Kepala Madrasah.</p>
              </>
            )}
          </div>
        ) : activeMenu === 'kalender' ? (
          <div className="content">
            <button type="button" className="back-button" onClick={() => setActiveMenu('beranda')} style={{ marginBottom: 16 }}>
              ← Kembali ke Beranda
            </button>
            <div className="section-heading">
              <div>
                <span className="eyebrow dark">INFORMASI AKADEMIK</span>
                <h2>Kalender Pendidikan</h2>
                <p>Pilih tanggal untuk melihat kegiatan dan catatan resmi madrasah.</p>
              </div>
            </div>
            {calendarLoading ? (
              <section className="empty-panel"><div className="empty-icon">▣</div><h3>Memuat Kalender Pendidikan</h3><p>Mohon tunggu, kalender sedang diambil.</p></section>
            ) : calendarError ? (
              <section className="empty-panel"><div className="empty-icon">!</div><h3>Kalender Belum Dapat Ditampilkan</h3><p>{calendarError}</p></section>
            ) : (
              <>
                <section style={calendarYearCard}>
                  <span style={calendarEyebrow}>TAHUN AJARAN AKTIF</span>
                  <strong style={calendarYearName}>{activeCalendarYear?.name || 'Belum ada tahun ajaran aktif'}</strong>
                  {activeCalendarYear && <span style={calendarYearDates}>{formatCalendarDate(activeCalendarYear.start_date)} – {formatCalendarDate(activeCalendarYear.end_date)}</span>}
                </section>
                <section style={calendarPanel}>
                  <div style={calendarPanelHeader}>
                    <div><span style={calendarEyebrow}>KALENDER MADRASAH</span><h3 style={calendarPanelTitle}>{calendarMonthLabel}</h3></div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" aria-label="Bulan sebelumnya" onClick={() => setCalendarMonth(new Date(calendarMonthYear, calendarMonthIndex - 1, 1))} style={calendarNavButton}>‹</button>
                      <button type="button" aria-label="Bulan berikutnya" onClick={() => setCalendarMonth(new Date(calendarMonthYear, calendarMonthIndex + 1, 1))} style={calendarNavButton}>›</button>
                    </div>
                  </div>
                  <div style={calendarGrid}>
                    {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(day => <div key={day} style={calendarWeekday}>{day}</div>)}
                    {calendarCells.map((day, index) => {
                      if (!day) return <div key={`empty-${index}`} />
                      const key = dateKey(day)
                      const dayEvents = eventsForDate(key)
                      const selected = selectedCalendarDate === key
                      const isToday = todayJakarta === key
                      return <button key={key} type="button" onClick={() => setSelectedCalendarDate(key)} style={{ ...calendarDayButton, ...(selected ? calendarDaySelected : {}), ...(isToday && !selected ? calendarDayToday : {}) }}>
                        <span>{day}</span>
                        {dayEvents.length > 0 && <span style={calendarEventDot} />}
                      </button>
                    })}
                  </div>
                  <div style={calendarLegend}><span><i style={{ ...calendarEventDot, display: 'inline-block' }} /> Ada kegiatan</span><span><i style={{ ...calendarTodayDot, display: 'inline-block' }} /> Hari ini</span></div>
                </section>
                <section style={{ ...calendarHijriCard, marginTop: 12 }}>
                  <div style={calendarHijriIcon}>☾</div>
                  <div style={{ minWidth: 0 }}>
                    <span style={calendarEyebrow}>TANGGAL DIPILIH</span>
                    <strong style={calendarHijriName}>{formatCalendarDate(selectedCalendarDate)}</strong>
                    <span style={calendarYearDates}>{selectedHijriDate ? `${selectedHijriDate.hijri_day} ${selectedHijriDate.hijri_month_name} ${selectedHijriDate.hijri_year} H` : 'Tanggal Hijriah belum tersedia'}</span>
                  </div>
                </section>
                <section style={{ ...calendarPanel, marginTop: 12 }}>
                  <div style={calendarPanelHeader}><div><span style={calendarEyebrow}>CATATAN HARIAN</span><h3 style={calendarPanelTitle}>Agenda pada tanggal ini</h3></div><span style={calendarCount}>{eventsForSelectedDate.length} agenda</span></div>
                  {eventsForSelectedDate.length === 0 ? <p style={calendarEmpty}>Tidak ada catatan kegiatan pada tanggal ini.</p> : <div style={{ display: 'grid', gap: 10 }}>
                    {eventsForSelectedDate.map(event => <article key={event.id} style={calendarEventCard}>
                      <div style={calendarEventTop}><span style={calendarEventCategory}>{calendarCategoryLabel(event.category)}</span><span style={calendarEventDate}>{formatCalendarDate(event.start_date)}{event.end_date !== event.start_date ? ` – ${formatCalendarDate(event.end_date)}` : ''}</span></div>
                      <strong style={calendarEventTitle}>{event.title}</strong>
                      {event.description && <p style={calendarEventDescription}>{event.description}</p>}
                    </article>)}
                  </div>}
                </section>
                <p style={sppReadOnlyNote}>Kalender ini hanya dapat dilihat. Perubahan agenda dilakukan melalui administrasi SIA GURU.</p>
              </>
            )}
          </div>
        ) : activeMenu === 'jadwal' ? (
          <div className="content">
            <button type="button" className="back-button" onClick={() => setActiveMenu('beranda')} style={{ marginBottom: 16 }}>
              ← Kembali ke Beranda
            </button>
            <div className="section-heading"><div><span className="eyebrow dark">INFORMASI AKADEMIK</span><h2>Jadwal Pelajaran</h2><p>Jadwal ditampilkan otomatis sesuai kelas aktif santri.</p></div></div>
            {scheduleLoading ? <section className="empty-panel"><div className="empty-icon">▤</div><h3>Memuat Jadwal Pelajaran</h3><p>Mohon tunggu, jadwal kelas sedang diambil.</p></section> : scheduleError ? <section className="empty-panel"><div className="empty-icon">!</div><h3>Jadwal Belum Dapat Ditampilkan</h3><p>{scheduleError}</p></section> : !scheduleInformation?.student_class ? <section className="empty-panel"><div className="empty-icon">♙</div><h3>Kelas Belum Ditentukan</h3><p>Data kelas santri belum ditemukan pada tahun ajaran aktif. Silakan hubungi Admin Madrasah.</p></section> : <>
              <section style={scheduleClassCard}><span style={calendarEyebrow}>PROGRAM PENDIDIKAN</span><strong style={calendarYearName}>{scheduleInformation.student_class.program_name || 'Program belum tercatat'}</strong><span style={{ ...calendarYearDates, display: 'block', marginTop: 6 }}>Kelas: {scheduleInformation.student_class.class_name}</span><span style={calendarYearDates}>{scheduleInformation.academic_year?.name || activeCalendarYear?.name || 'Tahun ajaran aktif'}</span></section>
              {scheduleItems.length === 0 ? <section className="empty-panel"><div className="empty-icon">▤</div><h3>Jadwal Belum Tersedia</h3><p>Belum ada jadwal pelajaran aktif untuk kelas ini.</p></section> : <div style={{ display: 'grid', gap: 12, marginTop: 14 }}>
                {schedulesByDay.filter(group => group.items.length > 0).map(group => <section key={group.label} style={scheduleDayCard}><h3 style={scheduleDayTitle}>{group.label}</h3><div style={{ display: 'grid', gap: 8 }}>{group.items.map(item => <article key={item.id} style={scheduleItemCard}><div style={scheduleTime}>{item.start_time.slice(0,5) === '18:30' ? 'Bakda Maghrib' : item.start_time.slice(0,5) === '19:30' ? 'Bakda Isya' : `${item.start_time.slice(0,5)} – ${item.end_time.slice(0,5)}`}</div><div style={{ minWidth: 0, flex: 1 }}><strong style={scheduleSubject}>{item.subject_name}</strong><span style={scheduleTeacher}>{item.teacher_name || 'Guru pengampu belum tercatat'}</span></div><span style={scheduleSubjectIcon}>▤</span></article>)}</div></section>)}
              </div>}
              <p style={sppReadOnlyNote}>Jadwal ini hanya dapat dilihat dan mengikuti pengaturan kelas, mata pelajaran, serta guru pengampu di SIA GURU.</p>
            </>}
          </div>
        ) : activeMenu === 'rapor' ? (
          <div className="content">
            <button type="button" className="back-button" onClick={() => setActiveMenu('beranda')} style={{ marginBottom: 16 }}>
              ← Kembali ke Beranda
            </button>
            <StudentReport />
          </div>
        ) : activeMenu === 'spp' ? (
          <div className="content">
            <button type="button" className="back-button" onClick={() => setActiveMenu('beranda')} style={{ marginBottom: 16 }}>
              ← Kembali ke Beranda
            </button>
            <div className="section-heading">
              <div>
                <span className="eyebrow dark">INFORMASI KEUANGAN SANTRI</span>
                <h2>Informasi SPP</h2>
                <p>Rincian tagihan dan pembayaran SPP yang tercatat di madrasah.</p>{sppInformation?.academic_year?.name && <p style={{ marginTop: 6, color: '#246047', fontWeight: 800 }}>Tahun SPP: {sppInformation.academic_year.name}</p>}
              </div>
            </div>
            {sppLoading ? (
              <section className="empty-panel"><div className="empty-icon">◈</div><h3>Memuat Informasi SPP</h3><p>Mohon tunggu, data tagihan sedang diambil dengan aman.</p></section>
            ) : sppError ? (
              <section className="empty-panel"><div className="empty-icon">!</div><h3>Informasi SPP Belum Dapat Ditampilkan</h3><p>{sppError}</p><button className="back-button" onClick={() => setActiveMenu('beranda')}>← Kembali ke Beranda</button></section>
            ) : sppInformation ? (
              <>
                <section style={sppSummaryGrid}>
                  <div style={sppMetricCard}><span style={sppMetricLabel}>TOTAL TAGIHAN</span><strong style={sppMetricValue}>{formatRupiah(sppBilled)}</strong></div>
                  <div style={sppMetricCard}><span style={sppMetricLabel}>SUDAH DIBAYAR</span><strong style={{ ...sppMetricValue, color: '#236b4b' }}>{formatRupiah(sppPaid)}</strong></div>
                  <div style={sppMetricCard}><span style={sppMetricLabel}>SISA TAGIHAN</span><strong style={{ ...sppMetricValue, color: sppRemaining > 0 ? '#a35b22' : '#236b4b' }}>{formatRupiah(sppRemaining)}</strong></div>
                </section>
                <section style={sppPanel}>
                  <div style={sppPanelHeader}><div><span style={sppPanelEyebrow}>RINCIAN KEWAJIBAN</span><h3 style={sppPanelTitle}>Tagihan SPP per Periode</h3></div><span style={sppCountPill}>{(sppInformation.obligations || []).length} periode</span></div>
                  {(sppInformation.obligations || []).length === 0 ? <p style={sppEmptyText}>Belum ada data tagihan SPP yang tercatat.</p> : (
                    <div style={{ display: 'grid', gap: 10 }}>
                      {(sppInformation.obligations || []).map((item) => {
                        const billed = Number(item.billed_amount || 0)
                        const paid = Number(item.paid_amount ?? item.allocated_amount ?? 0)
                        const remaining = Number(item.remaining_amount ?? Math.max(0, billed - paid))
                        const status = item.status || (remaining <= 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid')
                        const statusLabel = status === 'paid' ? 'LUNAS' : status === 'partial' ? 'DIBAYAR SEBAGIAN' : 'BELUM LUNAS'
                        const monthLabel = item.hijri_month_name || (item.hijri_month ? hijriMonthNames[item.hijri_month - 1] || `Bulan ${item.hijri_month}` : item.period_start_date || 'Periode SPP')
                        return <article key={item.id} style={sppObligationCard}>
                          <div style={sppObligationTop}><div style={{ minWidth: 0 }}><strong style={sppPeriodTitle}>{monthLabel}{item.hijri_year ? ` ${item.hijri_year} H` : ''}</strong><span style={sppPeriodSub}>Tagihan periode</span></div><span style={{ ...sppStatusPill, background: status === 'paid' ? '#e8f4ed' : status === 'partial' ? '#fff4df' : '#fff0ed', color: status === 'paid' ? '#236b4b' : status === 'partial' ? '#94621d' : '#a34637' }}>{statusLabel}</span></div>
                          <div style={sppAmountsGrid}><SPPAmount label="Tarif" value={formatRupiah(item.tariff_amount)} /><SPPAmount label="Potongan" value={formatRupiah(item.discount_amount)} /><SPPAmount label="Tagihan" value={formatRupiah(billed)} /><SPPAmount label="Terbayar" value={formatRupiah(paid)} /></div>
                          <div style={sppRemainingRow}><span>Sisa periode ini</span><strong>{formatRupiah(remaining)}</strong></div>
                        </article>
                      })}
                    </div>
                  )}
                </section>
                <section style={sppPanel}>
                  <div style={sppPanelHeader}><div><span style={sppPanelEyebrow}>RIWAYAT TRANSAKSI</span><h3 style={sppPanelTitle}>Pembayaran SPP</h3></div><span style={sppCountPill}>{(sppInformation.payments || []).length} transaksi</span></div>
                  {(sppInformation.payments || []).length === 0 ? <p style={sppEmptyText}>Belum ada riwayat pembayaran SPP.</p> : (
                    <div style={{ display: 'grid', gap: 9 }}>
                      {(sppInformation.payments || []).map((payment) => <article key={payment.id} style={sppPaymentRow}>
                        <div style={sppPaymentIcon}>✓</div><div style={{ flex: 1, minWidth: 0 }}><strong style={sppPaymentNo}>{payment.payment_no || 'Pembayaran SPP'}</strong><span style={sppPaymentDate}>{payment.receipt_date ? new Date(`${payment.receipt_date}T00:00:00`).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }) : 'Tanggal tidak tersedia'}</span>{(payment.notes || payment.allocated_amount !== undefined) && <small style={sppPaymentNote}>{payment.notes || `Dialokasikan: ${formatRupiah(payment.allocated_amount)}`}</small>}</div><strong style={sppPaymentAmount}>{formatRupiah(payment.total_amount)}</strong>
                      </article>)}
                    </div>
                  )}
                </section>
                <p style={sppReadOnlyNote}>Informasi ini bersifat hanya lihat dan mengikuti pencatatan resmi administrasi madrasah. Jika ada perbedaan data, silakan hubungi Admin Madrasah.</p>
              </>
            ) : <section className="empty-panel"><div className="empty-icon">◈</div><h3>Data SPP Belum Tersedia</h3><p>Belum ada informasi tagihan atau pembayaran SPP untuk akun ini.</p></section>}
          </div>
        ) : (
          <div className="content">
            <div className="section-heading">
              <div>
                <span className="eyebrow dark">LAYANAN SANTRI</span>
                <h2>{activeItem.label}</h2>
                <p>Informasi akan ditampilkan setelah akun santri terhubung.</p>
              </div>
            </div>
            <section className="empty-panel">
              <div className="empty-icon">{activeItem.icon}</div>
              <h3>{activeItem.label}</h3>
              <p>
                Layanan ini sedang disiapkan dan nantinya akan terhubung
                dengan data resmi madrasah.
              </p>
              <button className="back-button" onClick={() => setActiveMenu('beranda')}>
                ← Kembali ke Beranda
              </button>
            </section>
          </div>
        )}
      </main>
    </div>
  )
}

function SPPAmount({ label, value }: { label: string; value: string }) {
  return <div style={sppAmountCell}><span style={{ color: '#879188', fontSize: 9, fontWeight: 700 }}>{label}</span><strong style={{ color: '#344b3d', fontSize: 11, overflowWrap: 'anywhere' }}>{value}</strong></div>
}

function ProfileField({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <div style={{ ...profileField, ...(wide ? { gridColumn: '1 / -1' } : {}) }}>
      <span style={profileFieldLabel}>{label}</span>
      <strong style={profileFieldValue}>{value}</strong>
    </div>
  )
}

const sppSummaryGrid: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: 11, marginBottom: 15 }
const sppMetricCard: React.CSSProperties = { minWidth: 0, display: 'grid', gap: 8, padding: '17px 16px', border: '1px solid #e8e9e4', borderRadius: 13, background: '#fff', boxShadow: '0 5px 18px rgba(28, 57, 43, .04)' }
const sppMetricLabel: React.CSSProperties = { color: '#7d8981', fontSize: 10, fontWeight: 800, letterSpacing: 1 }
const sppMetricValue: React.CSSProperties = { color: '#254b3b', fontSize: 20, lineHeight: 1.25, overflowWrap: 'anywhere' }
const sppPanel: React.CSSProperties = { marginTop: 14, padding: 18, border: '1px solid #e7ebe5', borderRadius: 15, background: '#fff', boxShadow: '0 7px 22px rgba(28, 57, 43, .04)' }
const sppPanelHeader: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 15 }
const sppPanelEyebrow: React.CSSProperties = { color: '#a1844b', fontSize: 9, fontWeight: 800, letterSpacing: 1.3 }
const sppPanelTitle: React.CSSProperties = { margin: '4px 0 0', color: '#244838', fontSize: 17 }
const sppCountPill: React.CSSProperties = { flex: '0 0 auto', padding: '6px 9px', borderRadius: 20, background: '#f1f5f1', color: '#52705f', fontSize: 10, fontWeight: 800 }
const sppEmptyText: React.CSSProperties = { margin: 0, padding: '17px 12px', borderRadius: 10, background: '#f8faf7', color: '#78847c', textAlign: 'center', fontSize: 12 }
const sppObligationCard: React.CSSProperties = { padding: 14, border: '1px solid #edf0eb', borderRadius: 11, background: '#fcfdfb' }
const sppObligationTop: React.CSSProperties = { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, marginBottom: 13 }
const sppPeriodTitle: React.CSSProperties = { display: 'block', color: '#2d4939', fontSize: 13 }
const sppPeriodSub: React.CSSProperties = { display: 'block', marginTop: 3, color: '#8b968e', fontSize: 10 }
const sppStatusPill: React.CSSProperties = { flex: '0 0 auto', maxWidth: '48%', padding: '5px 8px', borderRadius: 20, fontSize: 9, fontWeight: 800, textAlign: 'center' }
const sppAmountsGrid: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(115px, 1fr))', gap: 8 }
const sppAmountCell: React.CSSProperties = { display: 'grid', gap: 4, padding: '9px 10px', borderRadius: 8, background: '#f5f7f4' }
const sppRemainingRow: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 10, paddingTop: 10, borderTop: '1px solid #e9eee8', color: '#718078', fontSize: 11 }
const sppPaymentRow: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 11, padding: '12px 0', borderBottom: '1px solid #edf0eb' }
const sppPaymentIcon: React.CSSProperties = { width: 34, height: 34, flex: '0 0 34px', display: 'grid', placeItems: 'center', borderRadius: 10, background: '#eaf4ed', color: '#2b704d', fontWeight: 900 }
const sppPaymentNo: React.CSSProperties = { display: 'block', color: '#2e493a', fontSize: 12, overflowWrap: 'anywhere' }
const sppPaymentDate: React.CSSProperties = { display: 'block', marginTop: 3, color: '#849087', fontSize: 10 }
const sppPaymentNote: React.CSSProperties = { display: 'block', marginTop: 4, color: '#78847c', fontSize: 10 }
const sppPaymentAmount: React.CSSProperties = { color: '#236b4b', fontSize: 12, textAlign: 'right', overflowWrap: 'anywhere' }
const sppReadOnlyNote: React.CSSProperties = { margin: '14px 2px 0', color: '#7e8981', fontSize: 11, lineHeight: 1.6 }

const profileCard: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #e5e9e4',
  borderRadius: 16,
  padding: '24px',
  boxShadow: '0 8px 24px rgba(28, 57, 43, .05)',
}
const profileHeader: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 16,
  paddingBottom: 22,
  borderBottom: '1px solid #edf0eb',
  marginBottom: 22,
}
const profileAvatar: React.CSSProperties = {
  width: 58,
  height: 58,
  flex: '0 0 58px',
  display: 'grid',
  placeItems: 'center',
  borderRadius: 16,
  background: '#edf4ef',
  color: '#245b46',
  fontSize: 27,
}
const profileEyebrow: React.CSSProperties = {
  color: '#9a7b3e',
  fontSize: 10,
  fontWeight: 800,
  letterSpacing: 1.5,
}
const profileName: React.CSSProperties = {
  margin: '5px 0 3px',
  color: '#173f31',
  fontSize: 21,
  lineHeight: 1.3,
  overflowWrap: 'anywhere',
}
const profileNis: React.CSSProperties = {
  margin: 0,
  color: '#718078',
  fontSize: 12,
}
const profileSectionTitle: React.CSSProperties = {
  margin: '22px 0 12px',
  color: '#9a7b3e',
  fontSize: 10,
  fontWeight: 800,
  letterSpacing: 1.3,
}
const profileGrid: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
  gap: 10,
}
const profileField: React.CSSProperties = {
  minWidth: 0,
  display: 'grid',
  gap: 6,
  padding: '13px 14px',
  border: '1px solid #edf0eb',
  borderRadius: 10,
  background: '#fbfcfa',
}
const profileFieldLabel: React.CSSProperties = {
  color: '#829087',
  fontSize: 10,
  fontWeight: 700,
}
const profileFieldValue: React.CSSProperties = {
  color: '#2d4036',
  fontSize: 13,
  lineHeight: 1.55,
  overflowWrap: 'anywhere',
  whiteSpace: 'pre-wrap',
}
const profileNotice: React.CSSProperties = {
  display: 'grid',
  gap: 5,
  marginTop: 22,
  padding: '14px 16px',
  borderRadius: 10,
  background: '#f8f5eb',
  border: '1px solid rgba(190, 157, 91, .3)',
  color: '#6e613f',
  fontSize: 12,
  lineHeight: 1.55,
}

const quoteCard: React.CSSProperties = {
  position: 'relative',
  overflow: 'hidden',
  margin: '22px 0 30px',
  padding: '24px 28px 22px',
  borderRadius: 16,
  border: '1px solid rgba(190, 157, 91, .38)',
  background: 'linear-gradient(115deg, #f8f5eb 0%, #fffdf8 58%, #f1ead9 100%)',
  boxShadow: '0 8px 24px rgba(28, 57, 43, .06)',
  textAlign: 'center',
}

const quoteMark: React.CSSProperties = {
  color: '#b39254',
  fontFamily: 'Georgia, serif',
  fontSize: 48,
  lineHeight: .8,
  height: 28,
}

const quoteText: React.CSSProperties = {
  maxWidth: 760,
  margin: '8px auto 14px',
  color: '#244638',
  fontFamily: "'Playfair Display', Georgia, serif",
  fontSize: 'clamp(16px, 2vw, 20px)',
  fontWeight: 600,
  lineHeight: 1.65,
  letterSpacing: '.1px',
}

const quoteRule: React.CSSProperties = {
  width: 42,
  height: 2,
  margin: '0 auto 11px',
  borderRadius: 2,
  background: '#b39254',
}

const quoteAuthor: React.CSSProperties = {
  display: 'block',
  color: '#9a7b3e',
  fontSize: 10,
  fontWeight: 800,
  letterSpacing: 2,
}

const quoteCaption: React.CSSProperties = {
  display: 'block',
  marginTop: 5,
  color: '#849087',
  fontSize: 9,
  letterSpacing: 1.2,
}

const authScreen: React.CSSProperties = {
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 20,
  boxSizing: 'border-box',
  background: 'radial-gradient(circle at top, #245b46 0%, #123d30 55%, #0b2c23 100%)',
  fontFamily: "'DM Sans', sans-serif",
}

const authCard: React.CSSProperties = {
  width: '100%',
  maxWidth: 420,
  boxSizing: 'border-box',
  background: '#fff',
  border: '1px solid rgba(201,170,102,.35)',
  borderRadius: 22,
  padding: '30px 28px',
  textAlign: 'center',
  boxShadow: '0 24px 70px rgba(0,0,0,.24)',
}

const authLogo: React.CSSProperties = {
  width: 94,
  height: 94,
  objectFit: 'contain',
  marginBottom: 12,
}

const authEyebrow: React.CSSProperties = {
  display: 'block',
  color: '#9a7b3e',
  fontSize: 10,
  fontWeight: 800,
  letterSpacing: 1.7,
}

const authTitle: React.CSSProperties = {
  color: '#123d30',
  margin: '8px 0 4px',
  fontFamily: "'Playfair Display', serif",
  fontSize: 29,
}

const authSubtitle: React.CSSProperties = {
  color: '#718078',
  margin: '0 0 22px',
  fontSize: 13,
  lineHeight: 1.65,
}

const authForm: React.CSSProperties = {
  display: 'grid',
  gap: 14,
  textAlign: 'left',
}

const authLabel: React.CSSProperties = {
  display: 'grid',
  gap: 7,
  color: '#34483e',
  fontSize: 12,
  fontWeight: 700,
}

const authInput: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  border: '1px solid #d7dfd8',
  borderRadius: 10,
  padding: '13px 14px',
  fontSize: 14,
  outlineColor: '#9a7b3e',
  background: '#fff',
  color: '#26372f',
}

const authPrimaryButton: React.CSSProperties = {
  border: 0,
  borderRadius: 10,
  padding: '14px 16px',
  background: '#123d30',
  color: '#fff',
  fontWeight: 800,
  fontSize: 13,
  cursor: 'pointer',
}

const authSecondaryButton: React.CSSProperties = {
  border: '1px solid #d7dfd8',
  borderRadius: 10,
  padding: '12px 15px',
  background: '#fff',
  color: '#34483e',
  fontWeight: 700,
  cursor: 'pointer',
}

const authAlert: React.CSSProperties = {
  color: '#9f3030',
  background: '#fff1ef',
  border: '1px solid #f1d2cc',
  borderRadius: 9,
  padding: 10,
  fontSize: 12,
  margin: 0,
  lineHeight: 1.5,
}

const authFootnote: React.CSSProperties = {
  color: '#9aa69e',
  fontSize: 10,
  marginTop: 22,
}


const calendarNavButton: React.CSSProperties = { width: 34, height: 34, border: '1px solid #e3e9e2', borderRadius: 9, background: '#fff', color: '#315542', fontSize: 22, cursor: 'pointer' }
const calendarGrid: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 5 }
const calendarWeekday: React.CSSProperties = { padding: '7px 0', textAlign: 'center', color: '#8a958d', fontSize: 10, fontWeight: 800 }
const calendarDayButton: React.CSSProperties = { minWidth: 0, minHeight: 42, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, border: '1px solid transparent', borderRadius: 9, background: '#f7f9f6', color: '#3b5144', fontSize: 12, fontWeight: 700, cursor: 'pointer' }
const calendarDaySelected: React.CSSProperties = { background: '#14583d', color: '#fff', borderColor: '#14583d' }
const calendarDayToday: React.CSSProperties = { borderColor: '#b18a43', background: '#fffaf0' }
const calendarEventDot: React.CSSProperties = { width: 5, height: 5, borderRadius: 99, background: '#c19543' }
const calendarTodayDot: React.CSSProperties = { width: 5, height: 5, borderRadius: 99, background: '#b18a43' }
const calendarLegend: React.CSSProperties = { display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 12, color: '#879188', fontSize: 10 }
const scheduleClassCard: React.CSSProperties = { display: 'grid', gap: 7, padding: 18, borderRadius: 14, background: 'linear-gradient(135deg, #123d30, #245b46)', color: '#fff' }
const scheduleDayCard: React.CSSProperties = { padding: 15, border: '1px solid #e7ebe5', borderRadius: 14, background: '#fff' }
const scheduleDayTitle: React.CSSProperties = { margin: '0 0 12px', color: '#244838', fontSize: 15 }
const scheduleItemCard: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 10, padding: 12, borderRadius: 10, background: '#f8faf7', border: '1px solid #edf0eb' }
const scheduleTime: React.CSSProperties = { flex: '0 0 90px', color: '#8a6b32', fontSize: 11, fontWeight: 800 }
const scheduleSubject: React.CSSProperties = { display: 'block', color: '#2d4939', fontSize: 13 }
const scheduleTeacher: React.CSSProperties = { display: 'block', marginTop: 4, color: '#849087', fontSize: 10 }
const scheduleSubjectIcon: React.CSSProperties = { color: '#9a7b3e', fontSize: 16 }

const calendarYearCard: React.CSSProperties = { display: 'grid', gap: 7, padding: 18, borderRadius: 14, background: 'linear-gradient(135deg, #123d30, #245b46)', color: '#fff', marginBottom: 12 }
const calendarEyebrow: React.CSSProperties = { color: '#a1844b', fontSize: 9, fontWeight: 800, letterSpacing: 1.2 }
const calendarYearName: React.CSSProperties = { color: '#fff', fontSize: 21, lineHeight: 1.3 }
const calendarYearDates: React.CSSProperties = { color: '#7d8b82', fontSize: 11, lineHeight: 1.5 }
const calendarHijriCard: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 13, padding: 16, border: '1px solid #e8e4d7', borderRadius: 13, background: '#fffdf7', marginBottom: 14 }
const calendarHijriIcon: React.CSSProperties = { width: 42, height: 42, flex: '0 0 42px', display: 'grid', placeItems: 'center', borderRadius: 12, background: '#f4ecd9', color: '#8b6a2f', fontSize: 23 }
const calendarHijriName: React.CSSProperties = { display: 'block', color: '#304b3b', fontSize: 15, margin: '4px 0' }
const calendarPanel: React.CSSProperties = { padding: 17, border: '1px solid #e7ebe5', borderRadius: 15, background: '#fff', boxShadow: '0 7px 22px rgba(28, 57, 43, .04)' }
const calendarPanelHeader: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 14 }
const calendarPanelTitle: React.CSSProperties = { margin: '4px 0 0', color: '#244838', fontSize: 17 }
const calendarCount: React.CSSProperties = { flex: '0 0 auto', padding: '6px 9px', borderRadius: 20, background: '#f1f5f1', color: '#52705f', fontSize: 10, fontWeight: 800 }
const calendarEmpty: React.CSSProperties = { margin: 0, padding: 17, borderRadius: 10, background: '#f8faf7', color: '#78847c', textAlign: 'center', fontSize: 12 }
const calendarEventCard: React.CSSProperties = { padding: 13, border: '1px solid #edf0eb', borderRadius: 11, background: '#fcfdfb' }
const calendarEventTop: React.CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 7, marginBottom: 8 }
const calendarEventCategory: React.CSSProperties = { padding: '5px 8px', borderRadius: 20, background: '#edf4ef', color: '#38634b', fontSize: 9, fontWeight: 800 }
const calendarEventDate: React.CSSProperties = { color: '#78847c', fontSize: 10 }
const calendarEventTitle: React.CSSProperties = { display: 'block', color: '#2d4939', fontSize: 13, lineHeight: 1.45 }
const calendarEventDescription: React.CSSProperties = { margin: '6px 0 0', color: '#748078', fontSize: 11, lineHeight: 1.6 }

export default App
