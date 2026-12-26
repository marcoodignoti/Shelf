# Beta Updates

Shelf uses signed assisted beta updates for testers.

Current macOS builds are ad-hoc signed and Windows builds are unsigned. All
desktop builds check a small GitHub Release manifest, verify its Ed25519
signature, show a brief changelog, download the matching DMG, ZIP, or installer,
and verify the artifact SHA-256 before opening it. Windows installer builds do
not use background installer metadata for update discovery.

## Tester Flow

1. App starts and checks the signed `beta-update.json` from the latest GitHub
   Release, then falls back to the beta channel asset if the latest URL is
   unavailable. Only the repository allowlisted GitHub Release URLs are
   accepted.
2. If the manifest version is newer than the installed `package.json` version,
   Shelf shows a beta update notice.
3. Tester reads the short changelog and downloads the matching build.
   The app rejects unsigned manifests, bad signatures, wrong hosts, and
   artifacts whose SHA-256 does not match the manifest.
4. Tester replaces the app manually.

The macOS download carries `minimumSystemVersion`, read from
`build.mac.minimumSystemVersion` in `package.json`; packaging fails if it does
not match the bundled Electron. On an older macOS the app explains the
requirement instead of offering the download. Releases up to 0.5.0 do not know
this field: they only show the requirement in the download label.

On macOS, testers can alternatively use the Homebrew beta cask documented in
[`homebrew.md`](homebrew.md). Windows portable testers use the guided ZIP
download. Windows installer testers use the guided installer download.

## Create Manifest

Generate an Ed25519 update signing key once:

```sh
npm run release:update-keypair
```

Put the public key in `electron/update-public-key.pem`. Store the private key in
a local secret manager or GitHub Actions secret, never in git.

Write the text of the in-app update notice in `docs/release/notes/v<version>.json`
(`summary` and one to five `changes`). The publish workflow reads it from there,
and `npm run test:scripts` fails if the current version has none.

After packaging the beta artifacts, generate the manifest. `SHELF_UPDATE_SUMMARY`
and `SHELF_UPDATE_CHANGES` are optional and override the notice file:

```sh
SHELF_UPDATE_PRIVATE_KEY_PATH=.secrets/shelf-update-private.pem \
SHELF_UPDATE_VERSION=0.1.1 \
SHELF_UPDATE_TAG=v0.1.1 \
SHELF_UPDATE_TITLE="Shelf 0.1.1" \
SHELF_UPDATE_SUMMARY="Studio links, bookmarks, shared search, and beta updates." \
SHELF_UPDATE_CHANGES="PDFs can link multiple notes;Inline page links show previews;Studio notes appear in Notes search;Slash command search is more accurate;Beta updates now include changelog" \
npm run release:update-manifest
```

Generated file:

```text
dist-electron/beta-update.json
```

For a full release that must include both macOS and Windows artifacts, add:

```sh
SHELF_UPDATE_REQUIRE_ALL_ARTIFACTS=1
```

Without that flag, the manifest includes the artifacts currently present under
`dist-electron/`. This supports macOS-only local dry-runs before the Windows ZIP
is produced by GitHub Actions.

Upload the DMG, ZIP, installer, and release-local manifest to the versioned
GitHub Release:

```text
Shelf_0.1.4_arm64.dmg
Shelf_0.1.4_win-x64.zip
Shelf_0.1.4_setup_win-x64.exe
beta-update.json
```

For current app versions, upload the same signed `beta-update.json` to the
`beta` release, replacing the old asset. Do not publish an unsigned payload as
`beta-update.json`: signed builds reject it before update parsing.

For older compat builds that still expect an unsigned payload, generate a
separate compatibility file:

```sh
npm run release:update-manifest:compat
```

Keep `dist-electron/beta-update-compat.json` separate from the channel asset.
Only use it for a legacy-only release path where no signed build will read that
URL.

The app checks the signed latest-release URL first:

```text
https://github.com/marcoodignoti/Shelf/releases/latest/download/beta-update.json
```

The deterministic beta channel URL remains a fallback for GitHub latest-release
edge cases:

```text
https://github.com/marcoodignoti/Shelf/releases/download/beta/beta-update.json
```

## Manifest Format

```json
{
  "signatureAlgorithm": "ed25519",
  "payload": {
    "version": "0.1.1",
    "channel": "beta",
    "publishedAt": "2026-06-04T00:00:00.000Z",
    "title": "Shelf 0.1.1",
    "summary": "Studio links, bookmarks, shared search, and beta updates.",
    "changes": [
      "PDFs can link multiple notes",
      "Inline page links show previews",
      "Studio notes appear in Notes search"
    ],
    "downloads": {
      "macosArm64": {
        "url": "https://github.com/marcoodignoti/Shelf/releases/download/v0.1.1/Shelf_0.1.1_arm64.dmg",
        "label": "macOS Apple Silicon (macOS 13.0 or later)",
        "minimumSystemVersion": "13.0",
        "sha256": "..."
      },
      "windowsX64": {
        "url": "https://github.com/marcoodignoti/Shelf/releases/download/v0.1.1/Shelf_0.1.1_win-x64.zip",
        "label": "Windows x64 portable zip",
        "sha256": "..."
      },
      "windowsInstallerX64": {
        "url": "https://github.com/marcoodignoti/Shelf/releases/download/v0.1.1/Shelf_0.1.1_setup_win-x64.exe",
        "label": "Windows x64 installer",
        "sha256": "..."
      }
    }
  },
  "signature": "base64-ed25519-signature"
}
```

Keep `changes` short: three to five concrete points, no marketing copy.
