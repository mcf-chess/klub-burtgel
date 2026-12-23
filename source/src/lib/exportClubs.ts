import { isoDate } from './format'
import type { Club } from './types'

type Value = string | number
interface Table { title?: string; header: string[]; widths: number[]; rows: Value[][] }

/** Цаасан "ШАТРЫН КЛУБИЙН БҮРТГЭЛ" маягтын багануудын дараалал. */
export const clubTable = (clubs: Club[]): Table => ({
  title: 'ШАТРЫН КЛУБИЙН БҮРТГЭЛ',
  header: ['Д/д', 'Аймаг/Хот', 'Сум/Дүүрэг', 'Клубийн нэр', 'Клубийн захирлын нэр', 'Шатрын багшийн нэрс',
    'Суралцагчдын тоо', 'Утасны дугаар', 'Хаяг, байршил', 'Бүртгэл хөтөлсөн', 'Огноо'],
  widths: [5, 15, 17, 28, 24, 36, 11, 20, 42, 32, 12],
  rows: clubs.map((c, i) => [
    i + 1, c.aimag_city, c.soum_district, c.club_name, c.director_name, c.teachers.map((t) => t.full_name).join(', '), c.student_count,
    [c.phone, c.phone_alt].filter(Boolean).join(', '), c.address,
    [c.registered_by, c.registered_role].filter(Boolean).join(', '), isoDate(c.created_at),
  ]),
})

/** 1 мөр = 1 багш. Анализ, pivot хийхэд саадгүй байхаар гарчгийн мөргүй. */
export const teacherTable = (clubs: Club[]): Table => ({
  header: ['Club_ID', 'Аймаг/Хот', 'Сум/Дүүрэг', 'Клубийн нэр', 'Багшийн нэр', 'Цол', 'Утасны дугаар'],
  widths: [16, 15, 17, 28, 28, 30, 14],
  rows: clubs.flatMap((c) => c.teachers.map((t) => [
    c.club_code, c.aimag_city, c.soum_district, c.club_name, t.full_name, t.title, t.phone,
  ])),
})

function save(data: BlobPart, type: string, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([data], { type }))
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}

const fileName = (base: string, ext: string) => `${base}_${isoDate(new Date())}.${ext}`

export async function saveXlsx(table: Table, sheetName: string, base: string) {
  const XLSX = await import('xlsx')
  const { title, header, rows, widths } = table
  const top = title ? 2 : 0 // гарчиг + хоосон мөр
  const sheet = XLSX.utils.aoa_to_sheet([...(title ? [[title], []] : []), header, ...rows])
  sheet['!cols'] = widths.map((wch) => ({ wch }))
  if (title) sheet['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: header.length - 1 } }]
  sheet['!autofilter'] = {
    ref: XLSX.utils.encode_range({ s: { r: top, c: 0 }, e: { r: top + rows.length, c: header.length - 1 } }),
  }
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, sheetName)
  save(XLSX.write(book, { type: 'array', bookType: 'xlsx', compression: true }),
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', fileName(base, 'xlsx'))
}

/** UTF-8 BOM нь Excel-д кириллийг зөв нээлгэнэ. */
export function toCsv({ header, rows }: Table): string {
  const cell = (v: Value) => {
    // Олон нийтээс ирсэн текст Excel дээр томьёо болж ажиллахаас сэргийлнэ
    const s = typeof v === 'string' && /^[=+\-@\t]/.test(v) ? `'${v}` : String(v)
    return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
  }
  return '\uFEFF' + [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
}

export const saveCsv = (table: Table, base: string) =>
  save(toCsv(table), 'text/csv;charset=utf-8', fileName(base, 'csv'))
