// Zero-dependency static dev server for CraftBox.
// Usage: node scripts/dev.mjs [rootDir] [--port 5173]
// Serves the project as-is so the hash router and client-side tools work.

import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));

const args = process.argv.slice(2);
let rootArg = "";
let portArg = "";
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === "--port") {
    portArg = args[i + 1] || "";
    i += 1;
  } else if (!args[i].startsWith("-")) {
    rootArg = args[i];
  }
}

const root = rootArg ? resolve(projectRoot, rootArg) : projectRoot;
const port = Number(portArg || process.env.PORT || 5173);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8"
};

function safePath(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0].split("#")[0]);
  const joined = normalize(join(root, clean));
  if (joined !== root && !joined.startsWith(root + sep)) return null;
  return joined;
}

async function sendFile(res, filePath) {
  const body = await readFile(filePath);
  res.writeHead(200, {
    "Content-Type": MIME[extname(filePath).toLowerCase()] || "application/octet-stream",
    "Cache-Control": "no-cache"
  });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  try {
    let target = safePath(req.url || "/");
    if (!target) {
      res.writeHead(403, { "Content-Type": "text/plain" });
      res.end("Forbidden");
      return;
    }

    let info = null;
    try { info = await stat(target); } catch { /* missing */ }

    if (info && info.isDirectory()) target = join(target, "index.html");
    else if (!info) target = join(root, "index.html");

    try {
      await sendFile(res, target);
    } catch {
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      res.end("<h1>404</h1><p>Not found. <a href=\"/\">Back home</a></p>");
    }
  } catch (error) {
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("Server error: " + error.message);
  }
});

server.listen(port, () => {
  const shown = root === projectRoot ? "" : ` (serving ${root})`;
  console.log(`CraftBox dev server${shown}`);
  console.log(`  http://localhost:${port}`);
  console.log("  Press Ctrl+C to stop.");
});
