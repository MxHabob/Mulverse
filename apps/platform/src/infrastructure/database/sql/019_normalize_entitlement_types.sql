DELETE FROM plan_entitlements
WHERE entitlement_definition_id IN (
    SELECT id FROM entitlement_definitions WHERE entitlement_type = 'limit'
);

DELETE FROM license_entitlements
WHERE entitlement_definition_id IN (
    SELECT id FROM entitlement_definitions WHERE entitlement_type = 'limit'
);

DELETE FROM entitlement_definitions
WHERE entitlement_type = 'limit';
