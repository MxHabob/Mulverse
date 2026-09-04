import type { Universe } from '../types';

export const earth838: Universe = {
    id: 'universe-02', slug: 'earth-838', title: 'Earth-838',
    description: 'The reality ruled by the Illuminati.', source: 'depicted',
    resources: { image: new URL('./assets/preview.svg', import.meta.url).href, width: 1200, height: 700, palette: { background: '#421d4f', accent: '#e08c4b' } },
};

export default earth838;
