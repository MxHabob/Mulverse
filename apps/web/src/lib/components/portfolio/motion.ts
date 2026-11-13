import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

type RevealOptions = {
	footer?: boolean;
	start?: string;
};

export function reveal(node: HTMLElement, options: RevealOptions = {}) {
	const children = Array.from(node.children);
	const targets = options.footer ? children : children.length ? children : [node];
	const context = gsap.context(() => {
		gsap.fromTo(
			targets,
			{ yPercent: options.footer ? 100 : 22, autoAlpha: 0, skewY: options.footer ? 1 : 0 },
			{
				yPercent: 0,
				autoAlpha: 1,
				skewY: 0,
				duration: 0.7,
				ease: 'power3.out',
				stagger: options.footer ? 0.1 : 0.06,
				scrollTrigger: {
					trigger: node,
					scroller: document.getElementById('main-content') ?? undefined,
					start: options.start ?? 'top 88%',
					toggleActions: 'play none none reverse',
					invalidateOnRefresh: true
				}
			}
		);
	}, node);

	return {
		destroy() {
			context.revert();
		}
	};
}

export function revealWords(node: HTMLElement) {
	const words = node.querySelectorAll<HTMLElement>('[data-word]');
	const context = gsap.context(() => {
		gsap.fromTo(
			words,
			{ yPercent: 110, rotateX: -45, autoAlpha: 0 },
			{
				yPercent: 0,
				rotateX: 0,
				autoAlpha: 1,
				duration: 0.8,
				ease: 'power4.out',
				stagger: 0.055,
				scrollTrigger: {
					trigger: node,
					scroller: document.getElementById('main-content') ?? undefined,
					start: 'top 86%',
					toggleActions: 'play none none reverse'
				}
			}
		);
	}, node);

	return {
		destroy() {
			context.revert();
		}
	};
}

export function fluidButton(node: HTMLElement) {
	const circle = node.querySelector<HTMLElement>('.button-fill');
	if (!circle) return;

	const moveCircle = (event: PointerEvent): void => {
		const bounds = node.getBoundingClientRect();
		gsap.set(circle, {
			left: `${event.clientX - bounds.left}px`,
			top: `${event.clientY - bounds.top}px`
		});
	};
	const onEnter = (event: PointerEvent): void => {
		moveCircle(event);
		gsap.to(circle, { width: '25vw', height: '25vw', duration: 0.6, ease: 'power2.out' });
	};
	const onLeave = (event: PointerEvent): void => {
		moveCircle(event);
		gsap.to(circle, { width: 0, height: 0, duration: 0.6, ease: 'power2.out' });
	};

	node.addEventListener('pointerenter', onEnter);
	node.addEventListener('pointerleave', onLeave);

	return {
		destroy() {
			node.removeEventListener('pointerenter', onEnter);
			node.removeEventListener('pointerleave', onLeave);
			gsap.killTweensOf(circle);
		}
	};
}
