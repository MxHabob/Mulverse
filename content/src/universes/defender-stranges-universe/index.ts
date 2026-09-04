import type { Universe } from '../types';

export const defenderStrangesUniverse: Universe = {
    id: 'universe-03', slug: 'defender-stranges-universe', title: "Defender Strange's Universe",
    description: 'The collapsing reality where America Chavez is first seen.', source: 'depicted',
    resources: { image: new URL('./assets/preview.svg', import.meta.url).href, width: 1200, height: 700, palette: { background: '#230f32', accent: '#ef476f' } },
};

export default defenderStrangesUniverse;
