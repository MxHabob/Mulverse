import * as THREE from "three";

type StrandSpec = {
  curve: THREE.CatmullRomCurve3;
  segments: number;
  widthStart: number;
  widthEnd: number;
  seed: number;
  colorA: THREE.Color;
  colorB: THREE.Color;
};

export type YggdrasilTreeData = {
  trunkGeometry: THREE.BufferGeometry;
  canopyGeometry: THREE.BufferGeometry;
  tendrilGeometry: THREE.BufferGeometry;
  rootsGeometry: THREE.BufferGeometry;
  nexusGeometry: THREE.BufferGeometry;
  motesGeometry: THREE.BufferGeometry;
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTE = {
  deepEmerald: new THREE.Color("#059669"),
  lokiEmerald: new THREE.Color("#34D399"),
  brightMint: new THREE.Color("#A7F3D0"),
  temporalGold: new THREE.Color("#FBBF24"),
  warmAmber: new THREE.Color("#F59E0B"),
  astralCyan: new THREE.Color("#38BDF8"),
  cosmicViolet: new THREE.Color("#A78BFA"),
};

function buildMergedRibbonGeometry(
  strands: readonly StrandSpec[],
): THREE.BufferGeometry {
  let totalVertices = 0;
  let totalIndices = 0;
  for (const s of strands) {
    totalVertices += (s.segments + 1) * 2;
    totalIndices += s.segments * 6;
  }

  const positions = new Float32Array(totalVertices * 3);
  const tangents = new Float32Array(totalVertices * 3);
  const uvs = new Float32Array(totalVertices * 2);
  const widths = new Float32Array(totalVertices);
  const seeds = new Float32Array(totalVertices);
  const colorsA = new Float32Array(totalVertices * 3);
  const colorsB = new Float32Array(totalVertices * 3);
  const indices = new Uint32Array(totalIndices);

  let vOffset = 0;
  let iOffset = 0;

  for (const strand of strands) {
    const { curve, segments, widthStart, widthEnd, seed, colorA, colorB } =
      strand;
    const baseVertex = vOffset;

    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const pt = curve.getPoint(u);
      const tan = curve.getTangent(u);
      const w = THREE.MathUtils.lerp(widthStart, widthEnd, u);

      for (let side = 0; side < 2; side++) {
        const idx = vOffset++;
        positions[idx * 3] = pt.x;
        positions[idx * 3 + 1] = pt.y;
        positions[idx * 3 + 2] = pt.z;

        tangents[idx * 3] = tan.x;
        tangents[idx * 3 + 1] = tan.y;
        tangents[idx * 3 + 2] = tan.z;

        uvs[idx * 2] = u;
        uvs[idx * 2 + 1] = side === 0 ? -1 : 1;

        widths[idx] = w;
        seeds[idx] = seed;

        colorsA[idx * 3] = colorA.r;
        colorsA[idx * 3 + 1] = colorA.g;
        colorsA[idx * 3 + 2] = colorA.b;

        colorsB[idx * 3] = colorB.r;
        colorsB[idx * 3 + 1] = colorB.g;
        colorsB[idx * 3 + 2] = colorB.b;
      }

      if (i < segments) {
        const a = baseVertex + i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices[iOffset++] = a;
        indices[iOffset++] = b;
        indices[iOffset++] = c;
        indices[iOffset++] = b;
        indices[iOffset++] = d;
        indices[iOffset++] = c;
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aTangent", new THREE.BufferAttribute(tangents, 3));
  geometry.setAttribute("aUv", new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute("aWidth", new THREE.BufferAttribute(widths, 1));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute("aColorA", new THREE.BufferAttribute(colorsA, 3));
  geometry.setAttribute("aColorB", new THREE.BufferAttribute(colorsB, 3));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  return geometry;
}

export function buildYggdrasilTreeData(): YggdrasilTreeData {
  const rand = mulberry32(616838);

  const trunkStrands: StrandSpec[] = [];
  const canopyStrands: StrandSpec[] = [];
  const tendrilStrands: StrandSpec[] = [];
  const rootStrands: StrandSpec[] = [];
  const nexusPositions: number[] = [];
  const nexusSizes: number[] = [];
  const nexusColors: number[] = [];
  const nexusPhases: number[] = [];

  const pushNexus = (
    pos: THREE.Vector3,
    size: number,
    color: THREE.Color,
    phase: number,
  ) => {
    nexusPositions.push(pos.x, pos.y, pos.z);
    nexusSizes.push(size);
    nexusColors.push(color.r, color.g, color.b);
    nexusPhases.push(phase);
  };

  // Loom Heart at the center of the trunk
  pushNexus(new THREE.Vector3(0, 0.1, 0), 26, PALETTE.temporalGold, 0);
  pushNexus(new THREE.Vector3(0, 0.35, 0.1), 18, PALETTE.brightMint, 1.4);

  // 1. Braided Sacred Loom Trunk (16 intertwined helical timeline strands)
  const trunkCount = 16;
  for (let i = 0; i < trunkCount; i++) {
    const baseAngle = (i / trunkCount) * Math.PI * 2;
    const twistDir = i % 2 === 0 ? 1 : -1;
    const pts: THREE.Vector3[] = [];
    const steps = 8;

    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const y = THREE.MathUtils.lerp(-3.2, 3.0, t);
      // Pinches tightly around y = 0 (the Loom grip) and flares out at roots & crown
      const pinch = Math.abs(y) / 3.2;
      const r = 0.22 + pinch * pinch * 1.15 + rand() * 0.12;
      const theta = baseAngle + twistDir * t * Math.PI * 1.65;
      pts.push(new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r));
    }

    const isGold = i % 4 === 0;
    trunkStrands.push({
      curve: new THREE.CatmullRomCurve3(pts),
      segments: 48,
      widthStart: 0.24 + rand() * 0.08,
      widthEnd: 0.22 + rand() * 0.08,
      seed: rand(),
      colorA: isGold ? PALETTE.warmAmber : PALETTE.deepEmerald,
      colorB: isGold ? PALETTE.temporalGold : PALETTE.lokiEmerald,
    });
  }

  // 2. Primary Canopy Branches (24 grand sweeping cosmic boughs)
  const canopyCount = 24;
  const tipPalettes = [
    PALETTE.lokiEmerald,
    PALETTE.temporalGold,
    PALETTE.astralCyan,
    PALETTE.cosmicViolet,
    PALETTE.brightMint,
  ];

  for (let i = 0; i < canopyCount; i++) {
    const angle = (i / canopyCount) * Math.PI * 2 + (rand() - 0.5) * 0.22;
    const tier = i % 3;
    const startY = 1.8 + rand() * 1.1;
    const reach = (tier === 0 ? 11.5 : tier === 1 ? 8.8 : 6.2) + rand() * 2.5;
    const topY = (tier === 0 ? 9.2 : tier === 1 ? 11.4 : 13.0) + rand() * 1.6;
    const swirl = (rand() - 0.5) * 0.75;

    const p0 = new THREE.Vector3(
      Math.cos(angle) * 0.65,
      startY,
      Math.sin(angle) * 0.65,
    );
    const p1 = new THREE.Vector3(
      Math.cos(angle + swirl * 0.25) * (reach * 0.34),
      startY + (topY - startY) * 0.38,
      Math.sin(angle + swirl * 0.25) * (reach * 0.34),
    );
    const p2 = new THREE.Vector3(
      Math.cos(angle + swirl * 0.65) * (reach * 0.74),
      startY + (topY - startY) * 0.76,
      Math.sin(angle + swirl * 0.65) * (reach * 0.74),
    );
    const p3 = new THREE.Vector3(
      Math.cos(angle + swirl) * reach,
      topY,
      Math.sin(angle + swirl) * reach,
    );

    const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
    const tipColor = tipPalettes[i % tipPalettes.length] ?? PALETTE.lokiEmerald;

    canopyStrands.push({
      curve,
      segments: 56,
      widthStart: 0.28 + rand() * 0.08,
      widthEnd: 0.055 + rand() * 0.03,
      seed: rand(),
      colorA: i % 5 === 0 ? PALETTE.temporalGold : PALETTE.lokiEmerald,
      colorB: tipColor,
    });

    if (i % 2 === 0) {
      pushNexus(p3, 7 + rand() * 5, tipColor, rand() * Math.PI * 2);
    }

    // 3. Secondary & Capillary Tendrils branching off each primary bough
    const subCount = 2;
    for (let j = 0; j < subCount; j++) {
      const splitU = 0.34 + j * 0.28 + rand() * 0.1;
      const origin = curve.getPoint(splitU);
      const branchAngle = angle + swirl * splitU + (j === 0 ? 0.42 : -0.42);
      const subReach = 2.8 + rand() * 3.4;
      const subRise = 1.8 + rand() * 2.6;

      const s1 = origin
        .clone()
        .add(
          new THREE.Vector3(
            Math.cos(branchAngle) * (subReach * 0.48),
            subRise * 0.55,
            Math.sin(branchAngle) * (subReach * 0.48),
          ),
        );
      const s2 = origin
        .clone()
        .add(
          new THREE.Vector3(
            Math.cos(branchAngle + (rand() - 0.5) * 0.4) * subReach,
            subRise,
            Math.sin(branchAngle + (rand() - 0.5) * 0.4) * subReach,
          ),
        );

      const subColor =
        tipPalettes[(i + j + 1) % tipPalettes.length] ?? PALETTE.brightMint;
      tendrilStrands.push({
        curve: new THREE.CatmullRomCurve3([origin, s1, s2]),
        segments: 34,
        widthStart: 0.11 + rand() * 0.03,
        widthEnd: 0.025,
        seed: rand(),
        colorA: tipColor,
        colorB: subColor,
      });

      if (rand() > 0.45) {
        pushNexus(s2, 4.5 + rand() * 3.5, subColor, rand() * Math.PI * 2);
      }
    }
  }

  // 4. Deep Temporal Roots (18 spiraling roots descending into the End of Time)
  const rootCount = 18;
  for (let i = 0; i < rootCount; i++) {
    const angle = (i / rootCount) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const reach = 5.5 + rand() * 5.2;
    const depth = -8.5 - rand() * 4.2;
    const swirl = (rand() - 0.5) * 0.7;

    const r0 = new THREE.Vector3(
      Math.cos(angle) * 0.65,
      -2.0 - rand() * 0.8,
      Math.sin(angle) * 0.65,
    );
    const r1 = new THREE.Vector3(
      Math.cos(angle + swirl * 0.3) * (reach * 0.36),
      depth * 0.45,
      Math.sin(angle + swirl * 0.3) * (reach * 0.36),
    );
    const r2 = new THREE.Vector3(
      Math.cos(angle + swirl) * reach,
      depth,
      Math.sin(angle + swirl) * reach,
    );

    rootStrands.push({
      curve: new THREE.CatmullRomCurve3([r0, r1, r2]),
      segments: 40,
      widthStart: 0.22 + rand() * 0.06,
      widthEnd: 0.04,
      seed: rand(),
      colorA: i % 4 === 0 ? PALETTE.warmAmber : PALETTE.deepEmerald,
      colorB: i % 3 === 0 ? PALETTE.astralCyan : PALETTE.lokiEmerald,
    });
  }

  const nexusGeometry = new THREE.BufferGeometry();
  nexusGeometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(nexusPositions, 3),
  );
  nexusGeometry.setAttribute(
    "aSize",
    new THREE.Float32BufferAttribute(nexusSizes, 1),
  );
  nexusGeometry.setAttribute(
    "aColor",
    new THREE.Float32BufferAttribute(nexusColors, 3),
  );
  nexusGeometry.setAttribute(
    "aPhase",
    new THREE.Float32BufferAttribute(nexusPhases, 1),
  );

  // 5. Temporal Dust Motes (950 rising golden/emerald/cyan spores)
  const moteCount = 950;
  const motePos = new Float32Array(moteCount * 3);
  const moteSize = new Float32Array(moteCount);
  const moteColor = new Float32Array(moteCount * 3);
  const motePhase = new Float32Array(moteCount);
  const moteSpeed = new Float32Array(moteCount);

  for (let i = 0; i < moteCount; i++) {
    const r = 1.2 + Math.pow(rand(), 0.7) * 16.5;
    const theta = rand() * Math.PI * 2;
    motePos[i * 3] = Math.cos(theta) * r;
    motePos[i * 3 + 1] = -12 + rand() * 26;
    motePos[i * 3 + 2] = Math.sin(theta) * r;

    moteSize[i] = 1.4 + rand() * 3.0;
    motePhase[i] = rand() * Math.PI * 2;
    moteSpeed[i] = 0.4 + rand() * 1.1;

    const pick = rand();
    const col =
      pick > 0.72
        ? PALETTE.temporalGold
        : pick > 0.45
          ? PALETTE.brightMint
          : pick > 0.2
            ? PALETTE.lokiEmerald
            : PALETTE.astralCyan;
    moteColor[i * 3] = col.r;
    moteColor[i * 3 + 1] = col.g;
    moteColor[i * 3 + 2] = col.b;
  }

  const motesGeometry = new THREE.BufferGeometry();
  motesGeometry.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
  motesGeometry.setAttribute("aSize", new THREE.BufferAttribute(moteSize, 1));
  motesGeometry.setAttribute("aColor", new THREE.BufferAttribute(moteColor, 3));
  motesGeometry.setAttribute("aPhase", new THREE.BufferAttribute(motePhase, 1));
  motesGeometry.setAttribute("aSpeed", new THREE.BufferAttribute(moteSpeed, 1));

  return {
    trunkGeometry: buildMergedRibbonGeometry(trunkStrands),
    canopyGeometry: buildMergedRibbonGeometry(canopyStrands),
    tendrilGeometry: buildMergedRibbonGeometry(tendrilStrands),
    rootsGeometry: buildMergedRibbonGeometry(rootStrands),
    nexusGeometry,
    motesGeometry,
  };
}

/**
 * Builds a single sweeping Sacred Timeline branch with delicate diverging wisps,
 * glowing nexus points, and drifting temporal dust for universe detail pages.
 */
export function buildSacredBranchData(
  accentHex?: string,
  primaryHex?: string,
  secondaryHex?: string,
): YggdrasilTreeData {
  const rand = mulberry32(420616);
  const accent = accentHex
    ? new THREE.Color(accentHex)
    : PALETTE.astralCyan.clone();
  const primaryCol = primaryHex
    ? new THREE.Color(primaryHex).lerp(accent, 0.35)
    : accent.clone().multiplyScalar(0.75);
  const secondaryCol = secondaryHex
    ? new THREE.Color(secondaryHex).lerp(accent, 0.45)
    : accent.clone().lerp(new THREE.Color("#ffffff"), 0.35);
  const warmAccent = accent.clone().lerp(secondaryCol, 0.4);
  const softAccent = accent.clone().lerp(new THREE.Color("#ffffff"), 0.42);

  const trunkStrands: StrandSpec[] = [];
  const canopyStrands: StrandSpec[] = [];
  const tendrilStrands: StrandSpec[] = [];
  const nexusPositions: number[] = [];
  const nexusSizes: number[] = [];
  const nexusColors: number[] = [];
  const nexusPhases: number[] = [];

  // 1. Vertical sweeping Sacred Timeline braid (from bottom to top of viewport)
  for (let i = 0; i < 3; i++) {
    const phase = (i / 3) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    const steps = 14;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const y = -15 + t * 30;
      const x =
        Math.sin(t * Math.PI * 1.5 + phase * 0.35) * 1.85 +
        Math.cos(t * Math.PI * 2.8 + phase) * 0.26;
      const z = -1.2 + Math.sin(t * Math.PI * 2.2 + phase) * 0.65;
      pts.push(new THREE.Vector3(x, y, z));
    }
    trunkStrands.push({
      curve: new THREE.CatmullRomCurve3(pts),
      segments: 108,
      widthStart: i === 0 ? 0.24 : 0.14,
      widthEnd: i === 0 ? 0.2 : 0.11,
      seed: rand(),
      colorA: i === 0 ? accent : i === 1 ? primaryCol : secondaryCol,
      colorB: i === 0 ? softAccent : warmAccent,
    });
  }

  // 2. Two delicate diverging vertical offshoots branching out cinematically
  const branchConfigs = [
    { startT: 0.28, dirX: 1, dirZ: 0.8, reachX: 6.5, reachY: 7.5 },
    { startT: 0.58, dirX: -1, dirZ: -0.6, reachX: -6.2, reachY: 6.8 },
  ];

  for (const cfg of branchConfigs) {
    const originPt = trunkStrands[0].curve.getPoint(cfg.startT);
    const p0 = originPt.clone();
    const p1 = new THREE.Vector3(
      originPt.x + cfg.reachX * 0.35,
      originPt.y + cfg.reachY * 0.32,
      -0.6 + cfg.dirZ * 0.6,
    );
    const p2 = new THREE.Vector3(
      originPt.x + cfg.reachX * 0.72,
      originPt.y + cfg.reachY * 0.68,
      -0.4 + cfg.dirZ * 1.1,
    );
    const p3 = new THREE.Vector3(
      originPt.x + cfg.reachX,
      originPt.y + cfg.reachY,
      -0.8 + cfg.dirZ * 1.4,
    );

    const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
    canopyStrands.push({
      curve,
      segments: 64,
      widthStart: 0.13,
      widthEnd: 0.025,
      seed: rand(),
      colorA: accent,
      colorB: softAccent,
    });

    const tip = curve.getPoint(0.95);
    nexusPositions.push(tip.x, tip.y, tip.z);
    nexusSizes.push(30 + rand() * 14);
    nexusColors.push(softAccent.r, softAccent.g, softAccent.b);
    nexusPhases.push(rand() * Math.PI * 2);

    // Fine glowing tendril curving upward off the branch
    const mid = curve.getPoint(0.5);
    tendrilStrands.push({
      curve: new THREE.CatmullRomCurve3([
        mid,
        mid.clone().add(new THREE.Vector3(cfg.dirX * 1.5, 2.2, 0.5)),
        mid.clone().add(new THREE.Vector3(cfg.dirX * 2.8, 4.4, 0.9)),
      ]),
      segments: 40,
      widthStart: 0.075,
      widthEnd: 0.012,
      seed: rand(),
      colorA: warmAccent,
      colorB: softAccent,
    });
  }

  // 3. Nexus nodes along the vertical main branch
  for (let i = 0; i < 6; i++) {
    const t = 0.15 + (i / 5) * 0.72;
    const pt = trunkStrands[0].curve.getPoint(t);
    nexusPositions.push(pt.x, pt.y, pt.z);
    nexusSizes.push(24 + rand() * 18);
    const col = i % 2 === 0 ? softAccent : warmAccent;
    nexusColors.push(col.r, col.g, col.b);
    nexusPhases.push(rand() * Math.PI * 2);
  }

  const nexusGeometry = new THREE.BufferGeometry();
  nexusGeometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(nexusPositions, 3),
  );
  nexusGeometry.setAttribute(
    "aSize",
    new THREE.Float32BufferAttribute(nexusSizes, 1),
  );
  nexusGeometry.setAttribute(
    "aColor",
    new THREE.Float32BufferAttribute(nexusColors, 3),
  );
  nexusGeometry.setAttribute(
    "aPhase",
    new THREE.Float32BufferAttribute(nexusPhases, 1),
  );

  // 4. Drifting Temporal Motes
  const moteCount = 460;
  const motePos = new Float32Array(moteCount * 3);
  const moteSize = new Float32Array(moteCount);
  const moteColor = new Float32Array(moteCount * 3);
  const motePhase = new Float32Array(moteCount);
  const moteSpeed = new Float32Array(moteCount);

  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = -10 + rand() * 20;
    motePos[i * 3 + 1] = -15 + rand() * 30;
    motePos[i * 3 + 2] = -4 + rand() * 5;
    moteSize[i] = 1.2 + rand() * 2.4;
    motePhase[i] = rand() * Math.PI * 2;
    moteSpeed[i] = 0.35 + rand() * 0.85;

    const col =
      rand() > 0.65 ? warmAccent : rand() > 0.3 ? softAccent : accent;
    moteColor[i * 3] = col.r;
    moteColor[i * 3 + 1] = col.g;
    moteColor[i * 3 + 2] = col.b;
  }

  const motesGeometry = new THREE.BufferGeometry();
  motesGeometry.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
  motesGeometry.setAttribute("aSize", new THREE.BufferAttribute(moteSize, 1));
  motesGeometry.setAttribute("aColor", new THREE.BufferAttribute(moteColor, 3));
  motesGeometry.setAttribute("aPhase", new THREE.BufferAttribute(motePhase, 1));
  motesGeometry.setAttribute("aSpeed", new THREE.BufferAttribute(moteSpeed, 1));

  return {
    trunkGeometry: buildMergedRibbonGeometry(trunkStrands),
    canopyGeometry: buildMergedRibbonGeometry(canopyStrands),
    tendrilGeometry: buildMergedRibbonGeometry(tendrilStrands),
    rootsGeometry: buildMergedRibbonGeometry([]),
    nexusGeometry,
    motesGeometry,
  };
}
