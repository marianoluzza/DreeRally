// The rally car and its guns, built from code so that any view or colour can be rendered.
// Forward is +z, the ground is y = 0, units are metres.
import { useMemo } from 'react'
import { RoundedBox, Instances, Instance } from '@react-three/drei'
import * as THREE from 'three'

const keyed = (keys) => (z) => {
  if (z <= keys[0][0]) return keys[0][1]
  const last = keys.length - 1
  if (z >= keys[last][0]) return keys[last][1]
  let i = 0
  while (keys[i + 1][0] < z) i++
  const [x0, y0] = keys[i], [x1, y1] = keys[i + 1]
  const slope = (k) => {
    const a = keys[Math.max(k - 1, 0)], b = keys[Math.min(k + 1, last)]
    return (b[1] - a[1]) / (b[0] - a[0])
  }
  const h = x1 - x0, t = (z - x0) / h, t2 = t * t, t3 = t2 * t
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * slope(i)
    + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * slope(i + 1)
}

export const WHEELS = [
  { z: 1.42, r: 0.39, w: 0.36 },
  { z: -1.42, r: 0.42, w: 0.46 },
]

const bodyHalf = keyed([[-2.35, 0.78], [-2.1, 0.9], [-1.35, 0.98], [-0.7, 0.92], [0, 0.9], [1.25, 0.96], [1.9, 0.9], [2.35, 0.72]])
const bodyShoulder = keyed([[-2.35, 0.86], [-1.35, 0.92], [0, 0.82], [1.35, 0.88], [2.35, 0.64]])
export const bodyTop = keyed([[-2.35, 0.88], [-1.9, 0.94], [-1, 0.98], [0, 1.0], [0.8, 0.97], [1.6, 0.87], [2.35, 0.68]])
const bodyFloor = keyed([[-2.35, 0.38], [-1.9, 0.28], [0, 0.24], [1.9, 0.28], [2.35, 0.34]])

const bodySection = (z) => {
  const hw = bodyHalf(z), s = bodyShoulder(z), top = bodyTop(z), f = bodyFloor(z)
  return [[0, top], [0.42 * hw, top - 0.005], [0.8 * hw, s + 0.045], [0.965 * hw, s - 0.05],
    [hw, s * 0.45 + f * 0.55], [0.97 * hw, f + 0.1], [0.85 * hw, f], [0, f]]
}

const cabinRoof = keyed([[-1.8, 0.9], [-1.4, 1.02], [-0.85, 1.22], [-0.35, 1.3], [0.12, 1.29], [0.42, 1.18], [0.98, 0.93]])
const cabinHalf = keyed([[-1.8, 0.6], [-1, 0.78], [0, 0.8], [0.98, 0.66]])
const cabinSection = (z) => {
  const hw = cabinHalf(z), r = cabinRoof(z), rw = hw * 0.74, base = 0.86
  return [[0, r], [0.5 * rw, r - 0.006], [0.94 * rw, r - 0.04], [hw * 0.9, base + (r - base) * 0.22], [hw, base], [0, base]]
}

// Lofts sections along z into a closed ring surface. `group(z, v)` picks the material of a quad.
function loft({ section, z0, z1, nz, nv, color, adjust, group, caps }) {
  const pos = [], col = [], c = new THREE.Color(), rings = nv * 2
  for (let i = 0; i <= nz; i++) {
    const z = z0 + ((z1 - z0) * i) / nz
    const curve = new THREE.CatmullRomCurve3(section(z).map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'catmullrom', 0.5)
    const half = []
    for (let j = 0; j <= nv; j++) half.push(curve.getPoint(j / nv))
    for (let j = 0; j < rings; j++) {
      const p = j <= nv ? half[j] : half[rings - j]
      const x = j <= nv ? p.x : -p.x
      const v = j <= nv ? j / nv : (rings - j) / nv
      const [ax, ay, dark] = adjust ? adjust(x, p.y, z) : [x, p.y, false]
      pos.push(ax, ay, z)
      color(c, ax, ay, z, v, dark)
      col.push(c.r, c.g, c.b)
    }
  }
  const lists = [[], [], []]
  const id = (i, j) => i * rings + (j % rings)
  for (let i = 0; i < nz; i++) for (let j = 0; j < rings; j++) {
    const z = z0 + ((z1 - z0) * (i + 0.5)) / nz
    const v = j < nv ? (j + 0.5) / nv : (rings - j - 0.5) / nv
    lists[group ? group(z, v) : 0].push(id(i, j), id(i + 1, j), id(i, j + 1), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1))
  }
  if (caps) {
    for (const [i, flip] of [[0, true], [nz, false]]) {
      let cx = 0, cy = 0
      for (let j = 0; j < rings; j++) { cy += pos[id(i, j) * 3 + 1]; cx += pos[id(i, j) * 3] }
      const center = pos.length / 3
      pos.push(cx / rings, cy / rings, pos[id(i, 0) * 3 + 2])
      col.push(0.02, 0.02, 0.02)
      for (let j = 0; j < rings; j++) {
        if (flip) lists[2].push(center, id(i, j + 1), id(i, j))
        else lists[2].push(center, id(i, j), id(i, j + 1))
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex([...lists[0], ...lists[1], ...lists[2]])
  g.addGroup(0, lists[0].length, 0)
  g.addGroup(lists[0].length, lists[1].length, 1)
  g.addGroup(lists[0].length + lists[1].length, lists[2].length, 2)
  g.computeVertexNormals()
  return g
}

const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t) }

function paintColor(paint) {
  const base = new THREE.Color(paint), dust = new THREE.Color('#3a2c22')
  return (c, x, y, z, v, dark) => {
    if (dark) { c.setRGB(0.012, 0.012, 0.014); return }
    // Dust climbs from the sills and the wheels, as on a car that has raced.
    const low = 1 - smooth(0.3, 0.72, y)
    c.copy(base).lerp(dust, low * 0.55)
  }
}

function archCut(x, y, z) {
  for (const w of WHEELS) {
    const R = w.r + 0.07, dz = z - w.z
    if (Math.abs(dz) < R && Math.abs(x) > 0.4) {
      const edge = w.r + Math.sqrt(R * R - dz * dz)
      if (y < edge) return [x, edge, true]
    }
  }
  return [x, y, false]
}

const Steel = (props) => <meshStandardMaterial color="#8d939c" metalness={1} roughness={0.34} {...props} />
const Gunmetal = (props) => <meshStandardMaterial color="#3a3e45" metalness={1} roughness={0.42} {...props} />
const Rubber = () => <meshStandardMaterial color="#0c0c0e" roughness={0.92} />

function Tube({ points, r = 0.035, children }) {
  const geometry = useMemo(() => new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.15), 64, r, 10, false,
  ), [points, r])
  return <mesh geometry={geometry} castShadow>{children ?? <Steel />}</mesh>
}

// Built around the y axis, then turned so that the rim faces outwards on either side.
function Wheel({ z, r, w, side }) {
  const tire = useMemo(() => {
    const h = w / 2, inner = r * 0.72
    const pts = [[inner, -h], [r - 0.04, -h], [r - 0.008, -h + 0.04], [r, -h + 0.09], [r, h - 0.09], [r - 0.008, h - 0.04], [r - 0.04, h], [inner, h]]
    return new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 48)
  }, [r, w])
  const knobs = useMemo(() => Array.from({ length: 34 }, (_, i) => (i / 34) * Math.PI * 2), [])
  const spokes = useMemo(() => Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2), [])
  const x = side * (0.98 - w / 2 + 0.05)
  return (
    <group position={[x, r, z]} rotation={[0, 0, (-Math.PI / 2) * side]}>
      <mesh geometry={tire} castShadow><Rubber /></mesh>
      <Instances limit={34} castShadow>
        <boxGeometry args={[0.028, w * 0.82, 0.05]} />
        <Rubber />
        {knobs.map((a, i) => (
          <Instance key={i} position={[Math.cos(a) * (r - 0.012), 0, Math.sin(a) * (r - 0.012)]} rotation={[0, -a, 0]} />
        ))}
      </Instances>
      <mesh><cylinderGeometry args={[r * 0.73, r * 0.73, w * 0.92, 40, 1, true]} /><Gunmetal side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0, 0]}><cylinderGeometry args={[r * 0.72, r * 0.72, 0.03, 32]} /><meshStandardMaterial color="#141518" metalness={0.8} roughness={0.5} /></mesh>
      <group position={[0, w * 0.46 - 0.04, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r * 0.7, 0.024, 10, 48]} /><Steel color="#b9bec6" roughness={0.22} /></mesh>
        <mesh><cylinderGeometry args={[0.075, 0.09, 0.05, 12]} /><Steel color="#b9bec6" /></mesh>
        {spokes.map((a, i) => (
          <mesh key={i} rotation={[0, a, 0]} position={[Math.cos(a) * r * 0.36, -0.005, -Math.sin(a) * r * 0.36]}>
            <boxGeometry args={[r * 0.68, 0.034, 0.085]} /><Steel color="#a7adb5" roughness={0.28} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

export const GUN_LENGTH = 1.5

export function Gatling({ scale = 1, finish, ...props }) {
  const Body = (p) => <Gunmetal {...p} {...finish} />
  const angles = useMemo(() => Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2), [])
  const L = GUN_LENGTH
  return (
    <group scale={scale} {...props}>
      {/* Barrels */}
      {angles.map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 0.058, Math.sin(a) * 0.058, L / 2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, L, 10]} /><Body color="#4a4d53" />
        </mesh>
      ))}
      {[0.32, 0.86, L - 0.05].map((z, i) => (
        <mesh key={i} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.094, 0.094, i === 2 ? 0.1 : 0.07, 18]} /><Steel />
        </mesh>
      ))}
      <mesh position={[0, 0, L]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.1, 0.098, 0.02, 18]} /><meshStandardMaterial color="#1a0d06" metalness={0.8} roughness={0.5} />
      </mesh>
      {/* Breech, motor and ammunition box */}
      <mesh position={[0, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.135, 0.15, 0.42, 18]} /><Body />
      </mesh>
      <RoundedBox args={[0.34, 0.3, 0.56]} radius={0.03} position={[0, 0, -0.34]} castShadow><Body /></RoundedBox>
      <RoundedBox args={[0.2, 0.19, 0.36]} radius={0.02} position={[0.26, 0.02, -0.3]} castShadow><Steel color="#5a5e65" /></RoundedBox>
      <mesh position={[-0.2, 0.05, -0.36]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.42, 14]} /><Steel color="#74787f" />
      </mesh>
      {[-0.54, -0.42, -0.2, -0.1].map((z, i) => (
        <mesh key={i} position={[0, 0.16, z]}><boxGeometry args={[0.28, 0.018, 0.03]} /><Steel /></mesh>
      ))}
      <RoundedBox args={[0.22, 0.2, 0.3]} radius={0.02} position={[0, -0.2, -0.28]} castShadow><Body color="#25272b" /></RoundedBox>
    </group>
  )
}

export function Car({ paint = '#6e0f1c', guns = [-0.56, 0.56], gunScale = 1.12, children, ...props }) {
  const body = useMemo(() => loft({
    section: bodySection, z0: -2.35, z1: 2.35, nz: 240, nv: 44,
    color: paintColor(paint), adjust: archCut, caps: true,
  }), [paint])
  const cabin = useMemo(() => loft({
    section: cabinSection, z0: -1.8, z1: 0.98, nz: 120, nv: 30,
    color: paintColor(paint),
    // Windscreen, side glass and rear glass are bands of the loft, so their edges follow the shape.
    group: (z, v) => {
      if (z > 0.2 && z < 0.9 && v < 0.62) return 1
      if (z > -0.85 && z < 0.14 && v > 0.56 && v < 0.78) return 1
      if (z > -1.62 && z < -0.9 && v < 0.54) return 1
      return 0
    },
  }), [paint])
  const paintMat = useMemo(() => new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.36, metalness: 0.55, clearcoat: 0.9, clearcoatRoughness: 0.18,
  }), [])
  const glassMat = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: '#07090c', metalness: 0.4, roughness: 0.08, clearcoat: 1, envMapIntensity: 0.8,
  }), [])
  const trimMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#0a0a0c', roughness: 0.7, metalness: 0.4 }), [])

  const line = (x, z0, z1, lift = 0.012) => Array.from({ length: 9 }, (_, i) => {
    const z = z0 + ((z1 - z0) * i) / 8
    return [x, bodyTop(z) + lift, z]
  })
  // A panel gap down the side of the body, at a given z.
  const seam = (s, z) => {
    const hw = bodyHalf(z), top = bodyShoulder(z), floor = bodyFloor(z)
    return [[0.9, top + 0.0], [1.002, (top + floor) / 2], [0.985, floor + 0.1]].map(([k, y]) => [s * k * hw, y, z])
  }

  return (
    <group {...props}>
      <mesh geometry={body} material={[paintMat, paintMat, trimMat]} castShadow receiveShadow />
      <mesh geometry={cabin} material={[paintMat, glassMat, paintMat]} castShadow />

      {[1, -1].map((s) => (
        <group key={s}>
          {WHEELS.map((w) => <Wheel key={w.z} {...w} side={s} />)}
          {WHEELS.map((w) => (
            <mesh key={w.z} position={[s * 0.965, w.r, w.z]} rotation={[0, Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[w.r + 0.075, 0.03, 8, 40, Math.PI]} />
              <meshStandardMaterial color="#111114" roughness={0.6} metalness={0.5} />
            </mesh>
          ))}
          {[0.46, -0.78].map((z) => <Tube key={z} points={seam(s, z)} r={0.007}><meshStandardMaterial color="#120406" roughness={0.8} /></Tube>)}
          {/* Hood lines, sill rail, side exhaust, fender vent, mirror */}
          <Tube points={line(s * 0.26, 0.92, 2.18)} r={0.011}><Steel color="#c9ced6" roughness={0.2} /></Tube>
          <Tube points={line(s * 0.15, 0.95, 2.22)} r={0.009}><Steel color="#c9ced6" roughness={0.2} /></Tube>
          <Tube points={[[s * 0.985, 0.31, -0.86], [s * 0.995, 0.3, 0], [s * 0.985, 0.31, 0.86]]} r={0.038} />
          <mesh position={[s * 1.02, 0.3, -0.35]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.052, 0.052, 1.1, 14]} /><Steel color="#a7adb5" roughness={0.25} /></mesh>
          <group position={[s * 0.965, 0.62, 0.72]} rotation={[0, s * 0.06, 0]}>
            <RoundedBox args={[0.03, 0.2, 0.34]} radius={0.01}><meshStandardMaterial color="#070708" /></RoundedBox>
            {[-0.06, 0, 0.06].map((y) => <mesh key={y} position={[s * 0.016, y, 0]}><boxGeometry args={[0.012, 0.018, 0.3]} /><Steel color="#c9ced6" /></mesh>)}
          </group>
          <RoundedBox args={[0.13, 0.08, 0.05]} radius={0.015} position={[s * 0.9, 1.0, 0.42]} castShadow><Gunmetal /></RoundedBox>
          {/* Headlight and tail light */}
          <RoundedBox args={[0.36, 0.075, 0.08]} radius={0.02} position={[s * 0.5, 0.56, 2.325]} rotation={[0, s * 0.18, 0]}>
            <meshBasicMaterial color={[9, 7, 3.6]} toneMapped={false} />
          </RoundedBox>
          <RoundedBox args={[0.42, 0.06, 0.05]} radius={0.015} position={[s * 0.48, 0.72, -2.34]}>
            <meshBasicMaterial color={[5, 0.2, 0.1]} toneMapped={false} />
          </RoundedBox>
          {/* Wing posts */}
          <mesh position={[s * 0.68, 1.03, -2.08]} rotation={[0.2, 0, 0]} castShadow><boxGeometry args={[0.05, 0.26, 0.12]} /><Gunmetal /></mesh>
          {/* Bull bar */}
          <Tube points={[[s * 0.42, 0.28, 2.62], [s * 0.45, 0.48, 2.66], [s * 0.42, 0.8, 2.5], [s * 0.38, 0.87, 2.2]]} r={0.04} />
          <Tube points={[[s * 0.86, 0.31, 2.32], [s * 0.89, 0.42, 2.38], [s * 0.86, 0.62, 2.26]]} r={0.032} />
          <RoundedBox args={[0.1, 0.34, 0.05]} radius={0.015} position={[s * 0.44, 0.4, 2.69]} castShadow><Gunmetal color="#2b2d31" /></RoundedBox>
        </group>
      ))}

      {/* Rails of the bull bar */}
      <Tube points={[[-0.9, 0.34, 2.3], [-0.6, 0.31, 2.6], [0, 0.3, 2.72], [0.6, 0.31, 2.6], [0.9, 0.34, 2.3]]} r={0.045} />
      <Tube points={[[-0.88, 0.5, 2.3], [-0.55, 0.5, 2.58], [0, 0.5, 2.68], [0.55, 0.5, 2.58], [0.88, 0.5, 2.3]]} r={0.036} />
      <Tube points={[[-0.42, 0.8, 2.5], [0, 0.82, 2.56], [0.42, 0.8, 2.5]]} r={0.034} />
      {/* Grille */}
      {[0.38, 0.45, 0.52].map((y) => <mesh key={y} position={[0, y, 2.34]}><boxGeometry args={[0.72, 0.022, 0.03]} /><Steel color="#7c8188" /></mesh>)}
      {/* Hood blister and scoop */}
      <group position={[0, bodyTop(1.0) - 0.005, 1.0]} rotation={[0.13, 0, 0]}>
        <RoundedBox args={[0.3, 0.09, 0.62]} radius={0.04} castShadow><meshPhysicalMaterial color={paint} metalness={0.55} roughness={0.36} clearcoat={0.9} /></RoundedBox>
        <mesh position={[0, 0.01, 0.312]}><boxGeometry args={[0.22, 0.04, 0.01]} /><meshStandardMaterial color="#030303" /></mesh>
      </group>
      {/* Rear wing and roof vent */}
      <RoundedBox args={[1.78, 0.05, 0.4]} radius={0.02} position={[0, 1.17, -2.14]} rotation={[0.18, 0, 0]} castShadow><Gunmetal color="#26282c" /></RoundedBox>
      <RoundedBox args={[0.5, 0.05, 0.3]} radius={0.02} position={[0, 1.31, -0.2]} castShadow><Gunmetal color="#25272b" /></RoundedBox>

      {guns.map((x, i) => (
        <group key={i}>
          <Gatling scale={gunScale} position={[x, 1.2, 0.16]} rotation={[0.035, 0, 0]} />
          <RoundedBox args={[0.32, 0.34, 0.52]} radius={0.03} position={[x, 0.95, 0.16]} rotation={[0.1, 0, 0]} castShadow><Gunmetal color="#1b1c1f" /></RoundedBox>
        </group>
      ))}
      {children}
    </group>
  )
}

// Where the barrels of <Car> end, in car coordinates.
export const muzzles = (guns = [-0.56, 0.56], gunScale = 1.12) => guns.map((x) => [x, 1.2 - 0.05, 0.16 + GUN_LENGTH * gunScale + 0.04])
