import type {
  ProjectContent,
  ProjectId,
  ProjectLegalLocale,
  ProjectLegalSection,
} from "@mulverse/content/projects";
import { mulverse } from "@mulverse/content/company";
import { getLocale } from "#lib/paraglide/runtime.js";

export type ProjectLegalKind = "terms" | "privacy";

export type ProjectLegalDocument = {
  kind: ProjectLegalKind;
  title: string;
  eyebrow: string;
  provider: string;
  version: string;
  effectiveDate: string;
  lead: string;
  sections: readonly ProjectLegalSection[];
};

export function getProjectLegalDocument(
  project: ProjectContent,
  kind: ProjectLegalKind,
): ProjectLegalDocument {
  const locale: ProjectLegalLocale = getLocale() === "ar" ? "ar" : "en";
  const copy = project.legal[kind][locale];

  return {
    kind,
    eyebrow: copy.eyebrow,
    title: copy.title,
    provider: mulverse.name,
    version: project.legal.version,
    effectiveDate: project.legal.effectiveDate,
    lead: copy.lead,
    sections: copy.sections,
  };
}

export const PROJECT_LEGAL_SUPPORTED_IDS: readonly ProjectId[] = [
  "orbis",
  "authen",
  "aqar-desk",
  "pharsy",
  "safar",
  "painfx",
  "malak-box",
  "mlivent",
  "cac-bank",
];
