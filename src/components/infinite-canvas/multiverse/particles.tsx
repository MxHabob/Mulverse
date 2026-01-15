import * as THREE from 'three'
import { useMemo, useRef, useState } from 'react'
import { createPortal, useFrame } from '@react-three/fiber'
import { useFBO } from '@react-three/drei'

import type { SimulationMaterial } from './simulation-material'   
import type { DofPointsMaterial } from './dof-points-material'

interface ParticlesProps {
  speed?: number
  fov?: number
  aperture?: number
  focus?: number
  curl?: number
  size?: number
  // Add any other props you want to pass to <points>
  [key: string]: any
}

export function Particles({
  speed = 1,
  fov = 50,
  aperture = 2.8,
  focus = 5.0,
  curl = 0.25,
  size = 512,
  ...props
}: ParticlesProps) {
  const simRef = useRef<SimulationMaterial>(null!)
  const renderRef = useRef<DofPointsMaterial>(null!)

  const [scene] = useState(() => new THREE.Scene())
  const [camera] = useState(
    () => new THREE.OrthographicCamera(-1, 1, 1, -1, 1 / Math.pow(2, 53), 1)
  )

  const quadPositions = useMemo(
    () => new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]),
    []
  )
  const quadUvs = useMemo(
    () => new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
    []
  )

  // ── Particle positions in 0..1 space (normalized UV-like) ──────────────────
  const particlePositions = useMemo(() => {
    const count = size * size
    const positions = new Float32Array(count * 3)

    for (let i = 0; i < count; i++) {
      const i3 = i * 3
      positions[i3 + 0] = (i % size) / size          // x
      positions[i3 + 1] = Math.floor(i / size) / size // y
      positions[i3 + 2] = 0                           // z (unused here)
    }

    return positions
  }, [size])

  // ── FBO for GPU simulation ─────────────────────────────────────────────────
  const target = useFBO(size, size, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    format: THREE.RGBAFormat,
    type: THREE.FloatType,
    // You can add depthBuffer: false if you never need it
  })

  // ── Main render loop ───────────────────────────────────────────────────────
  useFrame((state) => {
    if (!simRef.current || !renderRef.current) return

    // 1. Render simulation material → FBO
    state.gl.setRenderTarget(target)
    state.gl.clear()
    state.gl.render(scene, camera)
    state.gl.setRenderTarget(null)

    // 2. Pass simulation result to render material
    const renderMat = renderRef.current
    renderMat.uniforms.positions.value = target.texture
    renderMat.uniforms.uTime.value = state.clock.elapsedTime

    // Smooth interpolation
    renderMat.uniforms.uFocus.value = THREE.MathUtils.lerp(
      renderMat.uniforms.uFocus.value,
      focus,
      0.1
    )
    renderMat.uniforms.uFov.value = THREE.MathUtils.lerp(
      renderMat.uniforms.uFov.value,
      fov,
      0.1
    )
    renderMat.uniforms.uBlur.value = THREE.MathUtils.lerp(
      renderMat.uniforms.uBlur.value,
      (5.6 - aperture) * 9,
      0.1
    )

    // 3. Update simulation uniforms
    const simMat = simRef.current
    simMat.uniforms.uTime.value = state.clock.elapsedTime * speed
    simMat.uniforms.uCurlFreq.value = THREE.MathUtils.lerp(
      simMat.uniforms.uCurlFreq.value,
      curl,
      0.1
    )
  })

  return (
    <>
      {/* Simulation pass – rendered into FBO */}
      {createPortal(
        <mesh>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[quadPositions, 3]}
              array={quadPositions}
              count={quadPositions.length / 3}
              itemSize={3}
            />
            <bufferAttribute
              attach="attributes-uv"
              args={[quadUvs, 2]}
              array={quadUvs}
              count={quadUvs.length / 2}
              itemSize={2}
            />
          </bufferGeometry>

          <simulationMaterial ref={simRef} />
        </mesh>,
        scene
      )}

      <points {...props}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[particlePositions, 3]}
            array={particlePositions}
            count={particlePositions.length / 3}
            itemSize={3}
          />
        </bufferGeometry>

        <dofPointsMaterial ref={renderRef} />
      </points>
    </>
  )
}