use axum::Json;
use axum::extract::{Path, Query, State};
use axum::http::{HeaderMap, StatusCode};
use axum::response::IntoResponse;
use serde::Deserialize;
use uuid::Uuid;

use crate::application::totp;
use crate::application::users::{
    CreateUserRequest, GoogleOAuthCallbackRequest, GoogleOAuthUrlResponse, LoginRequest,
    LoginResponse, MfaChallengeRequest, MfaCodeRequest, MfaSetupResponse, UpdateUserRequest,
};
use crate::domain::users::{User, UserSession, UserStatus};
use crate::error::{AppError, Result};
use crate::http::middleware::auth::AuthUser;
use crate::http::state::AppState;

#[derive(Debug, Deserialize, utoipa::ToSchema, utoipa::IntoParams)]
#[into_params(parameter_in = Query)]
pub struct UserQuery {
    pub limit: Option<i64>,
    pub offset: Option<i64>,
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/users",
    tag = "users",
    params(UserQuery),
    responses(
        (status = 200, description = "List registered users", body = Vec<User>)
    )
)]
pub async fn list_users(
    State(state): State<AppState>,
    Query(query): Query<UserQuery>,
) -> Result<impl IntoResponse> {
    let users = state
        .user_service
        .list_users(query.limit, query.offset)
        .await?;
    Ok(Json(users))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/users/{id}",
    tag = "users",
    params(
        ("id" = Uuid, Path, description = "User ID")
    ),
    responses(
        (status = 200, description = "User details", body = User),
        (status = 404, description = "User not found")
    )
)]
pub async fn get_user(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let user = state.user_service.get_user(id).await?;
    Ok(Json(user))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/users",
    tag = "users",
    request_body = CreateUserRequest,
    responses(
        (status = 201, description = "User created", body = User),
        (status = 409, description = "User already exists")
    )
)]
pub async fn create_user(
    State(state): State<AppState>,
    Json(req): Json<CreateUserRequest>,
) -> Result<impl IntoResponse> {
    let user = state.user_service.create_user(req).await?;
    Ok((StatusCode::CREATED, Json(user)))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/users/{id}",
    tag = "users",
    params(
        ("id" = Uuid, Path, description = "User ID")
    ),
    request_body = UpdateUserRequest,
    responses(
        (status = 200, description = "User updated", body = User)
    )
)]
pub async fn update_user(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateUserRequest>,
) -> Result<impl IntoResponse> {
    let user = state.user_service.update_user(id, req).await?;
    Ok(Json(user))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/users/{id}",
    tag = "users",
    params(("id" = Uuid, Path, description = "User ID")),
    responses(
        (status = 200, description = "User deactivated", body = User),
        (status = 404, description = "User not found")
    )
)]
pub async fn delete_user(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<Json<User>> {
    let user = state
        .user_service
        .update_user(
            id,
            UpdateUserRequest {
                first_name: None,
                last_name: None,
                display_name: None,
                avatar_url: None,
                phone_number: None,
                locale: None,
                timezone: None,
                status: Some(UserStatus::Deactivated),
            },
        )
        .await?;
    Ok(Json(user))
}

#[utoipa::path(
    post,
    path = "/api/v1/public/auth/login",
    tag = "users",
    request_body = LoginRequest,
    responses(
        (status = 200, description = "Login successful", body = LoginResponse),
        (status = 401, description = "Invalid credentials")
    )
)]
pub async fn login_user(
    State(state): State<AppState>,
    Json(req): Json<LoginRequest>,
) -> Result<impl IntoResponse> {
    let resp = state
        .user_service
        .login_with_mfa(req, &state.auth_challenge_secret)
        .await?;
    Ok(Json(resp))
}

#[utoipa::path(
    get,
    path = "/api/v1/public/auth/me",
    tag = "users",
    responses(
        (status = 200, description = "Current authenticated user profile", body = User),
        (status = 401, description = "Unauthenticated")
    )
)]
pub async fn get_current_user(auth: AuthUser) -> Result<impl IntoResponse> {
    Ok(Json(auth.user))
}

#[utoipa::path(
    put,
    path = "/api/v1/public/auth/me",
    operation_id = "update_current_user",
    tag = "users",
    request_body = UpdateUserRequest,
    responses(
        (status = 200, description = "Updated authenticated user profile", body = User),
        (status = 401, description = "Unauthenticated")
    )
)]
pub async fn update_current_user(
    auth: AuthUser,
    State(state): State<AppState>,
    Json(mut req): Json<UpdateUserRequest>,
) -> Result<impl IntoResponse> {
    req.status = None;
    let user = state.user_service.update_user(auth.user.id, req).await?;
    Ok(Json(user))
}

#[utoipa::path(
    post,
    path = "/api/v1/public/auth/logout",
    operation_id = "logout_user",
    tag = "users",
    responses(
        (status = 204, description = "Logged out and session revoked")
    )
)]
pub async fn logout_user(
    _auth: AuthUser,
    headers: HeaderMap,
    State(state): State<AppState>,
) -> Result<impl IntoResponse> {
    if let Some(token) = headers
        .get("authorization")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("Bearer "))
        .map(str::trim)
    {
        state.user_service.logout(token).await?;
    }
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    get,
    path = "/api/v1/public/auth/sessions",
    operation_id = "list_my_sessions",
    tag = "users",
    responses(
        (status = 200, description = "Active user sessions", body = Vec<UserSession>)
    )
)]
pub async fn list_my_sessions(
    auth: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<Vec<UserSession>>> {
    Ok(Json(state.user_service.list_sessions(auth.user.id).await?))
}

#[utoipa::path(
    delete,
    path = "/api/v1/public/auth/sessions/{id}",
    operation_id = "revoke_my_session",
    tag = "users",
    params(("id" = Uuid, Path, description = "Session ID")),
    responses(
        (status = 204, description = "Session revoked")
    )
)]
pub async fn revoke_my_session(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    state
        .user_service
        .revoke_user_session(auth.user.id, id)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    post,
    path = "/api/v1/public/auth/mfa/setup",
    operation_id = "setup_mfa",
    tag = "users",
    responses(
        (status = 200, description = "MFA TOTP secret and otpauth URI", body = MfaSetupResponse)
    )
)]
pub async fn setup_mfa(
    auth: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<MfaSetupResponse>> {
    Ok(Json(state.user_service.setup_mfa(auth.user.id).await?))
}

#[utoipa::path(
    post,
    path = "/api/v1/public/auth/mfa/verify",
    operation_id = "verify_mfa_setup",
    tag = "users",
    request_body = MfaCodeRequest,
    responses(
        (status = 200, description = "MFA enabled for current user", body = User)
    )
)]
pub async fn verify_mfa_setup(
    auth: AuthUser,
    State(state): State<AppState>,
    Json(req): Json<MfaCodeRequest>,
) -> Result<Json<User>> {
    Ok(Json(
        state
            .user_service
            .verify_and_enable_mfa(auth.user.id, &req.code)
            .await?,
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/public/auth/mfa/disable",
    operation_id = "disable_mfa",
    tag = "users",
    request_body = MfaCodeRequest,
    responses(
        (status = 200, description = "MFA disabled for current user", body = User)
    )
)]
pub async fn disable_mfa(
    auth: AuthUser,
    State(state): State<AppState>,
    Json(req): Json<MfaCodeRequest>,
) -> Result<Json<User>> {
    Ok(Json(
        state
            .user_service
            .disable_mfa(auth.user.id, &req.code)
            .await?,
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/public/auth/mfa/challenge",
    operation_id = "verify_mfa_challenge",
    tag = "users",
    request_body = MfaChallengeRequest,
    responses(
        (status = 200, description = "MFA challenge verified, session issued", body = LoginResponse),
        (status = 401, description = "Invalid MFA code or challenge token")
    )
)]
pub async fn verify_mfa_challenge(
    State(state): State<AppState>,
    Json(req): Json<MfaChallengeRequest>,
) -> Result<Json<LoginResponse>> {
    Ok(Json(
        state
            .user_service
            .verify_mfa_challenge(req, &state.auth_challenge_secret)
            .await?,
    ))
}

#[derive(Debug, Deserialize, utoipa::ToSchema, utoipa::IntoParams)]
#[into_params(parameter_in = Query)]
pub struct GoogleOAuthUrlQuery {
    pub redirect_uri: Option<String>,
}

#[utoipa::path(
    get,
    path = "/api/v1/public/auth/oauth/google",
    operation_id = "google_oauth_url",
    tag = "users",
    params(GoogleOAuthUrlQuery),
    responses(
        (status = 200, description = "Google OAuth authorization URL", body = GoogleOAuthUrlResponse)
    )
)]
pub async fn google_oauth_url(
    State(state): State<AppState>,
    Query(query): Query<GoogleOAuthUrlQuery>,
) -> Result<Json<GoogleOAuthUrlResponse>> {
    let Some(client_id) = state.google_client_id.as_deref() else {
        return Ok(Json(GoogleOAuthUrlResponse {
            configured: false,
            authorize_url: None,
        }));
    };
    let redirect_uri = query
        .redirect_uri
        .or_else(|| state.google_redirect_uri.clone())
        .unwrap_or_else(|| format!("{}/login", state.public_base_url));
    let oauth_state = totp::sign_ephemeral_token(
        &state.auth_challenge_secret,
        &format!("google:{redirect_uri}"),
        600,
    );
    let mut url = url::Url::parse("https://accounts.google.com/o/oauth2/v2/auth")
        .map_err(|_| AppError::internal("Invalid Google OAuth URL"))?;
    url.query_pairs_mut()
        .append_pair("client_id", client_id)
        .append_pair("redirect_uri", &redirect_uri)
        .append_pair("response_type", "code")
        .append_pair("scope", "openid email profile")
        .append_pair("access_type", "offline")
        .append_pair("prompt", "select_account")
        .append_pair("state", &oauth_state);

    Ok(Json(GoogleOAuthUrlResponse {
        configured: true,
        authorize_url: Some(url.to_string()),
    }))
}

#[derive(Debug, Deserialize)]
struct GoogleTokenResponse {
    access_token: String,
}

#[derive(Debug, Deserialize)]
struct GoogleUserInfo {
    email: String,
    given_name: Option<String>,
    family_name: Option<String>,
    name: Option<String>,
    picture: Option<String>,
}

#[utoipa::path(
    post,
    path = "/api/v1/public/auth/oauth/google/callback",
    operation_id = "google_oauth_callback",
    tag = "users",
    request_body = GoogleOAuthCallbackRequest,
    responses(
        (status = 200, description = "Google OAuth login completed", body = LoginResponse),
        (status = 400, description = "OAuth not configured or invalid code")
    )
)]
pub async fn google_oauth_callback(
    State(state): State<AppState>,
    Json(req): Json<GoogleOAuthCallbackRequest>,
) -> Result<Json<LoginResponse>> {
    let client_id = state
        .google_client_id
        .as_deref()
        .ok_or_else(|| AppError::validation("Google OAuth is not configured"))?;
    let client_secret = state
        .google_client_secret
        .as_deref()
        .ok_or_else(|| AppError::validation("Google OAuth secret is not configured"))?;

    if let Some(oauth_state) = req.state.as_deref() {
        let verified = totp::verify_ephemeral_token(&state.auth_challenge_secret, oauth_state)
            .ok_or_else(|| AppError::unauthorized("Invalid or expired OAuth state"))?;
        if !verified.starts_with("google:") {
            return Err(AppError::unauthorized("Invalid OAuth state"));
        }
    }

    let redirect_uri = req
        .redirect_uri
        .or_else(|| state.google_redirect_uri.clone())
        .unwrap_or_else(|| format!("{}/login", state.public_base_url));

    let http = reqwest::Client::new();
    let token_resp: GoogleTokenResponse = http
        .post("https://oauth2.googleapis.com/token")
        .form(&[
            ("code", req.code.as_str()),
            ("client_id", client_id),
            ("client_secret", client_secret),
            ("redirect_uri", redirect_uri.as_str()),
            ("grant_type", "authorization_code"),
        ])
        .send()
        .await
        .map_err(|e| AppError::internal(format!("Google token exchange failed: {e}")))?
        .error_for_status()
        .map_err(|_| AppError::unauthorized("Google authorization code is invalid or expired"))?
        .json()
        .await
        .map_err(|e| AppError::internal(format!("Invalid Google token response: {e}")))?;

    let info: GoogleUserInfo = http
        .get("https://openidconnect.googleapis.com/v1/userinfo")
        .bearer_auth(&token_resp.access_token)
        .send()
        .await
        .map_err(|e| AppError::internal(format!("Google userinfo fetch failed: {e}")))?
        .error_for_status()
        .map_err(|_| AppError::unauthorized("Could not fetch Google user profile"))?
        .json()
        .await
        .map_err(|e| AppError::internal(format!("Invalid Google userinfo response: {e}")))?;

    let first_name = info
        .given_name
        .or_else(|| info.name.as_deref().and_then(|n| n.split_whitespace().next().map(str::to_string)))
        .unwrap_or_else(|| "User".to_string());
    let last_name = info.family_name.unwrap_or_default();

    let resp = state
        .user_service
        .login_or_register_oauth_user(
            &info.email,
            &first_name,
            &last_name,
            info.picture,
            &state.auth_challenge_secret,
            req.device_info,
            req.ip_address,
            req.user_agent,
        )
        .await?;
    Ok(Json(resp))
}
