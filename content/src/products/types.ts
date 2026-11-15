export type ProductMedia = {
	src: string;
	type: 'image' | 'video';
	size?: 'small' | 'big';
	side?: 'left' | 'right';
	alt?: string;
	aspectRatio?: number;
};

export type ProductPlatform = 'Web' | 'Desktop' | 'Mobile';

export type ProductLink = {
	href: string;
	label: string;
};

export type ProductContent = {
	id: string;
	title: string;
	category: string;
	summary: string;
	company: string;
	image: string;
	primary: string;
	secondary: string;
	platforms: ProductPlatform[];
	liveLink?: string;
	links?: ProductLink[];
	description: string[];
	media: ProductMedia[];
};
