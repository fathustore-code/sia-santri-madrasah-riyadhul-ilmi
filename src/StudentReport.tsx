import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

type ReportCard = {
  id: string
  current_version: number
}
type ReportSnapshot = {
  id: string
  report_card_id: string
  version_number: number
  report_data: Record<string, unknown>
  signer_name: string
  signer_title: string
  published_at: string
}
type Subject = {
  subject_name?: string
  semester_1_score?: number | null
  semester_2_score?: number | null
  annual_final_score?: number | null
}
type Note = { semester_number?: number; subject_name?: string; component_name?: string; note?: string }
type Quran = {
  semester_number?: number
  hafalan?: string | null
  jilid?: string | null
  makharijul_huruf?: string | null
  tajwid?: string | null
  kelancaran?: string | null
  evaluation_note?: string | null
}
type DevelopmentNote = { semester_number?: number; note?: string }

const objectValue = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
const arrayValue = <T,>(value: unknown): T[] => Array.isArray(value) ? value as T[] : []
const valueText = (value: unknown) => value === null || value === undefined || value === '' ? '—' : String(value)
const scoreText = (value: unknown) => typeof value === 'number' ? value.toLocaleString('id-ID', { maximumFractionDigits: 2 }) : '—'
const dateText = (value: string) => {
  const date = new Date(value)
  return value && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
    : '—'
}

export default function StudentReport() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [snapshots, setSnapshots] = useState<ReportSnapshot[]>([])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      setError('')
      setSnapshots([])
      try {
        const { data: cards, error: cardsError } = await supabase
          .from('student_report_cards')
          .select('id,current_version')
          .eq('status', 'published')
          .order('published_at', { ascending: false })
        if (cardsError) throw cardsError

        const publishedCards = (cards || []) as ReportCard[]
        if (!publishedCards.length) return

        const { data: rows, error: snapshotsError } = await supabase
          .from('student_report_snapshots')
          .select('id,report_card_id,version_number,report_data,signer_name,signer_title,published_at')
          .in('report_card_id', publishedCards.map(card => card.id))
          .order('version_number', { ascending: false })
        if (snapshotsError) throw snapshotsError

        const latest = new Map<string, ReportSnapshot>()
        for (const row of (rows || []) as ReportSnapshot[]) {
          const card = publishedCards.find(item => item.id === row.report_card_id)
          if (card && row.version_number === card.current_version && !latest.has(row.report_card_id)) {
            latest.set(row.report_card_id, row)
          }
        }
        const result = publishedCards
          .map(card => latest.get(card.id))
          .filter((item): item is ReportSnapshot => Boolean(item))
          .sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime())
        if (!cancelled) setSnapshots(result)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Rapor digital gagal dimuat.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => { cancelled = true }
  }, [])

  return (
    <div>
      <div className="section-heading">
        <div>
          <span className="eyebrow dark">HASIL PENDIDIKAN SANTRI</span>
          <h2>Rapor Digital</h2>
          <p>Rapor resmi yang telah diterbitkan oleh Kepala Madrasah.</p>
        </div>
      </div>

      {loading ? (
        <section className="empty-panel"><div className="empty-icon">▧</div><h3>Memuat Rapor Digital</h3><p>Mohon tunggu, arsip rapor sedang diperiksa.</p></section>
      ) : error ? (
        <section className="empty-panel"><div className="empty-icon">!</div><h3>Rapor Belum Dapat Ditampilkan</h3><p>{error}</p><button type="button" className="back-button" onClick={() => window.location.reload()}>Coba Muat Ulang</button></section>
      ) : snapshots.length === 0 ? (
        <section className="empty-panel"><div className="empty-icon">▧</div><h3>Rapor Belum Diterbitkan</h3><p>Rapor digital akan tersedia di sini setelah diperiksa dan diterbitkan secara resmi oleh Kepala Madrasah.</p></section>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {snapshots.map(snapshot => {
            const data = objectValue(snapshot.report_data)
            const year = objectValue(data.academic_year)
            const student = objectValue(data.student)
            const enrollment = objectValue(data.enrollment)
            const attendance = objectValue(data.attendance)
            const subjects = arrayValue<Subject>(data.subjects)
            const quran = arrayValue<Quran>(data.quran_evaluations)
            const teacherNotes = arrayValue<Note>(data.teacher_notes)
            const development = arrayValue<DevelopmentNote>(data.development_notes)
            const generalNote = typeof data.general_note === 'string' ? data.general_note : ''
            return (
              <article key={snapshot.id} style={cardStyle}>
                <header style={headerStyle}>
                  <div style={logoStyle}><img src="/logo-madrasah.png" alt="Logo Madrasah Riyadhul Ilmi" style={{ width: 48, height: 48, objectFit: 'contain' }} /></div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span style={eyebrowStyle}>MADRASAH RIYADHUL ILMI</span>
                    <h3 style={titleStyle}>Rapor Tahunan</h3>
                    <p style={subtitleStyle}>{valueText(year.name)}</p>
                  </div>
                  <span style={publishedStyle}>DITERBITKAN</span>
                </header>

                <section style={identityStyle}>
                  <Field label="NAMA SANTRI" value={student.full_name} />
                  <Field label="NIS" value={student.student_number} />
                  <Field label="PROGRAM" value={enrollment.program_name} />
                  <Field label="KELAS" value={enrollment.class_name} />
                </section>

                <Section number="01" title="Hasil Penilaian Akademik">
                  {subjects.length === 0 ? <p style={mutedStyle}>Data mata pelajaran belum tersedia dalam arsip rapor.</p> : (
                    <div style={{ overflowX: 'auto' }}>
                      <table style={tableStyle}>
                        <thead><tr><th>Mata Pelajaran</th><th>SMT 1</th><th>SMT 2</th><th>Nilai Tahunan</th></tr></thead>
                        <tbody>{subjects.map((item, index) => <tr key={`${item.subject_name || 'mapel'}-${index}`}>
                          <td>{valueText(item.subject_name)}</td><td>{scoreText(item.semester_1_score)}</td><td>{scoreText(item.semester_2_score)}</td><td><strong>{scoreText(item.annual_final_score)}</strong></td>
                        </tr>)}</tbody>
                      </table>
                    </div>
                  )}
                </Section>

                <Section number="02" title="Rekap Kehadiran">
                  <div style={metricGrid}>
                    <Metric label="Hadir" value={attendance.present} />
                    <Metric label="Izin" value={attendance.permission} />
                    <Metric label="Sakit" value={attendance.sick} />
                    <Metric label="Tanpa Keterangan" value={attendance.alpha} />
                  </div>
                </Section>

                {quran.length > 0 && <Section number="03" title="Evaluasi Al-Qur’an">
                  <div style={{ display: 'grid', gap: 9 }}>{quran.map((item, index) => <div key={index} style={subPanelStyle}>
                    <strong style={subTitleStyle}>Semester {valueText(item.semester_number)}</strong>
                    <div style={detailGridStyle}>
                      <Field label="Hafalan" value={item.hafalan} /><Field label="Jilid" value={item.jilid} />
                      <Field label="Makharijul Huruf" value={item.makharijul_huruf} /><Field label="Tajwid" value={item.tajwid} />
                      <Field label="Kelancaran" value={item.kelancaran} />
                    </div>
                    {item.evaluation_note && <p style={noteTextStyle}>{item.evaluation_note}</p>}
                  </div>)}</div>
                </Section>}

                {teacherNotes.length > 0 && <Section number="04" title="Catatan Guru">
                  <div style={{ display: 'grid', gap: 8 }}>{teacherNotes.map((item, index) => <div key={index} style={notePanelStyle}>
                    <strong>{valueText(item.subject_name)} · {valueText(item.component_name)}</strong>
                    <span>Semester {valueText(item.semester_number)}</span><p>{valueText(item.note)}</p>
                  </div>)}</div>
                </Section>}

                {development.length > 0 && <Section number="05" title="Catatan Perkembangan">
                  <div style={{ display: 'grid', gap: 8 }}>{development.map((item, index) => <div key={index} style={notePanelStyle}>
                    <span>Semester {valueText(item.semester_number)}</span><p>{valueText(item.note)}</p>
                  </div>)}</div>
                </Section>}

                {generalNote.trim() && <Section number="06" title="Catatan Madrasah"><p style={generalNoteStyle}>{generalNote}</p></Section>}

                <footer style={footerStyle}>
                  <div><span style={fieldLabelStyle}>DITERBITKAN</span><strong style={footerValueStyle}>{dateText(snapshot.published_at)}</strong><span style={footerMetaStyle}>Versi arsip {snapshot.version_number}</span></div>
                  <div style={{ textAlign: 'right' }}><span style={fieldLabelStyle}>PENGESAHAN</span><strong style={footerValueStyle}>{snapshot.signer_name}</strong><span style={footerMetaStyle}>{snapshot.signer_title}</span></div>
                </footer>
              </article>
            )
          })}
        </div>
      )}
      <p style={readOnlyStyle}>Rapor ini merupakan arsip digital resmi dan hanya dapat dilihat oleh pemilik akun santri. Untuk koreksi data, silakan menghubungi Admin Madrasah.</p>
    </div>
  )
}

function Section({ number, title, children }: { number: string; title: string; children: React.ReactNode }) {
  return <section style={sectionStyle}><div style={sectionHeadingStyle}><span>{number}</span><h4>{title}</h4></div>{children}</section>
}
function Field({ label, value }: { label: string; value: unknown }) {
  return <div><span style={fieldLabelStyle}>{label}</span><strong style={fieldValueStyle}>{valueText(value)}</strong></div>
}
function Metric({ label, value }: { label: string; value: unknown }) {
  return <div style={metricStyle}><span>{label}</span><strong>{typeof value === 'number' ? value : '—'}</strong></div>
}

const cardStyle: React.CSSProperties = { background: '#fff', border: '1px solid #e5e9e4', borderRadius: 16, padding: 'clamp(15px, 3vw, 25px)', boxShadow: '0 8px 24px rgba(28,57,43,.05)' }
const headerStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 13, paddingBottom: 17, borderBottom: '1px solid #edf0eb' }
const logoStyle: React.CSSProperties = { width: 54, height: 54, flex: '0 0 54px', display: 'grid', placeItems: 'center', borderRadius: 12, background: '#f8f6ef' }
const eyebrowStyle: React.CSSProperties = { color: '#9a7b3e', fontSize: 9, fontWeight: 800, letterSpacing: 1.2 }
const titleStyle: React.CSSProperties = { margin: '3px 0', color: '#173f31', fontSize: 20 }
const subtitleStyle: React.CSSProperties = { margin: 0, color: '#718078', fontSize: 11 }
const publishedStyle: React.CSSProperties = { flex: '0 0 auto', padding: '6px 9px', borderRadius: 20, background: '#edf5ef', color: '#276044', fontSize: 9, fontWeight: 800 }
const identityStyle: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,180px),1fr))', gap: 12, padding: '17px 0', borderBottom: '1px solid #edf0eb' }
const fieldLabelStyle: React.CSSProperties = { display: 'block', color: '#8a958d', fontSize: 9, fontWeight: 800, letterSpacing: .7, marginBottom: 4 }
const fieldValueStyle: React.CSSProperties = { display: 'block', color: '#2d4939', fontSize: 12, lineHeight: 1.5, overflowWrap: 'anywhere' }
const sectionStyle: React.CSSProperties = { paddingTop: 18 }
const sectionHeadingStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 9, marginBottom: 11, color: '#294b39' }
const tableStyle: React.CSSProperties = { width: '100%', borderCollapse: 'collapse', fontSize: 11, color: '#3d5145' }
const metricGrid: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(110px,1fr))', gap: 8 }
const metricStyle: React.CSSProperties = { display: 'grid', gap: 5, padding: 12, border: '1px solid #edf0eb', borderRadius: 10, background: '#fafcf9', color: '#748078', fontSize: 10 }
const subPanelStyle: React.CSSProperties = { padding: 12, border: '1px solid #edf0eb', borderRadius: 10, background: '#fcfdfb' }
const subTitleStyle: React.CSSProperties = { display: 'block', color: '#2d4939', fontSize: 11, marginBottom: 10 }
const detailGridStyle: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 10 }
const noteTextStyle: React.CSSProperties = { margin: '10px 0 0', color: '#66756b', fontSize: 11, lineHeight: 1.6 }
const notePanelStyle: React.CSSProperties = { padding: 12, border: '1px solid #edf0eb', borderRadius: 10, background: '#fbfcfa', color: '#405448', fontSize: 11, lineHeight: 1.6 }
const generalNoteStyle: React.CSSProperties = { margin: 0, padding: 14, borderRadius: 10, background: '#f8f5eb', color: '#5d553f', fontSize: 12, lineHeight: 1.7, whiteSpace: 'pre-wrap' }
const footerStyle: React.CSSProperties = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15, marginTop: 22, paddingTop: 16, borderTop: '1px solid #e8ece7' }
const footerValueStyle: React.CSSProperties = { display: 'block', color: '#294b39', fontSize: 11, lineHeight: 1.5 }
const footerMetaStyle: React.CSSProperties = { display: 'block', color: '#78847c', fontSize: 10, marginTop: 3 }
const mutedStyle: React.CSSProperties = { margin: 0, color: '#7b887f', fontSize: 11 }
const readOnlyStyle: React.CSSProperties = { margin: '14px 2px 0', color: '#7e8981', fontSize: 11, lineHeight: 1.6 }
