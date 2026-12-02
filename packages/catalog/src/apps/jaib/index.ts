import { appInfo } from "./app.js";
import { logoSvg } from "./assets/logo.js";
import { images } from "./assets/images.js";
import type { App } from "../../shared/types.js";

export const app: App = {
  ...appInfo,
  assets: { logoSvg, images },
};
