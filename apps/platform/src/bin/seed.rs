use mulverse_platform::infrastructure::database;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let database_url = std::env::var("MULVERSE_DATABASE_URL")
        .expect("MULVERSE_DATABASE_URL must be set to the development PostgreSQL database");
    let db = database::init_pool(&database_url).await?;
    database::migrations::run(&db).await?;
    db.close().await?;
    println!("Development database migrations and seed data are up to date.");
    Ok(())
}
