import '@fontsource-variable/geologica/index.css'
import './index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { createRepository } from './services'

const root = createRoot(document.getElementById('root')!)

createRepository().then((repo) => {
  root.render(
    <StrictMode>
      {repo ? <App repo={repo} /> : (
        <main className="mx-auto max-w-xl px-5 py-24">
          <h1 className="text-3xl">Өгөгдлийн сангийн тохиргоо дутуу байна</h1>
          <p className="mt-4"><code>config.js</code> файлд өгөгдлийн сангийн хаягуудыг бичнэ үү. Дэлгэрэнгүйг README.md файлаас үзнэ үү.</p>
        </main>
      )}
    </StrictMode>,
  )
})
