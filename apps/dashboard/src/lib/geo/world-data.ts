import { countries as locationCountries } from "@mulverse/location/countries-intl";

export interface CountryMetadata {
  alpha2: string;
  numeric: string;
  nameEn: string;
  nameAr: string;
  emoji: string;
  lat: number;
  lon: number;
  continent: string;
  region: string;
}

const arRegionNames =
  typeof Intl !== "undefined" && "DisplayNames" in Intl
    ? new Intl.DisplayNames(["ar"], { type: "region" })
    : null;

const byAlpha2 = new Map<string, CountryMetadata>();
const byNameLower = new Map<string, CountryMetadata>();

for (const entry of locationCountries) {
  const alpha2 = entry.alpha2.toUpperCase();
  const numeric = entry.numeric.padStart(3, "0");
  const lat = Number(entry.latitude);
  const lon = Number(entry.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

  let nameAr = entry.name;
  try {
    nameAr = arRegionNames?.of(alpha2) ?? entry.name;
  } catch {
    nameAr = entry.name;
  }

  const meta: CountryMetadata = {
    alpha2,
    numeric,
    nameEn: entry.name,
    nameAr,
    emoji: entry.emoji ?? "",
    lat,
    lon,
    continent: entry.continent ?? "",
    region: entry.region ?? "",
  };

  byAlpha2.set(alpha2, meta);
  byNameLower.set(entry.name.toLowerCase(), meta);
  byNameLower.set(nameAr, meta);
}

const CITY_COORDS: Record<
  string,
  { lat: number; lon: number; alpha2: string }
> = {
  riyadh: { lat: 24.7136, lon: 46.6753, alpha2: "SA" },
  الرياض: { lat: 24.7136, lon: 46.6753, alpha2: "SA" },
  jeddah: { lat: 21.4858, lon: 39.1925, alpha2: "SA" },
  جدة: { lat: 21.4858, lon: 39.1925, alpha2: "SA" },
  dammam: { lat: 26.4207, lon: 50.0888, alpha2: "SA" },
  makkah: { lat: 21.3891, lon: 39.8579, alpha2: "SA" },
  madinah: { lat: 24.5247, lon: 39.5692, alpha2: "SA" },
  khobar: { lat: 26.2172, lon: 50.1971, alpha2: "SA" },
  sanaa: { lat: 15.3694, lon: 44.191, alpha2: "YE" },
  "sana'a": { lat: 15.3694, lon: 44.191, alpha2: "YE" },
  صنعاء: { lat: 15.3694, lon: 44.191, alpha2: "YE" },
  aden: { lat: 12.7855, lon: 45.0187, alpha2: "YE" },
  عدن: { lat: 12.7855, lon: 45.0187, alpha2: "YE" },
  taiz: { lat: 13.5789, lon: 44.0219, alpha2: "YE" },
  تعز: { lat: 13.5789, lon: 44.0219, alpha2: "YE" },
  ibb: { lat: 13.9667, lon: 44.1833, alpha2: "YE" },
  إب: { lat: 13.9667, lon: 44.1833, alpha2: "YE" },
  hodeidah: { lat: 14.7978, lon: 42.9545, alpha2: "YE" },
  "al hudaydah": { lat: 14.7978, lon: 42.9545, alpha2: "YE" },
  الحديدة: { lat: 14.7978, lon: 42.9545, alpha2: "YE" },
  mukalla: { lat: 14.5425, lon: 49.1242, alpha2: "YE" },
  المكلا: { lat: 14.5425, lon: 49.1242, alpha2: "YE" },
  dhamar: { lat: 14.5426, lon: 44.4051, alpha2: "YE" },
  ذمار: { lat: 14.5426, lon: 44.4051, alpha2: "YE" },
  marib: { lat: 15.4622, lon: 45.3258, alpha2: "YE" },
  مأرب: { lat: 15.4622, lon: 45.3258, alpha2: "YE" },
  seiyun: { lat: 15.9433, lon: 48.7872, alpha2: "YE" },
  سيئون: { lat: 15.9433, lon: 48.7872, alpha2: "YE" },
  hajjah: { lat: 15.6943, lon: 43.6058, alpha2: "YE" },
  حجة: { lat: 15.6943, lon: 43.6058, alpha2: "YE" },
  amran: { lat: 15.6594, lon: 43.9439, alpha2: "YE" },
  عمران: { lat: 15.6594, lon: 43.9439, alpha2: "YE" },
  saada: { lat: 16.9402, lon: 43.7639, alpha2: "YE" },
  صعدة: { lat: 16.9402, lon: 43.7639, alpha2: "YE" },
  dhale: { lat: 13.6957, lon: 44.7314, alpha2: "YE" },
  الضالع: { lat: 13.6957, lon: 44.7314, alpha2: "YE" },
  lahij: { lat: 13.0567, lon: 44.8819, alpha2: "YE" },
  لحج: { lat: 13.0567, lon: 44.8819, alpha2: "YE" },
  abyan: { lat: 13.5833, lon: 46.1167, alpha2: "YE" },
  أبين: { lat: 13.5833, lon: 46.1167, alpha2: "YE" },
  shabwah: { lat: 14.5378, lon: 46.8317, alpha2: "YE" },
  شبوة: { lat: 14.5378, lon: 46.8317, alpha2: "YE" },
  "al bayda": { lat: 13.9852, lon: 45.5727, alpha2: "YE" },
  البيضاء: { lat: 13.9852, lon: 45.5727, alpha2: "YE" },
  dubai: { lat: 25.2048, lon: 55.2708, alpha2: "AE" },
  دبي: { lat: 25.2048, lon: 55.2708, alpha2: "AE" },
  "abu dhabi": { lat: 24.4539, lon: 54.3773, alpha2: "AE" },
  doha: { lat: 25.2854, lon: 51.531, alpha2: "QA" },
  cairo: { lat: 30.0444, lon: 31.2357, alpha2: "EG" },
  القاهرة: { lat: 30.0444, lon: 31.2357, alpha2: "EG" },
  amman: { lat: 31.9454, lon: 35.9284, alpha2: "JO" },
  kuwait: { lat: 29.3759, lon: 47.9774, alpha2: "KW" },
  manama: { lat: 26.2285, lon: 50.586, alpha2: "BH" },
  muscat: { lat: 23.588, lon: 58.3829, alpha2: "OM" },
};

export function getCountryCenter(
  alpha2: string,
): { lat: number; lon: number } | null {
  const meta = byAlpha2.get(alpha2.toUpperCase());
  if (!meta) return null;
  return { lat: meta.lat, lon: meta.lon };
}

export function resolveCustomerGeo(
  countryCode?: string | null,
  countryName?: string | null,
  city?: string | null,
): {
  code: string;
  nameEn: string;
  nameAr: string;
  emoji: string;
  lat: number;
  lon: number;
} | null {
  const code = countryCode?.trim().toUpperCase() ?? "";
  const cityKey = city?.trim().toLowerCase() ?? "";
  const countryKey = countryName?.trim().toLowerCase() ?? "";

  const cityMatch = cityKey ? CITY_COORDS[cityKey] : undefined;
  const meta =
    (code ? byAlpha2.get(code) : undefined) ??
    (countryKey ? byNameLower.get(countryKey) : undefined) ??
    (cityMatch ? byAlpha2.get(cityMatch.alpha2) : undefined);

  if (!meta && !cityMatch) return null;

  return {
    code: meta?.alpha2 ?? cityMatch?.alpha2 ?? code,
    nameEn: meta?.nameEn ?? countryName?.trim() ?? city?.trim() ?? code,
    nameAr: meta?.nameAr ?? countryName?.trim() ?? city?.trim() ?? code,
    emoji: meta?.emoji ?? "",
    lat: cityMatch?.lat ?? meta!.lat,
    lon: cityMatch?.lon ?? meta!.lon,
  };
}
