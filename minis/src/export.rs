//! After signing: the identity, written where another signing app can pick it
//! up. LCSign, Ksign and their kind sign on the phone with a certificate and
//! a profile you import; this leaves both in `~/.aelsign/export`, next to the
//! `~/.aelsign/isideload` key they were made with.
//!
//! The profile comes from the signed app itself (`embedded.mobileprovision`),
//! and the private key from the store, so nothing has to be fetched again from
//! Apple. The `.p12` is protected with the password below, which the page and
//! the log name.

use std::path::{Path, PathBuf};
use std::time::SystemTime;

use apple_codesign_quick::ProvisioningProfile;
use sha1::{Digest, Sha1};

use crate::fail::{Fail, Result};

/// The password of the exported `.p12`. Fixed, so it can be said out loud in
/// the log and typed into the app that imports it.
pub const PASSWORD: &str = "aelsign";

pub struct Exported {
    pub dir: PathBuf,
    pub p12: PathBuf,
    pub profile: PathBuf,
    /// Every other folder the two files were copied into: Minis's shared
    /// storage (which Settings › Shared Folders shows), and
    /// `AELSIGN_EXPORT_DIR` when it is set (a folder mounted in Minis, say).
    pub copies: Vec<PathBuf>,
}

/// Writes `<bundle>.p12` and `<bundle>.mobileprovision` under
/// `~/.aelsign/export`, when the run left a profile and a key to write.
pub fn write(app_dir: &Path, home: &Path, bundle_id: &str) -> Result<Option<Exported>> {
    let profile_path = app_dir.join("embedded.mobileprovision");
    if !profile_path.is_file() {
        return Ok(None);
    }
    let Some(key) = newest_key(&home.join("isideload")) else {
        return Ok(None);
    };
    let bytes = std::fs::read(&profile_path).map_err(|e| {
        Fail::new(
            "Couldn't read the signed app's provisioning profile.",
            e.to_string(),
        )
    })?;
    let profile = ProvisioningProfile::parse(&bytes).map_err(|e| {
        Fail::new(
            "Couldn't read the signing profile to export it.",
            format!("{e:?}"),
        )
    })?;
    let Some(leaf) = profile.certificate_chain_der().first().cloned() else {
        return Ok(None);
    };

    let cert = p12_keystore::Certificate::from_der(&leaf).map_err(|e| {
        Fail::new(
            "Couldn't read the signing certificate to export it.",
            format!("{e:?}"),
        )
    })?;
    let mut hasher = Sha1::new();
    hasher.update(&key);
    let local_key_id = hasher.finalize()[..8].to_vec();
    let chain = p12_keystore::PrivateKeyChain::new(
        local_key_id,
        p12_keystore::PrivateKey::from_der(&key)
            .map_err(|e| Fail::new("Couldn't read the signing key to export it.", format!("{e:?}")))?,
        vec![cert],
    );
    let mut keystore = p12_keystore::KeyStore::new();
    keystore.add_entry("aelsign", p12_keystore::KeyStoreEntry::PrivateKeyChain(chain));
    let p12 = keystore.writer(PASSWORD).write().map_err(|e| {
        Fail::new(
            "Couldn't write the .p12 for other signing apps.",
            format!("{e:?}"),
        )
    })?;

    let dir = home.join("export");
    std::fs::create_dir_all(&dir).map_err(|e| {
        Fail::new(
            format!("Couldn't create {}.", dir.display()),
            e.to_string(),
        )
    })?;
    let p12_path = dir.join(format!("{bundle_id}.p12"));
    let profile_out = dir.join(format!("{bundle_id}.mobileprovision"));
    std::fs::write(&p12_path, p12).map_err(|e| {
        Fail::new(format!("Couldn't write {}.", p12_path.display()), e.to_string())
    })?;
    std::fs::write(&profile_out, &bytes).map_err(|e| {
        Fail::new(
            format!("Couldn't write {}.", profile_out.display()),
            e.to_string(),
        )
    })?;
    // Where a person can actually find them: Minis's shared storage, and
    // whatever folder they named in AELSIGN_EXPORT_DIR (a mount of their
    // Downloads, for instance).
    let mut copies = Vec::new();
    let mut places: Vec<PathBuf> = vec![PathBuf::from("/var/minis/shared/export")];
    if let Ok(extra) = std::env::var("AELSIGN_EXPORT_DIR") {
        if !extra.trim().is_empty() {
            places.push(PathBuf::from(extra));
        }
    }
    for place in places {
        if place == dir || std::fs::create_dir_all(&place).is_err() {
            continue;
        }
        let mut copied = true;
        for name in [&p12_path, &profile_out] {
            if let Some(file) = name.file_name() {
                copied &= std::fs::copy(name, place.join(file)).is_ok();
            }
        }
        if copied {
            copies.push(place);
        }
    }

    Ok(Some(Exported {
        dir,
        p12: p12_path,
        profile: profile_out,
        copies,
    }))
}

/// The private key the run signed with: the newest `key` in the store, whose
/// folders are named after the Apple Account's hash.
fn newest_key(store: &Path) -> Option<Vec<u8>> {
    let entries = std::fs::read_dir(store).ok()?;
    let mut best: Option<(SystemTime, PathBuf)> = None;
    for entry in entries.flatten() {
        let path = entry.path().join("key");
        let Ok(meta) = std::fs::metadata(&path) else {
            continue;
        };
        let modified = meta.modified().unwrap_or(SystemTime::UNIX_EPOCH);
        if best.as_ref().is_none_or(|(when, _)| modified > *when) {
            best = Some((modified, path));
        }
    }
    std::fs::read(best?.1).ok()
}
