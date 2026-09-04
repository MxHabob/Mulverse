import type { Universe } from '../types';

export const illuminatiHeadquarters: Universe = {
    id: 'universe-11', slug: 'illuminati-headquarters', title: 'Illuminati Headquarters',
    description: 'The central complex where Earth-838 protects its secrets.', source: 'depicted',
    resources: { image: new URL('./assets/preview.svg', import.meta.url).href, width: 1200, height: 700, palette: { background: '#25283d', accent: '#9bd1d4' } },
};

export default illuminatiHeadquarters;
