import { useEffect, useMemo, useRef, useState } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { Pause, Play } from "lucide-react"

function FlowField({ active }: { active: boolean }) {
  const streamRef = useRef<THREE.Group>(null)
  const cellsRef = useRef<THREE.InstancedMesh>(null)
  const target = useRef(new THREE.Vector2())
  const seeded = useRef(false)
  const scratch = useMemo(() => new THREE.Object3D(), [])
  const paths = useMemo(() => [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-11, -2.8, -1.4), new THREE.Vector3(-7, 2.2, -0.3),
      new THREE.Vector3(-2.8, 1.2, -1.1), new THREE.Vector3(1.6, -1.6, -1.8),
      new THREE.Vector3(6.6, 0.8, -0.8), new THREE.Vector3(11, 2.9, -1.3),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-11, 3.2, -3.2), new THREE.Vector3(-6, -0.3, -2.4),
      new THREE.Vector3(-1.7, -1.4, -2.5), new THREE.Vector3(3.2, 1.6, -3.4),
      new THREE.Vector3(8.2, -1.4, -2.7), new THREE.Vector3(11, -2.4, -3.2),
    ]),
  ], [])
  const count = 110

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
      streamRef.current.rotation.x += (-target.current.y * 0.018 - streamRef.current.rotation.x) * 0.018
      streamRef.current.rotation.y += (target.current.x * 0.025 - streamRef.current.rotation.y) * 0.018
    }
    const mesh = cellsRef.current
    if (!mesh) return
    for (let i = 0; i < count; i++) {
      const lane = i % paths.length
      const curve = paths[lane]
      const offset = Math.floor(i / paths.length) / Math.ceil(count / paths.length)
      const t = (offset + elapsed * (lane ? 0.018 : -0.014) + 1) % 1
      curve.getPointAt(t, scratch.position)
      const scale = 0.025 + ((i * 17) % 7) * 0.004
      scratch.scale.set(scale * 1.35, scale, scale)
      scratch.rotation.set(t * 5, elapsed * 0.2 + i, t * 8)
      scratch.updateMatrix()
      mesh.setMatrixAt(i, scratch.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
    seeded.current = true
  })

  return (
    <group ref={streamRef}>
      {paths.map((path, index) => (
        <mesh key={index}>
          <tubeGeometry args={[path, 100, index ? 0.045 : 0.075, 6, false]} />
          <meshBasicMaterial color={index ? "#f04438" : "#ff8874"} transparent opacity={index ? 0.15 : 0.22} />
        </mesh>
      ))}
      <instancedMesh ref={cellsRef} args={[undefined, undefined, count]}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial color="#ed493d" emissive="#a71f28" emissiveIntensity={0.28} roughness={0.35} metalness={0.1} />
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
        <Canvas frameloop={motionOn ? "always" : "demand"} camera={{ position: [0, 0, 12], fov: 42 }} dpr={[1, 1.25]} gl={{ alpha: true, antialias: false, powerPreference: "low-power" }}>
          <ambientLight intensity={1.3} />
          <pointLight position={[0, 2, 5]} color="#ffd6c9" intensity={24} />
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
