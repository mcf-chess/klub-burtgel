import { forwardRef, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Alert } from '../../components/ui'
import { toMessage } from '../../lib/errors'
import { emptyForm, toPayload, validate, type ClubForm, type FormErrors } from '../../lib/form'
import { showNumber, showPhone } from '../../lib/format'
import type { ClubPayload, Receipt } from '../../lib/types'
import { uid } from '../../lib/uid'
import type { Repository } from '../../services/repository'
import { ClubFields, ContactFields, ExtraFields, PersonFields, PlaceTiles, StudentCount, TeacherFields } from './fields'
import { Steps } from './Steps'
import { Success } from './Success'

const STEPS = [
  { name: 'Байршил', title: 'Клубийн байршил', owns: ['aimag_city', 'soum_district'] },
  { name: 'Клуб', title: 'Клубийн нэр, захирал', owns: ['club_name', 'director_name'] },
  { name: 'Багш', title: 'Шатрын багш нар', owns: ['teacher', 'teachers'] },
  { name: 'Сурагч', title: 'Суралцаж буй сурагчид', owns: ['student_count'] },
  { name: 'Холбоо барих', title: 'Холбоо барих мэдээлэл', owns: ['phone', 'address'] },
  { name: 'Илгээх', title: 'Мэдээллээ хянаж илгээнэ үү', owns: ['registered_by', 'phone_alt', 'founded_year'] },
]
const LAST = STEPS.length - 1
const STEP_NAMES = STEPS.map((s) => s.name)

const hasErrors = (step: number, errors: FormErrors) =>
  Object.keys(errors).some((k) => STEPS[step].owns.includes(k.split(':')[0]))

const DRAFT_KEY = 'club-draft-v2'

/** Ноорог зөвхөн энэ табд, таб хаагдтал хадгалагдана. */
function loadDraft(): ClubForm {
  try {
    const saved = sessionStorage.getItem(DRAFT_KEY)
    if (saved) return { ...emptyForm(), ...JSON.parse(saved) }
  } catch { /* хадгалалт хаалттай хөтөч */ }
  return emptyForm()
}
function saveDraft(form: ClubForm | null) {
  try {
    if (form) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form))
    else sessionStorage.removeItem(DRAFT_KEY)
  } catch { /* хадгалалт хаалттай хөтөч */ }
}

export const Registration = forwardRef<HTMLElement, { repo: Repository; onSubmitted: () => void }>(
  function Registration({ repo, onSubmitted }, section) {
    const [form, setForm] = useState(loadDraft)
    const [step, setStep] = useState(0)
    const [checked, setChecked] = useState<ReadonlySet<number>>(new Set())
    const [sending, setSending] = useState(false)
    const [failure, setFailure] = useState('')
    const [done, setDone] = useState<{ receipt: Receipt; payload: ClubPayload } | null>(null)
    const submissionId = useRef(uid())
    const top = useRef<HTMLDivElement>(null)
    const heading = useRef<HTMLHeadingElement>(null)

    const allErrors = useMemo(() => validate(form), [form])
    // Алдааг «Цааш» дарсны дараа л харуулна
    const errors = checked.has(step) ? allErrors : {}

    useEffect(() => {
      if (done) return
      const t = setTimeout(() => saveDraft(form), 400)
      return () => clearTimeout(t)
    }, [form, done])

    const reveal = () => requestAnimationFrame(() => {
      top.current?.scrollIntoView({ behavior: 'instant' })
      heading.current?.focus({ preventScroll: true })
    })

    /** Алхмыг шалгаж, алдаатай бол тэнд нь зогсоогоод эхний буруу талбарыг заана. */
    const passes = (s: number) => {
      setChecked((c) => new Set(c).add(s))
      if (!hasErrors(s, allErrors)) return true
      setStep(s)
      requestAnimationFrame(() => top.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return false
    }

    const goTo = (next: number) => {
      setFailure('')
      for (let s = step; s < next; s++) if (!passes(s)) return
      setStep(next)
      reveal()
    }

    const submit = async () => {
      for (let s = 0; s <= LAST; s++) if (!passes(s)) return
      setSending(true); setFailure('')
      const payload = toPayload(form)
      try {
        const receipt = await repo.submitClub(submissionId.current, payload)
        submissionId.current = uid()
        saveDraft(null)
        setDone({ receipt, payload })
        onSubmitted()
        reveal()
      } catch (err) {
        setFailure(toMessage(err))
      } finally {
        setSending(false)
      }
    }

    const restart = () => {
      setForm(emptyForm()); setChecked(new Set()); setStep(0); setDone(null)
      reveal()
    }

    const props = { form, setForm, errors }

    return (
      <section ref={section} id="burtgel" className="min-h-dvh px-4 py-10 sm:px-5 sm:py-14">
        <div ref={top} className="mx-auto max-w-3xl scroll-mt-4">
          <Steps steps={STEP_NAMES} current={done ? STEPS.length : step} onSelect={done || sending ? undefined : goTo} />
          <div className="mt-5 rounded-lg border border-line bg-white p-5 sm:mt-6 sm:p-10">
            {done ? <Success {...done} headingRef={heading} onRestart={restart} /> : (
              <form noValidate onSubmit={(e) => e.preventDefault()}>
                <h2 ref={heading} tabIndex={-1} className="mb-6 text-2xl outline-none sm:text-[1.75rem]">{STEPS[step].title}</h2>
                {step === 0 && <PlaceTiles {...props} />}
                {step === 1 && <ClubFields {...props} />}
                {step === 2 && <TeacherFields {...props} />}
                {step === 3 && <StudentCount {...props} />}
                {step === 4 && <ContactFields {...props} />}
                {step === LAST && (
                  <div className="space-y-8">
                    <Summary payload={toPayload(form)} onEdit={goTo} />
                    <PersonFields {...props} />
                    <details open={!!errors.phone_alt || !!errors.founded_year || undefined}>
                      <summary className="w-fit font-medium text-blue-deep">Нэмэлт мэдээлэл оруулах (заавал биш)</summary>
                      <div className="mt-5"><ExtraFields {...props} /></div>
                    </details>
                  </div>
                )}

                {failure && <div className="mt-7"><Alert>{failure}</Alert></div>}

                <div className="mt-9 flex items-center justify-between gap-3">
                  {step > 0 && <button type="button" className="btn btn-line btn-big max-sm:px-5" disabled={sending} onClick={() => goTo(step - 1)}>Буцах</button>}
                  {/* onSubmit биш onClick: маягт илгээхийг хаадаг цонхонд ч ажиллана. Enter дарахад мөн энэ товч дарагдана. */}
                  <button type="submit" className="btn btn-main btn-big ml-auto max-sm:flex-1" disabled={sending}
                    onClick={(e) => { e.preventDefault(); if (step === LAST) void submit(); else goTo(step + 1) }}>
                    {step < LAST ? 'Үргэлжлүүлэх' : sending ? 'Илгээж байна…' : 'Илгээх'}
                  </button>
                </div>
              </form>
            )}
          </div>
          {!done && <p className="mt-5 text-center text-base text-soft">Оруулсан мэдээллийг зөвхөн Монголын Шатрын Холбоо харна.</p>}
        </div>
      </section>
    )
  },
)

function Summary({ payload: p, onEdit }: { payload: ClubPayload; onEdit: (step: number) => void }) {
  const rows: [number, string, ReactNode][] = [
    [0, 'Байршил', `${p.aimag_city}, ${p.soum_district}`],
    [1, 'Клуб', <>{p.club_name}<br />Захирал: {p.director_name}</>],
    [2, 'Багш', p.teachers.map((t, i) => <span key={i} className="block">{t.full_name}, {t.title}, <span className="whitespace-nowrap tabular-nums">{showPhone(t.phone)}</span></span>)],
    [3, 'Сурагч', showNumber(p.student_count)],
    [4, 'Холбоо барих', <>{showPhone(p.phone)}<br />{p.address}</>],
  ]
  return (
    <dl className="border-y border-line">
      {rows.map(([step, label, value]) => (
        <div key={label} className="flex items-start gap-3 border-b border-line py-3.5 last:border-0">
          <div className="min-w-0 flex-1 sm:grid sm:grid-cols-[8.5rem_1fr] sm:gap-3">
            <dt className="text-soft">{label}</dt>
            <dd className="font-medium break-words">{value}</dd>
          </div>
          <button type="button" className="btn btn-line px-4 text-base" aria-label={`${label}: засах`} onClick={() => onEdit(step)}>Засах</button>
        </div>
      ))}
    </dl>
  )
}
