'use client';

import type { PersonContent } from '@mulverse/content';
import Lenis from 'lenis';
import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

declare global {
    interface Window {
        __lenis?: Lenis;
    }
}

type SmoothScrollProps = { content: PersonContent };

export default function SmoothScroll({ content }: SmoothScrollProps): null {
    useEffect(() => {
        gsap.registerPlugin(ScrollTrigger);

        const lenis = new Lenis({
            duration: 1.2,
            easing: (progress) => Math.min(1, 1.001 - Math.pow(2, -10 * progress)),
            smoothWheel: true,
            touchMultiplier: 1.5,
        });
        const tick = (time: number): void => lenis.raf(time * 1000);
        const originalTitle = document.title;

        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);
        window.__lenis = lenis;

        const handleVisibilityChange = (): void => {
            document.title = document.hidden
                ? `Come back soon - ${content.profile.name}`
                : originalTitle;
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            lenis.off('scroll', ScrollTrigger.update);
            gsap.ticker.remove(tick);
            lenis.destroy();
            delete window.__lenis;
        };
    }, []);

    return null;
}