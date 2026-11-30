import type { App } from "../shared/types.js";
import { app as appXboxGamePass } from "./xbox-game-pass/index.js";
import { app as appChatgptPlus } from "./chatgpt-plus/index.js";
import { app as appSpotify } from "./spotify/index.js";
import { app as appCanvaPro } from "./canva-pro/index.js";
import { app as appNordvpn } from "./nordvpn/index.js";
import { app as appCourseraPlus } from "./coursera-plus/index.js";
import { app as appMicrosoft365 } from "./microsoft-365/index.js";
import { app as appNetflix } from "./netflix/index.js";
import { app as appFigma } from "./figma/index.js";
import { app as appYoutubePremium } from "./youtube-premium/index.js";
import { app as appClaudePro } from "./claude-pro/index.js";
import { app as appDiscordNitro } from "./discord-nitro/index.js";
import { app as appNotion } from "./notion/index.js";
import { app as appDisneyPlus } from "./disney-plus/index.js";
import { app as appAdobeCreativeCloud } from "./adobe-creative-cloud/index.js";
import { app as appGoogleOne } from "./google-one/index.js";
import { app as appCapcut } from "./capcut/index.js";

export const apps: readonly App[] = [
  appXboxGamePass,
  appChatgptPlus,
  appSpotify,
  appCanvaPro,
  appNordvpn,
  appCourseraPlus,
  appMicrosoft365,
  appNetflix,
  appFigma,
  appYoutubePremium,
  appClaudePro,
  appDiscordNitro,
  appNotion,
  appDisneyPlus,
  appAdobeCreativeCloud,
  appGoogleOne,
  appCapcut,
];
