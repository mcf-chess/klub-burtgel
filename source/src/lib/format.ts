const TZ = 'Asia/Ulaanbaatar'

/** 2026-12-23: шүүлт, экспортод. Монголын цагаар. */
export const isoDate = (v: string | Date) => new Date(v).toLocaleDateString('en-CA', { timeZone: TZ })

/** 2026.12.23: дэлгэцэд. */
export const showDate = (v: string | Date) => isoDate(v).replaceAll('-', '.')

export const showPhone = (v: string) => v.replace(/^(\d{4})(\d{4})$/, '$1 $2')

export const showNumber = (n: number) => n.toLocaleString('en-US').replaceAll(',', ' ')
