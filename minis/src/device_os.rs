//! The iOS version this iPhone runs, read from Minis's own `apple-device`
//! helper. Pairing with the phone itself arrived with iOS 27, so an older
//! phone skips that step instead of stopping.

use std::process::Command;

/// The major version (27 for "Version 27.2 (Build 24B119)"), when Minis says.
pub fn major() -> Option<u32> {
    let out = Command::new("apple-device")
        .args(["info", "--compact"])
        .output()
        .ok()?;
    if !out.status.success() {
        return None;
    }
    let text = String::from_utf8_lossy(&out.stdout);
    let at = text.find("\"os_version\":\"")?;
    let rest = &text[at + "\"os_version\":\"".len()..];
    let end = rest.find('"')?;
    let version = &rest[..end];
    let digits: String = version
        .trim_start_matches("Version ")
        .chars()
        .take_while(|c| c.is_ascii_digit())
        .collect();
    digits.parse().ok()
}
