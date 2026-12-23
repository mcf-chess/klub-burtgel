import { useState, type RefObject } from 'react'
import type { ClubPayload, Receipt } from '../../lib/types'
import { PrintSheet } from '../admin/PrintSheet'

interface Props {
  receipt: Receipt
  payload: ClubPayload
  headingRef: RefObject<HTMLHeadingElement | null>
  onRestart: () => void
}

export function Success({ receipt, payload, headingRef, onRestart }: Props) {
  const [printing, setPrinting] = useState(false)
  return (
    <div>
      <h2 ref={headingRef} tabIndex={-1} className="text-2xl outline-none sm:text-[1.75rem]">Бүртгэл амжилттай илгээгдлээ</h2>
      <p className="mt-6 text-soft">Бүртгэлийн дугаар</p>
      <p className="mt-1 text-[1.85rem] font-semibold whitespace-nowrap text-blue-deep tabular-nums sm:text-[2.5rem]">{receipt.club_code}</p>
      <p className="mt-5 max-w-lg">Энэ дугаарыг тэмдэглэж авна уу. Мэдээллээ засуулах шаардлага гарвал холбоонд дугаараа мэдэгдэнэ.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" className="btn btn-main btn-big max-sm:w-full" onClick={() => setPrinting(true)}>Хэвлэх, PDF болгох</button>
        <button type="button" className="btn btn-line btn-big max-sm:w-full" onClick={onRestart}>Өөр клуб бүртгэх</button>
      </div>
      {printing && <PrintSheet clubs={[{ ...payload, ...receipt, id: 'receipt' }]} onDone={() => setPrinting(false)} />}
    </div>
  )
}
