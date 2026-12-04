use std::net::SocketAddr;

use axum::extract::{ConnectInfo, FromRequestParts, Request, State};
use axum::http::request::Parts;
use axum::middleware::Next;
use axum::response::Response;
use subtle::ConstantTimeEq;

use crate::application::rbac::RbacService;
use crate::domain::commerce::CommercePermission;
use crate::domain::users::User;
use crate::error::{AppError, Result as PlatformResult};
use crate::http::state::AppState;

/// Middleware enforcing valid active user session on all `/api/v1/admin/*` routes.
pub async fn require_admin_auth(
    State(state): State<AppState>,
    req: Request,
    next: Next,
) -> Result<Response, AppError> {
    let token = req
        .headers()
        .get("authorization")
        .and_then(|value| value.to_str().ok())
        .and_then(|value| value.strip_prefix("Bearer "))
        .map(str::trim)
        .unwrap_or_default();

    if token.is_empty() {
        return Err(AppError::unauthorized(
            "Missing or invalid authorization token",
        ));
    }

    state.user_service.validate_session(token).await?;
    Ok(next.run(req).await)
}

/// Bearer-token authentication for automated release operations.
#[derive(Debug, Clone, Copy)]
pub struct ReleaseAutomationAuth;

impl FromRequestParts<AppState> for ReleaseAutomationAuth {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let supplied = parts
            .headers
            .get("authorization")
            .and_then(|value| value.to_str().ok())
            .and_then(|value| value.strip_prefix("Bearer "))
            .map(str::trim)
            .unwrap_or_default();

        if supplied.is_empty() {
            return Err(AppError::unauthorized("Missing authorization token"));
        }

        // 1. Check release automation token if configured
        if let Some(expected) = state.release_api_token.as_deref() {
            if expected.as_bytes().ct_eq(supplied.as_bytes()).unwrap_u8() == 1 {
                return Ok(Self);
            }
        }

        // 2. Allow authenticated platform users (e.g. logged into Dashboard)
        if state.user_service.validate_session(supplied).await.is_ok() {
            return Ok(Self);
        }

        Err(AppError::unauthorized(
            "Missing or invalid authorization token",
        ))
    }
}

/// Authenticated user context injected into request extractors.
#[derive(Debug, Clone)]
pub struct AuthUser {
    pub user: User,
}

impl FromRequestParts<AppState> for AuthUser {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        // Check Authorization: Bearer <session_token>
        if let Some(auth_header) = parts.headers.get("authorization") {
            if let Ok(auth_str) = auth_header.to_str() {
                if let Some(token) = auth_str.strip_prefix("Bearer ").map(|s| s.trim()) {
                    let user = state.user_service.validate_session(token).await?;
                    return Ok(AuthUser { user });
                }
            }
        }

        Err(AppError::unauthorized(
            "Missing or invalid authorization token",
        ))
    }
}

/// Optional authentication extractor (returns None if unauthenticated).
#[derive(Debug, Clone)]
pub struct OptionalAuthUser {
    pub user: Option<User>,
}

impl FromRequestParts<AppState> for OptionalAuthUser {
    type Rejection = std::convert::Infallible;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        if let Some(auth_header) = parts.headers.get("authorization") {
            if let Ok(auth_str) = auth_header.to_str() {
                if let Some(token) = auth_str.strip_prefix("Bearer ").map(|s| s.trim()) {
                    if let Ok(user) = state.user_service.validate_session(token).await {
                        return Ok(OptionalAuthUser { user: Some(user) });
                    }
                }
            }
        }

        Ok(OptionalAuthUser { user: None })
    }
}

/// Validates whether an incoming admin request complies with localhost-only restrictions.
pub(crate) fn validate_loopback_admin_request(
    admin_loopback_only: bool,
    allowed_origins: &[String],
    remote_addr: Option<SocketAddr>,
    headers: &axum::http::HeaderMap,
) -> PlatformResult<()> {
    if !admin_loopback_only {
        return Ok(());
    }

    if let Some(addr) = remote_addr {
        if !addr.ip().is_loopback() {
            return Err(AppError::forbidden(
                "Admin API access is restricted to localhost during local development",
            ));
        }
    }

    if headers.contains_key("x-forwarded-for") || headers.contains_key("forwarded") {
        return Err(AppError::forbidden(
            "Proxy-forwarded admin requests are blocked in localhost-only mode",
        ));
    }

    if let Some(host_val) = headers.get("host").and_then(|v| v.to_str().ok()) {
        let host_only = extract_host_without_port(host_val);
        if !is_loopback_hostname(host_only) {
            return Err(AppError::forbidden(
                "Admin API Host header must target localhost / 127.0.0.1",
            ));
        }
    }

    if let Some(origin) = headers.get("origin").and_then(|v| v.to_str().ok()) {
        let normalized = origin.trim().trim_end_matches('/');
        if !allowed_origins
            .iter()
            .any(|o| o.eq_ignore_ascii_case(normalized))
        {
            return Err(AppError::forbidden(
                "Admin API Origin header is not in the local allowlist",
            ));
        }
    }

    Ok(())
}

/// Restricts `/api/v1/admin/*` traffic strictly to local loopback connections, Host headers, and
/// trusted loopback origins when `state.admin_loopback_only` is enabled (default in local development).
pub async fn require_admin_loopback(
    State(state): State<AppState>,
    req: Request,
    next: Next,
) -> Result<Response, AppError> {
    let remote_addr = req
        .extensions()
        .get::<ConnectInfo<SocketAddr>>()
        .map(|c| c.0);
    validate_loopback_admin_request(
        state.admin_loopback_only,
        &state.allowed_origins,
        remote_addr,
        req.headers(),
    )?;
    Ok(next.run(req).await)
}

fn extract_host_without_port(host: &str) -> &str {
    let trimmed = host.trim();
    if let Some(rest) = trimmed.strip_prefix('[') {
        return rest.split(']').next().unwrap_or(trimmed);
    }
    trimmed.split(':').next().unwrap_or(trimmed)
}

fn is_loopback_hostname(host: &str) -> bool {
    matches!(
        host.trim().to_ascii_lowercase().as_str(),
        "localhost" | "127.0.0.1" | "::1"
    )
}

/// Fail-closed Commerce Console authorization check:
/// - Default-deny unless the authenticated user holds an active RBAC grant for `(commerce, action)`.
/// - When `require_mfa` is enabled (`MULVERSE_COMMERCE_REQUIRE_MFA=true`), TOTP MFA must be active.
pub async fn verify_commerce_access(
    rbac_service: &RbacService,
    user: &User,
    require_mfa: bool,
    permission: CommercePermission,
) -> PlatformResult<()> {
    if require_mfa && !user.mfa_enabled {
        return Err(AppError::forbidden(
            "Multi-factor authentication (TOTP) must be enabled to access Commerce Console",
        ));
    }

    let allowed = rbac_service
        .user_can_manage_platform_resource(user.id, permission.resource(), permission.action())
        .await?;
    if !allowed {
        return Err(AppError::forbidden(format!(
            "The {}:{} permission is required for this Commerce Console operation",
            permission.resource(),
            permission.action()
        )));
    }

    Ok(())
}

pub async fn require_commerce_permission(
    state: &AppState,
    auth: &AuthUser,
    permission: CommercePermission,
) -> PlatformResult<()> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        permission,
    )
    .await
}

#[cfg(test)]
mod tests {
    use super::verify_commerce_access;
    use crate::application::rbac::RbacService;
    use crate::application::users::UserService;
    use crate::domain::audit::{AuditEvent, AuditRepository};
    use crate::domain::commerce::CommercePermission;
    use crate::domain::rbac::{
        CustomerInvitation, CustomerMembership, Permission, RbacRepository, Role,
    };
    use crate::domain::users::{User, UserRepository, UserSession, UserStatus};
    use crate::error::{AppError, Result};
    use axum::Router;
    use axum::body::Body;
    use axum::extract::State;
    use axum::http::{Request, StatusCode};
    use axum::middleware::{self, Next};
    use axum::response::Response;
    use axum::routing::{get, post};
    use chrono::Utc;
    use std::collections::{HashMap, HashSet};
    use std::sync::{Arc, Mutex};
    use tower::ServiceExt;
    use uuid::Uuid;

    struct MockAuditRepo;
    #[async_trait::async_trait]
    impl AuditRepository for MockAuditRepo {
        async fn create(&self, _: &AuditEvent) -> Result<()> {
            Ok(())
        }
        async fn list_by_application(&self, _: Uuid, _: i64, _: i64) -> Result<Vec<AuditEvent>> {
            Ok(vec![])
        }
        async fn list_by_customer(&self, _: Uuid, _: i64, _: i64) -> Result<Vec<AuditEvent>> {
            Ok(vec![])
        }
        async fn list_by_resource(
            &self,
            _: &str,
            _: &str,
            _: i64,
            _: i64,
        ) -> Result<Vec<AuditEvent>> {
            Ok(vec![])
        }
        async fn list_recent(&self, _: i64, _: i64) -> Result<Vec<AuditEvent>> {
            Ok(vec![])
        }
    }

    struct MockUserRepo {
        users: Mutex<HashMap<Uuid, User>>,
        sessions: Mutex<HashMap<String, UserSession>>,
    }
    #[async_trait::async_trait]
    impl UserRepository for MockUserRepo {
        async fn create(&self, user: &User) -> Result<()> {
            self.users.lock().unwrap().insert(user.id, user.clone());
            Ok(())
        }
        async fn find_by_id(&self, id: Uuid) -> Result<Option<User>> {
            Ok(self.users.lock().unwrap().get(&id).cloned())
        }
        async fn find_by_email(&self, email: &str) -> Result<Option<User>> {
            Ok(self
                .users
                .lock()
                .unwrap()
                .values()
                .find(|u| u.email == email)
                .cloned())
        }
        async fn list_all(&self, _: i64, _: i64) -> Result<Vec<User>> {
            Ok(vec![])
        }
        async fn update(&self, user: &User) -> Result<()> {
            self.users.lock().unwrap().insert(user.id, user.clone());
            Ok(())
        }
        async fn delete(&self, id: Uuid) -> Result<()> {
            self.users.lock().unwrap().remove(&id);
            Ok(())
        }
        async fn create_session(&self, s: &UserSession) -> Result<()> {
            self.sessions
                .lock()
                .unwrap()
                .insert(s.token_hash.clone(), s.clone());
            Ok(())
        }
        async fn find_session_by_token_hash(&self, hash: &str) -> Result<Option<UserSession>> {
            Ok(self.sessions.lock().unwrap().get(hash).cloned())
        }
        async fn list_sessions_by_user(&self, _: Uuid) -> Result<Vec<UserSession>> {
            Ok(vec![])
        }
        async fn revoke_session(&self, _: Uuid) -> Result<()> {
            Ok(())
        }
        async fn update_session_activity(&self, _: Uuid) -> Result<()> {
            Ok(())
        }
    }

    struct MockRbacRepo {
        grants: Mutex<HashSet<(Uuid, String, String)>>,
    }
    #[async_trait::async_trait]
    impl RbacRepository for MockRbacRepo {
        async fn create_role(&self, _: &Role) -> Result<()> {
            Ok(())
        }
        async fn update_role(&self, _: &Role) -> Result<()> {
            Ok(())
        }
        async fn delete_role(&self, _: Uuid) -> Result<()> {
            Ok(())
        }
        async fn find_role_by_id(&self, _: Uuid) -> Result<Option<Role>> {
            Ok(None)
        }
        async fn list_roles_by_customer(&self, _: Uuid) -> Result<Vec<Role>> {
            Ok(vec![])
        }
        async fn list_company_roles(&self) -> Result<Vec<Role>> {
            Ok(vec![])
        }
        async fn list_system_roles(&self) -> Result<Vec<Role>> {
            Ok(vec![])
        }
        async fn create_permission(&self, _: &Permission) -> Result<()> {
            Ok(())
        }
        async fn list_permissions(&self) -> Result<Vec<Permission>> {
            Ok(vec![])
        }
        async fn assign_permission_to_role(&self, _: Uuid, _: Uuid) -> Result<()> {
            Ok(())
        }
        async fn list_role_permissions(&self, _: Uuid) -> Result<Vec<Permission>> {
            Ok(vec![])
        }
        async fn create_membership(&self, _: &CustomerMembership) -> Result<()> {
            Ok(())
        }
        async fn find_membership(&self, _: Uuid, _: Uuid) -> Result<Option<CustomerMembership>> {
            Ok(None)
        }
        async fn find_membership_by_id(&self, _: Uuid) -> Result<Option<CustomerMembership>> {
            Ok(None)
        }
        async fn list_members_by_customer(&self, _: Uuid) -> Result<Vec<CustomerMembership>> {
            Ok(vec![])
        }
        async fn assign_role_to_membership(&self, _: Uuid, _: Uuid) -> Result<()> {
            Ok(())
        }
        async fn remove_role_from_membership(&self, _: Uuid, _: Uuid) -> Result<()> {
            Ok(())
        }
        async fn list_membership_roles(&self, _: Uuid) -> Result<Vec<Role>> {
            Ok(vec![])
        }
        async fn user_has_permission(
            &self,
            user_id: Uuid,
            resource: &str,
            action: &str,
        ) -> Result<bool> {
            Ok(self.grants.lock().unwrap().contains(&(
                user_id,
                resource.to_owned(),
                action.to_owned(),
            )))
        }
        async fn create_invitation(&self, _: &CustomerInvitation) -> Result<()> {
            Ok(())
        }
        async fn find_invitation_by_id(&self, _: Uuid) -> Result<Option<CustomerInvitation>> {
            Ok(None)
        }
        async fn find_invitation_by_token_hash(
            &self,
            _: &str,
        ) -> Result<Option<CustomerInvitation>> {
            Ok(None)
        }
        async fn list_invitations_by_customer(&self, _: Uuid) -> Result<Vec<CustomerInvitation>> {
            Ok(vec![])
        }
        async fn update_invitation(&self, _: &CustomerInvitation) -> Result<()> {
            Ok(())
        }
    }

    #[derive(Clone)]
    struct TestAuthState {
        user_service: Arc<UserService>,
        rbac_service: Arc<RbacService>,
        require_mfa: bool,
    }

    async fn test_session_middleware(
        State(state): State<TestAuthState>,
        mut req: Request<Body>,
        next: Next,
    ) -> std::result::Result<Response, AppError> {
        let token = req
            .headers()
            .get("authorization")
            .and_then(|v| v.to_str().ok())
            .and_then(|v| v.strip_prefix("Bearer "))
            .map(str::trim)
            .unwrap_or_default();
        if token.is_empty() {
            return Err(AppError::unauthorized("Missing authorization token"));
        }
        let user = state.user_service.validate_session(token).await?;
        req.extensions_mut().insert(user);
        Ok(next.run(req).await)
    }

    fn seed_user(repo: &MockUserRepo, email: &str, mfa_enabled: bool, raw_token: &str) -> Uuid {
        let now = Utc::now();
        let user_id = Uuid::new_v4();
        repo.users.lock().unwrap().insert(
            user_id,
            User {
                id: user_id,
                email: email.to_owned(),
                password_hash: None,
                first_name: "Test".to_owned(),
                last_name: "User".to_owned(),
                display_name: None,
                avatar_url: None,
                phone_number: None,
                status: UserStatus::Active,
                email_verified: true,
                mfa_enabled,
                mfa_secret: None,
                locale: "en".to_owned(),
                timezone: "UTC".to_owned(),
                last_login_at: None,
                last_login_ip: None,
                created_at: now,
                updated_at: now,
            },
        );
        let token_hash = blake3::hash(raw_token.as_bytes()).to_hex().to_string();
        repo.sessions.lock().unwrap().insert(
            token_hash.clone(),
            UserSession {
                id: Uuid::new_v4(),
                user_id,
                token_hash,
                device_info: None,
                ip_address: None,
                user_agent: None,
                is_revoked: false,
                expires_at: now + chrono::Duration::hours(1),
                created_at: now,
                last_active_at: now,
            },
        );
        user_id
    }

    #[tokio::test]
    async fn commerce_permissions_are_default_deny_and_enforce_rbac_and_mfa() {
        let user_repo = Arc::new(MockUserRepo {
            users: Mutex::new(HashMap::new()),
            sessions: Mutex::new(HashMap::new()),
        });
        let rbac_repo = Arc::new(MockRbacRepo {
            grants: Mutex::new(HashSet::new()),
        });
        let audit_repo = Arc::new(MockAuditRepo);

        let customer_id = seed_user(&user_repo, "customer@example.com", false, "tok_customer");
        let reader_id = seed_user(&user_repo, "reader@mulverse.com", true, "tok_reader");
        let admin_no_mfa_id = seed_user(&user_repo, "nomfa@mulverse.com", false, "tok_nomfa");
        let admin_mfa_id = seed_user(&user_repo, "admin@mulverse.com", true, "tok_admin");

        // Customer has zero commerce grants (default-deny).
        let _ = customer_id;
        // Reader only has commerce:read.
        rbac_repo.grants.lock().unwrap().insert((
            reader_id,
            "commerce".to_owned(),
            "read".to_owned(),
        ));
        // Admins have commerce:read and commerce:publish.
        for id in [admin_no_mfa_id, admin_mfa_id] {
            rbac_repo
                .grants
                .lock()
                .unwrap()
                .insert((id, "commerce".to_owned(), "read".to_owned()));
            rbac_repo.grants.lock().unwrap().insert((
                id,
                "commerce".to_owned(),
                "publish".to_owned(),
            ));
        }

        let state = TestAuthState {
            user_service: Arc::new(UserService::new(user_repo, audit_repo.clone())),
            rbac_service: Arc::new(RbacService::new(rbac_repo, audit_repo)),
            require_mfa: true,
        };

        let app = Router::new()
            .route(
                "/commerce/read",
                get(
                    |State(st): State<TestAuthState>, req: Request<Body>| async move {
                        let user = req.extensions().get::<User>().unwrap().clone();
                        verify_commerce_access(
                            &st.rbac_service,
                            &user,
                            st.require_mfa,
                            CommercePermission::Read,
                        )
                        .await?;
                        Ok::<_, AppError>(StatusCode::OK)
                    },
                ),
            )
            .route(
                "/commerce/publish",
                post(
                    |State(st): State<TestAuthState>, req: Request<Body>| async move {
                        let user = req.extensions().get::<User>().unwrap().clone();
                        verify_commerce_access(
                            &st.rbac_service,
                            &user,
                            st.require_mfa,
                            CommercePermission::Publish,
                        )
                        .await?;
                        Ok::<_, AppError>(StatusCode::OK)
                    },
                ),
            )
            .layer(middleware::from_fn_with_state(
                state.clone(),
                test_session_middleware,
            ))
            .with_state(state);

        // 1. Unauthenticated -> 401
        let res = app
            .clone()
            .oneshot(
                Request::builder()
                    .uri("/commerce/read")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::UNAUTHORIZED);

        // 2. Authenticated user without grants -> 403 Forbidden (default-deny)
        let res = app
            .clone()
            .oneshot(
                Request::builder()
                    .uri("/commerce/read")
                    .header("authorization", "Bearer tok_customer")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::FORBIDDEN);

        // 3. Reader can read, but cannot publish -> 200 on read, 403 on publish
        let res_read = app
            .clone()
            .oneshot(
                Request::builder()
                    .uri("/commerce/read")
                    .header("authorization", "Bearer tok_reader")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res_read.status(), StatusCode::OK);

        let res_pub_denied = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/commerce/publish")
                    .header("authorization", "Bearer tok_reader")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res_pub_denied.status(), StatusCode::FORBIDDEN);

        // 4. Admin with grants but MFA disabled when commerce_require_mfa=true -> 403 Forbidden
        let res_mfa_denied = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/commerce/publish")
                    .header("authorization", "Bearer tok_nomfa")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res_mfa_denied.status(), StatusCode::FORBIDDEN);

        // 5. Authorized admin with MFA enabled -> 200 OK
        let res_ok = app
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/commerce/publish")
                    .header("authorization", "Bearer tok_admin")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res_ok.status(), StatusCode::OK);
    }

    #[test]
    fn enforces_localhost_only_restrictions_for_admin_requests() {
        use super::validate_loopback_admin_request;
        use axum::http::{HeaderMap, HeaderValue};
        use std::net::{IpAddr, Ipv4Addr, SocketAddr};

        let allowed = vec![
            "http://127.0.0.1:3000".to_string(),
            "http://localhost:3000".to_string(),
        ];
        let loopback_ip = SocketAddr::new(IpAddr::V4(Ipv4Addr::LOCALHOST), 51234);
        let lan_ip = SocketAddr::new(IpAddr::V4(Ipv4Addr::new(192, 168, 1, 50)), 51234);

        let mut ok_headers = HeaderMap::new();
        ok_headers.insert("host", HeaderValue::from_static("127.0.0.1:8080"));
        ok_headers.insert("origin", HeaderValue::from_static("http://127.0.0.1:3000"));
        assert!(
            validate_loopback_admin_request(true, &allowed, Some(loopback_ip), &ok_headers).is_ok()
        );

        // Non-loopback IP rejected
        assert!(
            validate_loopback_admin_request(true, &allowed, Some(lan_ip), &ok_headers).is_err()
        );

        // Proxy forwarding header rejected
        let mut fwd_headers = ok_headers.clone();
        fwd_headers.insert("x-forwarded-for", HeaderValue::from_static("8.8.8.8"));
        assert!(
            validate_loopback_admin_request(true, &allowed, Some(loopback_ip), &fwd_headers)
                .is_err()
        );

        // Non-loopback Host header rejected
        let mut bad_host = HeaderMap::new();
        bad_host.insert("host", HeaderValue::from_static("192.168.1.10:8080"));
        assert!(
            validate_loopback_admin_request(true, &allowed, Some(loopback_ip), &bad_host).is_err()
        );

        // Untrusted Origin rejected
        let mut bad_origin = HeaderMap::new();
        bad_origin.insert("host", HeaderValue::from_static("localhost:8080"));
        bad_origin.insert("origin", HeaderValue::from_static("https://evil.example"));
        assert!(
            validate_loopback_admin_request(true, &allowed, Some(loopback_ip), &bad_origin)
                .is_err()
        );
    }
}
