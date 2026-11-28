// The five icon sketches. Each one is a whole scene, on a mask chosen in `proposals`.
import { useMemo } from 'react'
import { PerspectiveCamera, Instances, Instance } from '@react-three/drei'
import * as THREE from 'three'
import { Car, Gatling, GUN_LENGTH, muzzles } from './car.jsx'
import { Embers, Glow, MuzzleFlash, Particles, Smoke, Sparks } from './effects.jsx'
import { Backdrop, Ground, Look, NightLights, SkidMark } from './world.jsx'

const Camera = ({ position, target, fov }) => {
  const look = (camera) => { if (camera) camera.lookAt(...target) }
  return <PerspectiveCamera makeDefault position={position} fov={fov} ref={look} near={0.1} far={200} />
}

const Guns = ({ flash = 1, sparks = 110, tracer, guns, gunScale }) => muzzles(guns, gunScale).map((p, i) => (
  <group key={i} position={p}>
    <MuzzleFlash size={flash} tracer={tracer} />
    <Sparks position={[0, 0, 0.1]} rate={sparks} />
  </group>
))

// 1. The reference shot: three quarters from the front, low, both guns firing, tyres smoking.
function Hero() {
  return (
    <>
      <Camera position={[-4.5, 0.62, 6.2]} target={[-0.12, 0.82, 0.85]} fov={27} />
      <fog attach="fog" args={['#150c10', 14, 40]} />
      <Backdrop stops={[[0, '#070a14'], [0.55, '#14101c'], [0.74, '#4a1f10'], [0.78, '#1c100e'], [1, '#100b0b']]} z={-26} />
      <NightLights keyPos={[-3, 9, 8]} />
      <Ground />
      <SkidMark points={[[0.76, -1.4], [1.1, -5], [2.4, -12]]} />
      <SkidMark points={[[-0.76, -1.4], [-0.5, -5], [0.6, -12]]} />
      <Glow position={[6, 1.4, -10]} size={6} color="#ff6a1c" opacity={0.25} />
      <Glow position={[-8, 6.5, -16]} size={1.4} color="#ffd9a0" opacity={1.2} />
      <Glow position={[8, 7, -18]} size={1.4} color="#ffd9a0" opacity={1} />
      <Particles>
        <group rotation={[0, -0.04, 0]}>
          <Car><Guns /></Car>
          {[-0.82, 0.82].map((x) => <Smoke key={x} position={[x, 0.22, -1.8]} rotation={[Math.PI, 0, 0]} rate={34} speed={[1, 2.8]} tint={0.1} />)}
          {[-0.76, 0.76].map((x) => <Sparks key={x} position={[x, 0.04, -1.1]} rotation={[-Math.PI * 0.9, 0, 0]} rate={120} gravity={9} angle={0.5} speed={[3, 9]} />)}
          <Sparks position={[-0.84, 0.04, 1.1]} rotation={[-Math.PI * 0.82, 0, 0]} rate={90} gravity={9} angle={0.45} speed={[3, 8]} />
        </group>
        <Embers position={[0, 2, 0]} radius={6} rate={36} />
      </Particles>
      <Look />
    </>
  )
}

// 2. Dead ahead: nothing but the grille, the headlights and two guns aimed at you.
function FaceOff() {
  return (
    <>
      <Camera position={[0, 0.62, 8.2]} target={[0, 0.86, 0]} fov={20.5} />
      <fog attach="fog" args={['#120406', 10, 34]} />
      <Backdrop stops={[[0, '#050307'], [0.6, '#250608'], [0.76, '#7a1d0b'], [0.82, '#150605'], [1, '#080505']]} z={-20} />
      <NightLights keyPos={[0, 7, 7]} keyIntensity={2.4} fire="#ff4a1a" />
      <Ground />
      <Particles>
        <Car><Guns flash={0.85} sparks={130} tracer={0} /></Car>
        {[-1.1, 1.1].map((x) => <Smoke key={x} position={[x, 0.3, -0.8]} rotation={[-Math.PI / 2, 0, 0]} rate={30} tint={0.05} size={[0.6, 1.3]} speed={[0.6, 1.8]} />)}
        <Embers position={[0, 1.6, 1]} radius={3.5} rate={40} />
      </Particles>
      <Look vignette={0.6} />
    </>
  )
}

// 3. From above, as in the races: drifting across the tile, trailing rubber and smoke.
function TopDown() {
  return (
    <>
      <Camera position={[0, 13.5, 0.01]} target={[0, 0, 0]} fov={26} />
      <NightLights keyPos={[-5, 12, -3]} keyIntensity={3.6} cold="#2a2f3a" />
      <Ground repeat={7} />
      {/* Rubber marks of the turn, from the rear wheels */}
      <SkidMark points={[[-1.49, 0.61], [-2.6, 2], [-3.4, 3.6], [-3.7, 5.2]]} width={0.46} />
      <SkidMark points={[[-0.32, 1.58], [-1.2, 3], [-1.9, 4.6], [-2.1, 6.5]]} width={0.46} />
      <Particles>
        <group rotation={[0, Math.PI * 0.78, 0]}>
          <Car guns={[-0.64, 0.64]} gunScale={0.92}><Guns guns={[-0.64, 0.64]} gunScale={0.92} flash={0.95} sparks={80} /></Car>
          {[-0.85, 0.85].map((x) => <Smoke key={x} position={[x, 0.2, -1.75]} rotation={[Math.PI, 0, 0]} rate={36} speed={[1.2, 3.2]} tint={0.14} opacity={0.5} size={[0.7, 1.3]} />)}
          {[-0.82, 0.82].map((x) => <Sparks key={x} position={[x, 0.08, -1.4]} rotation={[Math.PI, 0, 0]} rate={70} gravity={2} angle={0.5} speed={[2.5, 6]} />)}
        </group>
      </Particles>
      <Look vignette={0.55} ao={false} />
    </>
  )
}

// 4. A club badge: crossed gatlings over a steel disc, ringed by an ammunition belt.
const Rubber = (props) => <meshStandardMaterial color="#1b1b1e" roughness={0.68} metalness={0.05} {...props} />

// The ring of the badge as a racing tyre seen from its side: sidewall ribs, shoulder lugs and tread blocks.
function BadgeTyre() {
  const body = useMemo(() => new THREE.LatheGeometry(
    [[2.3, -0.45], [2.86, -0.45], [2.96, -0.38], [2.97, 0], [2.96, 0.38], [2.86, 0.45], [2.3, 0.45]]
      .map(([r, y]) => new THREE.Vector2(r, y)), 128,
  ), [])
  const blocks = useMemo(() => Array.from({ length: 56 }, (_, i) => (i / 56) * Math.PI * 2), [])
  return (
    <>
      <mesh geometry={body} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow><Rubber /></mesh>
      <Instances limit={56} castShadow>
        <boxGeometry args={[0.1, 0.17, 0.74]} />
        <Rubber />
        {blocks.map((a, i) => <Instance key={i} position={[Math.cos(a) * 2.95, Math.sin(a) * 2.95, 0]} rotation={[0, 0, a]} />)}
      </Instances>
      <Instances limit={56}>
        <boxGeometry args={[0.2, 0.1, 0.05]} />
        <Rubber color="#232327" />
        {blocks.map((a, i) => <Instance key={i} position={[Math.cos(a) * 2.76, Math.sin(a) * 2.76, 0.42]} rotation={[0, 0, a]} />)}
      </Instances>
      {[2.42, 2.58].map((r) => <mesh key={r} position={[0, 0, 0.45]}><torusGeometry args={[r, 0.016, 8, 128]} /><Rubber color="#2c2c31" /></mesh>)}
    </>
  )
}

function Badge({ tyre = false }) {
  const shells = useMemo(() => Array.from({ length: 52 }, (_, i) => (i / 52) * Math.PI * 2), [])
  const spokes = useMemo(() => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2), [])
  return (
    <>
      <Camera position={[0, 0, 11]} target={[0, 0, 0]} fov={tyre ? 34 : 32} />
      <color attach="background" args={['#050406']} />
      <NightLights keyPos={[-4, 6, 9]} keyIntensity={3.4} />
      <directionalLight position={[5, -3, 6]} intensity={1.1} color="#ff7a30" />
      {/* Disc, ring and belt */}
      <mesh rotation={[Math.PI / 2, 0, 0]} receiveShadow><cylinderGeometry args={[2.25, 2.25, 0.16, 96]} /><meshStandardMaterial color="#6e0f1c" metalness={0.3} roughness={0.72} envMapIntensity={0.35} /></mesh>
      {spokes.map((a, i) => <mesh key={i} rotation={[0, 0, a]} position={[Math.cos(a + Math.PI / 2) * 1.4, Math.sin(a + Math.PI / 2) * 1.4, 0.085]}><boxGeometry args={[0.022, 1.7, 0.02]} /><meshStandardMaterial color="#3b0810" metalness={0.8} roughness={0.5} /></mesh>)}
      <mesh castShadow><torusGeometry args={[2.32, 0.15, 20, 128]} /><meshStandardMaterial color="#868b93" metalness={1} roughness={0.3} /></mesh>
      <mesh position={[0, 0, 0.02]}><torusGeometry args={[2.0, 0.035, 10, 96]} /><meshStandardMaterial color="#c8ccd2" metalness={1} roughness={0.25} /></mesh>
      {tyre ? <BadgeTyre /> : (
        <>
          <Instances limit={52} castShadow>
            <cylinderGeometry args={[0.058, 0.058, 0.3, 10]} />
            <meshStandardMaterial color="#c79a3b" metalness={1} roughness={0.28} />
            {shells.map((a, i) => <Instance key={i} position={[Math.cos(a) * 2.72, Math.sin(a) * 2.72, 0.02]} rotation={[0, 0, a + Math.PI / 2]} />)}
          </Instances>
          <Instances limit={52}>
            <coneGeometry args={[0.056, 0.13, 10]} />
            <meshStandardMaterial color="#b4724a" metalness={1} roughness={0.3} />
            {shells.map((a, i) => <Instance key={i} position={[Math.cos(a) * 2.93, Math.sin(a) * 2.93, 0.02]} rotation={[0, 0, a - Math.PI / 2]} />)}
          </Instances>
        </>
      )}
      {/* Crossed guns: the +z of each gun is turned to a top corner of the disc */}
      {[1, -1].map((s) => {
        const depth = 0.5 + (s > 0 ? 0.42 : 0)
        return (
          <group key={s} position={[0, 0, depth]} rotation={[0, 0, -s * Math.PI / 4]}>
            <group rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.95, 0]}>
              <Gatling scale={[2.5, 2.5, 1.9]} />
              <MuzzleFlash position={[0, 0, GUN_LENGTH * 1.9 + 0.05]} size={0.9} tracer={0} light={5} />
            </group>
          </group>
        )
      })}
      <mesh position={[0, 0, 1.42]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.26, 0.3, 0.12, 6]} /><meshStandardMaterial color="#9299a2" metalness={1} roughness={0.3} /></mesh>
      <Look vignette={0.25} ao={false} />
    </>
  )
}

// Slanted, chamfered block letters drawn for the icon, so no font licence gets involved.
function letterShape(outer, holes = []) {
  const skew = ([x, y]) => [x + y * 0.24, y]
  const shape = new THREE.Shape()
  outer.map(skew).forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)))
  shape.closePath()
  for (const hole of holes) {
    const path = new THREE.Path()
    hole.map(skew).forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)))
    path.closePath()
    shape.holes.push(path)
  }
  return shape
}

const LETTER_D = letterShape(
  [[0, 0], [0.95, 0], [1.3, 0.35], [1.3, 1.45], [0.95, 1.8], [0, 1.8]],
  [[[0.36, 0.34], [0.8, 0.34], [0.94, 0.48], [0.94, 1.32], [0.8, 1.46], [0.36, 1.46]]],
)
const LETTER_R = letterShape(
  [[0, 0], [0.36, 0], [0.36, 0.62], [0.62, 0.62], [0.94, 0], [1.34, 0], [0.98, 0.7], [1.26, 0.96], [1.26, 1.45], [0.92, 1.8], [0, 1.8]],
  [[[0.36, 0.94], [0.78, 0.94], [0.9, 1.05], [0.9, 1.34], [0.78, 1.46], [0.36, 1.46]]],
)

function Letter({ shape, ...props }) {
  const geometry = useMemo(() => new THREE.ExtrudeGeometry(shape, {
    depth: 0.32, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.038, bevelSegments: 3,
  }), [shape])
  return (
    <mesh geometry={geometry} castShadow receiveShadow {...props}>
      <meshPhysicalMaterial color="#8e1423" metalness={0.6} roughness={0.34} clearcoat={0.9} clearcoatRoughness={0.2} />
    </mesh>
  )
}

function BulletHole({ r = 0.07, ...props }) {
  return (
    <group {...props}>
      <mesh><circleGeometry args={[r * 1.7, 20]} /><meshStandardMaterial color="#b8bcc2" metalness={1} roughness={0.5} /></mesh>
      <mesh position={[0, 0, 0.002]}><circleGeometry args={[r, 16]} /><meshBasicMaterial color="#030303" /></mesh>
    </group>
  )
}

// 5. The DR monogram in car paint, shot up, with a gatling firing along its base.
function Monogram() {
  return (
    <>
      <Camera position={[-1.3, 0.5, 9]} target={[0, 0.1, 0]} fov={26} />
      <Backdrop stops={[[0, '#040405'], [0.55, '#0d0708'], [0.78, '#260d07'], [1, '#080404']]} z={-6} width={40} height={24} y={0} />
      <NightLights keyPos={[-5, 8, 9]} keyIntensity={3} />
      <Glow position={[0.2, -1.1, -2]} size={6} color="#ff5a14" opacity={0.3} />
      <group position={[-1.56, -0.68, 0]}>
        <Letter shape={LETTER_D} />
        <Letter shape={LETTER_R} position={[1.54, 0, 0]} />
        {[[0.12, 0.2], [1.1, 1.0], [2.6, 1.46], [1.86, 0.34], [2.88, 0.12]].map(([x, y], i) => (
          <BulletHole key={i} position={[x + y * 0.24, y, 0.375]} r={i === 2 ? 0.075 : 0.058} />
        ))}
      </group>
      <Particles>
        <group position={[-1.9, -1.22, 0.5]} rotation={[0, Math.PI / 2, 0]}>
          <Gatling scale={1.3} />
          <MuzzleFlash position={[0, 0, GUN_LENGTH * 1.3 + 0.05]} size={1.5} tracer={0} />
          <Sparks position={[0, 0, GUN_LENGTH * 1.3 + 0.2]} rate={170} angle={0.6} />
        </group>
        <Smoke position={[0, -1.9, -1.4]} rotation={[-Math.PI / 2, 0, 0]} rate={10} tint={0.12} radius={2.6} opacity={0.4} size={[1, 2]} />
        <Embers position={[0, 0.3, 0.5]} radius={3} rate={24} />
      </Particles>
      <Look vignette={0.5} ao={false} />
    </>
  )
}

// 5a. Only the letters, as large as the tile allows.
function MonogramClean({ final = false }) {
  return (
    <>
      <Camera position={[-1.1, 0.4, 7.8]} target={[0, 0, 0]} fov={30} />
      {final ? <color attach="background" args={['#000']} /> : (
        <>
          <Backdrop stops={[[0, '#040405'], [0.55, '#0d0708'], [0.78, '#260d07'], [1, '#080404']]} z={-6} width={40} height={24} y={0} />
          <Glow position={[0, -0.5, -2]} size={7} color="#ff5a14" opacity={0.28} />
        </>
      )}
      <NightLights keyPos={[-5, 8, 9]} keyIntensity={3} />
      {/* Taller in the final icon, to fill its square. */}
      <group position={[-1.86, final ? -1.35 : -0.9, 0]} scale={[1, final ? 1.5 : 1, 1]}>
        <Letter shape={LETTER_D} />
        <Letter shape={LETTER_R} position={[1.54, 0, 0]} />
      </group>
      <Look vignette={final ? 0 : 0.5} ao={false} />
    </>
  )
}

// In letter coordinates, before the slant: each hole sits in the middle of a stroke, so that its rim
// stays on the paint. The R starts at x = 1.54.
const HOLES = [[0.18, 0.4], [1.12, 1.05], [0.6, 1.63], [1.54 + 0.18, 0.5], [1.54 + 1.08, 1.2], [1.54 + 1.01, 0.25]]

// 5b. The gatling underlines the letters and the shots landed inside them.
function MonogramUnderlined({ final = false }) {
  const scale = final ? 1.35 : 1.46
  const tall = final ? 1.35 : 1
  return (
    <>
      {/* The final icon is framed wider: makeIco.py trims it, and nothing may touch the border. */}
      <Camera position={[-1.1, 0.4, 8.2]} target={[0.08, final ? 0.15 : 0.02, 0]} fov={final ? 36 : 30} />
      {final ? <color attach="background" args={['#000']} /> : (
        <>
          <Backdrop stops={[[0, '#040405'], [0.55, '#0d0708'], [0.78, '#260d07'], [1, '#080404']]} z={-6} width={40} height={24} y={0} />
          <Glow position={[0.4, -1.1, -2]} size={6} color="#ff5a14" opacity={0.26} />
        </>
      )}
      <NightLights keyPos={[-5, 8, 9]} keyIntensity={3} />
      {final && <directionalLight position={[-3, -6, 5]} intensity={1.1} />}
      <group position={[-1.86, -0.58, 0]}>
        <group scale={[1, tall, 1]}>
          <Letter shape={LETTER_D} />
          <Letter shape={LETTER_R} position={[1.54, 0, 0]} />
        </group>
        {HOLES.map(([x, y], i) => <BulletHole key={i} position={[x + y * 0.24, y * tall, 0.375]} r={0.055} />)}
      </group>
      <Particles>
        <group position={[final ? -1.02 : -0.98, -1.06, 0.2]} rotation={[0, Math.PI / 2, 0]}>
          {/* Lit by the lights too, or it would be black on a dark taskbar. */}
          <Gatling scale={scale} finish={final ? { metalness: 0.6, color: '#5d626b' } : undefined} />
          <MuzzleFlash position={[0, 0, GUN_LENGTH * scale + 0.05]} size={final ? 0.7 : 0.95} tracer={0} light={6} />
          <Sparks position={[0, 0, GUN_LENGTH * scale + 0.15]} rate={final ? 60 : 110} angle={0.6} speed={final ? [2, 5] : [3, 9]} />
        </group>
      </Particles>
      <Look vignette={final ? 0 : 0.5} ao={false} />
    </>
  )
}

export const proposals = {
  1: { name: 'Embestida', Scene: Hero, mask: 'tile' },
  2: { name: 'Cara a cara', Scene: FaceOff, mask: 'tile' },
  3: { name: 'Cenital', Scene: TopDown, mask: 'tile' },
  4: { name: 'Insignia', Scene: Badge, mask: 'circle' },
  '4b': { name: 'Insignia neumático', Scene: () => <Badge tyre />, mask: 'circle' },
  5: { name: 'Monograma', Scene: Monogram, mask: 'tile' },
  '5a': { name: 'Monograma limpio', Scene: MonogramClean, mask: 'tile' },
  '5b': { name: 'Monograma subrayado', Scene: MonogramUnderlined, mask: 'tile' },
  // The icon that was chosen: 5b, and 5a for the sizes where the gun would be a smudge.
  'icon-large': { name: 'Icono', Scene: () => <MonogramUnderlined final />, matte: true },
  'icon-small': { name: 'Icono chico', Scene: () => <MonogramClean final />, matte: true },
}
