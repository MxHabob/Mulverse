import type { Universe } from '../types';

export const kamarTaj: Universe = {
    id: 'universe-14', slug: 'kamar-taj', title: 'Kamar-Taj',
    description: 'The sorcerers sanctuary defending Earth-616.', source: 'depicted',
    resources: { image: new URL('./assets/preview.svg', import.meta.url).href, width: 1200, height: 700, palette: { background: '#334e68', accent: '#d9a441' } },
};

export default kamarTaj;
