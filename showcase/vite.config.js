import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Dev-only endpoints of the capture page: PNGs go to out/, page errors to this console.
function capture() {
  const read = (req) => new Promise((resolve) => {
    const chunks = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => resolve(Buffer.concat(chunks).toString()))
  })
  return {
    name: 'capture',
    configureServer(server) {
      server.middlewares.use('/__save', async (req, res) => {
        const name = new URL(req.url, 'http://x').searchParams.get('name')
        const file = join('out', `${name}.png`)
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, Buffer.from((await read(req)).split(',')[1], 'base64'))
        res.end('ok')
      })
      server.middlewares.use('/__log', async (req, res) => {
        console.log('[page]', await read(req))
        res.end('ok')
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), capture()],
  server: { watch: { ignored: ['**/out/**', '**/dist/**'] } },
})
