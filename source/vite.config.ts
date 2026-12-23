import { readFileSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const root = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url))

/** Бэлэн сайт төслийн үндсэн хавтаст (index.html, assets/) гарна. config.js-ийг хөндөхгүй. */
const project: Plugin = {
  name: 'club-project',
  configureServer(server) {
    server.middlewares.use('/config.js', (_req, res) => {
      res.setHeader('Content-Type', 'text/javascript; charset=utf-8')
      res.end(readFileSync(root('config.js')))
    })
  },
  generateBundle() {
    if (!this.meta.watchMode) rmSync(root('assets'), { recursive: true, force: true })
  },
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), project],
  build: { outDir: root(''), emptyOutDir: false },
})
