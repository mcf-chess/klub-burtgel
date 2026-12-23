import { useState, type MouseEvent } from 'react'
import { Alert, CloseButton, Field, Modal } from '../../components/ui'
import { toMessage } from '../../lib/errors'
import type { Admin } from '../../lib/types'
import { IS_LOCAL } from '../../services'
import type { Repository } from '../../services/repository'

interface Props {
  repo: Repository
  onClose: () => void
  onSuccess: (admin: Admin) => void
}

type Mode = 'login' | 'request' | 'code'
const TEXT: Record<Mode, { title: string; button: string; busy: string }> = {
  login: { title: 'Админ нэвтрэх', button: 'Нэвтрэх', busy: 'Нэвтэрч байна…' },
  request: { title: 'Нууц үг тохируулах', button: 'Код авах', busy: 'Илгээж байна…' },
  code: { title: 'Шинэ нууц үг', button: 'Нууц үг хадгалах', busy: 'Хадгалж байна…' },
}

export function LoginDialog({ repo, onClose, onSuccess }: Props) {
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const go = (next: Mode, message = '') => { setMode(next); setPassword(''); setCode(''); setError(''); setNotice(message) }

  const submit = async (e: MouseEvent) => {
    e.preventDefault()
    const address = email.trim().toLowerCase()
    if (!address) return setError('И-мэйлээ оруулна уу.')
    if (mode === 'code' && !code.trim()) return setError('И-мэйлээр ирсэн кодыг оруулна уу.')
    if (mode === 'code' && password.length < 8) return setError('Нууц үг хамгийн багадаа 8 тэмдэгт байна.')
    if (mode === 'login' && !password) return setError('Нууц үгээ оруулна уу.')
    setBusy(true); setError('')
    try {
      if (mode === 'login') return onSuccess(await repo.signIn(address, password))
      if (mode === 'request') {
        await repo.requestPasswordCode(address)
        go('code', `${address} хаягт админ бүртгэл байгаа бол код очно. Спам хавтсаа бас шалгаарай.`)
      } else {
        await repo.setPassword(address, code.trim(), password)
        go('login', 'Нууц үг хадгалагдлаа. Одоо нэвтэрнэ үү.')
      }
    } catch (err) {
      setError(toMessage(err))
    }
    setBusy(false)
  }

  const text = TEXT[mode]
  return (
    <Modal label={text.title} onClose={onClose}>
      <form noValidate onSubmit={(e) => e.preventDefault()} className="space-y-5 p-6 sm:p-8">
        <div className="flex items-start justify-between">
          <h2 className="pt-2 text-2xl">{text.title}</h2>
          <CloseButton onClick={onClose} />
        </div>
        {IS_LOCAL && <p className="rounded-md bg-sky px-4 py-3 text-base">Туршилтын горимд дурын и-мэйл, дурын үг бичээд нэвтэрнэ. Жинхэнэ нууц үгээ бүү оруулаарай.</p>}
        {notice && <p role="status" className="rounded-md bg-sky px-4 py-3 text-base">{notice}</p>}
        <Field label="И-мэйл" hint={mode === 'request' ? 'Энэ хаяг руу баталгаажуулах код илгээнэ.' : undefined}>
          {(p) => <input {...p} className="input" type="email" autoComplete="username" autoFocus readOnly={mode === 'code'} value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        {mode === 'code' && (
          <Field label="И-мэйлээр ирсэн код">
            {(p) => <input {...p} className="input tabular-nums" inputMode="numeric" autoComplete="one-time-code" maxLength={10} value={code} onChange={(e) => setCode(e.target.value)} />}
          </Field>
        )}
        {mode !== 'request' && (
          <Field label={mode === 'code' ? 'Шинэ нууц үг' : 'Нууц үг'} hint={mode === 'code' ? 'Хамгийн багадаа 8 тэмдэгт.' : undefined}>
            {(p) => <input {...p} className="input" type="password" autoComplete={mode === 'code' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
        )}
        {error && <Alert>{error}</Alert>}
        <button type="submit" onClick={submit} className="btn btn-main btn-big w-full" disabled={busy}>{busy ? text.busy : text.button}</button>
        {!IS_LOCAL && (
          <button type="button" className="w-full text-center text-base text-blue-deep underline underline-offset-4" disabled={busy}
            onClick={() => go(mode === 'login' ? 'request' : 'login')}>
            {mode === 'login' ? 'Нууц үг тохируулах, сэргээх' : 'Нэвтрэх хэсэг рүү буцах'}
          </button>
        )}
      </form>
    </Modal>
  )
}
