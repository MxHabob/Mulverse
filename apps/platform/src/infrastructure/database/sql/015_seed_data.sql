-- Seed Initial Platform Data: Organization, Executive Department, CTO User & Employee, Roles and Permissions

-- 1. Organizations
INSERT OR IGNORE INTO organizations (id, name, slug, status, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000002',
    'Mulverse Technologies Inc.',
    'mulverse-technologies',
    'active',
    datetime('now'),
    datetime('now')
);

-- 2. Departments
INSERT OR IGNORE INTO departments (id, organization_id, name, code, description, status, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000003',
    '00000000-0000-0000-0000-000000000002',
    'Executive & Organization Management',
    'EXEC_MGMT',
    'Executive Leadership, Technical Strategy and Organization Management',
    'active',
    datetime('now'),
    datetime('now')
);

-- 3. Users (CTO Account & Root Admin)
INSERT OR IGNORE INTO users (id, email, password_hash, first_name, last_name, display_name, status, email_verified, mfa_enabled, locale, timezone, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000004',
    'cto@mulverse.io',
    NULL,
    'Omar',
    'Farooq',
    'Omar Farooq (CTO)',
    'active',
    1,
    0,
    'en',
    'UTC',
    datetime('now'),
    datetime('now')
);

INSERT OR IGNORE INTO users (id, email, password_hash, first_name, last_name, display_name, status, email_verified, mfa_enabled, locale, timezone, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'admin@mulverse.io',
    NULL,
    'System',
    'Administrator',
    'Root Administrator',
    'active',
    1,
    0,
    'en',
    'UTC',
    datetime('now'),
    datetime('now')
);

-- 4. Employees (CTO Employee Profile)
INSERT OR IGNORE INTO employees (id, organization_id, user_id, department_id, employee_number, first_name, last_name, job_title, work_email, employment_type, employment_status, hire_date, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000005',
    '00000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000004',
    '00000000-0000-0000-0000-000000000003',
    'EMP-CTO-001',
    'Omar',
    'Farooq',
    'Chief Technology Officer (CTO)',
    'cto@mulverse.io',
    'full_time',
    'active',
    datetime('now'),
    datetime('now'),
    datetime('now')
);

-- 5. Roles
INSERT OR IGNORE INTO roles (id, organization_id, name, slug, description, is_system, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000006',
    '00000000-0000-0000-0000-000000000002',
    'Chief Technology Officer',
    'cto',
    'Full administrative and technical management authority across organization products and licenses',
    1,
    datetime('now'),
    datetime('now')
);

INSERT OR IGNORE INTO roles (id, organization_id, name, slug, description, is_system, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000007',
    '00000000-0000-0000-0000-000000000002',
    'Organization Administrator',
    'org_admin',
    'Organization management, member invitation and catalog governance',
    1,
    datetime('now'),
    datetime('now')
);

-- 6. Permissions
INSERT OR IGNORE INTO permissions (id, resource, action, scope, description, created_at)
VALUES 
    ('10000000-0000-0000-0000-000000000001', 'products', 'read', 'organization', 'View catalog products', datetime('now')),
    ('10000000-0000-0000-0000-000000000002', 'products', 'write', 'organization', 'Create and modify catalog products', datetime('now')),
    ('10000000-0000-0000-0000-000000000003', 'licenses', 'read', 'organization', 'View issued licenses', datetime('now')),
    ('10000000-0000-0000-0000-000000000004', 'licenses', 'write', 'organization', 'Issue and revoke licenses', datetime('now')),
    ('10000000-0000-0000-0000-000000000005', 'keys', 'generate', 'organization', 'Generate product keys', datetime('now')),
    ('10000000-0000-0000-0000-000000000006', 'releases', 'publish', 'organization', 'Publish software releases and binaries', datetime('now')),
    ('10000000-0000-0000-0000-000000000007', 'organization', 'manage', 'organization', 'Manage organization departments, members and settings', datetime('now')),
    ('10000000-0000-0000-0000-000000000008', 'rbac', 'manage', 'organization', 'Manage roles and permissions', datetime('now'));

-- 7. Role Permissions (Grant all to CTO role)
INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000006', id FROM permissions;

-- 8. Organization Memberships (CTO Member)
INSERT OR IGNORE INTO organization_memberships (id, organization_id, user_id, employee_id, status, joined_at, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000008',
    '00000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000004',
    '00000000-0000-0000-0000-000000000005',
    'active',
    datetime('now'),
    datetime('now'),
    datetime('now')
);

-- 9. Membership Roles (Assign CTO role to CTO membership)
INSERT OR IGNORE INTO membership_roles (membership_id, role_id)
VALUES (
    '00000000-0000-0000-0000-000000000008',
    '00000000-0000-0000-0000-000000000006'
);
