import type { Dispatch, SetStateAction } from 'react'
import { ErrorText, Field } from '../../components/ui'
import { CAPITAL, centerOf, REGION_NAMES, UB_DISTRICTS } from '../../config/regions'
import { TITLES } from '../../config/titles'
import { LIMITS, newTeacher, type ClubForm, type FormErrors, type TeacherRow } from '../../lib/form'

/** Бүртгэлийн асуултууд болон админы засварын цонх хоёулаа эдгээр хэсгийг ашиглана. */
export interface SectionProps {
  form: ClubForm
  setForm: Dispatch<SetStateAction<ClubForm>>
  errors: FormErrors
}

type TextKey = Exclude<keyof ClubForm, 'teachers'>

export function useText({ form, setForm }: SectionProps) {
  return (key: TextKey, max: number) => ({
    value: form[key],
    maxLength: max,
    className: 'input',
    onChange: (e: { target: { value: string } }) => {
      const { value } = e.target
      setForm((f) => ({ ...f, [key]: value }))
    },
  })
}

interface TilesProps { label: string; options: string[]; value: string; error?: string; onPick: (v: string) => void }

function Tiles({ label, options, value, error, onPick }: TilesProps) {
  return (
    <div role="group" aria-label={label}>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(6.6rem,1fr))] gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))]">
        {options.map((o, i) => (
          <button key={o} type="button" className="tile text-[0.9375rem] sm:text-[1.0625rem]" aria-pressed={o === value}
            aria-invalid={!!error && i === 0} onClick={() => onPick(o)}>{o}</button>
        ))}
      </div>
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  )
}

export function PlaceTiles(props: SectionProps) {
  const { form, setForm, errors } = props
  const text = useText(props)
  const { aimag_city: aimag, soum_district: soum } = form
  const setSoum = (v: string) => setForm((f) => ({ ...f, soum_district: v }))
  if (!aimag) {
    return (
      <Tiles label="Аймаг, хот" options={REGION_NAMES} value="" error={errors.aimag_city}
        onPick={(v) => setForm((f) => ({ ...f, aimag_city: v, soum_district: '' }))} />
    )
  }
  const center = centerOf(aimag)
  return (
    <div>
      <div className="mb-7 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="tile bg-blue px-6 text-white shadow-none">{aimag}</span>
        <button type="button" className="btn btn-line" onClick={() => setForm((f) => ({ ...f, aimag_city: '', soum_district: '' }))}>Солих</button>
      </div>
      {aimag === CAPITAL ? (
        <>
          <p className="mb-2 font-medium">Дүүрэг</p>
          <Tiles label="Дүүрэг" options={UB_DISTRICTS} value={soum} error={errors.soum_district} onPick={setSoum} />
        </>
      ) : (
        <>
          <Field label="Сум" error={errors.soum_district}>
            {(p) => <input {...p} {...text('soum_district', LIMITS.soum)} placeholder="Сумын нэр" />}
          </Field>
          {center && soum !== center && (
            <button type="button" className="btn btn-line mt-3" onClick={() => setSoum(center)}>{center} сум (аймгийн төв)</button>
          )}
        </>
      )}
    </div>
  )
}

export function ClubFields(props: SectionProps) {
  const text = useText(props)
  return (
    <div className="space-y-6">
      <Field label="Клубийн нэр" error={props.errors.club_name}>
        {(p) => <input {...p} {...text('club_name', LIMITS.clubName)} placeholder="Жишээ нь: Цагаан тэрэг" />}
      </Field>
      <Field label="Захирлын овог, нэр" error={props.errors.director_name}>
        {(p) => <input {...p} {...text('director_name', LIMITS.name)} placeholder="Жишээ нь: Батын Болд" />}
      </Field>
    </div>
  )
}

export function TeacherFields({ form, setForm, errors }: SectionProps) {
  const update = (key: string, patch: Partial<TeacherRow>) =>
    setForm((f) => ({ ...f, teachers: f.teachers.map((t) => (t.key === key ? { ...t, ...patch } : t)) }))
  const err = (t: TeacherRow, field: string) => errors[`teacher:${t.key}:${field}`]
  const director = form.director_name.trim()
  return (
    <div className="space-y-5">
      {form.teachers.map((t, i) => (
        <fieldset key={t.key} className="rounded-lg border border-line bg-sky-soft p-5 sm:p-6">
          <legend className="sr-only">{i + 1}-р багш</legend>
          <div className="mb-4 flex min-h-12 items-center justify-between gap-3">
            <p className="text-lg font-semibold" aria-hidden>{form.teachers.length > 1 ? `${i + 1}-р багш` : 'Багш'}</p>
            {form.teachers.length > 1 ? (
              <button type="button" className="btn btn-line" aria-label={`${i + 1}-р багшийг хасах`}
                onClick={() => setForm((f) => ({ ...f, teachers: f.teachers.filter((x) => x.key !== t.key) }))}>Хасах</button>
            ) : director && !t.name && (
              <button type="button" className="btn btn-line text-base" onClick={() => update(t.key, { name: director })}>Захирал багшаар ажилладаг</button>
            )}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Овог, нэр" error={err(t, 'name')} className="sm:col-span-2">
              {(p) => <input {...p} className="input" maxLength={LIMITS.name} value={t.name} onChange={(e) => update(t.key, { name: e.target.value })} />}
            </Field>
            <Field label="Цол" error={err(t, 'title')}>
              {(p) => (
                <select {...p} className="input" value={t.title} onChange={(e) => update(t.key, { title: e.target.value })}>
                  <option value="">Сонгоно уу</option>
                  {/* Жагсаалтаас хасагдсан хуучин цолыг засвар дээр алдахгүй */}
                  {[...(t.title && !TITLES.includes(t.title) ? [t.title] : []), ...TITLES].map((n) => <option key={n}>{n}</option>)}
                </select>
              )}
            </Field>
            <Field label="Утасны дугаар" error={err(t, 'phone')}>
              {(p) => <input {...p} className="input tabular-nums" type="tel" maxLength={20} placeholder="9911 2233" value={t.phone} onChange={(e) => update(t.key, { phone: e.target.value })} />}
            </Field>
          </div>
        </fieldset>
      ))}
      {errors.teachers && <ErrorText>{errors.teachers}</ErrorText>}
      <button type="button" className="btn btn-line"
        onClick={() => setForm((f) => ({ ...f, teachers: [...f.teachers, newTeacher()] }))}>
        <Plus /> Багш нэмэх
      </button>
    </div>
  )
}

const Plus = () => <svg viewBox="0 0 20 20" className="size-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M10 3v14M3 10h14" /></svg>
const Minus = () => <svg viewBox="0 0 20 20" className="size-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M3 10h14" /></svg>

export function StudentCount({ form, setForm, errors }: SectionProps) {
  const set = (n: number) => setForm((f) => ({ ...f, student_count: String(Math.max(0, n)) }))
  const count = Number(form.student_count)
  const round = 'btn btn-line size-14 shrink-0 p-0'
  return (
    <Field label="Нийт сурагчийн тоо" error={errors.student_count} hint="Нэрсийн жагсаалт шаардлагагүй.">
      {(p) => (
        <div className="flex items-center gap-2.5">
          <button type="button" className={round} aria-label="Нэгээр хасах" disabled={count < 1} onClick={() => set(count - 1)}><Minus /></button>
          <input {...p} className="input min-w-0 min-h-14 text-center text-2xl font-semibold tabular-nums sm:max-w-40" inputMode="numeric" placeholder="0"
            maxLength={5} value={form.student_count}
            onChange={(e) => { const v = e.target.value.replace(/\D/g, ''); setForm((f) => ({ ...f, student_count: v })) }} />
          <button type="button" className={round} aria-label="Нэгээр нэмэх" onClick={() => set(count + 1)}><Plus /></button>
        </div>
      )}
    </Field>
  )
}

export function ContactFields(props: SectionProps) {
  const text = useText(props)
  return (
    <div className="space-y-6">
      <Field label="Утасны дугаар" error={props.errors.phone}>
        {(p) => <input {...p} {...text('phone', 20)} type="tel" autoComplete="tel" className="input tabular-nums" placeholder="9911 2233" />}
      </Field>
      <Field label="Хаяг, байршил" error={props.errors.address}>
        {(p) => <textarea {...p} {...text('address', LIMITS.address)} rows={3} placeholder="Хороо, баг, байр, өрөөний дугаар, баримжаа" />}
      </Field>
    </div>
  )
}

export function PersonFields(props: SectionProps) {
  const text = useText(props)
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <Field label="Бүртгэл хөтөлсөн хүний овог, нэр" error={props.errors.registered_by}>
        {(p) => <input {...p} {...text('registered_by', LIMITS.name)} />}
      </Field>
      <Field label="Албан тушаал (заавал биш)">
        {(p) => <input {...p} {...text('registered_role', LIMITS.name)} placeholder="Жишээ нь: багш" />}
      </Field>
    </div>
  )
}

export function ExtraFields(props: SectionProps) {
  const text = useText(props)
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <Field label="Нэмэлт утас" error={props.errors.phone_alt}>
        {(p) => <input {...p} {...text('phone_alt', 20)} type="tel" className="input tabular-nums" />}
      </Field>
      <Field label="Үйл ажиллагаа эхэлсэн он" error={props.errors.founded_year}>
        {(p) => <input {...p} {...text('founded_year', 4)} inputMode="numeric" className="input tabular-nums" placeholder="2015" />}
      </Field>
      <Field label="Тэмдэглэл" className="sm:col-span-2">
        {(p) => <textarea {...p} {...text('notes', LIMITS.notes)} rows={3} />}
      </Field>
    </div>
  )
}
