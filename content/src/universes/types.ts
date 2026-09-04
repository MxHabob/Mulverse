export type Universe = {
    id: string;
    slug: string;
    title: string;
    description: string;
    source: 'depicted' | 'referenced' | 'travel-sequence';
    resources: UniverseResources;
};

export type UniverseResources = {
    image: string;
    width: number;
    height: number;
    palette: {
        background: string;
        accent: string;
    };
};