use std::io::{self, IsTerminal, Read, Write};
use std::process::Command;
use std::sync::Arc;

use sea_orm::{ColumnTrait, EntityTrait, QueryFilter};
use uuid::Uuid;

use mulverse_platform::application::commerce::{
    CommerceService, CreateSupplierAccountInput, RotateSupplierSecretInput,
};
use mulverse_platform::application::commerce_sync::SupplierSyncService;
use mulverse_platform::config::AppConfig;
use mulverse_platform::domain::commerce::{
    CommerceRepository, OfferClassification, SupplierKind, SupplierSecretPlaintext,
    SyncOutcomeStatus,
};
use mulverse_platform::infrastructure::database::{
    self, audit_repo::PgAuditRepository, commerce_repo::PgCommerceRepository, entities,
};
use mulverse_platform::infrastructure::security::SupplierSecretVault;

struct EchoGuard {
    active: bool,
}

impl Drop for EchoGuard {
    fn drop(&mut self) {
        if self.active {
            let _ = Command::new("stty").arg("echo").status();
        }
    }
}

#[tokio::main]
async fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.is_empty() || matches!(args[0].as_str(), "-h" | "--help" | "help") {
        print_usage();
        return;
    }

    if args[0] == "suppliers" {
        print_suppliers();
        return;
    }

    if args
        .iter()
        .any(|a| a == "--api-key" || a.starts_with("--api-key="))
    {
        eprintln!(
            "SECURITY ERROR: Passing raw keys with --api-key on argv is blocked to protect shell history and process listings.\n\
             Use --api-key-env <ENV_VAR>, --api-key-stdin, or interactive terminal prompting instead."
        );
        std::process::exit(2);
    }

    if let Err(err) = run_cli(&args).await {
        eprintln!("Error: {err}");
        std::process::exit(1);
    }
}

async fn run_cli(args: &[String]) -> Result<(), Box<dyn std::error::Error>> {
    let config = AppConfig::from_env_or_local_dotenv();
    let vault = Arc::new(SupplierSecretVault::from_config(&config)?);
    if !vault.is_configured() {
        return Err(
            "MULVERSE_COMMERCE_ENCRYPTION_KEY is not set in environment or apps/platform/.env. Generate one locally with `openssl rand -base64 32`."
                .into(),
        );
    }

    let db = database::init_pool(&config.database_url).await?;
    database::migrations::run(&db).await?;

    let commerce_repo = Arc::new(PgCommerceRepository::new(db.clone()));
    let audit_repo = Arc::new(PgAuditRepository::new(db.clone()));
    let commerce_svc =
        CommerceService::new(commerce_repo.clone(), audit_repo.clone(), vault.clone());
    let sync_svc = SupplierSyncService::new(
        commerce_repo.clone(),
        audit_repo,
        vault,
        config.commerce_allow_loopback_suppliers,
    );

    let actor_id = resolve_cli_actor_id(&db).await;

    match args.first().map(String::as_str) {
        Some("connect") => {
            cmd_connect(&commerce_svc, &sync_svc, commerce_repo.as_ref(), actor_id).await?
        }
        Some("summary") | Some("status") => {
            cmd_summary(&commerce_svc, commerce_repo.as_ref()).await?
        }
        Some("account") => {
            let sub = args.get(1).map(String::as_str).unwrap_or("");
            let rest = &args[2.min(args.len())..];
            match sub {
                "add" => cmd_account_add(&commerce_svc, actor_id, rest).await?,
                "list" => cmd_account_list(&commerce_svc).await?,
                "rotate" => cmd_account_rotate(&commerce_svc, actor_id, rest).await?,
                "revoke" => cmd_account_revoke(&commerce_svc, actor_id, rest).await?,
                _ => {
                    print_usage();
                    return Err(format!("Unknown account subcommand '{sub}'").into());
                }
            }
        }
        Some("sync") => cmd_sync(&sync_svc, commerce_repo.as_ref(), actor_id, &args[1..]).await?,
        Some("offers") => cmd_offers(commerce_repo.as_ref(), &args[1..]).await?,
        Some("changes") => cmd_changes(commerce_repo.as_ref(), &args[1..]).await?,
        Some("admin-password") => cmd_set_admin_password(&db, &args[1..]).await?,
        Some(other) => {
            print_usage();
            return Err(format!("Unknown command '{other}'").into());
        }
        None => print_usage(),
    }

    db.close().await?;
    Ok(())
}

async fn cmd_account_add(
    svc: &CommerceService,
    actor_id: Uuid,
    args: &[String],
) -> Result<(), Box<dyn std::error::Error>> {
    let supplier_raw = require_flag(args, "--supplier")?;
    let supplier_kind = SupplierKind::from_str(&supplier_raw)
        .ok_or_else(|| format!("Unsupported supplier kind '{supplier_raw}' (run `commerce_cli suppliers` to list options)"))?;
    let label = require_flag(args, "--label")?;
    let base_url = optional_flag(args, "--base-url");
    let default_currency = optional_flag(args, "--currency");
    let sync_interval_secs = optional_flag(args, "--interval")
        .map(|v| v.parse::<i32>())
        .transpose()?;
    let timeout_ms = optional_flag(args, "--timeout-ms")
        .map(|v| v.parse::<i32>())
        .transpose()?;
    let enabled = !has_flag(args, "--disabled");

    let secret = read_secret_safely(
        args,
        &format!(
            "Enter API key for {} ({label}): ",
            supplier_kind.display_name()
        ),
    )?;

    let summary = svc
        .create_supplier_account(
            actor_id,
            CreateSupplierAccountInput {
                supplier_kind,
                account_label: label,
                base_url,
                default_currency,
                sync_interval_secs,
                timeout_ms,
                enabled: Some(enabled),
                api_key: Some(secret.expose().to_owned()),
            },
        )
        .await?;

    println!(
        "Created supplier account securely in vault:\n  id:       {}\n  supplier: {}\n  label:    {}\n  base_url: {}\n  key_hint: {}\n  enabled:  {}",
        summary.id,
        summary.supplier_kind.as_str(),
        summary.account_label,
        summary.base_url,
        summary.api_key_hint.as_deref().unwrap_or("none"),
        summary.enabled
    );
    Ok(())
}

async fn cmd_account_list(svc: &CommerceService) -> Result<(), Box<dyn std::error::Error>> {
    let accounts = svc.list_supplier_accounts().await?;
    if accounts.is_empty() {
        println!("No supplier accounts configured yet.");
        return Ok(());
    }
    println!(
        "{:<36}  {:<16}  {:<22}  {:<12}  {:<12}  {:<14}  {}",
        "ID", "SUPPLIER", "LABEL", "STATUS", "HINT", "BALANCE", "LAST_SYNC"
    );
    for a in accounts {
        let bal = match (&a.wallet_balance, &a.wallet_currency) {
            (Some(v), Some(c)) => format!("{v} {c}"),
            (Some(v), None) => v.clone(),
            _ => "-".to_owned(),
        };
        let last = a
            .last_success_at
            .map(|dt| dt.format("%Y-%m-%d %H:%M:%S").to_string())
            .unwrap_or_else(|| "never".to_owned());
        println!(
            "{:<36}  {:<16}  {:<22}  {:<12}  {:<12}  {:<14}  {}",
            a.id,
            a.supplier_kind.as_str(),
            truncate(&a.account_label, 22),
            a.connection_status.as_str(),
            a.api_key_hint.as_deref().unwrap_or("none"),
            bal,
            last
        );
        if let Some(err) = a.last_error {
            println!("    last_error: {err}");
        }
    }
    Ok(())
}

async fn cmd_account_rotate(
    svc: &CommerceService,
    actor_id: Uuid,
    args: &[String],
) -> Result<(), Box<dyn std::error::Error>> {
    let id = Uuid::parse_str(&require_flag(args, "--id")?)?;
    let secret = read_secret_safely(args, "Enter replacement API key: ")?;
    let enable = if has_flag(args, "--keep-disabled") {
        None
    } else {
        Some(true)
    };
    let summary = svc
        .rotate_supplier_secret(
            actor_id,
            id,
            RotateSupplierSecretInput {
                api_key: secret.expose().to_owned(),
                enable,
            },
        )
        .await?;
    println!(
        "Rotated secret cleanly for {} ({}) -> hint={} version={} enabled={}",
        summary.id,
        summary.account_label,
        summary.api_key_hint.as_deref().unwrap_or("none"),
        summary.encryption_key_version,
        summary.enabled
    );
    Ok(())
}

async fn cmd_account_revoke(
    svc: &CommerceService,
    actor_id: Uuid,
    args: &[String],
) -> Result<(), Box<dyn std::error::Error>> {
    let id = Uuid::parse_str(&require_flag(args, "--id")?)?;
    let summary = svc.revoke_supplier_secret(actor_id, id).await?;
    println!(
        "Revoked key & disabled account {} ({})",
        summary.id, summary.account_label
    );
    Ok(())
}

async fn cmd_sync(
    sync_svc: &SupplierSyncService,
    repo: &dyn CommerceRepository,
    actor_id: Uuid,
    args: &[String],
) -> Result<(), Box<dyn std::error::Error>> {
    let force = has_flag(args, "--force");
    let results = if has_flag(args, "--all") {
        sync_svc.sync_all_enabled(Some(actor_id), force).await?
    } else {
        let id = Uuid::parse_str(&require_flag(args, "--id")?)?;
        vec![sync_svc.sync_account(Some(actor_id), id, force).await?]
    };

    for res in results {
        print_sync_result(repo, &res).await?;
    }
    Ok(())
}

async fn print_sync_result(
    repo: &dyn CommerceRepository,
    res: &mulverse_platform::domain::commerce::SyncAccountResult,
) -> Result<(), Box<dyn std::error::Error>> {
    println!(
        "[{}] {} ({}) -> status={:?} conn={} latency={}ms pages={} count={} balance={} {}",
        res.account_id,
        res.supplier_kind.as_str(),
        res.account_label,
        res.status,
        res.connection_status.as_str(),
        res.latency_ms
            .map(|v| v.to_string())
            .unwrap_or_else(|| "-".into()),
        res.pages_fetched,
        res.product_count
            .map(|v| v.to_string())
            .unwrap_or_else(|| "-".into()),
        res.wallet_balance.as_deref().unwrap_or("-"),
        res.wallet_currency.as_deref().unwrap_or("")
    );
    if let Some(ref diff) = res.diff {
        println!(
            "    diff: total={} avail={} excluded={} +{} priceΔ={} availΔ={} removed={} restored={}",
            diff.offers_total,
            diff.offers_available,
            diff.offers_excluded,
            diff.created_count,
            diff.price_changed_count,
            diff.availability_changed_count,
            diff.removed_count,
            diff.restored_count
        );
    }
    if let Some(until) = res.rate_limit_until {
        println!("    rate_limit_until: {until}");
    }
    if let Some(ref err) = res.error {
        println!("    error: {err}");
    }
    if matches!(
        res.status,
        SyncOutcomeStatus::SyncedUpdated | SyncOutcomeStatus::SyncedDegradedBalance
    ) {
        let offers = repo.list_offers_by_account(res.account_id).await?;
        let api_proxy_cnt = offers
            .iter()
            .filter(|o| o.product_classification == OfferClassification::ApiProxyService)
            .count();
        let official_credit_cnt = offers
            .iter()
            .filter(|o| o.product_classification == OfferClassification::OfficialCredit)
            .count();
        println!(
            "    classification: api_proxy_service={} official_credit={} total_stored={}",
            api_proxy_cnt,
            official_credit_cnt,
            offers.len()
        );
        for sample in offers.iter().filter(|o| !o.is_excluded).take(5) {
            let stock = match (sample.stock_kind.as_str(), sample.stock_quantity) {
                ("finite", Some(q)) => format!("{q}"),
                (other, _) => other.to_owned(),
            };
            let warranty = sample
                .warranty_days
                .map(|d| format!("{d}d"))
                .or(sample.warranty_summary.clone())
                .unwrap_or_else(|| "-".to_owned());
            println!(
                "      • [{}] {} | {} {} | stock={} | warranty={}",
                sample.external_product_id,
                truncate(&sample.name, 34),
                sample.wholesale_cost,
                sample.wholesale_currency,
                stock,
                truncate(&warranty, 16)
            );
        }
    }
    Ok(())
}

async fn cmd_connect(
    svc: &CommerceService,
    sync_svc: &SupplierSyncService,
    repo: &dyn CommerceRepository,
    actor_id: Uuid,
) -> Result<(), Box<dyn std::error::Error>> {
    if !io::stdin().is_terminal() {
        return Err(
            "Interactive connect requires a terminal; use `account add --api-key-stdin` for scripts."
                .into(),
        );
    }

    println!("=== Mulverse Supplier Vault & Read-Only Connection Wizard ===");
    let existing = svc.list_supplier_accounts().await?;
    if !existing.is_empty() {
        println!("Currently configured accounts: {}", existing.len());
        for a in &existing {
            println!(
                "  - [{}] {} ({}) | hint={} | conn={}",
                a.id,
                a.supplier_kind.as_str(),
                a.account_label,
                a.api_key_hint.as_deref().unwrap_or("none"),
                a.connection_status.as_str()
            );
        }
        println!();
    }

    let kinds = SupplierKind::all();
    loop {
        println!("Select a supplier (start with 1 supplier first to verify):");
        for (idx, kind) in kinds.iter().enumerate() {
            println!(
                "  {:>2}) {:<20} ({})",
                idx + 1,
                kind.display_name(),
                kind.default_base_url()
            );
        }
        println!("   0) Finish and exit");

        let choice_raw = match prompt_line("Choice [0-10]: ") {
            Ok(v) => v,
            Err(_) => {
                println!("\nInput closed (EOF).");
                break;
            }
        };
        if choice_raw.is_empty() {
            println!("Please enter a number 1-10 (or 0 to exit).\n");
            continue;
        }
        if choice_raw == "0" || choice_raw.eq_ignore_ascii_case("q") {
            break;
        }
        let Ok(choice_idx) = choice_raw.parse::<usize>() else {
            println!("Invalid choice.\n");
            continue;
        };
        let Some(kind) = choice_idx
            .checked_sub(1)
            .and_then(|i| kinds.get(i))
            .copied()
        else {
            println!("Out of range.\n");
            continue;
        };

        let existing_count = svc
            .list_supplier_accounts()
            .await?
            .iter()
            .filter(|a| a.supplier_kind == kind)
            .count();
        let default_label = if existing_count == 0 {
            format!("{} Primary", kind.display_name())
        } else {
            format!("{} Account #{}", kind.display_name(), existing_count + 1)
        };
        let label_in = prompt_line(&format!("Account label [{default_label}]: "))?;
        let account_label = if label_in.is_empty() {
            default_label
        } else {
            label_in
        };

        let default_currency = match kind {
            SupplierKind::NoBlok => "RUB",
            SupplierKind::Scoopy => "VND",
            SupplierKind::ProdSeller | SupplierKind::AiToolifyStudio | SupplierKind::DigiKeyHub => {
                "USDT"
            }
            _ => "USD",
        };
        let cur_in = prompt_line(&format!("Default currency [{default_currency}]: "))?;
        let currency = if cur_in.is_empty() {
            default_currency.to_owned()
        } else {
            cur_in
        };

        let mut secret_opt = None;
        for attempt in 1..=3 {
            match read_secret_safely(
                &[],
                &format!(
                    "API Key for {} (input hidden, stored AEAD-encrypted): ",
                    account_label
                ),
            ) {
                Ok(s) => {
                    secret_opt = Some(s);
                    break;
                }
                Err(err) => {
                    let msg = err.to_string();
                    if msg.contains("EOF") {
                        return Err(err);
                    }
                    eprintln!("{} (attempt {attempt}/3)", msg);
                }
            }
        }
        let Some(secret) = secret_opt else {
            println!(
                "Cancelled adding {} due to empty key input.\n",
                account_label
            );
            continue;
        };

        let created = svc
            .create_supplier_account(
                actor_id,
                CreateSupplierAccountInput {
                    supplier_kind: kind,
                    account_label,
                    base_url: None,
                    default_currency: Some(currency),
                    sync_interval_secs: Some(300),
                    timeout_ms: Some(12_000),
                    enabled: Some(true),
                    api_key: Some(secret.expose().to_owned()),
                },
            )
            .await?;
        drop(secret);

        println!(
            "\nSaved encrypted account [{}] (hint={}). Running live read-only sync test...",
            created.id,
            created.api_key_hint.as_deref().unwrap_or("none")
        );

        match sync_svc
            .sync_account(Some(actor_id), created.id, true)
            .await
        {
            Ok(res) => {
                print_sync_result(repo, &res).await?;
                if matches!(
                    res.status,
                    SyncOutcomeStatus::Error | SyncOutcomeStatus::RateLimited
                ) {
                    println!(
                        "Note: Sync failed or rate-limited safely; previous healthy data (if any) was preserved, and other suppliers remain unaffected.\n\
                         To replace the key later: `commerce_cli account rotate --id {}`",
                        created.id
                    );
                }
            }
            Err(err) => {
                println!("Sync invocation error (non-blocking): {err}");
            }
        }

        let again = prompt_line("\nAdd another supplier account now? [y/N]: ").unwrap_or_default();
        if !matches!(again.to_ascii_lowercase().as_str(), "y" | "yes") {
            break;
        }
        println!();
    }

    Ok(())
}

async fn cmd_summary(
    svc: &CommerceService,
    repo: &dyn CommerceRepository,
) -> Result<(), Box<dyn std::error::Error>> {
    let accounts = svc.list_supplier_accounts().await?;
    let all_offers = repo.list_offers(None, true, 50_000).await?;
    let changes = repo.list_offer_changes(None, 200).await?;

    let healthy = accounts
        .iter()
        .filter(|a| a.connection_status.as_str() == "healthy")
        .count();
    let errored = accounts
        .iter()
        .filter(|a| matches!(a.connection_status.as_str(), "error" | "rate_limited"))
        .count();
    let available = all_offers
        .iter()
        .filter(|o| o.is_available && !o.is_excluded)
        .count();
    let excluded = all_offers.iter().filter(|o| o.is_excluded).count();
    let api_proxy = all_offers
        .iter()
        .filter(|o| o.product_classification == OfferClassification::ApiProxyService)
        .count();

    println!(
        "Accounts: {} total ({} healthy, {} error/rate_limited)\n\
         Offers:   {} stored ({} available, {} api_proxy_service, {} auto-excluded)\n\
         Changes:  {} recent recorded events\n",
        accounts.len(),
        healthy,
        errored,
        all_offers.len(),
        available,
        api_proxy,
        excluded,
        changes.len()
    );
    cmd_account_list(svc).await
}

fn prompt_line(prompt: &str) -> Result<String, Box<dyn std::error::Error>> {
    eprint!("{prompt}");
    io::stderr().flush()?;
    let mut line = String::new();
    let bytes = io::stdin().read_line(&mut line)?;
    if bytes == 0 {
        return Err("End of input (EOF) reached".into());
    }
    Ok(line.trim().to_owned())
}

async fn cmd_set_admin_password(
    db: &sea_orm::DatabaseConnection,
    args: &[String],
) -> Result<(), Box<dyn std::error::Error>> {
    use sea_orm::{ActiveModelTrait, ActiveValue::Set};
    let email = optional_flag(args, "--email")
        .unwrap_or_else(|| "admin@mulverse.com".to_owned())
        .trim()
        .to_lowercase();
    let user = entities::users::Entity::find()
        .filter(entities::users::Column::Email.eq(&email))
        .one(db)
        .await?
        .ok_or_else(|| format!("User '{email}' not found"))?;
    let secret = if has_flag(args, "--password-stdin") {
        let mut buf = String::new();
        io::stdin().read_to_string(&mut buf)?;
        let trimmed = buf.trim().to_owned();
        if trimmed.chars().count() < 8 {
            return Err("Admin password must contain at least 8 characters".into());
        }
        SupplierSecretPlaintext::new(trimmed)
    } else {
        let s = read_secret_safely(
            args,
            &format!("Enter new dashboard password for {email} (min 8 chars): "),
        )?;
        if s.expose().chars().count() < 8 {
            return Err("Admin password must contain at least 8 characters".into());
        }
        if io::stdin().is_terminal() && optional_flag(args, "--api-key-env").is_none() {
            let confirm = read_secret_safely(args, "Confirm new dashboard password: ")?;
            if confirm.expose() != s.expose() {
                return Err("Passwords do not match".into());
            }
        }
        s
    };
    let hash = mulverse_platform::application::users::UserService::hash_password(secret.expose())?;
    let mut active: entities::users::ActiveModel = user.into();
    active.password_hash = Set(Some(hash));
    active.updated_at = Set(chrono::Utc::now().to_rfc3339());
    active.update(db).await?;
    println!("Updated dashboard Argon2id password hash for {email}.");
    Ok(())
}

async fn cmd_offers(
    repo: &dyn CommerceRepository,
    args: &[String],
) -> Result<(), Box<dyn std::error::Error>> {
    let account_id = optional_flag(args, "--account-id")
        .map(|s| Uuid::parse_str(&s))
        .transpose()?;
    let include_excluded = has_flag(args, "--include-excluded");
    let limit = optional_flag(args, "--limit")
        .and_then(|s| s.parse::<u64>().ok())
        .unwrap_or(50);

    let offers = repo
        .list_offers(account_id, include_excluded, limit)
        .await?;
    if offers.is_empty() {
        println!("No supplier offers stored yet.");
        return Ok(());
    }
    for o in offers {
        let stock = match (o.stock_kind.as_str(), o.stock_quantity) {
            ("finite", Some(q)) => format!("finite:{q}"),
            (other, _) => other.to_owned(),
        };
        let warranty = o
            .warranty_days
            .map(|d| format!("{d}d"))
            .or(o.warranty_summary.clone())
            .unwrap_or_else(|| "-".to_owned());
        println!(
            "{} | {} | {} {} (per {}) | {} | class={} | mode={} | warranty={} | excl={}",
            o.external_product_id,
            truncate(&o.name, 36),
            o.wholesale_cost,
            o.wholesale_currency,
            o.price_per,
            stock,
            o.product_classification.as_str(),
            o.activation_mode.as_str(),
            truncate(&warranty, 18),
            o.is_excluded
        );
    }
    Ok(())
}

async fn cmd_changes(
    repo: &dyn CommerceRepository,
    args: &[String],
) -> Result<(), Box<dyn std::error::Error>> {
    let account_id = optional_flag(args, "--account-id")
        .map(|s| Uuid::parse_str(&s))
        .transpose()?;
    let limit = optional_flag(args, "--limit")
        .and_then(|s| s.parse::<u64>().ok())
        .unwrap_or(50);

    let changes = repo.list_offer_changes(account_id, limit).await?;
    if changes.is_empty() {
        println!("No price or availability changes recorded yet.");
        return Ok(());
    }
    for ch in changes {
        println!(
            "{} | ext={} | {} | {} -> {} {} | avail: {:?} -> {:?}",
            ch.detected_at.format("%Y-%m-%d %H:%M:%S"),
            ch.external_product_id,
            ch.change_kind.as_str(),
            ch.previous_cost.as_deref().unwrap_or("-"),
            ch.new_cost.as_deref().unwrap_or("-"),
            ch.currency,
            ch.previous_available,
            ch.new_available
        );
    }
    Ok(())
}

async fn resolve_cli_actor_id(db: &sea_orm::DatabaseConnection) -> Uuid {
    entities::users::Entity::find()
        .filter(entities::users::Column::Email.eq("admin@mulverse.com"))
        .one(db)
        .await
        .ok()
        .flatten()
        .and_then(|u| Uuid::parse_str(&u.id).ok())
        .unwrap_or_else(Uuid::nil)
}

fn read_secret_safely(
    args: &[String],
    prompt: &str,
) -> Result<SupplierSecretPlaintext, Box<dyn std::error::Error>> {
    if let Some(var_name) = optional_flag(args, "--api-key-env") {
        let val = std::env::var(&var_name)
            .map_err(|_| format!("Environment variable '{var_name}' is not set"))?;
        let trimmed = val.trim().to_owned();
        if trimmed.is_empty() {
            return Err(format!("Environment variable '{var_name}' is empty").into());
        }
        return Ok(SupplierSecretPlaintext::new(trimmed));
    }

    if has_flag(args, "--api-key-stdin") {
        let mut buf = String::new();
        io::stdin().read_to_string(&mut buf)?;
        let trimmed = buf.trim().to_owned();
        if trimmed.is_empty() {
            return Err("No API key received on stdin".into());
        }
        return Ok(SupplierSecretPlaintext::new(trimmed));
    }

    if !io::stdin().is_terminal() {
        return Err(
            "Non-interactive stdin detected: supply --api-key-env <ENV_VAR> or --api-key-stdin"
                .into(),
        );
    }

    eprint!("{prompt}");
    io::stderr().flush()?;
    let echo_off = Command::new("stty")
        .arg("-echo")
        .status()
        .is_ok_and(|s| s.success());
    let _guard = EchoGuard { active: echo_off };

    let mut line = String::new();
    let bytes = io::stdin().read_line(&mut line)?;
    drop(_guard);
    eprintln!();

    if bytes == 0 {
        return Err("End of input (EOF) reached while waiting for API key".into());
    }
    let trimmed = line.trim().to_owned();
    if trimmed.is_empty() {
        return Err("API key input cannot be empty".into());
    }
    Ok(SupplierSecretPlaintext::new(trimmed))
}

fn require_flag(args: &[String], name: &str) -> Result<String, Box<dyn std::error::Error>> {
    optional_flag(args, name).ok_or_else(|| format!("Missing required flag {name}").into())
}

fn optional_flag(args: &[String], name: &str) -> Option<String> {
    let prefix = format!("{name}=");
    for i in 0..args.len() {
        if args[i] == name {
            return args.get(i + 1).cloned();
        }
        if let Some(rest) = args[i].strip_prefix(&prefix) {
            return Some(rest.to_owned());
        }
    }
    None
}

fn has_flag(args: &[String], name: &str) -> bool {
    args.iter().any(|a| a == name)
}

fn truncate(s: &str, max_chars: usize) -> String {
    let mut out: String = s.chars().take(max_chars).collect();
    if s.chars().count() > max_chars && max_chars > 1 {
        out.pop();
        out.push('~');
    }
    out
}

fn print_suppliers() {
    println!(
        "{:<18}  {:<24}  {}",
        "KIND", "AUTH_HEADER", "DEFAULT_BASE_URL"
    );
    for kind in SupplierKind::all() {
        println!(
            "{:<18}  {:<24}  {}",
            kind.as_str(),
            kind.default_auth_mode().as_str(),
            kind.default_base_url()
        );
    }
}

fn print_usage() {
    println!(
        "Mulverse Commerce CLI (local secret management & read-only supplier sync)\n\n\
         USAGE:\n\
           commerce_cli connect            Interactive guided wizard to add & verify 1+ supplier keys\n\
           commerce_cli summary            Overview of accounts, balances, offers, and recent deltas\n\
           commerce_cli suppliers\n\
           commerce_cli account add --supplier <kind> --label <name> [--currency <code>] [--base-url <url>] [--interval <secs>] [--timeout-ms <ms>] [--api-key-env <VAR> | --api-key-stdin]\n\
           commerce_cli account list\n\
           commerce_cli account rotate --id <uuid> [--api-key-env <VAR> | --api-key-stdin]\n\
           commerce_cli account revoke --id <uuid>\n\
           commerce_cli sync (--id <uuid> | --all) [--force]\n\
           commerce_cli offers [--account-id <uuid>] [--include-excluded] [--limit <n>]\n\
           commerce_cli changes [--account-id <uuid>] [--limit <n>]"
    );
}
