import { useEffect, useState, type FormEvent } from 'react'
import './App.css'
import { supabase } from './lib/supabase'

type Student = {
  id: string
  student_number: string
  full_name: string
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
                <div className="ornament">۞</div>
                <span>عِلْمٌ نَافِعٌ</span>
                <small>Ilmu yang bermanfaat</small>
              </div>
            </section>

            <section style={quoteCard} aria-label="Kutipan motivasi menuntut ilmu">
              <div style={quoteMark}>“</div>
              <p style={quoteText}>
                Jika kamu tidak tahan dengan lelahnya menuntut ilmu, maka kamu harus sanggup menahan pedihnya kebodohan.
              </p>
              <div style={quoteRule} />
              <span style={quoteAuthor}>IMAM SYAFI’I</span>
              <span style={quoteCaption}>NASIHAT UNTUK PARA PENUNTUT ILMU</span>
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
                <strong>—</strong>
                <small>Rekap kehadiran</small>
              </article>
              <article className="summary-card">
                <div className="card-icon gold">✎</div>
                <span>NILAI AKADEMIK</span>
                <strong>—</strong>
                <small>Hasil penilaian</small>
              </article>
              <article className="summary-card">
                <div className="card-icon blue">▧</div>
                <span>RAPOR DIGITAL</span>
                <strong>—</strong>
                <small>Status penerbitan</small>
              </article>
              <article className="summary-card">
                <div className="card-icon purple">◈</div>
                <span>INFORMASI SPP</span>
                <strong>—</strong>
                <small>Pembayaran dan tunggakan</small>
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

export default App
