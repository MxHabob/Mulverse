'use client';

import SvgSymbols from '@/components/people/SvgSymbols';
import Navbar from '@/components/people/Navbar';
import VimeoHero from '@/components/people/VimeoHero';
import ServiceCards from '@/components/people/ServiceCards';
import MotionCards from '@/components/people/MotionCards';
import Showreel from '@/components/people/Showreel';
import DoubleMarquee from '@/components/people/DoubleMarquee';
import Footer from '@/components/people/Footer';
import TransitionScribble from '@/components/people/TransitionScribble';
import CursorBubble from '@/components/people/CursorBubble';
import SmoothScroll from '@/components/people/SmoothScroll';
import HorizontalWords from '@/components/people/HorizontalWords';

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
