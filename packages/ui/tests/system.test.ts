import { afterEach, describe, expect, it, vi } from "vitest";
import { createInteractionSystem } from "../src/lib/interactions/system.js";

describe("interaction system", () => {
  let destroy: (() => void) | undefined;

  afterEach(() => {
    destroy?.();
    destroy = undefined;
    delete document.documentElement.dataset.motion;
    vi.unstubAllGlobals();
  });

  it("dispatches events to separate response channels", () => {
    const system = createInteractionSystem();
    destroy = system.destroy;
    const visual = vi.fn();
    const motion = vi.fn();
    const sound = vi.fn();
    system.subscribe("visual", visual);
    system.subscribe("motion", motion);
    system.subscribe("sound", sound);

    system.emit("click", { source: "test-button", userInitiated: true });

    expect(visual).toHaveBeenCalledWith("click", {
      source: "test-button",
      userInitiated: true,
    });
    expect(motion).toHaveBeenCalledWith("click", {
      source: "test-button",
      userInitiated: true,
    });
    expect(sound).toHaveBeenCalledWith("click", {
      source: "test-button",
      userInitiated: true,
    });
  });

  it("keeps motion events enabled when the site opts into always-on motion", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    document.documentElement.dataset.motion = "always";
    const system = createInteractionSystem();
    destroy = system.destroy;
    const motion = vi.fn();
    system.subscribe("motion", motion);

    system.emit("click");

    expect(motion).toHaveBeenCalledWith("click", {});
  });

  it("does not create audio when sounds are disabled", () => {
    const audioContext = vi.fn();
    vi.stubGlobal("AudioContext", audioContext);
    const system = createInteractionSystem({ sound: { enabled: false } });
    destroy = system.destroy;

    system.emit("click", { userInitiated: true });

    expect(audioContext).not.toHaveBeenCalled();
  });

  it("unlocks audio on explicit opt-in so later hover sounds can play", () => {
    const resumeMock = vi.fn();
    const createOscillatorMock = vi.fn(() => ({
      type: "sine" as OscillatorType,
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    }));
    const createGain = vi.fn(() => ({
      gain: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    }));
    class MockAudioContext {
      state = "suspended";
      resume = resumeMock.mockImplementation(() => {
        this.state = "running";
        return Promise.resolve();
      });
      close = vi.fn().mockResolvedValue(undefined);
      createOscillator = createOscillatorMock;
      createGain = createGain;
    }
    const audioContext = vi.fn(MockAudioContext);
    vi.stubGlobal("AudioContext", audioContext);
    const system = createInteractionSystem({ sound: { enabled: false } });
    destroy = system.destroy;

    system.unlockSounds();
    system.setSoundEnabled(true);
    system.emit("hover");

    expect(audioContext).toHaveBeenCalledOnce();
    expect(resumeMock).toHaveBeenCalledOnce();
    expect(createOscillatorMock).toHaveBeenCalledOnce();
  });

  it("plays interaction cues at an audible gain above the ambient music level", () => {
    const rampTo = vi.fn();
    const frequencyRamp = vi.fn();
    class MockAudioContext {
      state = "running";
      currentTime = 0;
      destination = {};
      createOscillator = vi.fn(() => ({
        type: "sine" as OscillatorType,
        frequency: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: frequencyRamp,
        },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      }));
      createGain = vi.fn(() => ({
        gain: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: rampTo,
        },
        connect: vi.fn(),
      }));
      resume = vi.fn().mockResolvedValue(undefined);
      close = vi.fn().mockResolvedValue(undefined);
    }
    vi.stubGlobal("AudioContext", vi.fn(MockAudioContext));
    const system = createInteractionSystem({ sound: { enabled: true } });
    destroy = system.destroy;

    system.emit("click", { userInitiated: true });

    expect(rampTo.mock.calls[0][0]).toBeGreaterThan(0.2);
    expect(rampTo.mock.calls[0][0]).toBeLessThan(0.27);

    system.emit("hover");

    expect(frequencyRamp).toHaveBeenCalledWith(860, 0.045);
    expect(rampTo.mock.calls[2][0]).toBeLessThan(rampTo.mock.calls[0][0]);
    expect(rampTo.mock.calls[2][0]).toBeGreaterThan(0.2);
  });
});
