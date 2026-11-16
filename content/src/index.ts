export { default as people, getPerson, getPersonSlugs } from './people';
export { default as founder } from './people/founder';
export { mulverse } from './company';
export { awards } from './company';
export { partnerBrands } from './company';
export { products, featuredProducts, getProduct } from './products';
export { ANIMATION_CONFIG, brands, colors, SOCIAL_ICONS, WIGGLE_CONFIG } from './people/founder';
export type { PersonSlug } from './people';
export type {
    Links,
    Media,
    PersonContent,
    Profile,
    Project,
    Service,
    ServiceColor,
    ServiceSticker,
} from './people/founder/types';