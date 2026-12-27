import type { ProjectContent, ProjectId } from "@mulverse/content/projects";
import { mulverse } from "@mulverse/content/company";
import { PROJECT_PLATFORM_LABELS } from "#lib/content/project-copy.js";
import { m } from "#lib/paraglide/messages.js";

export type ProjectLegalKind = "terms" | "privacy";

export type ProjectLegalSection = {
  heading: string;
  paragraphs?: readonly string[];
  bullets?: readonly string[];
};

export type ProjectLegalDocument = {
  kind: ProjectLegalKind;
  title: string;
  eyebrow: string;
  effectiveDate: string;
  lead: string;
  sections: readonly ProjectLegalSection[];
};

function getOrbisLegalDocument(kind: ProjectLegalKind): ProjectLegalDocument {
  if (kind === "terms") {
    return {
      kind,
      eyebrow: m.orbis_legal_terms_eyebrow(),
      title: m.orbis_legal_terms_title(),
      effectiveDate: "2026-12-27",
      lead: m.orbis_legal_terms_lead(),
      sections: [
        {
          heading: m.orbis_legal_terms_s1_heading(),
          paragraphs: [
            m.orbis_legal_terms_s1_p1(),
            m.orbis_legal_terms_s1_p2(),
          ],
        },
        {
          heading: m.orbis_legal_terms_s2_heading(),
          paragraphs: [
            m.orbis_legal_terms_s2_p1(),
            m.orbis_legal_terms_s2_p2(),
          ],
          bullets: [
            m.orbis_legal_terms_s2_b1(),
            m.orbis_legal_terms_s2_b2(),
          ],
        },
        {
          heading: m.orbis_legal_terms_s3_heading(),
          paragraphs: [m.orbis_legal_terms_s3_p1()],
          bullets: [
            m.orbis_legal_terms_s3_b1(),
            m.orbis_legal_terms_s3_b2(),
            m.orbis_legal_terms_s3_b3(),
            m.orbis_legal_terms_s3_b4(),
          ],
        },
        {
          heading: m.orbis_legal_terms_s4_heading(),
          paragraphs: [
            m.orbis_legal_terms_s4_p1(),
            m.orbis_legal_terms_s4_p2(),
          ],
        },
        {
          heading: m.orbis_legal_terms_s5_heading(),
          paragraphs: [
            m.orbis_legal_terms_s5_p1(),
            m.orbis_legal_terms_s5_p2(),
          ],
        },
      ],
    };
  }

  return {
    kind,
    eyebrow: m.orbis_legal_privacy_eyebrow(),
    title: m.orbis_legal_privacy_title(),
    effectiveDate: "2026-12-27",
    lead: m.orbis_legal_privacy_lead(),
    sections: [
      {
        heading: m.orbis_legal_privacy_s1_heading(),
        paragraphs: [
          m.orbis_legal_privacy_s1_p1(),
          m.orbis_legal_privacy_s1_p2(),
        ],
      },
      {
        heading: m.orbis_legal_privacy_s2_heading(),
        bullets: [
          m.orbis_legal_privacy_s2_b1(),
          m.orbis_legal_privacy_s2_b2(),
          m.orbis_legal_privacy_s2_b3(),
          m.orbis_legal_privacy_s2_b4(),
        ],
      },
      {
        heading: m.orbis_legal_privacy_s3_heading(),
        paragraphs: [m.orbis_legal_privacy_s3_p1()],
        bullets: [
          m.orbis_legal_privacy_s3_b1(),
          m.orbis_legal_privacy_s3_b2(),
          m.orbis_legal_privacy_s3_b3(),
          m.orbis_legal_privacy_s3_b4(),
        ],
      },
      {
        heading: m.orbis_legal_privacy_s4_heading(),
        paragraphs: [m.orbis_legal_privacy_s4_p1()],
      },
    ],
  };
}

function getDefaultProjectLegalDocument(
  project: ProjectContent,
  kind: ProjectLegalKind,
): ProjectLegalDocument {
  const platforms = project.platforms
    .map((platform) => PROJECT_PLATFORM_LABELS[platform]())
    .join(" · ");
  const company = mulverse.name;
  const product = project.title;

  if (kind === "terms") {
    return {
      kind,
      eyebrow: m.legal_default_terms_eyebrow({ product }),
      title: m.legal_default_terms_title({ product }),
      effectiveDate: "2026-12-27",
      lead: m.legal_default_terms_lead({ product, platforms, company }),
      sections: [
        {
          heading: m.legal_default_terms_s1_heading(),
          paragraphs: [
            m.legal_default_terms_s1_p1({ product }),
            m.legal_default_terms_s1_p2(),
          ],
        },
        {
          heading: m.legal_default_terms_s2_heading(),
          paragraphs: [
            m.legal_default_terms_s2_p1(),
            m.legal_default_terms_s2_p2(),
          ],
        },
        {
          heading: m.legal_default_terms_s3_heading(),
          paragraphs: [m.legal_default_terms_s3_p1()],
        },
      ],
    };
  }

  return {
    kind,
    eyebrow: m.legal_default_privacy_eyebrow({ product }),
    title: m.legal_default_privacy_title({ product }),
    effectiveDate: "2026-12-27",
    lead: m.legal_default_privacy_lead({ product, platforms, company }),
    sections: [
      {
        heading: m.legal_default_privacy_s1_heading(),
        paragraphs: [
          m.legal_default_privacy_s1_p1({ product }),
          m.legal_default_privacy_s1_p2(),
        ],
      },
      {
        heading: m.legal_default_privacy_s2_heading(),
        paragraphs: [m.legal_default_privacy_s2_p1()],
      },
      {
        heading: m.legal_default_privacy_s3_heading(),
        paragraphs: [m.legal_default_privacy_s3_p1()],
      },
    ],
  };
}

export function getProjectLegalDocument(
  project: ProjectContent,
  kind: ProjectLegalKind,
): ProjectLegalDocument {
  if (project.id === "orbis") {
    return getOrbisLegalDocument(kind);
  }
  return getDefaultProjectLegalDocument(project, kind);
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
