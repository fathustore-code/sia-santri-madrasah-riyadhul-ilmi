import { useEffect, useState } from 'react'
import './App.css'
import { supabase } from './lib/supabase'
import SupabaseStatus from './lib/SupabaseStatus'

type Student = {
  id: string
  student_number: string
  full_name: string
}

const menuItems = [
  { id: 'beranda', label: 'Beranda', icon: '⌂' },
  { id: 'profil', label: 'Profil Santri', icon: '◉' },
  { id: 'absensi', label: 'Absensi', icon: '✓' },
  { id: 'nilai', label: 'Nilai', icon: '▤' },
  { id: 'jadwal', label: 'Jadwal Pelajaran', icon: '▦' },
  { id: 'rapor', label: 'Rapor', icon: '▧' },
  { id: 'quran', label: 'Al-Qur’an', icon: '۞' },
  { id: 'pembinaan', label: 'Pembinaan', icon: '✦' },
  { id: 'kalender', label: 'Kalender Akademik', icon: '▣' },
  { id: 'spp', label: 'Informasi SPP', icon: 'Rp' },
]

export default function App() {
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
        const session = sessionData.session

        if (session) {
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
        if (mounted) setMessage(error instanceof Error ? error.message : 'Gagal memulihkan sesi login.')
      } finally {
        if (mounted) setLoading(false)
      }
    }

    restoreSession()
    return () => { mounted = false }
  }, [])

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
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

  const handleChangePassword = async (event: React.FormEvent<HTMLFormElement>) => {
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
      <main style={centerPage}>
        <img src="/icons/logo-madrasah.png" alt="Logo SIA SANTRI" style={{ width: 112, height: 112, objectFit: 'contain' }} />
        <p style={{ color: '#d1fae5', marginTop: 14 }}>Menyiapkan SIA SANTRI...</p>
      </main>
    )
  }

  if (!student) {
    return (
      <main style={centerPage}>
        <section style={authCard}>
          <img src="/icons/logo-madrasah.png" alt="Logo SIA SANTRI" style={{ width: 116, height: 116, objectFit: 'contain', marginBottom: 8 }} />
          <div style={{ color: '#047857', fontSize: 12, fontWeight: 800, letterSpacing: 2 }}>MADRASAH RIYADHUL ILMI</div>
          <h1 style={{ color: '#064e3b', margin: '8px 0 4px', fontSize: 28 }}>SIA SANTRI</h1>
          <p style={{ color: '#64748b', margin: '0 0 24px', fontSize: 14 }}>Sistem Informasi Akademik Santri</p>

          <form onSubmit={handleLogin} style={{ display: 'grid', gap: 13, textAlign: 'left' }}>
            <label style={fieldLabel}>Nomor Induk Santri (NIS)
              <input value={nis} onChange={e => setNis(e.target.value)} required autoComplete="username" placeholder="Masukkan NIS" style={fieldInput} />
            </label>
            <label style={fieldLabel}>Kata Sandi
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" placeholder="Masukkan kata sandi" style={fieldInput} />
            </label>
            {message && <p role="alert" style={alertText}>{message}</p>}
            <button type="submit" disabled={busy} style={primaryButton}>{busy ? 'Memeriksa...' : 'Masuk ke SIA SANTRI'}</button>
          </form>
          <p style={{ color: '#94a3b8', fontSize: 11, marginTop: 22 }}>Akses khusus santri Madrasah Riyadhul Ilmi</p>
        </section>
      </main>
    )
  }

  if (mustChangePassword) {
    return (
      <main style={centerPage}>
        <section style={authCard}>
          <img src="/icons/logo-madrasah.png" alt="Logo SIA SANTRI" style={{ width: 96, height: 96, objectFit: 'contain' }} />
          <h1 style={{ color: '#064e3b', fontSize: 23, margin: '12px 0 6px' }}>Buat Kata Sandi Baru</h1>
          <p style={{ color: '#64748b', fontSize: 14, lineHeight: 1.6 }}>Halo, {student.full_name}. Demi keamanan akun, silakan ganti kata sandi awal sebelum melanjutkan.</p>
          <form onSubmit={handleChangePassword} style={{ display: 'grid', gap: 13, textAlign: 'left', marginTop: 20 }}>
            <label style={fieldLabel}>Kata sandi baru
              <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength={8} autoComplete="new-password" placeholder="Minimal 8 karakter" style={fieldInput} />
            </label>
            <label style={fieldLabel}>Ulangi kata sandi baru
              <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required autoComplete="new-password" placeholder="Ketik ulang kata sandi" style={fieldInput} />
            </label>
            {message && <p role="status" style={alertText}>{message}</p>}
            <button type="submit" disabled={busy} style={primaryButton}>{busy ? 'Menyimpan...' : 'Simpan Kata Sandi'}</button>
            <button type="button" onClick={handleLogout} disabled={busy} style={secondaryButton}>Keluar</button>
          </form>
        </section>
      </main>
    )
  }

  const selectedItem = menuItems.find(item => item.id === activeMenu) || menuItems[0]

  return (
    <div style={appShell}>
      <aside style={sidebar}>
        <div style={{ textAlign: 'center', padding: '22px 12px 20px' }}>
          <img src="/icons/logo-madrasah.png" alt="Logo SIA SANTRI" style={{ width: 92, height: 92, objectFit: 'contain' }} />
          <div style={{ color: '#fff', fontWeight: 900, letterSpacing: 1.4, marginTop: 8 }}>SIA SANTRI</div>
          <div style={{ color: '#a7f3d0', fontSize: 10, marginTop: 4 }}>MADRASAH RIYADHUL ILMI</div>
        </div>
        <nav style={{ display: 'grid', gap: 5, padding: '0 12px 18px' }}>
          {menuItems.map(item => (
            <button key={item.id} onClick={() => setActiveMenu(item.id)} style={{ ...menuButton, ...(activeMenu === item.id ? menuButtonActive : {}) }}>
              <span style={{ width: 25, textAlign: 'center', fontWeight: 800 }}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div style={{ marginTop: 'auto', padding: 14 }}>
          <button onClick={handleLogout} disabled={busy} style={logoutButton}>Keluar dari Akun</button>
        </div>
      </aside>

      <main style={mainArea}>
        <header style={topbar}>
          <div>
            <div style={{ color: '#64748b', fontSize: 12 }}>SISTEM INFORMASI AKADEMIK</div>
            <div style={{ color: '#064e3b', fontWeight: 800, fontSize: 19 }}>{selectedItem.label}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: '#064e3b', fontWeight: 700, fontSize: 13 }}>{student.full_name}</div>
            <div style={{ color: '#64748b', fontSize: 11 }}>NIS: {student.student_number}</div>
          </div>
        </header>

        <section style={{ maxWidth: 1050, margin: '0 auto', padding: '28px 22px 40px' }}>
          {activeMenu === 'beranda' ? (
            <>
              <div style={welcomeCard}>
                <div style={{ maxWidth: 620 }}>
                  <div style={{ color: '#a7f3d0', fontSize: 12, letterSpacing: 1.5, fontWeight: 700 }}>SELAMAT DATANG DI SIA SANTRI</div>
                  <h1 style={{ color: '#fff', fontSize: 27, margin: '10px 0 8px' }}>Assalamu’alaikum, {student.full_name}</h1>
                  <p style={{ color: '#d1fae5', lineHeight: 1.7, margin: 0 }}>Akses informasi akademik dan kegiatan madrasah melalui satu portal santri.</p>
                </div>
                <img src="/icons/logo-madrasah.png" alt="" style={{ width: 116, height: 116, objectFit: 'contain' }} />
              </div>
              <h2 style={{ color: '#064e3b', fontSize: 18, margin: '28px 0 14px' }}>Layanan Santri</h2>
              <div style={menuGrid}>
                {menuItems.filter(item => item.id !== 'beranda').map(item => (
                  <button key={item.id} onClick={() => setActiveMenu(item.id)} style={serviceCard}>
                    <span style={serviceIcon}>{item.icon}</span>
                    <span style={{ color: '#134e4a', fontWeight: 700, fontSize: 13 }}>{item.label}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div style={placeholderCard}>
              <div style={{ fontSize: 32, color: '#059669' }}>{selectedItem.icon}</div>
              <h2 style={{ color: '#064e3b', margin: '10px 0 6px' }}>{selectedItem.label}</h2>
              <p style={{ color: '#64748b', lineHeight: 1.7, maxWidth: 540 }}>Modul {selectedItem.label.toLowerCase()} akan ditampilkan di halaman ini setelah integrasi data dan hak akses santri diselesaikan.</p>
              <button onClick={() => setActiveMenu('beranda')} style={secondaryButton}>Kembali ke Beranda</button>
            </div>
          )}
          <div style={{ marginTop: 24 }}><SupabaseStatus /></div>
        </section>
      </main>
    </div>
  )
}

const centerPage: React.CSSProperties = {
  minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center',
  justifyContent: 'center', padding: 20, boxSizing: 'border-box',
  background: 'radial-gradient(circle at top, #065f46 0%, #064e3b 45%, #022c22 100%)',
}
const authCard: React.CSSProperties = {
  width: '100%', maxWidth: 410, boxSizing: 'border-box', background: '#fff',
  borderRadius: 24, padding: '30px 26px', textAlign: 'center',
  boxShadow: '0 24px 70px rgba(0,0,0,.22)',
}
const fieldLabel: React.CSSProperties = { display: 'grid', gap: 7, color: '#334155', fontSize: 13, fontWeight: 700 }
const fieldInput: React.CSSProperties = {
  width: '100%', boxSizing: 'border-box', border: '1px solid #cbd5e1', borderRadius: 11,
  padding: '13px 14px', fontSize: 14, outlineColor: '#059669', background: '#fff', color: '#0f172a',
}
const primaryButton: React.CSSProperties = {
  border: 0, borderRadius: 11, padding: '14px 16px', background: '#047857',
  color: '#fff', fontWeight: 800, fontSize: 14, cursor: 'pointer',
}
const secondaryButton: React.CSSProperties = {
  border: '1px solid #cbd5e1', borderRadius: 10, padding: '12px 15px',
  background: '#fff', color: '#334155', fontWeight: 700, cursor: 'pointer',
}
const alertText: React.CSSProperties = { color: '#b91c1c', background: '#fef2f2', borderRadius: 9, padding: 10, fontSize: 12, margin: 0, lineHeight: 1.5 }
const appShell: React.CSSProperties = { minHeight: '100vh', display: 'flex', background: '#f1f5f9', fontFamily: 'Inter, system-ui, sans-serif' }
const sidebar: React.CSSProperties = {
  width: 248, flexShrink: 0, display: 'flex', flexDirection: 'column',
  background: 'linear-gradient(180deg,#064e3b,#022c22)', minHeight: '100vh',
}
const mainArea: React.CSSProperties = { minWidth: 0, flex: 1 }
const topbar: React.CSSProperties = {
  minHeight: 76, padding: '14px 26px', background: '#fff', borderBottom: '1px solid #e2e8f0',
  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 15,
}
const menuButton: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 10, width: '100%', border: 0,
  borderRadius: 10, padding: '11px 12px', textAlign: 'left', color: '#d1fae5',
  background: 'transparent', fontSize: 12, fontWeight: 600, cursor: 'pointer',
}
const menuButtonActive: React.CSSProperties = { background: 'rgba(255,255,255,.16)', color: '#fff' }
const logoutButton: React.CSSProperties = {
  width: '100%', padding: 11, borderRadius: 10, border: '1px solid rgba(255,255,255,.25)',
  background: 'rgba(255,255,255,.08)', color: '#fff', fontWeight: 700, cursor: 'pointer',
}
const welcomeCard: React.CSSProperties = {
  borderRadius: 20, padding: '28px 30px', display: 'flex', alignItems: 'center',
  justifyContent: 'space-between', gap: 20, background: 'linear-gradient(120deg,#047857,#064e3b)',
  boxShadow: '0 12px 30px rgba(6,78,59,.15)',
}
const menuGrid: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(145px,1fr))', gap: 12 }
const serviceCard: React.CSSProperties = {
  display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 14,
  minHeight: 112, padding: 16, border: '1px solid #e2e8f0', borderRadius: 15,
  background: '#fff', textAlign: 'left', cursor: 'pointer',
}
const serviceIcon: React.CSSProperties = {
  display: 'grid', placeItems: 'center', width: 36, height: 36, borderRadius: 11,
  background: '#d1fae5', color: '#047857', fontWeight: 900, fontSize: 17,
}
const placeholderCard: React.CSSProperties = {
  minHeight: 260, padding: 30, borderRadius: 18, background: '#fff',
  border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column',
  alignItems: 'flex-start', justifyContent: 'center',
}
