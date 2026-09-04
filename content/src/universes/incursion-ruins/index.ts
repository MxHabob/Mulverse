import type { Universe } from '../types';

export const incursionRuins: Universe = {
    id: 'universe-20', slug: 'incursion-ruins', title: 'Incursion Ruins',
    description: 'A reality erased when two universes collide.', source: 'referenced',
    resources: { image: new URL('./assets/preview.svg', import.meta.url).href, width: 1200, height: 700, palette: { background: '#1c1c28', accent: '#e63946' } },
};

export default incursionRuins;
