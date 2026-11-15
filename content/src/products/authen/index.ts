import type { ProductContent } from '../types';
import { productMedia } from '../media';

const authen: ProductContent = {
	id: 'authen',
	title: 'Authen',
	category: 'AI / Computer Vision',
	summary:
		'An AI platform that detects manipulated media with deep learning, production APIs, and cloud deployment.',
	company: 'Mulverse',
	image: '/portfolio/project1/project1.webp',
	primary: '#171717',
	secondary: '#ebfaf8',
	liveLink: 'https://authen.io',
	description: [
		'Every image asks a question: can you trust what you see? Authen uses deep learning to detect manipulated media and bring stronger signals to that decision.',
		'The platform brings detection models, production APIs, and cloud deployment into one practical workflow.'
	],
	media: productMedia('project1', 8, 'video', [3, 4, 6, 7])
};

export default authen;
