import { z } from "zod";

export const templateInputSchema = z.object({
  name: z.string().min(1),
  name_ar: z.string().optional(),
  name_en: z.string().optional(),
  description: z.string().optional(),
  description_ar: z.string().optional(),
  description_en: z.string().optional(),
  document_type: z.string().default("ad_banner"),
  entity_type: z.string().default("marketing"),
  page_size: z.string().default("A4"),
  page_width_mm: z.number().nullable().optional(),
  page_height_mm: z.number().nullable().optional(),
  orientation: z.string().default("portrait"),
  locale: z.string().optional(),
  tags: z.string().optional(),
});

export class FormController<T extends Record<string, unknown>> {
  values = $state<T>({} as T);
  errors = $state<Record<string, string>>({});
  submitting = $state(false);
  get isSubmitting() {
    return this.submitting;
  }
  private onSubmitFn?: (values: T) => Promise<void> | void;
  private schema?: z.ZodType<unknown>;

  constructor(options: {
    initialValues: T;
    schema?: z.ZodType<unknown>;
    onSubmit?: (values: T) => Promise<void> | void;
  }) {
    this.values = { ...options.initialValues };
    this.schema = options.schema;
    this.onSubmitFn = options.onSubmit;
  }

  async submit(fn?: (values: T) => Promise<void> | void): Promise<boolean> {
    if (fn) this.onSubmitFn = fn;
    return this.handleSubmit();
  }

  reset(nextValues?: T) {
    if (nextValues) this.values = { ...nextValues };
    this.errors = {};
  }

  setField<K extends keyof T>(key: K, value: T[K]) {
    this.values = { ...this.values, [key]: value };
  }

  async handleSubmit(e?: SubmitEvent): Promise<boolean> {
    e?.preventDefault();
    this.errors = {};
    if (this.schema) {
      const parsed = this.schema.safeParse(this.values);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? "form");
          this.errors[key] = issue.message;
        }
        return false;
      }
    }
    this.submitting = true;
    try {
      await this.onSubmitFn?.(this.values);
      return true;
    } finally {
      this.submitting = false;
    }
  }
}
