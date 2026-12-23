import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Alert, Field } from '../../components/ui'
import { REGION_NAMES } from '../../config/regions'
import { toMessage } from '../../lib/errors'
import { clubTable, saveCsv, saveXlsx, teacherTable } from '../../lib/exportClubs'
import { isoDate, showDate, showNumber, showPhone } from '../../lib/format'
import type { Club } from '../../lib/types'
import type { Repository } from '../../services/repository'
import { ClubDrawer } from './ClubDrawer'
import { PrintSheet } from './PrintSheet'

const PAGE_SIZE = 25
const NO_FILTER = { query: '', aimag: '', soum: '', from: '', to: '' }

export default function AdminPanel({ repo }: { repo: Repository }) {
  const [clubs, setClubs] = useState<Club[] | null>(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState(NO_FILTER)
  const [page, setPage] = useState(0)
  const [openId, setOpenId] = useState<string | null>(null)
  const [busy, setBusy] = useState('')
  const [notice, setNotice] = useState('')
  const [print, setPrint] = useState<Club[] | null>(null)

  const load = useCallback(async () => {
    setError('')
    try { setClubs(await repo.listClubs()) } catch (err) { setError(toMessage(err)) }
  }, [repo])
  useEffect(() => { void load() }, [load])

  const shown = useMemo(() => {
    const words = filter.query.toLocaleLowerCase('mn').split(/\s+/).filter(Boolean)
    return (clubs ?? []).filter((c) => {
      const text = [c.club_name, c.director_name, c.club_code, c.phone, c.phone_alt, ...c.teachers.flatMap((t) => [t.full_name, t.title, t.phone])].join(' ').toLocaleLowerCase('mn')
      const date = isoDate(c.created_at)
      return words.every((w) => text.includes(w))
        && (!filter.aimag || c.aimag_city === filter.aimag)
        && (!filter.soum || c.soum_district === filter.soum)
        && (!filter.from || date >= filter.from)
        && (!filter.to || date <= filter.to)
    })
  }, [clubs, filter])

  const soums = useMemo(() => [...new Set((clubs ?? [])
    .filter((c) => !filter.aimag || c.aimag_city === filter.aimag).map((c) => c.soum_district))]
    .sort(new Intl.Collator('mn').compare), [clubs, filter.aimag])

  const setFilterValue = (patch: Partial<typeof NO_FILTER>) => { setFilter((f) => ({ ...f, ...patch })); setPage(0) }
  const filtered = Object.values(filter).some(Boolean)
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const visible = shown.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)
  const studentTotal = shown.reduce((n, c) => n + c.student_count, 0)

  const run = async (name: string, job: () => Promise<void>) => {
    setBusy(name); setError(''); setNotice('')
    try { await job() } catch (err) { setError(toMessage(err)) } finally { setBusy('') }
  }
  // Тайланд цаасан маягт шиг эхэлж бүртгүүлсэн нь дээр байна
  const ordered = () => [...shown].reverse()
  const CLUBS = 'Шатрын_клубийн_бүртгэл'
  const TEACHERS = 'Шатрын_багш_нар'

  const exportButton = (name: string, label: string, job: () => Promise<void>) => (
    <button type="button" className="btn btn-line" disabled={!!busy || !shown.length} onClick={() => void run(name, job)}>
      {busy === name ? 'Бэлтгэж байна…' : label}
    </button>
  )
  const exportGroup = (title: string, children: ReactNode) => (
    <div role="group" aria-label={title}>
      <p className="mb-2 font-medium">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )

  const open = clubs?.find((c) => c.id === openId)

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
      <h1 className="text-3xl sm:text-4xl">Удирдлагын самбар</h1>

      <div className="compact mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1.2fr_1.2fr_1fr_1fr]">
        <Field label="Хайх" className="sm:col-span-2 lg:col-span-1">
          {(p) => <input {...p} type="search" className="input" placeholder="Клуб, хүн, утас, дугаар" value={filter.query} onChange={(e) => setFilterValue({ query: e.target.value })} />}
        </Field>
        <Field label="Аймаг / Хот">
          {(p) => (
            <select {...p} className="input" value={filter.aimag} onChange={(e) => setFilterValue({ aimag: e.target.value, soum: '' })}>
              <option value="">Бүгд</option>
              {REGION_NAMES.map((n) => <option key={n}>{n}</option>)}
            </select>
          )}
        </Field>
        <Field label="Сум / Дүүрэг">
          {(p) => (
            <select {...p} className="input" value={filter.soum} onChange={(e) => setFilterValue({ soum: e.target.value })}>
              <option value="">Бүгд</option>
              {soums.map((n) => <option key={n}>{n}</option>)}
            </select>
          )}
        </Field>
        <Field label="Эхлэх огноо">{(p) => <input {...p} type="date" className="input" value={filter.from} max={filter.to} onChange={(e) => setFilterValue({ from: e.target.value })} />}</Field>
        <Field label="Дуусах огноо">{(p) => <input {...p} type="date" className="input" value={filter.to} min={filter.from} onChange={(e) => setFilterValue({ to: e.target.value })} />}</Field>
      </div>

      <div className="mt-6 flex flex-wrap items-end gap-x-10 gap-y-5 rounded-lg border border-line bg-white p-5 sm:p-6">
        {exportGroup('Клубуудын тайлан', <>
          {exportButton('cx', 'Excel татах', () => saveXlsx(clubTable(ordered()), 'Клубууд', CLUBS))}
          {exportButton('cc', 'CSV татах', async () => saveCsv(clubTable(ordered()), CLUBS))}
        </>)}
        {exportGroup('Багш нарын жагсаалт', <>
          {exportButton('tx', 'Excel татах', () => saveXlsx(teacherTable(ordered()), 'Багш нар', TEACHERS))}
          {exportButton('tc', 'CSV татах', async () => saveCsv(teacherTable(ordered()), TEACHERS))}
        </>)}
        {exportGroup('Цаасан маягт', exportButton('p', 'Хэвлэх, PDF болгох', async () => setPrint(ordered())))}
      </div>

      <div className="mt-5 flex min-h-11 flex-wrap items-center justify-between gap-3">
        <p aria-live="polite">
          {clubs && <><strong className="tabular-nums">{showNumber(shown.length)}</strong> клуб, <strong className="tabular-nums">{showNumber(studentTotal)}</strong> сурагч{filtered && ' (шүүсэн)'}</>}
        </p>
        {filtered && <button type="button" className="btn btn-line" onClick={() => setFilterValue(NO_FILTER)}>Шүүлтүүрийг арилгах</button>}
      </div>

      {notice && <p role="status" className="mb-4 rounded-md bg-sky px-5 py-3 font-medium">{notice}</p>}
      {error && <div className="mb-4"><Alert action={!clubs && <button type="button" className="btn btn-line" onClick={() => void load()}>Дахин ачаалах</button>}>{error}</Alert></div>}
      {!clubs && !error && <p className="py-16 text-center text-soft">Бүртгэлийг ачаалж байна…</p>}
      {clubs && !shown.length && (
        <p className="rounded-lg border border-line bg-white px-5 py-14 text-center text-soft">
          {clubs.length ? 'Энэ шүүлтүүрт тохирох клуб алга.' : 'Одоогоор бүртгүүлсэн клуб алга. Нүүр хуудасны маягтаар ирсэн бүртгэл энд харагдана.'}
        </p>
      )}

      {visible.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full text-left max-md:block">
            <thead className="bg-sky text-sm max-md:hidden">
              <tr>{['Дугаар', 'Клуб', 'Байршил', 'Захирал', 'Утас', 'Сурагч', 'Огноо'].map((h) => (
                <th key={h} scope="col" className={`px-3.5 py-2.5 font-semibold ${h === 'Сурагч' ? 'text-right' : ''}`}>{h}</th>
              ))}</tr>
            </thead>
            <tbody className="max-md:block">
              {visible.map((c) => (
                <tr key={c.id} onClick={() => setOpenId(c.id)}
                  className="cursor-pointer border-b border-line align-top last:border-0 hover:bg-sky-soft max-md:block max-md:px-4 max-md:py-3 md:[&>td]:px-3.5 md:[&>td]:py-3">
                  <td className="whitespace-nowrap text-soft tabular-nums max-md:block">{c.club_code}</td>
                  <td className="max-md:block">
                    <button type="button" className="text-left font-semibold underline decoration-field underline-offset-4" onClick={(e) => { e.stopPropagation(); setOpenId(c.id) }}>{c.club_name}</button>
                  </td>
                  <td className="max-md:block">{c.aimag_city}, {c.soum_district}</td>
                  <td className="max-md:block">{c.director_name}</td>
                  <td className="whitespace-nowrap tabular-nums max-md:mr-4 max-md:inline">{showPhone(c.phone)}</td>
                  <td className="tabular-nums max-md:mr-4 max-md:inline md:text-right">{c.student_count}<span className="md:hidden"> сурагч</span></td>
                  <td className="whitespace-nowrap text-soft tabular-nums max-md:inline">{showDate(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <nav aria-label="Хуудаслалт" className="mt-4 flex items-center justify-end gap-3">
          <button type="button" className="btn btn-line" disabled={current === 0} onClick={() => setPage(current - 1)}>Өмнөх</button>
          <span className="tabular-nums">{current + 1} / {pages}</span>
          <button type="button" className="btn btn-line" disabled={current === pages - 1} onClick={() => setPage(current + 1)}>Дараах</button>
        </nav>
      )}

      {open && (
        <ClubDrawer
          key={open.id} repo={repo} club={open}
          onClose={() => setOpenId(null)}
          onChanged={load}
          onDeleted={() => { setOpenId(null); setNotice(`${open.club_name} (${open.club_code}) устгагдлаа.`); void load() }}
          onPrint={() => setPrint([open])}
        />
      )}
      {print && <PrintSheet clubs={print} onDone={() => setPrint(null)} />}
    </main>
  )
}
