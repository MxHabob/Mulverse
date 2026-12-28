<script lang="ts">
import * as m from "../compat/messages.ts";
import { Button } from "@mulverse/ui/components/ui/button";
import FormField from "../compat/form-field.svelte";
import { api } from "../compat/api.ts";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@mulverse/ui/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from "../compat/select.ts";
import { templateInputSchema } from "../compat/forms.svelte.ts";
import { FormController } from "../compat/forms.svelte.ts";
import BilingualNameFields from "../compat/bilingual-name-fields.svelte";
import { suggestLocalTranslation } from "../compat/i18n.ts";

interface Props {
  open: boolean;
  name: string;
  nameAr: string;
  docType: string;
  entityType: string;
  onsubmit: () => void;
}

let {
  open = $bindable(),
  name = $bindable(),
  nameAr = $bindable(),
  docType = $bindable(),
  entityType = $bindable(),
  onsubmit,
}: Props = $props();

import { getLocale } from "#lib/paraglide/runtime.js";

interface DataSourceOption {
  key: string;
  docType: string;
  label: string;
}

function defaultDataSources(): DataSourceOption[] {
  const isAr = getLocale() === "ar";
  return [
    {
      key: "company.marketing",
      docType: "MARKETING_AD",
      label: isAr ? "الحملات التسويقية والإعلانات" : "Marketing & Campaigns",
    },
    {
      key: "editorial.article",
      docType: "ARTICLE_COVER",
      label: isAr ? "المقالات والنشرات الإخبارية" : "Editorial & Newsroom",
    },
    {
      key: "brand.identity",
      docType: "HERO_BANNER",
      label: isAr ? "الهوية البصرية والبانرات" : "Brand Identity & Banners",
    },
    {
      key: "editorial.press",
      docType: "PRESS_KIT",
      label: isAr ? "الحقيبة الصحفية" : "Press & Media Kit",
    },
    {
      key: "corporate.deck",
      docType: "CORPORATE_DECK",
      label: isAr ? "العروض المؤسسية" : "Corporate Presentations",
    },
    {
      key: "corporate.document",
      docType: "REPORT",
      label: isAr ? "التقارير والمستندات" : "Reports & Documents",
    },
    {
      key: "finance.invoice",
      docType: "RECEIPT",
      label: isAr ? "الفواتير والسندات" : "Invoices & Receipts",
    },
    {
      key: "custom.canvas",
      docType: "CUSTOM",
      label: isAr ? "تصميم حر" : "Custom Canvas",
    },
  ];
}

let dataSources = $state<DataSourceOption[]>(defaultDataSources());

$effect(() => {
  if (!open) return;
  const isArabic = getLocale() === "ar";
  api
    .listDocForgeSchemas()
    .then((schemas) => {
      if (Array.isArray(schemas) && schemas.length > 0) {
        dataSources = schemas.map((s) => ({
          key: s.provider_key,
          docType: s.document_type,
          label: (isArabic ? s.name_ar : s.name) ?? s.provider_key,
        }));
      }
    })
    .catch(() => {
      dataSources = defaultDataSources();
    });
});

function dataSourceLabel(key: string): string {
  const match = dataSources.find((ds) => ds.key === key);
  return match ? match.label : (dataSources[0]?.label ?? key);
}

function handleDataSourceChange(key: string | undefined) {
  if (!key) return;
  entityType = key;
  const match = dataSources.find((ds) => ds.key === key);
  if (match) {
    docType = match.docType;
  }
}

function entityForDocument(type: string): string {
  const byDoc = dataSources.find((ds) => ds.docType === type);
  if (byDoc) return byDoc.key;
  return "company.marketing";
}

function handleDocumentTypeChange(type: string | undefined) {
  if (!type) return;
  docType = type;
  entityType = entityForDocument(type);
}

function presetForDocument(type: string): string {
  if (type === "RECEIPT") return "receipt";
  if (type === "REPORT") return "transcript";
  if (type === "CERTIFICATE") return "certificate";
  return "blank";
}

const form = new FormController({
  initialValues: {
    name: "",
    name_ar: "",
    description: "",
    entity_type: "",
    document_type: "",
    preset: "",
  },
  schema: templateInputSchema,
});

async function handleSubmit() {
  form.values = {
    name,
    name_ar: nameAr,
    description: "",
    entity_type: entityType,
    document_type: docType,
    preset: presetForDocument(docType),
  };
  if (await form.submit(async () => {})) onsubmit();
}

const documentTypes = [
  "MARKETING_AD",
  "SOCIAL_POST",
  "HERO_BANNER",
  "PRESS_KIT",
  "ARTICLE_COVER",
  "CORPORATE_DECK",
  "REPORT",
  "RECEIPT",
  "CERTIFICATE",
  "CUSTOM",
];

function documentLabel(type: string) {
  const isAr = getLocale() === "ar";
  const labels: Record<string, string> = {
    MARKETING_AD: isAr ? "إعلان تسويقي" : "Marketing Ad",
    SOCIAL_POST: isAr ? "منشور تواصل اجتماعي" : "Social Post",
    HERO_BANNER: isAr ? "بانر رئيسي" : "Hero Banner",
    PRESS_KIT: isAr ? "مادة صحفية" : "Press Kit Asset",
    ARTICLE_COVER: isAr ? "غلاف مقال" : "Article Cover",
    CORPORATE_DECK: isAr ? "عرض مؤسسي" : "Corporate Deck",
    CERTIFICATE: m.template_doc_certificate(),
    ID_CARD: m.template_doc_id_card(),
    RECEIPT: m.template_doc_receipt(),
    REPORT: m.template_doc_report(),
    CUSTOM: m.template_doc_custom(),
  };
  return labels[type] ?? type;
}
</script>

<Dialog bind:open={open}>
  <DialogContent class="sm:max-w-120 text-start">
    <DialogHeader class="gap-0">
      <DialogTitle>{m.settings_templates_create_btn()}</DialogTitle>
    </DialogHeader>

    <div class="flex flex-col gap-5 py-2">
      <BilingualNameFields
        arId="name-ar"
        enId="name-en"
        arLabel={m.template_label_name_ar()}
        enLabel={m.template_label_name_en()}
        bind:arValue={nameAr}
        bind:enValue={name}
        arPlaceholder={m.template_placeholder_name_ar()}
        enPlaceholder={m.template_placeholder_name_en()}
        arError={form.errors.name_ar?.[0]}
        enError={form.errors.name?.[0]}
        kind="label"
        requestSuggestion={suggestLocalTranslation}
        enRequired
        disabled={form.isSubmitting}
        loadingMessage={m.bilingual_entry_loading()}
        failureMessage={m.bilingual_entry_failure()}
      />

      <FormField label={m.template_label_doc_type()} error={form.errors.document_type?.[0]} required>
        <Select type="single" value={docType} onValueChange={handleDocumentTypeChange}>
          <SelectTrigger class="w-full">{documentLabel(docType)}</SelectTrigger>
          <SelectContent>
            {#each documentTypes as value (value)}
              <SelectItem value={value}>{documentLabel(value)}</SelectItem>
            {/each}
          </SelectContent>
        </Select>
      </FormField>

      <FormField label={m.template_label_entity()} error={form.errors.entity_type?.[0]} required>
        <Select type="single" value={entityType} onValueChange={handleDataSourceChange}>
          <SelectTrigger class="w-full">{dataSourceLabel(entityType)}</SelectTrigger>
          <SelectContent>
            {#each dataSources as ds (ds.key)}
              <SelectItem value={ds.key}>{ds.label}</SelectItem>
            {/each}
          </SelectContent>
        </Select>
      </FormField>

      <p class="text-xs text-muted-foreground">
        {m.template_create_hint()}
      </p>
    </div>

    <DialogFooter class="gap-2">
      <Button variant="outline" size="sm" onclick={() => (open = false)}>{m.common_action_cancel()}</Button>
      <Button variant="default" size="sm" onclick={handleSubmit} disabled={form.isSubmitting}>{m.common_form_btn_create()}</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
