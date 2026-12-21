use serde::{Deserialize, Serialize};
use tracing::warn;

use crate::error::{AppError, Result};

const CLOUDFLARE_API_BASE: &str = "https://api.cloudflare.com/client/v4";

#[derive(Clone)]
pub struct CloudflareDnsClient {
    http: reqwest::Client,
    api_token: String,
    zone_id: String,
    base_domain: String,
}

#[derive(Debug, Deserialize)]
struct CloudflareListResponse {
    success: bool,
    #[serde(default)]
    result: Vec<CloudflareDnsRecord>,
    #[serde(default)]
    errors: Vec<CloudflareApiError>,
}

#[derive(Debug, Deserialize)]
struct CloudflareSingleResponse {
    success: bool,
    #[serde(default)]
    errors: Vec<CloudflareApiError>,
}

#[derive(Debug, Deserialize)]
struct CloudflareDnsRecord {
    id: String,
    name: String,
    #[serde(rename = "type")]
    record_type: String,
    content: String,
}

#[derive(Debug, Deserialize)]
struct CloudflareApiError {
    code: Option<i64>,
    message: String,
}

#[derive(Debug, Serialize)]
struct UpsertDnsRecordBody<'a> {
    #[serde(rename = "type")]
    record_type: &'a str,
    name: &'a str,
    content: &'a str,
    ttl: u32,
    proxied: bool,
}

impl CloudflareDnsClient {
    pub fn from_optional(
        api_token: Option<String>,
        zone_id: Option<String>,
        base_domain: Option<String>,
    ) -> Option<Self> {
        let api_token = api_token?.trim().to_string();
        let zone_id = zone_id?.trim().to_string();
        let base_domain = base_domain?
            .trim()
            .trim_start_matches("*.")
            .trim_matches('.')
            .to_ascii_lowercase();
        if api_token.is_empty() || zone_id.is_empty() || base_domain.is_empty() {
            return None;
        }
        let http = reqwest::Client::builder()
            .timeout(std::time::Duration::from_secs(15))
            .build()
            .ok()?;
        Some(Self {
            http,
            api_token,
            zone_id,
            base_domain,
        })
    }

    pub fn base_domain(&self) -> &str {
        &self.base_domain
    }

    fn format_cf_errors(errors: &[CloudflareApiError]) -> String {
        if errors.is_empty() {
            return "Unknown Cloudflare API error".to_string();
        }
        errors
            .iter()
            .map(|e| match e.code {
                Some(code) => format!("[{code}] {}", e.message),
                None => e.message.clone(),
            })
            .collect::<Vec<_>>()
            .join("; ")
    }

    async fn find_records(
        &self,
        record_type: &str,
        name: &str,
    ) -> Result<Vec<CloudflareDnsRecord>> {
        let url = format!("{CLOUDFLARE_API_BASE}/zones/{}/dns_records", self.zone_id);
        let resp = self
            .http
            .get(&url)
            .bearer_auth(&self.api_token)
            .query(&[("type", record_type), ("name", name)])
            .send()
            .await
            .map_err(|e| AppError::internal(format!("Cloudflare DNS lookup failed: {e}")))?;

        let status = resp.status();
        let body: CloudflareListResponse = resp.json().await.map_err(|e| {
            AppError::internal(format!("Invalid Cloudflare DNS response ({status}): {e}"))
        })?;
        if !status.is_success() || !body.success {
            return Err(AppError::internal(format!(
                "Cloudflare DNS lookup error ({status}): {}",
                Self::format_cf_errors(&body.errors)
            )));
        }
        Ok(body.result)
    }

    pub async fn upsert_a_record(&self, fqdn: &str, ipv4: &str) -> Result<()> {
        let existing = self.find_records("A", fqdn).await?;
        let payload = UpsertDnsRecordBody {
            record_type: "A",
            name: fqdn,
            content: ipv4,
            ttl: 120,
            proxied: false,
        };

        if let Some(record) = existing.first() {
            if record.content == ipv4 {
                return Ok(());
            }
            let url = format!(
                "{CLOUDFLARE_API_BASE}/zones/{}/dns_records/{}",
                self.zone_id, record.id
            );
            let resp = self
                .http
                .put(&url)
                .bearer_auth(&self.api_token)
                .json(&payload)
                .send()
                .await
                .map_err(|e| AppError::internal(format!("Cloudflare DNS update failed: {e}")))?;
            let status = resp.status();
            let body: CloudflareSingleResponse = resp.json().await.map_err(|e| {
                AppError::internal(format!(
                    "Invalid Cloudflare update response ({status}): {e}"
                ))
            })?;
            if !status.is_success() || !body.success {
                return Err(AppError::internal(format!(
                    "Cloudflare DNS update error ({status}): {}",
                    Self::format_cf_errors(&body.errors)
                )));
            }
            return Ok(());
        }

        let url = format!("{CLOUDFLARE_API_BASE}/zones/{}/dns_records", self.zone_id);
        let resp = self
            .http
            .post(&url)
            .bearer_auth(&self.api_token)
            .json(&payload)
            .send()
            .await
            .map_err(|e| AppError::internal(format!("Cloudflare DNS create failed: {e}")))?;
        let status = resp.status();
        let body: CloudflareSingleResponse = resp.json().await.map_err(|e| {
            AppError::internal(format!(
                "Invalid Cloudflare create response ({status}): {e}"
            ))
        })?;
        if !status.is_success() || !body.success {
            return Err(AppError::internal(format!(
                "Cloudflare DNS create error ({status}): {}",
                Self::format_cf_errors(&body.errors)
            )));
        }
        Ok(())
    }

    pub async fn upsert_txt_record(&self, challenge_fqdn: &str, txt_value: &str) -> Result<()> {
        let existing = self.find_records("TXT", challenge_fqdn).await?;
        let payload = UpsertDnsRecordBody {
            record_type: "TXT",
            name: challenge_fqdn,
            content: txt_value,
            ttl: 60,
            proxied: false,
        };

        if let Some(record) = existing.first() {
            let url = format!(
                "{CLOUDFLARE_API_BASE}/zones/{}/dns_records/{}",
                self.zone_id, record.id
            );
            let resp = self
                .http
                .put(&url)
                .bearer_auth(&self.api_token)
                .json(&payload)
                .send()
                .await
                .map_err(|e| AppError::internal(format!("Cloudflare TXT update failed: {e}")))?;
            let status = resp.status();
            let body: CloudflareSingleResponse = resp.json().await.map_err(|e| {
                AppError::internal(format!("Invalid Cloudflare TXT response ({status}): {e}"))
            })?;
            if !status.is_success() || !body.success {
                return Err(AppError::internal(format!(
                    "Cloudflare TXT update error ({status}): {}",
                    Self::format_cf_errors(&body.errors)
                )));
            }
            return Ok(());
        }

        let url = format!("{CLOUDFLARE_API_BASE}/zones/{}/dns_records", self.zone_id);
        let resp = self
            .http
            .post(&url)
            .bearer_auth(&self.api_token)
            .json(&payload)
            .send()
            .await
            .map_err(|e| AppError::internal(format!("Cloudflare TXT create failed: {e}")))?;
        let status = resp.status();
        let body: CloudflareSingleResponse = resp.json().await.map_err(|e| {
            AppError::internal(format!(
                "Invalid Cloudflare TXT create response ({status}): {e}"
            ))
        })?;
        if !status.is_success() || !body.success {
            return Err(AppError::internal(format!(
                "Cloudflare TXT create error ({status}): {}",
                Self::format_cf_errors(&body.errors)
            )));
        }
        Ok(())
    }

    pub async fn delete_txt_records(&self, challenge_fqdn: &str) -> Result<()> {
        let existing = self.find_records("TXT", challenge_fqdn).await?;
        for record in existing {
            if record.record_type != "TXT" || record.name != challenge_fqdn {
                continue;
            }
            let url = format!(
                "{CLOUDFLARE_API_BASE}/zones/{}/dns_records/{}",
                self.zone_id, record.id
            );
            let resp = self
                .http
                .delete(&url)
                .bearer_auth(&self.api_token)
                .send()
                .await;
            if let Err(err) = resp {
                warn!("Failed to delete Cloudflare TXT record {challenge_fqdn}: {err}");
            }
        }
        Ok(())
    }
}
