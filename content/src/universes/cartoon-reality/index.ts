import type { Universe } from '../types';

export const cartoonReality: Universe = {
    id: 'universe-21', slug: 'cartoon-reality', title: 'Cartoon Reality',
    description: 'A stylized animated realm with layered comic-book motion and motion-driven scenery.', source: 'travel-sequence',
    resources: { image: new URL('./assets/preview.svg', import.meta.url).href, width: 1200, height: 700, palette: { background: '#1a1d2d', accent: '#ff7a59' } },
};

export default cartoonReality;
