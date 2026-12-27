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
  provider: string;
  version: string;
  effectiveDate: string;
  lead: string;
  sections: readonly ProjectLegalSection[];
};

type LegalBuilder = (kind: ProjectLegalKind) => ProjectLegalDocument;

const EFFECTIVE_DATE = "2026-12-27";
const DOCUMENT_VERSION = "v1.0";

function makeDoc(
  kind: ProjectLegalKind,
  eyebrow: string,
  title: string,
  lead: string,
  sections: readonly ProjectLegalSection[],
): ProjectLegalDocument {
  return {
    kind,
    eyebrow,
    title,
    provider: mulverse.name,
    version: DOCUMENT_VERSION,
    effectiveDate: EFFECTIVE_DATE,
    lead,
    sections,
  };
}

const PROJECT_LEGAL_BUILDERS: Record<ProjectId, LegalBuilder> = {
  orbis: (kind) =>
    kind === "terms"
      ? makeDoc(
          kind,
          m.orbis_legal_terms_eyebrow(),
          m.orbis_legal_terms_title(),
          m.orbis_legal_terms_lead(),
          [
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
        )
      : makeDoc(
          kind,
          m.orbis_legal_privacy_eyebrow(),
          m.orbis_legal_privacy_title(),
          m.orbis_legal_privacy_lead(),
          [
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
        ),

  authen: (kind) =>
    kind === "terms"
      ? makeDoc(
          kind,
          m.authen_legal_terms_eyebrow(),
          m.authen_legal_terms_title(),
          m.authen_legal_terms_lead(),
          [
            {
              heading: m.authen_legal_terms_s1_heading(),
              paragraphs: [
                m.authen_legal_terms_s1_p1(),
                m.authen_legal_terms_s1_p2(),
              ],
            },
            {
              heading: m.authen_legal_terms_s2_heading(),
              paragraphs: [
                m.authen_legal_terms_s2_p1(),
                m.authen_legal_terms_s2_p2(),
              ],
            },
            {
              heading: m.authen_legal_terms_s3_heading(),
              paragraphs: [m.authen_legal_terms_s3_p1()],
              bullets: [
                m.authen_legal_terms_s3_b1(),
                m.authen_legal_terms_s3_b2(),
              ],
            },
            {
              heading: m.authen_legal_terms_s4_heading(),
              paragraphs: [m.authen_legal_terms_s4_p1()],
            },
            {
              heading: m.authen_legal_terms_s5_heading(),
              paragraphs: [m.authen_legal_terms_s5_p1()],
            },
          ],
        )
      : makeDoc(
          kind,
          m.authen_legal_privacy_eyebrow(),
          m.authen_legal_privacy_title(),
          m.authen_legal_privacy_lead(),
          [
            {
              heading: m.authen_legal_privacy_s1_heading(),
              paragraphs: [m.authen_legal_privacy_s1_p1()],
            },
            {
              heading: m.authen_legal_privacy_s2_heading(),
              paragraphs: [m.authen_legal_privacy_s2_p1()],
            },
            {
              heading: m.authen_legal_privacy_s3_heading(),
              paragraphs: [m.authen_legal_privacy_s3_p1()],
            },
            {
              heading: m.authen_legal_privacy_s4_heading(),
              paragraphs: [m.authen_legal_privacy_s4_p1()],
            },
          ],
        ),

  "aqar-desk": (kind) =>
    kind === "terms"
      ? makeDoc(
          kind,
          m.aqar_desk_legal_terms_eyebrow(),
          m.aqar_desk_legal_terms_title(),
          m.aqar_desk_legal_terms_lead(),
          [
            {
              heading: m.aqar_desk_legal_terms_s1_heading(),
              paragraphs: [
                m.aqar_desk_legal_terms_s1_p1(),
                m.aqar_desk_legal_terms_s1_p2(),
              ],
            },
            {
              heading: m.aqar_desk_legal_terms_s2_heading(),
              paragraphs: [
                m.aqar_desk_legal_terms_s2_p1(),
                m.aqar_desk_legal_terms_s2_p2(),
              ],
            },
            {
              heading: m.aqar_desk_legal_terms_s3_heading(),
              paragraphs: [m.aqar_desk_legal_terms_s3_p1()],
            },
            {
              heading: m.aqar_desk_legal_terms_s4_heading(),
              paragraphs: [m.aqar_desk_legal_terms_s4_p1()],
            },
            {
              heading: m.aqar_desk_legal_terms_s5_heading(),
              paragraphs: [m.aqar_desk_legal_terms_s5_p1()],
            },
          ],
        )
      : makeDoc(
          kind,
          m.aqar_desk_legal_privacy_eyebrow(),
          m.aqar_desk_legal_privacy_title(),
          m.aqar_desk_legal_privacy_lead(),
          [
            {
              heading: m.aqar_desk_legal_privacy_s1_heading(),
              paragraphs: [m.aqar_desk_legal_privacy_s1_p1()],
            },
            {
              heading: m.aqar_desk_legal_privacy_s2_heading(),
              bullets: [
                m.aqar_desk_legal_privacy_s2_b1(),
                m.aqar_desk_legal_privacy_s2_b2(),
              ],
            },
            {
              heading: m.aqar_desk_legal_privacy_s3_heading(),
              paragraphs: [m.aqar_desk_legal_privacy_s3_p1()],
            },
            {
              heading: m.aqar_desk_legal_privacy_s4_heading(),
              paragraphs: [m.aqar_desk_legal_privacy_s4_p1()],
            },
          ],
        ),

  pharsy: (kind) =>
    kind === "terms"
      ? makeDoc(
          kind,
          m.pharsy_legal_terms_eyebrow(),
          m.pharsy_legal_terms_title(),
          m.pharsy_legal_terms_lead(),
          [
            {
              heading: m.pharsy_legal_terms_s1_heading(),
              paragraphs: [
                m.pharsy_legal_terms_s1_p1(),
                m.pharsy_legal_terms_s1_p2(),
              ],
            },
            {
              heading: m.pharsy_legal_terms_s2_heading(),
              paragraphs: [m.pharsy_legal_terms_s2_p1()],
            },
            {
              heading: m.pharsy_legal_terms_s3_heading(),
              paragraphs: [m.pharsy_legal_terms_s3_p1()],
            },
            {
              heading: m.pharsy_legal_terms_s4_heading(),
              paragraphs: [m.pharsy_legal_terms_s4_p1()],
            },
            {
              heading: m.pharsy_legal_terms_s5_heading(),
              paragraphs: [m.pharsy_legal_terms_s5_p1()],
            },
          ],
        )
      : makeDoc(
          kind,
          m.pharsy_legal_privacy_eyebrow(),
          m.pharsy_legal_privacy_title(),
          m.pharsy_legal_privacy_lead(),
          [
            {
              heading: m.pharsy_legal_privacy_s1_heading(),
              paragraphs: [m.pharsy_legal_privacy_s1_p1()],
            },
            {
              heading: m.pharsy_legal_privacy_s2_heading(),
              bullets: [
                m.pharsy_legal_privacy_s2_b1(),
                m.pharsy_legal_privacy_s2_b2(),
              ],
            },
            {
              heading: m.pharsy_legal_privacy_s3_heading(),
              paragraphs: [m.pharsy_legal_privacy_s3_p1()],
            },
            {
              heading: m.pharsy_legal_privacy_s4_heading(),
              paragraphs: [m.pharsy_legal_privacy_s4_p1()],
            },
          ],
        ),

  safar: (kind) =>
    kind === "terms"
      ? makeDoc(
          kind,
          m.safar_legal_terms_eyebrow(),
          m.safar_legal_terms_title(),
          m.safar_legal_terms_lead(),
          [
            {
              heading: m.safar_legal_terms_s1_heading(),
              paragraphs: [m.safar_legal_terms_s1_p1()],
            },
            {
              heading: m.safar_legal_terms_s2_heading(),
              paragraphs: [m.safar_legal_terms_s2_p1()],
            },
            {
              heading: m.safar_legal_terms_s3_heading(),
              paragraphs: [m.safar_legal_terms_s3_p1()],
            },
            {
              heading: m.safar_legal_terms_s4_heading(),
              paragraphs: [m.safar_legal_terms_s4_p1()],
            },
            {
              heading: m.safar_legal_terms_s5_heading(),
              paragraphs: [m.safar_legal_terms_s5_p1()],
            },
          ],
        )
      : makeDoc(
          kind,
          m.safar_legal_privacy_eyebrow(),
          m.safar_legal_privacy_title(),
          m.safar_legal_privacy_lead(),
          [
            {
              heading: m.safar_legal_privacy_s1_heading(),
              paragraphs: [m.safar_legal_privacy_s1_p1()],
            },
            {
              heading: m.safar_legal_privacy_s2_heading(),
              paragraphs: [m.safar_legal_privacy_s2_p1()],
            },
            {
              heading: m.safar_legal_privacy_s3_heading(),
              paragraphs: [m.safar_legal_privacy_s3_p1()],
            },
            {
              heading: m.safar_legal_privacy_s4_heading(),
              paragraphs: [m.safar_legal_privacy_s4_p1()],
            },
          ],
        ),

  painfx: (kind) =>
    kind === "terms"
      ? makeDoc(
          kind,
          m.painfx_legal_terms_eyebrow(),
          m.painfx_legal_terms_title(),
          m.painfx_legal_terms_lead(),
          [
            {
              heading: m.painfx_legal_terms_s1_heading(),
              paragraphs: [m.painfx_legal_terms_s1_p1()],
            },
            {
              heading: m.painfx_legal_terms_s2_heading(),
              paragraphs: [m.painfx_legal_terms_s2_p1()],
            },
            {
              heading: m.painfx_legal_terms_s3_heading(),
              paragraphs: [m.painfx_legal_terms_s3_p1()],
            },
            {
              heading: m.painfx_legal_terms_s4_heading(),
              paragraphs: [m.painfx_legal_terms_s4_p1()],
            },
            {
              heading: m.painfx_legal_terms_s5_heading(),
              paragraphs: [m.painfx_legal_terms_s5_p1()],
            },
          ],
        )
      : makeDoc(
          kind,
          m.painfx_legal_privacy_eyebrow(),
          m.painfx_legal_privacy_title(),
          m.painfx_legal_privacy_lead(),
          [
            {
              heading: m.painfx_legal_privacy_s1_heading(),
              paragraphs: [m.painfx_legal_privacy_s1_p1()],
            },
            {
              heading: m.painfx_legal_privacy_s2_heading(),
              paragraphs: [m.painfx_legal_privacy_s2_p1()],
            },
            {
              heading: m.painfx_legal_privacy_s3_heading(),
              paragraphs: [m.painfx_legal_privacy_s3_p1()],
            },
            {
              heading: m.painfx_legal_privacy_s4_heading(),
              paragraphs: [m.painfx_legal_privacy_s4_p1()],
            },
          ],
        ),

  "malak-box": (kind) =>
    kind === "terms"
      ? makeDoc(
          kind,
          m.malak_box_legal_terms_eyebrow(),
          m.malak_box_legal_terms_title(),
          m.malak_box_legal_terms_lead(),
          [
            {
              heading: m.malak_box_legal_terms_s1_heading(),
              paragraphs: [m.malak_box_legal_terms_s1_p1()],
            },
            {
              heading: m.malak_box_legal_terms_s2_heading(),
              paragraphs: [m.malak_box_legal_terms_s2_p1()],
            },
            {
              heading: m.malak_box_legal_terms_s3_heading(),
              paragraphs: [m.malak_box_legal_terms_s3_p1()],
            },
            {
              heading: m.malak_box_legal_terms_s4_heading(),
              paragraphs: [m.malak_box_legal_terms_s4_p1()],
            },
            {
              heading: m.malak_box_legal_terms_s5_heading(),
              paragraphs: [m.malak_box_legal_terms_s5_p1()],
            },
          ],
        )
      : makeDoc(
          kind,
          m.malak_box_legal_privacy_eyebrow(),
          m.malak_box_legal_privacy_title(),
          m.malak_box_legal_privacy_lead(),
          [
            {
              heading: m.malak_box_legal_privacy_s1_heading(),
              paragraphs: [m.malak_box_legal_privacy_s1_p1()],
            },
            {
              heading: m.malak_box_legal_privacy_s2_heading(),
              paragraphs: [m.malak_box_legal_privacy_s2_p1()],
            },
            {
              heading: m.malak_box_legal_privacy_s3_heading(),
              paragraphs: [m.malak_box_legal_privacy_s3_p1()],
            },
            {
              heading: m.malak_box_legal_privacy_s4_heading(),
              paragraphs: [m.malak_box_legal_privacy_s4_p1()],
            },
          ],
        ),

  mlivent: (kind) =>
    kind === "terms"
      ? makeDoc(
          kind,
          m.mlivent_legal_terms_eyebrow(),
          m.mlivent_legal_terms_title(),
          m.mlivent_legal_terms_lead(),
          [
            {
              heading: m.mlivent_legal_terms_s1_heading(),
              paragraphs: [m.mlivent_legal_terms_s1_p1()],
            },
            {
              heading: m.mlivent_legal_terms_s2_heading(),
              paragraphs: [m.mlivent_legal_terms_s2_p1()],
            },
            {
              heading: m.mlivent_legal_terms_s3_heading(),
              paragraphs: [m.mlivent_legal_terms_s3_p1()],
            },
            {
              heading: m.mlivent_legal_terms_s4_heading(),
              paragraphs: [m.mlivent_legal_terms_s4_p1()],
            },
            {
              heading: m.mlivent_legal_terms_s5_heading(),
              paragraphs: [m.mlivent_legal_terms_s5_p1()],
            },
          ],
        )
      : makeDoc(
          kind,
          m.mlivent_legal_privacy_eyebrow(),
          m.mlivent_legal_privacy_title(),
          m.mlivent_legal_privacy_lead(),
          [
            {
              heading: m.mlivent_legal_privacy_s1_heading(),
              paragraphs: [m.mlivent_legal_privacy_s1_p1()],
            },
            {
              heading: m.mlivent_legal_privacy_s2_heading(),
              paragraphs: [m.mlivent_legal_privacy_s2_p1()],
            },
            {
              heading: m.mlivent_legal_privacy_s3_heading(),
              paragraphs: [m.mlivent_legal_privacy_s3_p1()],
            },
            {
              heading: m.mlivent_legal_privacy_s4_heading(),
              paragraphs: [m.mlivent_legal_privacy_s4_p1()],
            },
          ],
        ),

  "cac-bank": (kind) =>
    kind === "terms"
      ? makeDoc(
          kind,
          m.cac_bank_legal_terms_eyebrow(),
          m.cac_bank_legal_terms_title(),
          m.cac_bank_legal_terms_lead(),
          [
            {
              heading: m.cac_bank_legal_terms_s1_heading(),
              paragraphs: [m.cac_bank_legal_terms_s1_p1()],
            },
            {
              heading: m.cac_bank_legal_terms_s2_heading(),
              paragraphs: [m.cac_bank_legal_terms_s2_p1()],
            },
            {
              heading: m.cac_bank_legal_terms_s3_heading(),
              paragraphs: [m.cac_bank_legal_terms_s3_p1()],
            },
            {
              heading: m.cac_bank_legal_terms_s4_heading(),
              paragraphs: [m.cac_bank_legal_terms_s4_p1()],
            },
            {
              heading: m.cac_bank_legal_terms_s5_heading(),
              paragraphs: [m.cac_bank_legal_terms_s5_p1()],
            },
          ],
        )
      : makeDoc(
          kind,
          m.cac_bank_legal_privacy_eyebrow(),
          m.cac_bank_legal_privacy_title(),
          m.cac_bank_legal_privacy_lead(),
          [
            {
              heading: m.cac_bank_legal_privacy_s1_heading(),
              paragraphs: [m.cac_bank_legal_privacy_s1_p1()],
            },
            {
              heading: m.cac_bank_legal_privacy_s2_heading(),
              paragraphs: [m.cac_bank_legal_privacy_s2_p1()],
            },
            {
              heading: m.cac_bank_legal_privacy_s3_heading(),
              paragraphs: [m.cac_bank_legal_privacy_s3_p1()],
            },
            {
              heading: m.cac_bank_legal_privacy_s4_heading(),
              paragraphs: [m.cac_bank_legal_privacy_s4_p1()],
            },
          ],
        ),
};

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
    return makeDoc(
      kind,
      m.legal_default_terms_eyebrow({ product }),
      m.legal_default_terms_title({ product }),
      m.legal_default_terms_lead({ product, platforms, company }),
      [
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
    );
  }

  return makeDoc(
    kind,
    m.legal_default_privacy_eyebrow({ product }),
    m.legal_default_privacy_title({ product }),
    m.legal_default_privacy_lead({ product, platforms, company }),
    [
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
  );
}

export function getProjectLegalDocument(
  project: ProjectContent,
  kind: ProjectLegalKind,
): ProjectLegalDocument {
  const builder = PROJECT_LEGAL_BUILDERS[project.id];
  if (builder) {
    return builder(kind);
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
