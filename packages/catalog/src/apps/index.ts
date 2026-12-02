import type { App } from "../shared/types.js";
import { app as appAdobe } from "./adobe-creative-cloud/index.js";
import { app as appBeatbloom } from "./beatbloom/index.js";
import { app as appCanva } from "./canva-pro/index.js";
import { app as appCapcut } from "./capcut/index.js";
import { app as appChatgpt } from "./chatgpt-plus/index.js";
import { app as appCineorbit } from "./cineorbit/index.js";
import { app as appClaude } from "./claude-pro/index.js";
import { app as appCodegarden } from "./codegarden/index.js";
import { app as appCodenestAi } from "./codenest-ai/index.js";
import { app as appCoursera } from "./coursera-plus/index.js";
import { app as appCodexAstraApi } from "./datamuse-ai/index.js";
import { app as appDisneyPlus } from "./disney-plus/index.js";
import { app as appDocuflow } from "./docuflow/index.js";
import { app as appDocuwave } from "./docuwave/index.js";
import { app as appDramaCloud } from "./drama-cloud/index.js";
import { app as appEchoMind } from "./echo-mind/index.js";
import { app as appFigma } from "./figma/index.js";
import { app as appFocusdesk } from "./focusdesk/index.js";
import { app as appGoogleOne } from "./google-one/index.js";
import { app as appIconforge } from "./iconforge/index.js";
import { app as appLanguagekit } from "./languagekit/index.js";
import { app as appLearnloop } from "./learnloop/index.js";
import { app as appLockpath } from "./lockpath/index.js";
import { app as appLyricloom } from "./lyricloom/index.js";
import { app as appMailpilot } from "./mailpilot/index.js";
import { app as appMathmosaic } from "./mathmosaic/index.js";
import { app as appMicrosoft365 } from "./microsoft-365/index.js";
import { app as appProton } from "./netguardian/index.js";
import { app as appNetflix } from "./netflix/index.js";
import { app as appNordvpn } from "./nordvpn/index.js";
import { app as appNotion } from "./notion/index.js";
import { app as appNovaAi } from "./nova-ai/index.js";
import { app as appPasskeep } from "./passkeep/index.js";
import { app as appPixelpilotAi } from "./pixelpilot-ai/index.js";
import { app as appPopcornClub } from "./popcorn-club/index.js";
import { app as appProjectgrid } from "./projectgrid/index.js";
import { app as appPromptlyAi } from "./promptly-ai/index.js";
import { app as appReadtrail } from "./readtrail/index.js";
import { app as appRenderly } from "./renderly/index.js";
import { app as appSafewave } from "./safewave/index.js";
import { app as appAnthropicApi } from "./sageflow-ai/index.js";
import { app as appShieldnet } from "./shieldnet/index.js";
import { app as appSkillspring } from "./skillspring/index.js";
import { app as appSonicroom } from "./sonicroom/index.js";
import { app as appSoundnest } from "./soundnest/index.js";
import { app as appSpotify } from "./spotify/index.js";
import { app as appStoryboxPlus } from "./storybox-plus/index.js";
import { app as appStreamora } from "./streamora/index.js";
import { app as appSyncnote } from "./syncnote/index.js";
import { app as appTaskbloom } from "./taskbloom/index.js";
import { app as appTempoPlus } from "./tempo-plus/index.js";
import { app as appTracktide } from "./tracktide/index.js";
import { app as appTypefoundry } from "./typefoundry/index.js";
import { app as appVaultkey } from "./vaultkey/index.js";
import { app as appVoicecraftAi } from "./voicecraft-ai/index.js";
import { app as appYoutube } from "./youtube-premium/index.js";

/**
 * Canonical app registry (56 deduplicated apps).
 * Legacy sibling folders (kiddo-play, audiowave, pixelmint, motioncanvas, privacysphere)
 * remain on disk for subpath import compatibility, while their plans are consolidated
 * under YouTube, Adobe, and Proton with alias resolution via `getApp()`.
 */
export const apps: readonly App[] = [
  appCodexAstraApi,
  appChatgpt,
  appSpotify,
  appCanva,
  appNordvpn,
  appCoursera,
  appMicrosoft365,
  appNetflix,
  appFigma,
  appYoutube,
  appClaude,
  appNotion,
  appDisneyPlus,
  appAdobe,
  appGoogleOne,
  appCapcut,
  appNovaAi,
  appPromptlyAi,
  appEchoMind,
  appAnthropicApi,
  appPixelpilotAi,
  appCodenestAi,
  appVoicecraftAi,
  appStreamora,
  appCineorbit,
  appStoryboxPlus,
  appDocuwave,
  appDramaCloud,
  appPopcornClub,
  appBeatbloom,
  appSoundnest,
  appTempoPlus,
  appTracktide,
  appLyricloom,
  appSonicroom,
  appIconforge,
  appTypefoundry,
  appRenderly,
  appTaskbloom,
  appFocusdesk,
  appMailpilot,
  appDocuflow,
  appSyncnote,
  appProjectgrid,
  appSkillspring,
  appLearnloop,
  appLanguagekit,
  appCodegarden,
  appMathmosaic,
  appReadtrail,
  appSafewave,
  appVaultkey,
  appShieldnet,
  appLockpath,
  appProton,
  appPasskeep,
];
