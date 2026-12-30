import authen from "./authen";
import aqarDesk from "./aqar-desk";
import cacBank from "./cac-bank";
import malakBox from "./malak-box";
import mlivent from "./mlivent";
import orbis from "./orbis";
import painfx from "./painfx";
import pharsy from "./pharsy";
import safar from "./safar";
import safe from "./safe";

export const featuredProjects = [
  safe,
  authen,
  orbis,
  pharsy,
  safar,
  aqarDesk,
  malakBox,
  mlivent,
  cacBank,
] as const;
export const projects = [...featuredProjects, painfx];

export function getProject(slug: string) {
  return projects.find((project) => project.id === slug);
}

export type {
  ProjectContent,
  ProjectFeature,
  ProjectId,
  ProjectLegalDocumentCopy,
  ProjectLegalDocumentSet,
  ProjectLegalLinks,
  ProjectLegalLocale,
  ProjectLink,
  ProjectMedia,
  ProjectMediaFrame,
  ProjectPlatform,
} from "./types";
