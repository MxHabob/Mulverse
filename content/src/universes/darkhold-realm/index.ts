import type { Universe } from '../types';

export const darkholdRealm: Universe = {
    id: 'universe-17', slug: 'darkhold-realm', title: 'Darkhold Realm',
    description: 'The cursed magical domain connected to the Darkhold.', source: 'referenced',
    resources: { image: new URL('./assets/preview.svg', import.meta.url).href, width: 1200, height: 700, palette: { background: '#100b16', accent: '#e63946' } },
};

export default darkholdRealm;
