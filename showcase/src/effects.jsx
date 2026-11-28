// Fire, sparks and smoke. The particles run on three.quarks.
import { createContext, useContext, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import * as THREE from 'three'
import {
  BatchedRenderer, ParticleSystem, RenderMode, ConeEmitter, SphereEmitter, IntervalValue, ConstantValue,
  ColorOverLife, SizeOverLife, ApplyForce, Gradient, PiecewiseBezier, Bezier, Vector3 as QVector3, RandomColor, Vector4,
} from 'three.quarks'

function canvasTexture(size, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  draw(canvas.getContext('2d'), size)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

let softDot, flashStar, flameTongue, puff
const textures = () => {
  softDot ??= canvasTexture(64, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
    r.addColorStop(0, '#fff'); r.addColorStop(0.2, 'rgba(255,255,255,.5)'); r.addColorStop(0.55, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r; g.fillRect(0, 0, s, s)
  })
  puff ??= canvasTexture(128, (g, s) => {
    for (let i = 0; i < 26; i++) {
      const a = (i * 2.4) % 6.28, d = (s * 0.26 * (i % 7)) / 7, x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d, R = s * (0.12 + 0.012 * (i % 9))
      const r = g.createRadialGradient(x, y, 0, x, y, R)
      r.addColorStop(0, 'rgba(255,255,255,.34)'); r.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = r; g.fillRect(0, 0, s, s)
    }
  })
  flashStar ??= canvasTexture(256, (g, s) => {
    g.translate(s / 2, s / 2)
    const r = g.createRadialGradient(0, 0, 0, 0, 0, s / 2)
    r.addColorStop(0, '#fff'); r.addColorStop(0.16, '#ffe9a8'); r.addColorStop(0.42, 'rgba(255,140,30,.65)'); r.addColorStop(1, 'rgba(255,60,0,0)')
    g.fillStyle = r; g.fillRect(-s, -s, s * 2, s * 2)
    g.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 9; i++) {
      g.rotate(0.7 + (i % 3) * 0.3)
      const l = s * (0.28 + 0.03 * ((i * 5) % 7)), w = s * 0.035
      const t = g.createLinearGradient(0, 0, l, 0)
      t.addColorStop(0, 'rgba(255,240,190,.95)'); t.addColorStop(1, 'rgba(255,110,10,0)')
      g.fillStyle = t
      g.beginPath(); g.moveTo(0, -w); g.lineTo(l, 0); g.lineTo(0, w); g.fill()
    }
  })
  flameTongue ??= canvasTexture(256, (g, s) => {
    const t = g.createLinearGradient(0, s, 0, 0)
    t.addColorStop(0, '#fff'); t.addColorStop(0.2, '#ffe08a'); t.addColorStop(0.55, 'rgba(255,130,20,.85)'); t.addColorStop(1, 'rgba(255,50,0,0)')
    g.fillStyle = t
    g.beginPath(); g.moveTo(s * 0.34, s)
    g.quadraticCurveTo(s * 0.12, s * 0.5, s * 0.5, 0)
    g.quadraticCurveTo(s * 0.88, s * 0.5, s * 0.66, s)
    g.fill()
  })
  return { softDot, puff, flashStar, flameTongue }
}

const BatchContext = createContext(null)

export function Particles({ children }) {
  const batch = useMemo(() => Object.assign(new BatchedRenderer(), { name: 'particles' }), [])
  useFrame(() => batch.update(1 / 60))
  return (
    <BatchContext.Provider value={batch}>
      <primitive object={batch} />
      {children}
    </BatchContext.Provider>
  )
}

function System({ make, ...props }) {
  const batch = useContext(BatchContext)
  const ref = useRef()
  useEffect(() => {
    const system = new ParticleSystem(make())
    ref.current.add(system.emitter)
    batch.addSystem(system)
    return () => batch.deleteSystem(system)
  }, [])
  return <group ref={ref} {...props} />
}

const additive = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
const fading = (from, to = from) => new ColorOverLife(new Gradient(
  [[new QVector3(...from), 0], [new QVector3(...to), 1]], [[1, 0], [1, 0.6], [0, 1]],
))
const shrinking = () => new SizeOverLife(new PiecewiseBezier([[new Bezier(1, 0.8, 0.4, 0), 0]]))

// Hot streaks thrown out of a muzzle or off the road; they fall and stretch with their speed.
export function Sparks({ rate = 120, speed = [5, 15], life = [0.15, 0.6], size = [0.02, 0.05], angle = 0.45, radius = 0.05, gravity = 7, length = 0.03, ...props }) {
  return (
    <System {...props} make={() => ({
      duration: 1, looping: true, prewarm: false,
      shape: new ConeEmitter({ radius, thickness: 1, angle }),
      startLife: new IntervalValue(...life),
      startSpeed: new IntervalValue(...speed),
      startSize: new IntervalValue(...size),
      startLength: new ConstantValue(length),
      startColor: new RandomColor(new Vector4(6, 3.2, 0.9, 1), new Vector4(8, 5.5, 2.2, 1)),
      emissionOverTime: new ConstantValue(rate),
      material: additive(textures().softDot),
      renderMode: RenderMode.StretchedBillBoard,
      rendererEmitterSettings: { speedFactor: 0.03, lengthFactor: 0 },
      worldSpace: true,
      behaviors: [new ApplyForce(new QVector3(0, -1, 0), new ConstantValue(gravity)), fading([1, 1, 1], [1, 0.45, 0.12]), shrinking()],
    })} />
  )
}

// Thick smoke rolling off the tyres.
export function Smoke({ rate = 30, speed = [0.5, 1.8], life = [1, 2.4], size = [0.5, 1.1], grow = 3, tint = 0.26, radius = 0.2, angle = 0.7, opacity = 0.62, ...props }) {
  return (
    <System {...props} make={() => ({
      duration: 1, looping: true, prewarm: false,
      shape: new ConeEmitter({ radius, thickness: 1, angle }),
      startLife: new IntervalValue(...life),
      startSpeed: new IntervalValue(...speed),
      startSize: new IntervalValue(...size),
      startRotation: new IntervalValue(0, 6.28),
      startColor: new RandomColor(new Vector4(tint, tint, tint, opacity), new Vector4(tint * 1.7, tint * 1.6, tint * 1.5, opacity)),
      emissionOverTime: new ConstantValue(rate),
      material: new THREE.MeshBasicMaterial({ map: textures().puff, transparent: true, depthWrite: false, toneMapped: false }),
      renderMode: RenderMode.BillBoard,
      worldSpace: true,
      behaviors: [
        new SizeOverLife(new PiecewiseBezier([[new Bezier(0.5, 0.5 + (grow - 0.5) * 0.5, grow * 0.9, grow), 0]])),
        new ColorOverLife(new Gradient([[new QVector3(1, 1, 1), 0], [new QVector3(0.8, 0.8, 0.8), 1]], [[0, 0], [1, 0.12], [0.75, 0.6], [0, 1]])),
        new ApplyForce(new QVector3(0, 1, 0), new ConstantValue(0.5)),
      ],
    })} />
  )
}

export function Embers({ rate = 30, radius = 3, ...props }) {
  return (
    <System {...props} make={() => ({
      duration: 1, looping: true, prewarm: false,
      shape: new SphereEmitter({ radius, thickness: 1 }),
      startLife: new IntervalValue(0.8, 2.2),
      startSpeed: new IntervalValue(0.1, 0.8),
      startSize: new IntervalValue(0.015, 0.05),
      startColor: new RandomColor(new Vector4(5, 2.2, 0.6, 1), new Vector4(7, 3.5, 1, 1)),
      emissionOverTime: new ConstantValue(rate),
      material: additive(textures().softDot),
      renderMode: RenderMode.BillBoard,
      worldSpace: true,
      behaviors: [fading([1, 1, 1], [1, 0.3, 0.1])],
    })} />
  )
}

// A fired gun: a star you see from any side, two crossed tongues of flame, a tracer and its light.
export function MuzzleFlash({ size = 1, tracer = 7, light = 9, ...props }) {
  const { flashStar, flameTongue } = useMemo(textures, [])
  const glow = (map, boost = 1) => (
    <meshBasicMaterial map={map} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} color={[boost * 2.4, boost * 2.4, boost * 2.4]} side={THREE.DoubleSide} />
  )
  return (
    <group {...props}>
      <Billboard><mesh><planeGeometry args={[0.72 * size, 0.72 * size]} />{glow(flashStar, 0.75)}</mesh></Billboard>
      {[0, Math.PI / 2].map((a) => (
        <group key={a} rotation={[0, 0, a]}>
          <mesh position={[0, 0, 0.55 * size]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[0.34 * size, 1.15 * size]} />{glow(flameTongue, 0.6)}</mesh>
        </group>
      ))}
      {tracer > 0 && (
        <mesh position={[0, 0, tracer / 2 + 0.4]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.016 * size, 0.006 * size, tracer, 6]} />
          <meshBasicMaterial color={[9, 5, 1.6]} toneMapped={false} />
        </mesh>
      )}
      <pointLight color="#ff9a3c" intensity={light} distance={6} decay={1.6} />
    </group>
  )
}

export function Glow({ color = '#ff8a2a', size = 3, opacity = 1, ...props }) {
  const { softDot } = useMemo(textures, [])
  return (
    <Billboard {...props}>
      <mesh><planeGeometry args={[size, size]} />
        <meshBasicMaterial map={softDot} color={new THREE.Color(color).multiplyScalar(opacity)} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
      </mesh>
    </Billboard>
  )
}
