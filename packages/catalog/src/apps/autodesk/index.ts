import type { App } from "../../shared/types.js";
import { appInfo } from "./app.js";
import { images } from "./assets/images.js";
import { logoSvg } from "./assets/logo.js";
import { subscriptions } from "./subscriptions.js";

export const app: App = {
  ...appInfo,
  assets: { logoSvg, images },
  subscriptions,
};
