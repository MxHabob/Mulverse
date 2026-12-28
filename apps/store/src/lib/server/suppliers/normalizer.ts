import { brandAssets } from "@mulverse/catalog/brands";
import type {
  ActivationMode,
  BulkDiscountTier,
  DurationUnit,
  LocalOfferCategory,
  LocalWarrantyKind,
  SanitizedOfferView,
  SupplierOfferRecord,
} from "./types.js";
import { matchRegisteredProduct } from "./brand-match.js";

const BRAND_BY_SLUG = new Map(brandAssets.map((b) => [b.slug, b]));

// Insert a Unicode Right-to-Left Mark (U+200F) after the em-dash so leading
// digits in Arabic durations ("3 سنوات", "3 أشهر", "30 يومًا") stay bound to
// the Arabic text instead of attaching to a preceding Latin brand name.
const RTL_TITLE_JOINER = " — \u200F";

function joinArabicTitleParts(
  parts: readonly (string | null | undefined)[],
): string {
  return parts.filter(Boolean).join(RTL_TITLE_JOINER);
}

// Strictly excluded synthetic tests, API sandbox items, adult content, and non-product guides
const EXCLUDED_PATTERNS: Array<{ rx: RegExp; reason: string }> = [
  { rx: /\b(?:ventebot|sales)\s+api\s+test\b/i, reason: "synthetic_test_item" },
  { rx: /^api\s+test\s+product$/i, reason: "synthetic_test_item" },
  { rx: /^test$/i, reason: "synthetic_test_item" },
  { rx: /^flux\s*03\s*1m$/i, reason: "synthetic_test_item" },
  {
    rx: /phương pháp gỡ lỗi|huong dan go loi/i,
    reason: "troubleshooting_guide",
  },
  { rx: /\bonlyfans?\b|\bbidetfinder\b/i, reason: "policy_excluded_item" },
];

// False-positive API tokens that belong strictly inside their consumer brands
const FALSE_POSITIVE_API_GUARD: Array<{ slug: string; rx: RegExp }> = [
  { slug: "discord", rx: /\bdiscord\b.*\bnitro\b|\bnitro\b.*\btoken\b/i },
  {
    slug: "outlook",
    rx: /\b(?:hotmail|outlook)\b.*\b(?:imap|pop3|oauth2?|graph\s*api)\b/i,
  },
];

// Multi-brand combo detectors (evaluated on title `name` to avoid false-positive matches from long guides)
const COMBO_PATTERNS: Array<{
  rx: RegExp;
  brands: string[];
  targetSlug: string;
  categoryId: string;
  isApi?: boolean;
}> = [
  {
    rx: /^\s*cursor.*\bgrok\b/i,
    brands: ["cursor", "grok"],
    targetSlug: "cursor",
    categoryId: "ai",
  },
  {
    rx: /\bcursor\b.*\bgrok\b|\bgrok\b.*\bcursor\b/i,
    brands: ["grok", "cursor"],
    targetSlug: "grok",
    categoryId: "ai",
  },
  {
    rx: /\bchatgpt\b.*\bclaude\b.*\bdeepseek\b/i,
    brands: ["chatgpt", "claude", "deepseek-api"],
    targetSlug: "chatgpt",
    categoryId: "ai",
  },
  {
    rx: /\bchatgpt\b\s*[+&/]\s*\bclaude\b/i,
    brands: ["chatgpt", "claude"],
    targetSlug: "chatgpt",
    categoryId: "ai",
  },
  {
    rx: /\bdeepseek\b\s*[+&/]\s*\bkimi\b|\bkimi\b\s*[+&/]\s*\bdeepseek\b/i,
    brands: ["kimi-api", "deepseek-api"],
    targetSlug: "kimi-api",
    categoryId: "api",
    isApi: true,
  },
  {
    rx: /\bcapcut\b.*\bgmail\b.*\byoutube\b/i,
    brands: ["capcut", "gmail", "youtube"],
    targetSlug: "capcut",
    categoryId: "design",
  },
  {
    rx: /\bgemini\b.*\bgmail\b.*\byoutube\b/i,
    brands: ["gemini", "gmail", "youtube"],
    targetSlug: "gemini",
    categoryId: "ai",
  },
  {
    rx: /\bgemini\b\s*[+&]\s*\bveo\s*3\b/i,
    brands: ["gemini", "veo3"],
    targetSlug: "gemini",
    categoryId: "ai",
  },
];

// Cursor Pool / Extension account packages belong in consumer `cursor` under the `Cursor Pool` tab,
// while pure developer keys ("product is an API, not an account", Credits/day, API key) belong in `cursor-api`.
const CURSOR_POOL_RX =
  /\b(?:cursor\s*pool|optimized\s+cursor\s+pool|integrated\s+(?:via|through)\s+(?:the\s+)?extension|account\s+login\s+used\s+via\s+(?:supported\s+)?extension|requires\s+extension\s+installation)\b/i;

const CURSOR_PURE_API_RX =
  /\b(?:product\s+is\s+an\s+api,\s*not\s+an\s+account|base\s*url|endpoint|api\s*key|credits?\/day)\b/i;

// Temporary / promotional deal signals from suppliers
const TEMP_DEAL_RX =
  /\b(?:flash\s*sale|limited\s*time|special\s*offer|hot\s*deal|promo(?:tion)?|discount|black\s*friday|weekend\s*sale|bonus\s*\d+|1-month\s+offer|combo|khuyến\s*mãi|giảm\s*giá|ưu\s*đãi)\b|-\s*\$?\d+\$?\s*off|\b\d+\$\s*off\b|خصم\s*\d+|عرض\s*(?:خاص|مؤقت)/i;

// Strong developer API signal across title OR description
const STRONG_API_TITLE_RX =
  /\b(?:api|zapi|api\s*key|api\s*credit|api\s*balance|codex\s*(?:api|astra|token|credit|key)|(?:api|zapi|token|credit)\s+codex|claude\s*code|openrouter|resend)\b|\b\d+(?:\.\d+)?\s*[mkb]\s*tokens?\b/i;

const STRONG_API_DESC_RX =
  /\b(?:api\s*key|base\s*url|endpoint|api\s*credit|api\s*balance|api\s*distributor|all-in-one\s*api|api\s*provider|nhà\s*cung\s*cấp\s*api|openai[- ]compatible|anthropic[- ]compatible|bearer\s*token|api\s*gateway|pool\s*key|một\s*key\s*duy\s*nhất)\b/i;

// Ordered brand matchers (specific sub-brands before parent brands)
const BRAND_RULES: Array<{ slug: string; apiSlug?: string; rx: RegExp }> = [
  // Voice relays first (so Vibi.Pro / GenVoice.Pro ElevenLabs/MiniMax relays never mix into native ElevenLabs)
  {
    slug: "vibi-pro",
    rx: /\bvibi\.?pro\b|\bvibi\s*·\s*mã|\bminimax\b.*\bredeem\b|\bredeem\b.*\bminimax\b/i,
  },
  { slug: "genvoice-pro", rx: /\bgenvoice\.?pro\b/i },

  // Standalone APIs & OTP Verification (Codex API placed strictly before ChatGPT / API GPT, excluding SMS/OTP rentals)
  {
    slug: "codex-otp",
    rx: /\bcodex\b.*\b(?:otp|verify\s*phone)\b|\b(?:otp|sms)\b.*\bcodex\b|\b(?:rent\s+codex|codex\/gpt\s+otp)\b/i,
  },
  {
    slug: "codex-api",
    apiSlug: "codex-api",
    rx: /^(?!.*\b(?:otp|sms|phone\s*verif|thue\s*so|thuê\s*số|thue\s*mail|thuê\s*mail|xac\s*minh|xác\s*minh|rent\s+otp|rent\s+codex)\b).*(?:\b(?:codex\s*api|api\s*codex|zapi\s*codex|token\s*codex|credit\s*(?:api|zapi)?\s*codex|codex\s*astra|codex\s*(?:token|credit|key))\b)/i,
  },
  { slug: "langsmith", rx: /\b(?:langsmith|langchain)\b/i },
  {
    slug: "openrouter",
    apiSlug: "openrouter",
    rx: /^(?!.*\b(?:use\s+)?via\s+openrouter\b).*\bopenrouter\b/i,
  },
  { slug: "resend", apiSlug: "resend", rx: /\bresend\b/i },
  { slug: "deepseek-api", apiSlug: "deepseek-api", rx: /\bdeepseek\b/i },
  { slug: "qwen-api", apiSlug: "qwen-api", rx: /\bqwen\b/i },
  { slug: "mistral-api", apiSlug: "mistral-api", rx: /\bmistral\b/i },
  {
    slug: "together-api",
    apiSlug: "together-api",
    rx: /\btogether\s*(?:ai|api)\b/i,
  },

  // Pure developer Antigravity API guard (future keys without slot/family wording)
  {
    slug: "gemini-api",
    apiSlug: "gemini-api",
    rx: /^(?!.*\b(?:slot|fam(?:ily)?|ultra\s*x\d+|private|shared)\b).*\bantigravity\b.*\b(?:api\s*key|bearer\s*token|base\s*url|endpoint)\b/i,
  },
  // Google Antigravity placed before Gemini & Veo3 (excluding explicit "(NO Antigravity)" Veo3 offers)
  {
    slug: "antigravity",
    rx: /^(?!.*\bno\s+antigravity\b).*\bantigravity\b/i,
  },

  // Paired Subscription <-> API families
  {
    slug: "chatgpt",
    apiSlug: "api-gpt",
    rx: /\b(?:chatgpt|chat\s*gpt|openai|api\s*gpt|gpt\s*api|gpt[-\s]?(?:4|5|6|go|plus|pro))\b/i,
  },
  { slug: "claude", apiSlug: "anthropic-api", rx: /\b(?:claude|anthropic)\b/i },
  {
    slug: "gemini",
    apiSlug: "gemini-api",
    rx: /\bgemini\b|\bgoogle\s*ai\s*(?:pro|ultra|plus)\b/i,
  },
  { slug: "grok", apiSlug: "grok-api", rx: /\b(?:grok|supergrok|xai)\b/i },
  { slug: "cursor", apiSlug: "cursor-api", rx: /\bcursor\b/i },
  { slug: "kimi", apiSlug: "kimi-api", rx: /\b(?:kimi|moonshot)\b/i },
  { slug: "muse-ai", apiSlug: "muse-api", rx: /\bmuse(?:\s*ai|\s*api)?\b/i },
  { slug: "perplexity", apiSlug: "perplexity-api", rx: /\bperplexity\b/i },

  // Distinct sub-brands before parent brands (include common supplier spelling variants)
  { slug: "elevenreader", rx: /\beleven\s*reader\b/i },
  { slug: "elevenlabs", rx: /\beleven\s*labs?\b|\belevan\s*labs?\b/i },
  { slug: "github-copilot", rx: /\bgithub\s*copilot\b/i },
  { slug: "github-education", rx: /\bgithub\s*(?:education|student|pack)\b/i },
  { slug: "github", rx: /\bgithub\b/i },
  {
    slug: "microsoft-copilot",
    rx: /\b(?:microsoft\s*copilot|ms\s*copilot|copilot\s*(?:pro|premium))\b/i,
  },
  { slug: "hugging-face", rx: /\bhugging\s*face\b|\bhf\.co\b/i },
  { slug: "apple-music", rx: /\bapple\s*music\b/i },
  { slug: "youtube-music", rx: /\b(?:youtube\s*music|yt\s*music)\b/i },
  { slug: "youtube-kids", rx: /\b(?:youtube\s*kids|yt\s*kids)\b/i },
  { slug: "vidiq", rx: /\bvidiq\b/i },
  { slug: "google-one", rx: /\bgoogle\s*one\b/i },

  // Remaining AI & Creative
  { slug: "veo3", rx: /\bveo\s*[34]\b|\bultra\s*random\s*credit\b/i },
  { slug: "arize", rx: /\barize(?:\s*pro)?\b/i },
  { slug: "pangram", rx: /\bpangram(?:\s*(?:pro|professional))?\b/i },
  { slug: "ploy", rx: /\bploy\b/i },
  { slug: "manus", rx: /\bmanus\b/i },
  { slug: "genspark", rx: /\bgenspark\b/i },
  { slug: "lovable", rx: /\blovable\b/i },
  { slug: "runway", rx: /\brunway\b/i },
  { slug: "heygen", rx: /\bheygen\b/i },
  { slug: "kling", rx: /\bkling(?:\s*ai)?\b/i },
  { slug: "minimax", rx: /\bminimax\b/i },
  { slug: "higgsfield", rx: /\bhigg(?:s?field|max)?\b/i },
  { slug: "wispr-flow", rx: /\b(?:wispr|wisper|whisper)\s*flow\b/i },
  { slug: "granola", rx: /\bgranola\b/i },
  { slug: "leonardo-ai", rx: /\bleonardo(?:\s*ai)?\b/i },
  { slug: "speechify", rx: /\bspeechify\b/i },
  { slug: "seedance", rx: /\bseedance\b/i },
  { slug: "midjourney", rx: /\bmidjourney\b/i },
  { slug: "windsurf", rx: /\bwindsurf\b/i },
  { slug: "poe", rx: /\bpoe(?:\s+(?:ai|pro|subscription|plus))?\b/i },
  { slug: "quillbot", rx: /\bquillbot\b/i },
  { slug: "pixverse", rx: /\bpixverse\b/i },
  { slug: "krea", rx: /\bkrea\b/i },
  { slug: "akool", rx: /\bakool\b/i },
  { slug: "domoai", rx: /\bdomo(?:\s*ai)?\b/i },

  // Design (specific Adobe apps before Adobe Creative Cloud)
  { slug: "adobe-photoshop", rx: /\b(?:adobe\s*)?photoshop\b/i },
  { slug: "adobe-illustrator", rx: /\b(?:adobe\s*)?illustrator\b/i },
  {
    slug: "adobe",
    rx: /\b(?:adobe|premiere|after\s*effects|creative\s*cloud)\b/i,
  },
  { slug: "procreate", rx: /\bprocreate\b/i },
  { slug: "sketch", rx: /\bsketch\s*(?:app|pro|design|mac|subscription)?\b/i },
  { slug: "blender", rx: /\bblender\b/i },
  { slug: "supercut-pro", rx: /\bsupercut(?:\s*pro)?\b/i },
  { slug: "magic-patterns", rx: /\bmagic\s*patterns\b/i },
  { slug: "capcut", rx: /\bcap\s*cut\b/i },
  { slug: "canva", rx: /\b(?:canva|cavan)\b/i },
  { slug: "figma", rx: /\bfigma\b/i },
  { slug: "autodesk", rx: /\b(?:autodesk|autocad|revit|maya|3ds\s*max)\b/i },
  { slug: "freepik", rx: /\bfreepik\b/i },
  { slug: "dreamina", rx: /\bdreamina\b/i },
  { slug: "openart", rx: /\bopen\s*art\b/i },
  { slug: "meitu", rx: /\bmeitu\b/i },
  { slug: "wink", rx: /\bwink\b/i },
  { slug: "xingtu", rx: /\bxingtu\b/i },
  { slug: "framer", rx: /\bframer\b/i },
  { slug: "picsart", rx: /\bpicsart\b/i },
  { slug: "mobbin", rx: /\bmobbin\b/i },
  { slug: "miro", rx: /\bmiro\b/i },
  { slug: "alight-motion", rx: /\balight\s*motion\b/i },
  { slug: "photoroom", rx: /\bphotoroom\b/i },

  // Gaming
  { slug: "xbox", rx: /\b(?:xbox|game\s*pass)\b/i },
  { slug: "steam", rx: /\bsteam\b/i },
  {
    slug: "playstation",
    rx: /\b(?:playstation|ps\s*plus|psn\s*(?:plus|card|gift)?)\b/i,
  },
  { slug: "nintendo", rx: /\bnintendo(?:\s*switch|\s*online)?\b/i },
  { slug: "roblox", rx: /\b(?:roblox|robux)\b/i },
  { slug: "ea-play", rx: /\bea\s*(?:play|sports|app)\b/i },

  // Entertainment, Arabic Streaming & Music
  { slug: "prime-video", rx: /\b(?:prime\s*video|amazon\s*prime)\b/i },
  { slug: "shahid-vip", rx: /\bshahid\b|شاهد/i },
  { slug: "stc-tv", rx: /\bstc\s*tv\b|\bjawwy\s*tv\b/i },
  { slug: "osn-plus", rx: /\bosn\+?\b|\bosn\s*plus\b/i },
  { slug: "watch-it", rx: /\bwatch\s*it\b/i },
  { slug: "starzplay", rx: /\bstarz\s*play\b/i },
  { slug: "tod", rx: /\btod\s*(?:tv|bein|sports)?\b|\bbein\s*connect\b/i },
  { slug: "yango-play", rx: /\byango\s*play\b/i },
  { slug: "disney-plus", rx: /\bdisney\+?\b|\bdisney\s*plus\b/i },
  {
    slug: "max-hbo",
    rx: /\bhbo\s*max\b|\bmax\s*(?:streaming|subscription|ad-free|ultimate)\b/i,
  },
  {
    slug: "x-premium",
    rx: /\bx\s*premium\b|\btwitter\s*(?:blue|premium)\b|\b(?:stock|account)\s+x\b|\bx\s+account\b|tài\s+khoản\s+x\b/i,
  },
  { slug: "hulu", rx: /\bhulu\b/i },
  { slug: "paramount-plus", rx: /\bparamount\+?\b|\bparamount\s*plus\b/i },
  { slug: "peacock", rx: /\bpeacock\s*(?:tv|premium|plus)?\b/i },
  { slug: "amazon-music", rx: /\bamazon\s*music\b/i },
  { slug: "deezer", rx: /\bdeezer\b/i },
  { slug: "tidal", rx: /\btidal\b/i },
  { slug: "bandcamp", rx: /\bbandcamp\b/i },
  { slug: "soundcloud", rx: /\bsoundcloud\b/i },
  { slug: "locket", rx: /\blocket(?:\s*gold)?\b/i },
  { slug: "fpt-play", rx: /\bfpt\s*play\b/i },
  { slug: "iqiyi", rx: /\biqiyi\b/i },
  { slug: "vieon", rx: /\bvieon\b/i },
  { slug: "galaxy-play", rx: /\bgalaxy\s*play\b/i },
  { slug: "youtube", rx: /\b(?:youtube|ytb)\b/i },
  { slug: "netflix", rx: /\bnetflix\b/i },
  { slug: "crunchyroll", rx: /\bcrunchyroll\b/i },
  { slug: "apple", rx: /\bapple(?:\s*tv|\s*id|\s*one)?\b/i },
  { slug: "discord", rx: /\bdiscord\b/i },
  { slug: "tiktok", rx: /\btiktok\b/i },
  { slug: "facebook", rx: /\bfacebook\b/i },
  { slug: "spotify", rx: /\bspotify\b/i },
  { slug: "anghami", rx: /\banghami\b|أنغامي/i },
  { slug: "suno", rx: /\bsuno\b/i },

  // Learning
  { slug: "duolingo", rx: /\bduolingo\b/i },
  { slug: "quizlet", rx: /\bquizlet\b/i },
  { slug: "scribd", rx: /\bscribd\b/i },
  { slug: "coursera", rx: /\bcoursera\b/i },
  { slug: "udemy", rx: /\budemy\b/i },
  { slug: "edx", rx: /\bedx\b/i },
  { slug: "kahoot", rx: /\bkahoot\b/i },
  { slug: "wordwall", rx: /\bwordwall\b/i },
  { slug: "skillshare", rx: /\bskillshare\b/i },
  { slug: "waking-up", rx: /\bwaking\s*up\b/i },
  { slug: "abjjad", rx: /\babjjad\b|أبجد/i },
  { slug: "storytel", rx: /\bstorytel\b/i },
  { slug: "babbel", rx: /\bbabbel\b/i },
  { slug: "khan-academy", rx: /\bkhan\s*academy\b/i },
  { slug: "brilliant", rx: /\bbrilliant(?:\.org)?\b/i },

  // Productivity, Developer & Cloud
  { slug: "notion", rx: /\bnotion\b/i },
  {
    slug: "microsoft-365",
    rx: /\b(?:microsoft\s*365|office\s*365|ms\s*office|microsoft\s*office|ms\s*365)\b/i,
  },
  { slug: "windows", rx: /\bwindows\s*(?:10|11|pro|home|key|license)?\b/i },
  { slug: "icloud", rx: /\bicloud\b/i },
  { slug: "gmail", rx: /\bgmail\b|\bgoogle\s+account\b/i },
  { slug: "outlook", rx: /\b(?:outlook|hotmail)\b/i },
  { slug: "telegram", rx: /\btelegram\b/i },
  { slug: "zoom", rx: /\bzoom\b/i },
  { slug: "linkedin", rx: /\blinkedin\b/i },
  { slug: "gamma", rx: /\bgamma\b/i },
  { slug: "n8n", rx: /\bn8n\b/i },
  { slug: "replit", rx: /\breplit\b/i },
  { slug: "railway", rx: /\brailway\b/i },
  { slug: "hostinger", rx: /\bhostinger\b/i },
  { slug: "render", rx: /\brender\b/i },
  { slug: "posthog", rx: /\bposthog\b/i },
  { slug: "sentry", rx: /\bsentry\b/i },
  { slug: "intercom", rx: /\bintercom\b|\bfin\s*(?:ai|ia)\b/i },
  { slug: "customer-io", rx: /\bcustomer(?:\.|\s+)io\b/i },
  { slug: "vercel", rx: /\bvercel\b/i },
  { slug: "supabase", rx: /\bsupabase\b/i },
  { slug: "cloudflare", rx: /\bcloudflare\b/i },
  {
    slug: "aws",
    rx: /\b(?:aws|amazon\s+web\s+services)\b/i,
  },
  { slug: "driver-booster", rx: /\bdriver\s*booster\b/i },
  { slug: "slack", rx: /\bslack\b/i },
  { slug: "ilovepdf", rx: /\bi\s*love\s*pdf\b/i },
  { slug: "grammarly", rx: /\bgrammarly\b/i },
  {
    slug: "jetbrains",
    rx: /\b(?:jetbrains|intellij|pycharm|webstorm|phpstorm)\b/i,
  },
  { slug: "linear", rx: /\blinear\b/i },
  { slug: "pdf2go", rx: /\bpdf2go\b/i },
  { slug: "readwise", rx: /\breadwise\b/i },
  { slug: "airtable", rx: /\bairtable\b/i },
  { slug: "warp-build", rx: /\bwarp\b/i },
  { slug: "jam", rx: /\bjam\s*(?:team|pro|dev)?\b|\bjam\.dev\b/i },
  { slug: "mercury", rx: /\bmercury\s*(?:personal|business|pro)?\b/i },
  { slug: "stripe-atlas", rx: /\bstripe\s*atlas\b/i },
  { slug: "tradingview", rx: /\btrading\s*view\b/i },
  { slug: "trello", rx: /\btrello\b/i },
  { slug: "dropbox", rx: /\bdropbox\b/i },
  { slug: "asana", rx: /\basana\b/i },
  { slug: "evernote", rx: /\bevernote\b/i },
  { slug: "google-keep", rx: /\bgoogle\s*keep\b/i },

  // Security, VPN & Connectivity
  { slug: "nordvpn", rx: /\bnord\s*vpn\b/i },
  { slug: "expressvpn", rx: /\bexpress\s*vpn\b/i },
  { slug: "surfshark", rx: /\bsurfshark\b/i },
  { slug: "proton-mail", rx: /\bproton\s*mail\b/i },
  { slug: "proton", rx: /\bproton(?:\s*vpn|\s*unlimited|\s*pass)?\b/i },
  { slug: "1password", rx: /\b1password\b/i },
  { slug: "bitwarden", rx: /\bbitwarden\b/i },
  { slug: "malwarebytes", rx: /\bmalwarebytes\b/i },
  { slug: "dashlane", rx: /\bdashlane\b/i },
  { slug: "hotspot-shield", rx: /\bhotspot\s*shield\b/i },
  { slug: "v2ray", rx: /\bv2ray\b|\bvless\b/i },
  { slug: "rotating-proxy", rx: /\brotat(?:ing)?\s*prox(?:y|ies)\b/i },
  { slug: "hma-vpn", rx: /\b(?:hma|hide\s*my\s*ass)\b/i },
  { slug: "purevpn", rx: /\bpure\s*vpn\b/i },
  { slug: "adguard-vpn", rx: /\badguard(?:\s*vpn)?\b/i },
  { slug: "ipvanish", rx: /\bip\s*vanish\b/i },
  { slug: "pia-vpn", rx: /\bpia\s*vpn\b|\bprivate\s+internet\s+access\b/i },
  { slug: "avira-vpn", rx: /\bavira\b/i },
  { slug: "global-esim", rx: /\b(?:global\s*)?(?:\d+\s*gb\s*)?esim\b/i },
  { slug: "gpm-login", rx: /\bgpm\s*login\b/i },
  { slug: "kaspersky", rx: /\bkaspersky\b/i },
];

// Technical model names to preserve and highlight for developers
const MODEL_PATTERN =
  /\b(?:GPT-[\d.]+(?:\s+(?:Astra|Sol|Terra|Pro|Mini|Turbo|Codex))?|Codex|Claude(?:\s+(?:Opus|Sonnet|Haiku|Fable)(?:\s*[\d.-]+)?)?|claude-(?:opus|sonnet|haiku|fable)-[\d.-]+|Gemini(?:\s+[\d.]+(?:\s+(?:Pro|Flash|Ultra|Hydrogen|Carbon|Neon))?)?|Qwen(?:\s+[\d.]+(?:\s+(?:Max|Plus|Coder|Turbo))?)?|DeepSeek(?:\s+(?:V[\d.]+|R[\d.]+)(?:\s+(?:Flash|Coder|Chat))?)?|Grok(?:\s+[\d.]+)?|Kimi(?:\s+K[\d.]+)?|MiniMax|ElevenLabs|Veo\s*3|Sora)\b/gi;

// Supplier leakage patterns strictly stripped from customer-facing text
const SUPPLIER_LEAK_LINE_PATTERNS: RegExp[] = [
  /https?:\/\/\S+/gi,
  /\bt\.me\/\S+/gi,
  /@[a-z0-9_]{3,}/gi,
  /\bvibi(?:\.pro|\.top|\s*·|\s+all-in-one|\s+api\s+distributor|\s+commitment|\s+account)\b/gi,
  /\bgenvoice(?:\.pro)?\b/gi,
  /\b(?:canboso|novasub(?:global)?|sajid\s*official|p-?ai\s*world|storebat|ventebot|scoopy|prodseller|noblok|aitoolify)\b/gi,
  /(?:click\s+(?:buy\s+now|support\s+in\s+the\s+bot)|join\s+our\s+channel|contact\s+(?:admin|support)|send\s+the\s+order\s+code|announcement\s+channel|nhà\s+phân\s+phối|kênh\s+thông\s+báo|bấm\s+hỗ\s+trợ)/gi,
];

function normalizeDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (digit) =>
    String(digit.charCodeAt(0) & 15),
  );
}

function extractDurationFromText(
  rawText: string,
  allowHours: boolean,
): { value: number | null; unit: DurationUnit | null } {
  // Remove warranty phrases, delivery/support SLAs ("24h support", "within 24 hours",
  // Vietnamese "trong 24h", "hỗ trợ 24h", "giao 24h"), and token/credit counts ("100M tokens").
  const lower = normalizeDigits(rawText)
    .toLowerCase()
    .replace(
      /\b\d+\s*[- ]?(?:hours?|days?|months?|years?|[hdmy])\s*(?:full\s*)?(?:warranty|coverage|bh)\b/gi,
      "",
    )
    .replace(
      /(?:warranty|coverage|bh|bảo hành|bao hanh|ضمان)\s*[:=-]?\s*(?:lifetime|\d+\s*(?:hours?|days?|months?|years?|[hdmy]\b|أيام|يوم|أشهر|شهر|سنوات|سنة))/gi,
      "",
    )
    .replace(
      /(?:within|in|reply|support|delivery|activation|replace(?:ment)?|processing|turnaround|eta|trong|hỗ\s*trợ|ho\s*tro|giao(?:\s*hàng)?|xử\s*lý|xu\s*ly|kích\s*hoạt|kich\s*hoat|đổi|doi|تسليم|دعم|تفعيل|استبدال|خلال)\s*[:=-]?\s*(?:\d+\s*[-–]\s*)?\d+\s*(?:hours?|hrs?|h\b|giờ|gio|ساعة|ساعات)/gi,
      "",
    )
    .replace(
      /\b(?:\d+\s*[-–]\s*)?\d+\s*(?:hours?|hrs?|h|giờ|gio)\s*(?:support|delivery|activation|replace(?:ment)?|processing|service|auto|online)\b|\b24\s*\/\s*7\b/gi,
      "",
    );

  if (/\b(?:lifetime|vĩnh viễn|permanent)\b/i.test(lower)) {
    return { value: null, unit: null };
  }

  const cleaned = lower
    .replace(/\b\d+(?:\.\d+)?\s*[mkb]\s*(?:توكن(?:ات)?|كريدت)/gi, "")
    .replace(
      /\b\d+(?:\.\d+)?\s*[mkb]\s*(?:token|tokens|credit|credits|cre|char|chars)\b/gi,
      "",
    )
    .replace(
      /\b\d+(?:\.\d+)?\s*[mkb]\s*(?=(?:zapi|api|codex|claude|deepseek|qwen|gpt|gemini|kimi|grok|cursor)\b|\s*\/)/gi,
      "",
    );

  const arabicUnits = [
    [
      "year",
      /(?<![\p{L}\d/])(?:(\d+)\s*(?:سنة|سنه|سنوات|سنةً|عامًا|عام|أعوام)|سنتان|سنتين|عامان|عامين|سنة|عام)(?!\p{L})/u,
    ],
    [
      "month",
      /(?<![\p{L}\d/])(?:(\d+)\s*(?:أشهر|اشهر|شهور|شهرًا|شهر)|شهران|شهرين|شهر)(?!\p{L})/u,
    ],
    [
      "day",
      /(?<![\p{L}\d/])(?:(\d+)\s*(?:أيام|ايام|يومًا|يوم)|يومان|يومين|يوم)(?!\p{L})/u,
    ],
    [
      "hour",
      /(?<![\p{L}\d/])(?:(\d+)\s*(?:ساعات|ساعة)|ساعتان|ساعتين|ساعة)(?!\p{L})/u,
    ],
  ] as const;
  for (const [unit, pattern] of arabicUnits) {
    if (unit === "hour" && !allowHours) continue;
    const match = cleaned.match(pattern);
    if (match) {
      const value = match[1]
        ? Number(match[1])
        : /(?:ان|ين)$/.test(match[0])
          ? 2
          : 1;
      if (value > 0) return { value, unit };
    }
  }
  const yearM = cleaned.match(
    /\b(\d{1,2})\s*(?:year|years|yr|yrs|y|năm|nam)\b/i,
  );
  if (yearM) return { value: Number(yearM[1]), unit: "year" };
  const monthM = cleaned.match(
    /\b(?<![\d.])(\d{1,2})\s*(?:month|months|mo|mos|tháng|thang|m)\b/i,
  );
  if (monthM) {
    const v = Number(monthM[1]);
    if (v >= 1 && v <= 36) return { value: v, unit: "month" };
  }
  // Check days strictly before hours so e.g. "30 days ... 24h" never misresolves to 24 hours.
  const dayM = cleaned.match(/\b(\d{1,3})\s*(?:day|days|d|ngày|ngay)\b/i);
  if (dayM) {
    const v = Number(dayM[1]);
    if (v >= 1 && v <= 365) return { value: v, unit: "day" };
  }
  if (allowHours) {
    const hour = cleaned.match(/\b(\d{1,4})\s*(?:hour|hours|hr|hrs|h)\b/i);
    if (hour && Number(hour[1]) > 0)
      return { value: Number(hour[1]), unit: "hour" };
  }
  return { value: null, unit: null };
}

function extractDuration(
  offer: SupplierOfferRecord,
  combined: string,
): { value: number | null; unit: DurationUnit | null } {
  // Guard against upstream supplier records that misparsed token counts like "10M / 1 ngày" or "50M Token" as months!
  const upstreamLooksLikeTokenMisparse =
    offer.duration_unit === "month" &&
    offer.duration_value != null &&
    new RegExp(
      `\\b${offer.duration_value}\\s*m\\s*(?:token|tokens|credit|credits|zapi|api|codex|claude|deepseek|qwen|gpt|gemini|kimi|grok|\\/)`,
      "i",
    ).test(offer.name ?? combined);
  if (
    offer.duration_value &&
    offer.duration_unit &&
    !upstreamLooksLikeTokenMisparse
  ) {
    return { value: offer.duration_value, unit: offer.duration_unit };
  }

  // Prefer the title before the description, and NEVER infer hour-long durations from
  // descriptions (which commonly mention 24h delivery/support SLAs).
  if (offer.name) {
    const fromTitle = extractDurationFromText(offer.name, true);
    if (fromTitle.value !== null && fromTitle.unit !== null) {
      return fromTitle;
    }
  }
  return extractDurationFromText(combined, false);
}

type Credit = {
  amount: number | null;
  currency: "USD" | "TOKENS" | "CREDITS" | null;
  period?: string;
};

function creditPeriod(suffix: string): string | undefined {
  const match = suffix.match(
    /^\s*(?:\/\s*|per\s+)(hour|day|week|month|year)\b|^\s*(hourly|daily|weekly|monthly|yearly)\b/i,
  );
  if (!match) return undefined;
  if (match[1]) return match[1].toLowerCase();
  return match[2].toLowerCase() === "daily"
    ? "day"
    : match[2].toLowerCase().slice(0, -2);
}

function extractCreditAmount(name: string, desc: string): Credit {
  const combined = name + "\n" + desc;
  // A dollar price in the description can be a reference retail price.
  const usd = !/-\s*\$?\d+\$?\s*off\b/i.test(name)
    ? (name.match(/(?<!\d)\$\s*(\d+(?:,\d{3})*(?:\.\d+)?)\b/) ??
      name.match(/\b(\d+(?:,\d{3})*(?:\.\d+)?)\s*\$/))
    : null;
  if (usd) {
    const amount = Number(usd[1].replace(/,/g, ""));
    if (amount > 0 && amount <= 100000) {
      return {
        amount,
        currency: "USD",
        period: creditPeriod(name.slice((usd.index ?? 0) + usd[0].length)),
      };
    }
  }

  // API providers sell both service credits and tokens. Respect the supplied unit.
  const quantity = combined.match(
    /\b(\d+(?:,\d{3})*(?:\.\d+)?)\s*([kmb]?)\s*(credits?|cre|tokens?|توكن(?:ات)?|كريدت)(?![\p{L}\d])/iu,
  );
  const prefix = !quantity
    ? name.match(
        /\b(tokens?|credits?)\b\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*([kmb])\b/i,
      )
    : null;
  const implicit =
    !quantity && !prefix
      ? name.match(
          /\b(\d+(?:\.\d+)?)\s*([mb])\s*(?:(?:zapi|api|codex|claude|deepseek|qwen|gpt|gemini|kimi|grok)\b|\/)/i,
        )
      : null;
  const match = quantity ?? prefix ?? implicit;
  if (match) {
    const number = prefix ? prefix[2] : match[1];
    const scale = prefix ? prefix[3] : match[2];
    const unit = prefix ? prefix[1] : (match[3] ?? "tokens");
    const multiplier = { k: 1000, m: 1e6, b: 1e9 }[scale.toLowerCase()] ?? 1;
    const amount = Number(number.replace(/,/g, "")) * multiplier;
    const end =
      (match.index ?? 0) +
      (implicit ? implicit[0].split("/")[0].length : match[0].length);
    if (amount > 0 && Number.isSafeInteger(amount)) {
      return {
        amount,
        currency: /^(?:token|توكن)/i.test(unit) ? "TOKENS" : "CREDITS",
        period: creditPeriod(combined.slice(end)),
      };
    }
  }
  return { amount: null, currency: null };
}

function formatWarrantyDaysAr(days: number): string {
  if (days === 1) return "يوم واحد";
  if (days === 2) return "يومان";
  if (days <= 10) return `${days} أيام`;
  return `${days} يومًا`;
}

function extractWarranty(
  offer: SupplierOfferRecord,
  combined: string,
  duration: { value: number | null; unit: DurationUnit | null },
): {
  kind: LocalWarrantyKind;
  days: number | null;
  labelAr: string;
  labelEn: string;
} {
  const nameLower = (offer.name || "").toLowerCase();
  const summaryLower = (offer.warranty_summary || "").toLowerCase();
  const descLower = (offer.description || "").toLowerCase();
  const text = normalizeDigits(`${offer.warranty_summary ?? ""} ${combined}`);
  const lower = text.toLowerCase();

  const hasExplicitWarrantyInName =
    /\b(?:full\s*warranty|full\s*coverage|fw|bhf|bh\s*full|lifetime\s*warranty|\d+\s*[-\s]?(?:d|day|days|h|hour|hours|month|months)\s*(?:full\s*)?(?:warranty|coverage|die\s*warranty)|w\s*\d+\s*d|\d+\s*d\s*w|bh\s*\d+\s*[dh]|warranty\s*\d+)\b/i.test(
      nameLower,
    );

  // Explicit no-warranty signals (check title/summary explicitly; only clear no-warranty phrases in desc when title doesn't contradict)
  const explicitNoWarrantyInNameOrSummary =
    /\b(?:kbh|không bảo hành|khong bao hanh|no\s*warranty|without\s*warranty|is\s+not\s+guaranteed)\b/i.test(
      `${nameLower} ${summaryLower}`,
    ) ||
    (!hasExplicitWarrantyInName && /^\s*none\s*$/i.test(summaryLower));
  const explicitNoWarrantyInDesc =
    !hasExplicitWarrantyInName &&
    /\b(?:kbh|không bảo hành|khong bao hanh|no\s*warranty|without\s*warranty|is\s+not\s+guaranteed)\b/i.test(
      descLower,
    );

  if (
    explicitNoWarrantyInNameOrSummary ||
    explicitNoWarrantyInDesc ||
    /(?:بدون ضمان|لا يوجد ضمان)/.test(text)
  ) {
    return {
      kind: "none",
      days: 0,
      labelAr: "بدون ضمان",
      labelEn: "No warranty",
    };
  }

  const durationDays =
    duration.value && duration.unit
      ? duration.unit === "year"
        ? duration.value * 365
        : duration.unit === "month"
          ? duration.value % 12 === 0
            ? (duration.value / 12) * 365
            : duration.value * 30
          : duration.unit === "day"
            ? duration.value
            : null
      : null;

  let days: number | null =
    offer.warranty_days && offer.warranty_days > 0 ? offer.warranty_days : null;
  if (days === null) {
    const leadingPeriod = lower.match(
      /\b(\d{1,4})\s*[- ]?(years?|months?|days?|hours?|[ymdh])\s*(?:full\s*)?(?:warranty|coverage|bh)\b/i,
    );
    const trailingPeriod = lower.match(
      /(?:warranty|coverage|bh|bảo hành|bao hanh|ضمان)\s*[:=-]?\s*(\d{1,4})\s*(years?|months?|days?|hours?|[ymdh]\b|أيام|يوم|أشهر|شهر|سنوات|سنة|ساعة|ساعات)/i,
    );
    const explicitPeriod = leadingPeriod ?? trailingPeriod;
    if (explicitPeriod) {
      const unit = explicitPeriod[2];
      const multiplier = /^(?:y|سنة|سنوات)/i.test(unit)
        ? 365
        : /^(?:m|شهر|أشهر)/i.test(unit)
          ? 30
          : /^(?:h|ساعة|ساعات)/i.test(unit)
            ? 1 / 24
            : 1;
      days = Math.ceil(Number(explicitPeriod[1]) * multiplier);
    }
  }
  if (days === null) {
    const wd =
      lower.match(
        /(?:warranty|bh|bảo hành|bao hanh)[^\d]{0,12}(\d{1,3})\s*(?:day|days|d|ngày|ngay)\b/i,
      ) ??
      lower.match(
        /\b(\d{1,3})\s*[-\s]?(?:day|days|d)\s*(?:full\s*)?(?:warranty|coverage|die\s*warranty)\b/i,
      ) ??
      lower.match(
        /\b(?:w\s*(\d{1,3})\s*d|(\d{1,3})\s*d\s*w|bh\s*(\d{1,3})\s*d)\b/i,
      );
    const wm =
      lower.match(
        /(?:warranty|bh|bảo hành|bao hanh)[^\d]{0,12}(\d{1,2})\s*(?:month|months|m|tháng|thang)\b/i,
      ) ??
      lower.match(/\b(\d{1,2})\s*[-\s]?months?\s*(?:warranty|coverage)\b/i);
    const wy = lower.match(
      /(?:warranty|bh|bảo hành|bao hanh)[^\d]{0,12}(\d{1,2})\s*(?:year|years|y|năm|nam)\b/i,
    );
    const wh = lower.match(
      /\b(\d{1,2})\s*[-\s]?hours?\s*(?:warranty|coverage)\b|\bbh\s*(\d{1,2})\s*h\b/i,
    );
    if (wd) {
      days = Number(wd[1] ?? wd[2] ?? wd[3]);
    } else if (wm) {
      days = Number(wm[1]) * 30;
    } else if (wy) {
      days = Number(wy[1]) * 365;
    } else if (wh) {
      const h = Number(wh[1] ?? wh[2]);
      if (Number.isFinite(h) && h > 0) days = Math.max(1, Math.round(h / 24));
    }
  }

  // Cap template defaults while retaining explicitly advertised warranty terms.
  if (
    days !== null &&
    durationDays !== null &&
    days > durationDays &&
    !/(?:warranty|ضمان)\s*[:=-]?\s*\d+|\d+\s*(?:days?|months?|years?)\s*warranty/i.test(
      offer.name,
    )
  ) {
    days = durationDays;
  }

  const hasExplicitShorterPeriod =
    days !== null &&
    days > 0 &&
    durationDays !== null &&
    days < Math.floor(durationDays * 0.9);

  const isFull =
    !hasExplicitShorterPeriod &&
    (/\b(?:full\s*warranty|full\s*coverage|fw|bhf|bh\s*full|bảo hành full|full\s*time|lifetime\s*warranty)\b/i.test(
      lower,
    ) ||
      offer.warranty_kind?.toLowerCase() === "full");
  const isReplace = /\b(?:replace|replacement|1\s*đổi\s*1|1\s*to\s*1)\b/i.test(
    lower,
  );
  const isLimited =
    /\b(?:partial|limited\s*warranty|bh\s*\d+|warranty\s*\d+|\d+\s*d\s*w|\bw\s*\d+\s*d)\b/i.test(
      lower,
    ) ||
    offer.warranty_kind?.toLowerCase() === "limited" ||
    (days !== null && days > 0);

  if (isFull) {
    if (days === null && durationDays !== null) {
      days = durationDays;
    }
    const suffixAr = days ? ` (${formatWarrantyDaysAr(days)})` : " طوال المدة";
    const suffixEn = days
      ? ` (${days} day${days === 1 ? "" : "s"})`
      : " (full duration)";
    return {
      kind: "full",
      days,
      labelAr: `ضمان كامل${suffixAr}`,
      labelEn: `Full warranty${suffixEn}`,
    };
  }

  if (isReplace) {
    const suffixAr = days ? ` (${formatWarrantyDaysAr(days)})` : "";
    const suffixEn = days ? ` (${days} day${days === 1 ? "" : "s"})` : "";
    return {
      kind: "replacement",
      days,
      labelAr: `ضمان استبدال${suffixAr}`,
      labelEn: `Replacement warranty${suffixEn}`,
    };
  }

  if (isLimited) {
    const suffixAr = days ? ` (${formatWarrantyDaysAr(days)})` : "";
    const suffixEn = days ? ` (${days} day${days === 1 ? "" : "s"})` : "";
    return {
      kind: "limited",
      days,
      labelAr: `ضمان جزئي${suffixAr}`,
      labelEn: `Limited warranty${suffixEn}`,
    };
  }

  // Never expose "supplier" wording to customers; undeclared warranty displays cleanly as "بدون ضمان" / "No warranty"
  return {
    kind: "none",
    days: null,
    labelAr: "بدون ضمان",
    labelEn: "No warranty",
  };
}

const ADMIN_FAMILY_NAME_RX =
  /\b(?:admin\b.*\bfam(?:ily)?|admin\b.*\b(?:invites?|invitations?|seats?|members?)\b|full\s*fam(?:ily)?|fam(?:ily)?\s*ultra|4-?slot|family\s*manager)\b/i;

const CODE_BOILERPLATE_RX =
  /\b(?:order|qr|2fa|otp|auth(?:entication)?|verification|verify|security|recovery|login|pass|zip|postal|discount|promo|secret|access)\s*code\b|\bcode\s*(?:sent\s*to|from)\s*(?:email|mail)\b|\b(?:passcode|passkey|shortcut\s*key)\b/gi;

const CREDENTIAL_ACCOUNT_RX =
  /(?:\b(?:email|mail|user(?:name)?)\s*[:|/]\s*pass(?:word)?\b|\baccount\s*\+\s*(?:login|password)\b|\bfull\s*mail\s*access\b|\bdo\s+not\s+change\s+(?:the\s+)?(?:mail|email|password)\b|\bpre-?provided\s+account\b|\baccount\s+is\s+(?:checked|for)\b|\bcustomer\s+sends\s+(?:to\s+)?us\s+account\b|\blogin:\s*account\.)/i;

const EXPLICIT_KEY_OR_REDEEM_TITLE_RX =
  /\b(?:redeem|activation\s*key|license(?:\s*key)?|product\s*key|cd\s*key|voucher|gift\s*card|otp\s*number)\b|^\s*\[(?:cdk|key)\]|^\s*key\b|\bchatgpt\s+go\s+code\b/i;

const EXPLICIT_KEY_OR_REDEEM_DESC_RX =
  /\b(?:redeem(?:able)?\s*(?:link|code|key)|redemption\s*link|activation\s*key|license\s*key|product\s*key|cd\s*key|voucher(?:\s*code)?|gift\s*card|official\s*(?:redeem|genuine)\s*code|active\s*code)\b/i;

function isRawAccountProductType(rawPayloadJson?: string | null): boolean {
  if (!rawPayloadJson) return false;
  return /"productType"\s*:\s*"account"/i.test(rawPayloadJson);
}

function extractAccountType(
  name: string,
  combined: string,
  activationMode: ActivationMode,
  isApi: boolean,
  rawPayloadJson?: string | null,
): { en: string | null; ar: string | null } {
  if (isApi) {
    if (
      /\b(?:redeem|voucher|mã)\b|\b(?:credit|top-?up)\s*code\b/i.test(combined)
    ) {
      return { en: "API Credit Code", ar: "كود رصيد API للمطورين" };
    }
    if (/\b(?:extension|pool)\b/i.test(combined)) {
      return { en: "API Extension Key", ar: "مفتاح إضافة API" };
    }
    return { en: "Developer API Key", ar: "مفتاح API للمطورين" };
  }
  if (ADMIN_FAMILY_NAME_RX.test(name)) {
    return {
      en: "Admin & Family Account",
      ar: "حساب Admin عائلي (إدارة الأعضاء)",
    };
  }
  if (
    activationMode === "account_upgrade" ||
    /ترقية (?:على )?حسابك/.test(combined) ||
    /\b(?:upgrade|own\s*email|chính\s*chủ|chinh\s*chu|family\s*invite|customer\s+sends\s+(?:to\s+)?us\s+account)\b/i.test(
      combined,
    )
  ) {
    return { en: "Personal Account Upgrade", ar: "ترقية على حسابك الشخصي" };
  }
  if (
    /\b(?:shared|chung|slot|profile)\b|مشترك(?:ة)?(?!\p{L})/iu.test(combined) ||
    activationMode === "slot"
  ) {
    return { en: "Shared Profile / Seat", ar: "حساب مشترك (ملف/مقعد مخصص)" };
  }
  if (
    EXPLICIT_KEY_OR_REDEEM_TITLE_RX.test(name) ||
    activationMode === "instant_code"
  ) {
    return { en: "Instant Activation Code", ar: "كود تفعيل فوري" };
  }
  if (
    /\b(?:private|riêng|individual|personal|own\s*account)\b/i.test(combined) ||
    CREDENTIAL_ACCOUNT_RX.test(combined)
  ) {
    return { en: "Private Account", ar: "حساب خاص" };
  }
  const cleanCombined = combined.replace(CODE_BOILERPLATE_RX, " ");
  if (
    !isRawAccountProductType(rawPayloadJson) &&
    EXPLICIT_KEY_OR_REDEEM_DESC_RX.test(cleanCombined)
  ) {
    return { en: "Instant Activation Code", ar: "كود تفعيل فوري" };
  }
  if (activationMode === "email_service") {
    return { en: "Personal Account Upgrade", ar: "ترقية على حسابك الشخصي" };
  }
  return { en: "Private Account", ar: "حساب خاص" };
}

function formatCredit(credit: Credit, locale: "ar" | "en"): string {
  if (!credit.amount || !credit.currency) return "";
  const ar = locale === "ar";
  const periodUnits: Record<string, string> = {
    hour: "ساعة",
    day: "يوم",
    week: "أسبوع",
    month: "شهر",
    year: "سنة",
  };
  const suffix = credit.period
    ? "/" + (ar ? periodUnits[credit.period] : credit.period)
    : "";
  if (credit.currency === "USD") return "$" + credit.amount + suffix;
  const token = credit.currency === "TOKENS";
  const unit = ar ? (token ? "توكن" : "كريدت") : token ? "Tokens" : "Credits";
  const amount = credit.amount;
  // Only abbreviate if we can render every significant digit.
  const scales = [
    [1e9, "مليار", "B"],
    [1e6, "مليون", "M"],
    [1e3, "ألف", "K"],
  ] as const;
  for (const [scale, arabicLabel, englishLabel] of scales) {
    if (amount >= scale && amount % (scale / 1000) === 0) {
      const count = amount / scale;
      const label =
        scale === 1000 && Number.isInteger(count) && count >= 3 && count <= 10
          ? "آلاف"
          : arabicLabel;
      const text = ar
        ? String(count) + " " + label
        : String(count) + englishLabel;
      return text + " " + unit + suffix;
    }
  }
  return amount.toLocaleString("en-US") + " " + unit + suffix;
}

function parseBulkDiscounts(
  promotionsJson: unknown,
  wholesaleCost?: number,
): BulkDiscountTier[] {
  if (!promotionsJson) return [];
  try {
    const parsed =
      typeof promotionsJson === "string"
        ? JSON.parse(promotionsJson)
        : promotionsJson;
    const list = Array.isArray(parsed)
      ? parsed
      : [
          ...(Array.isArray(parsed?.bulk_discounts)
            ? parsed.bulk_discounts
            : []),
          ...(Array.isArray(parsed?.pricing_tiers) ? parsed.pricing_tiers : []),
          ...(Array.isArray(parsed?.tiers) ? parsed.tiers : []),
        ];
    const out: BulkDiscountTier[] = [];
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const minQty = Number(
        item.minQty ??
          item.min_qty ??
          item.minQuantity ??
          item.quantity ??
          item.min ??
          0,
      );
      if (!Number.isFinite(minQty) || minQty < 2) continue;
      const unitPrice = Number(
        item.unit_price ?? item.price ?? item.price_usd ?? NaN,
      );
      let pct = Number(
        item.percent ?? item.discount_percent ?? item.discount ?? NaN,
      );
      if (
        (!Number.isFinite(pct) || pct <= 0) &&
        Number.isFinite(unitPrice) &&
        unitPrice > 0 &&
        typeof wholesaleCost === "number" &&
        Number.isFinite(wholesaleCost) &&
        wholesaleCost > unitPrice
      ) {
        const computedPct = Math.round(
          ((wholesaleCost - unitPrice) / wholesaleCost) * 100,
        );
        if (computedPct >= 1 && computedPct <= 95) {
          pct = computedPct;
        }
      }
      const bonus = Number(
        item.bonusQty ?? item.bonus_units ?? item.bonus ?? NaN,
      );
      out.push({
        minQuantity: Math.round(minQty),
        unitPrice:
          Number.isFinite(unitPrice) && unitPrice > 0 ? unitPrice : undefined,
        discountPercent: Number.isFinite(pct) && pct > 0 ? pct : undefined,
        bonusUnits:
          Number.isFinite(bonus) && bonus > 0 ? Math.round(bonus) : undefined,
      });
    }
    return out.sort((a, b) => a.minQuantity - b.minQuantity);
  } catch {
    return [];
  }
}

function formatDurationAr(
  value: number | null,
  unit: DurationUnit | null,
): string {
  if (!value || !unit) return "";
  if (unit === "year")
    return value === 1
      ? "سنة واحدة"
      : value === 2
        ? "سنتان"
        : value <= 10
          ? String(value) + " سنوات"
          : String(value) + " سنة";
  if (unit === "month")
    return value === 1
      ? "شهر واحد"
      : value === 2
        ? "شهران"
        : value <= 10
          ? `${value} أشهر`
          : `${value} شهرًا`;
  if (unit === "day")
    return value === 1
      ? "يوم واحد"
      : value === 2
        ? "يومان"
        : value <= 10
          ? `${value} أيام`
          : `${value} يومًا`;
  if (unit === "hour" && value === 2) return "ساعتان";
  if (unit === "hour")
    return value === 1
      ? "ساعة واحدة"
      : value <= 10
        ? String(value) + " ساعات"
        : String(value) + " ساعة";
  return `${value} ${unit}`;
}

function formatDurationAfterPrepAr(
  value: number | null,
  unit: DurationUnit | null,
): string {
  if (!value || !unit) return "";
  if (unit === "year")
    return value === 1
      ? "سنة واحدة"
      : value === 2
        ? "سنتين"
        : value <= 10
          ? String(value) + " سنوات"
          : String(value) + " سنة";
  if (unit === "month")
    return value === 1
      ? "شهر واحد"
      : value === 2
        ? "شهرين"
        : value <= 10
          ? `${value} أشهر`
          : `${value} شهرًا`;
  if (unit === "day")
    return value === 1
      ? "يوم واحد"
      : value === 2
        ? "يومين"
        : value <= 10
          ? `${value} أيام`
          : `${value} يومًا`;
  if (unit === "hour")
    return value === 1
      ? "ساعة واحدة"
      : value === 2
        ? "ساعتين"
        : value <= 10
          ? String(value) + " ساعات"
          : String(value) + " ساعة";
  return `${value} ${unit}`;
}

function formatDurationEn(
  value: number | null,
  unit: DurationUnit | null,
): string {
  if (!value || !unit) return "";
  return `${value} ${unit}${value === 1 ? "" : "s"}`;
}

function extractPlanTier(name: string): string | null {
  const m = name.match(
    /\b(Ultra(?:\s*X\d+)?|Pro\+|Pro|Plus|Business|Team|Enterprise|Max|Super|Premium|Family|Individual|Student|Education|Bronze|Silver|Gold|One\s*Event|V\.?Vip\s*[12]?|VIP(?:\s*PRO)?|Starter|Creator|Scale|Standard|Basic|Lite|Boost|Career|Unlimited|1\s*App|All\s*Apps|All\s*Products|Admin)\b/i,
  );
  if (m) return m[1].replace(/\s+/g, " ").trim();
  if (/\b(?:free\s*trial|dùng\s*thử)\b/i.test(name)) return "Trial";
  if (/\b(?:chatgpt|chat\s*gpt)\s+go\b/i.test(name)) return "Go";
  if (/-\s*200\$\s*off/i.test(name)) return "$200 Off";
  return null;
}

function canonicalizeModelName(raw: string): string {
  const clean = raw.replace(/\s+/g, " ").trim();
  // Format hyphenated model IDs (e.g. claude-opus-4-6 -> Claude Opus 4.6)
  const slugMatch = clean.match(
    /^claude-(opus|sonnet|haiku|fable)-(\d+)(?:-(\d+))?$/i,
  );
  if (slugMatch) {
    const family =
      slugMatch[1][0].toUpperCase() + slugMatch[1].slice(1).toLowerCase();
    const ver = slugMatch[3] ? `${slugMatch[2]}.${slugMatch[3]}` : slugMatch[2];
    return `Claude ${family} ${ver}`;
  }
  return clean
    .replace(/\bdeepseek\b/gi, "DeepSeek")
    .replace(/\bqwen\b/gi, "Qwen")
    .replace(/\bkimi\b/gi, "Kimi")
    .replace(/\bclaude\b/gi, "Claude")
    .replace(/\bgemini\b/gi, "Gemini")
    .replace(/\bgrok\b/gi, "Grok")
    .replace(/\bgpt\b/gi, "GPT")
    .replace(/\bcodex\b/gi, "Codex")
    .replace(/\bopus\b/gi, "Opus")
    .replace(/\bsonnet\b/gi, "Sonnet")
    .replace(/\bhaiku\b/gi, "Haiku")
    .replace(/\bflash\b/gi, "Flash")
    .replace(/\bmax\b/gi, "Max")
    .replace(/\bpro\b/gi, "Pro")
    .replace(/\bmini\b/gi, "Mini")
    .replace(/\bturbo\b/gi, "Turbo")
    .replace(/\bminimax\b/gi, "MiniMax")
    .replace(/\belevenlabs\b/gi, "ElevenLabs")
    .replace(/\bveo\s*(\d+)\b/gi, "Veo $1")
    .replace(/\bveo\b/gi, "Veo")
    .replace(/\bsora\b/gi, "Sora");
}

function extractSupportedModels(name: string, desc: string): string[] {
  const combined = `${name} ${desc}`;
  const byLower = new Map<string, string>();
  for (const m of combined.matchAll(MODEL_PATTERN)) {
    const canonical = canonicalizeModelName(m[0]);
    if (canonical.length < 3) continue;
    const key = canonical.toLowerCase();
    if (!byLower.has(key)) {
      byLower.set(key, canonical);
    }
  }
  const all = Array.from(byLower.values());
  // Drop generic parent names (e.g. "DeepSeek", "Qwen", "Kimi", "Claude") when a specific version
  // of that same family (e.g. "DeepSeek V4.1 Flash", "Qwen 3.8 Max", "Kimi K3") is already listed!
  const filtered = all.filter((entry) => {
    const low = entry.toLowerCase();
    const isGenericSingleWord = !/\s/.test(entry) && !/\d/.test(entry);
    if (!isGenericSingleWord) return true;
    return !all.some(
      (other) =>
        other.toLowerCase() !== low &&
        other.toLowerCase().startsWith(`${low} `),
    );
  });
  return filtered.slice(0, 6);
}

function extractUsageLimit(
  name: string,
  desc: string,
  isApi = false,
): { ar: string | null; en: string | null } {
  const combined = `${name}\n${desc}`;
  const partsAr: string[] = [];
  const partsEn: string[] = [];

  const reqDay = combined.match(
    /\b(\d{1,9}(?:,\d{3})*)\s*(requests?|chats?)\s*(?:\/\s*|per\s+)day\b/i,
  );
  if (reqDay) {
    const chat = /^chat/i.test(reqDay[2]);
    partsAr.push(reqDay[1] + (chat ? " محادثة يوميًا" : " طلب يوميًا"));
    partsEn.push(reqDay[1] + (chat ? " chats/day" : " requests/day"));
  }
  const totalChats = !reqDay
    ? combined.match(/\b(\d{2,6}(?:,\d{3})*)\s*(?:chats?|requests?)\b/i)
    : null;
  if (totalChats) {
    partsAr.push(`${totalChats[1]} طلب / محادثة`);
    partsEn.push(`${totalChats[1]} requests / chats`);
  }
  const videos = name.match(/\b(\d{2,6}(?:,\d{3})*)\s*(?:\d+s\s*)?videos?\b/i);
  if (videos) {
    partsAr.push(`${videos[1]} فيديو`);
    partsEn.push(`${videos[1]} Videos`);
  }
  const members = name.match(
    /\b(\d+(?:\.\d+)?[km]?)\s*(?:members?|followers?)\b/i,
  );
  if (members) {
    const isFollowers = /follower/i.test(members[0]);
    partsAr.push(
      isFollowers
        ? `${members[1].toUpperCase()} متابع`
        : `${members[1].toUpperCase()} عضو`,
    );
    partsEn.push(
      isFollowers
        ? `${members[1].toUpperCase()} Followers`
        : `${members[1].toUpperCase()} Members`,
    );
  }
  const seats = name.match(
    /\b(?:adds?\s*)?(\d{1,5})x?\s*(seats?|slots?|invitations?|invites?|tvs?|users?)\b/i,
  );
  if (seats && !/^\d+x$/i.test(seats[0])) {
    const val = seats[1];
    const kind = seats[2].toLowerCase();
    if (kind.startsWith("invite")) {
      partsAr.push(`${val} دعوة`);
      partsEn.push(`${val} Invites`);
    } else if (kind.startsWith("tv")) {
      partsAr.push(`${val} ${Number(val) === 1 ? "شاشة TV" : "شاشات TV"}`);
      partsEn.push(`${val} ${Number(val) === 1 ? "TV" : "TVs"}`);
    } else if (kind.startsWith("user")) {
      partsAr.push(`${val} مستخدم`);
      partsEn.push(`${val} Users`);
    } else if (kind.startsWith("slot")) {
      partsAr.push(`${val} مقاعد`);
      partsEn.push(`${val} Slots`);
    } else {
      partsAr.push(`${val} مقاعد`);
      partsEn.push(`${val} Seats`);
    }
  }
  const images = name.match(/\b(\d{2,5})\s*images?\b/i);
  if (images) {
    partsAr.push(`${images[1]} صورة`);
    partsEn.push(`${images[1]} Images`);
  }
  const gb = name.match(/\b(\d{1,4})\s*gb\b/i);
  if (gb) {
    partsAr.push(`${gb[1]}GB`);
    partsEn.push(`${gb[1]}GB`);
  }
  const rpm = combined.match(/\b(\d{1,4})\s*rpm\b/i);
  if (rpm) {
    partsAr.push(`سرعة حتى ${rpm[1]} طلب/دقيقة`);
    partsEn.push(`Up to ${rpm[1]} RPM`);
  }
  if (
    /\bunlimit(?:ed)?\s+(?:tokens?|api|usage|requests?|credits?|prompts?|chats?|generations?)\b/i.test(
      name,
    ) ||
    (isApi && /\bunlimit(?:ed)?\b/i.test(name))
  ) {
    partsAr.push("استخدام غير محدود خلال المدة");
    partsEn.push("Unlimited usage during validity");
  }

  if (partsAr.length === 0) return { ar: null, en: null };
  return { ar: partsAr.join(" · "), en: partsEn.join(" · ") };
}

function extractOfferSpecTag(name: string, isApi: boolean): string | null {
  const tags: string[] = [];
  if (isApi) {
    if (/\bzapi\b/i.test(name)) tags.push("ZAPI");
    else if (/\bastra\b/i.test(name)) tags.push("Astra");
  }
  if (/\bx2\s*quota\b/i.test(name)) tags.push("X2 Quota");
  else if (/\bx100\b/i.test(name)) tags.push("X100");
  else if (/\bx50\b/i.test(name)) tags.push("X50");
  const usdQuota = !isApi ? name.match(/\$(100|200|500)\b/) : null;
  if (usdQuota && !/-\s*200\$/i.test(name)) tags.push(`$${usdQuota[1]}`);
  if (/\bauto\s*spam\b/i.test(name)) tags.push("Auto Spam");
  if (/\botp\b/i.test(name)) tags.push("OTP");
  const yearRange = name.match(/\b(200\d|201[\dx])[-~](20[12]\d)\b/i);
  if (yearRange) tags.push(`${yearRange[1]}-${yearRange[2]}`);
  else if (/\bold\b/i.test(name) && /\bgmail|telegram\b/i.test(name))
    tags.push("Old");
  else if (/\bfresh\b/i.test(name)) tags.push("Fresh");
  if (/\b(?:usa|united states)\b/i.test(name) || /\bUS\b/.test(name))
    tags.push("US");
  else if (/\b(?:uk|united kingdom)\b/i.test(name)) tags.push("UK");
  else if (/\bvietnam(?:ese)?\b/i.test(name)) tags.push("VN");
  if (/\bs3d\b/i.test(name)) tags.push("S3D");
  else if (/\bcreative\s*cloud\b/i.test(name)) tags.push("Creative Cloud");
  if (/\blive\s*studio\b/i.test(name)) tags.push("LiveStudio");
  else if (/\bhas\s*live\b/i.test(name) && /\btiktok\b/i.test(name))
    tags.push("Live");
  if (/\bapple\s*pay\b/i.test(name)) tags.push("Apple Pay");
  else if (/\bgg?pay\b/i.test(name)) tags.push("Gpay");
  else if (/\bupi\b/i.test(name)) tags.push("UPI");
  if (/\bgooglemail\b/i.test(name)) tags.push("Googlemail");
  else if (/\bgmail\b/i.test(name) && /\bfree\s*trial\b/i.test(name))
    tags.push("Gmail");
  return tags.length > 0 ? tags.join(" · ") : null;
}

type OfferGroupMeta = {
  id: string;
  labelAr: string;
  labelEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
};

function resolveOfferGroup(params: {
  slug: string | null;
  categoryId: string | null;
  isApi: boolean;
  isCursorPool: boolean;
  name: string;
  combined: string;
  tier: string | null;
  duration: { value: number | null; unit: DurationUnit | null };
  credit: Credit;
  accountType: { en: string | null; ar: string | null };
}): OfferGroupMeta | null {
  const {
    slug,
    categoryId,
    isApi,
    isCursorPool,
    name,
    combined,
    tier,
    duration,
    credit,
  } = params;
  const lower = `${name} ${tier ?? ""}`.toLowerCase();
  const fullLower = combined.toLowerCase();

  // Cursor consumer vs Cursor Pool (Extension)
  if (slug === "cursor") {
    if (isCursorPool) {
      return {
        id: "cursor-pool",
        labelAr: "Cursor Pool (إضافة)",
        labelEn: "Cursor Pool (Extension)",
        descriptionAr:
          "حسابات Cursor Pool جاهزة تعمل عبر إضافة (Extension) داخل المحرر بسعر اقتصادي.",
        descriptionEn:
          "Ready Cursor Pool plans integrated directly via a supported Editor Extension.",
      };
    }
    return {
      id: "cursor-pro",
      labelAr: "حسابات Cursor Pro",
      labelEn: "Cursor Pro & Business",
      descriptionAr:
        "اشتراكات Cursor الرسمية (Pro / Business) للاستخدام المباشر في المحرر.",
      descriptionEn:
        "Official Cursor Pro & Business plans for direct IDE usage.",
    };
  }

  // Free Trial offers across any consumer product get their own dedicated tab
  if (!isApi && /\b(?:free\s*trial|dùng\s*thử)\b/i.test(lower)) {
    return {
      id: "free-trial",
      labelAr: "عروض تجريبية",
      labelEn: "Trial Offers",
      descriptionAr: "حسابات بعروض تجريبية مفعّلة وبسعر اقتصادي.",
      descriptionEn: "Budget-friendly accounts with activated trial offers.",
    };
  }

  // ChatGPT family tabs
  if (slug === "chatgpt") {
    if (/\bpro\b/i.test(lower)) {
      return {
        id: "pro",
        labelAr: "باقات Pro",
        labelEn: "Pro",
        descriptionAr: "أعلى فئة من ChatGPT بحدود استخدام موسعة ونماذج متقدمة.",
        descriptionEn:
          "Top-tier ChatGPT Pro plans with expanded limits and advanced reasoning.",
      };
    }
    if (/\b(?:business|team|enterprise)\b/i.test(lower)) {
      return {
        id: "business",
        labelAr: "Business / فرق العمل",
        labelEn: "Business / Team",
        descriptionAr:
          "مساحة عمل Business / Team رسمية بحدود أعلى وخصوصية للبيانات.",
        descriptionEn:
          "Official Business / Team workspaces with higher message caps and privacy.",
      };
    }
    if (/\bplus\b/i.test(lower)) {
      return {
        id: "plus",
        labelAr: "باقات Plus",
        labelEn: "Plus",
        descriptionAr:
          "باقة ChatGPT Plus الشهيرة للكتابة والبرمجة والبحث اليومي.",
        descriptionEn:
          "Popular ChatGPT Plus subscriptions for everyday writing, coding, and search.",
      };
    }
    return {
      id: "standard",
      labelAr: "باقات اقتصادية / Go",
      labelEn: "Standard / Go",
      descriptionAr: "خيارات ChatGPT اقتصادية ومرنة حسب المدة ونوع التفعيل.",
      descriptionEn:
        "Flexible value ChatGPT options across durations and activation modes.",
    };
  }

  // Google Antigravity tabs (Slot vs Admin / Family)
  if (slug === "antigravity") {
    if (/\b(?:admin|fam(?:ily)?|4-?slot|full\s*fam)\b/i.test(lower)) {
      return {
        id: "admin-family",
        labelAr: "حسابات Admin / عائلي",
        labelEn: "Admin & Family",
        descriptionAr:
          "حسابات Google Antigravity Ultra كاملة للمشرفين والفرق بعدة مقاعد وأرصدة عالية.",
        descriptionEn:
          "Full Google Antigravity Ultra Admin & Family accounts with multi-seat credits.",
      };
    }
    return {
      id: "slot-ultra",
      labelAr: "باقات Ultra (فردي / مقعد)",
      labelEn: "Ultra Individual / Slot",
      descriptionAr:
        "مقاعد واشتراكات Google Antigravity Ultra (x5 / x20) جاهزة للاستخدام الفوري.",
      descriptionEn:
        "Google Antigravity Ultra (x5 / x20) individual slots ready for immediate coding.",
    };
  }

  // Claude consumer tabs
  if (slug === "claude") {
    if (/\bmax\b/i.test(lower)) {
      return {
        id: "max",
        labelAr: "باقات Max",
        labelEn: "Claude Max",
        descriptionAr:
          "باقة Claude Max بأعلى حدود استخدام للمهام المكثفة والبرمجة.",
        descriptionEn:
          "Claude Max tier with maximum capacity for intensive coding and research.",
      };
    }
    if (/\bteam\b/i.test(lower)) {
      return {
        id: "team",
        labelAr: "فرق العمل Team",
        labelEn: "Team",
        descriptionAr: "اشتراك Claude Team مخصص للفرق والمشاريع المشتركة.",
        descriptionEn:
          "Claude Team workspace subscriptions for collaborative projects.",
      };
    }
    return {
      id: "pro",
      labelAr: "باقات Pro",
      labelEn: "Claude Pro",
      descriptionAr:
        "اشتراك Claude Pro الرسمي للتحليل والبرمجة والكتابة الدقيقة.",
      descriptionEn:
        "Official Claude Pro subscriptions for accurate analysis, coding, and writing.",
    };
  }

  // Recurring credits and developer quotas have distinct reset semantics.
  if (isApi) {
    if (
      credit.period ||
      /\b(?:requests?|chats?)\s*(?:\/\s*|per\s+)day\b/i.test(name)
    ) {
      return {
        id: "recurring-quota",
        labelAr: "حصص متجددة",
        labelEn: "Recurring quotas",
        descriptionAr: "يتجدد حد الاستخدام حسب الفترة المحددة في الباقة.",
        descriptionEn: "Usage quotas reset at the interval shown on each plan.",
      };
    }
    if (credit.currency === "USD" || credit.currency === "CREDITS") {
      return {
        id: "api-credits",
        labelAr: "أرصدة API",
        labelEn: "API Credits",
        descriptionAr:
          "أرصدة ومفاتيح API برمجية بقيمة رصيد محددة جاهزة للربط مع تطبيقاتك.",
        descriptionEn:
          "Fixed-balance developer API credits ready for your apps.",
      };
    }
    if (credit.currency === "TOKENS") {
      return {
        id: "token-packs",
        labelAr: "باقات التوكنز (Tokens)",
        labelEn: "Token Packs",
        descriptionAr:
          "باقات محددة بعدد التوكنز (مثل 10 مليون / 50 مليون / 100 مليون توكن) بأسعار تنافسية.",
        descriptionEn:
          "Fixed token-quota developer API keys (e.g. 10M / 50M / 100M Tokens).",
      };
    }
    if (duration.unit === "day" || /\bunlimit(?:ed)?\b/i.test(lower)) {
      return {
        id: "unlimited-daily",
        labelAr: "باقات يومية / غير محدودة",
        labelEn: "Daily / Unlimited",
        descriptionAr:
          "مفاتيح API عالية السعة لمدة يومية أو استخدام غير محدود للمشاريع المكثفة.",
        descriptionEn:
          "High-throughput daily or unlimited API keys for intensive workloads.",
      };
    }
    return {
      id: "api-credits",
      labelAr: "أرصدة API",
      labelEn: "API Credits",
      descriptionAr: "أرصدة ومفاتيح API برمجية جاهزة للربط مع تطبيقاتك.",
      descriptionEn: "Developer API credit balances ready for your apps.",
    };
  }

  // Entertainment & Music — align group strictly with actual accountType first so Shared profiles never sit in Codes
  if (categoryId === "entertainment" || categoryId === "music") {
    const accEn = params.accountType.en ?? "";
    if (accEn.includes("Shared")) {
      return {
        id: "shared",
        labelAr: "ملف مشترك",
        labelEn: "Shared Profile",
        descriptionAr: "ملف/شاشة ضمن اشتراك مشترك بأقل تكلفة ممكنة.",
        descriptionEn:
          "Budget-friendly profile/slot inside a shared subscription.",
      };
    }
    if (accEn.includes("Code") || EXPLICIT_KEY_OR_REDEEM_TITLE_RX.test(name)) {
      return {
        id: "codes",
        labelAr: "أكواد تفعيل",
        labelEn: "Activation Codes",
        descriptionAr: "أكواد تفعيل رقمية فورية تُفعَّل مباشرة على حسابك.",
        descriptionEn:
          "Instant digital redemption codes applied directly to your account.",
      };
    }
    if (
      /\b(?:shared|chung|slot|profile|screen|1\s*device)\b/i.test(fullLower)
    ) {
      return {
        id: "shared",
        labelAr: "ملف مشترك",
        labelEn: "Shared Profile",
        descriptionAr: "ملف/شاشة ضمن اشتراك مشترك بأقل تكلفة ممكنة.",
        descriptionEn:
          "Budget-friendly profile/slot inside a shared subscription.",
      };
    }
    return {
      id: "private",
      labelAr: "حساب خاص / ترقية",
      labelEn: "Private / Upgrade",
      descriptionAr: "حساب خاص بك بالكامل أو ترقية رسمية على حسابك الشخصي.",
      descriptionEn:
        "Dedicated private account or direct upgrade on your personal account.",
    };
  }

  const accEn = params.accountType.en ?? "";
  // General subscription tabs (Upgrade vs Admin vs Private vs Shared vs Codes)
  if (accEn.includes("Upgrade")) {
    return {
      id: "upgrade",
      labelAr: "ترقية حسابك",
      labelEn: "Account Upgrade",
      descriptionAr: "تفعيل مباشر على بريدك أو حسابك الشخصي.",
      descriptionEn:
        "Direct activation or invite on your personal email/account.",
    };
  }
  if (accEn.includes("Shared")) {
    return {
      id: "shared",
      labelAr: "حساب مشترك",
      labelEn: "Shared Account",
      descriptionAr: "خيار اقتصادي ضمن حساب مشترك.",
      descriptionEn: "Cost-effective shared account option.",
    };
  }
  if (accEn.includes("Code")) {
    return {
      id: "codes",
      labelAr: "مفاتيح وأكواد",
      labelEn: "Keys & Codes",
      descriptionAr: "مفتاح ترخيص أو كود تفعيل رقمي فوري.",
      descriptionEn: "Instant digital license key or activation code.",
    };
  }
  return {
    id: "private",
    labelAr: "حساب خاص",
    labelEn: "Private Account",
    descriptionAr: "حساب خاص جاهز للاستخدام الفوري.",
    descriptionEn: "Dedicated private account ready to use.",
  };
}

function buildSupplierDescription(
  rawDesc: string,
): { ar: string; en: string } | null {
  const clean = stripSupplierLeakage(rawDesc);
  if (clean.length < 12) return null;
  const text = clean
    .replace(/\*\*/g, "")
    .replace(/\s+·\s+/g, (m) => m)
    .trim();
  return { ar: text, en: text };
}

function buildHumanSummary(params: {
  brandNameAr: string;
  brandNameEn: string;
  tier: string | null;
  isApi: boolean;
  isCursorPool: boolean;
  accountType: { en: string | null; ar: string | null };
  models: string[];
  usageLimit: { ar: string | null; en: string | null };
  duration: { value: number | null; unit: DurationUnit | null };
  credit: Credit;
}): { ar: string; en: string } {
  const {
    brandNameAr,
    brandNameEn,
    tier,
    isApi,
    isCursorPool,
    accountType,
    models,
    usageLimit,
    duration,
    credit,
  } = params;
  const durAr = formatDurationAfterPrepAr(duration.value, duration.unit);
  const durEn = formatDurationEn(duration.value, duration.unit);

  if (isCursorPool) {
    return {
      ar: `باقة Cursor Pool جاهزة تعمل داخل محرر Cursor عبر إضافة (Extension) مخصصة${usageLimit.ar ? ` — ${usageLimit.ar}` : ""}.`,
      en: `Ready Cursor Pool package integrated inside Cursor IDE via a supported Extension${usageLimit.en ? ` — ${usageLimit.en}` : ""}.`,
    };
  }

  if (tier === "Trial") {
    return {
      ar: `حساب ${brandNameAr} بعرض تجريبي مفعّل${durAr ? ` لمدة ${durAr}` : ""}.`,
      en: `Activated trial offer account for ${brandNameEn}${durEn ? ` valid for ${durEn}` : ""}.`,
    };
  }

  if (isApi) {
    const balanceAr =
      credit.amount && credit.currency === "USD"
        ? `برصيد ${formatCredit(credit, "ar")}`
        : credit.amount
          ? `بسعة ${formatCredit(credit, "ar")}`
          : "";
    const balanceEn =
      credit.amount && credit.currency === "USD"
        ? `with ${formatCredit(credit, "en")} balance`
        : credit.amount
          ? `with ${formatCredit(credit, "en")}`
          : "";
    const modelNoteAr =
      models.length > 0 ? ` ويدعم ${models.slice(0, 3).join("، ")}` : "";
    const modelNoteEn =
      models.length > 0 ? ` supporting ${models.slice(0, 3).join(", ")}` : "";
    return {
      ar: `مفتاح رصيد برمجي (API) للمطورين والتطبيقات — ليس اشتراك تطبيق عادي ${balanceAr}${modelNoteAr}.`
        .replace(/\s+/g, " ")
        .trim(),
      en: `Developer API key/credit for apps & coding (not a consumer app account) ${balanceEn}${modelNoteEn}.`
        .replace(/\s+/g, " ")
        .trim(),
    };
  }

  const labelAr = tier ? `${brandNameAr} ${tier}` : brandNameAr;
  const labelEn = tier ? `${brandNameEn} ${tier}` : brandNameEn;
  const accEn = accountType.en ?? "";
  const creditNoteAr =
    credit.amount && credit.currency !== "USD"
      ? ` برصيد ${formatCredit(credit, "ar")}`
      : "";
  const creditNoteEn =
    credit.amount && credit.currency !== "USD"
      ? ` with ${formatCredit(credit, "en")}`
      : "";

  if (accEn.includes("Admin & Family")) {
    return {
      ar: `حساب Admin عائلي متكامل لخدمة ${labelAr} يتيح لك إدارة الأعضاء وتوزيع المقاعد والرصيد العائلي${creditNoteAr}${durAr ? ` لمدة ${durAr}` : ""}.`,
      en: `Complete Admin & Family Manager account for ${labelEn} letting you invite members and manage shared seats & quota${creditNoteEn}${durEn ? ` for ${durEn}` : ""}.`,
    };
  }
  if (accEn.includes("Upgrade")) {
    return {
      ar: `ترقية مباشرة على حسابك الشخصي لتفعيل مزايا ${labelAr}${creditNoteAr}${durAr ? ` لمدة ${durAr}` : ""}.`,
      en: `Direct upgrade on your personal account unlocking ${labelEn} features${creditNoteEn}${durEn ? ` for ${durEn}` : ""}.`,
    };
  }
  if (accEn.includes("Shared")) {
    return {
      ar: `مقعد/ملف مشترك في اشتراك ${labelAr} بسعر اقتصادي${creditNoteAr}${durAr ? ` لمدة ${durAr}` : ""}.`,
      en: `Budget-friendly shared profile/seat for ${labelEn}${creditNoteEn}${durEn ? ` valid for ${durEn}` : ""}.`,
    };
  }
  if (accEn.includes("Code")) {
    return {
      ar: `كود أو مفتاح تفعيل فوري لخدمة ${labelAr}${creditNoteAr}${durAr ? ` لمدة ${durAr}` : ""}.`,
      en: `Instant digital activation code/license for ${labelEn}${creditNoteEn}${durEn ? ` valid for ${durEn}` : ""}.`,
    };
  }
  return {
    ar: `حساب ${labelAr} خاص وجاهز للاستخدام الفوري${creditNoteAr}${durAr ? ` لمدة ${durAr}` : ""}.`,
    en: `Dedicated private ${labelEn} account ready for immediate use${creditNoteEn}${durEn ? ` for ${durEn}` : ""}.`,
  };
}

function buildUsageGuide(params: {
  brandNameAr: string;
  brandNameEn: string;
  isApi: boolean;
  isCursorPool: boolean;
  accountType: { en: string | null; ar: string | null };
  models: string[];
  usageLimit: { ar: string | null; en: string | null };
  importantNotice: { ar: string | null; en: string | null };
  rawDesc: string;
}): {
  guideAr: string;
  guideEn: string;
  activationAr: string;
  activationEn: string;
} {
  const {
    brandNameAr,
    brandNameEn,
    isApi,
    isCursorPool,
    accountType,
    models,
    usageLimit,
    importantNotice,
    rawDesc,
  } = params;
  const accEn = accountType.en ?? "";

  let meaningAr = "";
  let meaningEn = "";
  let stepsAr: string[] = [];
  let stepsEn: string[] = [];
  let activationAr = "";
  let activationEn = "";

  if (isCursorPool) {
    meaningAr =
      "باقة **Cursor Pool** عبارة عن حساب اشتراك جاهز يعمل داخل محرر Cursor عبر إضافة (Extension) مخصصة تمنحك سعة استخدام عالية بسعر أوفر.";
    meaningEn =
      "**Cursor Pool** is a managed subscription plan integrated directly inside Cursor IDE via a supported Extension.";
    activationAr =
      "تستلم بيانات التفعيل وتعليمات تثبيت إضافة Cursor Pool عبر واتساب فور تأكيد الطلب.";
    activationEn =
      "You receive login credentials and Extension setup instructions via WhatsApp upon confirmation.";
    stepsAr = [
      "ثبّت الإضافة (Extension) المخصصة داخل محرر Cursor حسب التعليمات المرفقة بعد الطلب.",
      "سجّل الدخول بالبيانات التي نصلك بها عبر متجر مالفيرس.",
      "ابدأ الاستخدام مباشرة ضمن حد الباقة الموضح.",
    ];
    stepsEn = [
      "Install the supported Cursor Pool Extension inside Cursor IDE.",
      "Sign in with the credentials delivered via Mulverse Store.",
      "Start coding immediately within your plan request quota.",
    ];
  } else if (isApi) {
    meaningAr = `هذا المنتج **مفتاح / رصيد API برمجي للمطورين** لربط نماذج ${brandNameAr} مع تطبيقاتك أو أدوات البرمجة (وليس اشتراكاً لتطبيق أو موقع المحادثة العادي).`;
    meaningEn = `This is a **Developer API Key / Credit** for connecting ${brandNameEn} models to apps and coding tools (not a consumer chat app subscription).`;
    activationAr =
      "تستلم مفتاح الـ API أو كود شحن الرصيد وإعدادات الربط فور تأكيد الطلب.";
    activationEn =
      "You receive your API key or credit redemption code and endpoint setup right after order confirmation.";
    stepsAr = [
      "بعد تأكيد الطلب، تستلم مفتاح الـ API (أو كود الرصيد) مع عنوان الربط (Base URL) عبر واتساب.",
      "أضف المفتاح داخل تطبيقك أو أداة البرمجة (مثل Cursor / Cline / Continue / كودك الخاص).",
      models.length > 0
        ? `اختر أحد النماذج المدعومة في هذه الباقة: ${models.join("، ")}.`
        : `اختر نموذج ${brandNameAr} المناسب وابدأ الإرسال البرمجي فوراً.`,
    ];
    stepsEn = [
      "After order confirmation, receive your API key (or credit code) and Base URL via WhatsApp.",
      "Paste the key into your app or coding tool (Cursor, Cline, SDK, etc.).",
      models.length > 0
        ? `Select any supported model included in this plan: ${models.join(", ")}.`
        : `Select your preferred ${brandNameEn} model and start sending requests immediately.`,
    ];
  } else if (accEn.includes("Admin & Family")) {
    meaningAr = `**حساب Admin عائلي (إدارة الأعضاء)** لخدمة ${brandNameAr} يمنحك صلاحية مدير العائلة الكاملة لإضافة الأعضاء وتوزيع المقاعد والتحكم بالرصيد العائلي المرتفع مباشرة من بريدك الأساسي.`;
    meaningEn = `**Admin & Family Account** for ${brandNameEn} gives you full Family Manager control to invite seats/members and share high-capacity quota directly from your primary email.`;
    activationAr =
      "تستلم تفاصيل التفعيل وتوجيهات إنشاء وإدارة مجموعة العائلة فور تأكيد الطلب عبر واتساب أو البريد الإلكتروني.";
    activationEn =
      "You receive activation details and instructions to set up your Family Manager group right after order confirmation.";
    stepsAr = [
      "أكمل الطلب وزوّدنا بالبريد الإلكتروني الذي ترغب بجعله مديرًا لمجموعة العائلة.",
      "بعد التفعيل، افتح إدارة العائلة لدعوة الأعضاء وإدارة المقاعد المشمولة في الباقة.",
      "استمتع بكامل الحصة والرصيد العائلي طوال مدة الاشتراك.",
    ];
    stepsEn = [
      "Complete checkout and provide the primary email you want to use as Family Manager.",
      "Once activated, open Family settings to invite and manage your included seats.",
      "Enjoy full Admin privileges and high-capacity family quota throughout the plan.",
    ];
  } else if (accEn.includes("Upgrade")) {
    meaningAr =
      "**ترقية على حسابك الشخصي** تعني تفعيل الاشتراك مباشرة على بريدك الإلكتروني أو حسابك الحالي دون الحاجة لحساب جديد، مع الحفاظ على كامل ملفاتك ومحادثاتك.";
    meaningEn =
      "**Personal Account Upgrade** activates the plan directly on your own email/account while keeping all your existing files and history.";
    activationAr =
      "أرسل بريدك الإلكتروني عند تأكيد الطلب، وسيتم إرسال دعوة رسمية أو تفعيل الترقية مباشرة على حسابك.";
    activationEn =
      "Provide your email during checkout; we send an official invite or apply the upgrade directly to your account.";
    stepsAr = [
      "أكمل الطلب وزوّدنا ببريدك الإلكتروني المسجّل في الخدمة.",
      "تستلم دعوة انضمام رسمية أو إشعار تفعيل على بريدك الإلكتروني.",
      `اقبل الدعوة أو افتح ${brandNameAr} لتجد المزايا مفعّلة فوراً على حسابك.`,
    ];
    stepsEn = [
      "Complete checkout and provide the email registered on your account.",
      "Accept the official invite or activation confirmation sent to your email.",
      `Open ${brandNameEn} to enjoy full upgraded features immediately.`,
    ];
  } else if (accEn.includes("Shared")) {
    meaningAr =
      "**حساب مشترك (ملف/مقعد مخصص)** يعني اشتراكاً بسعر اقتصادي تستخدم فيه ملفك أو مقعدك المخصص داخل حساب جماعي بدون تغيير كلمة المرور أو إعدادات الحساب.";
    meaningEn =
      "**Shared Profile / Seat** gives you budget-friendly access via your dedicated slot/profile inside a shared plan without changing credentials.";
    activationAr =
      "تستلم بيانات الدخول وتحديد ملفك المخصص عبر واتساب فور تأكيد الطلب.";
    activationEn =
      "You receive login credentials and your designated profile via WhatsApp upon confirmation.";
    stepsAr = [
      `سجّل الدخول إلى ${brandNameAr} بالبيانات التي تصلك بعد تأكيد الطلب.`,
      "استخدم ملفك المخصص فقط وتجنب تغيير كلمة المرور أو تعديل ملفات الآخرين.",
      "التزم بعدد الأجهزة المسموح به للحفاظ على استقرار الاشتراك طوال المدة.",
    ];
    stepsEn = [
      `Sign in to ${brandNameEn} using the credentials delivered after checkout.`,
      "Use only your assigned profile and do not change the password or account settings.",
      "Follow the device limit to keep uninterrupted access for the full validity.",
    ];
  } else if (accEn.includes("Code")) {
    meaningAr =
      "**كود تفعيل فوري** هو رمز أو مفتاح ترخيص رقمي أصلي تدخله في صفحة التفعيل أو المتجر ليُضاف الاشتراك مباشرة إلى حسابك.";
    meaningEn =
      "**Instant Activation Code** is a digital license key or voucher redeemed directly inside the service to activate your plan.";
    activationAr =
      "تستلم الكود الرقمي فور تأكيد الطلب لتفعيله مباشرة خلال ثوانٍ.";
    activationEn =
      "You receive the digital code right after confirmation to redeem in seconds.";
    stepsAr = [
      "بعد تأكيد الطلب، تستلم كود/مفتاح التفعيل الرقمي عبر واتساب.",
      `افتح صفحة التفعيل (Redeem / Activate) داخل ${brandNameAr} وأدخل الكود.`,
      "يُفعَّل الاشتراك فوراً على حسابك للمدة المحددة.",
    ];
    stepsEn = [
      "Receive your digital activation key/code via WhatsApp after confirmation.",
      `Open the Redeem / Activate page inside ${brandNameEn} and enter the code.`,
      "Your plan activates immediately for the listed duration.",
    ];
  } else {
    meaningAr =
      "**حساب خاص** يعني استلام حساب مستقل ومخصص لك بالكامل (إيميل وكلمة مرور) جاهز للاستخدام الفوري دون مشاركة مع أي شخص آخر.";
    meaningEn =
      "**Private Account** means you receive a standalone account (email & password) exclusively for your personal use — never shared.";
    activationAr =
      "تستلم بيانات الحساب الخاص (البريد وكلمة المرور) فور تأكيد الطلب عبر واتساب.";
    activationEn =
      "You receive dedicated account credentials (email & password) via WhatsApp upon confirmation.";
    stepsAr = [
      "بعد تأكيد الطلب، تصلك بيانات الدخول الخاصة بك عبر واتساب.",
      `افتح تطبيق أو موقع ${brandNameAr} وسجّل الدخول مباشرة.`,
      "استمتع بكامل المزايا بخصوصية تامة طوال مدة الاشتراك.",
    ];
    stepsEn = [
      "Receive your exclusive login credentials via WhatsApp after confirmation.",
      `Open ${brandNameEn} and sign in directly.`,
      "Enjoy full private access throughout the subscription period.",
    ];
  }

  // Merge any extra sanitized technical notes (switching, limits, notice) without supplier leaks
  const notesAr: string[] = [];
  const notesEn: string[] = [];
  if (usageLimit.ar && usageLimit.en) {
    notesAr.push(`**حد الاستخدام:** ${usageLimit.ar}`);
    notesEn.push(`**Usage limit:** ${usageLimit.en}`);
  }
  if (/can\s+switch\s+to|có\s+thể\s+(?:đổi|chuyển)\s+sang/i.test(rawDesc)) {
    notesAr.push(
      "يدعم التبديل التلقائي للنموذج البديل عند الضغط العالي لضمان استمرارية العمل.",
    );
    notesEn.push(
      "Supports automatic fallback model switching under heavy load.",
    );
  }
  if (importantNotice.ar && importantNotice.en) {
    notesAr.push(importantNotice.ar);
    notesEn.push(importantNotice.en);
  }
  const primarySupplierText = buildSupplierDescription(rawDesc);
  if (primarySupplierText && primarySupplierText.ar !== rawDesc.trim()) {
    const appended = stripSupplierLeakage(rawDesc);
    if (appended.length >= 12 && appended !== primarySupplierText.ar) {
      notesAr.push(`**تفاصيل العرض:** ${appended}`);
      notesEn.push(`**Offer details:** ${appended}`);
    }
  }

  const guideAr = [
    meaningAr,
    "",
    "**خطوات الاستخدام:**",
    ...stepsAr.map((s, i) => `${i + 1}. ${s}`),
    ...(notesAr.length > 0 ? ["", ...notesAr.map((n) => `- ${n}`)] : []),
  ].join("\n");

  const guideEn = [
    meaningEn,
    "",
    "**How to activate & use:**",
    ...stepsEn.map((s, i) => `${i + 1}. ${s}`),
    ...(notesEn.length > 0 ? ["", ...notesEn.map((n) => `- ${n}`)] : []),
  ].join("\n");

  return { guideAr, guideEn, activationAr, activationEn };
}

function extractImportantNotice(params: {
  combined: string;
  isApi: boolean;
  isCursorPool: boolean;
  warrantyKind: LocalWarrantyKind;
}): { ar: string | null; en: string | null } {
  const { combined, isApi, isCursorPool, warrantyKind } = params;
  if (isCursorPool) {
    return {
      ar: "ملاحظة مهمة: هذه الباقة من نوع Cursor Pool وتتطلب تثبيت الإضافة (Extension) المخصصة لتشغيلها داخل المحرر.",
      en: "Important: This is a Cursor Pool package and requires installing the supported Extension to run inside Cursor.",
    };
  }
  if (
    isApi &&
    /no\s*refund|does\s+not\s+support\s+refund|not\s+an\s+account/i.test(
      combined,
    )
  ) {
    return {
      ar: "تنبيه مهم: هذا المنتج مفتاح API برمجي للمطورين وليس حساب تطبيق عادي، ولا يدعم الاسترداد عند الشراء بالخطأ.",
      en: "Important: This product is a developer API key (not a consumer account) and is non-refundable if purchased by mistake.",
    };
  }
  if (warrantyKind === "none" && /\bunlimit(?:ed)?\b/i.test(combined)) {
    return {
      ar: "تنبيه: هذه باقة استخدام غير محدود عالية السعة وتُقدَّم بدون ضمان.",
      en: "Notice: This is a high-capacity unlimited tier offered without warranty.",
    };
  }
  return { ar: null, en: null };
}

function extractTechnicalHighlights(
  name: string,
  rawDesc: string,
  models: string[],
  accountType: { en: string | null; ar: string | null },
  duration: { value: number | null; unit: DurationUnit | null },
  warranty: { labelAr: string; labelEn: string; kind: LocalWarrantyKind },
  credit: Credit,
  usageLimit: { ar: string | null; en: string | null },
  importantNotice: { ar: string | null; en: string | null },
  isApi: boolean,
  isCursorPool: boolean,
): { ar: string[]; en: string[] } {
  const ar: string[] = [];
  const en: string[] = [];
  const combined = `${name}\n${rawDesc}`;

  // 1. Supported models + switching note (explicitly preserved per user request!)
  if (models.length > 0) {
    ar.push(`النماذج المدعومة: ${models.join("، ")}`);
    en.push(`Supported models: ${models.join(", ")}`);
  }
  if (/can\s+switch\s+to|có\s+thể\s+(?:đổi|chuyển)\s+sang/i.test(combined)) {
    const swM = combined.match(
      /(?:can\s+switch\s+to|có\s+thể\s+(?:đổi|chuyển)\s+sang)\s+([A-Za-z0-9\s/+-]{3,35})/i,
    );
    if (swM) {
      const rawTarget = swM[1].replace(/\b(when|khi|if).*$/i, "").trim();
      const cleanModel = rawTarget.match(
        /\b(?:Qwen(?:\s*[\d.]+)?|Claude(?:\s*(?:Opus|Sonnet|Haiku)?\s*[\d.]+)?|Gemini(?:\s*[\d.]+)?|DeepSeek(?:\s*[VR][\d.]+)?|Kimi(?:\s*K[\d.]+)?|GPT-[\d.]+(?:\s*(?:Astra|Sol|Terra))?|Grok(?:\s*[\d.]+)?|Codex)\b/i,
      )?.[0];
      if (cleanModel) {
        ar.push(
          `يدعم التبديل التلقائي إلى ${cleanModel} عند ضغط المسار أو الحاجة`,
        );
        en.push(`Supports switching to ${cleanModel} when available`);
      } else {
        ar.push(
          "يدعم التبديل التلقائي لنموذج بديل متوافق عند ضغط المسار أو الحاجة",
        );
        en.push(
          "Supports automatic switching to a compatible model under load",
        );
      }
    }
  }

  // 2. Credit / Balance value (ONLY USD API credit for API products; token credits formatted cleanly in Arabic!)
  if (isApi && credit.amount && credit.currency === "USD") {
    ar.push(`قيمة الرصيد: ${formatCredit(credit, "ar")} للاستخدام البرمجي`);
    en.push(`Credit balance: ${formatCredit(credit, "en")} developer usage`);
  } else if (credit.amount && credit.currency !== "USD") {
    ar.push(`الرصيد المشمول: ${formatCredit(credit, "ar")}`);
    en.push(`Included balance: ${formatCredit(credit, "en")}`);
  }
  if (usageLimit.ar && usageLimit.en) {
    ar.push(`حد الاستخدام: ${usageLimit.ar}`);
    en.push(`Usage limit: ${usageLimit.en}`);
  }

  // 3. Activation & Delivery
  if (isCursorPool) {
    ar.push(
      "طريقة التشغيل: تسجيل دخول عبر إضافة (Extension) مخصصة داخل محرر Cursor",
    );
    en.push("Setup: Account login via supported Cursor Pool Extension");
  } else if (accountType.ar && accountType.en) {
    ar.push(`طريقة التفعيل: ${accountType.ar}`);
    en.push(`Activation: ${accountType.en}`);
  }

  // 4. Additional clean technical capabilities detected in description
  if (
    /\b(?:coding|programming|lập trình|viết tính năng|sửa lỗi)\b/i.test(
      combined,
    )
  ) {
    ar.push("مناسب للبرمجة ومراجعة الشيفرة وحل المشكلات التقنية");
    en.push("Optimized for coding, debugging, and technical workflows");
  }
  if (/\b(?:multilingual|summariz|tóm tắt|đọc tài liệu)\b/i.test(combined)) {
    ar.push("يدعم تلخيص المستندات والمحتوى متعدد اللغات");
    en.push("Supports document summarization and multilingual content");
  }
  if (
    /\b(?:unlimited\s+devices|không\s+giới\s+hạn\s+thiết\s+bị)\b/i.test(
      combined,
    )
  ) {
    ar.push("يدعم الاستخدام على أجهزة متعددة");
    en.push("Supports multi-device usage");
  }

  // 5. Important notice or clean delivery confirmation
  if (importantNotice.ar && importantNotice.en) {
    ar.push(importantNotice.ar);
    en.push(importantNotice.en);
  } else if (isApi) {
    ar.push("الاستلام: مفتاح أو كود رصيد رقمي عبر متجر مالفيرس");
    en.push("Delivery: Digital API key or credit code via Mulverse Store");
  } else if (warranty.kind !== "none" && !duration.value) {
    ar.push(`الضمان: ${warranty.labelAr}`);
    en.push(`Warranty: ${warranty.labelEn}`);
  }

  return { ar, en };
}

/**
 * Strips supplier URLs, Telegram channels, reseller names, and bot support instructions
 * while keeping clean plain text if needed for audit comparison.
 */
export function stripSupplierLeakage(raw: string): string {
  if (!raw) return "";
  let text = raw;
  for (const rx of SUPPLIER_LEAK_LINE_PATTERNS) {
    text = text.replace(rx, "");
  }
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s{2,}/g, " ").trim())
    .filter(
      (line) =>
        line.length > 2 &&
        !/^(?:website|announcement|settings|limit|support|redeem code at|nhận hàng)\s*[:·-]?$/i.test(
          line,
        ),
    )
    .join(" · ")
    .slice(0, 420);
}

/**
 * Classifies, maps, sanitizes, and formats any raw supplier offer into clean bilingual
 * Arabic & English metadata while enforcing strict API vs. subscription separation.
 */
export function normalizeAndSanitizeOffer(
  offer: SupplierOfferRecord,
): SanitizedOfferView {
  const name = normalizeDigits((offer.name || "").trim());
  const desc = normalizeDigits((offer.description || "").trim());
  const combined = `${name}\n${desc}`;

  // 1. Excluded synthetic tests / guides
  if (offer.is_excluded) {
    return buildExcluded(
      offer,
      offer.exclusion_reason || "excluded_by_supplier",
    );
  }
  for (const rule of EXCLUDED_PATTERNS) {
    if (rule.rx.test(name)) {
      return buildExcluded(offer, rule.reason);
    }
  }

  // 2. Multi-brand combo detection (check title `name` cleanly so guides don't trigger false combos)
  for (const combo of COMBO_PATTERNS) {
    if (combo.rx.test(name)) {
      const effectiveBrands = [...combo.brands];
      if (
        /\bx\s*premium\b|\+x\b/i.test(name) &&
        !effectiveBrands.includes("x-premium")
      ) {
        effectiveBrands.push("x-premium");
      }
      const isComboApi = Boolean(combo.isApi);
      const dur = extractDuration(offer, combined);
      const war = extractWarranty(offer, combined, dur);
      const credit: Credit = isComboApi
        ? extractCreditAmount(name, desc)
        : { amount: null, currency: null };
      const bulk = parseBulkDiscounts(
        offer.promotions_json,
        Number(offer.wholesale_cost),
      );
      const models = extractSupportedModels(name, desc);
      const brandLabels = effectiveBrands
        .map((s) => {
          const b = BRAND_BY_SLUG.get(s);
          return typeof b?.name === "string" ? b.name : (b?.name?.en ?? s);
        })
        .join(" + ");
      const durAr = formatDurationAr(dur.value, dur.unit);
      const durEn = formatDurationEn(dur.value, dur.unit);
      const creditAr = credit.amount
        ? `رصيد ${formatCredit(credit, "ar")}`
        : null;
      const creditEn = credit.amount ? formatCredit(credit, "en") : null;
      const comboTier = extractPlanTier(name);
      const titleAr = joinArabicTitleParts([
        `باقة كومبو ${brandLabels}`,
        creditAr,
        durAr,
      ]);
      const titleEn = [`${brandLabels} Combo Bundle`, creditEn, durEn]
        .filter(Boolean)
        .join(" — ");
      const usageLimit = extractUsageLimit(name, desc);
      const highlights = extractTechnicalHighlights(
        name,
        desc,
        models,
        { ar: "باقة مدمجة (أكثر من خدمة)", en: "Multi-service combo bundle" },
        dur,
        war,
        credit,
        usageLimit,
        { ar: null, en: null },
        isComboApi,
        false,
      );
      const shortSummaryAr = `باقة كومبو مجمّعة تشمل ${brandLabels} بسعر أوفر من الاشتراك المنفصل.`;
      const shortSummaryEn = `Multi-brand combo bundle including ${brandLabels} at bundled savings.`;
      const comboVariantKey = [
        effectiveBrands.join("+"),
        comboTier ?? "",
        credit.amount ?? "",
        credit.currency,
        credit.period ? "period:" + credit.period : "",
        usageLimit.en ?? "",
      ]
        .filter(Boolean)
        .join("|")
        .toLowerCase();
      return {
        matchedProductSlug: combo.targetSlug,
        matchedCategoryId: combo.categoryId,
        isApiProduct: isComboApi,
        isCombo: true,
        comboBrands: effectiveBrands,
        offerCategory: "combo",
        groupId: "combo",
        groupLabelAr: "باقات كومبو",
        groupLabelEn: "Combo Bundles",
        groupDescriptionAr: "باقات مدمجة تجمع أكثر من خدمة بسعر مخفض.",
        groupDescriptionEn:
          "Multi-service bundles combining multiple apps at reduced cost.",
        titleAr,
        titleEn,
        shortSummaryAr,
        shortSummaryEn,
        descriptionAr: shortSummaryAr,
        descriptionEn: shortSummaryEn,
        technicalHighlightsAr: highlights.ar,
        technicalHighlightsEn: highlights.en,
        usageLimitAr: usageLimit.ar,
        usageLimitEn: usageLimit.en,
        usageGuideAr: `**باقة كومبو مدمجة** تجمع ${brandLabels} معاً في طلب واحد.\n\n**خطوات الاستخدام:**\n1. بعد تأكيد الطلب تستلم تفاصيل تفعيل كل خدمة مشمولة في الباقة عبر واتساب.\n2. فعّل الخدمات حسب التعليمات المرفقة واستمتع بالاستخدام الفوري.`,
        usageGuideEn: `**Combo Bundle** includes ${brandLabels} together in one order.\n\n**How to activate:**\n1. Receive activation instructions for all bundled services via WhatsApp after confirmation.\n2. Activate each included service and enjoy immediate access.`,
        activationGuideAr:
          "تستلم تفاصيل تفعيل جميع الخدمات المشمولة في باقة الكومبو عبر واتساب فور تأكيد الطلب.",
        activationGuideEn:
          "Receive activation details for all included bundle services via WhatsApp upon confirmation.",
        importantNoticeAr: null,
        importantNoticeEn: null,
        supportedModels: models,
        accountType: "Combo Bundle",
        accountTypeAr: "باقة كومبو مدمجة",
        activationMode: offer.activation_mode,
        durationValue: dur.value,
        durationUnit: dur.unit,
        creditAmount: credit.amount,
        creditCurrency: credit.currency,
        creditPeriod: credit.period ?? null,
        warrantyKind: war.kind,
        warrantyDays: war.days,
        warrantyLabelAr: war.labelAr,
        warrantyLabelEn: war.labelEn,
        stockState: computeStockState(offer),
        bulkDiscounts: bulk,
        variantKey: comboVariantKey || null,
        hasSupplierDiscount: hasDiscount(offer),
        supplierDiscountPercent: computeSupplierDiscountPercent(offer),
        isDeal: true,
        dealBadgeAr: "باقة كومبو",
        dealBadgeEn: "Combo Deal",
        excludedReason: null,
      };
    }
  }

  // An unnamed bundle cannot be fulfilled against a single brand.
  if (/\b2\s*in\s*1\s*combo\b/i.test(name)) {
    return buildExcluded(offer, "unrecognized_bundle");
  }

  // 3. False-positive API guards (Discord Nitro Token, Outlook IMAP/OAuth2/Graph API)
  let forcedSlug: string | null = null;
  let forceNonApi = false;
  for (const g of FALSE_POSITIVE_API_GUARD) {
    if (g.rx.test(combined)) {
      forcedSlug = g.slug;
      forceNonApi = true;
      break;
    }
  }

  // 3b. Cursor Pool (Extension) guard: Cursor Pool accounts belong in `cursor` under `Cursor Pool (Extension)` tab,
  // unless the offer explicitly declares itself as a pure developer API key ("product is an API, not an account").
  const isCursorPool =
    /\bcursor\b/i.test(combined) &&
    CURSOR_POOL_RX.test(combined) &&
    !CURSOR_PURE_API_RX.test(combined);
  if (isCursorPool) {
    forcedSlug = "cursor";
    forceNonApi = true;
  }

  // 4. Detect API signal across BOTH title AND full description (guarding negated mentions)
  const descHasNegatedApi = /\b(?:not|no|without)\s+(?:an?\s+)?api\b/i.test(
    desc,
  );
  const hasApiSignal =
    !forceNonApi &&
    (offer.product_classification === "api_proxy_service" ||
      STRONG_API_TITLE_RX.test(name) ||
      (!descHasNegatedApi && STRONG_API_DESC_RX.test(desc)));

  // 5. Match against our official Mulverse brand slugs (150 curated brands)
  let matchedSlug: string | null = forcedSlug;
  let isApiProduct = false;

  if (!matchedSlug) {
    for (const rule of BRAND_RULES) {
      // Check title first for precision, then full combined text for relays/hidden brand clues
      if (
        rule.rx.test(name) ||
        ((rule.slug === "vibi-pro" || rule.slug === "genvoice-pro") &&
          rule.rx.test(combined))
      ) {
        if (rule.apiSlug && (hasApiSignal || rule.apiSlug === rule.slug)) {
          matchedSlug = rule.apiSlug;
          isApiProduct = true;
        } else {
          matchedSlug = rule.slug;
          isApiProduct = BRAND_BY_SLUG.get(rule.slug)?.categoryId === "api";
        }
        break;
      }
    }
  }

  // Secondary fallback: check description if title was generic (e.g. "API $100 1M" mentioning Claude/GPT inside description)
  if (!matchedSlug) {
    for (const rule of BRAND_RULES) {
      if (rule.rx.test(desc)) {
        if (rule.apiSlug && (hasApiSignal || rule.apiSlug === rule.slug)) {
          matchedSlug = rule.apiSlug;
          isApiProduct = true;
        } else {
          matchedSlug = rule.slug;
          isApiProduct = BRAND_BY_SLUG.get(rule.slug)?.categoryId === "api";
        }
        break;
      }
    }
  }

  // Last resort: registry-based name matching for brands without a hand-written rule
  if (!matchedSlug) {
    matchedSlug = matchRegisteredProduct(name);
  }

  // Guarantee strict separation: if matchedSlug is in `api` category, isApiProduct = true
  const brand = matchedSlug ? BRAND_BY_SLUG.get(matchedSlug) : undefined;
  const matchedCategoryId = brand?.categoryId ?? (isApiProduct ? "api" : null);
  if (matchedCategoryId === "api") {
    isApiProduct = true;
  }

  let dur = extractDuration(offer, combined);
  const rawCredit = extractCreditAmount(name, desc);
  // Strictly prevent USD API credit values (e.g. $100) from leaking onto consumer subscriptions like ChatGPT PRO!
  const credit: Credit =
    rawCredit.currency === "USD" && !isApiProduct
      ? { amount: null, currency: null }
      : rawCredit;
  const war = extractWarranty(offer, combined, dur);
  // Invariant: an hour-long plan (e.g. 24h) cannot carry a multi-day warranty (e.g. 30d/90d).
  // Discard impossible hour matches caused by delivery/SLA text in supplier titles.
  if (
    dur.unit === "hour" &&
    dur.value !== null &&
    war.days !== null &&
    war.days > Math.max(1, Math.ceil(dur.value / 24))
  ) {
    dur = { value: null, unit: null };
  }
  const accType = isCursorPool
    ? { en: "Cursor Pool (Extension)", ar: "حساب Cursor Pool عبر إضافة" }
    : extractAccountType(
        name,
        combined,
        offer.activation_mode,
        isApiProduct,
        offer.raw_payload_json,
      );
  const models = extractSupportedModels(name, desc);
  const usageLimit = extractUsageLimit(name, desc, isApiProduct);
  const importantNotice = extractImportantNotice({
    combined,
    isApi: isApiProduct,
    isCursorPool,
    warrantyKind: war.kind,
  });
  const bulk = parseBulkDiscounts(
    offer.promotions_json,
    Number(offer.wholesale_cost),
  );
  const supDiscount = hasDiscount(offer);
  const supDiscountPct = computeSupplierDiscountPercent(offer);
  // Match promotional keywords strictly in offer titles so setup guides in descriptions do not trigger false deals.
  const hasTempPromo = TEMP_DEAL_RX.test(name);
  const specTag = extractOfferSpecTag(name, isApiProduct);

  const brandNameEn = brand
    ? typeof brand.name === "string"
      ? brand.name
      : (brand.name.en ?? matchedSlug ?? name)
    : name;
  const brandNameAr = brand
    ? typeof brand.name === "string"
      ? brand.name
      : (brand.name.ar ?? brandNameEn)
    : name;
  const tier = extractPlanTier(name);
  const durAr = formatDurationAr(dur.value, dur.unit);
  const durEn = formatDurationEn(dur.value, dur.unit);
  const group = resolveOfferGroup({
    slug: matchedSlug,
    categoryId: matchedCategoryId,
    isApi: isApiProduct,
    isCursorPool,
    name,
    combined,
    tier,
    duration: dur,
    credit,
    accountType: accType,
  });

  // Build clean bilingual package titles (natural Arabic token phrasing + clean RTL flow)
  let titleAr: string;
  let titleEn: string;
  const gatewaySuffix = isApiProduct && specTag ? " (" + specTag + ")" : "";
  if (isCursorPool) {
    titleAr = joinArabicTitleParts(["Cursor Pool", usageLimit.ar, durAr]);
    titleEn = ["Cursor Pool", usageLimit.en, durEn].filter(Boolean).join(" — ");
  } else if (isApiProduct) {
    const creditPartEn = credit.amount
      ? formatCredit(credit, "en")
      : /\bunlimit(?:ed)?\b/i.test(name)
        ? "Unlimited API"
        : (tier ?? "API Balance");
    const creditPartAr = credit.amount
      ? `رصيد ${formatCredit(credit, "ar")}`
      : /\bunlimit(?:ed)?\b/i.test(name)
        ? "API غير محدود"
        : tier
          ? `باقة ${tier}`
          : "رصيد API";
    titleAr = joinArabicTitleParts([
      `${brandNameAr}${gatewaySuffix}`,
      creditPartAr,
      usageLimit.ar,
      durAr,
    ]);
    titleEn = [
      `${brandNameEn}${gatewaySuffix}`,
      creditPartEn,
      usageLimit.en,
      durEn,
    ]
      .filter(Boolean)
      .join(" — ");
  } else {
    const isAdminFam = accType.en?.includes("Admin & Family");
    const tierMatchesSub =
      tier && !brandNameEn.toLowerCase().includes(tier.toLowerCase());
    const brandWithTierAr = tierMatchesSub
      ? `${brandNameAr} ${tier}`
      : brandNameAr;
    const brandWithTierEn = tierMatchesSub
      ? `${brandNameEn} ${tier}`
      : brandNameEn;
    const nonApiSpecSuffix =
      specTag && !/ZAPI|Astra/i.test(specTag) ? ` (${specTag})` : "";
    const labeledAr = isAdminFam
      ? `${brandWithTierAr} (حساب Admin عائلي)`
      : `${brandWithTierAr}${nonApiSpecSuffix}`;
    const labeledEn = isAdminFam
      ? `${brandWithTierEn} (Admin Family)`
      : `${brandWithTierEn}${nonApiSpecSuffix}`;
    const creditsAr =
      credit.amount && credit.currency !== "USD"
        ? `رصيد ${formatCredit(credit, "ar")}`
        : "";
    const creditsEn =
      credit.amount && credit.currency !== "USD"
        ? formatCredit(credit, "en")
        : "";
    titleAr = joinArabicTitleParts([
      labeledAr,
      creditsAr,
      usageLimit.ar,
      durAr || (!isAdminFam ? accType.ar : ""),
    ]);
    titleEn = [
      labeledEn,
      creditsEn,
      usageLimit.en,
      durEn || (!isAdminFam ? accType.en : ""),
    ]
      .filter(Boolean)
      .join(" — ");
  }

  const templateSummary = buildHumanSummary({
    brandNameAr,
    brandNameEn,
    tier,
    isApi: isApiProduct,
    isCursorPool,
    accountType: accType,
    models,
    usageLimit,
    duration: dur,
    credit,
  });

  const supplierDescription =
    tier === "Trial" ? null : buildSupplierDescription(desc);

  const usageGuide = buildUsageGuide({
    brandNameAr,
    brandNameEn,
    isApi: isApiProduct,
    isCursorPool,
    accountType: accType,
    models,
    usageLimit,
    importantNotice,
    rawDesc: desc,
  });

  const highlights = extractTechnicalHighlights(
    name,
    desc,
    models,
    accType,
    dur,
    war,
    credit,
    usageLimit,
    importantNotice,
    isApiProduct,
    isCursorPool,
  );

  let offerCategory: LocalOfferCategory = isApiProduct ? "api" : "standard";
  if (bulk.length > 0) offerCategory = "bulk_discount";
  else if (supDiscount || hasTempPromo) offerCategory = "supplier_discount";

  const isDeal = supDiscount || bulk.length > 0 || hasTempPromo;
  const dealBadgeAr =
    supDiscount && supDiscountPct
      ? `خصم خاص -${supDiscountPct}%`
      : bulk.length > 0
        ? "خصم كمية / جملة"
        : hasTempPromo
          ? "عرض مؤقت"
          : null;
  const dealBadgeEn =
    supDiscount && supDiscountPct
      ? `Special Deal -${supDiscountPct}%`
      : bulk.length > 0
        ? "Bulk Discount"
        : hasTempPromo
          ? "Limited Promo"
          : null;

  return {
    matchedProductSlug: matchedSlug,
    matchedCategoryId,
    isApiProduct,
    isCombo: false,
    comboBrands: [],
    offerCategory,
    groupId: group?.id ?? null,
    groupLabelAr: group?.labelAr ?? null,
    groupLabelEn: group?.labelEn ?? null,
    groupDescriptionAr: group?.descriptionAr ?? null,
    groupDescriptionEn: group?.descriptionEn ?? null,
    titleAr,
    titleEn,
    shortSummaryAr: supplierDescription?.ar ?? templateSummary.ar,
    shortSummaryEn: supplierDescription?.en ?? templateSummary.en,
    descriptionAr: supplierDescription?.ar ?? templateSummary.ar,
    descriptionEn: supplierDescription?.en ?? templateSummary.en,
    contentSource: supplierDescription ? "supplier" : "generated",
    technicalHighlightsAr: highlights.ar,
    technicalHighlightsEn: highlights.en,
    usageLimitAr: usageLimit.ar,
    usageLimitEn: usageLimit.en,
    usageGuideAr: usageGuide.guideAr,
    usageGuideEn: usageGuide.guideEn,
    activationGuideAr: usageGuide.activationAr,
    activationGuideEn: usageGuide.activationEn,
    importantNoticeAr: importantNotice.ar,
    importantNoticeEn: importantNotice.en,
    supportedModels: models,
    accountType: accType.en,
    accountTypeAr: accType.ar,
    activationMode: offer.activation_mode,
    durationValue: dur.value,
    durationUnit: dur.unit,
    creditAmount: credit.amount,
    creditCurrency: credit.currency,
    creditPeriod: credit.period ?? null,
    warrantyKind: war.kind,
    warrantyDays: war.days,
    warrantyLabelAr: war.labelAr,
    warrantyLabelEn: war.labelEn,
    stockState: computeStockState(offer),
    bulkDiscounts: bulk,
    variantKey:
      [
        tier,
        specTag,
        credit.currency,
        credit.period ? "period:" + credit.period : "",
        usageLimit.en,
      ]
        .filter(Boolean)
        .join("|")
        .toLowerCase() || null,
    hasSupplierDiscount: supDiscount || hasTempPromo,
    supplierDiscountPercent: supDiscountPct,
    isDeal,
    isFreeTrial: tier === "Trial" || group?.id === "free-trial",
    providerName: offer.provider_name ?? null,
    dealBadgeAr,
    dealBadgeEn,
    excludedReason: null,
  };
}

function buildExcluded(
  offer: SupplierOfferRecord,
  reason: string,
): SanitizedOfferView {
  return {
    matchedProductSlug: null,
    matchedCategoryId: null,
    isApiProduct: false,
    isCombo: false,
    comboBrands: [],
    offerCategory: "excluded",
    groupId: null,
    groupLabelAr: null,
    groupLabelEn: null,
    groupDescriptionAr: null,
    groupDescriptionEn: null,
    titleAr: offer.name,
    titleEn: offer.name,
    contentSource: "editorial",
    shortSummaryAr: "عرض مستبعد (اختباري أو غير مخصص للبيع)",
    shortSummaryEn: "Excluded non-sellable or test item",
    descriptionAr: "عرض مستبعد (اختباري أو غير مخصص للبيع)",
    descriptionEn: "Excluded non-sellable or test item",
    technicalHighlightsAr: [],
    technicalHighlightsEn: [],
    usageLimitAr: null,
    usageLimitEn: null,
    usageGuideAr: "",
    usageGuideEn: "",
    activationGuideAr: "",
    activationGuideEn: "",
    importantNoticeAr: null,
    importantNoticeEn: null,
    supportedModels: [],
    accountType: null,
    accountTypeAr: null,
    activationMode: offer.activation_mode,
    durationValue: null,
    durationUnit: null,
    creditAmount: null,
    creditCurrency: null,
    warrantyKind: "none",
    warrantyDays: null,
    warrantyLabelAr: "غير متاح",
    warrantyLabelEn: "N/A",
    stockState: "out_of_stock",
    bulkDiscounts: [],
    variantKey: null,
    hasSupplierDiscount: false,
    supplierDiscountPercent: null,
    isDeal: false,
    dealBadgeAr: null,
    dealBadgeEn: null,
    excludedReason: reason,
  };
}

function computeStockState(
  offer: SupplierOfferRecord,
): SanitizedOfferView["stockState"] {
  if (!offer.is_available) return "out_of_stock";
  if (offer.stock_kind === "on_demand") return "on_demand";
  if (offer.stock_kind === "unlimited") return "in_stock";
  const qty = offer.stock_quantity ?? 0;
  if (qty <= 0) return "out_of_stock";
  if (qty <= 5) return "low_stock";
  return "in_stock";
}

function hasDiscount(offer: SupplierOfferRecord): boolean {
  const pct = computeSupplierDiscountPercent(offer);
  return pct !== null && pct >= 2;
}

function computeSupplierDiscountPercent(
  offer: SupplierOfferRecord,
): number | null {
  const cost = Number(offer.wholesale_cost);
  const ref = Number(offer.reference_retail_price ?? NaN);
  if (
    !Number.isFinite(cost) ||
    !Number.isFinite(ref) ||
    cost <= 0 ||
    ref <= cost
  )
    return null;
  const pct = Math.round(((ref - cost) / ref) * 100);
  return pct >= 1 && pct <= 95 ? pct : null;
}
