import * as React from "react";
import manifest from "@/constants/artworks.json";
import { Headers } from "@/components/layouts/headers";
import { InfiniteCanvas } from "@/components/infinite-canvas";
import type { MediaItem } from "@/components/infinite-canvas/types";
import { PageLoader } from "@/components/loader";
import { Provider } from "@/lib/providers";
import { Routes, Route } from "react-router-dom";
import NotFound from "@/pages/not-found";
import { CartoonReality } from "@/universes/cartoon-reality";

function Main() {
  const [media] = React.useState<MediaItem[]>(manifest);
  const [textureProgress, setTextureProgress] = React.useState(0);

  if (!media.length) {
    return <PageLoader progress={0} />;
  }

  return (
    <>
      <Headers />
      <PageLoader progress={textureProgress} />
      <InfiniteCanvas media={media} onTextureProgress={setTextureProgress} showControls />
    </>
  );
}

export function App() {
  return (
    <Provider>
      <Routes>
        <Route path="/" element={<Main />} />
        <Route path="/cartoon-reality" element={<CartoonReality />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Provider>
  );
}
