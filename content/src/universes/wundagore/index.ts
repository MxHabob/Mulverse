import type { Universe } from '../types';

export const wundagore: Universe = {
    id: 'universe-16', slug: 'wundagore', title: 'Mount Wundagore',
    description: 'The ancient throne of the Darkhold on Earth-616.', source: 'depicted',
    resources: { image: new URL('./assets/preview.svg', import.meta.url).href, width: 1200, height: 700, palette: { background: '#351431', accent: '#f4d35e' } },
};

export default wundagore;
