// Zero-dependency production build for CraftBox.
// Copies the static site into dist/ and verifies every asset is present.
// The app has no bundler: js/config.js + js/app.js run exactly as written.

import { cp, mkdir, readFile, rm, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const distDir = join(projectRoot, "dist");

const FILES = [
  "index.html",
  "css/style.css",
  "js/config.js",
  "js/app.js"
];

const DIRS = [
  "css",
  "js"
];

async function assertExists(rel) {
  const info = await stat(join(projectRoot, rel)).catch(() => null);
  if (!info || !info.isFile()) {
    throw new Error(`Missing required file: ${rel}`);
  }
}

async function main() {
  console.log("CraftBox build");

  for (const file of FILES) await assertExists(file);
  console.log("  sources ok");

  await rm(distDir, { recursive: true, force: true });
  await mkdir(distDir, { recursive: true });
  console.log("  dist reset");

  for (const dir of DIRS) {
    await mkdir(join(distDir, dir), { recursive: true });
    await cp(join(projectRoot, dir), join(distDir, dir), { recursive: true });
  }
  console.log("  assets copied");

  await cp(join(projectRoot, "index.html"), join(distDir, "index.html"));
  console.log("  shell copied");

  // Copy optional static extras if present.
  for (const extra of ["favicon.svg", "robots.txt"]) {
    const info = await stat(join(projectRoot, extra)).catch(() => null);
    if (info && info.isFile()) await cp(join(projectRoot, extra), join(distDir, extra));
  }

  // Sanity check the built output and report sizes.
  let total = 0;
  for (const file of FILES) {
    const built = join(distDir, file);
    const info = await stat(built);
    total += info.size;
    console.log(`  ${file.padEnd(18)} ${(info.size / 1024).toFixed(1)} KB`);
  }

  const html = await readFile(join(distDir, "index.html"), "utf8");
  if (!html.includes("js/app.js") || !html.includes("css/style.css")) {
    throw new Error("Built index.html is missing the app stylesheet or script.");
  }

  console.log(`  ${"—".repeat(18)} ${(total / 1024).toFixed(1)} KB`);
  console.log("Build complete → dist/");
}

main().catch((error) => {
  console.error("Build failed:", error.message);
  process.exitCode = 1;
});
