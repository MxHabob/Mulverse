import { z } from "zod";

export const createApplicationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Application name must be at least 2 characters"),
  slug: z
    .string()
    .trim()
    .min(2, "Slug must be at least 2 characters")
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric and hyphens"),
  stable_key: z
    .string()
    .trim()
    .min(2, "Stable key must be at least 2 characters")
    .regex(
      /^[A-Za-z0-9_.-]+$/,
      "Stable key must be alphanumeric, underscores or dots",
    ),
  application_type: z.enum([
    "desktop_application",
    "web_application",
    "saa_s",
    "api",
    "service",
    "library",
  ] as const),
  description: z.string().trim().optional(),
});

export type CreateApplicationFormValues = z.infer<
  typeof createApplicationSchema
>;

export const updateApplicationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Application name must be at least 2 characters"),
  description: z.string().trim().optional(),
  application_type: z.enum([
    "desktop_application",
    "web_application",
    "saa_s",
    "api",
    "service",
    "library",
  ] as const),
  status: z.enum(["active", "disabled", "archived"] as const),
});

export type UpdateApplicationFormValues = z.infer<
  typeof updateApplicationSchema
>;

export const createEditionSchema = z.object({
  name: z.string().min(2, "Edition name must be at least 2 characters"),
  stable_key: z
    .string()
    .min(2, "Stable key must be at least 2 characters")
    .regex(
      /^[A-Za-z0-9_.-]+$/,
      "Stable key must be alphanumeric, underscores or dots",
    ),
  description: z.string().optional(),
  display_order: z.number().int().min(0).default(0),
});

export type CreateEditionFormValues = z.infer<typeof createEditionSchema>;

export const createPlanSchema = z.object({
  edition_id: z.string().min(1, "Edition is required"),
  name: z.string().trim().min(2, "Plan name must be at least 2 characters"),
  stable_key: z
    .string()
    .trim()
    .min(2, "Stable key must be at least 2 characters")
    .regex(
      /^[A-Za-z0-9_.-]+$/,
      "Stable key must be alphanumeric, underscores or dots",
    ),
  description: z.string().trim().optional(),
  display_order: z.number().int().min(0).default(0),
  entitlements: z.array(
    z.object({
      entitlement_definition_id: z.string().min(1),
      granted: z.boolean(),
      value: z.string().optional(),
    }),
  ),
  limits: z.array(
    z.object({
      limit_definition_id: z.string().min(1),
      max_value: z.number().int().nonnegative().nullable(),
    }),
  ),
});

export type CreatePlanFormValues = z.infer<typeof createPlanSchema>;
export type CreatePlanFormInput = z.input<typeof createPlanSchema>;

export const createEntitlementSchema = z.object({
  name: z.string().min(2, "Entitlement name must be at least 2 characters"),
  stable_key: z
    .string()
    .min(2, "Stable key must be at least 2 characters")
    .regex(
      /^[A-Za-z0-9_.-]+$/,
      "Stable key must be alphanumeric, underscores or dots",
    ),
  entitlement_type: z.enum(["boolean", "tier"] as const),
  description: z.string().optional(),
});

export type CreateEntitlementFormValues = z.infer<
  typeof createEntitlementSchema
>;
export type CreateEntitlementFormInput = z.input<
  typeof createEntitlementSchema
>;

export const createLimitSchema = z.object({
  name: z.string().min(2, "Limit name must be at least 2 characters"),
  stable_key: z
    .string()
    .min(2, "Stable key must be at least 2 characters")
    .regex(
      /^[a-z0-9_.-]+$/,
      "Stable key must be lowercase alphanumeric, underscores or dots",
    ),
  description: z.string().optional(),
  unit: z.string().optional(),
});

export type CreateLimitFormValues = z.infer<typeof createLimitSchema>;
export type CreateLimitFormInput = z.input<typeof createLimitSchema>;

export const createLicenseSchema = z
  .object({
    application_id: z.string().min(1, "Application is required"),
    customer_id: z.string().min(1, "Customer is required"),
    application_key_id: z.string().min(1, "Application key is required"),
    edition_id: z.string().optional(),
    plan_id: z.string().optional(),
    entitlements: z.array(
      z.object({
        entitlement_definition_id: z.string().min(1),
        granted: z.boolean(),
        value: z.string().optional(),
      }),
    ),
    limits: z.array(
      z.object({
        limit_definition_id: z.string().min(1),
        max_value: z.number().int().nonnegative().nullable(),
      }),
    ),
    offline_allowed: z.boolean().default(true),
    offline_grace_period_days: z.number().int().min(0).max(3650).default(14),
    valid_from: z.string().optional(),
    valid_until: z.string().optional(),
  })
  .superRefine((values, context) => {
    const validFrom = values.valid_from?.trim()
      ? new Date(values.valid_from).getTime()
      : Date.now();
    const validUntil = values.valid_until?.trim()
      ? new Date(values.valid_until).getTime()
      : null;

    if (!Number.isFinite(validFrom)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["valid_from"],
        message: "Enter a valid license start date",
      });
    }
    if (validUntil !== null && !Number.isFinite(validUntil)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["valid_until"],
        message: "Enter a valid license expiration date",
      });
    } else if (
      validUntil !== null &&
      Number.isFinite(validFrom) &&
      validUntil <= validFrom
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["valid_until"],
        message: "Expiration must be after the start date",
      });
    }
  });

export type CreateLicenseFormValues = z.infer<typeof createLicenseSchema>;
export type CreateLicenseFormInput = z.input<typeof createLicenseSchema>;

export const updateLicenseSchema = z
  .object({
    edition_id: z.string().optional(),
    entitlements: z.array(
      z.object({
        entitlement_definition_id: z.string().min(1),
        granted: z.boolean(),
        value: z.string().optional(),
      }),
    ),
    limits: z.array(
      z.object({
        limit_definition_id: z.string().min(1),
        max_value: z.number().int().nonnegative().nullable().optional(),
      }),
    ),
    max_version: z.string().optional(),
    min_version: z.string().optional(),
    offline_allowed: z.boolean(),
    offline_grace_period_days: z.number().int().min(0).max(3650).optional(),
    plan_id: z.string().optional(),
    valid_from: z.string().min(1, "Enter a valid license start date"),
    valid_until: z.string().optional(),
    verification_interval_hours: z.number().int().min(1).optional(),
  })
  .superRefine((values, context) => {
    const validFrom = new Date(values.valid_from).getTime();
    const validUntil = values.valid_until?.trim()
      ? new Date(values.valid_until).getTime()
      : null;
    if (!Number.isFinite(validFrom)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["valid_from"],
        message: "Enter a valid license start date",
      });
    }
    if (validUntil !== null && !Number.isFinite(validUntil)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["valid_until"],
        message: "Enter a valid license expiration date",
      });
    } else if (
      validUntil !== null &&
      Number.isFinite(validFrom) &&
      validUntil <= validFrom
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["valid_until"],
        message: "Expiration must be after the start date",
      });
    }
  });

export type UpdateLicenseFormValues = z.infer<typeof updateLicenseSchema>;
export type UpdateLicenseFormInput = z.input<typeof updateLicenseSchema>;

export const revokeLicenseActionSchema = z.object({
  reason: z.string().trim().min(3, "Enter a reason with at least 3 characters"),
});

export const renewLicenseActionSchema = z
  .object({
    new_valid_until: z.string().min(1, "Enter a renewal expiration date"),
  })
  .superRefine((values, context) => {
    const timestamp = new Date(values.new_valid_until).getTime();
    if (!Number.isFinite(timestamp) || timestamp <= Date.now()) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["new_valid_until"],
        message: "Renewal expiration must be in the future",
      });
    }
  });

export const generateKeySchema = z.object({
  application_id: z.string().min(1, "Application is required"),
  edition_id: z.string().optional(),
  plan_id: z.string().optional(),
  issued_to_customer_id: z.string().optional(),
  validity_days: z
    .number()
    .int()
    .min(1, "Key validity must be at least one day")
    .max(3650, "Key validity cannot exceed 3650 days")
    .optional(),
  license_validity_days: z
    .number()
    .int()
    .min(1, "License validity must be at least one day")
    .max(36500, "License validity cannot exceed 36500 days")
    .optional(),
});

export type GenerateKeyFormValues = z.infer<typeof generateKeySchema>;

export const updateApplicationKeySchema = z
  .object({
    issued_to_customer_id: z.string().optional(),
    expires_at: z.string().datetime({ offset: true }).optional(),
  })
  .superRefine((values, context) => {
    if (
      values.expires_at &&
      new Date(values.expires_at).getTime() <= Date.now()
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["expires_at"],
        message: "Key expiration must be in the future",
      });
    }
  });

export const revokeApplicationKeySchema = z.object({
  reason: z
    .string()
    .trim()
    .min(2, "Enter a reason with at least two characters"),
});

export const createChannelSchema = z.object({
  name: z.string().min(2, "Channel name is required"),
  stable_key: z
    .string()
    .min(2, "Stable key is required")
    .regex(
      /^[a-z0-9_.-]+$/,
      "Stable key must be alphanumeric, underscores or dots",
    ),
  description: z.string().optional(),
  display_order: z.number().int().min(0).default(0),
});

export type CreateChannelFormValues = z.infer<typeof createChannelSchema>;
export type CreateChannelFormInput = z.input<typeof createChannelSchema>;

export const createReleaseSchema = z.object({
  channel_id: z.string().min(1, "Channel is required"),
  version: z
    .string()
    .min(1, "Semver version is required")
    .regex(/^v?\d+\.\d+\.\d+/, "Must follow semantic versioning (e.g. 1.0.0)"),
  release_notes: z.string().optional(),
  min_upgrade_version: z.string().optional(),
});

export type CreateReleaseFormValues = z.infer<typeof createReleaseSchema>;
export type CreateReleaseFormInput = z.input<typeof createReleaseSchema>;

export const artifactUploadSchema = z.object({
  component: z.enum(["desktop", "mobile", "web", "api", "cli"] as const),
  format: z
    .string()
    .trim()
    .min(1, "Format is required")
    .regex(
      /^[a-z0-9][a-z0-9_.-]*$/,
      "Use lowercase letters, numbers, dots, hyphens, or underscores",
    ),
  platform: z
    .string()
    .trim()
    .min(1, "Platform is required")
    .regex(
      /^[a-z0-9][a-z0-9_-]*$/,
      "Use lowercase letters, numbers, hyphens, or underscores",
    ),
  architecture: z
    .string()
    .trim()
    .min(1, "Architecture is required")
    .regex(
      /^[a-z0-9][a-z0-9_-]*$/,
      "Use lowercase letters, numbers, hyphens, or underscores",
    ),
  file_name: z.string().trim().min(1, "File name is required"),
  storage_path: z
    .string()
    .trim()
    .url("Enter a valid HTTPS artifact URL")
    .refine((value) => {
      const url = new URL(value);
      const host = url.hostname.toLowerCase();
      return (
        url.protocol === "https:" &&
        (host === "updates.mulverse.com" ||
          host === "mulverse.com" ||
          host.endsWith(".mulverse.com"))
      );
    }, "Artifact URL must use HTTPS on a Mulverse domain"),
  checksum_sha256: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/, "Checksum must be 64 hexadecimal characters"),
  file_size_bytes: z
    .number()
    .int()
    .positive("File size must be greater than zero"),
  signature: z.string().optional(),
});

export type ArtifactUploadFormValues = z.infer<typeof artifactUploadSchema>;
export type ArtifactUploadFormInput = z.input<typeof artifactUploadSchema>;

export const createCustomerSchema = z.object({
  name: z.string().trim().min(2, "Customer name is required"),
  slug: z
    .string()
    .trim()
    .min(2, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric and hyphens"),
});

export type CreateCustomerFormValues = z.infer<typeof createCustomerSchema>;

export const updateCustomerSchema = z.object({
  name: z.string().trim().min(2, "Customer name is required"),
  slug: z
    .string()
    .trim()
    .min(2, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric and hyphens"),
  status: z.enum(["active", "suspended", "terminated"] as const),
  custom_domain: z.string().trim(),
});

export type UpdateCustomerFormValues = z.infer<typeof updateCustomerSchema>;

export const createEntityFormSchema = z
  .object({
    kind: z.enum(["applications", "customers"] as const),
    name: z.string(),
    slug: z.string(),
    stable_key: z.string(),
    description: z.string(),
  })
  .superRefine((values, context) => {
    const parsed =
      values.kind === "applications"
        ? createApplicationSchema.safeParse({
            name: values.name,
            slug: values.slug,
            stable_key: values.stable_key,
            description: values.description || undefined,
            application_type: "web_application",
          })
        : createCustomerSchema.safeParse({
            name: values.name,
            slug: values.slug,
          });

    if (!parsed.success) {
      for (const issue of parsed.error.issues) context.addIssue(issue);
    }
  });

export type CreateEntityFormValues = z.infer<typeof createEntityFormSchema>;

export const inviteMemberSchema = z.object({
  email: z.string().email("Valid email address is required"),
  role_id: z.string().min(1, "Role is required"),
  invited_by: z.string().min(1, "Inviter ID is required"),
});

export type InviteMemberFormValues = z.infer<typeof inviteMemberSchema>;

export const createCustomerRoleSchema = z.object({
  name: z.string().trim().min(2, "Role name must be at least 2 characters"),
  slug: z
    .string()
    .trim()
    .min(2, "Role identifier must be at least 2 characters")
    .regex(
      /^[a-z0-9_.-]+$/,
      "Use lowercase letters, numbers, underscores, dots, or hyphens",
    ),
  description: z.string().optional(),
  permission_ids: z.array(z.string().uuid()),
});

export type CreateCustomerRoleFormValues = z.infer<
  typeof createCustomerRoleSchema
>;
export type CreateCustomerRoleFormInput = z.input<
  typeof createCustomerRoleSchema
>;

export const assignMemberRoleSchema = z.object({
  role_id: z.string().uuid(),
});

export type AssignMemberRoleFormValues = z.infer<typeof assignMemberRoleSchema>;

export const createUserSchema = z.object({
  email: z.string().email("Valid email address is required"),
  first_name: z.string().min(1, "First name is required"),
  last_name: z.string().min(1, "Last name is required"),
  password: z
    .string()
    .optional()
    .refine(
      (value) => !value || value.length >= 8,
      "Password must be at least 8 characters",
    )
    .transform((value) => value || undefined),
  timezone: z.string().default("UTC"),
  locale: z.string().default("en-US"),
});

export type CreateUserFormValues = z.infer<typeof createUserSchema>;
export type CreateUserFormInput = z.input<typeof createUserSchema>;

export const updateUserSchema = z.object({
  email: z.string().email("Valid email address is required"),
  first_name: z.string().trim().min(1, "First name is required"),
  last_name: z.string().trim().min(1, "Last name is required"),
  phone_number: z.string().trim().optional(),
  password: z
    .string()
    .optional()
    .refine(
      (value) => !value || value.length >= 8,
      "Password must be at least 8 characters",
    )
    .transform((value) => value || undefined),
  status: z.enum(["active", "invited", "suspended", "deactivated"] as const),
  timezone: z.string().default("UTC"),
  locale: z.string().default("en-US"),
});

export type UpdateUserFormValues = z.infer<typeof updateUserSchema>;
export type UpdateUserFormInput = z.input<typeof updateUserSchema>;

export const createDepartmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Department name must be at least 2 characters"),
  code: z
    .string()
    .trim()
    .min(2, "Department code must be at least 2 characters"),
  description: z.string().trim().optional(),
});

export type CreateDepartmentFormValues = z.infer<typeof createDepartmentSchema>;
export type CreateDepartmentFormInput = z.input<typeof createDepartmentSchema>;

export const createEmployeeSchema = z.object({
  user_id: z.string().min(1, "Platform user is required"),
  employee_number: z.string().trim().min(1, "Employee number is required"),
  work_email: z.string().email("Valid work email is required"),
  job_title: z.string().trim().min(1, "Job title is required"),
  hire_date: z.string().min(1, "Hire date is required"),
  employment_type: z.enum([
    "full_time",
    "part_time",
    "contractor",
    "intern",
  ] as const),
  department_id: z.string().optional(),
});

export type CreateEmployeeFormValues = z.infer<typeof createEmployeeSchema>;
export type CreateEmployeeFormInput = z.input<typeof createEmployeeSchema>;

export const applicationKeyFormSchema = z
  .object({
    mode: z.enum(["create", "edit"] as const),
    application_id: z.string().min(1, "Application is required"),
    key_type: z.enum(["redeemable", "customer_bound"] as const),
    issued_to_customer_id: z.string(),
    edition_id: z.string(),
    plan_id: z.string(),
    validity_days: z
      .number()
      .int()
      .min(1, "Key validity must be at least one day")
      .max(3650, "Key validity cannot exceed 3650 days")
      .optional(),
    license_validity_days: z
      .number()
      .int()
      .min(1, "License validity must be at least one day")
      .max(36500, "License validity cannot exceed 36500 days")
      .optional(),
    quantity: z
      .number()
      .int()
      .min(1, "Quantity must be at least 1")
      .max(500, "Cannot generate more than 500 keys at once")
      .optional(),
    expires_at: z.string(),
  })
  .superRefine((values, context) => {
    if (
      values.mode === "create" &&
      values.key_type === "customer_bound" &&
      !values.issued_to_customer_id
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["issued_to_customer_id"],
        message: "Select a customer for a customer-bound key",
      });
    }
    if (values.mode === "edit" && values.expires_at.trim()) {
      const expiresAt = new Date(values.expires_at).getTime();
      if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["expires_at"],
          message: "Key expiration must be a future date",
        });
      }
    }
  });

export type ApplicationKeyFormValues = z.infer<typeof applicationKeyFormSchema>;
