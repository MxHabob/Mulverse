import type { PersonContent } from "./types";
import links from "./links";
import media from "./media";
import profile from "./profile";
import projects from "./projects";
import services from "./services";
export {
  ANIMATION_CONFIG,
  brands,
  colors,
  SOCIAL_ICONS,
  WIGGLE_CONFIG,
} from "./site";

const founderContent: PersonContent = {
  profile,
  services,
  projects,
  links,
  media,
};

export default founderContent;
