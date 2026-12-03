import type { App } from "../shared/types.js";
import { app as appChatgpt } from "./chatgpt-plus/index.js";
import { app as appApiGpt } from "./datamuse-ai/index.js";
import { app as appClaude } from "./claude-pro/index.js";
import { app as appGemini } from "./nova-ai/index.js";
import { app as appElevenlabs } from "./voicecraft-ai/index.js";
import { app as appGrok } from "./grok/index.js";
import { app as appVeo3 } from "./veo3/index.js";
import { app as appDeepseekApi } from "./deepseek-api/index.js";
import { app as appQwenApi } from "./qwen-api/index.js";
import { app as appAdobe } from "./adobe-creative-cloud/index.js";
import { app as appCapcut } from "./capcut/index.js";
import { app as appYoutube } from "./youtube-premium/index.js";
import { app as appSpotify } from "./spotify/index.js";
import { app as appNetflix } from "./netflix/index.js";
import { app as appCanva } from "./canva-pro/index.js";
import { app as appNotion } from "./notion/index.js";
import { app as appCursor } from "./cursor/index.js";
import { app as appFigma } from "./figma/index.js";
import { app as appNordvpn } from "./nordvpn/index.js";
import { app as appMicrosoft365 } from "./microsoft-365/index.js";
import { app as appPerplexity } from "./promptly-ai/index.js";
import { app as appKimi } from "./kimi/index.js";
import { app as appManus } from "./manus/index.js";
import { app as appGenspark } from "./genspark/index.js";
import { app as appLovable } from "./lovable/index.js";
import { app as appRunway } from "./runway/index.js";
import { app as appHeygen } from "./heygen/index.js";
import { app as appKling } from "./kling/index.js";
import { app as appMinimax } from "./minimax/index.js";
import { app as appHiggsfield } from "./higgsfield/index.js";
import { app as appWisprFlow } from "./wispr-flow/index.js";
import { app as appMuseAi } from "./muse-ai/index.js";
import { app as appAutodesk } from "./autodesk/index.js";
import { app as appFreepik } from "./freepik/index.js";
import { app as appDreamina } from "./dreamina/index.js";
import { app as appOpenart } from "./openart/index.js";
import { app as appMeitu } from "./meitu/index.js";
import { app as appWink } from "./wink/index.js";
import { app as appXingtu } from "./xingtu/index.js";
import { app as appCrunchyroll } from "./storybox-plus/index.js";
import { app as appApple } from "./popcorn-club/index.js";
import { app as appDiscord } from "./discord/index.js";
import { app as appTiktok } from "./tiktok/index.js";
import { app as appFacebook } from "./facebook/index.js";
import { app as appSuno } from "./suno/index.js";
import { app as appWindows } from "./windows/index.js";
import { app as appIcloud } from "./icloud/index.js";
import { app as appGmail } from "./gmail/index.js";
import { app as appOutlook } from "./outlook/index.js";
import { app as appTelegram } from "./telegram/index.js";
import { app as appZoom } from "./zoom/index.js";
import { app as appLinkedin } from "./linkedin/index.js";
import { app as appGamma } from "./gamma/index.js";
import { app as appN8n } from "./n8n/index.js";
import { app as appReplit } from "./replit/index.js";
import { app as appRailway } from "./railway/index.js";
import { app as appDuolingo } from "./codegarden/index.js";
import { app as appQuizlet } from "./quizlet/index.js";
import { app as appScribd } from "./scribd/index.js";
import { app as appExpressvpn } from "./vaultkey/index.js";
import { app as appSurfshark } from "./surfshark/index.js";
import { app as appProton } from "./netguardian/index.js";
import { app as appHmaVpn } from "./hma-vpn/index.js";
import { app as appGpmLogin } from "./gpm-login/index.js";

/**
 * Canonical Mulverse Store commercial catalog (64 verified products from the HitMeow reference roster).
 * Legacy non-catalog folders remain untouched on disk where needed (e.g. jaib wallet logo),
 * while only active commercial catalog products are exported here.
 */
export const apps: readonly App[] = [
  appChatgpt,
  appApiGpt,
  appClaude,
  appGemini,
  appElevenlabs,
  appGrok,
  appVeo3,
  appDeepseekApi,
  appQwenApi,
  appAdobe,
  appCapcut,
  appYoutube,
  appSpotify,
  appNetflix,
  appCanva,
  appNotion,
  appCursor,
  appFigma,
  appNordvpn,
  appMicrosoft365,
  appPerplexity,
  appKimi,
  appManus,
  appGenspark,
  appLovable,
  appRunway,
  appHeygen,
  appKling,
  appMinimax,
  appHiggsfield,
  appWisprFlow,
  appMuseAi,
  appAutodesk,
  appFreepik,
  appDreamina,
  appOpenart,
  appMeitu,
  appWink,
  appXingtu,
  appCrunchyroll,
  appApple,
  appDiscord,
  appTiktok,
  appFacebook,
  appSuno,
  appWindows,
  appIcloud,
  appGmail,
  appOutlook,
  appTelegram,
  appZoom,
  appLinkedin,
  appGamma,
  appN8n,
  appReplit,
  appRailway,
  appDuolingo,
  appQuizlet,
  appScribd,
  appExpressvpn,
  appSurfshark,
  appProton,
  appHmaVpn,
  appGpmLogin,
];
