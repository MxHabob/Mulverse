import type {
  ProjectContent,
  ProjectId,
  ProjectLegalLocale,
} from "@mulverse/content/projects";
import { mulverse } from "@mulverse/content/company";
import { getLocale } from "#lib/paraglide/runtime.js";

export type ProjectLegalKind = "terms" | "privacy";

export type ProjectLegalBlock =
  | { type: "paragraph"; html: string }
  | { type: "list"; items: readonly string[] };

export type ProjectLegalParsedSection = {
  id: string;
  heading: string;
  blocks: readonly ProjectLegalBlock[];
};

export type ProjectLegalDocument = {
  kind: ProjectLegalKind;
  title: string;
  eyebrow: string;
  provider: string;
  version: string;
  effectiveDate: string;
  lead: string;
  sections: readonly ProjectLegalParsedSection[];
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderInlineMarkdown(raw: string): string {
  const escaped = escapeHtml(raw.trim());
  const withLinks = escaped.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g,
    '<a href="$2" class="legal-inline-link">$1</a>',
  );
  return withLinks.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

function parseLegalMarkdown(markdown: string): ProjectLegalParsedSection[] {
  const sections: ProjectLegalParsedSection[] = [];
  let current: {
    id: string;
    heading: string;
    blocks: ProjectLegalBlock[];
  } | null = null;
  let pendingList: string[] = [];

  const flushList = () => {
    if (pendingList.length > 0 && current) {
      current.blocks.push({ type: "list", items: pendingList });
      pendingList = [];
    }
  };

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line) {
      flushList();
      continue;
    }

    if (line.startsWith("## ")) {
      flushList();
      const index = sections.length + 1;
      current = {
        id: `section-${index}`,
        heading: line.slice(3).trim(),
        blocks: [],
      };
      sections.push(current);
      continue;
    }

    if (!current) {
      current = {
        id: "section-1",
        heading: "",
        blocks: [],
      };
      sections.push(current);
    }

    if (line.startsWith("- ")) {
      pendingList.push(renderInlineMarkdown(line.slice(2)));
      continue;
    }

    flushList();
    current.blocks.push({
      type: "paragraph",
      html: renderInlineMarkdown(line),
    });
  }

  flushList();
  return sections;
}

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
    sections: parseLegalMarkdown(copy.markdown),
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
