import founder from './founder';

export const people = {
    founder,
};

export type PersonSlug = keyof typeof people;

export function getPerson(slug: string) {
    if (!Object.prototype.hasOwnProperty.call(people, slug)) return undefined;
    return people[slug as PersonSlug];
}

export function getPersonSlugs(): PersonSlug[] {
    return Object.keys(people) as PersonSlug[];
}

export default people;