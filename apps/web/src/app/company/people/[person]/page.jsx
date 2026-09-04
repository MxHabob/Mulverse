'use client';

import SvgSymbols from '@/components/people/svg-symbols';
import Navbar from '@/components/people/navbar';
import VimeoHero from '@/components/people/vimeo-hero';
import ServiceCards from '@/components/people/service-cards';
import MotionCards from '@/components/people/motion-cards';
import Showreel from '@/components/people/showreel';
import DoubleMarquee from '@/components/people/double-marquee';
import Footer from '@/components/people/footer';
import TransitionScribble from '@/components/people/transition-scribble';
import CursorBubble from '@/components/people/cursor-bubble';
import SmoothScroll from '@/components/people/smooth-scroll';
import HorizontalWords from '@/components/people/horizontal-words';

export default function Home() {
    return (
        <>
            <SvgSymbols />
            <SmoothScroll />
            <CursorBubble />
            <header className="main-header">
                <Navbar />
                <VimeoHero />
            </header>
            <HorizontalWords />
            <main>
                <div className="content-section motion-cards-wrapper">
                    <MotionCards />
                </div>
                <Showreel />
                <div className="content-section service-cards-wrapper">
                    <ServiceCards />
                </div>
            </main>
            <section className="Double-marquee">
                <DoubleMarquee />
            </section>
            <footer className="main-footer">
                <Footer />
            </footer>
            <TransitionScribble />
        </>
    );
}
