import { useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { MeshBasicMaterial } from 'three'
import { proposals } from './proposals.jsx'

const params = new URLSearchParams(location.search)
const id = params.get('p') ?? '1'
const capturing = params.has('capture')
const size = Number(params.get('size') ?? 1024)
const { Scene, mask, matte } = proposals[id]

const log = (message) => fetch('/__log', { method: 'POST', body: String(message) })
addEventListener('error', (e) => log(e.message + ' ' + (e.error?.stack ?? '')))
addEventListener('unhandledrejection', (e) => log(e.reason?.stack ?? e.reason))
const consoleError = console.error
console.error = (...args) => { log(args.join(' ')); consoleError(...args) }

// Cuts the frame to the shape of the icon.
function maskedFrame(canvas) {
  const out = document.createElement('canvas')
  out.width = out.height = size
  const g = out.getContext('2d')
  g.beginPath()
  if (mask === 'circle') g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
  else g.roundRect(0, 0, size, size, size * 0.18)
  g.clip()
  g.drawImage(canvas, 0, 0, size, size)
  return out.toDataURL('image/png')
}

// Renders what is solid in white on black, without the fire and the particles. makeIco.py
// takes the transparency of the final icon from it.
function silhouette(gl, scene, camera) {
  const hidden = []
  scene.traverse((o) => {
    if (o.visible && (o.name === 'particles' || (o.isMesh && [o.material].flat()[0]?.transparent))) {
      o.visible = false
      hidden.push(o)
    }
  })
  scene.overrideMaterial = new MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
  gl.setRenderTarget(null)
  gl.autoClear = true
  gl.render(scene, camera)
  const url = gl.domElement.toDataURL('image/png')
  scene.overrideMaterial = null
  hidden.forEach((o) => { o.visible = true })
  return url
}

const send = (name, url) => fetch(`/__save?name=sketches/p${name}`, { method: 'POST', body: url })

async function finish(gl, scene, camera) {
  const frame = matte ? gl.domElement.toDataURL('image/png') : maskedFrame(gl.domElement)
  if (matte) await send(`${id}-mask`, silhouette(gl, scene, camera))
  // Last: capture.mjs waits for this file.
  await send(id, frame)
}

function Capture({ after = 150 }) {
  const frames = useRef(0)
  // After the composer, which renders at priority 1. The particles need a while to fill the air.
  useFrame(({ gl, scene, camera }) => {
    if (++frames.current === after) finish(gl, scene, camera)
  }, 2)
  return null
}

createRoot(document.getElementById('root')).render(
  <div style={capturing ? { width: size, height: size } : { width: '100vh', height: '100vh', margin: '0 auto' }}>
    <Canvas flat shadows dpr={1} gl={{ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }}>
      <Scene />
      {capturing ? <Capture /> : <OrbitControls makeDefault />}
    </Canvas>
  </div>,
)
