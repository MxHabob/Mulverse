'use client';

import { founder as founderContent } from '@mulverse/content';

export default function Showreel(): React.ReactElement {
    const showreelSource = founderContent.media.showreel;

    return (
        <section className="showreel-section" id="showreel-section">
            <div className="showreel__content">
                <h2 className="showreel__title">Selected work</h2>
                <p className="showreel__subtitle">
                    {showreelSource ? 'Watch the showreel' : founderContent.profile.intro.subtitle}
                </p>
                {showreelSource && <video controls muted playsInline src={showreelSource} />}
            </div>
        </section>
    );
}