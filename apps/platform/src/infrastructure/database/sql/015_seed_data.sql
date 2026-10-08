-- Seed Initial Platform Data: Real Orbis product baseline and enterprise identity setup.
-- This file intentionally mirrors the actual Mulverse/Orbis domain model and the lifecycle
-- used by product licensing, product catalog, organization memberships, and RBAC.

-- 1. Base organization
INSERT OR IGNORE INTO organizations (id, name, slug, status, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000002',
    'Mulverse Technologies Inc.',
    'mulverse-technologies',
    'active',
    datetime('now'),
    datetime('now')
);

-- 2. Core Orbis product definition
INSERT OR IGNORE INTO products (id, stable_key, name, slug, description, status, product_type, created_at, updated_at)
VALUES (
    '11111111-1111-4111-8111-111111111111',
    'ORBIS',
    'Orbis',
    'orbis',
    'Desktop school and university management system for admissions, timetables, assessments, finance, and campus operations.',
    'active',
    'desktop_application',
    datetime('now'),
    datetime('now')
);

INSERT OR IGNORE INTO product_organizations (id, product_id, organization_id, status, environment, created_at, updated_at)
VALUES (
    '12121212-1212-4212-8212-121212121212',
    '11111111-1111-4111-8111-111111111111',
    '00000000-0000-0000-0000-000000000002',
    'active',
    'production',
    datetime('now'),
    datetime('now')
);

-- 3. Product editions and plans
INSERT OR IGNORE INTO product_editions (id, product_id, stable_key, name, description, status, display_order, created_at, updated_at)
VALUES
    ('21111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'SCHOOL', 'School Edition', 'For K-12 and school groups', 'active', 1, datetime('now'), datetime('now')),
    ('21111111-1111-4111-8111-222222222222', '11111111-1111-4111-8111-111111111111', 'UNIVERSITY', 'University Edition', 'For higher education and multi-campus institutions', 'active', 2, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO product_plans (id, product_id, edition_id, stable_key, name, description, status, display_order, created_at, updated_at)
VALUES
    ('31111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', '21111111-1111-4111-8111-111111111111', 'SCHOOL_BASIC', 'School Basic', 'Baseline K-12 academic, attendance, and finance workflows', 'active', 1, datetime('now'), datetime('now')),
    ('31111111-1111-4111-8111-222222222222', '11111111-1111-4111-8111-111111111111', '21111111-1111-4111-8111-111111111111', 'SCHOOL_PRO', 'School Pro', 'Advanced student management, analytics, and parent collaboration', 'active', 2, datetime('now'), datetime('now')),
    ('31111111-1111-4111-8111-333333333333', '11111111-1111-4111-8111-111111111111', '21111111-1111-4111-8111-222222222222', 'UNIVERSITY_PRO', 'University Pro', 'Academic operations, admissions, and digital campus workflows', 'active', 3, datetime('now'), datetime('now')),
    ('31111111-1111-4111-8111-444444444444', '11111111-1111-4111-8111-111111111111', '21111111-1111-4111-8111-222222222222', 'UNIVERSITY_ENTERPRISE', 'University Enterprise', 'Full multi-campus control, analytics, and custom governance', 'active', 4, datetime('now'), datetime('now'));

-- 4. Entitlement definitions
INSERT OR IGNORE INTO entitlement_definitions (id, product_id, stable_key, name, description, entitlement_type, status, created_at, updated_at)
VALUES
    ('41111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'students', 'Student Management', 'Full student lifecycle management', 'boolean', 'active', datetime('now'), datetime('now')),
    ('41111111-1111-4111-8111-222222222222', '11111111-1111-4111-8111-111111111111', 'ai_grading', 'AI Grading', 'AI-assisted assessment and rubrics', 'boolean', 'active', datetime('now'), datetime('now')),
    ('41111111-1111-4111-8111-333333333333', '11111111-1111-4111-8111-111111111111', 'multi_branch', 'Multi-Branch', 'Support for multiple campuses or branches', 'boolean', 'active', datetime('now'), datetime('now')),
    ('41111111-1111-4111-8111-444444444444', '11111111-1111-4111-8111-111111111111', 'offline_sync', 'Offline Sync', 'Work without connectivity and sync locally', 'boolean', 'active', datetime('now'), datetime('now')),
    ('41111111-1111-4111-8111-555555555555', '11111111-1111-4111-8111-111111111111', 'parent_portal', 'Parent Portal', 'Parent and guardian access to schedules and progress', 'boolean', 'active', datetime('now'), datetime('now')),
    ('41111111-1111-4111-8111-666666666666', '11111111-1111-4111-8111-111111111111', 'campus_analytics', 'Campus Analytics', 'Operational dashboards and KPI reporting', 'boolean', 'active', datetime('now'), datetime('now')),
    ('41111111-1111-4111-8111-777777777777', '11111111-1111-4111-8111-111111111111', 'sso', 'SSO / Identity Federation', 'Single sign-on and external identity integration', 'boolean', 'active', datetime('now'), datetime('now')),
    ('41111111-1111-4111-8111-888888888888', '11111111-1111-4111-8111-111111111111', 'exam_tools', 'Assessment Engine', 'Exams, rubrics, and progress tracking', 'boolean', 'active', datetime('now'), datetime('now'));

INSERT OR IGNORE INTO limit_definitions (id, product_id, stable_key, name, description, unit, status, created_at, updated_at)
VALUES
    ('51111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'students.max', 'Student Cap', 'Maximum active students under license', 'students', 'active', datetime('now'), datetime('now')),
    ('51111111-1111-4111-8111-222222222222', '11111111-1111-4111-8111-111111111111', 'staff.max', 'Staff Cap', 'Maximum active staff accounts', 'users', 'active', datetime('now'), datetime('now')),
    ('51111111-1111-4111-8111-333333333333', '11111111-1111-4111-8111-111111111111', 'devices.max', 'Device Seat Cap', 'Maximum active device installations', 'devices', 'active', datetime('now'), datetime('now')),
    ('51111111-1111-4111-8111-444444444444', '11111111-1111-4111-8111-111111111111', 'branches.max', 'Branch Cap', 'Maximum campus branches in the tenant', 'branches', 'active', datetime('now'), datetime('now')),
    ('51111111-1111-4111-8111-555555555555', '11111111-1111-4111-8111-111111111111', 'classes.max', 'Class Cap', 'Maximum class groups supported', 'classes', 'active', datetime('now'), datetime('now')),
    ('51111111-1111-4111-8111-666666666666', '11111111-1111-4111-8111-111111111111', 'storage_gb.max', 'Storage Cap', 'Maximum storage capacity in GB', 'gb', 'active', datetime('now'), datetime('now'));

-- 5. Users, departments, and employees
INSERT OR IGNORE INTO users (id, email, password_hash, first_name, last_name, display_name, avatar_url, phone_number, status, email_verified, mfa_enabled, locale, timezone, created_at, updated_at)
VALUES
    ('00000000-0000-0000-0000-000000000001', 'admin@mulverse.io', '36f1e498959446055623f36e34d7d92d69d685bf046b461e13cdd9c80bcccc0b', 'System', 'Administrator', 'Root Administrator', NULL, NULL, 'active', 1, 0, 'en', 'UTC', datetime('now'), datetime('now')),
    ('00000000-0000-0000-0000-000000000004', 'cto@mulverse.io', '4d6ae5d3dd9e7e5d57ac4c76e924509445b14050974c93ec9c64366849f6c1f5', 'Omar', 'Farooq', 'Omar Farooq (CTO)', NULL, NULL, 'active', 1, 0, 'en', 'UTC', datetime('now'), datetime('now'));

INSERT OR IGNORE INTO departments (id, organization_id, parent_department_id, name, code, description, status, created_at, updated_at)
VALUES
    ('70000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', NULL, 'Executive & Organization Management', 'EXEC_MGMT', 'Executive leadership, technical strategy and organization governance.', 'active', datetime('now'), datetime('now')),
    ('70000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', '70000000-0000-0000-0000-000000000001', 'Academic Operations', 'ACADEMIC_OPS', 'Academic planning, enrollment, grading, and campus reporting.', 'active', datetime('now'), datetime('now')),
    ('70000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000002', '70000000-0000-0000-0000-000000000001', 'Platform & Infrastructure', 'PLATFORM_INFRA', 'Core infrastructure, security, and enterprise product operations.', 'active', datetime('now'), datetime('now'));

INSERT OR IGNORE INTO employees (id, organization_id, user_id, department_id, manager_id, employee_number, first_name, last_name, job_title, work_email, work_phone, employment_type, employment_status, hire_date, created_at, updated_at)
VALUES
    ('80000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000004', '70000000-0000-0000-0000-000000000001', NULL, 'EMP-CTO-001', 'Omar', 'Farooq', 'Chief Technology Officer (CTO)', 'cto@mulverse.io', '+966500000001', 'full_time', 'active', datetime('now'), datetime('now'), datetime('now')),
    ('80000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000003', '80000000-0000-0000-0000-000000000001', 'EMP-ADM-001', 'System', 'Administrator', 'Root Administrator', 'admin@mulverse.io', '+966500000002', 'full_time', 'active', datetime('now'), datetime('now'), datetime('now'));

-- 6. RBAC and memberships
INSERT OR IGNORE INTO roles (id, organization_id, product_id, name, slug, description, is_system, created_at, updated_at)
VALUES
    ('00000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000002', '11111111-1111-4111-8111-111111111111', 'Chief Technology Officer', 'cto', 'Full platform and product authority across the organization.', 1, datetime('now'), datetime('now')),
    ('00000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000002', '11111111-1111-4111-8111-111111111111', 'Organization Administrator', 'org_admin', 'Organization governance, membership management, and product administration.', 1, datetime('now'), datetime('now')),
    ('00000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000002', '11111111-1111-4111-8111-111111111111', 'Academic Director', 'academic_director', 'Academic operations and curriculum policy governance.', 1, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO permissions (id, resource, action, scope, description, created_at)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'products', 'read', 'organization', 'View catalog products', datetime('now')),
    ('10000000-0000-0000-0000-000000000002', 'products', 'write', 'organization', 'Create and modify catalog products', datetime('now')),
    ('10000000-0000-0000-0000-000000000003', 'licenses', 'read', 'organization', 'View issued licenses', datetime('now')),
    ('10000000-0000-0000-0000-000000000004', 'licenses', 'write', 'organization', 'Issue and revoke licenses', datetime('now')),
    ('10000000-0000-0000-0000-000000000005', 'keys', 'generate', 'organization', 'Generate product keys', datetime('now')),
    ('10000000-0000-0000-0000-000000000006', 'releases', 'publish', 'organization', 'Publish builds and releases', datetime('now')),
    ('10000000-0000-0000-0000-000000000007', 'organization', 'manage', 'organization', 'Manage departments and organization settings', datetime('now')),
    ('10000000-0000-0000-0000-000000000008', 'rbac', 'manage', 'organization', 'Manage roles and permissions', datetime('now')),
    ('10000000-0000-0000-0000-000000000009', 'students', 'manage', 'organization', 'Manage student records and academic tracks', datetime('now')),
    ('10000000-0000-0000-0000-000000000010', 'analytics', 'read', 'organization', 'Read operational and academic analytics', datetime('now'));

INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000006', id FROM permissions;

INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000007', id FROM permissions
WHERE resource IN ('products', 'licenses', 'keys', 'releases', 'organization', 'rbac');

INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000009', id FROM permissions
WHERE resource IN ('students', 'analytics', 'organization');

INSERT OR IGNORE INTO organization_memberships (id, organization_id, user_id, employee_id, status, joined_at, created_at, updated_at)
VALUES
    ('00000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000004', '80000000-0000-0000-0000-000000000001', 'active', datetime('now'), datetime('now'), datetime('now')),
    ('00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', '80000000-0000-0000-0000-000000000002', 'active', datetime('now'), datetime('now'), datetime('now'));

INSERT OR IGNORE INTO membership_roles (membership_id, role_id)
VALUES
    ('00000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000006'),
    ('00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000007');

-- 7. Product key and commercial license baseline for Orbis
INSERT OR IGNORE INTO product_keys (id, product_id, edition_id, plan_id, key_hash, key_prefix, status, issued_to_organization_id, generated_at, issued_at, expires_at, created_at)
VALUES (
    '55555555-5555-4555-8555-555555555555',
    '11111111-1111-4111-8111-111111111111',
    '21111111-1111-4111-8111-111111111111',
    '31111111-1111-4111-8111-222222222222',
    '7506c3746c2058d17b6f5e8f07f306a1bd3aae4f8068d96d99f3f7f0d19af9ed',
    'ORBIS',
    'active',
    '00000000-0000-0000-0000-000000000002',
    datetime('now'),
    datetime('now', '-30 days'),
    datetime('now', '+365 days'),
    datetime('now')
);

INSERT OR IGNORE INTO licenses (id, product_id, organization_id, product_organization_id, edition_id, plan_id, product_key_id, status, issued_at, valid_from, valid_until, offline_allowed, offline_grace_period_days, verification_interval_hours, max_activations, renewal_state, created_at, updated_at)
VALUES (
    '44444444-4444-4444-8444-444444444444',
    '11111111-1111-4111-8111-111111111111',
    '00000000-0000-0000-0000-000000000002',
    '12121212-1212-4212-8212-121212121212',
    '21111111-1111-4111-8111-111111111111',
    '31111111-1111-4111-8111-222222222222',
    '55555555-5555-4555-8555-555555555555',
    'active',
    datetime('now', '-30 days'),
    datetime('now', '-7 days'),
    datetime('now', '+365 days'),
    1,
    30,
    24,
    50,
    'auto',
    datetime('now'),
    datetime('now')
);

INSERT OR IGNORE INTO license_entitlements (id, license_id, entitlement_definition_id, entitlement_key, granted, created_at)
VALUES
    ('91111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444444', '41111111-1111-4111-8111-111111111111', 'students', 1, datetime('now')),
    ('91111111-1111-4111-8111-222222222222', '44444444-4444-4444-8444-444444444444', '41111111-1111-4111-8111-222222222222', 'ai_grading', 1, datetime('now')),
    ('91111111-1111-4111-8111-333333333333', '44444444-4444-4444-8444-444444444444', '41111111-1111-4111-8111-333333333333', 'multi_branch', 1, datetime('now')),
    ('91111111-1111-4111-8111-444444444444', '44444444-4444-4444-8444-444444444444', '41111111-1111-4111-8111-444444444444', 'offline_sync', 1, datetime('now')),
    ('91111111-1111-4111-8111-555555555555', '44444444-4444-4444-8444-444444444444', '41111111-1111-4111-8111-555555555555', 'parent_portal', 1, datetime('now')),
    ('91111111-1111-4111-8111-666666666666', '44444444-4444-4444-8444-444444444444', '41111111-1111-4111-8111-666666666666', 'campus_analytics', 1, datetime('now'));

INSERT OR IGNORE INTO license_limits (id, license_id, limit_definition_id, limit_key, max_value, created_at)
VALUES
    ('a1111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444444', '51111111-1111-4111-8111-111111111111', 'students.max', 5000, datetime('now')),
    ('a1111111-1111-4111-8111-222222222222', '44444444-4444-4444-8444-444444444444', '51111111-1111-4111-8111-222222222222', 'staff.max', 250, datetime('now')),
    ('a1111111-1111-4111-8111-333333333333', '44444444-4444-4444-8444-444444444444', '51111111-1111-4111-8111-333333333333', 'devices.max', 200, datetime('now')),
    ('a1111111-1111-4111-8111-444444444444', '44444444-4444-4444-8444-444444444444', '51111111-1111-4111-8111-444444444444', 'branches.max', 12, datetime('now')),
    ('a1111111-1111-4111-8111-555555555555', '44444444-4444-4444-8444-444444444444', '51111111-1111-4111-8111-555555555555', 'classes.max', 120, datetime('now'));

INSERT OR IGNORE INTO activations (id, license_id, product_id, organization_id, installation_id, platform, app_version, status, activated_at, last_seen_at, created_at, updated_at)
VALUES (
    '66666666-6666-4666-8666-666666666666',
    '44444444-4444-4444-8444-444444444444',
    '11111111-1111-4111-8111-111111111111',
    '00000000-0000-0000-0000-000000000002',
    'inst_orbis_demo_001',
    'windows',
    '1.0.0',
    'active',
    datetime('now', '-2 days'),
    datetime('now'),
    datetime('now'),
    datetime('now')
);

-- 8. Organization invitations (example, ready for onboarding)
INSERT OR IGNORE INTO organization_invitations (id, organization_id, email, role_id, token_hash, invited_by, status, expires_at, created_at)
VALUES (
    '99999999-9999-4999-8999-999999999999',
    '00000000-0000-0000-0000-000000000002',
    'ops@mulverse.io',
    '00000000-0000-0000-0000-000000000007',
    'cc1c3d17d6e7f5dca1d560d0d8d4ce4d',
    '00000000-0000-0000-0000-000000000001',
    'pending',
    datetime('now', '+7 days'),
    datetime('now')
);
