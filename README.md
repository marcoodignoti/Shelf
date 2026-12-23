# Shelf

<p align="center">
  <img src="assets/app-icon.png" alt="Shelf app icon" width="112" height="112">
</p>

<p align="center">
  <strong>A local-first desktop workspace for notes, PDFs, study, and research.</strong><br>
  Notion-style writing and a split-screen PDF Studio — everything stays on your machine.
</p>

<p align="center">
  <a href="https://github.com/marcoodignoti/Shelf/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/marcoodignoti/Shelf?label=download&color=2ea043"></a>
  <a href="https://github.com/marcoodignoti/Shelf/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/marcoodignoti/Shelf/total?color=blue"></a>
  <a href="https://github.com/marcoodignoti/Shelf/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/marcoodignoti/Shelf/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Platforms" src="https://img.shields.io/badge/macOS%20%7C%20Windows-black">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-black">
</p>

<p align="center">
  <a href="https://marcoodignoti.github.io/Shelf/"><b>Website</b></a> ·
  <a href="#installation"><b>Download</b></a> ·
  <a href="#why-shelf">Why</a> ·
  <a href="#product-tour">Tour</a> ·
  <a href="#privacy-model">Privacy</a> ·
  <a href="#development">Development</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/shelf-dark.png">
  <img alt="The Shelf editor with headings, a rendered LaTeX formula, checklists, and a page tree in the sidebar" src="docs/assets/shelf-editor.png">
</picture>

<p align="center">
  <img src="docs/assets/shelf-demo.gif" alt="Shelf Studio demo: paginating a PDF while writing a linked note side by side">
</p>

> A short screen recording of the Studio workflow — real app, real PDF, real
> linked note. The GIF above is a trimmed version of `shelf-demo.mov`; the source
> recording lives in `docs/assets/`.

## Who is this for?

Shelf is for:

- **students** managing lecture notes and PDFs;
- **researchers** reading papers and writing linked notes;
- **people who want a Notion-like writing experience** without cloud lock-in;
- **anyone who wants their notes, PDFs, and annotations stored locally** in an open,
  exportable format.

## Why Shelf

Your notes, your PDFs, your annotations — on your disk, in an open format you
can export at any time. Shelf is for people who want a polished document
workspace without sending their study and research context to a remote
account.

- **Local-first, no account**: everything lives in SQLite on your machine.
  There is no cloud backend, no telemetry, no sign-up.
- **A real editor**: slash commands, headings, checklists, code blocks,
  KaTeX formulas, quotes, tables, images, video, drag-and-drop blocks.
- **A real PDF workflow**: read a source and write the linked note side by
  side, with viewer position, zoom, and layout remembered per document.
- **Your data stays portable**: export complete workspaces as portable `.shelf`
  archives — pages, managed media, Studio PDFs, projects, and links, all
  checksum-verified — plus individual pages or trees as Markdown or JSON.
  The database is also backed up automatically before every app update.
- **Private beta updates**: signed manifests and SHA-256 checks keep assisted
  update downloads tied to official Shelf releases.

## Product Tour

### Write like you think

Type `/` for structured blocks. Paste LaTeX from anywhere — ChatGPT-style
`\[ ... \]` fences included — and it becomes a rendered formula block.

![The Shelf editor](docs/assets/shelf-editor.png)

### Studio: read and write in one place

Import a PDF and Shelf pairs it with a linked note in a split workspace.
Page through with arrow keys or trackpad swipes, switch between continuous,
single, and two-page modes, and pick up exactly where you left off — even in
800-page documents, with flat memory use.

![Shelf Studio: PDF and linked note side by side](docs/assets/shelf-studio-pdf.png)

### Slash commands

`/` opens the block menu — headings, checklists, code, tables, formulas,
quotes, images, and more.

![Shelf slash command menu](docs/assets/shelf-slash-menu.png)

### Find anything fast

`⌘K` searches titles and full page content, and jumps straight to recent
pages.

![Shelf command palette search](docs/assets/shelf-search.png)

### Home, favorites, and a tidy sidebar

Recents and favorites on the Home dashboard; pages, subpages, Studio projects
and folders in the sidebar, all reorderable by drag and drop.

![Shelf home favorites](docs/assets/shelf-detail-home.png)

### Dark mode included

The whole workspace — editor, Studio, search — follows your system theme or
your explicit choice.

![Shelf in dark mode](docs/assets/shelf-dark.png)

## Installation

Grab the latest build from the **[releases page](https://github.com/marcoodignoti/Shelf/releases/latest)** — pick the file for your platform:

| Platform | File | Notes |
|---|---|---|
| macOS (Apple Silicon) | `Shelf_<version>_arm64.dmg` | Requires macOS 13 or later. First launch needs one extra step, see below |
| Windows 10/11 (x64) | `Shelf_<version>_setup_win-x64.exe` | Installer with signed in-app update notice |
| Windows portable | `Shelf_<version>_win-x64.zip` | Extract and run `Shelf.exe` |

### macOS (Apple Silicon)

Download the `.dmg`, or use Homebrew:

```sh
brew tap marcoodignoti/shelf
brew install --cask shelf-beta
```

The macOS build is ad-hoc signed (hardened runtime, not notarized), so
Gatekeeper warns about an unidentified developer on first launch. After
copying the app to `/Applications`, either:

- **Right-click the app → Open → Open** (only needed once), or
- clear the quarantine flag from a terminal:

  ```sh
  xattr -dr com.apple.quarantine /Applications/Shelf.app
  ```

The app checks for updates itself: signed manifest, SHA-256-verified
downloads.

### Windows

Download `Shelf_<version>_setup_win-x64.exe`. The installer updates
itself: new versions download in the background and a **Restart to update**
button applies them in place.

Prefer no installer? `Shelf_<version>_win-x64.zip` is a portable build —
extract and run `Shelf.exe`.

Windows builds are not yet Authenticode-signed, so SmartScreen may warn on
first run — choose **More info → Run anyway**.

## Privacy Model

Shelf has no account system and no cloud backend.

Default macOS data path:

```text
~/Library/Application Support/org.opennotion.desktop/
```

Shelf keeps this legacy beta folder intentionally so existing local workspaces
keep opening after the product rename.

Important local files:

```text
opennotion.db      # pages, Studio metadata
backups/           # automatic pre-update database snapshots (last 5)
covers/            # page cover images
editor-images/     # pasted/imported media
studio-documents/  # imported PDFs
```

Build artifacts never include your personal database; an installed build
starts from that computer's own empty workspace.

## Development

Built with Electron, React 19, TypeScript, BlockNote, and SQLite. Requires
Node.js 22+.

For setup, project structure, workflow, testing, troubleshooting, and coding
agent role prompts, see the [developer guide](docs/developer-guide.md).

```sh
npm ci                 # install dependencies
npm run electron:dev   # run the desktop app against the Vite dev server
npm run check          # full gate: build, unit, e2e smoke, audit
npm run e2e            # browser end-to-end tests (Playwright)
npm run perf           # performance suite (see perf/README.md)
```

Release notes live in [`docs/release/notes`](docs/release/notes), performance
baselines in [`docs/perf`](docs/perf).

Screenshots and the demo video live in [`docs/assets`](docs/assets). There are
helpers for regenerating them, but the current set was captured by hand from a
real install:

```sh
npm run screenshots:readme            # regenerate showcase screenshots from the mock renderer
# For a demo GIF/WebM from a screen recording (docs/assets/shelf-demo.mov):
#   ffmpeg -y -i docs/assets/shelf-demo.mov -t 13 -vf "scale=1280:-2" -c:v libvpx -crf 34 -b:v 0 -an docs/assets/shelf-demo.webm
```

A static landing page lives in [`docs/site`](docs/site) and deploys to GitHub
Pages via [`.github/workflows/pages.yml`](.github/workflows/pages.yml). It uses
GSAP for scroll animations; the minified library is vendored under
`docs/site/vendor` so there is no build step. Preview it locally:

```sh
node scripts/serve-preview.mjs        # http://localhost:4399 (landing + asset gallery)
```

## License

[MIT](LICENSE)
