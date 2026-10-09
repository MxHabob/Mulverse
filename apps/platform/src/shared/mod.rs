use rand::Rng;

/// Generate a URL-safe slug from a name.
pub fn slugify(name: &str) -> String {
    name.to_lowercase()
        .chars()
        .map(|c| if c.is_alphanumeric() { c } else { '-' })
        .collect::<String>()
        .split('-')
        .filter(|s| !s.is_empty())
        .collect::<Vec<_>>()
        .join("-")
}

/// Generate a cryptographically secure product key in the format XXXXX-XXXXX-XXXXX-XXXXX-XXXXX.
/// Uses base32 alphabet (A-Z, 2-7) for 125 bits of entropy.
pub fn generate_product_key() -> String {
    let mut rng = rand::thread_rng();
    let charset: &[u8] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    let groups: Vec<String> = (0..5)
        .map(|_| {
            (0..5)
                .map(|_| {
                    let idx = rng.gen_range(0..charset.len());
                    charset[idx] as char
                })
                .collect()
        })
        .collect();
    groups.join("-")
}

/// Hash a product key using BLAKE3 for secure storage.
/// Product keys are high-entropy, so a fast cryptographic hash is appropriate
/// (unlike passwords which need slow hashes like Argon2).
pub fn hash_product_key(key: &str) -> String {
    let normalized = key.replace('-', "").to_uppercase();
    blake3::hash(normalized.as_bytes()).to_hex().to_string()
}

/// Extract the prefix (first 5 characters) from a product key for lookup identification.
pub fn product_key_prefix(key: &str) -> String {
    key.replace('-', "").chars().take(5).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_slugify() {
        assert_eq!(slugify("Orbis School"), "orbis-school");
        assert_eq!(slugify("  Multi--Word  Name  "), "multi-word-name");
        assert_eq!(slugify("ALLCAPS"), "allcaps");
    }

    #[test]
    fn test_generate_product_key_format() {
        let key = generate_product_key();
        let parts: Vec<&str> = key.split('-').collect();
        assert_eq!(parts.len(), 5);
        for part in &parts {
            assert_eq!(part.len(), 5);
            assert!(
                part.chars()
                    .all(|c| c.is_ascii_uppercase() || c.is_ascii_digit())
            );
        }
    }

    #[test]
    fn test_generate_product_key_uniqueness() {
        let keys: Vec<String> = (0..100).map(|_| generate_product_key()).collect();
        let unique: std::collections::HashSet<&String> = keys.iter().collect();
        assert_eq!(keys.len(), unique.len(), "Product keys must be unique");
    }

    #[test]
    fn test_hash_product_key_deterministic() {
        let key = "ABCDE-FGHIJ-KLMNO-PQRST-UVWXY";
        let h1 = hash_product_key(key);
        let h2 = hash_product_key(key);
        assert_eq!(h1, h2);
    }

    #[test]
    fn test_hash_ignores_formatting() {
        let h1 = hash_product_key("ABCDE-FGHIJ-KLMNO-PQRST-UVWXY");
        let h2 = hash_product_key("ABCDEFGHIJKLMNOPQRSTUVWXY");
        assert_eq!(h1, h2);
    }

    #[test]
    fn test_product_key_prefix() {
        assert_eq!(product_key_prefix("ABCDE-FGHIJ-KLMNO-PQRST-UVWXY"), "ABCDE");
    }
}
