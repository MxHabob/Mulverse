import type { Universe } from '../types';

export const americaChavezHome: Universe = {
    id: 'universe-19', slug: 'america-chavez-home', title: "America Chavez's Home Universe",
    description: 'The unknown reality America remembers as home.', source: 'referenced',
    resources: { image: new URL('./assets/preview.svg', import.meta.url).href, width: 1200, height: 700, palette: { background: '#1b4965', accent: '#f9c74f' } },
};

export default americaChavezHome;
