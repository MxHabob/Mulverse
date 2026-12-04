import { useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useKTX2Texture } from "@/universes/cartoon-reality/experience/utils/ktx-loader";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { cartoonRealityAssets } from "@/universes/cartoon-reality/assets";

interface ModelProps {
  [key: string]: any;
}

export default function Model(props: ModelProps) {
  const { nodes } = useGLTF(cartoonRealityAssets.models.scene1) as any;

  const mrsPandaRef = useRef<THREE.Mesh>(null);

  const dragonHead = useRef<THREE.Mesh>(null);
  const dragonLegFrontLeft = useRef<THREE.Mesh>(null);
  const dragonLegBackLeft = useRef<THREE.Mesh>(null);
  const dragonLegFrontRight = useRef<THREE.Mesh>(null);
  const dragonLegBackRight = useRef<THREE.Mesh>(null);

  const waterfall = useRef<THREE.Mesh>(null);
  const waterfallFoam = useRef<THREE.Mesh>(null);

  const grass1 = useRef<THREE.Mesh>(null);
  const grass2 = useRef<THREE.Mesh>(null);
  const grass3 = useRef<THREE.Mesh>(null);
  const grass4 = useRef<THREE.Mesh>(null);
  const grass5 = useRef<THREE.Mesh>(null);
  const grass6 = useRef<THREE.Mesh>(null);
  const grass7 = useRef<THREE.Mesh>(null);
  const grass8 = useRef<THREE.Mesh>(null);
  const grass9 = useRef<THREE.Mesh>(null);
  const grass10 = useRef<THREE.Mesh>(null);
  const grass11 = useRef<THREE.Mesh>(null);

  const introRef = useRef<THREE.Mesh>(null);
  const aboutRef = useRef<THREE.Mesh>(null);
  const introHovered = useRef(false);
  const aboutHovered = useRef(false);
  const introOriginalZ = -2.752;
  const aboutOriginalZ = -2.752;
  const introHoverZ = introOriginalZ + 3;
  const aboutHoverZ = aboutOriginalZ + 3;

  const mrsPandaHovered = useRef(false);
  const mrsPandaOriginalRotY = -0.42;
  const mrsPandaHoverRotY = mrsPandaOriginalRotY - 0.3;

  const lerpFactor = 0.08;

  const waterfallone = useKTX2Texture(
    cartoonRealityAssets.textures.waterfallOne,
  ) as any;
  const waterfalltwo = useKTX2Texture(
    cartoonRealityAssets.textures.waterfallTwo,
  ) as any;
  const not_waterfall = useKTX2Texture(
    cartoonRealityAssets.textures.notWaterfall,
    true,
    0.6,
    "double",
  ) as any;
  const scene_1_bg = useKTX2Texture(
    cartoonRealityAssets.textures.scene1Background,
  ) as any;
  const scene_1 = useKTX2Texture(cartoonRealityAssets.textures.scene1) as any;

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    if (dragonHead.current) {
      dragonHead.current.rotation.y = 0.2 * Math.sin(t * 0.8);
    }
    if (dragonLegFrontLeft.current) {
      dragonLegFrontLeft.current.rotation.y = 0.3 * Math.sin(t + Math.PI);
    }
    if (dragonLegBackLeft.current) {
      dragonLegBackLeft.current.rotation.y = 0.3 * Math.sin(t * 0.9 + Math.PI);
    }
    if (dragonLegFrontRight.current) {
      dragonLegFrontRight.current.rotation.y = 0.2 * Math.sin(t);
    }
    if (dragonLegBackRight.current) {
      dragonLegBackRight.current.rotation.y = 0.2 * Math.sin(t + Math.PI);
    }

    const useAlt = Math.sin(t * 4) > 0;
    const mat = useAlt ? waterfalltwo : waterfallone;

    if (waterfall.current) {
      waterfall.current.material = mat;
    }

    if (waterfallFoam.current) {
      waterfallFoam.current.material = mat;
    }

    if (introRef.current) {
      const targetZ = introHovered.current ? introHoverZ : introOriginalZ;
      introRef.current.position.z +=
        (targetZ - introRef.current.position.z) * lerpFactor;
    }

    if (grass1.current) {
      grass1.current.scale.z = 0.1 * Math.sin(t * 2.98) + 0.9;
    }
    if (grass2.current) {
      grass2.current.scale.z = 0.1 * Math.sin(t * 3.12) + 0.9;
    }
    if (grass3.current) {
      grass3.current.scale.z = 0.1 * Math.sin(t * 2.95) + 0.9;
    }
    if (grass4.current) {
      grass4.current.scale.z = 0.1 * Math.sin(t * 3.01) + 0.9;
    }
    if (grass5.current) {
      grass5.current.scale.z = 0.1 * Math.sin(t * 3.02) + 0.9;
    }
    if (grass6.current) {
      grass6.current.scale.z = 0.1 * Math.sin(t * 3.05) + 0.9;
    }
    if (grass7.current) {
      grass7.current.scale.z = 0.1 * Math.sin(t * 2.89) + 0.9;
    }
    if (grass8.current) {
      grass8.current.scale.z = 0.1 * Math.sin(t * 2.99) + 0.9;
    }
    if (grass9.current) {
      grass9.current.scale.z = 0.1 * Math.sin(t * 3) + 0.9;
    }
    if (grass10.current) {
      grass10.current.scale.z = 0.1 * Math.sin(t * 2.9) + 0.9;
    }
    if (grass11.current) {
      grass11.current.scale.z = 0.1 * Math.sin(t * 2.998) + 0.9;
    }

    if (aboutRef.current) {
      const targetZ = aboutHovered.current ? aboutHoverZ : aboutOriginalZ;
      aboutRef.current.position.z +=
        (targetZ - aboutRef.current.position.z) * lerpFactor;
    }

    if (mrsPandaRef.current) {
      const targetRotY = mrsPandaHovered.current
        ? mrsPandaHoverRotY
        : mrsPandaOriginalRotY;
      mrsPandaRef.current.rotation.y +=
        (targetRotY - mrsPandaRef.current.rotation.y) * lerpFactor;
    }
  });

  return (
    <group {...props} dispose={null}>
      <mesh
        geometry={nodes.Plane029.geometry}
        material={scene_1}
        position={[-3.042, 3.941, -2.322]}
        rotation={[Math.PI / 2, 0, 0]}
      />
      <mesh
        ref={dragonHead}
        geometry={nodes.Plane037.geometry}
        material={scene_1}
        position={[-5.243, 4.082, -2.267]}
        rotation={[Math.PI / 2, -0.082, 0]}
      />
      <mesh
        ref={dragonLegFrontLeft}
        geometry={nodes.Plane089.geometry}
        material={scene_1}
        position={[-3.93, 3.518, -2.266]}
        rotation={[Math.PI / 2, 0.065, 0]}
      />
      <mesh
        ref={dragonLegFrontRight}
        geometry={nodes.Plane090.geometry}
        material={scene_1}
        position={[-3.974, 3.587, -2.409]}
        rotation={[Math.PI / 2, -0.19, 0]}
      />
      <mesh
        ref={mrsPandaRef}
        geometry={nodes.Plane116.geometry}
        material={scene_1}
        position={[-5.746, 0.854, -2.671]}
        rotation={[-1.501, mrsPandaOriginalRotY, -3.093]}
        onPointerEnter={() => (mrsPandaHovered.current = true)}
        onPointerLeave={() => (mrsPandaHovered.current = false)}
      />
      <mesh
        geometry={nodes.Plane124.geometry}
        material={scene_1}
        position={[-9.272, 0.977, -1.861]}
        rotation={[Math.PI / 2, -0.102, 0]}
      />
      <mesh
        ref={dragonLegBackLeft}
        geometry={nodes.Plane129.geometry}
        material={scene_1}
        position={[-2.078, 3.564, -2.266]}
        rotation={[Math.PI / 2, 0.272, 0]}
      />
      <mesh
        ref={dragonLegBackRight}
        geometry={nodes.Plane130.geometry}
        material={scene_1}
        position={[-2.121, 3.596, -2.451]}
        rotation={[Math.PI / 2, 0.781, 0]}
      />
      <mesh
        ref={grass11}
        geometry={nodes.Plane019.geometry}
        material={scene_1}
        position={[-7.18, 0.6, -0.032]}
        rotation={[Math.PI / 2, -0.102, 0]}
      />
      <mesh
        ref={grass10}
        geometry={nodes.Plane021.geometry}
        material={scene_1}
        position={[-8.939, 0.6, -0.632]}
        rotation={[Math.PI / 2, -0.102, 0]}
      />
      <mesh
        ref={grass1}
        geometry={nodes.Plane035.geometry}
        material={scene_1}
        position={[-10.407, 0.6, -0.18]}
        rotation={[Math.PI / 2, -0.102, 0]}
      />
      <mesh
        ref={grass9}
        geometry={nodes.Plane044.geometry}
        material={scene_1}
        position={[-5.758, 0.567, -0.294]}
        rotation={[Math.PI / 2, -0.102, 0]}
      />
      <mesh
        ref={grass8}
        geometry={nodes.Plane051.geometry}
        material={scene_1}
        position={[-16.072, 0.543, -0.242]}
        rotation={[Math.PI / 2, -0.102, 0]}
      />
      <mesh
        ref={grass2}
        geometry={nodes.Plane067.geometry}
        material={scene_1}
        position={[-17.956, 0.6, -0.18]}
        rotation={[Math.PI / 2, -0.102, 0]}
      />
      <mesh
        ref={grass7}
        geometry={nodes.Plane097.geometry}
        material={scene_1}
        position={[-14.164, 0.565, -2.277]}
        rotation={[Math.PI / 2, -0.102, 0]}
      />
      <mesh
        ref={grass3}
        geometry={nodes.Plane098.geometry}
        material={scene_1}
        position={[-18.584, 0.576, -2.295]}
        rotation={[Math.PI / 2, -0.102, 0]}
      />
      <mesh
        geometry={nodes.Plane099.geometry}
        material={scene_1}
        position={[-12.503, 0.574, -2.199]}
        rotation={[Math.PI / 2, -0.102, 0]}
      />
      <mesh
        ref={grass6}
        geometry={nodes.Plane100.geometry}
        material={scene_1}
        position={[-14.476, 0.585, -0.393]}
        rotation={[Math.PI / 2, -0.102, 0]}
      />
      <mesh
        ref={grass5}
        geometry={nodes.Plane101.geometry}
        material={scene_1}
        position={[-16.49, 0.655, -1.962]}
        rotation={[Math.PI / 2, -0.102, 0]}
      />
      <mesh
        ref={grass4}
        geometry={nodes.Plane102.geometry}
        material={scene_1}
        position={[-5.192, 0.585, -0.816]}
        rotation={[Math.PI / 2, -0.102, 0]}
      />
      <mesh
        geometry={nodes["First_Scene_-_Bg"].geometry}
        material={scene_1_bg}
        position={[-21.188, 0.605, -0.262]}
      />
      <mesh
        geometry={nodes["First_Scene_-_Bg001"].geometry}
        material={scene_1_bg}
        position={[-21.188, 0.605, -0.262]}
      />
      <mesh
        geometry={nodes.not_waterfall.geometry}
        material={not_waterfall}
        position={[-7.867, 2.012, -2.444]}
        rotation={[Math.PI / 2, 0.025, 0]}
      />
      <mesh
        ref={introRef}
        geometry={nodes.intro.geometry}
        material={not_waterfall}
        position={[-17.941, 2.096, introOriginalZ]}
        rotation={[Math.PI / 2, 0.025, 0]}
        onPointerEnter={() => (introHovered.current = true)}
        onPointerLeave={() => (introHovered.current = false)}
      />
      <mesh
        ref={aboutRef}
        geometry={nodes.about.geometry}
        material={not_waterfall}
        position={[-15.7, 1.987, aboutOriginalZ]}
        rotation={[Math.PI / 2, 0.025, 0]}
        onPointerEnter={() => (aboutHovered.current = true)}
        onPointerLeave={() => (aboutHovered.current = false)}
      />
      <mesh
        ref={waterfall}
        geometry={nodes.Waterfall001.geometry}
        material={waterfallone}
        position={[-10.609, 1.507, -2.46]}
        rotation={[-Math.PI / 2, 0, -Math.PI]}
      />
      <mesh
        ref={waterfallFoam}
        geometry={nodes.Waterfall_Foam001.geometry}
        material={waterfallone}
        position={[-10.711, 0.873, -2.351]}
        rotation={[-Math.PI / 2, 0.134, -Math.PI]}
      />
    </group>
  );
}

useGLTF.preload(cartoonRealityAssets.models.scene1);
