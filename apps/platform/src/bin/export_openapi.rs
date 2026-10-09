use mulverse_platform::http::openapi::ApiDoc;
use std::fs;
use std::path::Path;
use utoipa::OpenApi;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let openapi = ApiDoc::openapi();
    let json_str = openapi.to_pretty_json()?;

    let output_dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../packages/sdk");
    fs::create_dir_all(&output_dir)?;
    let path = output_dir.canonicalize()?.join("openapi.json");
    fs::write(&path, json_str)?;
    println!(
        "Successfully exported OpenAPI specification to {}",
        path.display()
    );
    Ok(())
}
