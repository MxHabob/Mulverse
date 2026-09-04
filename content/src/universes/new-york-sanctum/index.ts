import type { Universe } from '../types';

export const newYorkSanctum: Universe = {
    id: 'universe-13', slug: 'new-york-sanctum', title: 'New York Sanctum',
    description: 'The Earth-616 Sanctum Sanctorum and its protected city.', source: 'depicted',
    resources: { image: new URL('./assets/preview.svg', import.meta.url).href, width: 1200, height: 700, palette: { background: '#263238', accent: '#b56576' } },
};

export default newYorkSanctum;
