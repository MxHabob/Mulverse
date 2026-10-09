use mulverse_platform::http::openapi::ApiDoc;
use std::fs;
use std::path::Path;
use utoipa::OpenApi;

fn main() {
    let openapi = ApiDoc::openapi();
    let json_str = openapi
        .to_pretty_json()
        .expect("Failed to serialize OpenAPI spec to JSON");

    let targets = vec![
        "../../packages/sdk/openapi.json",
        "packages/sdk/openapi.json",
        "D:/projects/Mulverse/packages/sdk/openapi.json",
    ];

    for target in targets {
        let path = Path::new(target);
        if let Some(parent) = path.parent() {
            let _ = fs::create_dir_all(parent);
        }
        if fs::write(path, &json_str).is_ok() {
            println!("Successfully exported OpenAPI specification to {}", target);
        }
    }
}
