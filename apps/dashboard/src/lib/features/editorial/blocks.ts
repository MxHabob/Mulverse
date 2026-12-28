export type EditorialBlock =
  | { id: string; type: "paragraph"; text: string }
  | { id: string; type: "heading"; level: 2 | 3; text: string }
  | { id: string; type: "quote"; text: string; attribution?: string }
  | {
      id: string;
      type: "callout";
      title?: string;
      text: string;
      tone?: "info" | "accent" | "warning";
    }
  | { id: string; type: "code"; language: string; code: string }
  | { id: string; type: "image"; url: string; alt: string; caption?: string }
  | { id: string; type: "video"; url: string; caption?: string }
  | { id: string; type: "product_card"; productSlug: string; note?: string }
  | { id: string; type: "divider" };

export function createBlockId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
}

export function createDefaultBlock(
  type: EditorialBlock["type"],
): EditorialBlock {
  const id = createBlockId();
  switch (type) {
    case "paragraph":
      return { id, type: "paragraph", text: "" };
    case "heading":
      return { id, type: "heading", level: 2, text: "" };
    case "quote":
      return { id, type: "quote", text: "", attribution: "" };
    case "callout":
      return { id, type: "callout", title: "", text: "", tone: "info" };
    case "code":
      return { id, type: "code", language: "typescript", code: "" };
    case "image":
      return { id, type: "image", url: "", alt: "", caption: "" };
    case "video":
      return { id, type: "video", url: "", caption: "" };
    case "product_card":
      return { id, type: "product_card", productSlug: "orbis", note: "" };
    case "divider":
      return { id, type: "divider" };
  }
}

export function parseBlocksJson(
  raw: string | undefined | null,
): EditorialBlock[] {
  if (!raw || !raw.trim()) {
    return [createDefaultBlock("paragraph")];
  }
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as EditorialBlock[];
    }
  } catch {
    // Fallback if plain text was stored
    return [{ id: createBlockId(), type: "paragraph", text: raw }];
  }
  return [createDefaultBlock("paragraph")];
}

export function serializeBlocksJson(blocks: EditorialBlock[]): string {
  return JSON.stringify(blocks);
}
