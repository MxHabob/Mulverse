import type { ProjectId, ProjectPlatform } from "@mulverse/content/projects";
import { m } from "#lib/paraglide/messages.js";

export type ProjectDomainFilter = "all" | "ai" | "operations" | "vertical";

export type ProjectVisualMode = "screenshot" | "architecture";

export type LocalizedProjectFeature = {
  title: () => string;
  description: () => string;
};

export type LocalizedProjectMeta = {
  category: () => string;
  tagline: () => string;
  summary: () => string;
  story: () => string;
  vision: () => string;
  description: readonly [() => string, () => string];
  features: readonly LocalizedProjectFeature[];
  linkLabels: (() => string)[];
  mediaAlt?: (() => string)[];
  domain: Exclude<ProjectDomainFilter, "all">;
  visualMode: ProjectVisualMode;
};

export const PROJECT_COPY: Record<ProjectId, LocalizedProjectMeta> = {
  authen: {
    category: () => m.authen_category(),
    tagline: () => m.authen_tagline(),
    summary: () => m.authen_summary(),
    story: () => m.authen_story(),
    vision: () => m.authen_vision(),
    description: [
      () => m.authen_description_one(),
      () => m.authen_description_two(),
    ],
    features: [
      {
        title: () => m.authen_feature_1_title(),
        description: () => m.authen_feature_1_desc(),
      },
      {
        title: () => m.authen_feature_2_title(),
        description: () => m.authen_feature_2_desc(),
      },
      {
        title: () => m.authen_feature_3_title(),
        description: () => m.authen_feature_3_desc(),
      },
    ],
    linkLabels: [() => m.authen_website_link(), () => m.authen_app_link()],
    mediaAlt: [
      () => m.authen_dashboard_alt(),
      () => m.authen_cover_alt(),
      () => m.authen_architecture_tracks_alt(),
      () => m.authen_neural_network_alt(),
      () => m.authen_website_alt(),
      () => m.authen_app_alt(),
      () => m.authen_mobile_result_alt(),
      () => m.authen_mobile_feed_alt(),
    ],
    domain: "ai",
    visualMode: "screenshot",
  },
  "aqar-desk": {
    category: () => m.aqar_desk_category(),
    tagline: () => m.aqar_desk_tagline(),
    summary: () => m.aqar_desk_summary(),
    story: () => m.aqar_desk_story(),
    vision: () => m.aqar_desk_vision(),
    description: [
      () => m.aqar_desk_description_one(),
      () => m.aqar_desk_description_two(),
    ],
    features: [
      {
        title: () => m.aqar_desk_feature_1_title(),
        description: () => m.aqar_desk_feature_1_desc(),
      },
      {
        title: () => m.aqar_desk_feature_2_title(),
        description: () => m.aqar_desk_feature_2_desc(),
      },
      {
        title: () => m.aqar_desk_feature_3_title(),
        description: () => m.aqar_desk_feature_3_desc(),
      },
    ],
    linkLabels: [],
    mediaAlt: [
      () => m.aqar_desk_hero_alt(),
      () => m.aqar_desk_listing_alt(),
      () => m.aqar_desk_dashboard_alt(),
      () => m.aqar_desk_roles_alt(),
      () => m.aqar_desk_media_alt(),
      () => m.aqar_desk_website_alt(),
    ],
    domain: "vertical",
    visualMode: "screenshot",
  },
  orbis: {
    category: () => m.orbis_category(),
    tagline: () => m.orbis_tagline(),
    summary: () => m.orbis_summary(),
    story: () => m.orbis_story(),
    vision: () => m.orbis_vision(),
    description: [
      () => m.orbis_description_one(),
      () => m.orbis_description_two(),
    ],
    features: [
      {
        title: () => m.orbis_feature_1_title(),
        description: () => m.orbis_feature_1_desc(),
      },
      {
        title: () => m.orbis_feature_2_title(),
        description: () => m.orbis_feature_2_desc(),
      },
      {
        title: () => m.orbis_feature_3_title(),
        description: () => m.orbis_feature_3_desc(),
      },
      {
        title: () => m.orbis_feature_4_title(),
        description: () => m.orbis_feature_4_desc(),
      },
    ],
    linkLabels: [],
    mediaAlt: [
      () => m.orbis_desktop_home_alt(),
      () => m.orbis_desktop_academics_alt(),
      () => m.orbis_desktop_schedule_alt(),
      () => m.orbis_desktop_finance_alt(),
      () => m.orbis_desktop_5_alt(),
      () => m.orbis_desktop_6_alt(),
      () => m.orbis_desktop_7_alt(),
      () => m.orbis_desktop_8_alt(),
      () => m.orbis_desktop_curriculum_ai_alt(),
      () => m.orbis_desktop_integrations_ai_alt(),
      () => m.orbis_desktop_integrations_live_alt(),
      () => m.orbis_mobile_1_alt(),
      () => m.orbis_mobile_2_alt(),
      () => m.orbis_mobile_3_alt(),
    ],
    domain: "operations",
    visualMode: "screenshot",
  },
  pharsy: {
    category: () => m.pharsy_category(),
    tagline: () => m.pharsy_tagline(),
    summary: () => m.pharsy_summary(),
    story: () => m.pharsy_story(),
    vision: () => m.pharsy_vision(),
    description: [
      () => m.pharsy_description_one(),
      () => m.pharsy_description_two(),
    ],
    features: [
      {
        title: () => m.pharsy_feature_1_title(),
        description: () => m.pharsy_feature_1_desc(),
      },
      {
        title: () => m.pharsy_feature_2_title(),
        description: () => m.pharsy_feature_2_desc(),
      },
      {
        title: () => m.pharsy_feature_3_title(),
        description: () => m.pharsy_feature_3_desc(),
      },
    ],
    linkLabels: [],
    mediaAlt: [
      () => m.pharsy_inventory_dark_alt(),
      () => m.pharsy_inventory_create_alt(),
      () => m.pharsy_items_list_alt(),
    ],
    domain: "operations",
    visualMode: "screenshot",
  },
  safar: {
    category: () => m.safar_category(),
    tagline: () => m.safar_tagline(),
    summary: () => m.safar_summary(),
    story: () => m.safar_story(),
    vision: () => m.safar_vision(),
    description: [
      () => m.safar_description_one(),
      () => m.safar_description_two(),
    ],
    features: [
      {
        title: () => m.safar_feature_1_title(),
        description: () => m.safar_feature_1_desc(),
      },
      {
        title: () => m.safar_feature_2_title(),
        description: () => m.safar_feature_2_desc(),
      },
      {
        title: () => m.safar_feature_3_title(),
        description: () => m.safar_feature_3_desc(),
      },
    ],
    linkLabels: [],
    mediaAlt: [
      () => m.safar_passport_alt(),
      () => m.safar_explore_alt(),
      () => m.safar_map_mobile_alt(),
      () => m.safar_mobile_1_alt(),
      () => m.safar_mobile_2_alt(),
      () => m.safar_mobile_3_alt(),
    ],
    domain: "ai",
    visualMode: "screenshot",
  },
  painfx: {
    category: () => m.painfx_category(),
    tagline: () => m.painfx_tagline(),
    summary: () => m.painfx_summary(),
    story: () => m.painfx_story(),
    vision: () => m.painfx_vision(),
    description: [
      () => m.painfx_description_one(),
      () => m.painfx_description_two(),
    ],
    features: [
      {
        title: () => m.painfx_feature_1_title(),
        description: () => m.painfx_feature_1_desc(),
      },
      {
        title: () => m.painfx_feature_2_title(),
        description: () => m.painfx_feature_2_desc(),
      },
      {
        title: () => m.painfx_feature_3_title(),
        description: () => m.painfx_feature_3_desc(),
      },
    ],
    linkLabels: [],
    mediaAlt: [
      () => m.painfx_cover_alt(),
      () => m.painfx_mobile_appointment_alt(),
      () => m.painfx_mobile_reservations_alt(),
      () => m.painfx_mobile_discounts_alt(),
    ],
    domain: "vertical",
    visualMode: "screenshot",
  },
  "malak-box": {
    category: () => m.malak_box_category(),
    tagline: () => m.malak_box_tagline(),
    summary: () => m.malak_box_summary(),
    story: () => m.malak_box_story(),
    vision: () => m.malak_box_vision(),
    description: [
      () => m.malak_box_description_one(),
      () => m.malak_box_description_two(),
    ],
    features: [
      {
        title: () => m.malak_box_feature_1_title(),
        description: () => m.malak_box_feature_1_desc(),
      },
      {
        title: () => m.malak_box_feature_2_title(),
        description: () => m.malak_box_feature_2_desc(),
      },
      {
        title: () => m.malak_box_feature_3_title(),
        description: () => m.malak_box_feature_3_desc(),
      },
    ],
    linkLabels: [],
    mediaAlt: [
      () => m.malak_box_desktop_featured_alt(),
      () => m.malak_box_desktop_shop_alt(),
      () => m.malak_box_desktop_featured_alt(),
      () => m.malak_box_desktop_shop_alt(),
      () => m.malak_box_cover_alt(),
      () => m.malak_box_mobile_catalog_alt(),
      () => m.malak_box_mobile_box_alt(),
      () => m.malak_box_mobile_menu_alt(),
    ],
    domain: "vertical",
    visualMode: "screenshot",
  },
  mlivent: {
    category: () => m.mlivent_category(),
    tagline: () => m.mlivent_tagline(),
    summary: () => m.mlivent_summary(),
    story: () => m.mlivent_story(),
    vision: () => m.mlivent_vision(),
    description: [
      () => m.mlivent_description_one(),
      () => m.mlivent_description_two(),
    ],
    features: [
      {
        title: () => m.mlivent_feature_1_title(),
        description: () => m.mlivent_feature_1_desc(),
      },
      {
        title: () => m.mlivent_feature_2_title(),
        description: () => m.mlivent_feature_2_desc(),
      },
      {
        title: () => m.mlivent_feature_3_title(),
        description: () => m.mlivent_feature_3_desc(),
      },
    ],
    linkLabels: [],
    mediaAlt: [
      () => m.mlivent_overview_alt(),
      () => m.mlivent_transactions_alt(),
    ],
    domain: "ai",
    visualMode: "screenshot",
  },
  "cac-bank": {
    category: () => m.cac_bank_category(),
    tagline: () => m.cac_bank_tagline(),
    summary: () => m.cac_bank_summary(),
    story: () => m.cac_bank_story(),
    vision: () => m.cac_bank_vision(),
    description: [
      () => m.cac_bank_description_one(),
      () => m.cac_bank_description_two(),
    ],
    features: [
      {
        title: () => m.cac_bank_feature_1_title(),
        description: () => m.cac_bank_feature_1_desc(),
      },
      {
        title: () => m.cac_bank_feature_2_title(),
        description: () => m.cac_bank_feature_2_desc(),
      },
      {
        title: () => m.cac_bank_feature_3_title(),
        description: () => m.cac_bank_feature_3_desc(),
      },
    ],
    linkLabels: [() => m.cac_bank_live_link()],
    mediaAlt: [
      () => m.cac_bank_hero_alt(),
      () => m.cac_bank_ebanking_alt(),
      () => m.cac_bank_mobile_alt(),
      () => m.cac_bank_leadership_alt(),
      () => m.cac_bank_governance_alt(),
      () => m.cac_bank_acknowledgment_alt(),
      () => m.cac_bank_timeline_alt(),
    ],
    domain: "operations",
    visualMode: "screenshot",
  },
  safe: {
    category: () => m.safe_category(),
    tagline: () => m.safe_tagline(),
    summary: () => m.safe_summary(),
    story: () => m.safe_story(),
    vision: () => m.safe_vision(),
    description: [
      () => m.safe_description_one(),
      () => m.safe_description_two(),
    ],
    features: [
      {
        title: () => m.safe_feature_1_title(),
        description: () => m.safe_feature_1_desc(),
      },
      {
        title: () => m.safe_feature_2_title(),
        description: () => m.safe_feature_2_desc(),
      },
      {
        title: () => m.safe_feature_3_title(),
        description: () => m.safe_feature_3_desc(),
      },
    ],
    linkLabels: [],
    mediaAlt: [
      () => m.safe_desktop_overview_alt(),
      () => m.safe_desktop_devices_alt(),
      () => m.safe_desktop_network_alerts_alt(),
      () => m.safe_desktop_compliance_alt(),
      () => m.safe_desktop_agent_deployment_alt(),
      () => m.safe_desktop_signin_alt(),
      () => m.safe_mobile_scanner_alt(),
      () => m.safe_mobile_shield_alt(),
      () => m.safe_mobile_pass_alt(),
      () => m.safe_mobile_protection_center_alt(),
      () => m.safe_mobile_workspace_alt(),
    ],
    domain: "operations",
    visualMode: "screenshot",
  },
};

export const PROJECT_PLATFORM_LABELS: Record<ProjectPlatform, () => string> = {
  Web: () => m.platform_web(),
  Desktop: () => m.platform_desktop(),
  Mobile: () => m.platform_mobile(),
};
