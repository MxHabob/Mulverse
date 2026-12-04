import type { AppInfo } from "../shared/types.js";
import { categories } from "./categories.js";
import { appInfo as appChatgptInfo } from "../apps/chatgpt-plus/app.js";
import { logoSvg as appChatgptLogo } from "../apps/chatgpt-plus/assets/logo.js";
import { appInfo as appApiGptInfo } from "../apps/datamuse-ai/app.js";
import { logoSvg as appApiGptLogo } from "../apps/datamuse-ai/assets/logo.js";
import { appInfo as appClaudeInfo } from "../apps/claude-pro/app.js";
import { logoSvg as appClaudeLogo } from "../apps/claude-pro/assets/logo.js";
import { appInfo as appGeminiInfo } from "../apps/nova-ai/app.js";
import { logoSvg as appGeminiLogo } from "../apps/nova-ai/assets/logo.js";
import { appInfo as appElevenlabsInfo } from "../apps/voicecraft-ai/app.js";
import { logoSvg as appElevenlabsLogo } from "../apps/voicecraft-ai/assets/logo.js";
import { appInfo as appGrokInfo } from "../apps/grok/app.js";
import { logoSvg as appGrokLogo } from "../apps/grok/assets/logo.js";
import { appInfo as appVeo3Info } from "../apps/veo3/app.js";
import { logoSvg as appVeo3Logo } from "../apps/veo3/assets/logo.js";
import { appInfo as appDeepseekApiInfo } from "../apps/deepseek-api/app.js";
import { logoSvg as appDeepseekApiLogo } from "../apps/deepseek-api/assets/logo.js";
import { appInfo as appQwenApiInfo } from "../apps/qwen-api/app.js";
import { logoSvg as appQwenApiLogo } from "../apps/qwen-api/assets/logo.js";
import { appInfo as appAdobeInfo } from "../apps/adobe-creative-cloud/app.js";
import { logoSvg as appAdobeLogo } from "../apps/adobe-creative-cloud/assets/logo.js";
import { appInfo as appCapcutInfo } from "../apps/capcut/app.js";
import { logoSvg as appCapcutLogo } from "../apps/capcut/assets/logo.js";
import { appInfo as appYoutubeInfo } from "../apps/youtube-premium/app.js";
import { logoSvg as appYoutubeLogo } from "../apps/youtube-premium/assets/logo.js";
import { appInfo as appSpotifyInfo } from "../apps/spotify/app.js";
import { logoSvg as appSpotifyLogo } from "../apps/spotify/assets/logo.js";
import { appInfo as appNetflixInfo } from "../apps/netflix/app.js";
import { logoSvg as appNetflixLogo } from "../apps/netflix/assets/logo.js";
import { appInfo as appCanvaInfo } from "../apps/canva-pro/app.js";
import { logoSvg as appCanvaLogo } from "../apps/canva-pro/assets/logo.js";
import { appInfo as appNotionInfo } from "../apps/notion/app.js";
import { logoSvg as appNotionLogo } from "../apps/notion/assets/logo.js";
import { appInfo as appCursorInfo } from "../apps/cursor/app.js";
import { logoSvg as appCursorLogo } from "../apps/cursor/assets/logo.js";
import { appInfo as appFigmaInfo } from "../apps/figma/app.js";
import { logoSvg as appFigmaLogo } from "../apps/figma/assets/logo.js";
import { appInfo as appNordvpnInfo } from "../apps/nordvpn/app.js";
import { logoSvg as appNordvpnLogo } from "../apps/nordvpn/assets/logo.js";
import { appInfo as appMicrosoft365Info } from "../apps/microsoft-365/app.js";
import { logoSvg as appMicrosoft365Logo } from "../apps/microsoft-365/assets/logo.js";
import { appInfo as appPerplexityInfo } from "../apps/promptly-ai/app.js";
import { logoSvg as appPerplexityLogo } from "../apps/promptly-ai/assets/logo.js";
import { appInfo as appKimiInfo } from "../apps/kimi/app.js";
import { logoSvg as appKimiLogo } from "../apps/kimi/assets/logo.js";
import { appInfo as appManusInfo } from "../apps/manus/app.js";
import { logoSvg as appManusLogo } from "../apps/manus/assets/logo.js";
import { appInfo as appGensparkInfo } from "../apps/genspark/app.js";
import { logoSvg as appGensparkLogo } from "../apps/genspark/assets/logo.js";
import { appInfo as appLovableInfo } from "../apps/lovable/app.js";
import { logoSvg as appLovableLogo } from "../apps/lovable/assets/logo.js";
import { appInfo as appRunwayInfo } from "../apps/runway/app.js";
import { logoSvg as appRunwayLogo } from "../apps/runway/assets/logo.js";
import { appInfo as appHeygenInfo } from "../apps/heygen/app.js";
import { logoSvg as appHeygenLogo } from "../apps/heygen/assets/logo.js";
import { appInfo as appKlingInfo } from "../apps/kling/app.js";
import { logoSvg as appKlingLogo } from "../apps/kling/assets/logo.js";
import { appInfo as appMinimaxInfo } from "../apps/minimax/app.js";
import { logoSvg as appMinimaxLogo } from "../apps/minimax/assets/logo.js";
import { appInfo as appHiggsfieldInfo } from "../apps/higgsfield/app.js";
import { logoSvg as appHiggsfieldLogo } from "../apps/higgsfield/assets/logo.js";
import { appInfo as appWisprFlowInfo } from "../apps/wispr-flow/app.js";
import { logoSvg as appWisprFlowLogo } from "../apps/wispr-flow/assets/logo.js";
import { appInfo as appMuseAiInfo } from "../apps/muse-ai/app.js";
import { logoSvg as appMuseAiLogo } from "../apps/muse-ai/assets/logo.js";
import { appInfo as appAutodeskInfo } from "../apps/autodesk/app.js";
import { logoSvg as appAutodeskLogo } from "../apps/autodesk/assets/logo.js";
import { appInfo as appFreepikInfo } from "../apps/freepik/app.js";
import { logoSvg as appFreepikLogo } from "../apps/freepik/assets/logo.js";
import { appInfo as appDreaminaInfo } from "../apps/dreamina/app.js";
import { logoSvg as appDreaminaLogo } from "../apps/dreamina/assets/logo.js";
import { appInfo as appOpenartInfo } from "../apps/openart/app.js";
import { logoSvg as appOpenartLogo } from "../apps/openart/assets/logo.js";
import { appInfo as appMeituInfo } from "../apps/meitu/app.js";
import { logoSvg as appMeituLogo } from "../apps/meitu/assets/logo.js";
import { appInfo as appWinkInfo } from "../apps/wink/app.js";
import { logoSvg as appWinkLogo } from "../apps/wink/assets/logo.js";
import { appInfo as appXingtuInfo } from "../apps/xingtu/app.js";
import { logoSvg as appXingtuLogo } from "../apps/xingtu/assets/logo.js";
import { appInfo as appCrunchyrollInfo } from "../apps/storybox-plus/app.js";
import { logoSvg as appCrunchyrollLogo } from "../apps/storybox-plus/assets/logo.js";
import { appInfo as appAppleInfo } from "../apps/popcorn-club/app.js";
import { logoSvg as appAppleLogo } from "../apps/popcorn-club/assets/logo.js";
import { appInfo as appDiscordInfo } from "../apps/discord/app.js";
import { logoSvg as appDiscordLogo } from "../apps/discord/assets/logo.js";
import { appInfo as appTiktokInfo } from "../apps/tiktok/app.js";
import { logoSvg as appTiktokLogo } from "../apps/tiktok/assets/logo.js";
import { appInfo as appFacebookInfo } from "../apps/facebook/app.js";
import { logoSvg as appFacebookLogo } from "../apps/facebook/assets/logo.js";
import { appInfo as appSunoInfo } from "../apps/suno/app.js";
import { logoSvg as appSunoLogo } from "../apps/suno/assets/logo.js";
import { appInfo as appWindowsInfo } from "../apps/windows/app.js";
import { logoSvg as appWindowsLogo } from "../apps/windows/assets/logo.js";
import { appInfo as appIcloudInfo } from "../apps/icloud/app.js";
import { logoSvg as appIcloudLogo } from "../apps/icloud/assets/logo.js";
import { appInfo as appGmailInfo } from "../apps/gmail/app.js";
import { logoSvg as appGmailLogo } from "../apps/gmail/assets/logo.js";
import { appInfo as appOutlookInfo } from "../apps/outlook/app.js";
import { logoSvg as appOutlookLogo } from "../apps/outlook/assets/logo.js";
import { appInfo as appTelegramInfo } from "../apps/telegram/app.js";
import { logoSvg as appTelegramLogo } from "../apps/telegram/assets/logo.js";
import { appInfo as appZoomInfo } from "../apps/zoom/app.js";
import { logoSvg as appZoomLogo } from "../apps/zoom/assets/logo.js";
import { appInfo as appLinkedinInfo } from "../apps/linkedin/app.js";
import { logoSvg as appLinkedinLogo } from "../apps/linkedin/assets/logo.js";
import { appInfo as appGammaInfo } from "../apps/gamma/app.js";
import { logoSvg as appGammaLogo } from "../apps/gamma/assets/logo.js";
import { appInfo as appN8nInfo } from "../apps/n8n/app.js";
import { logoSvg as appN8nLogo } from "../apps/n8n/assets/logo.js";
import { appInfo as appReplitInfo } from "../apps/replit/app.js";
import { logoSvg as appReplitLogo } from "../apps/replit/assets/logo.js";
import { appInfo as appRailwayInfo } from "../apps/railway/app.js";
import { logoSvg as appRailwayLogo } from "../apps/railway/assets/logo.js";
import { appInfo as appDuolingoInfo } from "../apps/codegarden/app.js";
import { logoSvg as appDuolingoLogo } from "../apps/codegarden/assets/logo.js";
import { appInfo as appQuizletInfo } from "../apps/quizlet/app.js";
import { logoSvg as appQuizletLogo } from "../apps/quizlet/assets/logo.js";
import { appInfo as appScribdInfo } from "../apps/scribd/app.js";
import { logoSvg as appScribdLogo } from "../apps/scribd/assets/logo.js";
import { appInfo as appExpressvpnInfo } from "../apps/vaultkey/app.js";
import { logoSvg as appExpressvpnLogo } from "../apps/vaultkey/assets/logo.js";
import { appInfo as appSurfsharkInfo } from "../apps/surfshark/app.js";
import { logoSvg as appSurfsharkLogo } from "../apps/surfshark/assets/logo.js";
import { appInfo as appProtonInfo } from "../apps/netguardian/app.js";
import { logoSvg as appProtonLogo } from "../apps/netguardian/assets/logo.js";
import { appInfo as appHmaVpnInfo } from "../apps/hma-vpn/app.js";
import { logoSvg as appHmaVpnLogo } from "../apps/hma-vpn/assets/logo.js";
import { appInfo as appGpmLoginInfo } from "../apps/gpm-login/app.js";
import { logoSvg as appGpmLoginLogo } from "../apps/gpm-login/assets/logo.js";

export type BrandAsset = AppInfo & {
  logoSvg: string;
};

/**
 * Lightweight brand & verified SVG logo registry (64 curated brands).
 * Intentionally excludes static subscription plans so live API catalogs
 * can reuse logos, brand colors, aliases, and categories with minimal overhead.
 */
export const brandAssets: readonly BrandAsset[] = [
  { ...appChatgptInfo, logoSvg: appChatgptLogo },
  { ...appApiGptInfo, logoSvg: appApiGptLogo },
  { ...appClaudeInfo, logoSvg: appClaudeLogo },
  { ...appGeminiInfo, logoSvg: appGeminiLogo },
  { ...appElevenlabsInfo, logoSvg: appElevenlabsLogo },
  { ...appGrokInfo, logoSvg: appGrokLogo },
  { ...appVeo3Info, logoSvg: appVeo3Logo },
  { ...appDeepseekApiInfo, logoSvg: appDeepseekApiLogo },
  { ...appQwenApiInfo, logoSvg: appQwenApiLogo },
  { ...appAdobeInfo, logoSvg: appAdobeLogo },
  { ...appCapcutInfo, logoSvg: appCapcutLogo },
  { ...appYoutubeInfo, logoSvg: appYoutubeLogo },
  { ...appSpotifyInfo, logoSvg: appSpotifyLogo },
  { ...appNetflixInfo, logoSvg: appNetflixLogo },
  { ...appCanvaInfo, logoSvg: appCanvaLogo },
  { ...appNotionInfo, logoSvg: appNotionLogo },
  { ...appCursorInfo, logoSvg: appCursorLogo },
  { ...appFigmaInfo, logoSvg: appFigmaLogo },
  { ...appNordvpnInfo, logoSvg: appNordvpnLogo },
  { ...appMicrosoft365Info, logoSvg: appMicrosoft365Logo },
  { ...appPerplexityInfo, logoSvg: appPerplexityLogo },
  { ...appKimiInfo, logoSvg: appKimiLogo },
  { ...appManusInfo, logoSvg: appManusLogo },
  { ...appGensparkInfo, logoSvg: appGensparkLogo },
  { ...appLovableInfo, logoSvg: appLovableLogo },
  { ...appRunwayInfo, logoSvg: appRunwayLogo },
  { ...appHeygenInfo, logoSvg: appHeygenLogo },
  { ...appKlingInfo, logoSvg: appKlingLogo },
  { ...appMinimaxInfo, logoSvg: appMinimaxLogo },
  { ...appHiggsfieldInfo, logoSvg: appHiggsfieldLogo },
  { ...appWisprFlowInfo, logoSvg: appWisprFlowLogo },
  { ...appMuseAiInfo, logoSvg: appMuseAiLogo },
  { ...appAutodeskInfo, logoSvg: appAutodeskLogo },
  { ...appFreepikInfo, logoSvg: appFreepikLogo },
  { ...appDreaminaInfo, logoSvg: appDreaminaLogo },
  { ...appOpenartInfo, logoSvg: appOpenartLogo },
  { ...appMeituInfo, logoSvg: appMeituLogo },
  { ...appWinkInfo, logoSvg: appWinkLogo },
  { ...appXingtuInfo, logoSvg: appXingtuLogo },
  { ...appCrunchyrollInfo, logoSvg: appCrunchyrollLogo },
  { ...appAppleInfo, logoSvg: appAppleLogo },
  { ...appDiscordInfo, logoSvg: appDiscordLogo },
  { ...appTiktokInfo, logoSvg: appTiktokLogo },
  { ...appFacebookInfo, logoSvg: appFacebookLogo },
  { ...appSunoInfo, logoSvg: appSunoLogo },
  { ...appWindowsInfo, logoSvg: appWindowsLogo },
  { ...appIcloudInfo, logoSvg: appIcloudLogo },
  { ...appGmailInfo, logoSvg: appGmailLogo },
  { ...appOutlookInfo, logoSvg: appOutlookLogo },
  { ...appTelegramInfo, logoSvg: appTelegramLogo },
  { ...appZoomInfo, logoSvg: appZoomLogo },
  { ...appLinkedinInfo, logoSvg: appLinkedinLogo },
  { ...appGammaInfo, logoSvg: appGammaLogo },
  { ...appN8nInfo, logoSvg: appN8nLogo },
  { ...appReplitInfo, logoSvg: appReplitLogo },
  { ...appRailwayInfo, logoSvg: appRailwayLogo },
  { ...appDuolingoInfo, logoSvg: appDuolingoLogo },
  { ...appQuizletInfo, logoSvg: appQuizletLogo },
  { ...appScribdInfo, logoSvg: appScribdLogo },
  { ...appExpressvpnInfo, logoSvg: appExpressvpnLogo },
  { ...appSurfsharkInfo, logoSvg: appSurfsharkLogo },
  { ...appProtonInfo, logoSvg: appProtonLogo },
  { ...appHmaVpnInfo, logoSvg: appHmaVpnLogo },
  { ...appGpmLoginInfo, logoSvg: appGpmLoginLogo },
];

export { categories as brandCategories };

function normalizeBrandKey(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/\p{M}/gu, "")
    .replace(/[أإآ]/g, "ا")
    .toLocaleLowerCase("ar")
    .trim();
}

const exactKeyMap = new Map<string, BrandAsset>();
for (const brand of brandAssets) {
  exactKeyMap.set(normalizeBrandKey(brand.slug), brand);
  exactKeyMap.set(normalizeBrandKey(brand.id), brand);
  for (const alias of brand.aliases ?? []) {
    exactKeyMap.set(normalizeBrandKey(alias), brand);
  }
  const names =
    typeof brand.name === "string" ? [brand.name] : Object.values(brand.name);
  for (const n of names) {
    if (n) exactKeyMap.set(normalizeBrandKey(n), brand);
  }
}

/**
 * Matches a supplier product name, slug, or alias to a verified local BrandAsset.
 * Checks exact slug/id/alias/name matches first, then falls back to keyword containment.
 */
export function findBrandAsset(
  query: string | undefined,
  preferredSlug?: string,
): BrandAsset | undefined {
  if (preferredSlug) {
    const bySlug = exactKeyMap.get(normalizeBrandKey(preferredSlug));
    if (bySlug) return bySlug;
  }
  if (!query) return undefined;
  const normalized = normalizeBrandKey(query);
  if (!normalized) return undefined;

  const exact = exactKeyMap.get(normalized);
  if (exact) return exact;

  for (const brand of brandAssets) {
    const candidates = [
      brand.slug,
      ...(brand.aliases ?? []),
      ...(typeof brand.name === "string"
        ? [brand.name]
        : Object.values(brand.name).filter((v): v is string => Boolean(v))),
    ];
    for (const candidate of candidates) {
      const key = normalizeBrandKey(candidate);
      if (key.length >= 3 && normalized.includes(key)) {
        return brand;
      }
    }
  }
  return undefined;
}
