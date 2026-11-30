import { appInfo } from "./app.js";
import { subscriptions } from "./subscriptions.js";
import { logoSvg } from "./assets/logo.js";
import { images } from "./assets/images.js";
import type { App } from "../../shared/types.js";

export const app: App = {
  ...appInfo,
  subscriptions,
  assets: { logoSvg, images },
};
