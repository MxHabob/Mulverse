use axum::extract::{FromRequestParts, Request, State};
use axum::http::request::Parts;
use axum::middleware::Next;
use axum::response::Response;
use subtle::ConstantTimeEq;

use crate::domain::users::User;
use crate::error::AppError;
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
