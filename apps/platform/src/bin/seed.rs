use mulverse_platform::config::AppConfig;
use mulverse_platform::infrastructure::database;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let config = AppConfig::from_env_or_local_dotenv();
    let db = database::init_pool(&config.database_url).await?;
    database::migrations::run(&db).await?;
    db.close().await?;
    println!("Development database migrations and seed data are up to date.");
    Ok(())
}
