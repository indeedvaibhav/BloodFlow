import { useEffect, useMemo, useRef } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import * as THREE from "three"

/**
 * Safely wraps any finite number into [0, 1).
 * Handles negative speeds/directions cleanly for CatmullRomCurve3.
 */
function wrap01(value: number): number {
  return ((value % 1) + 1) % 1
}

/**
 * Builds an anatomically accurate human erythrocyte (red blood cell) using
 * the Evans & Fung (1972) empirical biconcave disc profile revolved around Y.
 *
 *   y(r) = ± (R/2) * sqrt(1 - (r/R)^2) * (c0 + c1*(r/R)^2 + c2*(r/R)^4)
 *
 * Produces a continuous, closed, watertight biconcave surface with:
 * - Thick, smoothly rounded outer rim
 * - Smooth depressions on both faces
 * - Zero center hole
 * - Thickness-encoded vertex colors (warmer translucent crimson in the thin
 *   central dimple, richer deep oxblood along the thicker outer rim)
 */
function createErythrocyteGeometry(
  profileSamples = 36,
  radialSegments = 52,
): THREE.BufferGeometry {
  const c0 = 0.207161
  const c1 = 2.002558
  const c2 = -1.122762
  const R = 1.0

  const profile: THREE.Vector2[] = []
  const thicknessAtPoint: number[] = []

  // Sweep angle theta from -PI/2 (bottom pole) to +PI/2 (top pole).
  // Cosine spacing gives denser geometry near the rounded outer rim and poles.
  const totalSteps = profileSamples * 2
  for (let i = 0; i <= totalSteps; i++) {
    const theta = -Math.PI / 2 + (i / totalSteps) * Math.PI
    const u = Math.max(0, Math.cos(theta)) // r / R in [0, 1]
    const sign = theta >= 0 ? 1 : -1
    const sinAbs = Math.sqrt(Math.max(0, 1 - u * u))
    const u2 = u * u
    const u4 = u2 * u2

    const halfThickness = 0.5 * R * sinAbs * (c0 + c1 * u2 + c2 * u4)
    const r = Math.max(0.0001, u * R)
    const y = sign * halfThickness

    profile.push(new THREE.Vector2(r, y))
    // Normalized thickness proxy for biological hemoglobin shading
    thicknessAtPoint.push(Math.min(1, Math.max(0, halfThickness / 0.26)))
  }

  const geometry = new THREE.LatheGeometry(profile, radialSegments)
  geometry.computeVertexNormals()

  // Encode hemoglobin optical thickness into vertex colors
  const position = geometry.attributes.position
  const colors = new Float32Array(position.count * 3)
  const stride = totalSteps + 1

  const thinColor = new THREE.Color("#e83d46") // brighter crimson through center
  const rimColor = new THREE.Color("#8f121b") // deeper oxblood on thick rim
  const edgeColor = new THREE.Color("#b41c26")
  const temp = new THREE.Color()

  for (let i = 0; i < position.count; i++) {
    const pIdx = i % stride
    const t = thicknessAtPoint[pIdx] ?? 0.5
    const r = Math.hypot(position.getX(i), position.getZ(i))

    temp.copy(thinColor).lerp(rimColor, Math.pow(t, 0.85))
    // Subtle warm scatter boost right on the outermost curved rim
    if (r > 0.84) {
      temp.lerp(edgeColor, (r - 0.84) / 0.16 * 0.45)
    }

    colors[i * 3] = temp.r
    colors[i * 3 + 1] = temp.g
    colors[i * 3 + 2] = temp.b
  }

  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3))
  return geometry
}

/**
 * Generates a subtle procedural organic micro-bump texture so rim highlights
 * break up naturally instead of looking glossy or synthetic.
 */
function createMembraneBumpMap(): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext("2d")

  if (ctx) {
    const image = ctx.createImageData(size, size)
    const data = image.data
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        // Tileable smooth multi-frequency organic wave pattern
        const u = (x / size) * Math.PI * 2
        const v = (y / size) * Math.PI * 2
        const n1 = Math.sin(u * 3 + Math.cos(v * 2) * 1.4)
        const n2 = Math.cos(v * 5 + Math.sin(u * 4) * 1.2)
        const n3 = Math.sin((u + v) * 9) * 0.35
        const val = Math.floor(128 + (n1 * 0.45 + n2 * 0.35 + n3 * 0.2) * 42)
        const idx = (y * size + x) * 4
        data[idx] = val
        data[idx + 1] = val
        data[idx + 2] = val
        data[idx + 3] = 255
      }
    }
    ctx.putImageData(image, 0, 0)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(2, 2)
  texture.needsUpdate = true
  return texture
}

/**
 * Builds two intertwined helical CatmullRomCurve3 strands flowing around
 * a gently curved shared axis across the hero space.
 */
function buildHelixStrands(): THREE.CatmullRomCurve3[] {
  const samples = 44
  const turns = 2.15
  const strandA: THREE.Vector3[] = []
  const strandB: THREE.Vector3[] = []

  for (let i = 0; i <= samples; i++) {
    const u = i / samples
    const x = -11.5 + u * 23.0
    // Gentle organic S-curve shared axis tilted across the hero
    const axisY = -1.6 + u * 3.1 + Math.sin(u * Math.PI * 1.6) * 0.65
    const axisZ = -1.2 + Math.cos(u * Math.PI * 1.2) * 0.6

    const angle = u * Math.PI * 2 * turns
    const radiusY = 1.85 + Math.sin(u * Math.PI) * 0.55
    const radiusZ = 1.65 + Math.sin(u * Math.PI) * 0.45

    strandA.push(
      new THREE.Vector3(
        x,
        axisY + Math.sin(angle) * radiusY,
        axisZ + Math.cos(angle) * radiusZ,
      ),
    )
    strandB.push(
      new THREE.Vector3(
        x,
        axisY + Math.sin(angle + Math.PI) * radiusY,
        axisZ + Math.cos(angle + Math.PI) * radiusZ,
      ),
    )
  }

  return [
    new THREE.CatmullRomCurve3(strandA, false, "catmullrom", 0.5),
    new THREE.CatmullRomCurve3(strandB, false, "catmullrom", 0.5),
  ]
}

type CellMeta = {
  strand: 0 | 1
  offset: number
  speed: number
  baseScale: number
  jitter: THREE.Vector3
  rotPhase: THREE.Vector3
  spinSpeed: THREE.Vector3
  tint: THREE.Color
}

function HelixFlow({
  active,
  compact,
}: {
  active: boolean
  compact: boolean
}) {
  const groupRef = useRef<THREE.Group>(null)
  const cellsRef = useRef<THREE.InstancedMesh>(null)
  const pointerTarget = useRef(new THREE.Vector2(0, 0))
  const simTimeRef = useRef(0)
  const seededRef = useRef(false)

  const count = compact ? 26 : 44
  const scratchObj = useMemo(() => new THREE.Object3D(), [])
  const scratchPos = useMemo(() => new THREE.Vector3(), [])

  const cellGeometry = useMemo(
    () =>
      compact
        ? createErythrocyteGeometry(26, 38)
        : createErythrocyteGeometry(36, 52),
    [compact],
  )
  const bumpMap = useMemo(createMembraneBumpMap, [])
  const strands = useMemo(buildHelixStrands, [])
  const tubeGeometries = useMemo(
    () =>
      strands.map(
        (curve, idx) => new THREE.TubeGeometry(curve, 140, idx === 0 ? 0.032 : 0.024, 8, false),
      ),
    [strands],
  )

  const cellMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.34,
        metalness: 0.0,
        clearcoat: 0.24,
        clearcoatRoughness: 0.44,
        sheen: 0.38,
        sheenColor: new THREE.Color("#ff6b6b"),
        sheenRoughness: 0.55,
        bumpMap,
        bumpScale: 0.008,
        emissive: new THREE.Color("#360509"),
        emissiveIntensity: 0.22,
      }),
    [bumpMap],
  )

  const tubeMaterials = useMemo(
    () => [
      new THREE.MeshBasicMaterial({
        color: "#d93a42",
        transparent: true,
        opacity: 0.11,
        depthWrite: false,
      }),
      new THREE.MeshBasicMaterial({
        color: "#8f1b24",
        transparent: true,
        opacity: 0.085,
        depthWrite: false,
      }),
    ],
    [],
  )

  // Deterministic organic cell attributes (no Math.random flicker on re-render)
  const cells = useMemo<CellMeta[]>(() => {
    const hash = (n: number) => {
      const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
      return s - Math.floor(s)
    }

    const perStrand = Math.ceil(count / 2)
    return Array.from({ length: count }, (_, i) => {
      const strand = (i % 2) as 0 | 1
      const indexInStrand = Math.floor(i / 2)
      const h1 = hash(i * 3 + 1)
      const h2 = hash(i * 3 + 2)
      const h3 = hash(i * 3 + 3)

      const shade = 0.86 + h1 * 0.24
      return {
        strand,
        offset: (indexInStrand + h2 * 0.22) / perStrand,
        speed: (strand === 0 ? 1 : 0.94) * (0.022 + h3 * 0.005),
        baseScale: (compact ? 0.34 : 0.41) + h1 * 0.22,
        jitter: new THREE.Vector3(
          (h1 - 0.5) * 0.18,
          (h2 - 0.5) * 0.28,
          (h3 - 0.5) * 0.32,
        ),
        rotPhase: new THREE.Vector3(
          h1 * Math.PI * 2,
          h2 * Math.PI * 2,
          h3 * Math.PI * 2,
        ),
        spinSpeed: new THREE.Vector3(
          (h1 - 0.5) * 0.42,
          (h2 - 0.5) * 0.36,
          (h3 - 0.5) * 0.3,
        ),
        tint: new THREE.Color(shade, shade * 0.94, shade * 0.96),
      }
    })
  }, [count, compact])

  // Pointer parallax listener (passive, never intercepts clicks)
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      pointerTarget.current.set(
        (event.clientX / window.innerWidth - 0.5) * 2,
        (event.clientY / window.innerHeight - 0.5) * 2,
      )
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    return () => window.removeEventListener("pointermove", onMove)
  }, [])

  // Explicit GPU resource cleanup on unmount
  useEffect(() => {
    return () => {
      cellGeometry.dispose()
      bumpMap.dispose()
      cellMaterial.dispose()
      tubeGeometries.forEach((g) => g.dispose())
      tubeMaterials.forEach((m) => m.dispose())
    }
  }, [cellGeometry, bumpMap, cellMaterial, tubeGeometries, tubeMaterials])

  useFrame((_, delta) => {
    const clampedDelta = Math.min(delta, 0.05)
    if (active) {
      simTimeRef.current += clampedDelta
    } else if (seededRef.current) {
      return
    }

    const tSim = simTimeRef.current
    const group = groupRef.current
    if (group) {
      const targetRotX = -pointerTarget.current.y * 0.06
      const targetRotY = pointerTarget.current.x * 0.08
      group.rotation.x += (targetRotX - group.rotation.x) * 0.04
      group.rotation.y += (targetRotY - group.rotation.y) * 0.04
      group.position.y = Math.sin(tSim * 0.25) * 0.14
    }

    const mesh = cellsRef.current
    if (!mesh) return

    for (let i = 0; i < count; i++) {
      const meta = cells[i]
      const curve = strands[meta.strand]
      const u = wrap01(meta.offset + tSim * meta.speed)

      curve.getPointAt(u, scratchPos)
      scratchObj.position.set(
        scratchPos.x + meta.jitter.x,
        scratchPos.y + meta.jitter.y + Math.sin(tSim * 0.6 + i) * 0.05,
        scratchPos.z + meta.jitter.z,
      )

      // Smooth fade-in / fade-out scale near loop boundaries to eliminate popping
      const fadeIn = Math.min(1, u / 0.08)
      const fadeOut = Math.min(1, (1 - u) / 0.08)
      const envelope = Math.sin(Math.min(fadeIn, fadeOut) * (Math.PI / 2))
      const s = meta.baseScale * (0.01 + 0.99 * envelope)

      scratchObj.scale.set(s, s, s)

      // Independent tumbling so cells show face-on, angled, and edge-on biconcave views
      scratchObj.rotation.set(
        meta.rotPhase.x + tSim * meta.spinSpeed.x + Math.sin(tSim * 0.35 + i) * 0.28,
        meta.rotPhase.y + tSim * meta.spinSpeed.y + Math.cos(tSim * 0.28 + i) * 0.22,
        meta.rotPhase.z + tSim * meta.spinSpeed.z,
      )

      scratchObj.updateMatrix()
      mesh.setMatrixAt(i, scratchObj.matrix)

      if (!seededRef.current) {
        mesh.setColorAt(i, meta.tint)
      }
    }

    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    seededRef.current = true
  })

  return (
    <group ref={groupRef} position={[1.4, 0, -0.5]}>
      {tubeGeometries.map((geo, idx) => (
        <mesh
          key={idx}
          geometry={geo}
          material={tubeMaterials[idx]}
          frustumCulled={false}
        />
      ))}

      <instancedMesh
        ref={cellsRef}
        args={[cellGeometry, cellMaterial, count]}
        frustumCulled={false}
      />
    </group>
  )
}

export default function RbcHelixCanvas({
  active,
  compact,
}: {
  active: boolean
  compact: boolean
}) {
  return (
    <Canvas
      className="h-full w-full pointer-events-none"
      frameloop={active ? "always" : "demand"}
      camera={{ position: [0, 0, 10.5], fov: 42, near: 0.1, far: 60 }}
      dpr={[1, 1.5]}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      style={{ pointerEvents: "none" }}
    >
      <hemisphereLight args={["#ffd9d2", "#26070c", 0.95]} />
      <directionalLight position={[8, 7, 10]} color="#ffd8cf" intensity={2.6} />
      <directionalLight position={[-9, -3, -8]} color="#ff5960" intensity={2.2} />
      <pointLight
        position={[4.5, 1.5, 4.2]}
        color="#ff9990"
        intensity={16}
        distance={20}
        decay={2}
      />
      <HelixFlow active={active} compact={compact} />
    </Canvas>
  )
}
