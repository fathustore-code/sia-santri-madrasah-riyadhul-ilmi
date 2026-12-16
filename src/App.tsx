import { useState } from 'react'
import './App.css'
import { supabase } from './lib/supabase'
import SupabaseStatus from './lib/SupabaseStatus'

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

function App() {
  const [activeMenu, setActiveMenu] = useState('beranda')
  const activeItem = menuItems.find((item) => item.id === activeMenu)

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <img src="/icons/logo-madrasah.png" alt="Logo Madrasah Riyadhul Ilmi" />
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
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="mobile-brand">
            <div className="brand-mark small">
              <img src="/icons/logo-madrasah.png" alt="Logo Madrasah Riyadhul Ilmi" />
            </div>
            <strong>RIYADHUL ILMI</strong>
          </div>
          <div className="breadcrumb">
            MADRASAH <span>/</span> {activeItem?.label.toUpperCase()}
          </div>
          <button className="profile-button" onClick={() => setActiveMenu('profil')}>
            <span className="avatar">S</span>
            <span className="profile-text">
              <strong>Santri</strong>
              <small>Akun Santri</small>
            </span>
            <span className="profile-arrow">⌄</span>
          </button>
                </header>

                        <div className="content">
                                  <SupabaseStatus />
                                          </div>

                                                  {activeMenu === 'beranda' ? (
          <div className="content">
            <section className="welcome-banner">
              <div className="welcome-content">
                <span className="eyebrow">PORTAL SANTRI DIGITAL</span>
                <h1>Assalamu’alaikum,<br /><em>Selamat Datang</em></h1>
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
                <h2>{activeItem?.label}</h2>
                <p>Informasi akan ditampilkan setelah akun santri terhubung.</p>
              </div>
            </div>
            <section className="empty-panel">
              <div className="empty-icon">{activeItem?.icon}</div>
              <h3>{activeItem?.label}</h3>
              <p>
                Layanan ini sedang disiapkan dan nantinya akan terhubung
                dengan data resmi SIA GURU.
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

export default App
