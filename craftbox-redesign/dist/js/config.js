/* ------------------------------------------------------------------
   CraftBox tool config.
   This is the ONLY place tools are defined.
   Add a tool or an option here and the rest of the app picks it up.
------------------------------------------------------------------- */

// Contact details shown in the hero. Leave a value empty ("") to hide that item.
const contact = {
  email: "kp31072008@gmail.com",
  linkedin: "",
  github: "https://github.com/Keyur241"
};

// The groups shown in the sidebar and in the "All tools" section.
const categories = [
  { id: "images", name: "Images", color: "var(--sky)", desc: "Convert, compress and prepare images in your browser." },
  { id: "pdf", name: "PDF", color: "var(--peach)", desc: "Work with PDFs without uploading them anywhere." },
  { id: "more-pdf", name: "More PDF tools", color: "var(--mint)", desc: "Compress, split, rotate, extract and unlock PDFs in your browser." },
  { id: "more-images", name: "More Image tools", color: "var(--lilac)", desc: "Crop, resize, rotate, adjust and clean up images in your browser." },
  { id: "data", name: "Data", color: "#FFE599", desc: "Convert structured data files like CSV and JSON right in your browser." }
];

// Every tool on the site. "accepts" uses lower-case file extensions.
const tools = [
  {
    id: "image-to-pdf",
    name: "Image to PDF",
    category: "images",
    accepts: ["jpg", "png", "webp"],
    multiple: true,
    ordered: true,
    desc: "Combine images into one PDF",
    verb: "Create PDF",
    how: ["Add your images and put them in order", "Choose page size and margins", "Download your PDF"],
    options: [
      { id: "size", label: "Page size", type: "choice", choices: ["A4", "Letter", "Fit to image"], default: "A4" },
      { id: "orient", label: "Orientation", type: "choice", choices: ["Auto", "Portrait", "Landscape"], default: "Auto" },
      { id: "margin", label: "Margin", type: "choice", choices: ["None", "Small", "Medium"], default: "Small" },
      { id: "name", label: "File name", type: "text", default: "images" }
    ]
  },
  {
    id: "image-convert",
    name: "Image Converter",
    category: "images",
    accepts: ["jpg", "png", "webp"],
    multiple: true,
    desc: "Switch between JPG, PNG and WebP",
    verb: "Convert images",
    how: ["Add one or more images", "Choose the format you want", "Download each image or all as a ZIP"],
    options: [
      { id: "format", label: "Convert to", type: "choice", choices: ["JPG", "PNG", "WebP"], default: "PNG" },
      { id: "quality", label: "Quality", type: "range", min: 50, max: 100, default: 90, showIf: { format: ["JPG", "WebP"] } }
    ]
  },
  {
    id: "image-compress",
    name: "Image Compressor",
    category: "images",
    accepts: ["jpg", "png", "webp"],
    multiple: true,
    desc: "Make images smaller",
    verb: "Compress images",
    how: ["Add your images", "Choose quality and maximum size", "See how much you saved and download"],
    options: [
      { id: "quality", label: "Quality", type: "range", min: 40, max: 95, default: 75 },
      { id: "maxw", label: "Maximum width", type: "choice", choices: ["Original", "3840 px", "1920 px", "1280 px"], default: "Original" },
      { id: "format", label: "Output", type: "choice", choices: ["Auto", "JPG", "WebP"], default: "Auto" }
    ]
  },
  {
    id: "pdf-to-images",
    name: "PDF to Images",
    category: "pdf",
    accepts: ["pdf"],
    multiple: false,
    desc: "Turn each PDF page into JPG or PNG",
    verb: "Convert pages",
    how: ["Add your PDF and pick the pages you want", "Choose JPG or PNG and the quality", "Download each image or everything as a ZIP"],
    options: [
      { id: "format", label: "Image format", type: "choice", choices: ["JPG", "PNG"], default: "JPG" },
      { id: "scale", label: "Resolution", type: "choice", choices: ["Standard", "High"], default: "Standard" },
      { id: "quality", label: "JPG quality", type: "range", min: 50, max: 100, default: 90, showIf: { format: "JPG" } }
    ]
  },
  {
    id: "pdf-merge",
    name: "Merge PDFs",
    category: "pdf",
    accepts: ["pdf"],
    multiple: true,
    minFiles: 2,
    ordered: true,
    desc: "Join several PDFs into one",
    verb: "Merge PDFs",
    how: ["Add two or more PDFs", "Put them in the order you want", "Download one merged PDF"],
    options: [
      { id: "name", label: "File name", type: "text", default: "merged" }
    ]
  },
  {
    id: "pdf-compress",
    name: "Compress PDF",
    category: "more-pdf",
    accepts: ["pdf"],
    multiple: false,
    desc: "Make a PDF smaller",
    verb: "Compress PDF",
    how: ["Add the PDF you want to shrink", "Choose a compression level and page resolution", "Download the smaller PDF"],
    options: [
      { id: "level", label: "Compression", type: "choice", choices: ["Balanced", "Strong", "Lossless structure"], default: "Balanced" },
      { id: "dpi", label: "Page resolution", type: "choice", choices: ["150 DPI", "120 DPI", "96 DPI"], default: "120 DPI", showIf: { level: ["Balanced", "Strong"] } },
      { id: "name", label: "File name", type: "text", default: "compressed" }
    ]
  },
  {
    id: "pdf-split",
    name: "Split PDF",
    category: "more-pdf",
    accepts: ["pdf"],
    multiple: false,
    desc: "Split a PDF into separate files",
    verb: "Split PDF",
    how: ["Add your PDF", "Choose how to split it", "Download each part or all as a ZIP"],
    options: [
      { id: "mode", label: "Split mode", type: "choice", choices: ["Every page", "Page ranges", "Chunk size"], default: "Every page" },
      { id: "ranges", label: "Page ranges", type: "text", default: "1-2, 3-end", showIf: { mode: "Page ranges" } },
      { id: "chunk", label: "Pages per file", type: "range", min: 1, max: 25, default: 2, showIf: { mode: "Chunk size" } }
    ]
  },
  {
    id: "pdf-rotate",
    name: "Rotate Pages",
    category: "more-pdf",
    accepts: ["pdf"],
    multiple: false,
    desc: "Turn pages the right way",
    verb: "Rotate pages",
    how: ["Add your PDF", "Pick an angle and the pages to turn", "Download the rotated PDF"],
    options: [
      { id: "angle", label: "Rotation", type: "choice", choices: ["90° clockwise", "180°", "90° counter-clockwise"], default: "90° clockwise" },
      { id: "pages", label: "Pages", type: "choice", choices: ["All pages", "Even pages", "Odd pages", "Custom range"], default: "All pages" },
      { id: "range", label: "Custom pages", type: "text", default: "1-3", showIf: { pages: "Custom range" } },
      { id: "name", label: "File name", type: "text", default: "rotated" }
    ]
  },
  {
    id: "pdf-extract",
    name: "Extract Pages",
    category: "more-pdf",
    accepts: ["pdf"],
    multiple: false,
    desc: "Pull out the pages you need",
    verb: "Extract pages",
    how: ["Add your PDF", "Enter the pages or ranges you want", "Download one PDF or each page separately"],
    options: [
      { id: "pages", label: "Pages to extract", type: "text", default: "1-3" },
      { id: "separate", label: "Output", type: "choice", choices: ["One PDF", "Each page as PDF"], default: "One PDF" },
      { id: "name", label: "File name", type: "text", default: "extracted" }
    ]
  },
  {
    id: "pdf-unlock",
    name: "Unlock PDF",
    category: "more-pdf",
    accepts: ["pdf"],
    multiple: false,
    desc: "Remove a PDF password",
    verb: "Unlock PDF",
    how: ["Add the protected PDF", "Enter its password if you have one", "Download an unlocked copy"],
    options: [
      { id: "password", label: "PDF password", type: "text", default: "" },
      { id: "name", label: "File name", type: "text", default: "unlocked" }
    ]
  },
  {
    id: "image-crop",
    name: "Crop Image",
    category: "more-images",
    accepts: ["jpg", "png", "webp"],
    multiple: false,
    desc: "Cut out the part you want",
    verb: "Crop image",
    how: ["Add one image", "Pick an aspect ratio and drag the crop sliders", "Download the cropped image"],
    options: [
      { id: "aspect", label: "Aspect ratio", type: "choice", choices: ["Free", "1:1", "4:3", "16:9"], default: "Free" },
      { id: "xPct", label: "Left position (%)", type: "range", min: 0, max: 90, default: 0 },
      { id: "yPct", label: "Top position (%)", type: "range", min: 0, max: 90, default: 0 },
      { id: "wPct", label: "Width (%)", type: "range", min: 10, max: 100, default: 80 },
      { id: "hPct", label: "Height (%)", type: "range", min: 10, max: 100, default: 80 }
    ]
  },
  {
    id: "image-resize",
    name: "Resize Image",
    category: "more-images",
    accepts: ["jpg", "png", "webp"],
    multiple: true,
    desc: "Change image dimensions",
    verb: "Resize images",
    how: ["Add one or more images", "Choose a size mode and output format", "Download each image or all as a ZIP"],
    options: [
      { id: "mode", label: "Resize mode", type: "choice", choices: ["Fit inside", "Exact size", "Scale %"], default: "Fit inside" },
      { id: "width", label: "Width in pixels", type: "text", default: "1920", showIf: { mode: ["Fit inside", "Exact size"] } },
      { id: "height", label: "Height in pixels", type: "text", default: "1080", showIf: { mode: ["Fit inside", "Exact size"] } },
      { id: "scale", label: "Scale (%)", type: "range", min: 10, max: 200, default: 100, showIf: { mode: "Scale %" } },
      { id: "format", label: "Output format", type: "choice", choices: ["Keep original", "JPG", "PNG", "WebP"], default: "Keep original" }
    ]
  },
  {
    id: "image-rotate",
    name: "Rotate Image",
    category: "more-images",
    accepts: ["jpg", "png", "webp"],
    multiple: true,
    desc: "Turn images around",
    verb: "Rotate images",
    how: ["Add one or more images", "Choose a rotation and optional flip", "Download each image or all as a ZIP"],
    options: [
      { id: "angle", label: "Rotation", type: "choice", choices: ["90° right", "180°", "90° left"], default: "90° right" },
      { id: "flip", label: "Flip horizontally", type: "choice", choices: ["No", "Yes"], default: "No" }
    ]
  },
  {
    id: "image-adjust",
    name: "Brighten & Adjust",
    category: "more-images",
    accepts: ["jpg", "png", "webp"],
    multiple: true,
    desc: "Fix brightness, contrast and color",
    verb: "Adjust images",
    how: ["Add one or more images", "Nudge brightness, contrast and saturation", "Download each image or all as a ZIP"],
    options: [
      { id: "brightness", label: "Brightness", type: "range", min: -50, max: 50, default: 0 },
      { id: "contrast", label: "Contrast", type: "range", min: -50, max: 50, default: 0 },
      { id: "saturation", label: "Saturation", type: "range", min: -50, max: 50, default: 0 }
    ]
  },
  {
    id: "image-remove-metadata",
    name: "Remove Photo Info",
    category: "more-images",
    accepts: ["jpg", "png", "webp"],
    multiple: true,
    desc: "Remove hidden photo details",
    verb: "Strip metadata",
    how: ["Add one or more photos", "We re-encode each image locally", "Download the clean copies or all as a ZIP"],
    options: []
  },
  {
    id: "csv-to-json",
    name: "CSV to JSON",
    category: "data",
    accepts: ["csv"],
    multiple: true,
    desc: "Turn spreadsheet rows into JSON",
    verb: "Convert to JSON",
    how: ["Add one or more CSV files", "Pick a delimiter, header and number handling", "Download JSON or all files as a ZIP"],
    options: [
      { id: "delimiter", label: "Delimiter", type: "choice", choices: ["Auto-detect", "Comma (,)", "Semicolon (;)", "Tab"], default: "Auto-detect" },
      { id: "header", label: "First row", type: "choice", choices: ["First row is headers", "Array of arrays"], default: "First row is headers" },
      { id: "format", label: "JSON format", type: "choice", choices: ["Pretty (2 spaces)", "Minified"], default: "Pretty (2 spaces)" },
      { id: "parseTypes", label: "Value types", type: "choice", choices: ["Auto (numbers & booleans)", "Keep all as strings"], default: "Auto (numbers & booleans)" }
    ]
  },
  {
    id: "json-to-csv",
    name: "JSON to CSV",
    category: "data",
    accepts: ["json"],
    multiple: true,
    desc: "Turn JSON rows into a CSV table",
    verb: "Convert to CSV",
    how: ["Add one or more JSON files", "Choose delimiter, nesting and header options", "Download CSV or all files as a ZIP"],
    options: [
      { id: "delimiter", label: "Delimiter", type: "choice", choices: ["Comma (,)", "Semicolon (;)", "Tab"], default: "Comma (,)" },
      { id: "flatten", label: "Nested values", type: "choice", choices: ["Flatten nested keys (a.b)", "Stringify nested values"], default: "Flatten nested keys (a.b)" },
      { id: "includeHeader", label: "Header row", type: "choice", choices: ["Include header row", "Values only"], default: "Include header row" }
    ]
  }
];
