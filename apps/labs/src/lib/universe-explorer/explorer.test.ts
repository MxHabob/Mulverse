import { describe, expect, it } from "bun:test";
import * as THREE from "three";
import { NavigationController } from "./engine/navigation-controller.js";
import { UNIVERSE_EXPLORER_REGISTRY } from "./registry/universe-registry.js";

describe("MULVERSE Labs Universe Explorer", () => {
  it("provides unique IDs, codes, positions, and distinct archetypes", () => {
    const ids = new Set(UNIVERSE_EXPLORER_REGISTRY.map((u) => u.id));
    const codes = new Set(UNIVERSE_EXPLORER_REGISTRY.map((u) => u.code));
    const archetypes = new Set(
      UNIVERSE_EXPLORER_REGISTRY.map((u) => u.orb.archetype),
    );

    expect(ids.size).toBe(UNIVERSE_EXPLORER_REGISTRY.length);
    expect(codes.size).toBe(UNIVERSE_EXPLORER_REGISTRY.length);
    expect(archetypes.size).toBeGreaterThanOrEqual(6);
  });

  it("smoothly focuses, enters portal, and resets overview via NavigationController", () => {
    const nav = new NavigationController();
    const cam = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 300);

    nav.focusOn([12, -2.5, -10], 4.1);
    nav.update(cam, 0.5, true);
    expect(nav.target.x).toBeCloseTo(12, 2);

    nav.enterPortal([12, -2.5, -10]);
    nav.update(cam, 0.5, true);
    expect(nav.distance).toBeCloseTo(2.2, 2);

    nav.resetOverview();
    nav.update(cam, 0.5, true);
    expect(nav.distance).toBeCloseTo(36, 2);
  });
});
