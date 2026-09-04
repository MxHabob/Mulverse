import type { Universe } from '../types';

export const sinisterStrangesUniverse: Universe = {
    id: 'universe-04', slug: 'sinister-stranges-universe', title: "Sinister Strange's Universe",
    description: 'A dead, snow-covered reality marked by an incursion.', source: 'depicted',
    resources: { image: new URL('./assets/preview.svg', import.meta.url).href, width: 1200, height: 700, palette: { background: '#17212b', accent: '#d14e61' } },
};

export default sinisterStrangesUniverse;
