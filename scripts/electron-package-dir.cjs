const { execFileSync, spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const asar = require("@electron/asar");
const { copyDirectoryFiltered, assertBundleClean } = require("./audit-release-bundle.cjs");

const root = path.resolve(__dirname, "..");
const packageJson = require(path.join(root, "package.json"));
const electronPackageDir = path.join(root, "node_modules", "electron");
const electronApp = path.join(electronPackageDir, "dist", "Electron.app");
const outputDir = path.join(root, "dist-electron", "mac-arm64");
const workingOutputDir =
  process.platform === "darwin" ? fs.mkdtempSync(path.join(os.tmpdir(), "shelf-package-")) : outputDir;
const appDir = path.join(workingOutputDir, "Shelf.app");
const finalAppDir = path.join(outputDir, "Shelf.app");
const resourcesDir = path.join(appDir, "Contents", "Resources");
const appResourcesDir = path.join(resourcesDir, "app");
const appIcon = path.join(root, "assets", "app-icon.icns");
const macEntitlements = path.join(root, "packaging", "entitlements.mac.plist");
let generatedMacEntitlements = null;

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed with exit code ${result.status}`);
  }
}

function env(name, fallback = "") {
  return process.env[name] && process.env[name].trim() ? process.env[name].trim() : fallback;
}

function macCodesignArgs(appPath) {
  const args = ["--force", "--deep", "--options", "runtime"];
  const entitlements = macEntitlementsForBuild();
  if (entitlements) {
    args.push("--entitlements", entitlements);
  }
  args.push("--sign", env("SHELF_MAC_CODESIGN_IDENTITY", env("OPENNOTION_MAC_CODESIGN_IDENTITY", "-")), appPath);
  return args;
}

function escapePlistString(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function macEntitlementsForBuild() {
  if (generatedMacEntitlements) return generatedMacEntitlements;
  if (!fs.existsSync(macEntitlements)) return null;

  const webauthnGroup = env(
    "SHELF_MAC_WEBAUTHN_KEYCHAIN_ACCESS_GROUP",
    env("OPENNOTION_MAC_WEBAUTHN_KEYCHAIN_ACCESS_GROUP"),
  );
  if (!webauthnGroup) return macEntitlements;

  const source = fs.readFileSync(macEntitlements, "utf8");
  if (source.includes("keychain-access-groups")) return macEntitlements;

  generatedMacEntitlements = path.join(
    fs.mkdtempSync(path.join(os.tmpdir(), "shelf-entitlements-")),
    "entitlements.mac.plist",
  );
  fs.writeFileSync(
    generatedMacEntitlements,
    source.replace(
      "</dict>",
      `  <key>keychain-access-groups</key>\n  <array>\n    <string>${escapePlistString(webauthnGroup)}</string>\n  </array>\n</dict>`,
    ),
  );
  return generatedMacEntitlements;
}

function copyDirectory(source, destination) {
  copyDirectoryFiltered(source, destination);
}

function copyAppBundle(source, destination) {
  if (process.platform === "darwin") {
    run("ditto", [source, destination]);
    return;
  }
  copyDirectory(source, destination);
}

function ensureElectronAppBundle() {
  if (process.platform !== "darwin" || fs.existsSync(electronApp)) return;
  const installer = path.join(electronPackageDir, "install.js");
  if (!fs.existsSync(installer)) {
    throw new Error(`Electron installer missing: ${installer}`);
  }
  run(process.execPath, [installer]);
  if (!fs.existsSync(electronApp)) {
    throw new Error(`Electron app bundle missing after install: ${electronApp}`);
  }
}

async function createAppAsar() {
  const appAsarPath = path.join(resourcesDir, "app.asar");
  fs.rmSync(appResourcesDir, { recursive: true, force: true });
  fs.rmSync(appAsarPath, { force: true });
  fs.mkdirSync(appResourcesDir, { recursive: true });
  copyDirectory(path.join(root, "dist"), path.join(appResourcesDir, "dist"));
  copyDirectory(path.join(root, "electron"), path.join(appResourcesDir, "electron"));
  copyDirectory(path.join(root, "assets"), path.join(appResourcesDir, "assets"));
  assertBundleClean(appResourcesDir);
  fs.writeFileSync(
    path.join(appResourcesDir, "package.json"),
    JSON.stringify(
      {
        name: "shelf",
        version: packageJson.version,
        description: packageJson.description,
        author: packageJson.author,
        main: "electron/main.cjs",
      },
      null,
      2
    )
  );
  await asar.createPackage(appResourcesDir, appAsarPath);
  fs.rmSync(appResourcesDir, { recursive: true, force: true });
}

async function main() {
  fs.rmSync(path.join(root, "dist-electron"), { recursive: true, force: true });
  fs.mkdirSync(workingOutputDir, { recursive: true });
  ensureElectronAppBundle();
  copyAppBundle(electronApp, appDir);

  const macOsDir = path.join(appDir, "Contents", "MacOS");
  fs.renameSync(path.join(macOsDir, "Electron"), path.join(macOsDir, "Shelf"));

  await createAppAsar();
  fs.copyFileSync(appIcon, path.join(resourcesDir, "app-icon.icns"));

  const plist = path.join(appDir, "Contents", "Info.plist");
  const electronMinimum = execFileSync("/usr/libexec/PlistBuddy", ["-c", "Print :LSMinimumSystemVersion", plist], { encoding: "utf8" }).trim();
  const declaredMinimum = packageJson.build.mac.minimumSystemVersion;
  if (electronMinimum !== declaredMinimum) {
    throw new Error(`Electron requires macOS ${electronMinimum}, but package.json build.mac.minimumSystemVersion is ${declaredMinimum}`);
  }
  run("/usr/libexec/PlistBuddy", ["-c", "Set :CFBundleName Shelf", plist]);
  run("/usr/libexec/PlistBuddy", ["-c", "Set :CFBundleDisplayName Shelf", plist]);
  run("/usr/libexec/PlistBuddy", ["-c", "Set :CFBundleIdentifier com.marcodignoti.shelf", plist]);
  run("/usr/libexec/PlistBuddy", ["-c", "Set :CFBundleExecutable Shelf", plist]);
  run("/usr/libexec/PlistBuddy", ["-c", `Set :CFBundleShortVersionString ${packageJson.version}`, plist]);
  run("/usr/libexec/PlistBuddy", ["-c", `Set :CFBundleVersion ${packageJson.version}`, plist]);
  run("/usr/libexec/PlistBuddy", ["-c", "Set :CFBundleIconFile app-icon", plist]);

  if (process.platform === "darwin") {
    run("xattr", ["-cr", appDir]);
    run("codesign", macCodesignArgs(appDir));
    run("codesign", ["--verify", "--deep", "--strict", "--verbose=2", appDir]);
    fs.mkdirSync(path.dirname(outputDir), { recursive: true });
    run("ditto", ["--norsrc", appDir, finalAppDir]);
    fs.rmSync(workingOutputDir, { recursive: true, force: true });
    run("xattr", ["-cr", finalAppDir]);
  }

  console.log(`Packaged ${finalAppDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
