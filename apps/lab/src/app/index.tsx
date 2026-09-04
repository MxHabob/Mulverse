import * as React from "react";
import { Headers } from "@/components/layouts/headers";
import { InfiniteCanvas } from "@/components/infinite-canvas";
import type { MediaItem } from "@/components/infinite-canvas/types";
import { PageLoader } from "@/components/loader";
import { Provider } from "@/lib/providers";
import { Routes, Route } from "react-router-dom";
import NotFound from "@/pages/not-found";
import { universes } from "@mulverse/content/universes";

function Main() {
  const [media] = React.useState<MediaItem[]>(
    universes.map(({ resources, ...universe }) => ({
      id: universe.id,
      url: resources.image,
      width: resources.width,
      height: resources.height,
    })),
  );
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
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Provider>
  );
}
