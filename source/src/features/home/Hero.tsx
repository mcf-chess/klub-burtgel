import { REGION_NAMES } from '../../config/regions'
import { showNumber } from '../../lib/format'
import type { PublicStats } from '../../lib/types'

export type StatsState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: PublicStats }

export function Hero({ stats, onRetry, onStart }: { stats: StatsState; onRetry: () => void; onStart: () => void }) {
  const data = stats.status === 'ready' ? stats.data : null
  const figures: [string, string][] = [
    ['Бүртгүүлсэн клуб', data ? showNumber(data.clubs) : '–'],
    ['Хамрагдсан аймаг, хот', data ? `${Object.keys(data.by_region).length} / ${REGION_NAMES.length}` : '–'],
    ['Нийт сурагч', data ? showNumber(data.students) : '–'],
  ]
  return (
    <section className="bg-white">
      <div className="mx-auto grid max-w-6xl items-center gap-x-20 gap-y-10 px-5 py-12 lg:grid-cols-[1.35fr_1fr] lg:py-20">
        <div>
          <h1 className="text-[2.1rem] sm:text-[3.1rem]">Монгол Улсын Шатрын Клубуудын Бүртгэл</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-soft">
            Монголын Шатрын Холбоо улсын хэмжээнд үйл ажиллагаа явуулж буй шатрын клубуудыг нэгдсэн бүртгэлд
            бүртгэж байна. Клуб бүр нэг удаа бүртгүүлнэ.
          </p>
          <button type="button" className="btn btn-main btn-big mt-8 max-sm:w-full" onClick={onStart}>Клуб бүртгүүлэх</button>
        </div>
        <div>
          <dl aria-busy={stats.status === 'loading'} className="border-t border-line">
            {figures.map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 border-b border-line py-4">
                <dt className="text-soft">{label}</dt>
                <dd className="text-[1.75rem] leading-none font-semibold text-blue-deep tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {stats.status === 'error' && (
            <p className="mt-3 text-sm text-soft">Тоон мэдээлэл ачаалагдсангүй. <button type="button" onClick={onRetry} className="text-blue-deep underline underline-offset-4">Дахин ачаалах</button></p>
          )}
        </div>
      </div>
    </section>
  )
}
