use axum::body::Body;
use chrono::Utc;
use futures_util::StreamExt;
use hmac::{Hmac, Mac};
use sha2::{Digest, Sha256};

use crate::config::R2Config;
use crate::error::{AppError, Result};
use crate::infrastructure::storage::{
    MAX_ARTIFACT_SIZE_BYTES, PresignedUpload, SavedArtifact, StorageService,
};

type HmacSha256 = Hmac<Sha256>;

const R2_REGION: &str = "auto";
const R2_SERVICE: &str = "s3";

pub struct R2StorageService {
    config: R2Config,
    client: reqwest::Client,
}

impl R2StorageService {
    pub fn new(config: R2Config) -> Result<Self> {
        let client = reqwest::Client::builder()
            .build()
            .map_err(|e| AppError::internal(format!("Failed to initialize R2 HTTP client: {e}")))?;
        Ok(Self { config, client })
    }

    fn normalize_key(key: &str) -> Result<String> {
        let clean = key.trim().trim_start_matches('/');
        if clean.is_empty() || clean.contains("..") {
            return Err(AppError::validation("Invalid R2 object key"));
        }
        Ok(clean.to_owned())
    }

    fn host_header(&self) -> Result<String> {
        let url = url::Url::parse(&self.config.endpoint_url())
            .map_err(|e| AppError::internal(format!("Invalid R2 endpoint URL: {e}")))?;
        let host = url
            .host_str()
            .ok_or_else(|| AppError::internal("Missing host in R2 endpoint URL"))?;
        Ok(match url.port() {
            Some(port) => format!("{host}:{port}"),
            None => host.to_owned(),
        })
    }

    fn signing_key(&self, date_stamp: &str) -> Result<Vec<u8>> {
        let secret = format!("AWS4{}", self.config.secret_access_key);
        let k_date = hmac_sha256(secret.as_bytes(), date_stamp.as_bytes())?;
        let k_region = hmac_sha256(&k_date, R2_REGION.as_bytes())?;
        let k_service = hmac_sha256(&k_region, R2_SERVICE.as_bytes())?;
        hmac_sha256(&k_service, b"aws4_request")
    }

    fn sign_request(
        &self,
        method: &str,
        object_key: &str,
        payload_hash: &str,
        content_type: Option<&str>,
    ) -> Result<(String, reqwest::header::HeaderMap)> {
        let now = Utc::now();
        let amz_date = now.format("%Y%m%dT%H%M%SZ").to_string();
        let date_stamp = now.format("%Y%m%d").to_string();
        let host = self.host_header()?;
        let canonical_uri = format!("/{}/{}", self.config.bucket, encode_path(object_key));

        let mut canonical_headers =
            format!("host:{host}\nx-amz-content-sha256:{payload_hash}\nx-amz-date:{amz_date}\n");
        let mut signed_headers = "host;x-amz-content-sha256;x-amz-date".to_owned();
        if let Some(ct) = content_type {
            canonical_headers = format!(
                "content-type:{ct}\nhost:{host}\nx-amz-content-sha256:{payload_hash}\nx-amz-date:{amz_date}\n"
            );
            signed_headers = format!("content-type;{signed_headers}");
        }

        let canonical_request = format!(
            "{method}\n{canonical_uri}\n\n{canonical_headers}\n{signed_headers}\n{payload_hash}"
        );
        let scope = format!("{date_stamp}/{R2_REGION}/{R2_SERVICE}/aws4_request");
        let string_to_sign = format!(
            "AWS4-HMAC-SHA256\n{amz_date}\n{scope}\n{}",
            hex::encode(Sha256::digest(canonical_request.as_bytes()))
        );

        let key = self.signing_key(&date_stamp)?;
        let signature = hex::encode(hmac_sha256(&key, string_to_sign.as_bytes())?);
        let authorization = format!(
            "AWS4-HMAC-SHA256 Credential={}/{scope}, SignedHeaders={signed_headers}, Signature={signature}",
            self.config.access_key_id
        );

        let mut headers = reqwest::header::HeaderMap::new();
        headers.insert(
            reqwest::header::HOST,
            host.parse()
                .map_err(|_| AppError::internal("Invalid host header"))?,
        );
        headers.insert(
            "x-amz-date",
            amz_date
                .parse()
                .map_err(|_| AppError::internal("Invalid x-amz-date"))?,
        );
        headers.insert(
            "x-amz-content-sha256",
            payload_hash
                .parse()
                .map_err(|_| AppError::internal("Invalid payload hash"))?,
        );
        headers.insert(
            reqwest::header::AUTHORIZATION,
            authorization
                .parse()
                .map_err(|_| AppError::internal("Invalid auth header"))?,
        );
        if let Some(ct) = content_type {
            headers.insert(
                reqwest::header::CONTENT_TYPE,
                ct.parse()
                    .map_err(|_| AppError::validation("Invalid content type"))?,
            );
        }

        let url = format!("{}{canonical_uri}", self.config.endpoint_url());
        Ok((url, headers))
    }

    pub fn presign_url(&self, method: &str, object_key: &str, expires_secs: u64) -> Result<String> {
        let clean_key = Self::normalize_key(object_key)?;
        let expires = expires_secs.clamp(60, 7 * 24 * 3600);
        let now = Utc::now();
        let amz_date = now.format("%Y%m%dT%H%M%SZ").to_string();
        let date_stamp = now.format("%Y%m%d").to_string();
        let host = self.host_header()?;
        let canonical_uri = format!("/{}/{}", self.config.bucket, encode_path(&clean_key));
        let scope = format!("{date_stamp}/{R2_REGION}/{R2_SERVICE}/aws4_request");
        let credential = format!("{}/{scope}", self.config.access_key_id);

        let canonical_query = [
            ("X-Amz-Algorithm", "AWS4-HMAC-SHA256".to_owned()),
            ("X-Amz-Credential", encode_component(&credential)),
            ("X-Amz-Date", amz_date.clone()),
            ("X-Amz-Expires", expires.to_string()),
            ("X-Amz-SignedHeaders", "host".to_owned()),
        ]
        .into_iter()
        .map(|(k, v)| format!("{k}={v}"))
        .collect::<Vec<_>>()
        .join("&");

        let canonical_request = format!(
            "{method}\n{canonical_uri}\n{canonical_query}\nhost:{host}\n\nhost\nUNSIGNED-PAYLOAD"
        );
        let string_to_sign = format!(
            "AWS4-HMAC-SHA256\n{amz_date}\n{scope}\n{}",
            hex::encode(Sha256::digest(canonical_request.as_bytes()))
        );
        let key = self.signing_key(&date_stamp)?;
        let signature = hex::encode(hmac_sha256(&key, string_to_sign.as_bytes())?);

        Ok(format!(
            "{}{canonical_uri}?{canonical_query}&X-Amz-Signature={signature}",
            self.config.endpoint_url()
        ))
    }
}

#[async_trait::async_trait]
impl StorageService for R2StorageService {
    async fn save_artifact(
        &self,
        object_key: &str,
        expected_checksum: Option<&str>,
        body: Body,
    ) -> Result<SavedArtifact> {
        let clean_key = Self::normalize_key(object_key)?;
        let mut stream = body.into_data_stream();
        let mut bytes = Vec::new();
        let mut hasher = Sha256::new();

        while let Some(chunk) = stream.next().await {
            let chunk =
                chunk.map_err(|e| AppError::internal(format!("R2 upload stream failed: {e}")))?;
            if bytes.len() + chunk.len() > MAX_ARTIFACT_SIZE_BYTES as usize {
                return Err(AppError::validation("Artifact exceeds upload limit"));
            }
            hasher.update(&chunk);
            bytes.extend_from_slice(&chunk);
        }

        let checksum_sha256 = hex::encode(hasher.finalize());
        if let Some(expected) = expected_checksum {
            if !expected.eq_ignore_ascii_case(&checksum_sha256) {
                return Err(AppError::validation(format!(
                    "Artifact checksum mismatch: expected {expected}, got {checksum_sha256}"
                )));
            }
        }

        let (url, headers) = self.sign_request(
            "PUT",
            &clean_key,
            &checksum_sha256,
            Some("application/octet-stream"),
        )?;

        let file_size_bytes = bytes.len() as u64;
        let response = self
            .client
            .put(&url)
            .headers(headers)
            .body(bytes)
            .send()
            .await
            .map_err(|e| AppError::internal(format!("R2 PUT request failed: {e}")))?;

        if !response.status().is_success() {
            let status = response.status();
            let text = response.text().await.unwrap_or_default();
            return Err(AppError::internal(format!(
                "R2 PUT returned {status}: {text}"
            )));
        }

        Ok(SavedArtifact {
            storage_path: clean_key,
            file_size_bytes,
            checksum_sha256,
            is_new_object: true,
        })
    }

    async fn open_artifact(&self, _storage_path: &str) -> Result<tokio::fs::File> {
        Err(AppError::validation(
            "R2 objects are served via public_url or presigned download URLs",
        ))
    }

    async fn delete_artifact(&self, storage_path: &str) -> Result<()> {
        let clean_key = Self::normalize_key(storage_path)?;
        let empty_hash = hex::encode(Sha256::digest(b""));
        let (url, headers) = self.sign_request("DELETE", &clean_key, &empty_hash, None)?;
        let response = self
            .client
            .delete(&url)
            .headers(headers)
            .send()
            .await
            .map_err(|e| AppError::internal(format!("R2 DELETE request failed: {e}")))?;

        if !response.status().is_success() && response.status() != reqwest::StatusCode::NOT_FOUND {
            let status = response.status();
            return Err(AppError::internal(format!("R2 DELETE returned {status}")));
        }
        Ok(())
    }

    async fn discard_uncommitted_upload(&self, storage_path: &str) -> Result<()> {
        let _ = self.delete_artifact(storage_path).await;
        Ok(())
    }

    fn public_url(&self, storage_path: &str) -> Result<Option<String>> {
        let clean_key = Self::normalize_key(storage_path)?;
        if let Some(ref base) = self.config.public_base_url {
            return Ok(Some(format!("{base}/{clean_key}")));
        }
        Ok(Some(self.presign_url("GET", &clean_key, 3600)?))
    }

    async fn presign_upload(
        &self,
        object_key: &str,
        _content_type: &str,
        expires_secs: u64,
    ) -> Result<PresignedUpload> {
        let clean_key = Self::normalize_key(object_key)?;
        let upload_url = self.presign_url("PUT", &clean_key, expires_secs)?;
        let public_url = self.public_url(&clean_key)?;
        Ok(PresignedUpload {
            upload_url,
            object_key: clean_key,
            public_url,
            method: "PUT".to_owned(),
            expires_in_secs: expires_secs.clamp(60, 7 * 24 * 3600),
            backend: self.backend_name().to_owned(),
        })
    }

    async fn presign_download(
        &self,
        object_key: &str,
        expires_secs: u64,
    ) -> Result<Option<String>> {
        let clean_key = Self::normalize_key(object_key)?;
        Ok(Some(self.presign_url("GET", &clean_key, expires_secs)?))
    }

    fn backend_name(&self) -> &'static str {
        "cloudflare-r2"
    }
}

fn hmac_sha256(key: &[u8], data: &[u8]) -> Result<Vec<u8>> {
    let mut mac = HmacSha256::new_from_slice(key)
        .map_err(|e| AppError::internal(format!("HMAC error: {e}")))?;
    mac.update(data);
    Ok(mac.finalize().into_bytes().to_vec())
}

fn encode_component(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for b in input.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(b as char);
            }
            _ => {
                out.push('%');
                out.push_str(&format!("{b:02X}"));
            }
        }
    }
    out
}

fn encode_path(path: &str) -> String {
    path.split('/')
        .map(encode_component)
        .collect::<Vec<_>>()
        .join("/")
}
