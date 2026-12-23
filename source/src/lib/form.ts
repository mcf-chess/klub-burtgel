import { CAPITAL, REGION_NAMES, UB_DISTRICTS } from '../config/regions'
import type { Club, ClubPayload } from './types'
import { uid } from './uid'

/** Маягтын төлөв: оролтын талбар бүр текст хэвээр, багш бүр тогтмол түлхүүртэй. */
export interface TeacherRow { key: string; name: string; title: string; phone: string }

export interface ClubForm {
  aimag_city: string
  soum_district: string
  club_name: string
  director_name: string
  teachers: TeacherRow[]
  student_count: string
  phone: string
  phone_alt: string
  address: string
  founded_year: string
  notes: string
  registered_by: string
  registered_role: string
}

/** Түлхүүр: талбарын нэр, эсвэл `teacher:<key>:name|title|phone`. */
export type FormErrors = Record<string, string>

export const LIMITS = { name: 120, clubName: 150, soum: 80, address: 500, notes: 1000, teachers: 100, students: 20000 }

export const newTeacher = (t: Partial<Omit<TeacherRow, 'key'>> = {}): TeacherRow =>
  ({ key: uid(), name: '', title: '', phone: '', ...t })

export const emptyForm = (): ClubForm => ({
  aimag_city: '', soum_district: '', club_name: '', director_name: '', teachers: [newTeacher()], student_count: '',
  phone: '', phone_alt: '', address: '', founded_year: '', notes: '', registered_by: '', registered_role: '',
})

export const clubToForm = (c: Club): ClubForm => ({
  aimag_city: c.aimag_city,
  soum_district: c.soum_district,
  club_name: c.club_name,
  director_name: c.director_name,
  teachers: c.teachers.map((t) => newTeacher({ name: t.full_name, title: t.title, phone: t.phone })),
  student_count: String(c.student_count),
  phone: c.phone,
  phone_alt: c.phone_alt ?? '',
  address: c.address,
  founded_year: c.founded_year?.toString() ?? '',
  notes: c.notes ?? '',
  registered_by: c.registered_by,
  registered_role: c.registered_role ?? '',
})

export const clean = (v: string) => v.replace(/\s+/g, ' ').trim()

/** "+976 9911-2233" зэрэг бичлэгийг 8 оронтой болгоно. */
export const normalizePhone = (v: string) => {
  const digits = v.replace(/[^\d]/g, '')
  return digits.length === 11 && digits.startsWith('976') ? digits.slice(3) : digits
}

function phoneError(v: string, empty?: string): string | undefined {
  if (!v.trim()) return empty
  const n = normalizePhone(v)
  if (/^[1-9]\d{7}$/.test(n)) return undefined
  return n.length === 8 ? 'Утасны дугаараа шалгана уу.' : `Утасны дугаар 8 оронтой байх ёстой. Одоо ${n.length} оронтой байна.`
}

export function validate(f: ClubForm): FormErrors {
  const e: FormErrors = {}
  const put = (key: string, message: string | undefined) => { if (message) e[key] = message }
  const text = (value: string, empty: string, max: number, min = 2) => {
    const v = clean(value)
    if (!v) return empty
    if (v.length < min) return 'Арай дэлгэрэнгүй бичнэ үү.'
    return v.length > max ? 'Хэт урт байна. Товчилж бичнэ үү.' : undefined
  }

  if (!REGION_NAMES.includes(f.aimag_city)) e.aimag_city = 'Аймаг, хотоо сонгоно уу.'
  else if (f.aimag_city !== CAPITAL) put('soum_district', text(f.soum_district, 'Сумын нэрийг бичнэ үү.', LIMITS.soum, 1))
  else if (!UB_DISTRICTS.includes(f.soum_district)) e.soum_district = 'Дүүргээ сонгоно уу.'

  put('club_name', text(f.club_name, 'Клубийн нэрээ бичнэ үү.', LIMITS.clubName))
  put('director_name', text(f.director_name, 'Захирлын нэрийг бичнэ үү.', LIMITS.name))

  for (const t of f.teachers) {
    put(`teacher:${t.key}:name`, text(t.name, 'Багшийн нэрийг бичнэ үү.', LIMITS.name))
    if (!t.title) e[`teacher:${t.key}:title`] = 'Цолыг сонгоно уу. Цолгүй бол «Цолгүй» гэдгийг сонгоно.'
    put(`teacher:${t.key}:phone`, phoneError(t.phone, 'Багшийн утсыг бичнэ үү.'))
  }
  if (!f.teachers.length) e.teachers = 'Дор хаяж нэг багш бүртгэнэ үү.'
  if (f.teachers.length > LIMITS.teachers) e.teachers = `Нэг клубт ${LIMITS.teachers} хүртэл багш бүртгэнэ.`

  const count = Number(f.student_count)
  if (!f.student_count || count < 1) e.student_count = 'Нийт сурагчийн тоог бичнэ үү.'
  else if (count > LIMITS.students) e.student_count = 'Тоо хэт их байна. Дахин шалгана уу.'

  put('phone', phoneError(f.phone, 'Холбогдох утсаа бичнэ үү.'))
  put('phone_alt', phoneError(f.phone_alt))
  put('address', text(f.address, 'Хаягаа бичнэ үү.', LIMITS.address, 3))
  put('registered_by', text(f.registered_by, 'Бүртгэл хөтөлсөн хүний нэрийг бичнэ үү.', LIMITS.name))

  const year = f.founded_year.trim()
  const now = new Date().getFullYear()
  if (year && !(/^\d{4}$/.test(year) && +year >= 1900 && +year <= now)) e.founded_year = `Оныг 4 оронтой бичнэ үү. Жишээ нь ${now - 5}.`
  return e
}

export const toPayload = (f: ClubForm): ClubPayload => ({
  aimag_city: f.aimag_city,
  soum_district: clean(f.soum_district),
  club_name: clean(f.club_name),
  director_name: clean(f.director_name),
  teachers: f.teachers.map((t) => ({ full_name: clean(t.name), title: t.title, phone: normalizePhone(t.phone) })),
  student_count: Number(f.student_count),
  phone: normalizePhone(f.phone),
  phone_alt: normalizePhone(f.phone_alt) || null,
  address: clean(f.address),
  founded_year: f.founded_year.trim() ? Number(f.founded_year) : null,
  notes: f.notes.trim() || null,
  registered_by: clean(f.registered_by),
  registered_role: clean(f.registered_role) || null,
})
