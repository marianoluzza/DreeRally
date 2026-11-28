// Renders each proposal with the real GPU in headless Chrome: node scripts/capture.mjs [ids] [size]
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'

const ids = (process.argv[2] ?? '1,2,3,4,5').split(',')
const size = process.argv[3] ?? '1024'
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const server = await createServer({ server: { port: 5199, strictPort: true } })
await server.listen()

for (const id of ids) {
  const file = join('out', 'sketches', `p${id}.png`)
  const before = existsSync(file) ? statSync(file).mtimeMs : 0
  const profile = mkdtempSync(join(tmpdir(), 'dree-chrome-'))
  const browser = spawn(chrome, [
    '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization',
    '--no-first-run', '--disable-background-timer-throttling', '--hide-scrollbars',
    `--user-data-dir=${profile}`, `--window-size=${size},${size}`,
    `http://localhost:5199/?p=${id}&capture=1&size=${size}`,
  ], { stdio: 'ignore' })
  const start = Date.now()
  while (Date.now() - start < 120000 && (!existsSync(file) || statSync(file).mtimeMs === before))
    await new Promise((r) => setTimeout(r, 300))
  const done = existsSync(file) && statSync(file).mtimeMs !== before
  console.log(`p${id}: ${done ? 'ok' : 'TIMEOUT'} in ${((Date.now() - start) / 1000).toFixed(1)} s`)
  browser.kill()
  await new Promise((r) => setTimeout(r, 800))
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 })
}
await server.close()
process.exit(0)
