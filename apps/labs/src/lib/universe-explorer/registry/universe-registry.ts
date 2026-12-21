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
 * Centralized Universe Registry — completely decoupled from 3D rendering.
 * Adding a new Universe only requires adding an entry here.
 */
export const UNIVERSE_EXPLORER_REGISTRY: readonly UniverseExplorerEntry[] = [
  {
    id: "cryo-void",
    code: "MV-U01",
    name: "Cryo Void",
    nameAr: "عالم الفراغ الجليدي",
    description: "Sub-zero refractive architecture of glacial facets and laser-frost telemetry.",
    descriptionAr: "عالم جليدي انكساري فائق الدقة بحواف كريستالية وضباب أزرق بارد.",
    identityRef: "cryo-void",
    status: "active",
    position: [-14, 3.5, -6],
    radius: 3.4,
    connections: ["nebula-core", "quantum-prism", "monolith-mono"],
    orb: {
      archetype: "cryo",
      palette: { primary: "#0B2942", secondary: "#38BDF8", glow: "#BAE6FD" },
      distortion: { amplitude: 0.14, frequency: 2.8, speed: 0.45 },
      volumetric: { fresnelPower: 2.6, coreIntensity: 0.85, rimIntensity: 1.45 },
      particles: { count: 48, speed: 0.25, orbitRadius: 4.8 },
    },
    metadata: { category: "Glacial / Refractive", dimension: "D-01", energyIndex: "14.2 K" },
  },
  {
    id: "solar-ember",
    code: "MV-U02",
    name: "Solar Ember",
    nameAr: "عالم الجمر الشمسي",
    description: "High-energy organic plasma realm forged by eclipse horizons and thermal currents.",
    descriptionAr: "كون بلازمي عضوي متوهج مستوحى من كسوف الشمس والتيارات الحرارية.",
    identityRef: "solar-ember",
    status: "active",
    position: [12, -2.5, -10],
    radius: 4.1,
    connections: ["nebula-core", "singularity-rift", "chroma-toon"],
    orb: {
      archetype: "solar",
      palette: { primary: "#3B0A04", secondary: "#FF4D2D", glow: "#FDBA74" },
      distortion: { amplitude: 0.24, frequency: 2.1, speed: 0.78 },
      volumetric: { fresnelPower: 2.1, coreIntensity: 1.15, rimIntensity: 1.6 },
      particles: { count: 64, speed: 0.55, orbitRadius: 5.6 },
    },
    metadata: { category: "Plasma / Organic", dimension: "D-02", energyIndex: "98.4 GW" },
  },
  {
    id: "monolith-mono",
    code: "MV-U03",
    name: "Monolith Mono",
    nameAr: "عالم المونوليث الأحادي",
    description: "Zero-chroma Swiss-Nordic reality governed purely by architectural ink and structure.",
    descriptionAr: "عالم أحادي اللون خالٍ من الكروما، محكوم بالخطوط المعمارية الصارمة.",
    identityRef: "monolith-mono",
    status: "active",
    position: [1.5, 8.5, -18],
    radius: 3.1,
    connections: ["cryo-void", "nebula-core"],
    orb: {
      archetype: "monolith",
      palette: { primary: "#09090B", secondary: "#E4E4E7", glow: "#FFFFFF" },
      distortion: { amplitude: 0.05, frequency: 4.2, speed: 0.3 },
      volumetric: { fresnelPower: 3.2, coreIntensity: 0.65, rimIntensity: 1.25 },
      particles: { count: 28, speed: 0.15, orbitRadius: 4.2 },
    },
    metadata: { category: "Brutalist / Achromatic", dimension: "D-03", energyIndex: "0.00 CH" },
  },
  {
    id: "chroma-toon",
    code: "MV-U04",
    name: "Chroma Toon",
    nameAr: "عالم الكرتون اللوني",
    description: "Cel-shaded kinetic dimension with stepped ink bands and electric pop-art pigments.",
    descriptionAr: "بعد كرتوني حركي بظلال متدرجة حادة وألوان بوب كهربائية جريئة.",
    identityRef: "chroma-toon",
    status: "experimental",
    position: [-18, -7.5, -22],
    radius: 3.6,
    connections: ["solar-ember", "bio-veridian"],
    orb: {
      archetype: "toon",
      palette: { primary: "#FF2E93", secondary: "#BEF264", glow: "#FFFBEB" },
      distortion: { amplitude: 0.2, frequency: 1.7, speed: 0.9 },
      volumetric: { fresnelPower: 1.8, coreIntensity: 1.0, rimIntensity: 1.35 },
      particles: { count: 44, speed: 0.7, orbitRadius: 5.1 },
    },
    metadata: { category: "Cel-Shaded / Pop", dimension: "D-04", energyIndex: "77.0 POP" },
  },
  {
    id: "nebula-core",
    code: "MV-U05",
    name: "Nebula Core",
    nameAr: "نواة السديم",
    description: "Deep-space cosmic diffraction chamber pulsing with violet and cobalt starlight.",
    descriptionAr: "حجرة حيود كونية في الفضاء السحيق تنبض بضوء النجوم البنفسجي والكوبالت.",
    identityRef: "master",
    status: "active",
    position: [0, -0.5, 0],
    radius: 4.4,
    connections: ["cryo-void", "solar-ember", "monolith-mono", "singularity-rift"],
    orb: {
      archetype: "nebula",
      palette: { primary: "#12092B", secondary: "#3857FF", glow: "#A855F7" },
      distortion: { amplitude: 0.18, frequency: 2.4, speed: 0.55 },
      volumetric: { fresnelPower: 2.4, coreIntensity: 1.1, rimIntensity: 1.7 },
      particles: { count: 72, speed: 0.4, orbitRadius: 6.2 },
    },
    metadata: { category: "Cosmic / Singularity", dimension: "D-00", energyIndex: "∞" },
  },
  {
    id: "bio-veridian",
    code: "MV-U06",
    name: "Bio Veridian",
    nameAr: "الكون الحيوي الأخضر",
    description: "Living bioluminescent flora sphere breathing with cellular emerald currents.",
    descriptionAr: "كرة حيوية متوهجة تتنفس بتيارات خلوية زمردية نابضة بالحياة.",
    identityRef: "master",
    status: "prototype",
    position: [20, 7, -26],
    radius: 3.3,
    connections: ["chroma-toon", "quantum-prism"],
    orb: {
      archetype: "organic",
      palette: { primary: "#042218", secondary: "#10B981", glow: "#6EE7B7" },
      distortion: { amplitude: 0.28, frequency: 1.9, speed: 0.5 },
      volumetric: { fresnelPower: 2.3, coreIntensity: 0.95, rimIntensity: 1.4 },
      particles: { count: 52, speed: 0.32, orbitRadius: 4.7 },
    },
    metadata: { category: "Bio-Organic", dimension: "D-06", energyIndex: "42.8 BIO" },
  },
  {
    id: "quantum-prism",
    code: "MV-U07",
    name: "Quantum Prism",
    nameAr: "المنشور الكمي",
    description: "Iridescent wave-interference sphere bending light across spectral harmonics.",
    descriptionAr: "جسم كروي قزحي يكسر الضوء عبر توافقيات طيفية متداخلة.",
    identityRef: "master",
    status: "experimental",
    position: [-8, -11, 10],
    radius: 2.9,
    connections: ["cryo-void", "bio-veridian"],
    orb: {
      archetype: "prism",
      palette: { primary: "#0F172A", secondary: "#06B6D4", glow: "#F472B6" },
      distortion: { amplitude: 0.16, frequency: 3.2, speed: 0.65 },
      volumetric: { fresnelPower: 2.0, coreIntensity: 1.05, rimIntensity: 1.55 },
      particles: { count: 56, speed: 0.48, orbitRadius: 4.3 },
    },
    metadata: { category: "Spectral / Interference", dimension: "D-07", energyIndex: "63.1 Q" },
  },
  {
    id: "singularity-rift",
    code: "MV-U08",
    name: "Singularity Rift",
    nameAr: "صدع التفرد",
    description: "Gravitational anomaly wrapped in warped spacetime ripples and amber event horizons.",
    descriptionAr: "شذوذ جاذبي محاط بتموجات الزمكان وأفق حدث عنبري.",
    identityRef: "master",
    status: "prototype",
    position: [16, -9, 12],
    radius: 3.5,
    connections: ["solar-ember", "nebula-core"],
    orb: {
      archetype: "quantum",
      palette: { primary: "#050507", secondary: "#F59E0B", glow: "#FEF3C7" },
      distortion: { amplitude: 0.12, frequency: 3.6, speed: 0.85 },
      volumetric: { fresnelPower: 2.8, coreIntensity: 0.75, rimIntensity: 1.65 },
      particles: { count: 60, speed: 0.62, orbitRadius: 5.2 },
    },
    metadata: { category: "Gravitational / Void", dimension: "D-08", energyIndex: "99.9 G" },
  },
];
