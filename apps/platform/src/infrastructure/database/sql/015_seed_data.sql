-- Minimal seed baseline: a single fully authorized admin user.
-- This keeps the application bootable while removing unnecessary demo data.

INSERT OR IGNORE INTO organizations (id, name, slug, status, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000002',
    'Mulverse Technologies Inc.',
    'mulverse-technologies',
    'active',
    datetime('now'),
    datetime('now')
);

INSERT OR IGNORE INTO products (id, stable_key, name, slug, description, status, product_type, created_at, updated_at)
VALUES (
    '11111111-1111-4111-8111-111111111111',
    'ORBIS',
    'Orbis',
    'orbis',
    'Core product used by the organization.',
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

INSERT OR IGNORE INTO users (id, email, password_hash, first_name, last_name, display_name, avatar_url, phone_number, status, email_verified, mfa_enabled, locale, timezone, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'admin@mulverse.com',
    NULL,
    'Root',
    'Administrator',
    'Root Administrator',
    NULL,
    '+966500000001',
    'active',
    1,
    0,
    'en',
    'UTC',
    datetime('now'),
    datetime('now')
);

INSERT OR IGNORE INTO departments (id, organization_id, parent_department_id, name, code, description, status, created_at, updated_at)
VALUES (
    '70000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000002',
    NULL,
    'Platform Administration',
    'ADMIN',
    'Primary administrative unit for the organization.',
    'active',
    datetime('now'),
    datetime('now')
);

INSERT OR IGNORE INTO employees (id, organization_id, user_id, department_id, manager_id, employee_number, first_name, last_name, job_title, work_email, work_phone, employment_type, employment_status, hire_date, created_at, updated_at)
VALUES (
    '80000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000001',
    '70000000-0000-0000-0000-000000000001',
    NULL,
    'EMP-ADM-001',
    'Root',
    'Administrator',
    'System Administrator',
    'admin@mulverse.com',
    '+966500000001',
    'full_time',
    'active',
    datetime('now'),
    datetime('now'),
    datetime('now')
);

INSERT OR IGNORE INTO roles (id, organization_id, product_id, name, slug, description, is_system, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000006',
    '00000000-0000-0000-0000-000000000002',
    '11111111-1111-4111-8111-111111111111',
    'Super Administrator',
    'super_admin',
    'Full access to the organization and product resources.',
    1,
    datetime('now'),
    datetime('now')
);

INSERT OR IGNORE INTO permissions (id, resource, action, scope, description, created_at)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'products', 'read', 'organization', 'View products', datetime('now')),
    ('10000000-0000-0000-0000-000000000002', 'products', 'write', 'organization', 'Manage products', datetime('now')),
    ('10000000-0000-0000-0000-000000000003', 'licenses', 'read', 'organization', 'View licenses', datetime('now')),
    ('10000000-0000-0000-0000-000000000004', 'licenses', 'write', 'organization', 'Issue and revoke licenses', datetime('now')),
    ('10000000-0000-0000-0000-000000000005', 'keys', 'generate', 'organization', 'Generate product keys', datetime('now')),
    ('10000000-0000-0000-0000-000000000006', 'releases', 'publish', 'organization', 'Publish releases', datetime('now')),
    ('10000000-0000-0000-0000-000000000007', 'organization', 'manage', 'organization', 'Manage organization settings', datetime('now')),
    ('10000000-0000-0000-0000-000000000008', 'rbac', 'manage', 'organization', 'Manage roles and permissions', datetime('now')),
    ('10000000-0000-0000-0000-000000000009', 'students', 'manage', 'organization', 'Manage student operations', datetime('now')),
    ('10000000-0000-0000-0000-000000000010', 'analytics', 'read', 'organization', 'Read analytics', datetime('now'));

INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000006', id FROM permissions;

INSERT OR IGNORE INTO organization_memberships (id, organization_id, user_id, employee_id, status, joined_at, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000008',
    '00000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000001',
    '80000000-0000-0000-0000-000000000001',
    'active',
    datetime('now'),
    datetime('now'),
    datetime('now')
);

INSERT OR IGNORE INTO membership_roles (membership_id, role_id)
VALUES (
    '00000000-0000-0000-0000-000000000008',
    '00000000-0000-0000-0000-000000000006'
);
