import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import * as THREE from "three";
import { useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { cartoonRealityAssets } from "@/universes/cartoon-reality/assets";

export const useKTX2Texture = (
  textureUrl: string,
  transparent: boolean = true,
  alphaTestValue: number = 0.6,
  side: string = "front",
): THREE.MeshBasicMaterial | null => {
  const { gl } = useThree();

  const texture = useLoader(KTX2Loader, textureUrl, (loader) => {
    loader.setTranscoderPath(cartoonRealityAssets.basis.transcoderPath);
    loader.detectSupport(gl);
  });

  useEffect(() => {
    if (texture) {
      gl.initTexture(texture);
    }
  }, [gl, texture]);

  const material = useMemo(() => {
    if (!texture) return null;

    return new THREE.MeshBasicMaterial({
      map: texture,
      transparent,
      alphaTest: alphaTestValue,
      side: side === "front" ? THREE.FrontSide : THREE.DoubleSide,
    });
  }, [texture, transparent, alphaTestValue]);

  return material;
};

useKTX2Texture.preload = (url: string) =>
  useLoader.preload(KTX2Loader, url, (loader) => {
    loader.setTranscoderPath(cartoonRealityAssets.basis.transcoderPath);
  });
