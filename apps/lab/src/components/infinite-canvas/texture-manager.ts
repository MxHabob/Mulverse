import * as THREE from "three";
import type { MediaItem } from "./types";

const textureCache = new Map<string, THREE.Texture>();
const loadCallbacks = new Map<string, Set<(tex: THREE.Texture) => void>>();
const loadedTextureKeys = new Set<string>();
const loader = new THREE.TextureLoader();

const isTextureLoaded = (key: string, tex: THREE.Texture): boolean => {
  if (loadedTextureKeys.has(key)) {
    return true;
  }

  const image = tex.image as HTMLImageElement | undefined;
  return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0;
};

const loadSvgTexture = (item: MediaItem, onLoad: (texture: THREE.Texture) => void): THREE.Texture => {
  const canvas = document.createElement("canvas");
  canvas.width = item.width;
  canvas.height = item.height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(item.url, texture);
  THREE.DefaultLoadingManager.itemStart(item.url);

  const image = new Image();
  image.onload = () => {
    canvas.getContext("2d")?.drawImage(image, 0, 0, item.width, item.height);
    texture.needsUpdate = true;
    loadedTextureKeys.add(item.url);
    THREE.DefaultLoadingManager.itemEnd(item.url);
    onLoad(texture);
  };
  image.onerror = (err) => {
    THREE.DefaultLoadingManager.itemError(item.url);
    THREE.DefaultLoadingManager.itemEnd(item.url);
    console.error("Texture load failed:", item.url, err);
  };
  image.src = item.url;
  return texture;
};

export const getTexture = (item: MediaItem, onLoad?: (texture: THREE.Texture) => void): THREE.Texture => {
  const key = item.url;
  const existing = textureCache.get(key);

  if (existing) {
    if (onLoad) {
      if (isTextureLoaded(key, existing)) {
        onLoad(existing);
      } else {
        loadCallbacks.get(key)?.add(onLoad);
      }
    }
    return existing;
  }

  const callbacks = new Set<(tex: THREE.Texture) => void>();
  if (onLoad) callbacks.add(onLoad);
  loadCallbacks.set(key, callbacks);

  if (key.startsWith("data:image/svg+xml")) {
    return loadSvgTexture(item, (tex) => {
      loadCallbacks.get(key)?.forEach((cb) => {
        try {
          cb(tex);
        } catch (err) {
          console.error(`Callback failed: ${JSON.stringify(err)}`);
        }
      });
      loadCallbacks.delete(key);
    });
  }

  const texture = loader.load(
    key,
    (tex) => {
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.anisotropy = 4;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      loadedTextureKeys.add(key);

      loadCallbacks.get(key)?.forEach((cb) => {
        try {
          cb(tex);
        } catch (err) {
          console.error(`Callback failed: ${JSON.stringify(err)}`);
        }
      });
      loadCallbacks.delete(key);
    },
    undefined,
    (err) => console.error("Texture load failed:", key, err)
  );

  textureCache.set(key, texture);
  return texture;
};
