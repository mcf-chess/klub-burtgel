import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { showPhone } from '../../lib/format'
import type { Club } from '../../lib/types'

const HEAD: [string, string][] = [
  ['Д/д', '4%'], ['Аймаг / Хот', '9%'], ['Сум / Дүүрэг', '11%'], ['Клубийн нэр', '12%'], ['Клубийн захирлын нэр', '12%'],
  ['Шатрын багшийн нэрс', '20%'], ['Суралцагчдын тоо', '10%'], ['Утасны дугаар', '9%'], ['Хаяг, байршил', '13%'],
]
const MIN_ROWS = 8 // цаасан маягт 8 мөртэй

interface Props {
  clubs: Club[]
  onDone: () => void
}

/** Цаасан "ШАТРЫН КЛУБИЙН БҮРТГЭЛ" маягтын хэвлэх хувилбар (A4, хэвтээ). */
export function PrintSheet({ clubs, onDone }: Props) {
  useEffect(() => {
    let live = true
    window.addEventListener('afterprint', onDone)
    void document.fonts.ready.then(() => { if (live) window.print() })
    return () => { live = false; window.removeEventListener('afterprint', onDone) }
    // onDone нь цонх нээгдэх үеийн утгаараа хангалттай
  }, [])

  const recorders = [...new Set(clubs.map((c) => c.registered_by))]

  return createPortal(
      <section>
        <h1 style={{ textAlign: 'center', fontSize: '15pt', margin: '4mm 0 6mm' }}>ШАТРЫН КЛУБИЙН БҮРТГЭЛ</h1>
        <table className="print-table" style={{ fontSize: '8.5pt', tableLayout: 'fixed' }}>
          <colgroup>{HEAD.map(([h, w]) => <col key={h} style={{ width: w }} />)}</colgroup>
          <thead><tr>{HEAD.map(([h]) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {clubs.map((c, i) => (
                <tr key={c.id}>
                  <td style={{ textAlign: 'center' }}>{i + 1}</td>
                  <td>{c.aimag_city}</td>
                  <td>{c.soum_district}</td>
                  <td>{c.club_name}</td>
                  <td>{c.director_name}</td>
                  <td>{c.teachers.map((t, n) => <div key={n}>{t.full_name}, {t.title}, <span style={{ whiteSpace: 'nowrap' }}>{showPhone(t.phone)}</span></div>)}</td>
                  <td style={{ textAlign: 'center' }}>{c.student_count}</td>
                  <td>{[c.phone, c.phone_alt].filter((p) => p !== null).map((p) => <div key={p}>{showPhone(p)}</div>)}</td>
                  <td>{c.address}</td>
                </tr>
            ))}
            {Array.from({ length: Math.max(0, MIN_ROWS - clubs.length) }, (_, i) => (
              <tr key={i}>{HEAD.map(([h]) => <td key={h} style={{ height: '10mm' }} />)}</tr>
            ))}
          </tbody>
        </table>
        <p style={{ display: 'flex', justifyContent: 'center', gap: '45mm', marginTop: '12mm', breakInside: 'avoid' }}>
          <span>Бүртгэл хөтөлсөн</span>
          <span>/{recorders.length === 1 ? ` ${recorders[0]} ` : '.'.repeat(52)}/</span>
        </p>
      </section>,
    document.getElementById('print-root')!,
  )
}
