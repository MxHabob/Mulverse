export type ProductMedia = {
	src: string;
	type: 'image' | 'video';
	size?: 'small' | 'big';
	side?: 'left' | 'right';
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
	liveLink?: string;
	description: string[];
	media: ProductMedia[];
};
