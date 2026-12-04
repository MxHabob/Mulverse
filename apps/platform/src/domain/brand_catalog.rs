use serde::{Deserialize, Serialize};

use crate::domain::commerce::OfferClassification;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StorefrontSeedProduct {
    pub id: String,
    pub slug: String,
    pub brand_slug: String,
    #[serde(default)]
    pub aliases: Vec<String>,
    pub category_id: String,
    pub name_ar: String,
    pub name_en: String,
    pub description_ar: String,
    pub description_en: String,
    #[serde(default)]
    pub featured: bool,
    pub display_order: i32,
    #[serde(default)]
    pub brand: serde_json::Value,
    #[serde(default)]
    pub offer_groups: Vec<serde_json::Value>,
    #[serde(default)]
    pub search_terms: Vec<String>,
}

pub fn load_storefront_seed_products() -> Vec<StorefrontSeedProduct> {
    serde_json::from_str(include_str!("storefront_seed.json"))
        .expect("embedded storefront_seed.json must be valid JSON")
}

#[derive(Debug, Clone, Serialize, utoipa::ToSchema)]
pub struct CatalogCategoryMeta {
    pub id: &'static str,
    pub name_ar: &'static str,
    pub name_en: &'static str,
    pub kind: &'static str,
    pub order: i32,
}

#[derive(Debug, Clone, Serialize, utoipa::ToSchema)]
pub struct CatalogBrandMeta {
    pub slug: &'static str,
    pub category_id: &'static str,
    pub name_ar: &'static str,
    pub name_en: &'static str,
    pub aliases: &'static [&'static str],
    pub is_api_brand: bool,
}

#[derive(Debug, Clone, Serialize, utoipa::ToSchema)]
pub struct CatalogRegistryResponse {
    pub categories: Vec<CatalogCategoryMeta>,
    pub brands: Vec<CatalogBrandMeta>,
}

pub const VERIFIED_CATEGORIES: &[CatalogCategoryMeta] = &[
    CatalogCategoryMeta {
        id: "ai",
        name_ar: "الذكاء الاصطناعي",
        name_en: "AI",
        kind: "apps",
        order: 1,
    },
    CatalogCategoryMeta {
        id: "api",
        name_ar: "مفاتيح وأرصدة API",
        name_en: "API Keys & Credits",
        kind: "api",
        order: 2,
    },
    CatalogCategoryMeta {
        id: "entertainment",
        name_ar: "الترفيه",
        name_en: "Entertainment",
        kind: "apps",
        order: 3,
    },
    CatalogCategoryMeta {
        id: "music",
        name_ar: "الموسيقى",
        name_en: "Music",
        kind: "apps",
        order: 4,
    },
    CatalogCategoryMeta {
        id: "design",
        name_ar: "التصميم والإبداع",
        name_en: "Design & Creativity",
        kind: "apps",
        order: 5,
    },
    CatalogCategoryMeta {
        id: "productivity",
        name_ar: "الإنتاجية",
        name_en: "Productivity",
        kind: "apps",
        order: 6,
    },
    CatalogCategoryMeta {
        id: "learning",
        name_ar: "التعلّم",
        name_en: "Learning",
        kind: "apps",
        order: 7,
    },
    CatalogCategoryMeta {
        id: "security",
        name_ar: "الأمان والخصوصية",
        name_en: "Security & Privacy",
        kind: "apps",
        order: 8,
    },
];

pub const VERIFIED_BRANDS: &[CatalogBrandMeta] = &[
    CatalogBrandMeta {
        slug: "chatgpt",
        category_id: "ai",
        name_ar: "ChatGPT",
        name_en: "ChatGPT",
        aliases: &["chatgpt plus", "chatgpt-plus", "openai plus", "gpt plus"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "api-gpt",
        category_id: "api",
        name_ar: "API GPT",
        name_en: "API GPT",
        aliases: &["codex-astra-api", "openai-api", "api gpt", "codex"],
        is_api_brand: true,
    },
    CatalogBrandMeta {
        slug: "anthropic-api",
        category_id: "api",
        name_ar: "Anthropic API",
        name_en: "Anthropic API",
        aliases: &["anthropic", "claude-api", "claude api"],
        is_api_brand: true,
    },
    CatalogBrandMeta {
        slug: "deepseek-api",
        category_id: "api",
        name_ar: "DeepSeek API",
        name_en: "DeepSeek API",
        aliases: &["deepseek api", "deepseek"],
        is_api_brand: true,
    },
    CatalogBrandMeta {
        slug: "qwen-api",
        category_id: "api",
        name_ar: "Qwen API",
        name_en: "Qwen API",
        aliases: &["qwen", "qwen api"],
        is_api_brand: true,
    },
    CatalogBrandMeta {
        slug: "muse-ai",
        category_id: "ai",
        name_ar: "Muse AI",
        name_en: "Muse AI",
        aliases: &["muse ai", "muse_buff", "muse token"],
        is_api_brand: true,
    },
    CatalogBrandMeta {
        slug: "claude",
        category_id: "ai",
        name_ar: "Claude",
        name_en: "Claude",
        aliases: &["claude-pro", "claude pro"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "gemini",
        category_id: "ai",
        name_ar: "Gemini",
        name_en: "Gemini",
        aliases: &["google-gemini", "gemini pro", "gemini advanced"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "cursor",
        category_id: "ai",
        name_ar: "Cursor",
        name_en: "Cursor",
        aliases: &["cursor pro", "cursor ai"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "grok",
        category_id: "ai",
        name_ar: "Grok",
        name_en: "Grok",
        aliases: &["grok ai", "supergrok"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "perplexity",
        category_id: "ai",
        name_ar: "Perplexity",
        name_en: "Perplexity",
        aliases: &["perplexity pro"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "github-copilot",
        category_id: "ai",
        name_ar: "GitHub Copilot",
        name_en: "GitHub Copilot",
        aliases: &["copilot"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "elevenlabs",
        category_id: "ai",
        name_ar: "ElevenLabs",
        name_en: "ElevenLabs",
        aliases: &["eleven labs"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "midjourney",
        category_id: "ai",
        name_ar: "Midjourney",
        name_en: "Midjourney",
        aliases: &["midjourney"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "veo3",
        category_id: "ai",
        name_ar: "Veo 3",
        name_en: "Veo 3",
        aliases: &["veo3-x20", "veo 3"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "kimi",
        category_id: "ai",
        name_ar: "Kimi",
        name_en: "Kimi",
        aliases: &["kimi ai"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "manus",
        category_id: "ai",
        name_ar: "Manus",
        name_en: "Manus",
        aliases: &["manus ai"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "genspark",
        category_id: "ai",
        name_ar: "Genspark",
        name_en: "Genspark",
        aliases: &["genspark"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "lovable",
        category_id: "ai",
        name_ar: "Lovable",
        name_en: "Lovable",
        aliases: &["lovable dev"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "runway",
        category_id: "ai",
        name_ar: "Runway",
        name_en: "Runway",
        aliases: &["runwayml"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "heygen",
        category_id: "ai",
        name_ar: "HeyGen",
        name_en: "HeyGen",
        aliases: &["heygen"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "kling",
        category_id: "ai",
        name_ar: "Kling",
        name_en: "Kling",
        aliases: &["kling ai"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "minimax",
        category_id: "ai",
        name_ar: "MiniMax",
        name_en: "MiniMax",
        aliases: &["hailuo"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "higgsfield",
        category_id: "ai",
        name_ar: "Higgsfield",
        name_en: "Higgsfield",
        aliases: &["higgfield"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "wispr-flow",
        category_id: "ai",
        name_ar: "Wispr Flow",
        name_en: "Wispr Flow",
        aliases: &["wispr"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "canva",
        category_id: "design",
        name_ar: "Canva",
        name_en: "Canva",
        aliases: &["canva-pro", "canva pro", "canva edu"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "capcut",
        category_id: "design",
        name_ar: "CapCut",
        name_en: "CapCut",
        aliases: &["capcut pro"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "adobe",
        category_id: "design",
        name_ar: "Adobe Creative Cloud",
        name_en: "Adobe Creative Cloud",
        aliases: &["adobe-creative-cloud", "adobe cc"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "adobe-photoshop",
        category_id: "design",
        name_ar: "أدوبي فوتوشوب",
        name_en: "Adobe Photoshop",
        aliases: &["photoshop"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "adobe-illustrator",
        category_id: "design",
        name_ar: "أدوبي إليستريتور",
        name_en: "Adobe Illustrator",
        aliases: &["illustrator"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "figma",
        category_id: "design",
        name_ar: "Figma",
        name_en: "Figma",
        aliases: &["figma pro"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "autodesk",
        category_id: "design",
        name_ar: "Autodesk",
        name_en: "Autodesk",
        aliases: &["autocad", "autodesk"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "freepik",
        category_id: "design",
        name_ar: "Freepik",
        name_en: "Freepik",
        aliases: &["freepik premium"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "dreamina",
        category_id: "design",
        name_ar: "Dreamina",
        name_en: "Dreamina",
        aliases: &["dreamina"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "openart",
        category_id: "design",
        name_ar: "OpenArt",
        name_en: "OpenArt",
        aliases: &["openart"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "meitu",
        category_id: "design",
        name_ar: "Meitu",
        name_en: "Meitu",
        aliases: &["meitu"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "wink",
        category_id: "design",
        name_ar: "Wink",
        name_en: "Wink",
        aliases: &["wink vip"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "xingtu",
        category_id: "design",
        name_ar: "Xingtu",
        name_en: "Xingtu",
        aliases: &["xingtu"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "netflix",
        category_id: "entertainment",
        name_ar: "Netflix",
        name_en: "Netflix",
        aliases: &["netflix premium", "نتفليكس"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "youtube",
        category_id: "entertainment",
        name_ar: "YouTube Premium",
        name_en: "YouTube Premium",
        aliases: &["youtube-premium", "youtube"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "disney-plus",
        category_id: "entertainment",
        name_ar: "Disney+",
        name_en: "Disney+",
        aliases: &["disney"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "prime-video",
        category_id: "entertainment",
        name_ar: "برايم فيديو",
        name_en: "Prime Video",
        aliases: &["amazon prime"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "crunchyroll",
        category_id: "entertainment",
        name_ar: "Crunchyroll",
        name_en: "Crunchyroll",
        aliases: &["crunchyroll"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "discord",
        category_id: "entertainment",
        name_ar: "Discord",
        name_en: "Discord",
        aliases: &["discord nitro"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "apple",
        category_id: "entertainment",
        name_ar: "Apple",
        name_en: "Apple",
        aliases: &["apple tv", "apple one", "apple music", "popcorn-club"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "tiktok",
        category_id: "entertainment",
        name_ar: "TikTok",
        name_en: "TikTok",
        aliases: &["tiktok"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "facebook",
        category_id: "entertainment",
        name_ar: "Facebook",
        name_en: "Facebook",
        aliases: &["facebook"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "spotify",
        category_id: "music",
        name_ar: "Spotify",
        name_en: "Spotify",
        aliases: &["spotify premium"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "suno",
        category_id: "music",
        name_ar: "Suno",
        name_en: "Suno",
        aliases: &["suno ai"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "notion",
        category_id: "productivity",
        name_ar: "Notion",
        name_en: "Notion",
        aliases: &["notion plus"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "microsoft-365",
        category_id: "productivity",
        name_ar: "Microsoft 365",
        name_en: "Microsoft 365",
        aliases: &["microsoft-office", "office 365"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "google-one",
        category_id: "productivity",
        name_ar: "Google One",
        name_en: "Google One",
        aliases: &["google one", "gdrive"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "icloud",
        category_id: "productivity",
        name_ar: "iCloud",
        name_en: "iCloud",
        aliases: &["icloud+"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "windows",
        category_id: "productivity",
        name_ar: "Windows",
        name_en: "Windows",
        aliases: &["windows 11", "windows 10"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "gmail",
        category_id: "productivity",
        name_ar: "Gmail",
        name_en: "Gmail",
        aliases: &["gmail", "google workspace"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "outlook",
        category_id: "productivity",
        name_ar: "Outlook",
        name_en: "Outlook",
        aliases: &["outlook", "hotmail"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "telegram",
        category_id: "productivity",
        name_ar: "Telegram Premium",
        name_en: "Telegram Premium",
        aliases: &["tele", "telegram stars", "telegram premium"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "zoom",
        category_id: "productivity",
        name_ar: "Zoom",
        name_en: "Zoom",
        aliases: &["zoom pro"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "linkedin",
        category_id: "productivity",
        name_ar: "LinkedIn",
        name_en: "LinkedIn",
        aliases: &["linkedin premium"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "gamma",
        category_id: "productivity",
        name_ar: "Gamma",
        name_en: "Gamma",
        aliases: &["gamma app"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "n8n",
        category_id: "productivity",
        name_ar: "n8n",
        name_en: "n8n",
        aliases: &["n8n"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "replit",
        category_id: "productivity",
        name_ar: "Replit",
        name_en: "Replit",
        aliases: &["replit core"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "railway",
        category_id: "productivity",
        name_ar: "Railway",
        name_en: "Railway",
        aliases: &["railway"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "duolingo",
        category_id: "learning",
        name_ar: "Duolingo",
        name_en: "Duolingo",
        aliases: &["duolingo super"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "coursera",
        category_id: "learning",
        name_ar: "Coursera",
        name_en: "Coursera",
        aliases: &["coursera-plus"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "quizlet",
        category_id: "learning",
        name_ar: "Quizlet",
        name_en: "Quizlet",
        aliases: &["quizlet plus"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "scribd",
        category_id: "learning",
        name_ar: "Scribd",
        name_en: "Scribd",
        aliases: &["scribd"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "nordvpn",
        category_id: "security",
        name_ar: "NordVPN",
        name_en: "NordVPN",
        aliases: &["nord vpn"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "expressvpn",
        category_id: "security",
        name_ar: "ExpressVPN",
        name_en: "ExpressVPN",
        aliases: &["express vpn"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "surfshark",
        category_id: "security",
        name_ar: "Surfshark",
        name_en: "Surfshark",
        aliases: &["surfshark"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "proton",
        category_id: "security",
        name_ar: "Proton",
        name_en: "Proton",
        aliases: &["proton-vpn", "proton-mail"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "hma-vpn",
        category_id: "security",
        name_ar: "HMA VPN",
        name_en: "HMA VPN",
        aliases: &["hma"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "gpm-login",
        category_id: "security",
        name_ar: "GPM Login",
        name_en: "GPM Login",
        aliases: &["gpm"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "1password",
        category_id: "security",
        name_ar: "1Password",
        name_en: "1Password",
        aliases: &["1password"],
        is_api_brand: false,
    },
    CatalogBrandMeta {
        slug: "bitwarden",
        category_id: "security",
        name_ar: "Bitwarden",
        name_en: "Bitwarden",
        aliases: &["bitwarden"],
        is_api_brand: false,
    },
];

pub fn find_verified_brand(slug: &str) -> Option<&'static CatalogBrandMeta> {
    let target = slug.trim().to_ascii_lowercase();
    VERIFIED_BRANDS
        .iter()
        .find(|b| b.slug == target || b.aliases.iter().any(|a| a.eq_ignore_ascii_case(&target)))
}

pub fn suggest_brand_for_offer(
    name: &str,
    description: Option<&str>,
    classification: OfferClassification,
) -> Option<&'static CatalogBrandMeta> {
    let haystack = format!(
        "{} {}",
        name.to_ascii_lowercase(),
        description.unwrap_or_default().to_ascii_lowercase()
    );

    let prefer_api = classification == OfferClassification::ApiProxyService;

    // Prefer exact/longest matching alias so e.g. "ChatGPT Plus" -> "chatgpt" and "Muse Buff" -> "muse-ai".
    let mut best: Option<(&'static CatalogBrandMeta, usize)> = None;
    for brand in VERIFIED_BRANDS {
        if prefer_api && !brand.is_api_brand && !haystack.contains(brand.slug) {
            continue;
        }
        let mut matched_len = 0usize;
        if haystack.contains(brand.slug) {
            matched_len = matched_len.max(brand.slug.len());
        }
        for alias in brand.aliases {
            let clean = alias.to_ascii_lowercase();
            if clean.len() >= 3 && haystack.contains(&clean) {
                matched_len = matched_len.max(clean.len());
            }
        }
        if haystack.contains(&brand.name_en.to_ascii_lowercase()) {
            matched_len = matched_len.max(brand.name_en.len());
        }
        if matched_len > 0 {
            let bonus = if brand.is_api_brand == prefer_api {
                10
            } else {
                0
            };
            let score = matched_len + bonus;
            if best.is_none_or(|(_, prev)| score > prev) {
                best = Some((brand, score));
            }
        }
    }

    best.map(|(b, _)| b)
}
