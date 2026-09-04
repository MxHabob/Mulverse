'use client';

import type { PersonContent } from '@mulverse/content';

type ShowreelProps = { content: PersonContent };

export default function Showreel({ content }: ShowreelProps): React.ReactElement {
    const showreelSource = content.media.showreel;

    return (
        <section className="showreel-section" id="showreel-section">
            <div className="showreel__content">
                <h2 className="showreel__title">Selected work</h2>
                <p className="showreel__subtitle">
                    {showreelSource ? 'Watch the showreel' : content.profile.intro.subtitle}
                </p>
                {showreelSource && <video controls muted playsInline src={showreelSource} />}
            </div>
        </section>
    );
}