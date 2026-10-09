UPDATE product_keys
SET status = 'activated',
    activated_at = COALESCE(
        activated_at,
        to_char(
            CURRENT_TIMESTAMP AT TIME ZONE 'UTC' - INTERVAL '2 days',
            'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
        )
    )
WHERE id = '55555555-5555-4555-8555-555555555555'
  AND status = 'active';

UPDATE licenses
SET renewal_state = 'none'
WHERE id = '44444444-4444-4444-8444-444444444444'
  AND renewal_state = 'auto';

UPDATE license_limits
SET max_value = 50
WHERE id = 'a1111111-1111-4111-8111-333333333333'
  AND license_id = '44444444-4444-4444-8444-444444444444'
  AND limit_key = 'devices.max'
  AND max_value = 200;

UPDATE employees
SET work_email = 'admin@mulverse.com'
WHERE id = '80000000-0000-0000-0000-000000000001'
  AND user_id = '00000000-0000-0000-0000-000000000001';

UPDATE users
SET password_hash = NULL,
    status = 'active',
    email_verified = TRUE,
    updated_at = to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
WHERE id = '00000000-0000-0000-0000-000000000001'
  AND email = 'admin@mulverse.com';