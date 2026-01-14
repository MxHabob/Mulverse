import * as React from "react";
import manifest from "@/artworks/manifest.json";
import { Frame } from "@/frame";
import { InfiniteCanvas } from "@/infinite-canvas";
import type { MediaItem } from "@/infinite-canvas/types";
import { PageLoader } from "@/loader";
import { ThemeProvider } from "../lib/providers/theme-provider";

export function App() {
  const [media] = React.useState<MediaItem[]>(manifest);
  const [textureProgress, setTextureProgress] = React.useState(0);

  if (!media.length) {
    return <PageLoader progress={0} />;
  }

  return (
    <>
     <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <Frame />
      <PageLoader progress={textureProgress} />
      <InfiniteCanvas media={media} onTextureProgress={setTextureProgress} />
     </ThemeProvider>
    </>
  );
}
