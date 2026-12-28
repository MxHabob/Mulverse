import type {
  EditorialPost,
  JobPosting,
  MediaAsset,
  MediaCategory,
  MediaTag,
} from "@mulverse/sdk";

export type EditorialBlock =
  | { id: string; type: "paragraph"; text: string }
  | { id: string; type: "heading"; level: 2 | 3; text: string }
  | { id: string; type: "quote"; text: string; attribution?: string }
  | {
      id: string;
      type: "callout";
      title?: string;
      text: string;
      tone?: "info" | "accent" | "warning";
    }
  | { id: string; type: "code"; language: string; code: string }
  | { id: string; type: "image"; url: string; alt: string; caption?: string }
  | { id: string; type: "video"; url: string; caption?: string }
  | { id: string; type: "product_card"; productSlug: string; note?: string }
  | { id: string; type: "divider" };

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || "https://api.mulverse.com"
).replace(/\/+$/, "");

export const FALLBACK_CATEGORIES: MediaCategory[] = [
  {
    id: "c1000000-0000-0000-0000-000000000001",
    slug: "news",
    name_en: "News",
    name_ar: "الأخبار",
    description_en: "Official company news and global updates.",
    description_ar: "أخبار الشركة الرسمية والتحديثات العالمية.",
    sort_order: 1,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "c1000000-0000-0000-0000-000000000002",
    slug: "product-announcements",
    name_en: "Product Announcements",
    name_ar: "إعلانات المنتجات",
    description_en: "Major releases, capabilities, and ecosystem launches.",
    description_ar: "الإطلاقات الكبرى والقدرات الجديدة لمنظومة منتجات مولفيرس.",
    sort_order: 2,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "c1000000-0000-0000-0000-000000000003",
    slug: "research-innovation",
    name_en: "Research & Innovation",
    name_ar: "الأبحاث والابتكار",
    description_en:
      "Applied AI, distributed systems, and frontier engineering research.",
    description_ar:
      "أبحاث الذكاء الاصطناعي التطبيقي والأنظمة الموزعة والابتكار التقني.",
    sort_order: 3,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "c1000000-0000-0000-0000-000000000004",
    slug: "engineering",
    name_en: "Engineering",
    name_ar: "الهندسة التقنية",
    description_en: "Architecture deep-dives, reliability, and performance.",
    description_ar: "تعمّق في المعمارية البرمجية، الاعتمادية، وهندسة الأداء.",
    sort_order: 4,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "c1000000-0000-0000-0000-000000000005",
    slug: "stories",
    name_en: "Stories",
    name_ar: "قصص وتجارب",
    description_en:
      "Customer impact, field deployments, and builder perspectives.",
    description_ar: "قصص الأثر الميداني وتجارب الشركاء والمطورين.",
    sort_order: 5,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "c1000000-0000-0000-0000-000000000006",
    slug: "events",
    name_en: "Events",
    name_ar: "الفعاليات",
    description_en:
      "Keynotes, summits, developer sessions, and global appearances.",
    description_ar: "المؤتمرات، القمم التقنية، ولقاءات المطورين.",
    sort_order: 6,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "c1000000-0000-0000-0000-000000000007",
    slug: "media-resources",
    name_en: "Media Resources",
    name_ar: "الموارد الإعلامية",
    description_en:
      "Press releases, executive statements, and official brand kits.",
    description_ar: "البيانات الصحفية والمواد الرسمية للهوية البصرية.",
    sort_order: 7,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
];

export const FALLBACK_TAGS: MediaTag[] = [
  {
    id: "t1000000-0000-0000-0000-000000000001",
    slug: "ai",
    name_en: "AI",
    name_ar: "الذكاء الاصطناعي",
    created_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "t1000000-0000-0000-0000-000000000002",
    slug: "infrastructure",
    name_en: "Infrastructure",
    name_ar: "البنية التحتية",
    created_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "t1000000-0000-0000-0000-000000000003",
    slug: "education",
    name_en: "Education",
    name_ar: "التعليم",
    created_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "t1000000-0000-0000-0000-000000000004",
    slug: "security",
    name_en: "Security",
    name_ar: "الأمن السيبراني",
    created_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "t1000000-0000-0000-0000-000000000005",
    slug: "design",
    name_en: "Design",
    name_ar: "التصميم",
    created_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "t1000000-0000-0000-0000-000000000006",
    slug: "enterprise",
    name_en: "Enterprise",
    name_ar: "المؤسسات",
    created_at: "2026-01-01T00:00:00Z",
  },
];

export const FALLBACK_POSTS: EditorialPost[] = [
  {
    id: "p1000000-0000-0000-0000-000000000001",
    slug: "mulverse-unified-platform-architecture-2026",
    post_type: "announcement",
    category_id: "c1000000-0000-0000-0000-000000000002",
    status: "published",
    featured: true,
    title_en: "Introducing the Unified MULVERSE Platform Architecture",
    title_ar: "إطلاق البنية الموحدة لمنصة مولفيرس 2026",
    subtitle_en:
      "One cryptographic identity, licensing, and telemetry fabric across every MULVERSE product.",
    subtitle_ar:
      "نسيج موحّد للهوية والتراخيص والاعتمادية عبر جميع منتجات مولفيرس.",
    excerpt_en:
      "How MULVERSE unifies Orbis, Authen, Safar, Pharsy, and Mlivent on a Rust-powered control plane with offline-capable Ed25519 licensing.",
    excerpt_ar:
      "كيف توحّد مولفيرس منتجات أوربيس وأوثين وسفر وفارسي ومليفنت عبر نواة تحكم مبنية بلغة Rust وتوقيعات Ed25519.",
    body_json_en: JSON.stringify([
      {
        id: "b1",
        type: "paragraph",
        text: "Today we are sharing the next chapter of MULVERSE: a unified corporate and technical platform engineered to power multi-product scale without sacrificing local-first speed or cryptographic certainty.",
      },
      {
        id: "b2",
        type: "heading",
        level: 2,
        text: "Built for Multi-Product Scale",
      },
      {
        id: "b3",
        type: "paragraph",
        text: "Across education, healthcare, identity, commerce, and travel, every MULVERSE application shares a single source of truth for entitlements, deployments, and editorial governance.",
      },
      {
        id: "b4",
        type: "callout",
        title: "Cryptographic Certainty",
        text: "All offline and edge deployments verify signed Ed25519 entitlement payloads with zero central latency.",
        tone: "accent",
      },
      {
        id: "b5",
        type: "product_card",
        productSlug: "orbis",
        note: "Orbis is the flagship institutional operating system running on the unified fabric.",
      },
    ]),
    body_json_ar: JSON.stringify([
      {
        id: "b1",
        type: "paragraph",
        text: "نشارك اليوم المرحلة الجديدة من مولفيرس: بنية مؤسسية وتقنية موحدة صُممت لتشغيل منظومة منتجات متعددة بسرعة محلية فائقة وموثوقية تشفيرية عالية.",
      },
      {
        id: "b2",
        type: "heading",
        level: 2,
        text: "مصممة للتوسع عبر منتجات متعددة",
      },
      {
        id: "b3",
        type: "paragraph",
        text: "من التعليم والرعاية الصحية إلى الهوية والتجارة والسفر، تعتمد جميع تطبيقات مولفيرس على نواة واحدة لإدارة الصلاحيات والتشغيل.",
      },
      {
        id: "b4",
        type: "callout",
        title: "موثوقية تشفيرية",
        text: "تتحقق البيئات الميدانية من التراخيص الموقّعة بخوارزمية Ed25519 محلياً دون الحاجة لاتصال دائم.",
        tone: "accent",
      },
      {
        id: "b5",
        type: "product_card",
        productSlug: "orbis",
        note: "أوربيس هو نظام التشغيل المؤسسي الرائد المبني على هذه البنية.",
      },
    ]),
    cover_asset_id: null,
    video_url: null,
    author_employee_id: null,
    reviewer_employee_id: null,
    product_slug: "orbis",
    event_start_at: null,
    event_end_at: null,
    event_location: null,
    seo_title_en: null,
    seo_title_ar: null,
    seo_description_en: null,
    seo_description_ar: null,
    og_image_url: "/brand/mulverse-og.png",
    reading_time_minutes: 4,
    published_at: "2026-12-15T10:00:00Z",
    scheduled_at: null,
    tag_ids: [
      "t1000000-0000-0000-0000-000000000002",
      "t1000000-0000-0000-0000-000000000006",
    ],
    created_at: "2026-12-15T10:00:00Z",
    updated_at: "2026-12-15T10:00:00Z",
  },
  {
    id: "p1000000-0000-0000-0000-000000000002",
    slug: "zero-trust-offline-licensing-rust-ed25519",
    post_type: "engineering",
    category_id: "c1000000-0000-0000-0000-000000000004",
    status: "published",
    featured: false,
    title_en: "Engineering Zero-Trust Offline Licensing with Rust and Ed25519",
    title_ar: "هندسة التراخيص الميدانية الآمنة باستخدام Rust و Ed25519",
    subtitle_en:
      "How we designed deterministic entitlement verification for sovereign and air-gapped institutions.",
    subtitle_ar:
      "كيف صممنا تحققاً حتمياً للصلاحيات في المؤسسات والبيئات المعزولة عن الشبكة.",
    excerpt_en:
      "A deep dive into our cryptographic key rotation, clock-skew tolerance, and Rust control plane.",
    excerpt_ar:
      "نظرة هندسية معمّقة في تدوير المفاتيح، حماية التوقيت، ونواة التحكم المبنية بلغة Rust.",
    body_json_en: JSON.stringify([
      {
        id: "e1",
        type: "paragraph",
        text: "Schools, hospitals, and enterprise campuses cannot afford downtime when an internet link drops. Our licensing engine treats offline operation as a first-class invariant.",
      },
      {
        id: "e2",
        type: "code",
        language: "rust",
        code: "pub struct SignedEntitlement {\n    pub payload_b64: String,\n    pub signature_b64: String,\n    pub key_id: Uuid,\n}",
      },
      {
        id: "e3",
        type: "paragraph",
        text: "By separating key generation from verification, edge nodes only ever hold public keys while the central Rust platform rotates signing keys seamlessly.",
      },
    ]),
    body_json_ar: JSON.stringify([
      {
        id: "e1",
        type: "paragraph",
        text: "لا يمكن للمدارس والمستشفيات والمؤسسات التوقف عند انقطاع الاتصال. لذلك يعامل محرك التراخيص لدينا التشغيل المحلي كأولوية قصوى.",
      },
      {
        id: "e2",
        type: "code",
        language: "rust",
        code: "pub struct SignedEntitlement {\n    pub payload_b64: String,\n    pub signature_b64: String,\n    pub key_id: Uuid,\n}",
      },
      {
        id: "e3",
        type: "paragraph",
        text: "عبر فصل التوقيع عن التحقق، تحتفظ العقد الطرفية بالمفاتيح العامة فقط بينما تدير المنصة المركزية تدوير المفاتيح بسلاسة.",
      },
    ]),
    cover_asset_id: null,
    video_url: null,
    author_employee_id: null,
    reviewer_employee_id: null,
    product_slug: "authen",
    event_start_at: null,
    event_end_at: null,
    event_location: null,
    seo_title_en: null,
    seo_title_ar: null,
    seo_description_en: null,
    seo_description_ar: null,
    og_image_url: "/brand/mulverse-og.png",
    reading_time_minutes: 6,
    published_at: "2026-12-10T09:00:00Z",
    scheduled_at: null,
    tag_ids: [
      "t1000000-0000-0000-0000-000000000004",
      "t1000000-0000-0000-0000-000000000002",
    ],
    created_at: "2026-12-10T09:00:00Z",
    updated_at: "2026-12-10T09:00:00Z",
  },
  {
    id: "p1000000-0000-0000-0000-000000000003",
    slug: "applied-ai-curriculum-intelligence-orbis",
    post_type: "research",
    category_id: "c1000000-0000-0000-0000-000000000003",
    status: "published",
    featured: false,
    title_en:
      "Applied AI for Bilingual Curriculum & Institutional Intelligence",
    title_ar:
      "أبحاث الذكاء الاصطناعي التطبيقي للمناهج ثنائية اللغة والذكاء المؤسسي",
    subtitle_en:
      "Research notes on structured Arabic-English semantic alignment in Orbis.",
    subtitle_ar:
      "أوراق بحثية حول المواءمة الدلالية بين العربية والإنجليزية في منصة أوربيس.",
    excerpt_en:
      "Exploring deterministic evaluation and human-in-the-loop workflows for academic operations.",
    excerpt_ar:
      "استكشاف التقييم الحتمي وسير العمل المدعوم بالبشر في العمليات الأكاديمية.",
    body_json_en: JSON.stringify([
      {
        id: "r1",
        type: "paragraph",
        text: "MULVERSE Research focuses on practical, verifiable intelligence that augments institutional operators rather than replacing human judgment.",
      },
      {
        id: "r2",
        type: "quote",
        text: "Reliability in applied AI means every generated artifact is traceable, auditable, and reversible.",
        attribution: "MULVERSE Research Group",
      },
    ]),
    body_json_ar: JSON.stringify([
      {
        id: "r1",
        type: "paragraph",
        text: "تركز أبحاث مولفيرس على الذكاء العملي القابل للتحقق والذي يعزز قدرات المشغلين في المؤسسات.",
      },
      {
        id: "r2",
        type: "quote",
        text: "الاعتمادية في الذكاء الاصطناعي تعني أن كل مخرج قابل للتتبع والتدقيق والمراجعة.",
        attribution: "مجموعة أبحاث مولفيرس",
      },
    ]),
    cover_asset_id: null,
    video_url: null,
    author_employee_id: null,
    reviewer_employee_id: null,
    product_slug: "orbis",
    event_start_at: null,
    event_end_at: null,
    event_location: null,
    seo_title_en: null,
    seo_title_ar: null,
    seo_description_en: null,
    seo_description_ar: null,
    og_image_url: "/brand/mulverse-og.png",
    reading_time_minutes: 5,
    published_at: "2026-12-01T12:00:00Z",
    scheduled_at: null,
    tag_ids: [
      "t1000000-0000-0000-0000-000000000001",
      "t1000000-0000-0000-0000-000000000003",
    ],
    created_at: "2026-12-01T12:00:00Z",
    updated_at: "2026-12-01T12:00:00Z",
  },
];

export const FALLBACK_JOBS: JobPosting[] = [
  {
    id: "j1000000-0000-0000-0000-000000000001",
    slug: "staff-systems-engineer-rust",
    title_en: "Staff Systems Engineer (Rust & Distributed Control Planes)",
    title_ar: "مهندس أنظمة أول (Rust والأنظمة الموزعة)",
    department_id: null,
    location_en: "Riyadh · Hybrid / Global Remote",
    location_ar: "الرياض · هجين / عن بُعد",
    employment_type: "full_time",
    work_mode: "hybrid",
    summary_en:
      "Architect high-throughput licensing, identity, and edge-sync services powering MULVERSE products.",
    summary_ar:
      "تصميم وبناء خدمات التراخيص والهوية والمزامنة الطرفية عالية الأداء لمنظومة منتجات مولفيرس.",
    description_json_en: JSON.stringify([
      {
        type: "paragraph",
        text: "Join our Core Engineering team to scale the Rust/Axum/SeaORM platform.",
      },
    ]),
    description_json_ar: JSON.stringify([
      {
        type: "paragraph",
        text: "انضم إلى فريق الهندسة الأساسية لتطوير منصة Rust وAxum وPostgreSQL.",
      },
    ]),
    requirements_en:
      "5+ years with systems programming (Rust/Go/C++), PostgreSQL, cryptography fundamentals.",
    requirements_ar:
      "خبرة 5+ سنوات في هندسة الأنظمة (Rust/Go/C++) وقواعد بيانات PostgreSQL.",
    status: "open",
    hiring_manager_employee_id: null,
    published_at: "2026-12-01T00:00:00Z",
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "j1000000-0000-0000-0000-000000000002",
    slug: "senior-product-designer-systems",
    title_en: "Senior Product Designer (Design Systems & Spatial UI)",
    title_ar: "مصمم منتجات أول (أنظمة التصميم والواجهات التفاعلية)",
    department_id: null,
    location_en: "Riyadh · Hybrid",
    location_ar: "الرياض · عمل هجين",
    employment_type: "full_time",
    work_mode: "hybrid",
    summary_en:
      "Shape precision bilingual interfaces across MULVERSE enterprise software and web experiences.",
    summary_ar:
      "تصميم واجهات دقيقة ثنائية اللغة عبر برمجيات مولفيرس المؤسسية وتجارب الويب.",
    description_json_en: JSON.stringify([
      {
        type: "paragraph",
        text: "Craft clear, high-density tools and editorial experiences.",
      },
    ]),
    description_json_ar: JSON.stringify([
      {
        type: "paragraph",
        text: "ابتكار واجهات احترافية وتجارب تحريرية متكاملة.",
      },
    ]),
    requirements_en:
      "Strong portfolio in SaaS/developer tools, bilingual EN/AR typography, Figma & web motion.",
    requirements_ar:
      "خبرة قوية في تصميم أدوات المؤسسات والطباعة ثنائية اللغة العربية والإنجليزية.",
    status: "open",
    hiring_manager_employee_id: null,
    published_at: "2026-12-05T00:00:00Z",
    created_at: "2026-12-05T00:00:00Z",
    updated_at: "2026-12-05T00:00:00Z",
  },
];

export const FALLBACK_PRESS_ASSETS: MediaAsset[] = [
  {
    id: "a1000000-0000-0000-0000-000000000001",
    title_en: "MULVERSE Primary Wordmark & Icon (SVG)",
    title_ar: "شعار مولفيرس الرئيسي والأيقونة (SVG)",
    alt_en: "MULVERSE official SVG logo",
    alt_ar: "شعار مولفيرس الرسمي بصيغة SVG",
    caption_en: "Vector master mark for dark and light surfaces.",
    caption_ar: "الشعار المتجهي الرسمي للاستخدامات الرقمية والطباعية.",
    kind: "logo",
    mime_type: "image/svg+xml",
    url: "/brand/mulverse-favicon.svg",
    thumbnail_url: "/brand/mulverse-favicon.svg",
    file_size_bytes: null,
    width: null,
    height: null,
    duration_seconds: null,
    is_press_asset: true,
    press_category: "logo",
    uploaded_by_employee_id: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "a1000000-0000-0000-0000-000000000002",
    title_en: "MULVERSE Brand Icon (512px PNG)",
    title_ar: "أيقونة مولفيرس الرسمية (512px PNG)",
    alt_en: "MULVERSE 512px icon",
    alt_ar: "أيقونة مولفيرس بدقة 512 بكسل",
    caption_en: "High-resolution square icon for press & partner directories.",
    caption_ar: "أيقونة عالية الدقة للصحافة والشركاء.",
    kind: "logo",
    mime_type: "image/png",
    url: "/brand/mulverse-icon-512.png",
    thumbnail_url: "/brand/mulverse-icon-512.png",
    file_size_bytes: null,
    width: 512,
    height: 512,
    duration_seconds: null,
    is_press_asset: true,
    press_category: "logo",
    uploaded_by_employee_id: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "a1000000-0000-0000-0000-000000000003",
    title_en: "MULVERSE Official Press Banner (OG 1200x630)",
    title_ar: "البانر الصحفي الرسمي لمولفيرس (1200x630)",
    alt_en: "MULVERSE official press banner",
    alt_ar: "البانر الصحفي الرسمي لمولفيرس",
    caption_en: "Official editorial cover artwork.",
    caption_ar: "الغلاف الإعلامي الرسمي لشركة مولفيرس.",
    kind: "image",
    mime_type: "image/png",
    url: "/brand/mulverse-og.png",
    thumbnail_url: "/brand/mulverse-og.png",
    file_size_bytes: null,
    width: 1200,
    height: 630,
    duration_seconds: null,
    is_press_asset: true,
    press_category: "brand_guideline",
    uploaded_by_employee_id: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
];

const CACHE_TTL_MS = 60_000;
const responseCache = new Map<string, { expiresAt: number; data: unknown }>();

async function fetchJson<T>(path: string, fallback: T): Promise<T> {
  const now = Date.now();
  const cached = responseCache.get(path);
  if (cached && cached.expiresAt > now) {
    return cached.data as T;
  }

  try {
    const res = await fetch(`${API_BASE}/api/v1/public${path}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return fallback;
    const data = (await res.json()) as T;
    if (
      Array.isArray(data) &&
      data.length === 0 &&
      Array.isArray(fallback) &&
      fallback.length > 0
    ) {
      return fallback;
    }
    responseCache.set(path, { expiresAt: now + CACHE_TTL_MS, data });
    return data;
  } catch {
    return fallback;
  }
}

export async function getPublicCategories(): Promise<MediaCategory[]> {
  return fetchJson("/media/categories", FALLBACK_CATEGORIES);
}

export async function getPublicTags(): Promise<MediaTag[]> {
  return fetchJson("/media/tags", FALLBACK_TAGS);
}

export async function getPublicPosts(params?: {
  category?: string;
  post_type?: string;
  tag?: string;
  search?: string;
}): Promise<EditorialPost[]> {
  const qs = new URLSearchParams();
  if (params?.category) qs.set("category", params.category);
  if (params?.post_type) qs.set("post_type", params.post_type);
  if (params?.tag) qs.set("tag", params.tag);
  if (params?.search) qs.set("search", params.search);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const posts = await fetchJson<EditorialPost[]>(
    `/media/posts${suffix}`,
    FALLBACK_POSTS,
  );
  return posts;
}

export async function getPublicPostBySlug(
  slug: string,
): Promise<EditorialPost | null> {
  try {
    const res = await fetch(
      `${API_BASE}/api/v1/public/media/posts/${encodeURIComponent(slug)}`,
      { headers: { Accept: "application/json" } },
    );
    if (res.ok) return (await res.json()) as EditorialPost;
  } catch {
    // fallback below
  }
  return FALLBACK_POSTS.find((p) => p.slug === slug) ?? null;
}

export async function getPublicPressAssets(): Promise<MediaAsset[]> {
  return fetchJson("/media/press-assets", FALLBACK_PRESS_ASSETS);
}

export async function getPublicJobs(): Promise<JobPosting[]> {
  return fetchJson("/careers", FALLBACK_JOBS);
}

export async function submitJobApplication(
  jobId: string,
  payload: {
    full_name: string;
    email: string;
    phone?: string;
    linkedin_url?: string;
    portfolio_url?: string;
    cover_letter?: string;
  },
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(
      `${API_BASE}/api/v1/public/careers/${jobId}/apply`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { ok: false, error: err?.error?.message || "Submission failed" };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Network error. Please try again." };
  }
}

export async function submitContactInquiry(payload: {
  inquiry_type: string;
  full_name: string;
  email: string;
  company_name?: string;
  subject: string;
  message: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/public/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { ok: false, error: err?.error?.message || "Submission failed" };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Network error. Please try again." };
  }
}
