'use client';

import { useEffect, useRef, type ReactElement } from 'react';
import { gsap } from 'gsap';

const CLICKABLE_SELECTOR = [
    '.footer-column h3',
    '.footer-map-link span',
    '.footer-email',
    '.footer-whatsapp',
    '.single-social',
    '.logo-truus',
    '.nav-work-btn',
].join(', ');

const HIDDEN_STATE = { opacity: 1, scale: 0, rotation: -30 };

function hideBubble(element: HTMLDivElement): void {
    gsap.killTweensOf(element, 'opacity,scale,rotation');
    gsap.to(element, { ...HIDDEN_STATE, duration: 0.3, ease: 'sine.inOut' });
}

function showBubble(element: HTMLDivElement, label = 'click'): void {
    element.textContent = label;
    gsap.killTweensOf(element, 'opacity,scale,rotation');
    gsap.to(element, {
        opacity: 1,
        scale: 1,
        rotation: 0,
        duration: 1.7,
        delay: 0.1,
        ease: 'elastic.out(1, 0.4)',
    });
}

export default function CursorBubble(): ReactElement {
    const bubbleRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const bubble = bubbleRef.current;
        if (!bubble) return;

        const xTo = gsap.quickTo(bubble, 'x', { duration: 0.5, ease: 'power3' });
        const yTo = gsap.quickTo(bubble, 'y', { duration: 0.5, ease: 'power3' });
        let isHoveringClickable = false;

        gsap.set(bubble, HIDDEN_STATE);

        const handleMouseMove = (event: MouseEvent): void => {
            xTo(event.clientX + 13);
            yTo(event.clientY - 43);
        };

        const handleMouseOver = (event: MouseEvent): void => {
            if (!(event.target instanceof Element)) return;

            const found = event.target.closest<HTMLElement>(CLICKABLE_SELECTOR);
            if (found && !isHoveringClickable) {
                isHoveringClickable = true;
                showBubble(bubble, found.matches('.logo-truus') ? 'to home' : 'click');
            } else if (!found && isHoveringClickable) {
                isHoveringClickable = false;
                hideBubble(bubble);
            }
        };

        const handleMouseLeave = (): void => {
            if (!isHoveringClickable) return;
            isHoveringClickable = false;
            hideBubble(bubble);
        };

        window.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseover', handleMouseOver);
        document.addEventListener('mouseleave', handleMouseLeave);

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseover', handleMouseOver);
            document.removeEventListener('mouseleave', handleMouseLeave);
            gsap.killTweensOf(bubble);
        };
    }, []);

    return <div ref={bubbleRef} className="cursor-bubble">click</div>;
}