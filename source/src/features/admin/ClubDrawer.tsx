import { useRef, useState, type MouseEvent } from 'react'
import { Alert, CloseButton, Modal } from '../../components/ui'
import { toMessage } from '../../lib/errors'
import { clubToForm, toPayload, validate } from '../../lib/form'
import { showDate, showNumber, showPhone } from '../../lib/format'
import type { Club, ClubPayload } from '../../lib/types'
import type { Repository } from '../../services/repository'
import { ClubFields, ContactFields, ExtraFields, PersonFields, PlaceTiles, StudentCount, TeacherFields } from '../registration/fields'

interface Props {
  repo: Repository
  club: Club
  onClose: () => void
  onChanged: () => Promise<void>
  onDeleted: () => void
  onPrint: () => void
}

export function ClubDrawer({ repo, club, onClose, onChanged, onDeleted, onPrint }: Props) {
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const remove = async () => {
    setBusy(true); setError('')
    try { await repo.deleteClub(club.id); onDeleted() } catch (err) { setError(toMessage(err)); setBusy(false) }
  }

  const rows: [string, string | number | null][] = [
    ['Захирал', club.director_name],
    ['Нийт сурагч', showNumber(club.student_count)],
    ['Утас', [club.phone, club.phone_alt].filter((p) => p !== null).map(showPhone).join(', ')],
    ['Хаяг, байршил', club.address],
    ['Нээгдсэн он', club.founded_year],
    ['Бүртгэл хөтөлсөн', [club.registered_by, club.registered_role].filter(Boolean).join(', ')],
    ['Бүртгүүлсэн огноо', showDate(club.created_at)],
    ['Тэмдэглэл', club.notes],
  ]

  return (
    <Modal label={club.club_name} variant="drawer" onClose={onClose} locked={mode === 'edit' || busy}>
      <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-white px-5 py-4 sm:px-8">
        <div className="min-w-0">
          <p className="text-soft tabular-nums">{club.club_code}</p>
          <h2 className="text-2xl break-words">{club.club_name}</h2>
          <p className="text-soft">{club.aimag_city}, {club.soum_district}</p>
        </div>
        {mode !== 'edit' && <CloseButton onClick={onClose} />}
      </header>

      {mode === 'edit' ? (
        <Editor club={club} onCancel={() => setMode('view')}
          onSave={async (payload) => { await repo.updateClub(club.id, payload); await onChanged(); setMode('view') }} />
      ) : (
        <div className="px-5 py-6 sm:px-8">
          {error && <div className="mb-5"><Alert>{error}</Alert></div>}
          {mode === 'delete' ? (
            <div role="alertdialog" aria-label="Клуб устгах" className="mb-6 rounded-lg bg-coral-soft p-6">
              <p className="text-lg font-medium">«{club.club_name}» клубийг бүрмөсөн устгах уу? Энэ үйлдлийг буцаах боломжгүй.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void remove()}>{busy ? 'Устгаж байна…' : 'Бүрмөсөн устгах'}</button>
                <button type="button" autoFocus className="btn btn-line" disabled={busy} onClick={() => setMode('view')}>Болих</button>
              </div>
            </div>
          ) : (
            <div className="mb-6 flex flex-wrap gap-3">
              <button type="button" className="btn btn-blue" onClick={() => setMode('edit')}>Засах</button>
              <button type="button" className="btn btn-line" onClick={onPrint}>Хэвлэх, PDF</button>
              <button type="button" className="btn btn-line ml-auto text-coral" onClick={() => setMode('delete')}>Устгах</button>
            </div>
          )}

          <h3 className="mb-3 text-xl">Багш нар</h3>
          <ul className="space-y-2.5">
            {club.teachers.map((t, i) => (
              <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-4 rounded-md bg-sky-soft px-5 py-3">
                <span><strong className="font-semibold">{t.full_name}</strong><span className="block text-soft">{t.title}</span></span>
                <a href={`tel:${t.phone}`} className="font-medium text-blue-deep underline underline-offset-4 tabular-nums">{showPhone(t.phone)}</a>
              </li>
            ))}
          </ul>

          <h3 className="mt-8 mb-1 text-xl">Клубийн мэдээлэл</h3>
          <dl>
            {rows.map(([k, v]) => (
              <div key={k} className="grid gap-x-4 border-b border-line py-2.5 last:border-0 sm:grid-cols-[11.5rem_1fr]">
                <dt className="text-soft">{k}</dt>
                <dd className="min-w-0 break-words whitespace-pre-line">{v || <span className="text-soft">Бичээгүй</span>}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </Modal>
  )
}

function Editor({ club, onSave, onCancel }: { club: Club; onSave: (payload: ClubPayload) => Promise<void>; onCancel: () => void }) {
  const [form, setForm] = useState(() => clubToForm(club))
  const [checked, setChecked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const ref = useRef<HTMLFormElement>(null)
  const errors = checked ? validate(form) : {}

  const submit = async (e: MouseEvent) => {
    e.preventDefault()
    setChecked(true); setFailure('')
    if (Object.keys(validate(form)).length) {
      setFailure('Улаанаар тэмдэглэсэн талбарыг засаад хадгална уу.')
      requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    setBusy(true)
    try { await onSave(toPayload(form)) } catch (err) { setFailure(toMessage(err)); setBusy(false) }
  }

  const props = { form, setForm, errors }
  return (
    <form ref={ref} noValidate onSubmit={(e) => e.preventDefault()} className="compact">
      <div className="space-y-8 px-5 py-6 sm:px-8">
        <PlaceTiles {...props} />
        <ClubFields {...props} />
        <TeacherFields {...props} />
        <StudentCount {...props} />
        <ContactFields {...props} />
        <PersonFields {...props} />
        <ExtraFields {...props} />
      </div>
      <div className="sticky bottom-0 border-t border-line bg-white px-5 py-4 sm:px-8">
        {failure && <div className="mb-3"><Alert>{failure}</Alert></div>}
        <div className="flex gap-3">
          <button type="submit" onClick={submit} className="btn btn-main" disabled={busy}>{busy ? 'Хадгалж байна…' : 'Хадгалах'}</button>
          <button type="button" className="btn btn-line" disabled={busy} onClick={onCancel}>Болих</button>
        </div>
      </div>
    </form>
  )
}
