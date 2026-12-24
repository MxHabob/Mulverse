export { default as people, getPerson, getPersonSlugs } from "./people";
export { default as founder } from "./people/founder";
export { mulverse, awards, partnerBrands } from "./company";
export { projects, featuredProjects, getProject } from "./projects";
export type { PersonSlug } from "./people";
export type {
  Links,
  Media,
  PersonContent,
  Profile,
  Project,
  Service,
  ServiceColor,
  ServiceSticker,
} from "./people/founder/types";
