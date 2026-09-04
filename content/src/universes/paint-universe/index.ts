import type { Universe } from '../types';

export const paintUniverse: Universe = {
    id: 'universe-05', slug: 'paint-universe', title: 'Paint Universe',
    description: 'A vivid reality that behaves like living paint.', source: 'travel-sequence',
    resources: { image: new URL('./assets/preview.svg', import.meta.url).href, width: 1200, height: 700, palette: { background: '#f5c542', accent: '#e94f64' } },
};

export default paintUniverse;
