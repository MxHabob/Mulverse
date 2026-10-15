# Institution deployments and Orbis discovery

## Current architecture audit

The Mulverse platform service is `apps/platform`, a Rust/Axum API backed by
PostgreSQL and SeaORM. Its schema is initialized from entities at startup, with
versioned SQL migrations in `apps/platform/src/infrastructure/database/migrations.rs`.

- `Organization` is a globally identified organization with a unique slug and
  optional profile (`apps/platform/src/domain/organizations.rs`,
  `apps/platform/src/infrastructure/database/entities/organizations.rs`).
- Products are generic (`apps/platform/src/domain/products.rs`).
  `ProductOrganization` associates an organization with a product and stores a
  free-form environment (`apps/platform/src/domain/organizations.rs`).
  A unique product/organization index and lookup mean only one such association
  exists per pair.
- Licenses refer to that association by `product_organization_id`; a license
  and its signed entitlements belong to one product and organization
  (`apps/platform/src/domain/licenses.rs`,
  `apps/platform/src/infrastructure/database/entities/licenses.rs`).
- Activations are application installation seats; they do not identify or route
  to an independently hosted server (`apps/platform/src/domain/activations.rs`).
- Existing public routes support activation, licensing, trials, and updates.
  No institution discovery, deployment identity, or endpoint API existed.
- RBAC sessions use bearer tokens. Platform-management handlers use the
  `rbac:manage` permission check, which currently recognizes the system
  `super_admin` role (`apps/platform/src/http/middleware/auth.rs`,
  `apps/platform/src/infrastructure/database/rbac_repo.rs`).
- `apps/dashboard` is the administrative React client, and `packages/sdk`
  generates its client from the platform OpenAPI document. The dashboard
  currently manages the organization/product link and its environment, not
  independently addressable server installations.

## Implemented generic model

Keep the existing organization/product association as the commercial product
relationship. A separate `ProductDeployment` child now represents each server
installation/environment under that relationship. A deployment can have
multiple `DeploymentEndpoint` records. Deployment records carry lifecycle and
verification state; endpoint records carry URL, public/local-network scope, and
their own lifecycle state. The model is product-neutral.

New deployments and endpoints are always created as `pending`; identity
fingerprints are empty. Editing a deployment identity field or endpoint URL
clears any recorded trust state. Endpoint administration requires an
authenticated user with the current platform `rbac:manage` permission. Changes
are written to the existing append-only audit stream with actor identity.
Endpoint records are not included in public API responses.

## Admin API

All routes below are under `/api/v1/admin` and require
`Authorization: Bearer <Mulverse platform session>` for a user authorized by
the existing `rbac:manage` check. They are management APIs, not an Orbis Mobile
public discovery contract. Any operation may return `401` for a missing or
invalid session and `403` for a user without the required permission. Validation
failures use `400`; nonexistent or incorrectly scoped organization/deployment
records use `404`.

| Method and path | Purpose | Request | Response / errors |
|---|---|---|---|
| `GET /organizations/{org_id}/products/{product_organization_id}/deployments` | List deployments belonging to this exact organization/product association | None | `200 ProductDeployment[]`; `404` if the organization or association does not exist |
| `POST /organizations/{org_id}/products/{product_organization_id}/deployments` | Create an installation | `{ "name": "Main", "environment": "production" }` | `201 ProductDeployment` with `verification_status: "pending"`; `400`, `404` |
| `GET /deployments/{id}` | Read deployment state | None | `200 ProductDeployment`; `404` |
| `PUT /deployments/{id}` | Update name, environment, or lifecycle state | `{ "name"?: string, "environment"?: string, "status"?: "active" \| "suspended" \| "revoked" }` | `200 ProductDeployment`; `400`, `404` |
| `GET /deployments/{id}/endpoints` | List endpoint configuration for administrators | None | `200 DeploymentEndpoint[]`; `404` |
| `POST /deployments/{id}/endpoints` | Register an untrusted endpoint | `{ "url": "https://school.example/api", "network_scope": "public" }` | `201 DeploymentEndpoint` with `status: "pending"`; `400`, `404` |
| `PUT /deployment-endpoints/{id}` | Change or disable/revoke an endpoint | `{ "url"?: "https://school.example/api", "status"?: "pending" \| "disabled" \| "revoked" }` | `200 DeploymentEndpoint`; `400`, `404` |

Responses use the platform's existing JSON shapes and error envelope. Public
scope requires HTTPS. Local-network scope accepts HTTP or HTTPS and is stored
separately; the platform does not fetch, health-check, proxy, or publish any
endpoint. Both scopes reject URLs with credentials, query parameters, or
fragments. No TLS-validation bypass or redirect-following client has been
introduced. As there is no server-side URL fetch, these APIs do not create an
SSRF request path. A successful connection check must not be treated as proof
of identity.

## Orbis Mobile discovery contract: not yet implemented

The new admin API is not sufficient for mobile discovery. Before exposing a
public endpoint, implement and approve a server identity protocol shared by the
Orbis backend and Mulverse. The eventual public response should be limited to
the selected active product deployment's institution display identity, opaque
deployment identifier, approved public endpoints, server identity key/fingerprint,
and API capability/version metadata. It must omit licensing secrets, internal
addresses, administrative data, and unverified, disabled, or revoked endpoints.

Recommended future flow: Orbis server registers its cryptographic identity;
an authorized administrator binds that identity to a Mulverse deployment;
Mulverse verifies a signed challenge from the server; the server's identity
key remains independent of its URL; and an endpoint change forces re-verification.
Only after that protocol and its organization-admin authorization are
implemented should a short-lived, opaque invitation reference resolve through a
stable Mulverse discovery URL. The QR code should contain no password, bearer
credential, product key, or license secret. Mobile must verify the server
identity, show the institution to the user for approval, and then authenticate
directly to the institution's Orbis API. Previously verified institutions must
remain locally available while Mulverse is offline.

No public discovery, invitation, verification, or health-check API is exposed
by this change. The current session-based RBAC check is platform-wide
super-administrator access; it is not yet organization-scoped administrator
authorization and must not be represented as such.

## Licensing boundaries and open decisions

Organization identity, product entitlement/license, deployment activation,
Orbis user authentication, and Orbis permissions are separate concerns.
Current licenses and activations remain unchanged and do not establish
connection trust. Existing license fields include offline policy options, but
commercial policy for Mulverse outages must be approved rather than inferred
from those fields. Offline behavior must not delete institution records or
silently make them inaccessible.

Today licenses and activations are associated with the organization/product
relationship, not an individual deployment. This change intentionally preserves
that commercial behavior; product owners must decide whether production and
non-production deployments share an entitlement or need separate licenses
before a deployment-specific licensing link is introduced.

Product owners must approve: the deployment identity key and proof-of-possession
protocol; whether and how organizations self-administer their deployment
endpoints; endpoint rotation/recovery and identity-key rotation; invitation
expiration and revocation; local-network URL restrictions; public discovery
data and abuse/rate-limit policy; and licensing grace/verification behavior.
This implementation does not set commercial grace periods or claim deployment
verification.

## Integration and verification checklist

- **Orbis backend:** implement a signed identity challenge/response and expose
  product-neutral server ID, identity key, API version, and capabilities.
- **Orbis SDK:** parse the stable Mulverse discovery URI, validate returned
  data, pin/verify the server identity, and surface certificate/identity
  failures without bypass.
- **Orbis Mobile:** display the institution before enrollment, request user
  approval, authenticate directly to that institution, and cache verified
  institution configuration and local sessions for Mulverse outages.
- **Mulverse follow-up:** organization-scoped admin authorization, identity
  enrollment and re-verification, approved endpoint discovery/invitations,
  rate limiting, dashboard screens, and SDK regeneration.
- **Current implementation tests:** deployment URL validation and Rust
  formatting/build/tests. Database-backed tests require the dedicated
  `MULVERSE_TEST_DATABASE_URL` PostgreSQL instance described in
  `apps/platform/README.md`.
