import * as React from "react";
import manifest from "@/artworks/manifest.json";
import { Frame } from "@/frame";
import { InfiniteCanvas } from "@/infinite-canvas";
import type { MediaItem } from "@/infinite-canvas/types";
import { PageLoader } from "@/loader";
import { ThemeProvider } from "../lib/providers/theme-provider";
import { Routes, Route } from "react-router-dom";
import NotFound from "@/pages/NotFound";

function Main() {
  const [media] = React.useState<MediaItem[]>(manifest);
  const [textureProgress, setTextureProgress] = React.useState(0);

  if (!media.length) {
    return <PageLoader progress={0} />;
  }

  return (
    <>
      <Frame />
      <PageLoader progress={textureProgress} />
      <InfiniteCanvas media={media} onTextureProgress={setTextureProgress} />
    </>
  );
}

export function App() {
  return (
  <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
    <Routes>
      <Route path="/" element={<Main />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  </ThemeProvider>
  );
}
