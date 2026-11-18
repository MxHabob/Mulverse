import { universes } from "@mulverse/content/universes";
import * as React from "react";
import { Route, Routes } from "react-router-dom";
import { m } from "@/lib/paraglide/messages.js";
import { Provider } from "@/lib/providers";
import { LocaleProvider, useLocale } from "@/lib/providers/locale-provider";
import { ContactDrawer } from "@/components/contact-drawer";
import { InfiniteCanvas } from "@/components/infinite-canvas";
import type { MediaItem } from "@/components/infinite-canvas/types";
import type { LabViewMode } from "@/components/layouts/headers";
import { Headers } from "@/components/layouts/headers";
import { PageLoader } from "@/components/loader";
import { MouseFluidTrail } from "@/components/mouse-fluid-trail";
import { WorldList } from "@/components/world-list";
import NotFound from "@/pages/not-found";

function Main() {
  const { locale } = useLocale();
  React.useEffect(() => {
    document.title = m.lab_page_title();
  }, [locale]);

  const [media] = React.useState<MediaItem[]>(
    universes.map(({ resources, ...universe }) => ({
      id: universe.id,
      url: resources.image,
      width: resources.width,
      height: resources.height,
    }))
  );
  const [textureProgress, setTextureProgress] = React.useState(0);
  const [viewMode, setViewMode] = React.useState<LabViewMode>("grid");
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false);
  const closeDrawer = React.useCallback(() => setIsDrawerOpen(false), []);

  if (!media.length) {
    return <PageLoader progress={0} total={media.length} />;
  }

  return (
    <>
      <Headers
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onAboutClick={() => setIsDrawerOpen(true)}
        onContactClick={() => setIsDrawerOpen(true)}
      />
      <PageLoader progress={textureProgress} total={media.length} />
      <main className={`lab-overlay${viewMode === "list" ? " is-list" : ""}`} aria-label={m.lab_archive_label()}>
        <div className="lab-intro">
          <p className="lab-eyebrow">
            <span className="lab-eyebrow__index">01</span>
            <span className="lab-eyebrow__rule" />
            {m.lab_hero_eyebrow()}
          </p>
          <h1 className="lab-title">
            {m.lab_hero_title_first()}
            <br />
            <span>{m.lab_hero_title_second()}</span>
          </h1>
          <p className="lab-description">{m.lab_hero_description()}</p>
        </div>
      </main>
      {viewMode === "grid" ? (
        <InfiniteCanvas media={media} onTextureProgress={setTextureProgress} showControls />
      ) : (
        <WorldList items={universes} />
      )}
      <MouseFluidTrail />
      <ContactDrawer open={isDrawerOpen} onClose={closeDrawer} />
    </>
  );
}

export function App() {
  return (
    <LocaleProvider>
      <Provider>
        <Routes>
          <Route path="/" element={<Main />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Provider>
    </LocaleProvider>
  );
}
