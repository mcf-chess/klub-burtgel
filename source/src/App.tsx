import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { LoginDialog } from './features/admin/LoginDialog'
import { Header } from './features/home/Header'
import { Hero, type StatsState } from './features/home/Hero'
import { Registration } from './features/registration/Registration'
import type { Admin } from './lib/types'
import { IS_LOCAL } from './services'
import type { Repository } from './services/repository'

const AdminPanel = lazy(() => import('./features/admin/AdminPanel'))

export function App({ repo }: { repo: Repository }) {
  const [stats, setStats] = useState<StatsState>({ status: 'loading' })
  const [admin, setAdmin] = useState<Admin | null>(null)
  const [view, setView] = useState<'public' | 'admin'>('public')
  const [loginOpen, setLoginOpen] = useState(false)
  const form = useRef<HTMLElement>(null)

  const loadStats = useCallback(async () => {
    try {
      setStats({ status: 'ready', data: await repo.getStats() })
    } catch (err) {
      console.error(err)
      setStats((s) => (s.status === 'ready' ? s : { status: 'error' }))
    }
  }, [repo])

  useEffect(() => { void loadStats() }, [loadStats, view])

  useEffect(() => {
    repo.currentAdmin().then(setAdmin).catch(console.error)
    return repo.onSignedOut(() => { setAdmin(null); setView('public') })
  }, [repo])

  const show = (next: 'public' | 'admin') => { setView(next); window.scrollTo(0, 0) }

  const signOut = async () => {
    await repo.signOut()
    setAdmin(null)
    show('public')
  }

  return (
    <div className="flex min-h-dvh flex-col">
      {IS_LOCAL && (
        <p className="bg-sky px-4 py-1.5 text-center text-sm">
          Туршилтын горим: бүртгэл зөвхөн энэ хөтөч дотор хадгалагдана. Өгөгдлийн санг config.js файлд холбоно.
        </p>
      )}
      <Header
        admin={admin} view={view} onLogin={() => setLoginOpen(true)} onShow={show} onSignOut={signOut}
      />
      {view === 'admin' && admin ? (
        <Suspense fallback={<p className="flex-1 px-5 py-20 text-center text-soft">Самбарыг нээж байна…</p>}>
          <AdminPanel repo={repo} />
        </Suspense>
      ) : (
        <main className="flex-1">
          <Hero stats={stats} onRetry={loadStats} onStart={() => form.current?.scrollIntoView()} />
          <Registration ref={form} repo={repo} onSubmitted={loadStats} />
        </main>
      )}
      <footer className="border-t border-line bg-white px-5 py-7 text-center text-sm text-soft">
        Монголын Шатрын Холбоо
      </footer>
      {loginOpen && (
        <LoginDialog
          repo={repo}
          onClose={() => setLoginOpen(false)}
          onSuccess={(a) => { setAdmin(a); setLoginOpen(false); show('admin') }}
        />
      )}
    </div>
  )
}
