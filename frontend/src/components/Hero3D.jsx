import { Canvas } from "@react-three/fiber";
import { Float, MeshDistortMaterial, OrbitControls } from "@react-three/drei";

const books = [
  { p: [-2.4, 1.2, 0], c: "#38bdf8", r: [0.3, 0.5, 0.2] },
  { p: [2.5, 0.9, -0.5], c: "#34d399", r: [0.6, 0.2, 0.4] },
  { p: [-2.1, -1.4, 0.5], c: "#fbbf24", r: [0.2, 0.9, 0.1] },
  { p: [2.2, -1.5, 0.3], c: "#fb7185", r: [0.5, 0.3, 0.7] },
];

function Cap({ position }) {
  return (
    <Float speed={2.5} floatIntensity={2} rotationIntensity={0.8} position={position}>
      <mesh rotation={[0.2, 0.7, 0]}><boxGeometry args={[1.1, 0.08, 1.1]} /><meshStandardMaterial color="#c4b5fd" metalness={0.5} roughness={0.3} /></mesh>
      <mesh position={[0, -0.18, 0]}><cylinderGeometry args={[0.32, 0.4, 0.3, 24]} /><meshStandardMaterial color="#6d28d9" /></mesh>
    </Float>
  );
}

export default function Hero3D() {
  return (
    <Canvas camera={{ position: [0, 0, 6.5], fov: 50 }} dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.7} />
      <pointLight position={[5, 5, 5]} intensity={70} color="#a78bfa" />
      <pointLight position={[-5, -3, 3]} intensity={45} color="#38bdf8" />
      <Float speed={2} rotationIntensity={0.6} floatIntensity={1.2}>
        <mesh>
          <icosahedronGeometry args={[1.3, 4]} />
          <MeshDistortMaterial color="#7c3aed" distort={0.35} speed={2} roughness={0.15} metalness={0.7} />
        </mesh>
        <mesh rotation={[1.2, 0.3, 0]}><torusGeometry args={[2, 0.02, 12, 100]} /><meshBasicMaterial color="#a78bfa" /></mesh>
      </Float>
      {books.map((b, i) => (
        <Float key={i} speed={1.5 + i * 0.4} floatIntensity={2.2} rotationIntensity={1.5} position={b.p}>
          <mesh rotation={b.r}><boxGeometry args={[0.7, 0.9, 0.18]} /><meshStandardMaterial color={b.c} roughness={0.35} metalness={0.2} /></mesh>
        </Float>
      ))}
      <Cap position={[0, 2.1, -0.5]} />
      <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={1.2} />
    </Canvas>
  );
}
