import { m } from '#lib/paraglide/messages.js';

export const siteConfig = {
	name: () => m.site_title(),
	description: () => m.site_description()
} as const;
