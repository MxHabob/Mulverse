import { error } from '@sveltejs/kit';
import { portfolioProjects } from '#lib/components/portfolio/portfolio-data.js';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const project = portfolioProjects.find((item) => item.id === params.slug);

	if (!project) {
		error(404, 'Project not found');
	}

	return { project };
};
