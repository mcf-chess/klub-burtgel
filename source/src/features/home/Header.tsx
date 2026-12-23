import logo from '../../assets/logo.svg?inline'
import type { Admin } from '../../lib/types'

interface Props {
  admin: Admin | null
  view: 'public' | 'admin'
  onLogin: () => void
  onShow: (view: 'public' | 'admin') => void
  onSignOut: () => void
}

export function Header({ admin, view, onLogin, onShow, onSignOut }: Props) {
  return (
    <header className="border-b-[3px] border-blue bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-5 py-2.5">
        <img src={logo} alt="Монголын Шатрын Холбооны лого" className="h-16 w-auto sm:h-[4.75rem]" />
        <p className="mr-auto leading-tight font-semibold sm:text-xl">
          <span className="sm:hidden">МШХ</span><span className="max-sm:hidden">Монголын Шатрын Холбоо</span>
          <span className="block text-sm font-normal whitespace-nowrap text-soft sm:text-base">Клубийн бүртгэл</span>
        </p>
        {admin ? (
          <div className="flex gap-2 max-sm:w-full max-sm:[&>button]:flex-1">
            <button type="button" className="btn btn-line" onClick={() => onShow(view === 'admin' ? 'public' : 'admin')}>
              {view === 'admin' ? 'Нүүр хуудас' : 'Самбар'}
            </button>
            <button type="button" className="btn btn-line" onClick={onSignOut}>Гарах</button>
          </div>
        ) : (
          <button type="button" className="btn btn-line whitespace-nowrap max-sm:px-3 max-sm:text-[0.9375rem]" onClick={onLogin}>Админ нэвтрэх</button>
        )}
      </div>
    </header>
  )
}
