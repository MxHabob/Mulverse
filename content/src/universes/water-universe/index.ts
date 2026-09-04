import type { Universe } from '../types';

export const waterUniverse: Universe = {
    id: 'universe-06', slug: 'water-universe', title: 'Water Universe',
    description: 'A reality crossed as the travelers become liquid forms.', source: 'travel-sequence',
    resources: { image: new URL('./assets/preview.svg', import.meta.url).href, width: 1200, height: 700, palette: { background: '#12355b', accent: '#2ec4b6' } },
};

export default waterUniverse;
