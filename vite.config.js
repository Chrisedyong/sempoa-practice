import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Writes sw.js with the list of files to keep for offline use.
function serviceWorker() {
  return {
    name: 'service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const hash = createHash('sha256')
      const template = readFileSync('service-worker.js', 'utf8')
      hash.update(template).update(readFileSync('index.html'))

      // The preview picture is only for link previews, so visitors do not need it offline.
      const extras = readdirSync('public').filter((file) => file !== 'preview.png')
      for (const file of extras) hash.update(readFileSync(`public/${file}`))

      const built = Object.keys(bundle).filter((file) => file !== 'index.html')
      for (const file of built) hash.update(file)

      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template
          .replace('__VERSION__', hash.digest('hex').slice(0, 12))
          .replace('"__FILES__"', JSON.stringify(['./', ...built, ...extras])),
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // Relative paths, so the site works from a subfolder such as GitHub Pages.
  base: './',
  plugins: [react(), serviceWorker()],
})
