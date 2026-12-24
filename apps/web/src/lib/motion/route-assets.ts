const pendingAssets = new Set<Promise<unknown>>();

/**
 * Registers an async route asset (3D model, texture, etc.) so page transitions
 * wait until it is ready before revealing the new route.
 */
export function registerRouteAsset<T>(promise: Promise<T>): Promise<T> {
  const tracked = promise.catch(() => undefined);
  pendingAssets.add(tracked);
  void tracked.finally(() => {
    pendingAssets.delete(tracked);
  });
  return promise;
}

function waitForImage(img: HTMLImageElement): Promise<void> {
  if (img.complete) {
    return typeof img.decode === "function"
      ? img.decode().catch(() => undefined)
      : Promise.resolve();
  }

  return new Promise<void>((resolve) => {
    const done = () => {
      img.removeEventListener("load", done);
      img.removeEventListener("error", done);
      resolve();
    };
    img.addEventListener("load", done, { once: true });
    img.addEventListener("error", done, { once: true });
  });
}

/**
 * Waits for mounted route assets, fonts, and eager images to settle,
 * capped by `timeoutMs` so a slow/broken asset never stalls navigation.
 */
export async function waitForRouteAssets(
  root: HTMLElement | null,
  timeoutMs = 2800,
): Promise<void> {
  await new Promise<void>((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resolve());
    });
  });

  const tasks: Array<Promise<unknown>> = [...pendingAssets];

  if (typeof document !== "undefined" && document.fonts?.ready) {
    tasks.push(document.fonts.ready.catch(() => undefined));
  }

  if (root) {
    const eagerImages = root.querySelectorAll<HTMLImageElement>(
      'img:not([loading="lazy"])',
    );
    for (const img of eagerImages) {
      tasks.push(waitForImage(img));
    }
  }

  if (tasks.length === 0) return;

  await Promise.race([
    Promise.allSettled(tasks),
    new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs)),
  ]);
}
