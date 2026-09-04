import founder from './founder';

export const people = {
    founder,
};

export type PersonSlug = keyof typeof people;

export default people;