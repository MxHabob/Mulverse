export type CompanyAward = {
	id: string;
	organization: string;
	recognition: string;
	count: number;
};

export const awards = {
	isSample: true,
	items: [
		{ id: 'sample-01', organization: 'DEMO AWARDS', recognition: 'Digital Experience', count: 1 },
		{ id: 'sample-02', organization: 'DEMO AWARDS', recognition: 'Creative Technology', count: 1 },
		{ id: 'sample-03', organization: 'DEMO AWARDS', recognition: 'Interactive Design', count: 1 },
		{ id: 'sample-04', organization: 'DEMO AWARDS', recognition: 'Digital Product Innovation', count: 1 },
		{ id: 'sample-05', organization: 'DEMO AWARDS', recognition: 'User Experience', count: 1 },
		{ id: 'sample-06', organization: 'DEMO AWARDS', recognition: 'Digital Storytelling', count: 1 },
		{ id: 'sample-07', organization: 'DEMO AWARDS', recognition: 'Motion & Interaction', count: 1 },
		{ id: 'sample-08', organization: 'DEMO AWARDS', recognition: 'Visual Identity', count: 1 },
		{ id: 'sample-09', organization: 'DEMO AWARDS', recognition: 'Emerging Studio', count: 1 },
		{ id: 'sample-10', organization: 'DEMO AWARDS', recognition: 'Accessibility in Design', count: 1 }
	] as const satisfies readonly CompanyAward[]
};
