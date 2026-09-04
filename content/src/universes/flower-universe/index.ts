import type { Universe } from '../types';

export const flowerUniverse: Universe = {
    id: 'universe-08', slug: 'flower-universe', title: 'Flower Universe',
    description: 'A brief organic reality seen during the multiversal fall.', source: 'travel-sequence',
    resources: { image: new URL('./assets/preview.svg', import.meta.url).href, width: 1200, height: 700, palette: { background: '#203a2b', accent: '#ff7b9c' } },
};

export default flowerUniverse;
