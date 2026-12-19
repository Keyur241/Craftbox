# CraftBox (redesign)

CraftBox is a static, dependency-free web app for converting images, PDFs, CSV and JSON
entirely in the browser. Nothing is uploaded and no files are stored on a server.

This folder is the visual redesign of the original `tools app/` build: the same 17 tools and
the same conversion logic, wrapped in a calmer "warm editorial utility" interface.

## Requirements

- Node.js 18 or newer (only for the local dev server and the build step)

The app itself has no runtime dependencies. PDF and ZIP work loads `pdf.js`, `pdf-lib` and
`JSZip` from a CDN on demand, and only when a tool needs them.

## Run locally

```bash
npm install   # optional; there are no dependencies
npm run dev   # http://localhost:5173
```

`npm run dev` starts a small zero-dependency static server (`scripts/dev.mjs`).
You can also open `index.html` directly if your browser allows local file access for the
fonts and CDN scripts.

## Build

```bash
npm run build
```

`scripts/build.mjs` copies `index.html`, `css/` and `js/` into `dist/` and verifies the output.
Preview the built site with:

```bash
npm run preview   # serves dist/ on http://localhost:5173
```

## Deploy

`vercel.json` is configured for a static deploy: build command `npm run build`, output
directory `dist`. Any static host works — the app is plain HTML, CSS and JavaScript.

## Structure

```
index.html          App shell, header, fonts, theme bootstrap
css/style.css       Design tokens, layout and components
js/config.js        Tool + category definitions (the only place tools are defined)
js/app.js           Router, rendering and all client-side conversion logic
scripts/dev.mjs     Local static dev server
scripts/build.mjs   Static production build
dist/               Build output (generated)
```

## Privacy

Everything runs client-side. Files are read with the browser `File` API, processed in memory,
and result links use temporary object URLs that are revoked when you clear or leave the page.
