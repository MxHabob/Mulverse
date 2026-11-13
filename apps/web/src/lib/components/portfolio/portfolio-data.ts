export type PortfolioProject = {
	id: string;
	title: string;
	date: string;
	company: string;
	image: string;
	primary: string;
	secondary: string;
	description: string[];
	images: string[];
};

const projectImages = (id: string, count: number): string[] =>
	Array.from({ length: count }, (_, index) => `/portfolio/${id}/${index + 1}.webp`);

export const portfolioProjects: PortfolioProject[] = [
	{
		id: 'project3',
		title: 'Project3',
		date: '2023',
		company: 'Company 2',
		image: '/portfolio/project3/project3.webp',
		primary: '#2d2d2d',
		secondary: '#f2eee7',
		description: [
			'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
			'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
			'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.'
		],
		images: projectImages('project3', 8)
	},
	{
		id: 'project4',
		title: 'Project4',
		date: '2024',
		company: 'Company 1',
		image: '/portfolio/project4/project4.webp',
		primary: '#263745',
		secondary: '#e0dffc',
		description: [
			'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
			'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
			'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.'
		],
		images: projectImages('project4', 11)
	},
	{
		id: 'project5',
		title: 'Project5',
		date: '2024',
		company: 'Project 5',
		image: '/portfolio/project5/project5.webp',
		primary: '#171717',
		secondary: '#ffd54f',
		description: [
			'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
			'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
			'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
			'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.'
		],
		images: projectImages('project5', 10)
	},
	{
		id: 'project1',
		title: 'Project1',
		date: '2024',
		company: 'Company 4',
		image: '/portfolio/project1/project1.webp',
		primary: '#171717',
		secondary: '#ebfaf8',
		description: [
			'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
			'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.'
		],
		images: projectImages('project1', 8)
	},
	{
		id: 'project2',
		title: 'Project2',
		date: '2022',
		company: 'Company 3',
		image: '/portfolio/project2/project2.webp',
		primary: '#0e0063',
		secondary: '#e1e1f9',
		description: [
			'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
			'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
			'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
			'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.'
		],
		images: projectImages('project2', 3)
	}
];

export const featuredProjects = portfolioProjects.filter((project) =>
	['project3', 'project4', 'project2'].includes(project.id)
);
