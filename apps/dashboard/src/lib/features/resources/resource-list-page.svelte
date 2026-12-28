<script lang="ts">
import { goto } from "$app/navigation";
import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/svelte-query";
import {
  CircleAlert,
  ClipboardList,
  Download,
  Plus,
  RefreshCw,
  Users,
} from "@lucide/svelte";
import { Button } from "@mulverse/ui/components/ui/button";
import { Card, CardTitle } from "@mulverse/ui/components/ui/card";
import {
  SvelteGrid,
  type GridActionEvent,
  type GridColumnDef,
  type GridRowsChangeEvent,
} from "@mulverse/svelte-grid";
import { m } from "#lib/paraglide/messages.js";
import { translateStatus } from "#lib/localization.js";
import {
  resourceQueryOptions,
  resourceCreateOptionsQueryOptions,
  createDepartmentMutationOptions,
  createEntitlementMutationOptions,
  createEmployeeMutationOptions,
  createLimitMutationOptions,
  createLicenseMutationOptions,
  createPlanMutationOptions,
  createReleaseMutationOptions,
  createUserMutationOptions,
  deleteResourceMutationOptions,
  updateLicenseMutationOptions,
  updatePlanMutationOptions,
  updateTrialCustomerMutationOptions,
  updateTrialStatusMutationOptions,
  updateResourceCellMutationOptions,
  updateCustomerMutationOptions,
  updateCompanyDepartmentMutationOptions,
  updateCompanyEmployeeMutationOptions,
  updateUserMutationOptions,
  planDetailsQueryOptions,
  reactivateLicenseMutationOptions,
  suspendLicenseMutationOptions,
  revokeLicenseMutationOptions,
  renewLicenseMutationOptions,
  deactivateActivationMutationOptions,
  createEditionMutationOptions,
  updateEditionMutationOptions,
  publishReleaseMutationOptions,
  withdrawReleaseMutationOptions,
  restoreReleaseMutationOptions,
  type ResourceCreateOptions,
  type DashboardRecord,
  type DashboardResource,
} from "#lib/queries.js";
import {
  DASHBOARD_CONTEXT,
  type DashboardContext,
  type CreateKind,
} from "#lib/core/dashboard-context.js";
import { getContext } from "svelte";
import { listArtifacts } from "@mulverse/sdk";
import ResourceCreateSheet, {
  type CreatableResource,
  type ResourceCreateSubmission,
} from "#lib/features/resources/resource-create-sheet.svelte";
import ResourceDeleteDialog from "#lib/features/resources/resource-delete-dialog.svelte";
import TrialEditSheet from "#lib/features/resources/trial-edit-sheet.svelte";
import LicenseEditSheet from "#lib/features/resources/license-edit-sheet.svelte";
import ReleaseArtifactsSheet from "#lib/features/resources/release-artifacts-sheet.svelte";
import CustomerEditSheet from "#lib/features/resources/customer-edit-sheet.svelte";
import DepartmentResourcesSheet from "#lib/features/resources/department-resources-sheet.svelte";
import DepartmentEditSheet from "#lib/features/resources/department-edit-sheet.svelte";
import EmployeeEditSheet from "#lib/features/resources/employee-edit-sheet.svelte";
import UserEditSheet from "#lib/features/resources/user-edit-sheet.svelte";
import EditionSheet from "#lib/features/resources/edition-sheet.svelte";
import type {
  CatalogItemStatus,
  CreateEditionRequest,
  DepartmentStatus,
  EmploymentStatus,
  EmploymentType,
  UpdateDepartmentRequest,
  UpdateEditionRequest,
  UpdateEmployeeRequest,
  UpdateUserRequest,
  UserStatus,
} from "@mulverse/sdk";
import type { UpdateCustomerFormValues } from "#lib/schemas.js";

type Column = {
  key: string;
  label: string;
  date?: boolean;
  status?: boolean;
  id?: boolean;
  person?: boolean;
};
type Props = {
  title: string;
  description: string;
  resource: DashboardResource;
  columns: Column[];
  applicationId?: string;
  instanceId?: string;
  createKind?: CreateKind;
};

let {
  title,
  description,
  resource,
  columns,
  applicationId = "",
  instanceId = "",
  createKind,
}: Props = $props();
const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
const queryClient = useQueryClient();
let planEditTarget = $state<{ id: string } | null>(null);
let planSheetMode = $state<"create" | "edit">("create");
const resourceQuery = createQuery(() =>
  resourceQueryOptions(resource, applicationId, instanceId),
);
const createOptionsQuery = createQuery(() =>
  resourceCreateOptionsQueryOptions(resource, applicationId),
);
const planDetailsQuery = createQuery(() =>
  planDetailsQueryOptions(planEditTarget?.id ?? ""),
);
const createDepartmentMutation = createMutation(() =>
  createDepartmentMutationOptions(queryClient),
);
const createEmployeeMutation = createMutation(() =>
  createEmployeeMutationOptions(queryClient),
);
const createUserMutation = createMutation(() =>
  createUserMutationOptions(queryClient),
);
const createPlanMutation = createMutation(() =>
  createPlanMutationOptions(queryClient, applicationId),
);
const createEntitlementMutation = createMutation(() =>
  createEntitlementMutationOptions(queryClient, applicationId),
);
const createLimitMutation = createMutation(() =>
  createLimitMutationOptions(queryClient, applicationId),
);
const createLicenseMutation = createMutation(() =>
  createLicenseMutationOptions(queryClient),
);
const createReleaseMutation = createMutation(() =>
  createReleaseMutationOptions(queryClient, applicationId),
);
const publishReleaseMutation = createMutation(() =>
  publishReleaseMutationOptions(queryClient),
);
const withdrawReleaseMutation = createMutation(() =>
  withdrawReleaseMutationOptions(queryClient),
);
const restoreReleaseMutation = createMutation(() =>
  restoreReleaseMutationOptions(queryClient),
);
const deleteCustomerMutation = createMutation(() =>
  deleteResourceMutationOptions(queryClient, "customers", applicationId),
);
const deletePlanMutation = createMutation(() =>
  deleteResourceMutationOptions(queryClient, "plans", applicationId),
);
const deleteUserMutation = createMutation(() =>
  deleteResourceMutationOptions(queryClient, "users", applicationId),
);
const deleteEntitlementMutation = createMutation(() =>
  deleteResourceMutationOptions(queryClient, "entitlements", applicationId),
);
const deleteLimitMutation = createMutation(() =>
  deleteResourceMutationOptions(queryClient, "limits", applicationId),
);
const deleteDepartmentMutation = createMutation(() =>
  deleteResourceMutationOptions(queryClient, "departments", applicationId),
);
const deleteEmployeeMutation = createMutation(() =>
  deleteResourceMutationOptions(queryClient, "employees", applicationId),
);
const deleteEditionMutation = createMutation(() =>
  deleteResourceMutationOptions(queryClient, "editions", applicationId),
);
const createEditionMutation = createMutation(() =>
  createEditionMutationOptions(queryClient, applicationId),
);
const updateEditionMutation = createMutation(() =>
  updateEditionMutationOptions(queryClient),
);
const updateDepartmentMutation = createMutation(() =>
  updateCompanyDepartmentMutationOptions(queryClient),
);
const updateEmployeeMutation = createMutation(() =>
  updateCompanyEmployeeMutationOptions(queryClient),
);
const updateUserMutation = createMutation(() =>
  updateUserMutationOptions(queryClient),
);
const updateTrialCustomerMutation = createMutation(() =>
  updateTrialCustomerMutationOptions(queryClient),
);
const updateTrialStatusMutation = createMutation(() =>
  updateTrialStatusMutationOptions(queryClient),
);
const updateLicenseMutation = createMutation(() =>
  updateLicenseMutationOptions(queryClient),
);
const suspendLicenseMutation = createMutation(() =>
  suspendLicenseMutationOptions(queryClient),
);
const reactivateLicenseMutation = createMutation(() =>
  reactivateLicenseMutationOptions(queryClient),
);
const revokeLicenseMutation = createMutation(() =>
  revokeLicenseMutationOptions(queryClient),
);
const renewLicenseMutation = createMutation(() =>
  renewLicenseMutationOptions(queryClient),
);
const deactivateActivationMutation = createMutation(() =>
  deactivateActivationMutationOptions(queryClient),
);
const updatePlanMutation = createMutation(() =>
  updatePlanMutationOptions(queryClient),
);
const updateMutation = createMutation(() =>
  updateResourceCellMutationOptions(queryClient, resource, applicationId),
);
const creatableResource = $derived(getCreatableResource(resource));
const createOptions = $derived(createOptionsQuery.data ?? emptyCreateOptions());
const createOptionsError = $derived(
  createOptionsQuery.error instanceof Error
    ? createOptionsQuery.error.message
    : createOptionsQuery.isError
      ? m.dashboard_action_failed()
      : resource === "plans" &&
          planSheetMode === "edit" &&
          planDetailsQuery.error instanceof Error
        ? planDetailsQuery.error.message
        : resource === "plans" &&
            planSheetMode === "edit" &&
            planDetailsQuery.isError
          ? m.dashboard_action_failed()
          : "",
);
const baseOptionsLoading = $derived(createOptionsQuery.isLoading);
const planDetailsLoading = $derived(planDetailsQuery.isLoading);
const createOptionsLoading = $derived(
  (Boolean(
    creatableResource &&
      ["employees", "plans", "licenses", "releases"].includes(
        creatableResource,
      ),
  ) &&
    baseOptionsLoading) ||
    (resource === "plans" &&
      planSheetMode === "edit" &&
      Boolean(planEditTarget) &&
      planDetailsLoading),
);
const rows = $derived(resourceQuery.data ?? []);
const loading = $derived(resourceQuery.isPending);
const error = $derived(
  resourceQuery.error instanceof Error
    ? resourceQuery.error.message
    : resourceQuery.isError
      ? m.dashboard_action_failed()
      : "",
);
let savingChanges = $state(false);
let createSheetOpen = $state(false);
let deleteDialogOpen = $state(false);
let deleteTarget = $state<{
  id: string;
  name: string;
  resource:
    | "customers"
    | "plans"
    | "editions"
    | "users"
    | "entitlements"
    | "limits"
    | "departments"
    | "employees";
} | null>(null);
let deleteError = $state("");
let trialEditTarget = $state<{
  id: string;
  status: string;
  customerId: string;
} | null>(null);
let trialEditSheetOpen = $state(false);
let licenseEditTarget = $state<{ id: string } | null>(null);
let licenseEditSheetOpen = $state(false);
let releaseArtifactsTarget = $state<{
  id: string;
  version: string;
  status: "draft" | "published" | "withdrawn";
} | null>(null);
let releaseArtifactsOpen = $state(false);
let releaseActionTarget = $state<{
  id: string;
  version: string;
  status: "draft" | "published" | "withdrawn";
  action: "publish" | "withdraw" | "restore";
} | null>(null);
let releaseActionOpen = $state(false);
let releaseActionPending = $state(false);
let releaseActionError = $state("");
let customerEditTarget = $state<{
  id: string;
  name: string;
  slug: string;
  status: string;
  custom_domain?: string | null;
} | null>(null);
let customerEditOpen = $state(false);
let departmentResourcesTarget = $state<{ id: string; name: string } | null>(
  null,
);
let departmentResourcesOpen = $state(false);
let departmentEditTarget = $state<{
  id: string;
  name: string;
  description: string;
  status: DepartmentStatus;
} | null>(null);
let departmentEditOpen = $state(false);
let employeeEditTarget = $state<{
  id: string;
  first_name: string;
  last_name: string;
  job_title: string;
  work_email: string;
  work_phone: string;
  employment_type: EmploymentType;
  employment_status: EmploymentStatus;
} | null>(null);
let employeeEditOpen = $state(false);
let userEditTarget = $state<{
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone_number: string;
  status: UserStatus;
  timezone: string;
  locale: string;
} | null>(null);
let userEditOpen = $state(false);
let editionSheetOpen = $state(false);
let editionSheetMode = $state<"create" | "edit">("create");
let editionEditTarget = $state<{
  id: string;
  name: string;
  stable_key: string;
  description: string;
  status: CatalogItemStatus;
} | null>(null);
const updateCustomerMutation = createMutation(() =>
  updateCustomerMutationOptions(queryClient),
);
const deletePending = $derived(
  deleteCustomerMutation.isPending ||
    deletePlanMutation.isPending ||
    deleteEditionMutation.isPending ||
    deleteUserMutation.isPending ||
    deleteEntitlementMutation.isPending ||
    deleteLimitMutation.isPending ||
    deleteDepartmentMutation.isPending ||
    deleteEmployeeMutation.isPending,
);
const deletableResource = $derived(
  getDeletableResource(resource, applicationId),
);
const deleteDialogTitle = $derived(
  deleteTarget?.resource === "users"
    ? m.dashboard_delete_user_title()
    : deleteTarget?.resource === "plans"
      ? m.dashboard_delete_plan_title()
      : deleteTarget?.resource === "entitlements"
        ? m.dashboard_delete_entitlement_title()
        : deleteTarget?.resource === "limits"
          ? m.dashboard_delete_limit_title()
          : m.dashboard_delete_customer_title(),
);
const deleteDialogDescription = $derived(
  deleteTarget
    ? deleteTarget.resource === "users"
      ? m.dashboard_delete_user_description({ name: deleteTarget.name })
      : m.dashboard_delete_related_description({ name: deleteTarget.name })
    : "",
);
const deleteConfirmLabel = $derived(
  deleteTarget?.resource === "users"
    ? m.dashboard_delete_user()
    : m.dashboard_delete(),
);

const visibleRows = $derived(
  rows.filter((row) => {
    const query = dashboard.state.searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      Object.values(row).some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(query),
      );
    return matchesSearch;
  }),
);
const pageCopy = $derived.by(() => {
  const locale = dashboard.state.locale.current;
  const pageTitle =
    resource === "customers"
      ? m.dashboard_customers()
      : resource === "departments"
        ? m.dashboard_departments()
        : resource === "company"
          ? m.dashboard_company_teams()
          : resource === "employees"
            ? m.dashboard_employees()
            : resource === "users"
              ? title === "Team members"
                ? m.dashboard_team_members()
                : m.dashboard_platform_users()
              : resource === "audit"
                ? m.dashboard_audit_log()
                : resource === "trials"
                  ? m.dashboard_trials()
                  : resource === "plans"
                    ? m.dashboard_plans()
                    : resource === "editions"
                      ? m.dashboard_editions()
                      : resource === "entitlements"
                        ? m.dashboard_plan_entitlements()
                        : resource === "limits"
                          ? m.dashboard_plan_limits()
                          : resource === "licenses"
                            ? m.dashboard_licenses()
                            : resource === "keys"
                              ? m.dashboard_application_keys()
                              : resource === "releases"
                                ? m.dashboard_releases()
                                : title;
  const descriptionText =
    resource === "customers"
      ? applicationId
        ? m.dashboard_application_customers_intro()
        : m.dashboard_customers_intro()
      : resource === "departments"
        ? m.dashboard_departments_intro()
        : resource === "company"
          ? m.dashboard_company_intro()
          : resource === "employees"
            ? m.dashboard_employees_intro()
            : resource === "users"
              ? title === "Team members"
                ? m.dashboard_team_members_intro()
                : m.dashboard_users_intro()
              : resource === "audit"
                ? m.dashboard_audit_intro()
                : resource === "trials"
                  ? m.dashboard_trials_intro()
                  : resource === "plans"
                    ? m.dashboard_plans_intro()
                    : resource === "entitlements"
                      ? m.dashboard_entitlements_intro()
                      : resource === "limits"
                        ? m.dashboard_limits_intro()
                        : resource === "licenses"
                          ? m.dashboard_licenses_intro()
                          : resource === "keys"
                            ? m.dashboard_keys_intro()
                            : resource === "releases"
                              ? m.dashboard_releases_intro()
                              : description;
  return {
    title: pageTitle,
    description: descriptionText,
    columns: columns.map((column) => ({
      ...column,
      label: translateColumn(column.label),
    })),
    noMatches: m.dashboard_no_matching_records(),
    noData: m.dashboard_no_title_yet({
      title: locale === "ar" ? pageTitle : pageTitle.toLowerCase(),
    }),
    noMatchesDescription: m.dashboard_try_changing_search(),
    noDataDescription: m.dashboard_records_will_appear(),
    addCustomer: m.dashboard_add_customer(),
    createApplication: m.dashboard_create_application(),
    refresh: m.dashboard_refresh(),
    refreshing: m.dashboard_refreshing(),
    export: m.dashboard_export_csv(),
    create: m.dashboard_create(),
    statusUnknown: m.dashboard_status_unknown(),
    rowChangesNotSupported: m.dashboard_grid_row_changes_not_supported(),
    retry: m.dashboard_retry(),
  };
});

const hasRowActions = $derived(
  Boolean(deletableResource) ||
    resource === "trials" ||
    resource === "licenses" ||
    resource === "releases" ||
    resource === "departments" ||
    resource === "employees" ||
    resource === "editions" ||
    (resource === "customers" && !applicationId),
);
const gridColumns = $derived<GridColumnDef[]>([
  ...pageCopy.columns.map((column) => ({
    id: column.key,
    prop: column.key,
    header: column.label,
    width: column.id
      ? 170
      : column.person
        ? 190
        : column.date
          ? 150
          : column.status
            ? 145
            : 135,
    type: column.status
      ? ("badge" as const)
      : column.date
        ? ("date" as const)
        : column.key === "display_order"
          ? ("integer" as const)
          : ("text" as const),
    readonly: !isEditableField(resource, applicationId, column.key),
    sortable: true,
    cellClass: column.id ? "font-mono text-muted-foreground" : undefined,
    ...(column.status && isEditableField(resource, applicationId, column.key)
      ? {
          type: "enum" as const,
          options: statusOptions(resource),
        }
      : {}),
    accessor: column.person
      ? (row: DashboardRecord) =>
          [textValue(row.first_name), textValue(row.last_name)]
            .filter(Boolean)
            .join(" ") || textValue(row[column.key])
      : undefined,
  })),
  ...(hasRowActions
    ? [
        {
          id: "actions",
          prop: "actions",
          header: m.dashboard_column_action(),
          pin: "right" as const,
          width: resource === "users" || resource === "releases" ? 168 : 130,
          type: "action" as const,
          readonly: true,
          sortable: false,
          meta: {
            items: [
              ...(resource === "trials"
                ? [
                    {
                      id: "edit",
                      icon: "Pencil",
                      label: m.dashboard_edit_trial(),
                      variant: "ghost" as const,
                    },
                  ]
                : []),
              ...(resource === "licenses"
                ? [
                    {
                      id: "edit",
                      icon: "Pencil",
                      label: m.dashboard_edit_license(),
                      variant: "ghost" as const,
                    },
                  ]
                : []),
              ...(resource === "releases"
                ? [
                    {
                      id: "artifacts",
                      icon: "Package",
                      label: m.dashboard_release_artifacts(),
                      variant: "ghost" as const,
                    },
                    {
                      id: "publish",
                      icon: "Upload",
                      label: m.dashboard_publish_release(),
                      variant: "ghost" as const,
                      visible: (row: DashboardRecord) =>
                        textValue(row.status) === "draft",
                    },
                    {
                      id: "withdraw",
                      icon: "Ban",
                      label: m.dashboard_withdraw_release(),
                      variant: "destructive" as const,
                      visible: (row: DashboardRecord) =>
                        textValue(row.status) === "published",
                    },
                    {
                      id: "restore",
                      icon: "Refresh",
                      label: m.dashboard_restore_release(),
                      variant: "ghost" as const,
                      visible: (row: DashboardRecord) =>
                        textValue(row.status) === "withdrawn",
                    },
                  ]
                : []),
              ...(resource === "customers" && !applicationId
                ? [
                    {
                      id: "access",
                      icon: "Shield",
                      label: m.dashboard_customer_access(),
                      variant: "ghost" as const,
                    },
                    {
                      id: "edit",
                      icon: "Pencil",
                      label: m.dashboard_edit_customer(),
                      variant: "ghost" as const,
                    },
                  ]
                : []),
              ...(resource === "plans"
                ? [
                    {
                      id: "edit",
                      icon: "Pencil",
                      label: m.dashboard_plan_edit(),
                      variant: "ghost" as const,
                    },
                  ]
                : []),
              ...(resource === "editions"
                ? [
                    {
                      id: "edit",
                      icon: "Pencil",
                      label: m.dashboard_editions(),
                      variant: "ghost" as const,
                    },
                  ]
                : []),
              ...(resource === "departments"
                ? [
                    {
                      id: "resources",
                      icon: "Layers",
                      label: m.dashboard_assign_resources(),
                      variant: "ghost" as const,
                    },
                    {
                      id: "edit",
                      icon: "Pencil",
                      label: m.dashboard_edit_department(),
                      variant: "ghost" as const,
                    },
                  ]
                : []),
              ...(resource === "employees"
                ? [
                    {
                      id: "edit",
                      icon: "Pencil",
                      label: m.dashboard_edit_employee(),
                      variant: "ghost" as const,
                    },
                  ]
                : []),
              ...(resource === "users"
                ? [
                    {
                      id: "edit",
                      icon: "Pencil",
                      label: m.dashboard_edit_user(),
                      variant: "ghost" as const,
                    },
                    {
                      id: "activate",
                      icon: "CheckCircle",
                      label: m.dashboard_activate_user(),
                      variant: "ghost" as const,
                      visible: (row: DashboardRecord) =>
                        textValue(row.status) !== "active",
                    },
                    {
                      id: "suspend",
                      icon: "ShieldAlert",
                      label: m.dashboard_suspend_user(),
                      variant: "ghost" as const,
                      visible: (row: DashboardRecord) =>
                        textValue(row.status) === "active",
                      disabled: (row: DashboardRecord) =>
                        textValue(row.id) === dashboard.state.user?.id,
                    },
                  ]
                : []),
              ...(deletableResource
                ? [
                    {
                      id: "delete",
                      icon: "Trash2",
                      label:
                        deletableResource === "users"
                          ? m.dashboard_delete_user()
                          : m.dashboard_delete(),
                      variant: "destructive" as const,
                      visible: (row: DashboardRecord) =>
                        deletableResource !== "users" ||
                        textValue(row.id) !== dashboard.state.user?.id,
                    },
                  ]
                : []),
            ],
          },
        },
      ]
    : []),
]);
const hasEditableColumns = $derived(
  gridColumns.some((column) => !column.readonly),
);

function isEditableField(
  resource: DashboardResource,
  applicationId: string,
  field: string,
): boolean {
  if (resource === "customers") {
    return (
      !applicationId &&
      (field === "name" || field === "slug" || field === "status")
    );
  }
  return (
    resource === "plans" &&
    (field === "name" || field === "display_order" || field === "status")
  );
}

function statusOptions(
  resource: DashboardResource,
): { value: string; label: string }[] {
  if (resource === "customers") {
    return [
      { value: "active", label: m.dashboard_active() },
      { value: "suspended", label: m.dashboard_suspended() },
      { value: "terminated", label: m.dashboard_terminated() },
    ];
  }
  if (resource === "plans") {
    return [
      { value: "active", label: m.dashboard_active() },
      { value: "deprecated", label: m.dashboard_deprecated() },
      { value: "disabled", label: m.dashboard_disabled() },
    ];
  }
  return [
    { value: "active", label: m.dashboard_active() },
    { value: "invited", label: m.dashboard_invited() },
    { value: "suspended", label: m.dashboard_suspended() },
    { value: "deactivated", label: m.dashboard_deactivated() },
  ];
}

function getDeletableResource(
  value: DashboardResource,
  applicationId: string,
):
  | "customers"
  | "plans"
  | "editions"
  | "users"
  | "entitlements"
  | "limits"
  | "departments"
  | "employees"
  | undefined {
  if (value === "customers" && !applicationId) return "customers";
  if (value === "plans" && applicationId) return "plans";
  if (value === "editions" && applicationId) return "editions";
  if (value === "entitlements" && applicationId) return "entitlements";
  if (value === "limits" && applicationId) return "limits";
  if (value === "departments") return "departments";
  if (value === "employees") return "employees";
  if (value === "users") return "users";
  return undefined;
}

function handleGridAction(event: GridActionEvent): void {
  const id = textValue(event.row.id);
  if (!id) {
    dashboard.notify(m.dashboard_cannot_act_without_id(), "error");
    return;
  }
  const isDblClick = event.actionId === "dblclick";
  const isInlineCell =
    isDblClick && isEditableField(resource, applicationId, event.prop ?? "");
  if (isInlineCell) return;

  if (
    resource === "customers" &&
    !applicationId &&
    event.actionId === "access"
  ) {
    void goto(`/customers/${encodeURIComponent(id)}/access`);
    return;
  }
  if (
    resource === "customers" &&
    !applicationId &&
    (event.actionId === "edit" || isDblClick)
  ) {
    const rawProfile = event.row.profile;
    const customDomain =
      rawProfile &&
      typeof rawProfile === "object" &&
      "custom_domain" in rawProfile &&
      typeof rawProfile.custom_domain === "string"
        ? rawProfile.custom_domain
        : null;
    customerEditTarget = {
      id,
      name: textValue(event.row.name),
      slug: textValue(event.row.slug),
      status: textValue(event.row.status),
      custom_domain: customDomain,
    };
    customerEditOpen = true;
    return;
  }
  if (resource === "releases") {
    if (event.actionId === "artifacts" || isDblClick) {
      releaseArtifactsTarget = {
        id,
        version: textValue(event.row.version),
        status: (textValue(event.row.status) || "draft") as
          | "draft"
          | "published"
          | "withdrawn",
      };
      releaseArtifactsOpen = true;
      return;
    }
    if (
      event.actionId !== "publish" &&
      event.actionId !== "withdraw" &&
      event.actionId !== "restore"
    )
      return;
    const status = textValue(event.row.status);
    if (
      (event.actionId === "publish" && status !== "draft") ||
      (event.actionId === "withdraw" && status !== "published") ||
      (event.actionId === "restore" && status !== "withdrawn")
    ) {
      dashboard.notify(m.dashboard_release_action_invalid(), "error");
      return;
    }
    releaseActionTarget = {
      id,
      version: textValue(event.row.version),
      status: status as "draft" | "published" | "withdrawn",
      action: event.actionId,
    };
    releaseActionError = "";
    releaseActionOpen = true;
    return;
  }
  if (resource === "trials" && (event.actionId === "edit" || isDblClick)) {
    trialEditTarget = {
      id,
      status: textValue(event.row.status),
      customerId: textValue(event.row.customer_id),
    };
    trialEditSheetOpen = true;
    return;
  }
  if (resource === "licenses" && (event.actionId === "edit" || isDblClick)) {
    licenseEditTarget = { id };
    licenseEditSheetOpen = true;
    return;
  }
  if (resource === "plans" && (event.actionId === "edit" || isDblClick)) {
    planEditTarget = { id };
    planSheetMode = "edit";
    createSheetOpen = true;
    return;
  }
  if (resource === "editions" && (event.actionId === "edit" || isDblClick)) {
    editionEditTarget = {
      id,
      name: textValue(event.row.name),
      stable_key: textValue(event.row.stable_key),
      description: textValue(event.row.description),
      status: (textValue(event.row.status) as CatalogItemStatus) || "active",
    };
    editionSheetMode = "edit";
    editionSheetOpen = true;
    return;
  }
  if (resource === "departments") {
    if (event.actionId === "resources") {
      departmentResourcesTarget = { id, name: textValue(event.row.name) || id };
      departmentResourcesOpen = true;
      return;
    }
    if (event.actionId === "edit" || isDblClick) {
      departmentEditTarget = {
        id,
        name: textValue(event.row.name),
        description: textValue(event.row.description),
        status: (textValue(event.row.status) as DepartmentStatus) || "active",
      };
      departmentEditOpen = true;
      return;
    }
  }
  if (resource === "employees" && (event.actionId === "edit" || isDblClick)) {
    employeeEditTarget = {
      id,
      first_name: textValue(event.row.first_name),
      last_name: textValue(event.row.last_name),
      job_title: textValue(event.row.job_title),
      work_email: textValue(event.row.work_email),
      work_phone: textValue(event.row.work_phone),
      employment_type:
        (textValue(event.row.employment_type) as EmploymentType) || "full_time",
      employment_status:
        (textValue(event.row.employment_status) as EmploymentStatus) ||
        "active",
    };
    employeeEditOpen = true;
    return;
  }
  if (resource === "users") {
    if (event.actionId === "edit" || isDblClick) {
      userEditTarget = {
        id,
        email: textValue(event.row.email),
        first_name: textValue(event.row.first_name),
        last_name: textValue(event.row.last_name),
        phone_number: textValue(event.row.phone_number),
        status: (textValue(event.row.status) as UserStatus) || "active",
        timezone: textValue(event.row.timezone) || "UTC",
        locale: textValue(event.row.locale) || "en-US",
      };
      userEditOpen = true;
      return;
    }
    if (event.actionId === "activate" || event.actionId === "suspend") {
      const nextStatus: UserStatus =
        event.actionId === "activate" ? "active" : "suspended";
      void (async () => {
        try {
          await updateUserMutation.mutateAsync({
            id,
            input: { status: nextStatus },
          });
          dashboard.notify(
            nextStatus === "active"
              ? m.dashboard_user_activated()
              : m.dashboard_user_suspended(),
            "success",
          );
        } catch (reason) {
          dashboard.notify(
            reason instanceof Error
              ? reason.message
              : m.dashboard_action_failed(),
            "error",
          );
        }
      })();
      return;
    }
  }
  if (event.actionId !== "delete" || !deletableResource) return;
  const name =
    deletableResource === "users"
      ? [textValue(event.row.first_name), textValue(event.row.last_name)]
          .filter(Boolean)
          .join(" ") || textValue(event.row.email)
      : textValue(event.row.name);
  deleteTarget = { id, name: name || id, resource: deletableResource };
  deleteError = "";
  deleteDialogOpen = true;
}

async function updateCustomer(
  id: string,
  values: UpdateCustomerFormValues,
): Promise<void> {
  await updateCustomerMutation.mutateAsync({ id, input: values });
}

async function confirmDelete(): Promise<void> {
  if (!deleteTarget) return;
  deleteError = "";
  try {
    if (deleteTarget.resource === "customers")
      await deleteCustomerMutation.mutateAsync(deleteTarget.id);
    else if (deleteTarget.resource === "plans")
      await deletePlanMutation.mutateAsync(deleteTarget.id);
    else if (deleteTarget.resource === "editions")
      await deleteEditionMutation.mutateAsync(deleteTarget.id);
    else if (deleteTarget.resource === "entitlements")
      await deleteEntitlementMutation.mutateAsync(deleteTarget.id);
    else if (deleteTarget.resource === "limits")
      await deleteLimitMutation.mutateAsync(deleteTarget.id);
    else if (deleteTarget.resource === "departments")
      await deleteDepartmentMutation.mutateAsync(deleteTarget.id);
    else if (deleteTarget.resource === "employees")
      await deleteEmployeeMutation.mutateAsync(deleteTarget.id);
    else await deleteUserMutation.mutateAsync(deleteTarget.id);
    dashboard.notify(
      deleteTarget.resource === "users"
        ? m.dashboard_user_deleted()
        : m.dashboard_record_deleted(),
      "success",
    );
    deleteDialogOpen = false;
    deleteTarget = null;
    await refresh();
  } catch (reason) {
    deleteError =
      reason instanceof Error ? reason.message : m.dashboard_action_failed();
  }
}

async function updateTrialStatus(status: "active" | "revoked"): Promise<void> {
  if (!trialEditTarget) throw new Error(m.dashboard_select_trial_to_update());
  await updateTrialStatusMutation.mutateAsync({
    id: trialEditTarget.id,
    input: { status },
  });
  dashboard.notify(m.dashboard_trial_status_updated(), "success");
}

async function updateTrialCustomer(customerId: string): Promise<void> {
  if (!trialEditTarget) throw new Error(m.dashboard_select_trial_to_update());
  await updateTrialCustomerMutation.mutateAsync({
    id: trialEditTarget.id,
    input: { customer_id: customerId || null },
  });
  dashboard.notify(m.dashboard_trial_customer_updated(), "success");
}

async function updateLicense(
  values: import("#lib/schemas.js").UpdateLicenseFormValues,
): Promise<void> {
  if (!licenseEditTarget)
    throw new Error(m.dashboard_select_license_to_update());
  await updateLicenseMutation.mutateAsync({
    id: licenseEditTarget.id,
    input: values,
  });
  dashboard.notify(m.dashboard_license_updated(), "success");
}

async function suspendLicense(): Promise<void> {
  if (!licenseEditTarget)
    throw new Error(m.dashboard_select_license_to_suspend());
  await suspendLicenseMutation.mutateAsync(licenseEditTarget.id);
  dashboard.notify(m.dashboard_license_suspended(), "success");
  closeLicenseEditSheet();
}

async function reactivateLicense(): Promise<void> {
  if (!licenseEditTarget)
    throw new Error(m.dashboard_select_license_to_update());
  await reactivateLicenseMutation.mutateAsync(licenseEditTarget.id);
  dashboard.notify(m.dashboard_license_reactivated(), "success");
  closeLicenseEditSheet();
}

async function deactivateActivation(activationId: string): Promise<void> {
  await deactivateActivationMutation.mutateAsync(activationId);
  dashboard.notify(m.dashboard_activation_deactivated(), "success");
}

async function revokeLicense(reason: string): Promise<void> {
  if (!licenseEditTarget)
    throw new Error(m.dashboard_select_license_to_revoke());
  await revokeLicenseMutation.mutateAsync({
    id: licenseEditTarget.id,
    input: { reason },
  });
  dashboard.notify(m.dashboard_license_revoked(), "success");
  closeLicenseEditSheet();
}

async function renewLicense(validUntil: string): Promise<void> {
  if (!licenseEditTarget)
    throw new Error(m.dashboard_select_license_to_renew());
  await renewLicenseMutation.mutateAsync({
    id: licenseEditTarget.id,
    input: { new_valid_until: validUntil },
  });
  dashboard.notify(m.dashboard_license_renewed(), "success");
  closeLicenseEditSheet();
}

function closeLicenseEditSheet(): void {
  licenseEditSheetOpen = false;
  licenseEditTarget = null;
}

function getCreatableResource(
  value: DashboardResource,
): CreatableResource | undefined {
  switch (value) {
    case "departments":
    case "employees":
    case "users":
    case "plans":
    case "entitlements":
    case "limits":
    case "licenses":
      return value;
    default:
      return undefined;
  }
}

function emptyCreateOptions(): ResourceCreateOptions {
  return {
    departments: [],
    users: [],
    customers: [],
    keys: [],
    editions: [],
    entitlements: [],
    limits: [],
    plans: [],
    channels: [],
  };
}

async function createResource(
  submission: ResourceCreateSubmission,
): Promise<void> {
  switch (submission.resource) {
    case "departments":
      await createDepartmentMutation.mutateAsync(submission.values);
      break;
    case "employees":
      await createEmployeeMutation.mutateAsync({
        ...submission.values,
        department_id: submission.values.department_id || undefined,
      });
      break;
    case "users":
      await createUserMutation.mutateAsync(submission.values);
      break;
    case "plans":
      if (planSheetMode === "edit" && planEditTarget) {
        await updatePlanMutation.mutateAsync({
          id: planEditTarget.id,
          input: {
            name: submission.values.name.trim(),
            description: submission.values.description?.trim() ?? "",
            display_order: submission.values.display_order,
            entitlements: submission.values.entitlements,
            limits: submission.values.limits,
          },
        });
        dashboard.notify(m.dashboard_plan_updated(), "success");
      } else {
        await createPlanMutation.mutateAsync(submission.values);
        dashboard.notify(
          m.dashboard_resource_created({ resource: pageCopy.title }),
          "success",
        );
      }
      break;
    case "entitlements":
      await createEntitlementMutation.mutateAsync(submission.values);
      break;
    case "limits":
      await createLimitMutation.mutateAsync(submission.values);
      break;
    case "licenses":
      await createLicenseMutation.mutateAsync(submission.values);
      break;
    case "releases":
      await createReleaseMutation.mutateAsync(submission.values);
      break;
  }
  if (submission.resource !== "plans") {
    dashboard.notify(
      m.dashboard_resource_created({ resource: pageCopy.title }),
      "success",
    );
  }
  closeCreateSheet();
}

function openCreateSheet(): void {
  planSheetMode = "create";
  planEditTarget = null;
  createSheetOpen = true;
}

function closeCreateSheet(): void {
  createSheetOpen = false;
  planSheetMode = "create";
  planEditTarget = null;
}

function textValue(value: unknown): string {
  return typeof value === "string" || typeof value === "number"
    ? String(value)
    : "";
}

function translateColumn(label: string): string {
  const translated: Record<string, string> = {
    Name: m.dashboard_column_name(),
    Customer: m.dashboard_column_customer(),
    Slug: m.dashboard_column_slug(),
    Added: m.dashboard_column_added(),
    Status: m.dashboard_column_status(),
    Action: m.dashboard_column_action(),
    Event: m.dashboard_column_event(),
    Resource: m.dashboard_column_resource(),
    Actor: m.dashboard_column_actor(),
    Date: m.dashboard_column_date(),
    Device: m.dashboard_column_device(),
    Platform: m.dashboard_column_platform(),
    Started: m.dashboard_column_started(),
    Expires: m.dashboard_column_expires(),
    Edition: m.dashboard_column_edition(),
    Plan: m.dashboard_column_plan(),
    Entitlement: m.dashboard_column_entitlement(),
    Limit: m.dashboard_column_limit(),
    Identifier: m.dashboard_column_identifier(),
    Order: m.dashboard_column_order(),
    Entitlements: m.dashboard_column_entitlements(),
    Limits: m.dashboard_column_limits(),
    "License ID": m.dashboard_column_license_id(),
    Issued: m.dashboard_column_issued(),
    "Valid until": m.dashboard_column_valid_until(),
    Key: m.dashboard_column_key(),
    Type: m.dashboard_column_type(),
    Created: m.dashboard_column_created(),
    Revoked: m.dashboard_column_revoked(),
    Version: m.dashboard_column_version(),
    Channel: m.dashboard_column_channel(),
    Published: m.dashboard_column_published(),
    Department: m.dashboard_column_department(),
    Code: m.dashboard_column_code(),
    Description: m.dashboard_column_description(),
    Unit: m.dashboard_column_unit(),
    "Work email": m.dashboard_column_work_email(),
    Role: m.dashboard_column_role(),
    Hired: m.dashboard_column_hired(),
    Joined: m.dashboard_column_joined(),
    Email: m.dashboard_column_email(),
  };
  return translated[label] ?? label;
}

function formatDate(value: unknown): string {
  if (typeof value !== "string" || !value) return "—";
  const date = new Date(value);
  const locale = dashboard.state.locale.current === "ar" ? "ar" : "en-US";
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(locale, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

function formatGridCell(row: DashboardRecord, column: GridColumnDef): string {
  const value = row[column.id ?? ""];
  if (column.type === "date") return formatDate(value);
  if (column.type === "badge" || column.type === "enum") {
    return textValue(value)
      ? translateStatus(textValue(value), dashboard.state.locale.current)
      : pageCopy.statusUnknown;
  }
  const cellValue = column.accessor ? column.accessor(row) : value;
  return textValue(cellValue) || "—";
}

function handleGridRowsChange(event: GridRowsChangeEvent): void {
  void persistGridRowsChange(event);
}

async function persistGridRowsChange(
  event: GridRowsChangeEvent,
): Promise<void> {
  if (savingChanges) {
    dashboard.notify(pageCopy.rowChangesNotSupported, "error");
    await refresh();
    return;
  }

  if (
    !["edit", "paste", "cut", "delete", "fill-down", "fill-right"].includes(
      event.action,
    )
  ) {
    dashboard.notify(pageCopy.rowChangesNotSupported, "error");
    await refresh();
    return;
  }

  savingChanges = true;
  try {
    for (const changedRow of event.changedRows) {
      const id = textValue(changedRow.id);
      const original = rows.find((row) => textValue(row.id) === id);
      if (!id || !original)
        throw new Error(m.dashboard_cannot_act_without_id());

      for (const column of gridColumns) {
        if (column.readonly || !column.id) continue;
        const value = changedRow[column.id];
        if (Object.is(original[column.id], value)) continue;
        await updateMutation.mutateAsync({ id, field: column.id, value });
      }
    }
    await refresh();
  } catch (reason) {
    dashboard.notify(
      reason instanceof Error
        ? reason.message
        : m.dashboard_save_change_failed(),
      "error",
    );
    await refresh();
  } finally {
    savingChanges = false;
  }
}

async function refresh(): Promise<void> {
  await resourceQuery.refetch();
}

async function confirmReleaseAction(): Promise<void> {
  if (!releaseActionTarget || releaseActionPending) return;
  releaseActionPending = true;
  releaseActionError = "";
  try {
    if (releaseActionTarget.action === "publish") {
      const response = await listArtifacts({
        path: { id: releaseActionTarget.id },
      });
      if (response.error)
        throw new Error(m.dashboard_release_artifacts_load_failed());
      const artifactIds = (response.data ?? [])
        .filter((artifact) => artifact.status === "available")
        .map((artifact) => artifact.id);
      await publishReleaseMutation.mutateAsync({
        id: releaseActionTarget.id,
        artifactIds,
      });
      dashboard.notify(m.dashboard_release_published(), "success");
    } else if (releaseActionTarget.action === "withdraw") {
      await withdrawReleaseMutation.mutateAsync(releaseActionTarget.id);
      dashboard.notify(m.dashboard_release_withdrawn(), "success");
    } else {
      await restoreReleaseMutation.mutateAsync(releaseActionTarget.id);
      dashboard.notify(m.dashboard_release_restored(), "success");
    }
    releaseActionOpen = false;
    releaseActionTarget = null;
  } catch (reason) {
    releaseActionError =
      reason instanceof Error
        ? reason.message
        : m.dashboard_release_action_failed();
  } finally {
    releaseActionPending = false;
  }
}

function exportCsv(): void {
  const records = [
    pageCopy.columns.map((column) => column.label),
    ...visibleRows.map((row) =>
      gridColumns.map((column) => formatGridCell(row, column)),
    ),
  ];
  const csv = `\uFEFF${records
    .map((record) => record.map(escapeCsvValue).join(","))
    .join("\r\n")}`;
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${resource}.csv`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function escapeCsvValue(value: string): string {
  const safeValue = /^[\t\r ]*[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safeValue.replaceAll('"', '""')}"`;
}
</script>

<svelte:head>
  <title>{pageCopy.title} · Mulverse</title>
  <meta name="description" content={pageCopy.description} />
</svelte:head>

<section class="mb-5 flex items-center justify-between gap-4 max-[811px]:mb-4 max-[600px]:flex-col max-[600px]:items-stretch">
  <div>
    <h1 class="m-0 text-[23px] font-semibold leading-[1.25] tracking-[-0.035em] max-[760px]:text-[21px] rtl:tracking-normal">{pageCopy.title}</h1>
  </div>
  <div class="flex shrink-0 items-center gap-2 max-[600px]:flex-wrap">
    {#if createKind}<Button class="shrink-0" onclick={() => dashboard.openCreate(createKind)}><Plus size={15} />{createKind === 'applications' ? pageCopy.createApplication : pageCopy.addCustomer}</Button>{:else if resource === 'editions' && applicationId}<Button class="shrink-0" onclick={() => { editionEditTarget = null; editionSheetMode = 'create'; editionSheetOpen = true; }}><Plus size={15} />{pageCopy.create}</Button>{:else if creatableResource}<Button class="shrink-0" onclick={openCreateSheet}><Plus size={15} />{pageCopy.create}</Button>{/if}
    <Button variant="outline" size="sm" loading={resourceQuery.isFetching} loadingLabel={pageCopy.refreshing} onclick={refresh}><RefreshCw size={14} />{pageCopy.refresh}</Button>
    <Button variant="outline" size="sm" disabled={visibleRows.length === 0} onclick={exportCsv}><Download size={14} />{pageCopy.export}</Button>
  </div>
</section>

{#if loading}
  <div class="grid gap-[9px] py-2" aria-label={pageCopy.refreshing}>{#each [1, 2, 3] as item (item)}<Card class="h-[50px] animate-pulse rounded-md border-border bg-gradient-to-r from-card via-background to-card" />{/each}</div>
{:else if error}
  <div class="flex items-center gap-2.5 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-[11px] text-[11px] text-destructive" role="alert"><CircleAlert size={16} class="shrink-0" />{error}<Button class="ms-auto" variant="outline" size="sm" onclick={refresh}>{pageCopy.retry}</Button></div>
{:else if visibleRows.length === 0}
  <Card class="flex min-h-[260px] flex-col items-center justify-center gap-0 rounded-lg border-dashed bg-card p-[30px] text-center">
    <span class="grid size-[42px] place-items-center rounded-lg border border-border bg-background text-muted-foreground">{#if resource === 'users' || resource === 'employees' || resource === 'company'}<Users size={21} />{:else}<ClipboardList size={21} />{/if}</span>
    <CardTitle class="mt-3.5 mb-1 text-[13px] font-semibold">{rows.length ? pageCopy.noMatches : pageCopy.noData}</CardTitle>
    <p class="mb-4 text-[11px] text-muted-foreground">{rows.length ? pageCopy.noMatchesDescription : pageCopy.noDataDescription}</p>
    {#if createKind && !rows.length}<Button onclick={() => dashboard.openCreate(createKind)}><Plus size={15} />{createKind === 'applications' ? pageCopy.createApplication : pageCopy.addCustomer}</Button>{:else if creatableResource && !rows.length}<Button onclick={openCreateSheet}><Plus size={15} />{pageCopy.create}</Button>{/if}
  </Card>
{:else}
  <Card class="flex min-h-[420px] flex-1 flex-col gap-0 overflow-hidden p-0">
    <div class="relative min-h-[420px] flex-1">
      <div class="absolute inset-0">
        <SvelteGrid
          columns={gridColumns}
          source={visibleRows}
          rowIdKey="id"
          height="100%"
          autoFit={true}
          toolbar={false}
          rtl={dashboard.state.locale.current === 'ar'}
          readonly={!hasEditableColumns || savingChanges}
          showSearch={false}
          showFilterButton={false}
          onbeforeedit={() => !savingChanges}
          onrowschange={handleGridRowsChange}
          onaction={handleGridAction}
        />
      </div>
    </div>
  </Card>
{/if}

{#if creatableResource}
  <ResourceCreateSheet
    bind:open={createSheetOpen}
    resource={creatableResource}
    {applicationId}
    options={createOptions}
    loadingOptions={createOptionsLoading}
    optionsError={createOptionsError}
    planMode={planSheetMode}
    plan={planSheetMode === 'edit' ? planDetailsQuery.data : undefined}
    onSubmit={createResource}
    onClose={closeCreateSheet}
  />
{/if}

{#if releaseArtifactsTarget}
  <ReleaseArtifactsSheet
    bind:open={releaseArtifactsOpen}
    releaseId={releaseArtifactsTarget.id}
    version={releaseArtifactsTarget.version}
    status={releaseArtifactsTarget.status}
    onPublish={async (artifactIds) => {
      await publishReleaseMutation.mutateAsync({
        id: releaseArtifactsTarget?.id ?? "",
        artifactIds,
      });
      if (releaseArtifactsTarget) releaseArtifactsTarget.status = "published";
      dashboard.notify(m.dashboard_release_published(), "success");
    }}
    onWithdraw={async () => {
      await withdrawReleaseMutation.mutateAsync(
        releaseArtifactsTarget?.id ?? "",
      );
      if (releaseArtifactsTarget) releaseArtifactsTarget.status = "withdrawn";
      dashboard.notify(m.dashboard_release_withdrawn(), "success");
    }}
    onRestore={async () => {
      await restoreReleaseMutation.mutateAsync(
        releaseArtifactsTarget?.id ?? "",
      );
      if (releaseArtifactsTarget) releaseArtifactsTarget.status = "published";
      dashboard.notify(m.dashboard_release_restored(), "success");
    }}
    onClose={() => {
      releaseArtifactsOpen = false;
      releaseArtifactsTarget = null;
    }}
  />
{/if}

{#if releaseActionTarget}
  <ResourceDeleteDialog
    bind:open={releaseActionOpen}
    title={releaseActionTarget.action === "publish" ? m.dashboard_publish_release() : releaseActionTarget.action === "restore" ? m.dashboard_restore_release() : m.dashboard_withdraw_release()}
    description={releaseActionTarget.action === "publish" ? m.dashboard_confirm_publish_release() : releaseActionTarget.action === "restore" ? m.dashboard_confirm_restore_release() : m.dashboard_confirm_withdraw_release()}
    confirmLabel={releaseActionTarget.action === "publish" ? m.dashboard_publish_release() : releaseActionTarget.action === "restore" ? m.dashboard_restore_release() : m.dashboard_withdraw_release()}
    pending={releaseActionPending}
    error={releaseActionError}
    onConfirm={() => void confirmReleaseAction()}
    onClose={() => {
      if (releaseActionPending) return;
      releaseActionOpen = false;
      releaseActionTarget = null;
      releaseActionError = "";
    }}
  />
{/if}

{#if customerEditTarget}
  <CustomerEditSheet
    bind:open={customerEditOpen}
    customer={customerEditTarget}
    onSubmit={updateCustomer}
    onClose={() => {
      customerEditOpen = false;
      customerEditTarget = null;
    }}
  />
{/if}

<ResourceDeleteDialog
  bind:open={deleteDialogOpen}
  title={deleteDialogTitle}
  description={deleteDialogDescription}
  confirmLabel={deleteConfirmLabel}
  pending={deletePending}
  error={deleteError}
  onConfirm={() => void confirmDelete()}
  onClose={() => {
    deleteDialogOpen = false;
    deleteError = '';
  }}
/>

{#if trialEditTarget}
  <TrialEditSheet
    bind:open={trialEditSheetOpen}
    status={trialEditTarget.status}
    customerId={trialEditTarget.customerId}
    customers={createOptions.customers.map((item) => ({ value: item.id, label: item.name }))}
    customersLoading={createOptionsQuery.isLoading}
    customersError={createOptionsError}
    onUpdateStatus={updateTrialStatus}
    onUpdateCustomer={updateTrialCustomer}
    onClose={() => {
      trialEditSheetOpen = false;
      trialEditTarget = null;
    }}
  />
{/if}

{#if licenseEditTarget}
  <LicenseEditSheet
    bind:open={licenseEditSheetOpen}
    licenseId={licenseEditTarget.id}
    editions={createOptions.editions}
    plans={createOptions.plans}
    entitlements={createOptions.entitlements}
    limits={createOptions.limits}
    onSubmit={updateLicense}
    onSuspend={suspendLicense}
    onReactivate={reactivateLicense}
    onRevoke={revokeLicense}
    onRenew={renewLicense}
    onDeactivateActivation={deactivateActivation}
    onClose={closeLicenseEditSheet}
  />
{/if}

{#if resource === 'editions' && applicationId}
  <EditionSheet
    bind:open={editionSheetOpen}
    mode={editionSheetMode}
    initialValues={editionEditTarget ?? undefined}
    onCreate={async (values: CreateEditionRequest) => {
      await createEditionMutation.mutateAsync(values);
      dashboard.notify(m.dashboard_resource_created({ resource: m.dashboard_editions() }), 'success');
    }}
    onUpdate={async (values: UpdateEditionRequest) => {
      if (!editionEditTarget) return;
      await updateEditionMutation.mutateAsync({ id: editionEditTarget.id, input: values });
      dashboard.notify(m.dashboard_updated(), 'success');
    }}
    onClose={() => {
      editionSheetOpen = false;
      editionEditTarget = null;
    }}
  />
{/if}

{#if departmentResourcesTarget}
  <DepartmentResourcesSheet
    bind:open={departmentResourcesOpen}
    departmentId={departmentResourcesTarget.id}
    departmentName={departmentResourcesTarget.name}
    locale={dashboard.state.locale.current}
    onSaved={() => dashboard.notify(m.dashboard_department_resources_updated(), 'success')}
    onClose={() => {
      departmentResourcesOpen = false;
      departmentResourcesTarget = null;
    }}
  />
{/if}

{#if departmentEditTarget}
  <DepartmentEditSheet
    bind:open={departmentEditOpen}
    locale={dashboard.state.locale.current}
    initialValues={{
      name: departmentEditTarget.name,
      description: departmentEditTarget.description,
      status: departmentEditTarget.status,
    }}
    onSubmit={async (values: UpdateDepartmentRequest) => {
      if (!departmentEditTarget) return;
      await updateDepartmentMutation.mutateAsync({ id: departmentEditTarget.id, input: values });
      dashboard.notify(m.dashboard_department_updated(), 'success');
    }}
    onClose={() => {
      departmentEditOpen = false;
      departmentEditTarget = null;
    }}
  />
{/if}

{#if employeeEditTarget}
  <EmployeeEditSheet
    bind:open={employeeEditOpen}
    locale={dashboard.state.locale.current}
    initialValues={employeeEditTarget}
    onSubmit={async (values: UpdateEmployeeRequest) => {
      if (!employeeEditTarget) return;
      await updateEmployeeMutation.mutateAsync({ id: employeeEditTarget.id, input: values });
      dashboard.notify(m.dashboard_employee_updated(), 'success');
    }}
    onClose={() => {
      employeeEditOpen = false;
      employeeEditTarget = null;
    }}
  />
{/if}

{#if userEditTarget}
  <UserEditSheet
    bind:open={userEditOpen}
    locale={dashboard.state.locale.current}
    initialValues={userEditTarget}
    onSubmit={async (values: UpdateUserRequest) => {
      if (!userEditTarget) return;
      await updateUserMutation.mutateAsync({ id: userEditTarget.id, input: values });
      dashboard.notify(m.dashboard_user_updated(), 'success');
    }}
    onClose={() => {
      userEditOpen = false;
      userEditTarget = null;
    }}
  />
{/if}
