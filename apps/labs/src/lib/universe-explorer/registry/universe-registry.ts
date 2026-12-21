import type { UniverseId } from "@mulverse/universes";

export type OrbArchetype =
  | "cryo"
  | "solar"
  | "nebula"
  | "monolith"
  | "toon"
  | "quantum"
  | "organic"
  | "prism";

export type UniverseStatus = "active" | "experimental" | "prototype";

export type UniverseInteractionState =
  | "default"
  | "hover"
  | "focused"
  | "selected"
  | "entering"
  | "loading";

export type OrbConfig = {
  archetype: OrbArchetype;
  palette: {
    primary: string;
    secondary: string;
    glow: string;
  };
  distortion: {
    amplitude: number;
    frequency: number;
    speed: number;
  };
  volumetric: {
    fresnelPower: number;
    coreIntensity: number;
    rimIntensity: number;
  };
  particles: {
    count: number;
    speed: number;
    orbitRadius: number;
  };
};

export type UniverseExplorerEntry = {
  id: string;
  code: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  identityRef: UniverseId;
  status: UniverseStatus;
  position: [number, number, number];
  radius: number;
  connections: readonly string[];
  orb: OrbConfig;
  metadata: {
    category: string;
    dimension: string;
    energyIndex: string;
  };
};

/**
 * Centralized Universe Registry — named after the Doctor Strange Multiverse realms.
 */
export const UNIVERSE_EXPLORER_REGISTRY: readonly UniverseExplorerEntry[] = [
  {
    id: "earth-616",
    code: "E-616",
    name: "Earth-616",
    nameAr: "الأرض-616",
    description:
      "The Sacred Baseline Reality anchoring the Sanctums and Kamar-Taj.",
    descriptionAr: "الواقع الأساسي الذي يحتضن معابد السحرة وكامار-تاج.",
    identityRef: "master",
    status: "active",
    position: [0, -0.5, 0],
    radius: 4.4,
    connections: [
      "earth-838",
      "kamar-taj",
      "incursion-ruins",
      "darkhold-realm",
    ],
    orb: {
      archetype: "nebula",
      palette: { primary: "#102A43", secondary: "#39B5A4", glow: "#A7F3D0" },
      distortion: { amplitude: 0.18, frequency: 2.4, speed: 0.55 },
      volumetric: { fresnelPower: 2.4, coreIntensity: 1.1, rimIntensity: 1.6 },
      particles: { count: 72, speed: 0.4, orbitRadius: 6.2 },
    },
    metadata: {
      category: "Baseline Reality",
      dimension: "616",
      energyIndex: "∞",
    },
  },
  {
    id: "earth-838",
    code: "E-838",
    name: "Earth-838",
    nameAr: "الأرض-838",
    description:
      "Futuristic Illuminati universe governed by advanced memory tech and order.",
    descriptionAr:
      "كون مستقبلي متقدم يضم مقر المتنورين وتقنيات الذكريات المتطورة.",
    identityRef: "cryo-void",
    status: "active",
    position: [-14, 3.5, -6],
    radius: 3.6,
    connections: ["earth-616", "paint-universe", "cube-universe"],
    orb: {
      archetype: "cryo",
      palette: { primary: "#421D4F", secondary: "#E08C4B", glow: "#FDE68A" },
      distortion: { amplitude: 0.14, frequency: 2.8, speed: 0.45 },
      volumetric: {
        fresnelPower: 2.6,
        coreIntensity: 0.85,
        rimIntensity: 1.45,
      },
      particles: { count: 48, speed: 0.25, orbitRadius: 4.8 },
    },
    metadata: {
      category: "Illuminati / Tech",
      dimension: "838",
      energyIndex: "83.8 GW",
    },
  },
  {
    id: "darkhold-realm",
    code: "DH-01",
    name: "Darkhold Realm",
    nameAr: "عالم الداركهولد",
    description:
      "Corrupted obsidian dimension pulsing with crimson chaos magic and shadows.",
    descriptionAr: "بعد مظلم مهيب ينبض بطاقة الفوضى القرمزية والأسرار المحرّمة.",
    identityRef: "solar-ember",
    status: "active",
    position: [12, -2.5, -10],
    radius: 4.1,
    connections: ["earth-616", "wundagore", "incursion-ruins"],
    orb: {
      archetype: "solar",
      palette: { primary: "#100B16", secondary: "#E63946", glow: "#FCA5A5" },
      distortion: { amplitude: 0.24, frequency: 2.1, speed: 0.78 },
      volumetric: { fresnelPower: 2.1, coreIntensity: 1.15, rimIntensity: 1.6 },
      particles: { count: 64, speed: 0.55, orbitRadius: 5.6 },
    },
    metadata: {
      category: "Chaos / Crimson",
      dimension: "D-09",
      energyIndex: "99.4 CH",
    },
  },
  {
    id: "paint-universe",
    code: "PT-02",
    name: "Paint Universe",
    nameAr: "عالم الطلاء",
    description:
      "Fluid living-pigment reality where matter dissolves into liquid color strokes.",
    descriptionAr:
      "واقع سائل من الألوان الحية تذوب فيه المادة إلى ضربات فرشاة متحركة.",
    identityRef: "master",
    status: "experimental",
    position: [-18, -7.5, -22],
    radius: 3.5,
    connections: ["earth-838", "cartoon-reality", "water-universe"],
    orb: {
      archetype: "prism",
      palette: { primary: "#4A1525", secondary: "#E94F64", glow: "#F5C542" },
      distortion: { amplitude: 0.22, frequency: 2.0, speed: 0.65 },
      volumetric: {
        fresnelPower: 2.0,
        coreIntensity: 1.05,
        rimIntensity: 1.55,
      },
      particles: { count: 56, speed: 0.48, orbitRadius: 4.8 },
    },
    metadata: {
      category: "Liquid Pigment",
      dimension: "D-11",
      energyIndex: "71.2 ART",
    },
  },
  {
    id: "cube-universe",
    code: "CB-03",
    name: "Cube Universe",
    nameAr: "عالم المكعبات",
    description:
      "Geometric voxel dimension governed by fractured cubic physics and sharp edges.",
    descriptionAr:
      "بعد هندسي صارم تتشكل فيه المادة والعوالم على هيئة مكعبات متشظية.",
    identityRef: "monolith-mono",
    status: "active",
    position: [1.5, 8.5, -18],
    radius: 3.2,
    connections: ["earth-838", "kamar-taj"],
    orb: {
      archetype: "monolith",
      palette: { primary: "#1D3557", secondary: "#E63946", glow: "#F1FAEE" },
      distortion: { amplitude: 0.08, frequency: 3.8, speed: 0.35 },
      volumetric: {
        fresnelPower: 3.0,
        coreIntensity: 0.75,
        rimIntensity: 1.35,
      },
      particles: { count: 32, speed: 0.2, orbitRadius: 4.2 },
    },
    metadata: {
      category: "Cubic / Geometric",
      dimension: "D-12",
      energyIndex: "64.0 VX",
    },
  },
  {
    id: "cartoon-reality",
    code: "CT-04",
    name: "Cartoon Reality",
    nameAr: "الواقع الكرتوني",
    description:
      "Animated cel-shaded universe with exaggerated physics and bold outlines.",
    descriptionAr: "كون كرتوني حركي بفيزياء مبالغ فيها وخطوط حبر واضحة.",
    identityRef: "chroma-toon",
    status: "experimental",
    position: [20, 7, -26],
    radius: 3.4,
    connections: ["paint-universe", "water-universe"],
    orb: {
      archetype: "toon",
      palette: { primary: "#1A1D2D", secondary: "#FF7A59", glow: "#FFFBEB" },
      distortion: { amplitude: 0.2, frequency: 1.7, speed: 0.85 },
      volumetric: { fresnelPower: 1.8, coreIntensity: 1.0, rimIntensity: 1.35 },
      particles: { count: 44, speed: 0.7, orbitRadius: 5.1 },
    },
    metadata: {
      category: "Cel-Shaded / Toon",
      dimension: "D-14",
      energyIndex: "77.0 CEL",
    },
  },
  {
    id: "water-universe",
    code: "WT-05",
    name: "Water Universe",
    nameAr: "عالم المياه",
    description:
      "Submerged abyssal reality of bioluminescent currents and deep oceanic pressure.",
    descriptionAr:
      "عالم مائي غامر تحكمه التيارات المضيئة والأعماق المحيطية الساكنة.",
    identityRef: "cryo-void",
    status: "active",
    position: [-8, -11, 10],
    radius: 3.1,
    connections: ["paint-universe", "cartoon-reality", "earth-616"],
    orb: {
      archetype: "organic",
      palette: { primary: "#12355B", secondary: "#2EC4B6", glow: "#CBF3F0" },
      distortion: { amplitude: 0.24, frequency: 1.9, speed: 0.5 },
      volumetric: { fresnelPower: 2.3, coreIntensity: 0.95, rimIntensity: 1.4 },
      particles: { count: 52, speed: 0.32, orbitRadius: 4.7 },
    },
    metadata: {
      category: "Abyssal / Fluid",
      dimension: "D-15",
      energyIndex: "42.8 AQ",
    },
  },
  {
    id: "incursion-ruins",
    code: "IR-06",
    name: "Incursion Ruins",
    nameAr: "أطلال التصدع الكوني",
    description:
      "Collapsing reality scarred by a dimensional incursion and fractured time.",
    descriptionAr: "كون منهار تشققت سماؤه بفعل تصادم بُعدي وتصدع في نسيج الزمن.",
    identityRef: "solar-ember",
    status: "prototype",
    position: [16, -9, 12],
    radius: 3.7,
    connections: ["darkhold-realm", "earth-616", "wundagore"],
    orb: {
      archetype: "quantum",
      palette: { primary: "#1C1C28", secondary: "#E63946", glow: "#FDE68A" },
      distortion: { amplitude: 0.16, frequency: 3.4, speed: 0.85 },
      volumetric: { fresnelPower: 2.8, coreIntensity: 0.8, rimIntensity: 1.65 },
      particles: { count: 60, speed: 0.62, orbitRadius: 5.2 },
    },
    metadata: {
      category: "Incursion / Rift",
      dimension: "D-19",
      energyIndex: "99.9 G",
    },
  },
  {
    id: "kamar-taj",
    code: "KT-07",
    name: "Kamar-Taj",
    nameAr: "كامار-تاج",
    description:
      "Ancient mystic stronghold where sorcerers guard the multiverse thresholds.",
    descriptionAr: "معقل السحرة الأقدم لحراسة بوابات الأكوان المتعددة.",
    identityRef: "master",
    status: "active",
    position: [-5, 6, 8],
    radius: 3.3,
    connections: ["earth-616", "cube-universe"],
    orb: {
      archetype: "nebula",
      palette: { primary: "#334E68", secondary: "#D9A441", glow: "#FEF3C7" },
      distortion: { amplitude: 0.15, frequency: 2.5, speed: 0.5 },
      volumetric: { fresnelPower: 2.4, coreIntensity: 1.0, rimIntensity: 1.5 },
      particles: { count: 50, speed: 0.35, orbitRadius: 4.5 },
    },
    metadata: {
      category: "Mystic / Sanctum",
      dimension: "KT-1",
      energyIndex: "88.0 MY",
    },
  },
  {
    id: "wundagore",
    code: "WG-08",
    name: "Mount Wundagore",
    nameAr: "جبل ونداجور",
    description:
      "Forbidden mountain citadel carved with the original spells of the Darkhold.",
    descriptionAr:
      "القلعة الجبلية المحرّمة المنقوشة عليها تعاويذ الداركهولد الأولى.",
    identityRef: "solar-ember",
    status: "prototype",
    position: [8, 4, -14],
    radius: 3.5,
    connections: ["darkhold-realm", "incursion-ruins"],
    orb: {
      archetype: "solar",
      palette: { primary: "#351431", secondary: "#F4D35E", glow: "#FCA5A5" },
      distortion: { amplitude: 0.2, frequency: 2.2, speed: 0.6 },
      volumetric: { fresnelPower: 2.5, coreIntensity: 0.9, rimIntensity: 1.55 },
      particles: { count: 54, speed: 0.45, orbitRadius: 4.9 },
    },
    metadata: {
      category: "Citadel / Chaos",
      dimension: "WG-0",
      energyIndex: "94.5 CH",
    },
  },
];
