import { useEffect, useMemo, useRef, useState } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { Pause, Play } from "lucide-react"

function createRedCellGeometry() {
  const geometry = new THREE.BufferGeometry()
  const segments = 32
  const rings = 12
  const vertices: number[] = []
  const indices: number[] = []

  // Build both cupped faces of a red blood cell, then join their outer rim.
  for (const side of [1, -1]) {
    for (let ring = 0; ring <= rings; ring++) {
      const radius = ring / rings
      const rimThickness = 0.035 + 0.23 * radius ** 2 + 0.08 * radius ** 8

      for (let segment = 0; segment <= segments; segment++) {
        const angle = (segment / segments) * Math.PI * 2
        vertices.push(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius,
          side * rimThickness,
        )
      }
    }

    const sideOffset = side === 1 ? 0 : (rings + 1) * (segments + 1)

    for (let ring = 0; ring < rings; ring++) {
      for (let segment = 0; segment < segments; segment++) {
        const a = sideOffset + ring * (segments + 1) + segment
        const b = a + segments + 1
        if (side === 1) {
          indices.push(a, b, a + 1, b, b + 1, a + 1)
        } else {
          indices.push(a, a + 1, b, b, a + 1, b + 1)
        }
      }
    }
  }

  const topRim = rings * (segments + 1)
  const bottomRim = (rings + 1) * (segments + 1) + topRim

  for (let segment = 0; segment < segments; segment++) {
    const topA = topRim + segment
    const topB = topA + 1
    const bottomA = bottomRim + segment
    const bottomB = bottomA + 1
    indices.push(topA, bottomA, topB, topB, bottomA, bottomB)
  }

  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function FlowField({ active }: { active: boolean }) {
  const streamRef = useRef<THREE.Group>(null)
  const cellsRef = useRef<THREE.InstancedMesh>(null)
  const target = useRef(new THREE.Vector2())
  const seeded = useRef(false)
  const scratch = useMemo(() => new THREE.Object3D(), [])
  const cellGeometry = useMemo(createRedCellGeometry, [])
  const red = useMemo(() => new THREE.Color(), [])
  const paths = useMemo(
    () => [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-11, -2.8, -1.4),
        new THREE.Vector3(-7, 2.2, -0.3),
        new THREE.Vector3(-2.8, 1.2, -1.1),
        new THREE.Vector3(1.6, -1.6, -1.8),
        new THREE.Vector3(6.6, 0.8, -0.8),
        new THREE.Vector3(11, 2.9, -1.3),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-11, 3.2, -3.2),
        new THREE.Vector3(-6, -0.3, -2.4),
        new THREE.Vector3(-1.7, -1.4, -2.5),
        new THREE.Vector3(3.2, 1.6, -3.4),
        new THREE.Vector3(8.2, -1.4, -2.7),
        new THREE.Vector3(11, -2.4, -3.2),
      ]),
    ],
    [],
  )
  const count = 64

  useEffect(() => {
    const move = (event: PointerEvent) => {
      target.current.set(
        (event.clientX / window.innerWidth - 0.5) * 2,
        (event.clientY / window.innerHeight - 0.5) * 2,
      )
    }

    window.addEventListener("pointermove", move, { passive: true })
    return () => window.removeEventListener("pointermove", move)
  }, [])

  useFrame(({ clock }) => {
    const elapsed = active ? clock.elapsedTime : 0
    if (!active && seeded.current) return

    if (streamRef.current) {
      streamRef.current.rotation.z = Math.sin(elapsed * 0.12) * 0.035
      streamRef.current.position.y = Math.sin(elapsed * 0.22) * 0.12
      streamRef.current.rotation.x +=
        (-target.current.y * 0.018 - streamRef.current.rotation.x) * 0.018
      streamRef.current.rotation.y +=
        (target.current.x * 0.025 - streamRef.current.rotation.y) * 0.018
    }

    const mesh = cellsRef.current
    if (!mesh) return

    for (let i = 0; i < count; i++) {
      const lane = i % paths.length
      const curve = paths[lane]
      const offset = Math.floor(i / paths.length) / Math.ceil(count / paths.length)
      const direction = lane === 0 ? 1 : -1
      // JavaScript's remainder can be negative for the reverse-flow lane.
      // Keep CatmullRomCurve3's input in [0, 1] after the animation loops.
      const t = ((offset + elapsed * 0.025 * direction) % 1 + 1) % 1

      curve.getPointAt(t, scratch.position)

      const size = 0.12 + ((i * 17) % 7) * 0.012
      scratch.scale.set(size * 1.25, size, size * 0.62)
      scratch.rotation.set(
        Math.sin(elapsed * 0.5 + i) * 0.22,
        Math.cos(elapsed * 0.38 + i * 0.7) * 0.22,
        elapsed * 0.16 + i * 1.7,
      )
      scratch.updateMatrix()
      mesh.setMatrixAt(i, scratch.matrix)

      if (!seeded.current) {
        const shade = 0.5 + ((i * 13) % 10) / 20
        red.setRGB(0.48 + shade * 0.3, 0.025 + shade * 0.035, 0.055 + shade * 0.035)
        mesh.setColorAt(i, red)
      }
    }

    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    seeded.current = true
  })

  return (
    <group ref={streamRef}>
      {paths.map((path, index) => (
        <mesh key={index}>
          <tubeGeometry args={[path, 120, index ? 0.035 : 0.055, 8, false]} />
          <meshBasicMaterial
            color={index ? "#8f1522" : "#d43a3b"}
            transparent
            opacity={index ? 0.1 : 0.14}
          />
        </mesh>
      ))}

      <instancedMesh
        ref={cellsRef}
        args={[cellGeometry, undefined, count]}
        frustumCulled={false}
      >
        <meshStandardMaterial
          color="#c52d38"
          emissive="#4c0710"
          emissiveIntensity={0.18}
          roughness={0.42}
          metalness={0.02}
        />
      </instancedMesh>
    </group>
  )
}

export function HeroPulse() {
  const [motionOn, setMotionOn] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  )

  return (
    <>
      <div className="flow-background" aria-hidden="true">
        <Canvas
          frameloop={motionOn ? "always" : "demand"}
          camera={{ position: [0, 0, 12], fov: 42 }}
          dpr={[1, 1.25]}
          gl={{ alpha: true, antialias: false, powerPreference: "low-power" }}
        >
          <ambientLight intensity={1.15} />
          <pointLight position={[0, 2, 5]} color="#ffb8a7" intensity={18} />
          <pointLight position={[-5, -2, 2]} color="#8f1522" intensity={9} />
          <FlowField active={motionOn} />
        </Canvas>
      </div>

      <button
        type="button"
        className="motion-toggle"
        aria-pressed={!motionOn}
        onClick={() => setMotionOn((value) => !value)}
        aria-label={motionOn ? "Pause background animation" : "Play background animation"}
        title={motionOn ? "Pause motion" : "Play motion"}
      >
        {motionOn ? <Pause size={15} /> : <Play size={15} />}
        <span>{motionOn ? "Pause motion" : "Play motion"}</span>
      </button>
    </>
  )
}
