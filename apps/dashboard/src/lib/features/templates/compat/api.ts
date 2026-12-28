import {
  adminArchiveTemplate,
  adminCreateTemplate,
  adminDeleteTemplate,
  adminGetTemplate,
  adminListTemplateVersions,
  adminListTemplates,
  adminPublishTemplate,
  adminRestoreTemplate,
  adminRestoreTemplateVersion,
  adminSetDefaultTemplate,
  adminUpdateTemplate,
  type CreateDesignTemplateRequest,
  type DesignTemplate,
  type DesignTemplateVersion,
  type UpdateDesignTemplateRequest,
} from "@mulverse/sdk";
import { createDocument } from "@docforge/core";

export type TemplateDto = DesignTemplate & {
  code?: string;
  is_system?: boolean;
};

export type CreateTemplateRequest = CreateDesignTemplateRequest & {
  code?: string;
};
export type UpdateTemplateRequest = UpdateDesignTemplateRequest & {
  is_default?: boolean;
};
export type TemplateVersionDto = DesignTemplateVersion & {
  change_summary?: string | null;
};

export type TemplateBindingDto = {
  id: string;
  template_id: string;
  definition_id: string;
  created_at: string;
};

export type DocForgeFieldDef = {
  key: string;
  data_type: string;
  type?: string;
  label?: string;
  label_ar?: string;
  description?: string;
  properties?: Record<string, DocForgeFieldDef>;
  items?: DocForgeFieldDef;
};

export type DocForgeTableDef = {
  key: string;
  label?: string;
  label_ar?: string;
  columns: DocForgeFieldDef[];
};

export type DocForgeDataSourceSchema = {
  provider_key: string;
  document_type: string;
  name?: string;
  name_ar?: string;
  type?: string;
  label?: string;
  fields: DocForgeFieldDef[];
  tables: DocForgeTableDef[];
  properties?: Record<string, DocForgeFieldDef>;
};

export const queryKeys = {
  report: {
    all: ["mulverse-editor-templates"] as const,
    templates: (
      orgId: string,
      filter?: { documentType?: string; entityType?: string; status?: string },
    ) => ["mulverse-editor-templates", "list", orgId, filter ?? {}] as const,
    template: (id: string) =>
      ["mulverse-editor-templates", "detail", id] as const,
    templateVersions: (id: string) =>
      ["mulverse-editor-templates", "versions", id] as const,
    templateBindings: (defId: string) =>
      ["mulverse-editor-templates", "bindings", defId] as const,
    dataSourceSchemas: (orgId: string) =>
      ["mulverse-editor-templates", "schemas", orgId] as const,
  },
};

export function extractErrorMessage(
  err: unknown,
  fallback = "Unexpected error",
): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string" && err.trim()) return err;
  if (err && typeof err === "object") {
    const obj = err as Record<string, unknown>;
    if (typeof obj.message === "string" && obj.message.trim())
      return obj.message;
    if (typeof obj.error === "string" && obj.error.trim()) return obj.error;
  }
  return fallback;
}

async function unwrap<T>(
  request: Promise<{ data?: T; error?: unknown }>,
  label: string,
): Promise<T> {
  const res = await request;
  if (res.error) throw new Error(extractErrorMessage(res.error, label));
  if (res.data === undefined) throw new Error(label);
  return res.data;
}

export const api = {
  async listTemplates(filter?: {
    documentType?: string;
    entityType?: string;
    status?: string;
  }): Promise<TemplateDto[]> {
    return unwrap(
      adminListTemplates({
        query: {
          document_type: filter?.documentType,
          entity_type: filter?.entityType,
          status: filter?.status,
        },
      } as unknown as Parameters<typeof adminListTemplates>[0]),
      "Failed to load templates",
    );
  },

  async getTemplate(id: string): Promise<TemplateDto> {
    return unwrap(
      adminGetTemplate({ path: { id } }),
      "Failed to load template",
    );
  },

  async createTemplate(req: CreateTemplateRequest): Promise<TemplateDto> {
    const defaultDoc = createDocument(
      req.document_type ?? "ad_banner",
      req.entity_type ?? "marketing",
      req.locale === "en" ? "en" : "ar",
    );
    return unwrap(
      adminCreateTemplate({
        body: {
          ...req,
          document_json: req.document_json ?? JSON.stringify(defaultDoc),
        },
      }),
      "Failed to create template",
    );
  },

  async updateTemplate(
    id: string,
    req: UpdateTemplateRequest,
  ): Promise<TemplateDto> {
    return unwrap(
      adminUpdateTemplate({ path: { id }, body: req }),
      "Failed to update template",
    );
  },

  async deleteTemplate(id: string): Promise<void> {
    const res = await adminDeleteTemplate({ path: { id } });
    if (res.error) {
      throw new Error(
        extractErrorMessage(res.error, "Failed to delete template"),
      );
    }
  },

  async publishTemplate(id: string): Promise<TemplateDto> {
    return unwrap(
      adminPublishTemplate({ path: { id } }),
      "Failed to publish template",
    );
  },

  async archiveTemplate(id: string): Promise<TemplateDto> {
    return unwrap(
      adminArchiveTemplate({ path: { id } }),
      "Failed to archive template",
    );
  },

  async restoreTemplate(id: string): Promise<TemplateDto> {
    return unwrap(
      adminRestoreTemplate({ path: { id } }),
      "Failed to restore template",
    );
  },

  async setDefaultTemplate(id: string): Promise<TemplateDto> {
    return unwrap(
      adminSetDefaultTemplate({ path: { id } }),
      "Failed to set default template",
    );
  },

  async getTemplateVersions(id: string): Promise<TemplateVersionDto[]> {
    return unwrap(
      adminListTemplateVersions({ path: { id } }),
      "Failed to load template versions",
    );
  },

  async restoreTemplateVersion(
    id: string,
    versionId: string,
  ): Promise<TemplateDto> {
    return unwrap(
      adminRestoreTemplateVersion({ path: { id, version_id: versionId } }),
      "Failed to restore template version",
    );
  },

  async revertTemplateVersion(
    id: string,
    versionId: string,
  ): Promise<TemplateDto> {
    return this.restoreTemplateVersion(id, versionId);
  },

  async listDocForgeSchemas(): Promise<DocForgeDataSourceSchema[]> {
    return [];
  },

  async listTemplateBindings(
    _definitionId: string,
  ): Promise<TemplateBindingDto[]> {
    return [];
  },

  async createTemplateBinding(
    templateId: string,
    definitionId: string,
  ): Promise<TemplateBindingDto> {
    return {
      id: `bind-${Date.now().toString(36)}`,
      template_id: templateId,
      definition_id: definitionId,
      created_at: new Date().toISOString(),
    };
  },

  async deleteTemplateBinding(_id: string): Promise<void> {},

  async previewTemplate(
    _id: string,
    _data?: unknown,
    _locale?: string,
  ): Promise<Uint8Array> {
    return new Uint8Array();
  },
};
