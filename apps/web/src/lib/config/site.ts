export const siteConfig = {
	name: 'Mulverse',
	navigation: [
		{ href: '#approach', label: { en: 'Approach', ar: 'منهجنا' } },
		{ href: '#capabilities', label: { en: 'Capabilities', ar: 'قدراتنا' } },
		{ href: '#contact', label: { en: 'Contact', ar: 'تواصل معنا' } }
	]
} as const;

export type SiteLocale = 'en' | 'ar';
