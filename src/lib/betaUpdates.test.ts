import { afterEach, describe, expect, it, vi } from "vitest";
import {
  compareVersions,
  downloadForPlatform,
  checkForBetaUpdate,
  downloadVerifiedUpdate,
  parseBetaUpdateManifest,
} from "./betaUpdates";

const VALID_SHA = "a".repeat(64);
const VALID_MAC_URL = "https://github.com/marcoodignoti/Shelf/releases/download/v99.0.0/Shelf_99.0.0_arm64.dmg";
const VALID_WIN_URL = "https://github.com/marcoodignoti/Shelf/releases/download/v99.0.0/Shelf_99.0.0_win-x64.zip";
const VALID_WIN_INSTALLER_URL = "https://github.com/marcoodignoti/Shelf/releases/download/v99.0.0/Shelf_99.0.0_setup_win-x64.exe";
const VALID_DOWNLOAD_TOKEN = "verified-token";

describe("beta update manifest", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("compares numeric release versions", () => {
    expect(compareVersions("0.1.1", "0.1.0")).toBeGreaterThan(0);
    expect(compareVersions("v0.2.0", "0.10.0")).toBeLessThan(0);
    expect(compareVersions("1.0.0", "1.0")).toBe(0);
  });

  it("parses a compact HTTPS manifest and limits changes", () => {
    const manifest = parseBetaUpdateManifest({
      version: "0.1.1",
      channel: "beta",
      publishedAt: "2026-06-04T00:00:00.000Z",
      title: "Shelf 0.1.1",
      summary: "Studio links and update flow.",
      changes: ["Studio bookmarks", "Shared search", "Inline page links", "Slash search", "Update notice", "Hidden"],
	    downloads: {
	      macosArm64: { url: VALID_MAC_URL, label: "macOS Apple Silicon", sha256: VALID_SHA, size: "120 MB", downloadToken: VALID_DOWNLOAD_TOKEN },
        windowsX64: { url: VALID_WIN_URL, label: "Windows x64", sha256: VALID_SHA },
        windowsInstallerX64: { url: VALID_WIN_INSTALLER_URL, label: "Windows x64 installer", sha256: VALID_SHA },
        ignored: { url: "http://example.com/bad.zip", label: "Bad", sha256: VALID_SHA },
      },
    });

    expect(manifest.changes).toEqual([
      "Studio bookmarks",
      "Shared search",
      "Inline page links",
      "Slash search",
      "Update notice",
    ]);
	    expect(manifest.downloads.macosArm64?.size).toBe("120 MB");
	    expect(manifest.downloads.macosArm64?.downloadToken).toBe(VALID_DOWNLOAD_TOKEN);
    expect(manifest.downloads.windowsX64?.label).toBe("Windows x64");
    expect(manifest.downloads.windowsInstallerX64?.label).toBe("Windows x64 installer");
    expect(manifest.downloads.windowsX64?.sha256).toBe(VALID_SHA);
  });

  it("drops downloads without trusted host or checksum", () => {
    const manifest = parseBetaUpdateManifest({
      version: "0.1.1",
      channel: "beta",
      publishedAt: "2026-06-04T00:00:00.000Z",
      title: "Shelf 0.1.1",
      summary: "Bad downloads.",
      downloads: {
        macosArm64: { url: "https://example.com/Shelf.dmg", label: "macOS Apple Silicon", sha256: VALID_SHA },
        windowsX64: { url: VALID_WIN_URL, label: "Windows x64", sha256: "bad" },
      },
    });

    expect(manifest.downloads.macosArm64).toBeUndefined();
    expect(manifest.downloads.windowsX64).toBeUndefined();
  });

  it("rejects invalid channels", () => {
    expect(() => parseBetaUpdateManifest({
      version: "0.1.1",
      channel: "nightly",
      publishedAt: "2026-06-04T00:00:00.000Z",
      title: "Shelf 0.1.1",
      summary: "Invalid channel.",
      downloads: {},
    })).toThrow("Invalid update manifest channel");
  });

  it("selects the current platform download", () => {
    const manifest = parseBetaUpdateManifest({
      version: "0.1.1",
      channel: "beta",
      publishedAt: "2026-06-04T00:00:00.000Z",
      title: "Shelf 0.1.1",
      summary: "Windows test.",
      downloads: {
        windowsX64: { url: VALID_WIN_URL, label: "Windows x64", sha256: VALID_SHA },
      },
    });

    expect(downloadForPlatform(manifest, "Win32", "Windows")?.label).toBe("Windows x64");
  });

  it("prefers the Windows installer over the portable zip", () => {
    const manifest = parseBetaUpdateManifest({
      version: "0.1.1",
      channel: "beta",
      publishedAt: "2026-06-04T00:00:00.000Z",
      title: "Shelf 0.1.1",
      summary: "Windows installer test.",
      downloads: {
        windowsX64: { url: VALID_WIN_URL, label: "Windows x64 zip", sha256: VALID_SHA },
        windowsInstallerX64: { url: VALID_WIN_INSTALLER_URL, label: "Windows x64 installer", sha256: VALID_SHA },
      },
    });

    expect(downloadForPlatform(manifest, "Win32", "Windows")?.label).toBe("Windows x64 installer");
  });

  it("downloads updates through the desktop verifier", async () => {
    const invoke = vi.fn(async () => ({ path: "/tmp/Shelf.dmg", bytes: 7, sha256: VALID_SHA }));
    vi.stubGlobal("window", { openNotion: { invoke } });

	    await expect(downloadVerifiedUpdate({
	      url: VALID_MAC_URL,
	      label: "macOS Apple Silicon",
	      sha256: VALID_SHA,
	      downloadToken: VALID_DOWNLOAD_TOKEN,
	    })).resolves.toEqual({ path: "/tmp/Shelf.dmg", bytes: 7, sha256: VALID_SHA });
	    expect(invoke).toHaveBeenCalledWith("download_update_artifact", {
	      url: VALID_MAC_URL,
	      sha256: VALID_SHA,
	      downloadToken: VALID_DOWNLOAD_TOKEN,
	      downloadId: expect.any(String),
	    });
	  });

	  it("rejects desktop update downloads without a manifest token", async () => {
	    const invoke = vi.fn();
	    vi.stubGlobal("window", { openNotion: { invoke } });

	    await expect(downloadVerifiedUpdate({
	      url: VALID_MAC_URL,
	      label: "macOS Apple Silicon",
	      sha256: VALID_SHA,
	    })).rejects.toThrow("Update download is not linked to a verified manifest");
	    expect(invoke).not.toHaveBeenCalled();
	  });

  it("uses the signed latest manifest URL before the beta channel fallback", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      expect(url).toContain("/releases/latest/download/");
      return {
        ok: true,
        json: async () => ({
          version: "99.0.0",
          channel: "beta",
          publishedAt: "2026-06-04T00:00:00.000Z",
          title: "Shelf 99.0.0",
          summary: "Fallback test.",
          downloads: {
            macosArm64: { url: VALID_MAC_URL, label: "macOS Apple Silicon", sha256: VALID_SHA },
          },
        }),
      };
    });

    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("navigator", { platform: "MacIntel", userAgent: "macOS" });

    await expect(checkForBetaUpdate()).resolves.toMatchObject({
      status: "available",
      manifest: { version: "99.0.0" },
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to the beta channel manifest URL when the latest URL is unavailable", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes("/releases/latest/download/")) {
        return { ok: false, status: 404 };
      }

      return {
        ok: true,
        json: async () => ({
          version: "99.0.0",
          channel: "beta",
          publishedAt: "2026-06-04T00:00:00.000Z",
          title: "Shelf",
          summary: "Fallback manifest test.",
          downloads: {
            macosArm64: { url: VALID_MAC_URL, label: "macOS Apple Silicon", sha256: VALID_SHA },
          },
        }),
      };
    });

    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("navigator", { platform: "MacIntel", userAgent: "macOS" });

    await expect(checkForBetaUpdate()).resolves.toMatchObject({
      status: "available",
      manifest: { version: "99.0.0" },
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("reports an update the current system cannot run instead of offering it", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: true,
      json: async () => ({
        version: "99.0.0",
        channel: "stable",
        publishedAt: "2026-06-04T00:00:00.000Z",
        title: "Shelf",
        summary: "Needs a newer macOS.",
        downloads: {
          macosArm64: { url: VALID_MAC_URL, label: "macOS", sha256: VALID_SHA, minimumSystemVersion: "13.0", unsupportedSystem: true },
        },
      }),
    })));
    vi.stubGlobal("navigator", { platform: "MacIntel", userAgent: "macOS" });

    await expect(checkForBetaUpdate()).resolves.toEqual({
      status: "unsupported",
      version: "99.0.0",
      minimumSystemVersion: "13.0",
    });
  });
});
