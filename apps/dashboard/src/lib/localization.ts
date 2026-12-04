import { m } from "#lib/paraglide/messages.js";
import type { DashboardLocale } from "./core/dashboard-context";

export function translateStatus(
  value: string,
  locale: DashboardLocale,
): string {
  locale;
  switch (value.toLowerCase()) {
    case "active":
      return m.dashboard_active();
    case "published":
      return m.dashboard_published();
    case "revoked":
      return m.dashboard_revoked();
    case "expired":
      return m.dashboard_expired();
    case "suspended":
      return m.dashboard_suspended();
    case "terminated":
      return m.dashboard_terminated();
    case "disabled":
      return m.dashboard_disabled();
    case "draft":
      return m.dashboard_draft();
    default:
      return m.dashboard_status_unknown();
  }
}
