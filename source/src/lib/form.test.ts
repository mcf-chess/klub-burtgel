import { expect, it } from 'vitest'
import { toCsv } from './exportClubs'
import { emptyForm, newTeacher, normalizePhone, toPayload, validate } from './form'

const good = () => ({
  ...emptyForm(), aimag_city: 'Хөвсгөл', soum_district: ' Мөрөн ', club_name: 'Клуб', director_name: 'Бат Болд',
  teachers: [newTeacher({ name: 'Дорж  Сараа', title: 'Цолгүй', phone: '+976 9911-2233' })],
  student_count: '45', phone: '9911 2233', address: '1-р баг', registered_by: 'Бат',
})

it('Утасны янз бүрийн бичлэгийг 8 оронтой болгоно', () => {
  expect(['+976 9911-2233', '9911 2233', '99112233'].map(normalizePhone)).toEqual(Array(3).fill('99112233'))
})
it('Зөв маягт алдаагүй, цэвэрлэгдэж илгээгдэнэ', () => {
  expect(validate(good())).toEqual({})
  expect(toPayload(good())).toMatchObject({
    soum_district: 'Мөрөн', student_count: 45, phone_alt: null, founded_year: null,
    teachers: [{ full_name: 'Дорж Сараа', title: 'Цолгүй', phone: '99112233' }],
  })
})
it('Багшийн нэр, цол, утас, сурагчийн тоо заавал', () => {
  const t = newTeacher({ phone: '123' })
  const e = validate({ ...good(), teachers: [t], student_count: '0' })
  expect(Object.keys(e).sort()).toEqual([`teacher:${t.key}:name`, `teacher:${t.key}:title`, `teacher:${t.key}:phone`, 'student_count'].sort())
})
it('Улаанбаатарт зөвхөн жагсаалтын дүүрэг', () => {
  expect(validate({ ...good(), aimag_city: 'Улаанбаатар' }).soum_district).toBeTruthy()
})
it('CSV: BOM-той, хашилт зөв, томьёо ажиллахгүй', () => {
  expect(toCsv({ header: ['А', 'Б'], widths: [], rows: [['=1+1', 'Ө, "Ү"']] })).toBe('\uFEFFА,Б\r\n\'=1+1,"Ө, ""Ү"""')
})
