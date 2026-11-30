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
import { app as appNovaAi } from "./nova-ai/index.js";
import { app as appPromptlyAi } from "./promptly-ai/index.js";
import { app as appEchoMind } from "./echo-mind/index.js";
import { app as appSageflowAi } from "./sageflow-ai/index.js";
import { app as appPixelpilotAi } from "./pixelpilot-ai/index.js";
import { app as appCodenestAi } from "./codenest-ai/index.js";
import { app as appVoicecraftAi } from "./voicecraft-ai/index.js";
import { app as appDatamuseAi } from "./datamuse-ai/index.js";
import { app as appStreamora } from "./streamora/index.js";
import { app as appCineorbit } from "./cineorbit/index.js";
import { app as appStoryboxPlus } from "./storybox-plus/index.js";
import { app as appKiddoPlay } from "./kiddo-play/index.js";
import { app as appDocuwave } from "./docuwave/index.js";
import { app as appDramaCloud } from "./drama-cloud/index.js";
import { app as appPopcornClub } from "./popcorn-club/index.js";
import { app as appBeatbloom } from "./beatbloom/index.js";
import { app as appSoundnest } from "./soundnest/index.js";
import { app as appTempoPlus } from "./tempo-plus/index.js";
import { app as appAudiowave } from "./audiowave/index.js";
import { app as appTracktide } from "./tracktide/index.js";
import { app as appLyricloom } from "./lyricloom/index.js";
import { app as appSonicroom } from "./sonicroom/index.js";
import { app as appPixelmint } from "./pixelmint/index.js";
import { app as appIconforge } from "./iconforge/index.js";
import { app as appMotioncanvas } from "./motioncanvas/index.js";
import { app as appTypefoundry } from "./typefoundry/index.js";
import { app as appRenderly } from "./renderly/index.js";
import { app as appTaskbloom } from "./taskbloom/index.js";
import { app as appFocusdesk } from "./focusdesk/index.js";
import { app as appMailpilot } from "./mailpilot/index.js";
import { app as appDocuflow } from "./docuflow/index.js";
import { app as appSyncnote } from "./syncnote/index.js";
import { app as appProjectgrid } from "./projectgrid/index.js";
import { app as appGamevault } from "./gamevault/index.js";
import { app as appCloudarcade } from "./cloudarcade/index.js";
import { app as appPixelquest } from "./pixelquest/index.js";
import { app as appPlayforge } from "./playforge/index.js";
import { app as appLootlane } from "./lootlane/index.js";
import { app as appPartyplay } from "./partyplay/index.js";
import { app as appRetroverse } from "./retroverse/index.js";
import { app as appSkillspring } from "./skillspring/index.js";
import { app as appLearnloop } from "./learnloop/index.js";
import { app as appLanguagekit } from "./languagekit/index.js";
import { app as appCodegarden } from "./codegarden/index.js";
import { app as appMathmosaic } from "./mathmosaic/index.js";
import { app as appReadtrail } from "./readtrail/index.js";
import { app as appSafewave } from "./safewave/index.js";
import { app as appVaultkey } from "./vaultkey/index.js";
import { app as appShieldnet } from "./shieldnet/index.js";
import { app as appPrivacysphere } from "./privacysphere/index.js";
import { app as appLockpath } from "./lockpath/index.js";
import { app as appNetguardian } from "./netguardian/index.js";
import { app as appPasskeep } from "./passkeep/index.js";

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
  appNovaAi,
  appPromptlyAi,
  appEchoMind,
  appSageflowAi,
  appPixelpilotAi,
  appCodenestAi,
  appVoicecraftAi,
  appDatamuseAi,
  appStreamora,
  appCineorbit,
  appStoryboxPlus,
  appKiddoPlay,
  appDocuwave,
  appDramaCloud,
  appPopcornClub,
  appBeatbloom,
  appSoundnest,
  appTempoPlus,
  appAudiowave,
  appTracktide,
  appLyricloom,
  appSonicroom,
  appPixelmint,
  appIconforge,
  appMotioncanvas,
  appTypefoundry,
  appRenderly,
  appTaskbloom,
  appFocusdesk,
  appMailpilot,
  appDocuflow,
  appSyncnote,
  appProjectgrid,
  appGamevault,
  appCloudarcade,
  appPixelquest,
  appPlayforge,
  appLootlane,
  appPartyplay,
  appRetroverse,
  appSkillspring,
  appLearnloop,
  appLanguagekit,
  appCodegarden,
  appMathmosaic,
  appReadtrail,
  appSafewave,
  appVaultkey,
  appShieldnet,
  appPrivacysphere,
  appLockpath,
  appNetguardian,
  appPasskeep,
];
