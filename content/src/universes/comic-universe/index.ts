import type { Universe } from '../types';

export const comicUniverse: Universe = {
    id: 'universe-09', slug: 'comic-universe', title: 'Comic Universe',
    description: 'A two-dimensional illustrated reality in the travel sequence.', source: 'travel-sequence',
    resources: { image: new URL('./assets/preview.svg', import.meta.url).href, width: 1200, height: 700, palette: { background: '#fff3b0', accent: '#e63946' } },
};

export default comicUniverse;
