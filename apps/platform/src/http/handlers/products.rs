use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use uuid::Uuid;

use crate::application::products::{CreateProductRequest, UpdateProductRequest};
use crate::domain::products::Product;
use crate::error::Result;
use crate::http::state::AppState;

#[utoipa::path(
    get,
    path = "/api/v1/admin/products",
    tag = "products",
    responses(
        (status = 200, description = "List registered products", body = Vec<Product>)
    )
)]
pub async fn list_products(State(state): State<AppState>) -> Result<impl IntoResponse> {
    let products = state.product_service.list_products().await?;
    Ok(Json(products))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/products/{id}",
    tag = "products",
    params(
        ("id" = Uuid, Path, description = "Product ID")
    ),
    responses(
        (status = 200, description = "Product details", body = Product),
        (status = 404, description = "Product not found")
    )
)]
pub async fn get_product(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let product = state.product_service.get_product(id).await?;
    Ok(Json(product))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/products",
    tag = "products",
    request_body = CreateProductRequest,
    responses(
        (status = 201, description = "Product created", body = Product),
        (status = 409, description = "Product slug already exists")
    )
)]
pub async fn create_product(
    State(state): State<AppState>,
    Json(req): Json<CreateProductRequest>,
) -> Result<impl IntoResponse> {
    let product = state.product_service.create_product(req).await?;
    Ok((StatusCode::CREATED, Json(product)))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/products/{id}",
    tag = "products",
    params(
        ("id" = Uuid, Path, description = "Product ID")
    ),
    request_body = UpdateProductRequest,
    responses(
        (status = 200, description = "Product updated", body = Product),
        (status = 404, description = "Product not found")
    )
)]
pub async fn update_product(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateProductRequest>,
) -> Result<impl IntoResponse> {
    let product = state.product_service.update_product(id, req).await?;
    Ok(Json(product))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/products/{id}",
    tag = "products",
    params(
        ("id" = Uuid, Path, description = "Product ID")
    ),
    responses(
        (status = 204, description = "Product deleted"),
        (status = 404, description = "Product not found"),
        (status = 409, description = "Product is referenced by related records")
    )
)]
pub async fn delete_product(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    state.product_service.delete_product(id).await?;
    Ok(StatusCode::NO_CONTENT)
}
