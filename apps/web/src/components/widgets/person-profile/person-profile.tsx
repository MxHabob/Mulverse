'use client';

import type { PersonContent } from '@mulverse/content';
import CursorBubble from '@/components/person-profile/cursor-bubble';
import DoubleMarquee from '@/components/person-profile/double-marquee';
import Footer from '@/components/person-profile/footer';
import HorizontalWords from '@/components/person-profile/horizontal-words';
import MotionCards from '@/components/person-profile/motion-cards';
import Navbar from '@/components/person-profile/navbar';
import ServiceCards from '@/components/person-profile/service-cards';
import Showreel from '@/components/person-profile/showreel';
import SmoothScroll from '@/components/person-profile/smooth-scroll';
import SvgSymbols from '@/components/person-profile/svg-symbols';
import TransitionScribble from '@/components/person-profile/transition-scribble';
import VimeoHero from '@/components/person-profile/vimeo-hero';

type PersonProfileProps = {
    content: PersonContent;
};

export default function PersonProfile({ content }: PersonProfileProps): React.ReactElement {
    return (
        <>
            <SvgSymbols />
            <SmoothScroll content={content} />
            <CursorBubble />
            <header className="main-header">
                <Navbar content={content} />
                <VimeoHero content={content} />
            </header>
            <HorizontalWords content={content} />
            <main>
                <div className="content-section motion-cards-wrapper">
                    <MotionCards content={content} />
                </div>
                <Showreel content={content} />
                <div className="content-section service-cards-wrapper">
                    <ServiceCards content={content} />
                </div>
            </main>
            <section className="Double-marquee">
                <DoubleMarquee />
            </section>
            <footer className="main-footer">
                <Footer content={content} />
            </footer>
            <TransitionScribble />
        </>
    );
}