// Ground, night light and the look shared by the proposals.
import { useMemo } from 'react'
import { Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom, ToneMapping, Vignette, N8AO } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'

// Deterministic, so that two captures of a proposal only differ by what was changed.
const random = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }

function asphaltTexture(repeat) {
  const s = 1024, c = document.createElement('canvas'), rnd = random(77)
  c.width = c.height = s
  const g = c.getContext('2d')
  g.fillStyle = '#232326'; g.fillRect(0, 0, s, s)
  for (let i = 0; i < 90000; i++) {
    const v = 20 + rnd() * 52
    g.fillStyle = `rgb(${v},${v},${v + 2})`
    g.fillRect(rnd() * s, rnd() * s, 1 + rnd() * 2, 1 + rnd() * 2)
  }
  g.strokeStyle = 'rgba(0,0,0,.4)'
  for (let i = 0; i < 12; i++) {
    let x = rnd() * s, y = rnd() * s, a = rnd() * 6.28
    g.lineWidth = 0.8 + rnd() * 1.2
    g.beginPath(); g.moveTo(x, y)
    for (let k = 0; k < 14; k++) { a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * 24; y += Math.sin(a) * 24; g.lineTo(x, y) }
    g.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeat, repeat)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export function Ground({ size = 60, y = 0, repeat = 10 }) {
  const map = useMemo(() => asphaltTexture(repeat), [repeat])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial map={map} roughness={0.85} metalness={0.05} />
    </mesh>
  )
}

// A rubber mark burnt on the road, along a list of [x, z] points.
export function SkidMark({ points, width = 0.34, opacity = 0.82, y = 0.012 }) {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)))
    const pos = [], index = [], n = 80
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = curve.getPoint(t), d = curve.getTangent(t)
      const nx = -d.z, nz = d.x
      pos.push(p.x + nx * width / 2, 0, p.z + nz * width / 2, p.x - nx * width / 2, 0, p.z - nz * width / 2)
      if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setIndex(index)
    return g
  }, [points, width])
  return (
    <mesh geometry={geometry} position={[0, y, 0]}>
      <meshBasicMaterial color="#040404" transparent opacity={opacity} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  )
}

export function NightLights({ fire = '#ff7a24', cold = '#6f9dff', keyPos = [-4, 9, 7], keyIntensity = 3.2, ambient = 0.18 }) {
  return (
    <>
      <ambientLight intensity={ambient} color="#a9b5d8" />
      <directionalLight position={keyPos} intensity={keyIntensity} castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} shadow-camera-far={40} />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#05060a']} />
        <Lightformer intensity={4.5} color={cold} position={[-6, 6, 4]} scale={[9, 4, 1]} />
        <Lightformer intensity={7} color="#ffffff" position={[0, 8, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[10, 3, 1]} />
        <Lightformer intensity={9} color={fire} position={[7, 2, -3]} rotation={[0, -Math.PI / 2, 0]} scale={[7, 3, 1]} />
        <Lightformer intensity={5} color={fire} position={[0, 0.8, 8]} scale={[12, 1.2, 1]} />
        <Lightformer intensity={2.5} color="#ffffff" position={[-8, 3, -2]} rotation={[0, Math.PI / 2, 0]} scale={[6, 1, 1]} />
      </Environment>
    </>
  )
}

export function Look({ bloom = 0.5, threshold = 1.1, ao = true, vignette = 0.45 }) {
  return (
    <EffectComposer multisampling={8} frameBufferType={THREE.HalfFloatType}>
      {ao ? <N8AO aoRadius={0.5} intensity={2.2} distanceFalloff={0.6} quality="high" /> : <></>}
      <Bloom intensity={bloom} luminanceThreshold={threshold} luminanceSmoothing={0.2} mipmapBlur radius={0.72} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette eskil={false} offset={0.28} darkness={vignette} />
    </EffectComposer>
  )
}

// A gradient sky far behind everything.
export function Backdrop({ stops, z = -30, width = 120, height = 60, y = 14 }) {
  const map = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256
    const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 256)
    stops.forEach(([at, color]) => l.addColorStop(at, color))
    g.fillStyle = l; g.fillRect(0, 0, 4, 256)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [stops])
  return <mesh position={[0, y, z]}><planeGeometry args={[width, height]} /><meshBasicMaterial map={map} toneMapped={false} fog={false} /></mesh>
}
