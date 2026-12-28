import { brandAssets } from "@mulverse/catalog/brands";

// Search terms also contain generic categories and features. Only these reviewed
// Arabic spellings from the registry identify a service by themselves.
const arabicNames = new Set([
  "شات جي بي تي",
  "كلود",
  "جيميني",
  "أنتي جرافيتي",
  "اليفن لابز",
  "جروك",
  "ديب سيك",
  "أدوبي",
  "كاب كت",
  "يوتيوب",
  "سبوتيفاي",
  "نتفلكس",
  "كانفا",
  "نوشن",
  "كورسور",
  "فيجما",
  "نورد في بي ان",
  "أوفيس",
  "بربلكسيتي",
  "كيمي",
  "مانوس",
  "جين سبارك",
  "لافابل",
  "ران واي",
  "هاي جين",
  "كلينج",
  "ميني ماكس",
  "هيجزفيلد",
  "ميوز",
  "أوتوديسك",
  "فري بيك",
  "دريمينا",
  "أوبن آرت",
  "ميتو",
  "وينك",
  "شينغتو",
  "كرانشي رول",
  "أبل",
  "ديسكورد",
  "تيك توك",
  "فيسبوك",
  "سونو",
  "ويندوز",
  "آي كلاود",
  "جيميل",
  "أوتلوك",
  "تيليجرام",
  "زوم",
  "لينكد إن",
  "غاما",
  "ريبليت",
  "ريلواي",
  "دولينجو",
  "كويزليت",
  "سكريبد",
  "إكسبريس في بي ان",
  "سيرف شارك",
  "بروتون",
  "كلود api",
  "جروك api",
  "جيميني api",
  "ميوز api",
  "كيرسر api",
  "كيمي api",
  "اوبن راوتر",
  "ريسند",
  "إليفن ريدر",
  "مايكروسوفت كوبايلوت",
  "جرانولا",
  "فيبي برو",
  "جين فويس",
  "برايم فيديو",
  "إكس بوكس",
  "آبل ميوزك",
  "فريمر",
  "بيكس آرت",
  "موبين",
  "ميرو",
  "آي لوف pdf",
  "جرامرلي",
  "جيت برينز",
  "لينيار",
  "ريدوايز",
  "إيرتيبل",
  "وارب",
  "جيت هب للتعليم",
  "جوجل ون",
  "كورسيرا",
  "يوديمي",
  "إي دي إكس",
  "كاهوت",
  "وورد وول",
  "سكيل شير",
  "كاسبرسكي",
  "كودكس",
  "ميسترال",
  "بيربلكسيتي api",
  "توغيذر api",
  "جاوي تي في",
  "او اس ان",
  "واتش ات",
  "ستارز بلاي",
  "بي ان سبورت",
  "أنغامي",
  "يانغو بلاي",
  "أبجد",
  "ستوري تل",
  "جيتهاب",
  "هوستنجر",
  "بوست هوق",
  "سنتري",
  "انتركوم",
  "كستمر ايو",
  "فيرسل",
  "سوبابيس",
  "كلاودفلير",
  "سلاك",
  "ليوناردو",
  "الايت موشن",
  "فوتو روم",
  "سبيتشيفاي",
  "سيدانس",
  "ميدجورني",
  "ويندسيرف",
  "كويل بوت",
  "ستيم",
  "بلايستيشن",
  "نينتندو",
  "روبلوكس",
  "اي ايه بلاي",
  "ديزني بلس",
  "اتش بي او",
  "تويتر",
  "لوكيت",
  "بيور في بي ان",
  "ادجارد",
  "اي بي فانيش",
  "افيرا",
  "يوتيوب ميوزك",
  "فد اي كيو",
  "لانغ سميث",
  "ماجيك باترنز",
  "أرايز",
  "بانغرام",
  "ميركوري",
  "سترايب أطلس",
  "بلوي",
  "هوتسبوت شيلد",
  "في تو راي",
  "تريدنج فيو",
]);

// Bare adjectives, verbs and infrastructure terms are common in other product
// titles. More specific names such as "HBO Max" and "Together AI" still match.
const ambiguousAliases = new Set([
  "max",
  "together",
  "express",
  "proxy",
  "atlas",
  "phoenix",
  "hotspot",
]);

function key(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\p{M}ـ]/gu, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// Normalize only separators and orthography. Ambiguous normalized keys are
// discarded, so registry order cannot silently decide which product wins.
const registry = new Map<string, string | null>();
let longestKey = 0;
for (const brand of brandAssets) {
  if (brand.status !== "active") continue;
  const names =
    typeof brand.name === "string" ? [brand.name] : Object.values(brand.name);
  const candidates = [
    brand.slug,
    brand.id,
    ...names,
    ...(brand.aliases ?? []),
    ...brand.searchTerms.filter((term) => arabicNames.has(term)),
  ];
  for (const candidate of candidates) {
    if (!candidate) continue;
    const normalized = key(candidate);
    if (!normalized || ambiguousAliases.has(normalized)) continue;
    const current = registry.get(normalized);
    registry.set(
      normalized,
      current === undefined || current === brand.slug ? brand.slug : null,
    );
    longestKey = Math.max(longestKey, normalized.split(" ").length);
  }
}

// Only accept an entire name with optional plan qualifiers. Arbitrary references
// in descriptions, compatibility lists and unsupported bundles are not identities.
const planWord =
  /^(?:\d+|days?|months?|hours?|years?|weeks?|mo|yr|premium|pro|plus|ultra|basic|standard|family|vip|business|student|plan|subscription|private|shared|account|yearly|monthly|annual|license|key|اشتراك|حساب|باقة|عضوية|خطة|مدة|لمدة|شهر|شهور|اشهر|شهرين|شهران|يوم|ايام|سنة|سنوات|عام|سنوي|شهري|مشترك|خاص|بريميوم|بلس|برو)$/;

export function matchRegisteredProduct(
  title: string,
  categoryHint?: string | null,
): string | null {
  const text = key(title);
  if (!text) return null;
  const words = text.split(" ");
  let start = 0;
  while (start < words.length && planWord.test(words[start])) start++;
  if (start === words.length)
    return categoryHint ? (registry.get(key(categoryHint)) ?? null) : null;

  let end = words.length;
  while (end > start && planWord.test(words[end - 1])) end--;
  if (end - start > longestKey) return null;
  // Try the most specific alias first. A plan word may also be part of
  // the registered name (PlayStation Plus, Vibi Pro, ChatGPT Plus).
  for (let i = Math.min(words.length, start + longestKey); i >= end; i--) {
    const candidate = words.slice(start, i).join(" ");
    if (registry.has(candidate)) return registry.get(candidate) ?? null;
  }
  return null;
}
