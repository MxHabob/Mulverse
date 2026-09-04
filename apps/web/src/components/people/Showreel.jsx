'use client';

import { founder as founderContent } from '@mulverse/content';

export default function Showreel() {
    return (
        <section className="showreel-section" id="showreel-section">
            <div className="showreel__content">
                <h2 className="showreel__title">Selected work</h2>
                <p className="showreel__subtitle">
                    {founderContent.media.showreel ? 'Watch the showreel' : founderContent.profile.intro.subtitle}
                </p>
                {founderContent.media.showreel && (
                    <video controls muted playsInline src={founderContent.media.showreel} />
                )}
            </div>
        </section>
    );
}
