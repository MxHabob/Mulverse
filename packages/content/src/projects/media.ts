import type { ProjectMedia } from "./types";

export function projectMedia(folder: string, files: string[]): ProjectMedia[] {
  return files.map((file) => ({
    src: `/projects/${folder}/${file}`,
    type: file.endsWith(".mp4") ? "video" : "image",
    size: "big",
  }));
}
