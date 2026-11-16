export type PartnerBrand = {
	id: string;
	name: string;
	src: string;
};

export const partnerBrands = [
	{
		id: 'oxxio',
		name: 'Oxxio',
		src: '/assets/Brand%20Logos%20SVG/oxxio-logo.svg'
	},
	{ id: 'hema', name: 'HEMA', src: '/assets/Brand%20Logos%20SVG/hema-logo.svg' },
	{ id: 'kfc', name: 'KFC', src: '/assets/Brand%20Logos%20SVG/kfc-logo.svg' },
	{
		id: 'swapfiets',
		name: 'Swapfiets',
		src: '/assets/Brand%20Logos%20SVG/swapfiets-logo.svg'
	},
	{ id: 'anwb', name: 'ANWB', src: '/assets/Brand%20Logos%20SVG/anwb-logo.svg' },
	{ id: 'netflix', name: 'Netflix', src: '/assets/Brand%20Logos%20SVG/netflix-logo.svg' },
	{
		id: 'ace-tate',
		name: 'Ace & Tate',
		src: '/assets/Brand%20Logos%20SVG/ace-tate-logo.svg'
	},
	{ id: 'getir', name: 'Getir', src: '/assets/Brand%20Logos%20SVG/getir-logo.svg' }
] as const satisfies readonly PartnerBrand[];
