import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInteractionSystem } from '../src/lib/interactions/system.js';

describe('interaction system', () => {
	let destroy: (() => void) | undefined;

	afterEach(() => {
		destroy?.();
		destroy = undefined;
		delete document.documentElement.dataset.motion;
		vi.unstubAllGlobals();
	});

	it('dispatches events to separate response channels', () => {
		const system = createInteractionSystem();
		destroy = system.destroy;
		const visual = vi.fn();
		const motion = vi.fn();
		const sound = vi.fn();
		system.subscribe('visual', visual);
		system.subscribe('motion', motion);
		system.subscribe('sound', sound);

		system.emit('click', { source: 'test-button', userInitiated: true });

		expect(visual).toHaveBeenCalledWith('click', {
			source: 'test-button',
			userInitiated: true
		});
		expect(motion).toHaveBeenCalledWith('click', {
			source: 'test-button',
			userInitiated: true
		});
		expect(sound).toHaveBeenCalledWith('click', {
			source: 'test-button',
			userInitiated: true
		});
	});

	it('keeps motion events enabled when the site opts into always-on motion', () => {
		vi.stubGlobal(
			'matchMedia',
			vi.fn(() => ({
				matches: true,
				addEventListener: vi.fn(),
				removeEventListener: vi.fn()
			}))
		);
		document.documentElement.dataset.motion = 'always';
		const system = createInteractionSystem();
		destroy = system.destroy;
		const motion = vi.fn();
		system.subscribe('motion', motion);

		system.emit('click');

		expect(motion).toHaveBeenCalledWith('click', {});
	});

	it('does not create audio when sounds are disabled', () => {
		const audioContext = vi.fn();
		vi.stubGlobal('AudioContext', audioContext);
		const system = createInteractionSystem({ sound: { enabled: false } });
		destroy = system.destroy;

		system.emit('click', { userInitiated: true });

		expect(audioContext).not.toHaveBeenCalled();
	});
});
