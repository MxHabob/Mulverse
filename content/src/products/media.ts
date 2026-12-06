import type { ProductMedia } from "./types";

export function productMedia(
  folder: string,
  count: number,
  video?: string,
  smallImageIndexes: number[] = [],
): ProductMedia[] {
  const media: ProductMedia[] = [];

  if (video)
    media.push({ src: `/portfolio/${folder}/video.mp4`, type: "video" });

  for (let index = 1; index <= count; index += 1) {
    const isSmall = smallImageIndexes.includes(index);
    media.push({
      src: `/portfolio/${folder}/${index}.webp`,
      type: "image",
      size: isSmall ? "small" : "big",
      ...(isSmall ? { side: index % 2 === 0 ? "right" : "left" } : {}),
    });
  }

  return media;
}
