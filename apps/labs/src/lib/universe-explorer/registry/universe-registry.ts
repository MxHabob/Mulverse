import { projects, type ProjectId } from "@mulverse/content/projects";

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
  id: ProjectId;
  code: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  status: UniverseStatus;
  position: [number, number, number];
  radius: number;
  connections: readonly ProjectId[];
  orb: OrbConfig;
  metadata: {
    category: string;
    platforms: string;
    mediaCount: string;
  };
};

const ORB_PRESETS: Record<
  ProjectId,
  {
    archetype: OrbArchetype;
    glow: string;
    position: [number, number, number];
    connections: readonly ProjectId[];
  }
> = {
  authen: {
    archetype: "quantum",
    glow: "#a78bfa",
    position: [0, 0, 0],
    connections: ["orbis", "pharsy", "cac-bank"],
  },
  orbis: {
    archetype: "nebula",
    glow: "#38bdf8",
    position: [18, 4, -14],
    connections: ["authen", "malak-box", "safar"],
  },
  pharsy: {
    archetype: "monolith",
    glow: "#94a3b8",
    position: [-16, -3, -18],
    connections: ["authen", "aqar-desk", "mlivent"],
  },
  safar: {
    archetype: "prism",
    glow: "#2dd4bf",
    position: [26, -6, -26],
    connections: ["orbis", "malak-box", "painfx"],
  },
  "aqar-desk": {
    archetype: "solar",
    glow: "#fbbf24",
    position: [-26, 8, -28],
    connections: ["pharsy", "cac-bank", "mlivent"],
  },
  "malak-box": {
    archetype: "organic",
    glow: "#f472b6",
    position: [10, 14, -34],
    connections: ["orbis", "safar", "painfx"],
  },
  mlivent: {
    archetype: "cryo",
    glow: "#60a5fa",
    position: [-12, -14, -36],
    connections: ["pharsy", "cac-bank", "aqar-desk"],
  },
  "cac-bank": {
    archetype: "monolith",
    glow: "#38bdf8",
    position: [32, 10, -42],
    connections: ["authen", "mlivent", "aqar-desk"],
  },
  painfx: {
    archetype: "toon",
    glow: "#fb7185",
    position: [-32, -8, -44],
    connections: ["safar", "malak-box", "orbis"],
  },
  safe: {
    archetype: "quantum",
    glow: "#ef4444",
    position: [-8, 12, -12],
    connections: ["authen", "orbis", "cac-bank"],
  },
};

export const UNIVERSE_EXPLORER_REGISTRY: readonly UniverseExplorerEntry[] =
  projects.map((project, index) => {
    const preset = ORB_PRESETS[project.id];
    return {
      id: project.id,
      code: `MV-${String(index + 1).padStart(2, "0")}`,
      name: project.title,
      nameAr: project.title,
      description: project.tagline,
      descriptionAr: project.tagline,
      status: "active",
      position: preset.position,
      radius: 4.2,
      connections: preset.connections,
      orb: {
        archetype: preset.archetype,
        palette: {
          primary: project.primary,
          secondary: project.secondary,
          glow: preset.glow,
        },
        distortion: { amplitude: 0.16, frequency: 2.3, speed: 0.5 },
        volumetric: {
          fresnelPower: 2.4,
          coreIntensity: 1.1,
          rimIntensity: 1.5,
        },
        particles: { count: 64, speed: 0.4, orbitRadius: 5.8 },
      },
      metadata: {
        category: project.category,
        platforms: project.platforms.join(" · "),
        mediaCount: String(project.media.length),
      },
    };
  });
