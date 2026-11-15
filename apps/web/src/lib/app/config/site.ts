import { mulverse } from '@mulverse/content/company';

export const siteConfig = {
	name: `${mulverse.name} — ${mulverse.tagline}`,
	description: mulverse.description
} as const;
