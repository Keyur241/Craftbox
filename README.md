# CraftBox

**Convert anything. Right in your browser.**

CraftBox brings image, PDF and data utilities into one browser-based workspace. Choose a file to see relevant tools, or browse the full catalogue and open a dedicated tool page.

**[Open CraftBox](https://craftbox-two.vercel.app/#/)**

## Features

- 17 tools for images, PDFs, CSV and JSON
- File selection, drag and drop, and clipboard paste
- Tool recommendations based on the selected file type
- Dedicated pages with tool-specific options
- File previews, ordering and downloads where supported
- Responsive Ice & Charcoal glass interface
- Local processing of supported files in the browser

## Available tools

### Images

| Tool | What it does |
| --- | --- |
| Image to PDF | Combine images into a PDF |
| Image Converter | Convert between JPG, PNG and WebP |
| Image Compressor | Reduce image size |
| Crop Image | Crop an image to a selected area |
| Resize Image | Change image dimensions |
| Rotate Image | Rotate images |
| Brighten & Adjust | Adjust image brightness, contrast and color |
| Remove Photo Info | Remove supported photo metadata |

### PDFs

| Tool | What it does |
| --- | --- |
| PDF to Images | Export PDF pages as JPG or PNG |
| Merge PDFs | Combine multiple PDFs in order |
| Compress PDF | Reduce PDF file size |
| Split PDF | Separate a PDF into parts |
| Rotate Pages | Rotate selected PDF pages |
| Extract Pages | Save selected pages from a PDF |
| Unlock PDF | Open a supported password-protected PDF using its password |

### Data

| Tool | What it does |
| --- | --- |
| CSV to JSON | Convert CSV rows to JSON |
| JSON to CSV | Convert JSON data to a CSV table |

## Run locally

Install Node.js 18 or newer, then open a terminal in the project folder.

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The project has no npm dependencies, so `npm install` is optional.

## Build and preview

```bash
npm run build
npm run preview
```

The build copies the static site into `dist/`. The preview command serves that directory at [http://localhost:5173](http://localhost:5173).

## Technology

- HTML, CSS and vanilla JavaScript
- Browser File API and client-side processing
- Node.js for the local server and build scripts
- PDF.js, pdf-lib and JSZip loaded from a CDN on demand for relevant tools
- Vercel for the live deployment

## Project structure

```text
index.html       Application shell
css/style.css    Design tokens, layout and components
js/config.js     Tool and category definitions
js/app.js        Routing, interface and conversion logic
scripts/dev.mjs  Local static server
scripts/build.mjs
                 Production build
dist/            Generated site
vercel.json      Vercel deployment configuration
```

## Deployment

For Vercel, use `npm run build` as the build command and `dist` as the output directory. The repository includes a Vercel configuration. The generated site can also be hosted on a static web host.

## Privacy

CraftBox reads and processes supported files in the browser. PDF and ZIP libraries are fetched from a CDN when needed, so those tools may require an internet connection. File contents are intended to remain on the user's device during processing.

## Feedback

Open an issue with a description of the problem or a feature suggestion.
