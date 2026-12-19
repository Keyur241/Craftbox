/* ============================================================
   CraftBox app
   - one shared file list (never uploaded, never stored)
   - hash router for the homepage and tool pages
   - rendering, drop zones, suggestions, options, theme, toast
============================================================ */

// Rename the site in this one spot. The header badge and page titles follow it.
const BRAND = "CraftBox";

/* ---------- Shared state ---------- */
const state = {
  files: [],              // [{ id, file, type, ext, size, name }]
  homeMessages: [],       // validation messages on the homepage
  toolMessages: [],       // validation messages on a tool page
  route: { name: "home", tool: null }
};

const toolOptions = {};   // saved option values per tool id

// Home directory filters (UI only — never involved in file processing).
const homeFilter = { cat: "all", query: "" };
let toolState = {
  phase: "idle",          // idle | working | done | error
  progress: 0,
  result: null,
  message: "",
  token: 0,
  downloadUrl: ""
};

let fileUid = 0;
let toastTimer = 0;

// The preview overlay is transient: it never outlives the finished tool result.
const PREVIEW_TEXT_LIMIT = 120000;
let previewState = {
  open: false,
  index: 0,
  kind: "file",
  textCache: {},
  objectUrls: []
};

let pdfUi = { fileId: "", pageCount: 0, pages: [], loading: false, error: "", token: 0, capped: false };
let pdfJsPromise = null;
let jsZipPromise = null;
let pdfLibPromise = null;
const pdfDocCache = { fileId: "", doc: null, promise: null };

const TILT_MULS = [-1, 0.6, -0.4, 1, -0.8, 0.5];
const MAX_BYTES = 50 * 1024 * 1024;
const IMAGE_EXTS = ["jpg", "png", "webp"];

const MIME_TO_EXT = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "text/csv": "csv",
  "application/csv": "csv",
  "text/comma-separated-values": "csv",
  "application/json": "json",
  "text/json": "json",
  "application/ld+json": "json"
};

const MESSAGES = {
  mixed: "Add one type of file at a time.",
  unsupported: "This file type isn’t supported yet. Try a PDF, image, CSV or JSON file.",
  tooLarge: "This file is large and may be slow. Files over 50 MB aren’t supported yet.",
  noTool: "Add one more PDF to merge, or remove a file to continue."
};

/* ---------- Icons (simple inline SVG) ---------- */
const ICONS = {
  images: '<rect x="3" y="4" width="18" height="16" rx="2"></rect><circle cx="8.5" cy="9.5" r="1.5"></circle><path d="m21 15-4.5-4.5L7 20"></path>',
  pdf: '<path d="M6 3h8l4 4v14H6z"></path><path d="M14 3v5h5"></path><path d="M9 13h6M9 17h4"></path>',
  "more-pdf": '<path d="M9 3h7l4 4v13H9z"></path><path d="M16 3v5h4"></path><path d="M4 7v14h11"></path><path d="M12 12h5M14.5 9.5v5"></path>',
  "more-images": '<rect x="3" y="6" width="14" height="14" rx="2"></rect><circle cx="7.5" cy="10.5" r="1.5"></circle><path d="m17 16-3.5-3.5L7 19"></path><path d="M20 3v4M18 5h4"></path>',
  data: '<ellipse cx="12" cy="5.5" rx="8" ry="3"></ellipse><path d="M4 5.5v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"></path><path d="M4 11.5v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"></path>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"></rect><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"></rect><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"></rect><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"></rect>',
  "csv-to-json": '<path d="M6 3h8l4 4v14H6z"></path><path d="M14 3v5h5"></path><path d="M9 11h6M9 14h6M9 17h3"></path><path d="M17 12l2 2-2 2"></path>',
  "json-to-csv": '<path d="M6 3h8l4 4v14H6z"></path><path d="M14 3v5h5"></path><path d="m10 11-2 2 2 2M14 11l2 2-2 2"></path><path d="M9 18h6"></path>',
  "pdf-compress": '<path d="M6 3h8l4 4v14H6z"></path><path d="M14 3v5h5"></path><path d="M12 10v6M9 13l3 3 3-3"></path>',
  "pdf-split": '<path d="M6 3h8l4 4v14H6z"></path><path d="M14 3v5h5"></path><path d="M12 12v8" stroke-dasharray="2 2"></path>',
  "pdf-rotate": '<path d="M20 12a8 8 0 1 1-2.3-5.7"></path><path d="M20 4v5h-5"></path>',
  "pdf-extract": '<path d="M6 3h8l4 4v14H6z"></path><path d="M14 3v5h5"></path><path d="M10 13h6M13 10l3 3-3 3"></path>',
  "pdf-unlock": '<rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 7.5-2"></path><path d="M12 15v2"></path>',
  "image-to-pdf": '<path d="M7 3h7l4 4v14H7z"></path><path d="M14 3v5h5"></path><path d="M9 17l2-2 1.5 1.5L15 14l1.5 1.5"></path>',
  "image-convert": '<path d="M4 8h13l-3-3"></path><path d="M20 16H7l3 3"></path>',
  "image-compress": '<path d="M9 4v5H4M15 20v-5h5"></path><path d="M4 20l6-6M20 4l-6 6"></path>',
  "image-crop": '<path d="M6 2v14a2 2 0 0 0 2 2h14"></path><path d="M2 6h14a2 2 0 0 1 2 2v14"></path>',
  "image-resize": '<path d="M4 9V4h5M20 15v5h-5"></path><path d="M4 4l6 6M20 20l-6-6"></path>',
  "image-rotate": '<rect x="4" y="6" width="12" height="12" rx="2"></rect><path d="M18 4v5h-5"></path><path d="M13.5 8.5 18 4"></path>',
  "image-adjust": '<path d="M4 7h9M19 7h1M4 17h3M13 17h7"></path><circle cx="16" cy="7" r="2.2"></circle><circle cx="10" cy="17" r="2.2"></circle>',
  "image-remove-metadata": '<rect x="4" y="5" width="16" height="14" rx="2"></rect><path d="M9 10h6M9 14h4"></path><path d="M3 3l18 18"></path>',
  "pdf-to-images": '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"></path>',
  "pdf-merge": '<path d="M4 3h7l3 3v9H4z"></path><path d="M9 9h8l3 3v9H9z"></path>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"></path><path d="M4 16v3h16v-3"></path>',
  paste: '<rect x="7" y="4" width="10" height="16" rx="2"></rect><path d="M9 4V3h6v1M10 10h4M10 14h4"></path>',
  close: '<path d="M6 6l12 12M18 6L6 18"></path>',
  chevron: '<path d="m6 9 6 6 6-6"></path>',
  arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"></path>',
  download: '<path d="M12 4v11M7 10l5 5 5-5"></path><path d="M5 20h14"></path>',
  up: '<path d="m6 15 6-6 6 6"></path>',
  down: '<path d="m6 9 6 6 6-6"></path>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"></path>',
  home: '<path d="M3 10.5 12 3l9 7.5"></path><path d="M5 9.5V21h14V9.5"></path><path d="M10 21v-6h4v6"></path>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"></path><circle cx="12" cy="12" r="3"></circle>',
  mail: '<path d="M4 6h16v12H4z"></path><path d="m22 7-10 7L2 7"></path>',
  linkedin: '<path d="M6 9v8"></path><circle cx="6" cy="6" r="1"></circle><path d="M10 17v-5c0-1.7 1.3-3 3-3s3 1.3 3 3v5"></path><path d="M10 9v8"></path>',
  github: '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65S8.93 17.38 9 18v4"></path><path d="M9 18c-4.51 2-5-2-7-2"></path>',
  shield: '<path d="M12 3 5 6v5c0 4.4 3 8 7 10 4-2 7-5.6 7-10V6z"></path><path d="m9 12 2 2 4-4"></path>',
  search: '<circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path>',
  check: '<path d="m5 12 4 4L19 6"></path>',
  alert: '<path d="M12 3 2 21h20z"></path><path d="M12 9v5M12 17.5v.5"></path>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"></path>',
  cloud: '<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1 .5 9z"></path><path d="M12 12v6M9.5 14.5 12 12l2.5 2.5"></path>'
};

function icon(name, size) {
  const body = ICONS[name] || ICONS.pdf;
  const px = size || 24;
  return '<svg viewBox="0 0 24 24" width="' + px + '" height="' + px + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + "</svg>";
}

/* ---------- Small helpers ---------- */
function tilt(index, kind) {
  const k = kind || "card";
  const max = k === "deco" ? "var(--tilt-deco)" : (k === "ui" ? "var(--tilt-ui)" : "var(--tilt-card)");
  const m = TILT_MULS[index % TILT_MULS.length];
  return "calc(" + max + " * " + m + ")";
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + " B";
  const kb = bytes / 1024;
  if (kb < 1024) return Math.round(kb) + " KB";
  return (kb / 1024).toFixed(1) + " MB";
}

function toolById(id) {
  return tools.find(function (tool) { return tool.id === id; }) || null;
}

function builtTools(list) {
  return (list || tools).filter(function (tool) { return !tool.soon; });
}

function soonTools(list) {
  return (list || tools).filter(function (tool) { return tool.soon; });
}

function categoryById(id) {
  return categories.find(function (cat) { return cat.id === id; }) || null;
}

function categoryOf(tool) {
  return categories.find(function (cat) { return cat.id === tool.category; }) ||
    { id: "images", name: "Tools", color: "var(--mint)" };
}

// The broad directory tabs group the five categories into three buckets.
function tabCategoryIds(tab) {
  if (tab === "images") return ["images", "more-images"];
  if (tab === "pdf") return ["pdf", "more-pdf"];
  if (tab === "data") return ["data"];
  return categories.map(function (cat) { return cat.id; });
}

// The three top-level groups used on the homepage and the All Tools directory.
const TOOL_BUCKETS = [
  { id: "images", name: "Images", desc: "Convert and edit images", icon: "images" },
  { id: "pdf", name: "PDF", desc: "Organize and edit PDFs", icon: "pdf" },
  { id: "data", name: "Data", desc: "Convert CSV and JSON", icon: "data" }
];

function bucketOfCategory(categoryId) {
  for (let i = 0; i < TOOL_BUCKETS.length; i += 1) {
    if (tabCategoryIds(TOOL_BUCKETS[i].id).indexOf(categoryId) !== -1) return TOOL_BUCKETS[i];
  }
  return TOOL_BUCKETS[0];
}

function bucketAllTools(bucketId) {
  const ids = tabCategoryIds(bucketId);
  return tools.filter(function (tool) { return ids.indexOf(tool.category) !== -1; });
}

function bucketTools(bucketId) {
  return builtTools(bucketAllTools(bucketId));
}

function toolMatchesQuery(tool, query) {
  if (!query) return true;
  const haystack = (tool.name + " " + tool.desc + " " + categoryOf(tool).name).toLowerCase();
  return haystack.indexOf(query.toLowerCase()) !== -1;
}

function plural(count, singular, pluralWord) {
  return count + " " + (count === 1 ? singular : (pluralWord || singular + "s"));
}

const SIDEBAR_KEY = "filepress-sidebar-collapsed";

function sidebarIsCollapsed() {
  try { return localStorage.getItem(SIDEBAR_KEY) === "1"; } catch (error) { return false; }
}

function saveSidebarCollapsed(collapsed) {
  try { localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0"); } catch (error) { /* storage may be blocked */ }
}

function acceptsLabel(tool) {
  const labels = tool.accepts.map(function (ext) { return ext.toUpperCase(); });
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return labels[0] + " or " + labels[1];
  return labels.slice(0, -1).join(", ") + " or " + labels[labels.length - 1];
}

/* ---------- File detection and tool matching ---------- */
function detectFile(file) {
  const mime = (file.type || "").toLowerCase();
  let ext = MIME_TO_EXT[mime] || "";

  if (!ext) {
    const match = file.name.toLowerCase().match(/\.([a-z0-9]+)$/);
    if (match) ext = match[1] === "jpeg" ? "jpg" : match[1];
  }

  if (ext === "pdf") return { type: "pdf", ext: "pdf" };
  if (IMAGE_EXTS.indexOf(ext) !== -1) return { type: "image", ext: ext };
  if (ext === "csv") return { type: "data", ext: "csv" };
  if (ext === "json") return { type: "data", ext: "json" };
  return null;
}

function makeEntry(file, detected) {
  fileUid += 1;
  return {
    id: "file-" + fileUid,
    file: file,
    type: detected.type,
    ext: detected.ext,
    size: file.size,
    name: file.name,
    thumbUrl: getThumbnail(file, detected)
  };
}

/* ---------- Thumbnails ---------- */
function getThumbnail(file, detected) {
  // Images get a real preview. PDFs get a placeholder tile in the renderer.
  if (detected.type === "image") {
    try {
      return URL.createObjectURL(file);
    } catch (error) {
      return "";
    }
  }
  return "";
}

function revokeThumb(entry) {
  if (entry && entry.thumbUrl) {
    try { URL.revokeObjectURL(entry.thumbUrl); } catch (error) { /* ignore */ }
    entry.thumbUrl = "";
  }
}

function revokeAllThumbs() {
  state.files.forEach(revokeThumb);
}

function filesMatchTool(tool, files) {
  if (!files.length || !tool.accepts) return false;
  return files.every(function (entry) {
    return tool.accepts.indexOf(entry.ext) !== -1;
  });
}

function filesCountOk(tool, files) {
  if (!files.length) return false;
  if (!tool.multiple && files.length > 1) return false;
  if (tool.minFiles && files.length < tool.minFiles) return false;
  return true;
}

function toolFits(tool, files) {
  return filesMatchTool(tool, files) && filesCountOk(tool, files);
}

function fittingTools(files) {
  if (!files.length) return [];
  return builtTools().filter(function (tool) { return toolFits(tool, files); });
}

// After a file is added, lead with the actions people most often want for
// that kind of file, then fill the remaining slots with other fitting tools.
const PRIORITY_ACTIONS = {
  pdf: ["pdf-to-images", "pdf-merge", "pdf-split"],
  image: ["image-to-pdf", "image-convert", "image-compress"],
  csv: ["csv-to-json"],
  json: ["json-to-csv"]
};

function suggestedTools(files) {
  const fits = fittingTools(files);
  if (!fits.length) return [];
  const first = files[0];
  const key = first.type === "data" ? first.ext : first.type;
  const priority = PRIORITY_ACTIONS[key] || [];
  const picked = [];

  priority.forEach(function (id) {
    const tool = findToolIn(fits, id);
    if (tool && picked.indexOf(tool) === -1 && picked.length < 3) picked.push(tool);
  });
  fits.forEach(function (tool) {
    if (picked.length < 3 && picked.indexOf(tool) === -1) picked.push(tool);
  });
  return picked;
}

function findToolIn(list, id) {
  for (let i = 0; i < list.length; i += 1) {
    if (list[i].id === id) return list[i];
  }
  return null;
}

/* ---------- Brand, contact menu, theme, toast ---------- */
function renderBrand() {
  const name = document.getElementById("brand-name");
  const logo = document.getElementById("brand-logo");
  if (name) name.textContent = BRAND;
  if (logo) logo.setAttribute("aria-label", BRAND + " home");
}

// Highlight the nav link that matches the current route.
function syncNav() {
  const onHome = !!(state.route && state.route.name === "home");
  document.querySelectorAll(".nav-link[data-nav]").forEach(function (link) {
    const isHome = link.getAttribute("data-nav") === "home";
    const active = onHome ? isHome : !isHome;
    link.classList.toggle("is-active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function closeMobileSidebar() {
  document.body.classList.remove("sidebar-open");
  const backdrop = document.querySelector(".sidebar-backdrop");
  if (backdrop) backdrop.setAttribute("aria-hidden", "true");
}

function openMobileSidebar() {
  document.body.classList.add("sidebar-open");
  const backdrop = document.querySelector(".sidebar-backdrop");
  if (backdrop) backdrop.setAttribute("aria-hidden", "false");
  const panel = document.getElementById("home-sidebar");
  if (panel) {
    const first = panel.querySelector("a, button");
    if (first) { try { first.focus({ preventScroll: true }); } catch (error) { first.focus(); } }
  }
}

function bindContactMenu() {
  const wrap = document.getElementById("contact-wrap");
  const btn = wrap ? wrap.querySelector('[data-action="toggle-contact"]') : null;
  const menu = document.getElementById("contact-menu");
  if (!wrap || !btn || !menu) return;

  const canHover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function setOpen(open) {
    wrap.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", String(open));
    menu.hidden = !open;
  }

  if (canHover) {
    wrap.addEventListener("mouseenter", function () { setOpen(true); });
    wrap.addEventListener("mouseleave", function () {
      if (!wrap.contains(document.activeElement)) setOpen(false);
    });
  }

  menu.addEventListener("click", function () { closeContactMenu(); });

  wrap.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeContactMenu();
      btn.focus();
    }
  });
}

document.addEventListener("keydown", function (event) {
  if (previewState.open) {
    if (event.key === "Escape") {
      event.preventDefault();
      closePreview();
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const tag = event.target && event.target.tagName;
      const inCode = event.target && event.target.closest && event.target.closest(".preview-pre");
      if (previewFiles().length > 1 && tag !== "INPUT" && tag !== "TEXTAREA" && !inCode) {
        event.preventDefault();
        switchPreview(event.key === "ArrowLeft" ? -1 : 1);
        return;
      }
    }
  }

  if (event.key === "Escape") {
    if (document.body.classList.contains("sidebar-open")) {
      closeMobileSidebar();
      const opener = document.querySelector('[data-action="open-mobile-sidebar"]');
      if (opener) opener.focus();
    }
    const wrap = document.getElementById("contact-wrap");
    if (wrap && wrap.classList.contains("is-open")) {
      closeContactMenu();
      const btn = wrap.querySelector('[data-action="toggle-contact"]');
      if (btn) btn.focus();
    }
  }
});

window.addEventListener("beforeunload", function () { closePreview(false); });

function closeAllMenus() {
  closeContactMenu();
}

function closeContactMenu() {
  const wrap = document.getElementById("contact-wrap");
  const btn = wrap ? wrap.querySelector('[data-action="toggle-contact"]') : null;
  const menu = document.getElementById("contact-menu");
  if (btn) btn.setAttribute("aria-expanded", "false");
  if (menu) menu.hidden = true;
  if (wrap) wrap.classList.remove("is-open");
}

function toggleContactMenu() {
  const wrap = document.getElementById("contact-wrap");
  const btn = wrap ? wrap.querySelector('[data-action="toggle-contact"]') : null;
  const menu = document.getElementById("contact-menu");
  if (!wrap || !btn || !menu) return;
  const canHover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const open = canHover ? true : menu.hidden;
  btn.setAttribute("aria-expanded", String(open));
  menu.hidden = !open;
  wrap.classList.toggle("is-open", open);
}

function updateThemeButton() {
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  btn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  btn.title = dark ? "Switch to light theme" : "Switch to dark theme";
}

function toggleTheme() {
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  const next = dark ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  try {
    localStorage.setItem("filepress-theme", next);
  } catch (error) {
    /* Theme still works for this visit. */
  }
  updateThemeButton();
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(function () {
    toast.classList.remove("is-visible");
  }, 2500);
}

/* ---------- File picker and paste ---------- */
const MIME_FOR_EXT = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  csv: "text/csv",
  json: "application/json"
};

function openFilePicker() {
  const input = document.getElementById("file-input");
  const tool = state.route.name === "tool" ? state.route.tool : null;

  if (tool) {
    const extensions = [];
    const mimes = [];
    tool.accepts.forEach(function (ext) {
      extensions.push("." + ext);
      if (ext === "jpg") extensions.push(".jpeg");
      if (mimes.indexOf(MIME_FOR_EXT[ext]) === -1) mimes.push(MIME_FOR_EXT[ext]);
    });
    input.accept = extensions.concat(mimes).join(",");
    input.multiple = Boolean(tool.multiple);
  } else {
    input.accept = ".pdf,.jpg,.jpeg,.png,.webp,.csv,.json,application/pdf,image/jpeg,image/png,image/webp,text/csv,application/json";
    input.multiple = true;
  }

  input.value = "";
  input.click();
}

function addCurrentFiles(files) {
  if (state.route.name === "tool") addToolFiles(files);
  else addHomeFiles(files);
}

async function pasteFromClipboard() {
  try {
    if (!navigator.clipboard || !navigator.clipboard.read) throw new Error("No clipboard read");
    const items = await navigator.clipboard.read();
    const pasted = [];

    for (let i = 0; i < items.length; i += 1) {
      const type = items[i].types.find(function (kind) {
        return MIME_TO_EXT[kind] || kind.indexOf("image/") === 0;
      });
      if (type) {
        const blob = await items[i].getType(type);
        const ext = MIME_TO_EXT[type] || "png";
        const baseName = ext === "pdf" ? "pasted-file.pdf" : "pasted-image." + ext;
        pasted.push(new File([blob], baseName, { type: type }));
      }
    }

    if (!pasted.length) {
      showToast("No image found on the clipboard. Press Ctrl V to paste a file.");
      return;
    }
    addCurrentFiles(pasted);
  } catch (error) {
    showToast("Press Ctrl V to paste a file from your clipboard.");
  }
}

/* ---------- Adding, removing and clearing files ---------- */
function addHomeFiles(fileList) {
  const incoming = Array.prototype.slice.call(fileList);
  const messages = new Set();
  const existingType = state.files.length ? state.files[0].type : "";
  let expected = existingType;
  const added = [];

  incoming.forEach(function (file) {
    const detected = detectFile(file);
    if (!detected) {
      messages.add(MESSAGES.unsupported);
      return;
    }
    if (file.size > MAX_BYTES) {
      messages.add(MESSAGES.tooLarge);
      return;
    }
    const type = expected || detected.type;
    if (detected.type !== type) {
      messages.add(MESSAGES.mixed);
      return;
    }
    expected = type;
    added.push(makeEntry(file, detected));
  });

  if (added.length) state.files = state.files.concat(added);
  if (messages.size) state.homeMessages = Array.from(messages);
  else if (added.length) state.homeMessages = [];

  // Stay on the homepage and surface the most relevant actions for the
  // detected file type. Choosing one opens that tool with the files loaded.
  refreshHome();
}

function addToolFiles(fileList) {
  const tool = state.route.tool;
  if (!tool) return;

  const incoming = Array.prototype.slice.call(fileList);
  const messages = new Set();
  const existingType = state.files.length ? state.files[0].type : "";
  let expected = existingType;
  const added = [];

  incoming.forEach(function (file) {
    const detected = detectFile(file);
    if (!detected) {
      messages.add(MESSAGES.unsupported);
      return;
    }
    if (file.size > MAX_BYTES) {
      messages.add(MESSAGES.tooLarge);
      return;
    }
    if (tool.accepts.indexOf(detected.ext) === -1) {
      if (tool.id === "image-to-pdf") {
        messages.add("Image to PDF only takes images. Remove the PDF or pick another tool.");
      } else if (tool.id === "pdf-merge") {
        messages.add("Merge PDFs only takes PDF files. Remove the image or pick another tool.");
      } else {
        messages.add(tool.name + " works with " + acceptsLabel(tool) + " files only.");
      }
      return;
    }
    const type = expected || detected.type;
    if (detected.type !== type) {
      messages.add(MESSAGES.mixed);
      return;
    }
    if (!tool.multiple && state.files.length + added.length >= 1) {
      messages.add(tool.name + " takes one file at a time. Remove the extra file to continue.");
      return;
    }
    expected = type;
    added.push(makeEntry(file, detected));
  });

  if (added.length) state.files = state.files.concat(added);
  if (messages.size) state.toolMessages = Array.from(messages);
  else if (added.length) state.toolMessages = [];

  refreshTool();
}

function removeFile(id) {
  const entry = state.files.find(function (item) { return item.id === id; });
  if (entry) revokeThumb(entry);
  if (entry && pdfUi.fileId === entry.id) { resetPdfUi(); destroyPdfDocCache(); }
  state.files = state.files.filter(function (item) { return item.id !== id; });
  state.homeMessages = [];
  state.toolMessages = [];
  resetToolPhase();
  refreshCurrent();
}

function resetPdfUi() {
  pdfUi.token += 1;
  // revoke page thumbs
  if (pdfUi.pages && pdfUi.pages.length) {
    pdfUi.pages.forEach(function (p) {
      if (p.thumbUrl) { try { URL.revokeObjectURL(p.thumbUrl); } catch (e) {} }
    });
  }
  pdfUi = { fileId: "", pageCount: 0, pages: [], loading: false, error: "", token: pdfUi.token, capped: false };
}

function clearAllFiles() {
  revokeAllThumbs();
  resetPdfUi();
  destroyPdfDocCache();
  state.files = [];
  state.homeMessages = [];
  state.toolMessages = [];
  resetToolPhase();
  refreshCurrent();
}

function refreshCurrent() {
  if (state.route.name === "tool") refreshTool();
  else refreshHome();
}

function resetToolPhase() {
  closePreview(false);
  const nextToken = toolState.token + 1;
  revokeDownload();
  toolState = {
    phase: "idle",
    progress: 0,
    result: null,
    message: "",
    token: nextToken,
    downloadUrl: "",
    resultFiles: null
  };
}

function revokeDownload() {
  if (toolState.downloadUrl) {
    URL.revokeObjectURL(toolState.downloadUrl);
    toolState.downloadUrl = "";
  }
  if (toolState.resultFiles && toolState.resultFiles.length) {
    toolState.resultFiles.forEach(function (f) {
      if (f.url) { try { URL.revokeObjectURL(f.url); } catch (e) {} }
    });
  }
  toolState.resultFiles = null;
}

/* ---------- Shared render pieces ---------- */
function stepStrip(labels, activeIndex) {
  const items = labels.map(function (label, index) {
    const status = index < activeIndex ? "is-complete" : index === activeIndex ? "is-current" : "is-upcoming";
    const text = String(label).replace(/^\d+\s*/, "").toUpperCase();
    return '<li class="step ' + status + '"' + (index === activeIndex ? ' aria-current="step"' : "") + ">" +
      '<span class="step-num">' + (index + 1) + "</span>" +
      '<span class="step-label">' + escapeHtml(text) + "</span>" +
    "</li>";
  });
  return '<ol class="stepper" aria-label="Steps">' + items.join("") + "</ol>";
}

function messagesHtml(messages) {
  if (!messages || !messages.length) return "";
  return '<div class="notices" role="alert">' + messages.map(function (message) {
    return '<p class="notice"><span class="notice-icon" aria-hidden="true">' + icon("alert", 14) + "</span>" +
      "<span>" + escapeHtml(message) + "</span></p>";
  }).join("") + "</div>";
}

function fileStickerHtml(entry, index, options) {
  const opts = options || {};
  const name = escapeHtml(entry.name);
  const showThumb = Boolean(opts.showThumb);
  const total = opts.total || 1;

  let thumb;
  if (showThumb && entry.type === "image" && entry.thumbUrl) {
    thumb = '<span class="file-thumb">' +
      '<img src="' + escapeHtml(entry.thumbUrl) + '" alt="" loading="lazy" decoding="async">' +
    "</span>";
  } else if (entry.type === "data") {
    const isJson = entry.ext === "json";
    thumb = '<span class="file-thumb file-thumb--doc" data-cat="data">' +
      icon(isJson ? "json-to-csv" : "csv-to-json", 24) +
      '<span class="file-thumb-tag">' + (isJson ? "JSON" : "CSV") + "</span>" +
    "</span>";
  } else if (entry.type === "pdf") {
    thumb = '<span class="file-thumb file-thumb--doc" data-cat="pdf">' +
      icon("pdf", 24) + '<span class="file-thumb-tag">PDF</span>' +
    "</span>";
  } else {
    thumb = '<span class="file-thumb file-thumb--doc" data-cat="images">' +
      icon("images", 24) + '<span class="file-thumb-tag">' + escapeHtml(entry.ext.toUpperCase()) + "</span>" +
    "</span>";
  }

  const meta = escapeHtml(entry.ext.toUpperCase()) + " · " + formatBytes(entry.size);
  const pages = entry.pageCount
    ? '<span class="file-pages">' + escapeHtml(plural(entry.pageCount, "page")) + "</span>"
    : "";

  const order = opts.reorder ? '<span class="file-order" aria-hidden="true">' + (index + 1) + "</span>" : "";

  let move = "";
  if (opts.reorder) {
    const first = index === 0;
    const last = index === total - 1;
    move = '<button type="button" class="icon-btn" data-action="move-file" data-id="' + entry.id + '" data-dir="-1" aria-label="Move ' + name + ' earlier" title="Move earlier"' + (first ? " disabled" : "") + ">" + icon("arrowLeft", 16) + "</button>" +
      '<button type="button" class="icon-btn" data-action="move-file" data-id="' + entry.id + '" data-dir="1" aria-label="Move ' + name + ' later" title="Move later"' + (last ? " disabled" : "") + ">" + icon("arrowRight", 16) + "</button>";
  }

  return '<article class="file-card"' + (opts.reorder ? ' draggable="true"' : "") + ' data-file-id="' + entry.id + '">' +
    order +
    thumb +
    '<span class="file-info">' +
      '<span class="file-name" title="' + name + '">' + name + "</span>" +
      '<span class="file-meta">' + meta + "</span>" +
      pages +
    "</span>" +
    '<span class="file-actions">' + move +
      '<button type="button" class="icon-btn icon-btn--danger" data-action="remove-file" data-id="' + entry.id + '" aria-label="Remove ' + name + '" title="Remove">' + icon("close", 16) + "</button>" +
    "</span>" +
  "</article>";
}

function toolSticker(tool, index, small) {
  const cat = categoryOf(tool);
  return '<a class="tool-card' + (small ? " tool-card--compact" : "") + '" href="#/tool/' + tool.id + '">' +
    '<span class="tool-chip" data-cat="' + cat.id + '">' + icon(tool.id, 22) + "</span>" +
    '<span class="tool-body">' +
      '<span class="tool-name">' + escapeHtml(tool.name) + "</span>" +
      '<span class="tool-desc">' + escapeHtml(tool.desc) + "</span>" +
    "</span>" +
    '<span class="tool-arrow" aria-hidden="true">' + icon("arrowRight", 18) + "</span>" +
  "</a>";
}

function categoryCardHtml(bucket) {
  const count = bucketTools(bucket.id).length;
  return '<a class="category-card category-card--' + bucket.id + '" href="#/tools/' + bucket.id + '">' +
    '<span class="category-card-top">' +
      '<span class="category-card-icon" aria-hidden="true">' + icon(bucket.icon, 26) + "</span>" +
      '<span class="category-card-arrow" aria-hidden="true">' + icon("arrowRight", 18) + "</span>" +
    "</span>" +
    '<span class="category-card-body">' +
      '<span class="category-card-name">' + escapeHtml(bucket.name) + "</span>" +
      '<span class="category-card-desc">' + escapeHtml(bucket.desc) + "</span>" +
    "</span>" +
    '<span class="category-card-meta">' + count + (count === 1 ? " tool" : " tools") + "</span>" +
  "</a>";
}

function popularToolsHtml() {
  return ["image-to-pdf", "pdf-merge", "image-convert"].map(function (id, index) {
    const tool = toolById(id);
    return tool ? toolSticker(tool, index) : "";
  }).join("");
}

function footerHtml() {
  return '<footer class="site-footer">' +
    '<div class="footer-inner">' +
      '<span class="footer-shield" aria-hidden="true">' + icon("shield", 20) + "</span>" +
      "<p><strong>100% client-side processing.</strong> Your files never leave this device.</p>" +
    "</div>" +
  "</footer>";
}

/* ---------- Tool sidebar ---------- */
function sidebarToList(bucket, currentId, openBucketId) {
  const categoryTools = bucketAllTools(bucket.id);
  const ready = builtTools(categoryTools);
  const coming = soonTools(categoryTools);
  if (!ready.length && !coming.length) return "";

  const panelId = "side-panel-" + bucket.id;
  const isOpen = openBucketId === bucket.id;

  const readyList = ready.map(function (tool) {
    const current = tool.id === currentId;
    return '<li><a class="sidebar-link' + (current ? " is-current" : "") + '" href="#/tool/' + tool.id + '"' +
      (current ? ' aria-current="page"' : "") + ">" + escapeHtml(tool.name) + "</a></li>";
  }).join("");

  const comingList = coming.map(function (tool) {
    return '<li><button type="button" class="sidebar-link sidebar-link--soon" data-action="soon-tool" data-name="' + escapeHtml(tool.name) + '">' +
      '<span>' + escapeHtml(tool.name) + '</span><span class="soon-tag">Soon</span>' +
    "</button></li>";
  }).join("");

  return '<div class="sidebar-group">' +
    '<button type="button" class="sidebar-cat" data-action="toggle-category" data-category="' + bucket.id + '"' +
      ' aria-expanded="' + (isOpen ? "true" : "false") + '" aria-controls="' + panelId + '">' +
      '<span class="sidebar-cat-label">' +
        '<span class="sidebar-cat-icon" data-cat="' + bucket.id + '">' + icon(bucket.icon, 16) + "</span>" +
        '<span class="sidebar-cat-name">' + escapeHtml(bucket.name) + "</span>" +
      "</span>" +
      '<span class="sidebar-cat-right">' +
        '<span class="sidebar-count">' + ready.length + "</span>" +
        '<span class="sidebar-chev" aria-hidden="true">' + icon("chevron", 14) + "</span>" +
      "</span>" +
    "</button>" +
    '<div class="sidebar-panel' + (isOpen ? " is-open" : "") + '" id="' + panelId + '"' + (isOpen ? "" : " inert") + ">" +
      '<ul class="sidebar-list">' + readyList + comingList + "</ul>" +
    "</div>" +
  "</div>";
}

function sidebarHtml() {
  const collapsed = sidebarIsCollapsed();
  const currentTool = state.route && state.route.name === "tool" ? state.route.tool : null;
  const currentId = currentTool ? currentTool.id : "";
  const openBucketId = currentTool ? bucketOfCategory(currentTool.category).id : "";

  const toggle = '<button type="button" class="sidebar-collapse" data-action="toggle-sidebar" aria-expanded="' + (collapsed ? "false" : "true") + '" aria-controls="home-sidebar" aria-label="' + (collapsed ? "Expand tool list" : "Collapse tool list") + '" title="' + (collapsed ? "Expand tool list" : "Collapse tool list") + '">' + icon("chevron", 16) + "</button>";

  const onHome = !!(state.route && state.route.name === "home");
  const homeLink = '<a class="sidebar-home' + (onHome ? " is-current" : "") + '" href="#/"' + (onHome ? ' aria-current="page"' : "") + ">" +
    icon("home", 18) + "<span>Home</span></a>";
  const allLink = '<a class="sidebar-all" href="#/tools">' + icon("grid", 16) + "<span>All tools</span></a>";

  return '<aside class="sidebar' + (collapsed ? " is-collapsed" : "") + '" id="home-sidebar" aria-label="Tools">' +
    '<div class="sidebar-head">' +
      '<span class="sidebar-title">Tools</span>' +
      toggle +
    "</div>" +
    '<div class="sidebar-body">' +
      homeLink +
      allLink +
      TOOL_BUCKETS.map(function (bucket) { return sidebarToList(bucket, currentId, openBucketId); }).join("") +
    "</div>" +
  "</aside>";
}

function applySidebarCollapsed(collapsed) {
  const app = document.getElementById("app");
  const nav = document.getElementById("home-sidebar");
  if (!app || !nav) return;

  nav.classList.toggle("is-collapsed", collapsed);
  app.classList.toggle("sidebar-collapsed", collapsed);

  const label = collapsed ? "Expand tool list" : "Collapse tool list";
  nav.querySelectorAll('[data-action="toggle-sidebar"]').forEach(function (button) {
    button.setAttribute("aria-expanded", collapsed ? "false" : "true");
    button.setAttribute("aria-label", label);
    button.setAttribute("title", label);
  });
  saveSidebarCollapsed(collapsed);
}

function toggleSidebar() {
  // On narrow screens the sidebar is a drawer: the toggle closes it.
  if (window.matchMedia && window.matchMedia("(max-width: 900px)").matches) {
    closeMobileSidebar();
    return;
  }
  const nav = document.getElementById("home-sidebar");
  if (!nav) return;
  applySidebarCollapsed(!nav.classList.contains("is-collapsed"));
}

function setSidebarCategory(categoryId, open) {
  const nav = document.getElementById("home-sidebar");
  if (!nav) return;

  nav.querySelectorAll(".sidebar-cat").forEach(function (button) {
    const panelId = button.getAttribute("aria-controls");
    const panel = panelId ? document.getElementById(panelId) : null;
    const shouldOpen = open && button.getAttribute("data-category") === categoryId;

    button.setAttribute("aria-expanded", shouldOpen ? "true" : "false");
    if (panel) {
      panel.classList.toggle("is-open", shouldOpen);
      if (shouldOpen) panel.removeAttribute("inert");
      else panel.setAttribute("inert", "");
    }
  });
}

function toggleSidebarCategory(categoryId) {
  const button = document.querySelector('#home-sidebar .sidebar-cat[data-category="' + categoryId + '"]');
  if (!button) return;
  setSidebarCategory(categoryId, button.getAttribute("aria-expanded") !== "true");
}

function openSidebarCategory(categoryId) {
  applySidebarCollapsed(false);
  setSidebarCategory(categoryId, true);
}

/* ---------- Homepage ---------- */
function homeTabsHtml() {
  const tabs = [{ id: "all", label: "All" }].concat(TOOL_BUCKETS.map(function (bucket) {
    return { id: bucket.id, label: bucket.name };
  }));
  return tabs.map(function (tab) {
    const count = tab.id === "all" ? builtTools().length : bucketTools(tab.id).length;
    const active = homeFilter.cat === tab.id;
    return '<button type="button" class="tab' + (active ? " is-active" : "") + '" role="tab" aria-selected="' + (active ? "true" : "false") + '" aria-controls="tool-groups" data-action="home-tab" data-cat="' + tab.id + '">' +
      tab.label + '<span class="tab-count">' + count + "</span>" +
    "</button>";
  }).join("");
}

function homeGridHtml() {
  const query = homeFilter.query.trim();
  const buckets = homeFilter.cat === "all"
    ? TOOL_BUCKETS
    : TOOL_BUCKETS.filter(function (bucket) { return bucket.id === homeFilter.cat; });

  function emptyState() {
    return '<div class="empty-state">' +
      '<span class="empty-icon" aria-hidden="true">' + icon("search", 26) + "</span>" +
      "<p>No tools match " + (query ? "“" + escapeHtml(query) + "”" : "this filter") + ".</p>" +
      '<button type="button" class="btn btn--ghost" data-action="reset-tools">Show all tools</button>' +
    "</div>";
  }

  const groups = buckets.map(function (bucket) {
    const list = bucketTools(bucket.id).filter(function (tool) { return toolMatchesQuery(tool, query); });
    if (!list.length) return "";
    return '<section class="tool-group" aria-labelledby="group-' + bucket.id + '">' +
      '<div class="tool-group-head">' +
        '<h2 class="tool-group-title" id="group-' + bucket.id + '">' +
          '<span class="tool-group-icon" data-cat="' + bucket.id + '" aria-hidden="true">' + icon(bucket.icon, 16) + "</span>" +
          escapeHtml(bucket.name) +
        "</h2>" +
        '<span class="tool-group-count">' + list.length + (list.length === 1 ? " tool" : " tools") + "</span>" +
      "</div>" +
      '<div class="tool-grid">' + list.map(function (tool, index) { return toolSticker(tool, index); }).join("") + "</div>" +
    "</section>";
  }).join("");

  return groups || emptyState();
}

/* ---------- Homepage intro (once per session) ---------- */
function shouldPlayIntro() {
  if (!state.route || state.route.name !== "home") return false;
  try {
    if (sessionStorage.getItem("craftbox-intro-seen") === "1") return false;
  } catch (error) { /* ignore */ }
  try {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  } catch (error) { /* ignore */ }
  return true;
}

function markIntroPlayed() {
  try { sessionStorage.setItem("craftbox-intro-seen", "1"); } catch (error) { /* ignore */ }
}

function dismissIntro() {
  const el = document.getElementById("intro-overlay");
  document.body.classList.remove("intro-open");
  if (!el) return;
  el.classList.add("is-leaving");
  window.setTimeout(function () { if (el && el.parentNode) el.parentNode.removeChild(el); }, 260);
}

function introOverlayHtml() {
  // Branded 800ms sequence: cube -> wordmark -> arrows -> file icons -> fade out.
  return '<div class="intro-overlay" id="intro-overlay" aria-hidden="true">' +
    '<div class="intro-stage">' +
      '<div class="intro-brand">' +
        '<div class="intro-cube">' +
          '<svg viewBox="0 0 64 64" width="72" height="72" focusable="false">' +
            '<defs>' +
              '<linearGradient id="introTop" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.92"/><stop offset="100%" stop-color="#D9E8F5" stop-opacity="0.55"/></linearGradient>' +
              '<linearGradient id="introL" x1="0%" y1="0%" x2="30%" y2="100%"><stop offset="0%" stop-color="#E8F4FC" stop-opacity="0.72"/><stop offset="100%" stop-color="#B9D8EE" stop-opacity="0.42"/></linearGradient>' +
              '<linearGradient id="introR" x1="0%" y1="0%" x2="60%" y2="100%"><stop offset="0%" stop-color="#D4E8F7" stop-opacity="0.66"/><stop offset="100%" stop-color="#A8CBE6" stop-opacity="0.38"/></linearGradient>' +
            "</defs>" +
            '<path d="M32 10 L52 20 L32 30 L12 20 Z" fill="url(#introTop)" stroke="#FFFFFF" stroke-width="1.2" stroke-linejoin="round"/>' +
            '<path d="M12 20 L32 30 L32 52 L12 42 Z" fill="url(#introL)" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="1.1" stroke-linejoin="round"/>' +
            '<path d="M32 30 L52 20 L52 42 L32 52 Z" fill="url(#introR)" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="1.1" stroke-linejoin="round"/>' +
            '<path d="M32 30 L32 52" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round"/>' +
            '<path d="M32 18 L38 21 L32 24 L26 21 Z" fill="#34434D" fill-opacity="0.18"/>' +
          "</svg>" +
        "</div>" +
        '<div class="intro-wordmark">CraftBox</div>' +
      "</div>" +
      '<div class="intro-arrows" aria-hidden="true">' +
        '<div class="intro-arrow intro-arrow--1"><span class="intro-line"></span><span class="intro-tip"></span><span class="intro-icon"><span class="intro-icon-dot" style="--ic:#34434D;--icbg:#EAF2F8"></span><span class="intro-icon-label">PDF</span></span></div>' +
        '<div class="intro-arrow intro-arrow--2"><span class="intro-line"></span><span class="intro-tip"></span><span class="intro-icon"><span class="intro-icon-dot" style="--ic:#4D7396;--icbg:#E7F2FA"></span><span class="intro-icon-label">Image</span></span></div>' +
        '<div class="intro-arrow intro-arrow--3"><span class="intro-line"></span><span class="intro-tip"></span><span class="intro-icon"><span class="intro-icon-dot" style="--ic:#5E7288;--icbg:#E9EFF5"></span><span class="intro-icon-label">JPEG</span></span></div>' +
        '<div class="intro-arrow intro-arrow--4"><span class="intro-line"></span><span class="intro-tip"></span><span class="intro-icon"><span class="intro-icon-dot" style="--ic:#4F6A80;--icbg:#EAF2F8"></span><span class="intro-icon-label">Data</span></span></div>' +
      "</div>" +
    "</div>" +
  "</div>";
}

function maybeShowIntro() {
  if (!shouldPlayIntro()) return;
  markIntroPlayed();
  document.body.insertAdjacentHTML("beforeend", introOverlayHtml());
  document.body.classList.add("intro-open");
  const overlay = document.getElementById("intro-overlay");
  if (overlay) {
    overlay.addEventListener("click", dismissIntro, { once: true });
  }
  window.setTimeout(dismissIntro, 2050);
}

/* ---------- Home: hero glass box illustration ---------- */
function heroArtHtml() {
  // Clear-glass isometric box with three floating file cards.
  // Uses simple translucent fills + strokes (no SVG filters/clipPaths) so it
  // renders reliably when inserted via innerHTML and stays lightweight.
  return '<div class="hero-art" aria-hidden="true">' +
    '<svg viewBox="0 0 440 380" role="presentation" focusable="false" xmlns="http://www.w3.org/2000/svg">' +
      "<defs>" +
        '<linearGradient id="cbTop" x1="0%" y1="0%" x2="100%" y2="100%">' +
          '<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.78"/>' +
          '<stop offset="55%" stop-color="#EDF6FD" stop-opacity="0.52"/>' +
          '<stop offset="100%" stop-color="#DCEEF9" stop-opacity="0.42"/>' +
        "</linearGradient>" +
        '<linearGradient id="cbLeft" x1="0%" y1="0%" x2="30%" y2="100%">' +
          '<stop offset="0%" stop-color="#E8F4FC" stop-opacity="0.62"/>' +
          '<stop offset="100%" stop-color="#B9D8EE" stop-opacity="0.34"/>' +
        "</linearGradient>" +
        '<linearGradient id="cbRight" x1="0%" y1="0%" x2="60%" y2="100%">' +
          '<stop offset="0%" stop-color="#D4E8F7" stop-opacity="0.56"/>' +
          '<stop offset="100%" stop-color="#A8CBE6" stop-opacity="0.30"/>' +
        "</linearGradient>" +
        '<linearGradient id="cbInner" x1="0%" y1="0%" x2="0%" y2="100%">' +
          '<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.40"/>' +
          '<stop offset="100%" stop-color="#C9DEEF" stop-opacity="0.06"/>' +
        "</linearGradient>" +
        '<linearGradient id="cbPlatform" x1="0%" y1="0%" x2="100%" y2="100%">' +
          '<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.72"/>' +
          '<stop offset="100%" stop-color="#D3E6F6" stop-opacity="0.30"/>' +
        "</linearGradient>" +
        '<linearGradient id="cbCard" x1="0%" y1="0%" x2="40%" y2="100%">' +
          '<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.94"/>' +
          '<stop offset="100%" stop-color="#EEF6FC" stop-opacity="0.82"/>' +
        "</linearGradient>" +
      "</defs>" +

      /* Soft glow, shadow and glass platform (no filters) */
      '<ellipse cx="220" cy="208" rx="150" ry="118" fill="#DCECF8" fill-opacity="0.34"/>' +
      '<ellipse cx="220" cy="332" rx="148" ry="28" fill="#5E84A8" fill-opacity="0.16"/>' +
      '<ellipse cx="220" cy="322" rx="112" ry="22" fill="#C2D9EC" fill-opacity="0.34"/>' +
      '<ellipse cx="220" cy="316" rx="108" ry="20" fill="url(#cbPlatform)" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="1.2"/>' +
      '<ellipse cx="220" cy="314" rx="82" ry="13" fill="#7A9BB8" fill-opacity="0.10"/>' +
      '<path d="M146 326c20 8 48 12 74 12s54-4 74-12" fill="none" stroke="#FFFFFF" stroke-opacity="0.70" stroke-width="1.6" stroke-linecap="round"/>' +

      /* Isometric glass box */
      '<g class="art-cube">' +
        /* faces: translucent so the page background shows through */
        '<path d="M220 92 L320 142 L220 192 L120 142 Z" fill="url(#cbTop)" stroke="none"/>' +
        '<path d="M120 142 L220 192 L220 308 L120 258 Z" fill="url(#cbLeft)" stroke="none"/>' +
        '<path d="M220 192 L320 142 L320 258 L220 308 Z" fill="url(#cbRight)" stroke="none"/>' +

        /* inner refraction panels */
        '<path d="M220 112 L292 148 L220 184 L148 148 Z" fill="url(#cbInner)" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="0.8"/>' +
        '<path d="M132 156 L208 194 L208 286 L132 248 Z" fill="#FFFFFF" fill-opacity="0.10" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="0.8"/>' +
        '<path d="M232 194 L308 156 L308 248 L232 286 Z" fill="#A9CBE5" fill-opacity="0.08" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="0.8"/>' +

        /* subtle charcoal accent inside the glass (restrained) */
        '<path d="M220 136 L248 150 L220 164 L192 150 Z" fill="#34434D" fill-opacity="0.10"/>' +
        '<path d="M220 145 L236 153 L220 161 L204 153 Z" fill="#FFFFFF" fill-opacity="0.46"/>' +

        /* top-face highlight */
        '<path d="M168 136 L232 104 L268 122 L204 154 Z" fill="#FFFFFF" fill-opacity="0.30"/>' +
        '<ellipse cx="188" cy="126" rx="16" ry="4.5" fill="#FFFFFF" fill-opacity="0.55" transform="rotate(-27 188 126)"/>' +

        /* side highlights */
        '<path d="M132 168 L206 205 L206 224 L132 187 Z" fill="#FFFFFF" fill-opacity="0.18"/>' +
        '<path d="M132 234 L206 271 L206 282 L132 245 Z" fill="#FFFFFF" fill-opacity="0.10"/>' +
        '<path d="M308 170 L234 207 L234 226 L308 189 Z" fill="#FFFFFF" fill-opacity="0.14"/>' +
        '<path d="M308 236 L234 273 L234 286 L308 249 Z" fill="#FFFFFF" fill-opacity="0.08"/>' +

        /* fine reflective edges */
        '<path d="M220 92 L320 142 L220 192 L120 142 Z" fill="none" stroke="#FFFFFF" stroke-opacity="0.92" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M120 142 L220 192 L320 142" fill="none" stroke="#FFFFFF" stroke-opacity="0.98" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M120 142 L120 258 L220 308 L320 258 L320 142" fill="none" stroke="#FFFFFF" stroke-opacity="0.78" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M220 192 L220 308" fill="none" stroke="#FFFFFF" stroke-opacity="0.88" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M220 92 L120 142 L120 258" fill="none" stroke="#C9DEEF" stroke-opacity="0.55" stroke-width="1" stroke-linejoin="round"/>' +
        '<path d="M320 142 L320 258 L220 308" fill="none" stroke="#9FC0DB" stroke-opacity="0.40" stroke-width="1" stroke-linejoin="round"/>' +

        /* corner glints */
        '<circle cx="220" cy="92" r="2.6" fill="#FFFFFF" fill-opacity="0.95"/>' +
        '<circle cx="120" cy="142" r="2.1" fill="#FFFFFF" fill-opacity="0.85"/>' +
        '<circle cx="320" cy="142" r="2.1" fill="#FFFFFF" fill-opacity="0.85"/>' +
        '<circle cx="220" cy="192" r="2.1" fill="#FFFFFF" fill-opacity="0.80"/>' +
      "</g>" +

      /* PDF file card — upper left */
      '<g transform="translate(22 96) rotate(-8 52 58)">' +
        '<g class="art-float art-float--b">' +
          /* soft shadow */
          '<rect x="4" y="6" width="96" height="114" rx="16" fill="#5E84A8" fill-opacity="0.10"/>' +
          '<rect x="0" y="0" width="96" height="114" rx="16" fill="url(#cbCard)" stroke="#FFFFFF" stroke-opacity="0.95" stroke-width="1.2"/>' +
          '<rect x="0.6" y="0.6" width="94.8" height="112.8" rx="15.4" fill="none" stroke="#CBDAE8" stroke-opacity="0.45" stroke-width="0.8"/>' +
          /* icon tile */
          '<rect x="13" y="16" width="38" height="38" rx="11" fill="#EAF2F8" stroke="#D5E3EF" stroke-width="0.8"/>' +
          '<path d="M25 26h10l5 5v16H25z" fill="none" stroke="#34434D" stroke-width="1.5" stroke-linejoin="round"/>' +
          '<path d="M35 26v5h5" fill="none" stroke="#34434D" stroke-width="1.5" stroke-linejoin="round"/>' +
          '<path d="M29 38h8M29 42h5" fill="none" stroke="#34434D" stroke-width="1.3" stroke-linecap="round"/>' +
          '<text x="57" y="39" font-family="Manrope, Inter, system-ui, sans-serif" font-size="9.5" font-weight="800" letter-spacing="0.06em" fill="#34434D">PDF</text>' +
          /* content lines */
          '<rect x="14" y="72" width="52" height="5.5" rx="2.8" fill="#8FA6B9" fill-opacity="0.45"/>' +
          '<rect x="14" y="84" width="36" height="5.5" rx="2.8" fill="#8FA6B9" fill-opacity="0.28"/>' +
          '<rect x="14" y="98" width="18" height="4" rx="2" fill="#34434D" fill-opacity="0.55"/>' +
        "</g>" +
      "</g>" +

      /* Image file card — upper right */
      '<g transform="translate(322 66) rotate(7 50 50)">' +
        '<g class="art-float art-float--c">' +
          '<rect x="4" y="6" width="100" height="100" rx="16" fill="#5E84A8" fill-opacity="0.10"/>' +
          '<rect x="0" y="0" width="100" height="100" rx="16" fill="url(#cbCard)" stroke="#FFFFFF" stroke-opacity="0.95" stroke-width="1.2"/>' +
          '<rect x="0.6" y="0.6" width="98.8" height="98.8" rx="15.4" fill="none" stroke="#CBDAE8" stroke-opacity="0.45" stroke-width="0.8"/>' +
          /* image tile */
          '<rect x="14" y="14" width="44" height="44" rx="12" fill="#E7F2FA" stroke="#CFE2F1" stroke-width="0.8"/>' +
          '<circle cx="29" cy="28" r="4" fill="none" stroke="#4D7396" stroke-width="1.5"/>' +
          '<path d="M21 47l9-9 6 6 5-5 10 10" fill="none" stroke="#4D7396" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
          /* small charcoal dot accent */
          '<circle cx="84" cy="16" r="4" fill="#34434D" fill-opacity="0.72"/>' +
          '<circle cx="82.8" cy="14.8" r="1.3" fill="#FFFFFF" fill-opacity="0.65"/>' +
          /* content lines */
          '<rect x="14" y="70" width="54" height="5.5" rx="2.8" fill="#8FA6B9" fill-opacity="0.45"/>' +
          '<rect x="14" y="82" width="34" height="5.5" rx="2.8" fill="#8FA6B9" fill-opacity="0.28"/>' +
        "</g>" +
      "</g>" +

      /* Data/document file card — lower left */
      '<g transform="translate(40 248) rotate(6 54 42)">' +
        '<g class="art-float art-float--d">' +
          '<rect x="4" y="6" width="108" height="82" rx="16" fill="#5E84A8" fill-opacity="0.10"/>' +
          '<rect x="0" y="0" width="108" height="82" rx="16" fill="url(#cbCard)" stroke="#FFFFFF" stroke-opacity="0.95" stroke-width="1.2"/>' +
          '<rect x="0.6" y="0.6" width="106.8" height="80.8" rx="15.4" fill="none" stroke="#CBDAE8" stroke-opacity="0.45" stroke-width="0.8"/>' +
          /* data/doc tile */
          '<rect x="12" y="14" width="42" height="42" rx="12" fill="#EDF4FA" stroke="#D5E3EF" stroke-width="0.8"/>' +
          '<path d="M25 23h9l5 5v17H25z" fill="none" stroke="#5A7F9F" stroke-width="1.5" stroke-linejoin="round"/>' +
          '<path d="M34 23v5h5" fill="none" stroke="#5A7F9F" stroke-width="1.5" stroke-linejoin="round"/>' +
          '<path d="M29 35h7M29 39h5" fill="none" stroke="#5A7F9F" stroke-width="1.3" stroke-linecap="round"/>' +
          /* content lines */
          '<text x="64" y="30" font-family="Manrope, Inter, system-ui, sans-serif" font-size="8.5" font-weight="700" letter-spacing="0.05em" fill="#6A7E93">DATA</text>' +
          '<rect x="64" y="40" width="28" height="5" rx="2.5" fill="#8FA6B9" fill-opacity="0.42"/>' +
          '<rect x="64" y="51" width="18" height="5" rx="2.5" fill="#8FA6B9" fill-opacity="0.26"/>' +
          '<rect x="64" y="64" width="12" height="3.5" rx="1.8" fill="#34434D" fill-opacity="0.50"/>' +
        "</g>" +
      "</g>" +

    "</svg>" +
  "</div>";
}

function renderHome() {
  document.title = BRAND + " — Convert, anything. Right in your browser.";
  const app = document.getElementById("app");
  app.className = "page page--home";
  document.body.classList.remove("sidebar-open");

  app.innerHTML =
    '<div class="home">' +
      '<section class="hero" aria-labelledby="home-title">' +
        '<div class="hero-inner">' +
          '<div class="hero-copy">' +
            '<p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>Private file tools</p>' +
            '<h1 id="home-title" tabindex="-1">' +
              '<span class="hero-line">Convert, anything.</span>' +
              '<span class="hero-line hero-line--accent">Right in your browser.</span>' +
            "</h1>" +
            '<p class="hero-sub">Convert images, PDFs and data files without an account or an upload. Your files stay on this device.</p>' +
          "</div>" +
          heroArtHtml() +
        "</div>" +
      "</section>" +
      '<section class="home-drop" id="home-drop" aria-label="Add files"></section>' +
      '<section class="fit-tools" id="fit-tools" aria-labelledby="fit-title" hidden></section>' +
      '<section class="browse-section" aria-labelledby="browse-title">' +
        '<div class="section-head">' +
          '<h2 id="browse-title" class="section-title">Browse by file type</h2>' +
        "</div>" +
        '<div class="category-grid">' + TOOL_BUCKETS.map(function (bucket) { return categoryCardHtml(bucket); }).join("") + "</div>" +
      "</section>" +
      '<section class="popular-section" aria-labelledby="popular-title">' +
        '<div class="section-head">' +
          '<h2 id="popular-title" class="section-title">Popular tools</h2>' +
          '<a class="section-link" href="#/tools"><span>View all tools</span>' + icon("arrowRight", 16) + "</a>" +
        "</div>" +
        '<div class="tool-grid">' + popularToolsHtml() + "</div>" +
      "</section>" +
      footerHtml() +
    "</div>";

  refreshHome();
  maybeShowIntro();
}

function renderAllTools(filterId) {
  const valid = filterId === "images" || filterId === "pdf" || filterId === "data" ? filterId : "all";
  homeFilter.cat = valid;
  homeFilter.query = "";
  document.title = "All Tools — " + BRAND;
  const app = document.getElementById("app");
  app.className = "page tools-page";
  document.body.classList.remove("sidebar-open");

  app.innerHTML =
    '<div class="tools-wrap">' +
      '<nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a><span class="crumb-sep" aria-hidden="true">/</span><span>All tools</span></nav>' +
      '<header class="directory-head">' +
        '<p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>Tool directory</p>' +
        '<h1 id="tools-title" tabindex="-1">All Tools</h1>' +
        '<p class="directory-sub">Every CraftBox tool in one place. Pick a task, add your files and finish right here — nothing is uploaded.</p>' +
      "</header>" +
      '<section class="filter-bar" aria-label="Filter tools">' +
        '<div class="tabs" role="tablist" aria-label="Filter by file type">' + homeTabsHtml() + "</div>" +
        '<label class="search">' +
          '<span class="search-icon" aria-hidden="true">' + icon("search", 18) + "</span>" +
          '<input type="search" id="tool-search" data-role="tool-search" placeholder="Search tools" aria-label="Search tools" value="' + escapeHtml(homeFilter.query) + '">' +
        "</label>" +
      "</section>" +
      '<div class="tool-groups" id="tool-groups">' + homeGridHtml() + "</div>" +
      '<div class="privacy-strip"><span class="privacy-strip-icon" aria-hidden="true">' + icon("shield", 18) + "</span><span>Every tool runs inside your browser. Your files are never uploaded or stored.</span></div>" +
      footerHtml() +
    "</div>";
}

function homeDropHtml() {
  const hasFiles = state.files.length > 0;
  const messages = messagesHtml(state.homeMessages);

  if (!hasFiles) {
    return '<div class="dropzone dropzone--home" data-dropzone tabindex="0" role="group" aria-label="Drop files here, or press Enter to choose files">' +
      '<span class="dropzone-icon" aria-hidden="true">' + icon("upload", 30) + "</span>" +
      '<div class="dropzone-copy">' +
        '<p class="dropzone-title" data-drop-title>Drop your files here</p>' +
        '<p class="dropzone-sub">Drag and drop images, PDFs, CSV or JSON — or click to browse.</p>' +
        '<p class="dropzone-hint">Paste with <kbd class="kbd">Ctrl V</kbd> · Up to 50 MB per file</p>' +
      "</div>" +
      '<div class="dropzone-actions dropzone-actions--home">' +
        '<button type="button" class="btn btn--primary" data-action="choose-files">Choose file <span class="btn-arrow" aria-hidden="true">→</span></button>' +
        '<button type="button" class="btn btn--secondary" data-action="paste">' + icon("paste", 16) + "<span>Paste</span></button>" +
      "</div>" +
    "</div>" +
    '<p class="privacy-line home-privacy"><span class="privacy-dot" aria-hidden="true">' + icon("shield", 14) + "</span>Private by design — nothing leaves this device.</p>" +
    messages;
  }

  return '<div class="dropzone dropzone--compact" data-dropzone tabindex="0" role="group" aria-label="Files added. Drop more files or press Enter to choose files.">' +
    '<div class="dropzone-head">' +
      '<div class="dropzone-copy">' +
        '<p class="dropzone-title" data-drop-title>' + escapeHtml(plural(state.files.length, "file")) + " added</p>" +
        '<p class="dropzone-sub">Drop more files or choose below.</p>' +
      "</div>" +
      '<div class="dropzone-actions">' +
        '<button type="button" class="btn btn--sm btn--secondary" data-action="choose-files">Add more</button>' +
        '<button type="button" class="btn btn--sm btn--ghost-danger" data-action="clear-files">Clear</button>' +
      "</div>" +
    "</div>" +
    '<div class="file-grid">' + state.files.map(function (entry, index) {
      return fileStickerHtml(entry, index, { showThumb: true });
    }).join("") + "</div>" +
    '<p class="privacy-line"><span class="privacy-dot" aria-hidden="true">' + icon("shield", 14) + "</span>Nothing leaves this device.</p>" +
    messages;
}

function refreshHome() {
  const drop = document.getElementById("home-drop");
  if (!drop) return;

  drop.innerHTML = homeDropHtml();
  bindDropzone(drop.querySelector("[data-dropzone]"), addHomeFiles, openFilePicker);
  bindFileReorder(drop.querySelector(".file-grid"));

  const fit = document.getElementById("fit-tools");
  if (fit) {
    const suggestions = suggestedTools(state.files);
    if (state.files.length && suggestions.length) {
      fit.hidden = false;
      fit.innerHTML = '<h2 id="fit-title" class="fit-title">Tools that fit your file</h2>' +
        '<div class="fit-row">' + suggestions.map(function (tool, index) { return toolSticker(tool, index, true); }).join("") + "</div>";
    } else if (state.files.length) {
      fit.hidden = false;
      fit.innerHTML = '<h2 id="fit-title" class="fit-title">No single tool fits this mix</h2>' +
        '<p class="fit-empty">Pick one file type at a time — remove a file above to see its matching tools.</p>';
    } else {
      fit.hidden = true;
      fit.innerHTML = "";
    }
  }
}

function setHomeTab(cat) {
  const next = cat === "images" || cat === "pdf" || cat === "data" ? cat : "all";
  homeFilter.cat = next;
  if (state.route && state.route.name === "tools") {
    state.route.filter = next;
    try {
      history.replaceState(null, "", next === "all" ? "#/tools" : "#/tools/" + next);
    } catch (error) {
      /* The filter still applies even if the URL cannot be updated. */
    }
  }
  const groups = document.getElementById("tool-groups");
  if (groups) groups.innerHTML = homeGridHtml();
  document.querySelectorAll('[data-action="home-tab"]').forEach(function (tab) {
    const active = tab.getAttribute("data-cat") === homeFilter.cat;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", active ? "true" : "false");
  });
}

function setHomeSearch(value) {
  homeFilter.query = value || "";
  const groups = document.getElementById("tool-groups");
  if (groups) groups.innerHTML = homeGridHtml();
}

/* ---------- Category pages ---------- */
function soonSticker(tool, index) {
  const cat = categoryOf(tool);
  return '<span class="tool-card tool-card--soon" aria-disabled="true">' +
    '<span class="tool-chip" data-cat="' + cat.id + '">' + icon(tool.id, 22) + "</span>" +
    '<span class="tool-body">' +
      '<span class="tool-name">' + escapeHtml(tool.name) + "</span>" +
      '<span class="tool-desc">' + escapeHtml(tool.desc) + "</span>" +
    "</span>" +
    '<span class="soon-tag">Soon</span>' +
  "</span>";
}

function renderCategory(cat) {
  const catTitle = /tools$/i.test(cat.name) ? cat.name : cat.name + " tools";
  document.title = catTitle + " — " + BRAND;
  const app = document.getElementById("app");
  app.className = "page category-page";
  document.body.classList.remove("sidebar-open");

  const ready = builtTools(tools.filter(function (tool) { return tool.category === cat.id; }));
  const coming = soonTools(tools.filter(function (tool) { return tool.category === cat.id; }));

  app.innerHTML =
    '<div class="category-wrap">' +
      '<nav class="crumbs" aria-label="Breadcrumb"><a href="#/tools">All tools</a><span class="crumb-sep" aria-hidden="true">/</span><span>' + escapeHtml(catTitle) + "</span></nav>" +
      '<header class="category-hero">' +
        '<span class="category-icon" data-cat="' + cat.id + '" aria-hidden="true">' + icon(cat.id, 26) + "</span>" +
        "<div>" +
          '<p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>Category</p>' +
          '<h1 id="category-title" tabindex="-1">' + escapeHtml(catTitle) + "</h1>" +
          '<p class="category-desc">' + escapeHtml(cat.desc || "") + "</p>" +
          '<p class="mono-meta">' + ready.length + " tools · Runs locally</p>" +
        "</div>" +
      "</header>" +
      '<div class="tool-grid">' + ready.map(function (tool, index) { return toolSticker(tool, index); }).join("") + "</div>" +
      (coming.length
        ? '<section class="tool-section"><h2 class="section-title">Coming soon</h2><div class="tool-grid">' + coming.map(function (tool, index) { return soonSticker(tool, index); }).join("") + "</div></section>"
        : "") +
      '<div class="privacy-strip"><span class="privacy-strip-icon" aria-hidden="true">' + icon("shield", 18) + "</span><span>Works privately in your browser. Nothing is uploaded.</span></div>" +
      footerHtml() +
    "</div>";
}

function renderNotFound() {
  document.title = "Page not found — " + BRAND;
  const app = document.getElementById("app");
  app.className = "page category-page";
  document.body.classList.remove("sidebar-open");
  app.innerHTML =
    '<div class="category-wrap">' +
      '<nav class="crumbs" aria-label="Breadcrumb"><a href="#/tools">All tools</a><span class="crumb-sep" aria-hidden="true">/</span><span>Not found</span></nav>' +
      '<header class="category-hero">' +
        '<span class="category-icon" data-cat="pdf" aria-hidden="true">' + icon("alert", 26) + "</span>" +
        "<div>" +
          '<p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>Oops</p>' +
          '<h1 id="notfound-title" tabindex="-1">Page not found</h1>' +
          '<p class="category-desc">That page does not exist. Head back home to find the tool you need.</p>' +
          '<div class="hero-actions"><a class="btn btn--primary" href="#/">Back home <span class="btn-arrow" aria-hidden="true">→</span></a></div>' +
        "</div>" +
      "</header>" +
      footerHtml() +
    "</div>";
}

/* ---------- Tool pages ---------- */
function renderTool(tool) {
  document.title = tool.name + " — " + BRAND;
  const app = document.getElementById("app");
  const cat = categoryOf(tool);
  const bucket = bucketOfCategory(cat.id);
  const collapsed = sidebarIsCollapsed();
  app.className = "page tool-page" + (collapsed ? " sidebar-collapsed" : "");
  document.body.classList.remove("sidebar-open");

  app.innerHTML =
    '<div class="tool-shell">' +
      '<button type="button" class="sidebar-toggle-mobile" data-action="open-mobile-sidebar" aria-controls="home-sidebar">' + icon("menu", 18) + "<span>Tools</span></button>" +
      '<div class="sidebar-backdrop" data-action="close-mobile-sidebar" aria-hidden="true"></div>' +
      sidebarHtml() +
      '<div class="tool-main">' +
        '<nav class="crumbs" aria-label="Breadcrumb"><a href="#/tools">All tools</a><span class="crumb-sep" aria-hidden="true">/</span><a href="#/tools/' + bucket.id + '">' + escapeHtml(bucket.name) + "</a></nav>" +
        '<header class="tool-header">' +
          '<div class="tool-heading">' +
            '<span class="badge" data-cat="' + bucket.id + '">' + icon(bucket.icon, 15) + "<span>" + escapeHtml(bucket.name) + "</span></span>" +
            '<h1 id="tool-title" tabindex="-1">' + escapeHtml(tool.name) + "</h1>" +
            '<p class="tool-desc-line">' + escapeHtml(tool.desc) + ".</p>" +
          "</div>" +
        "</header>" +
        '<div class="tool-steps" id="tool-steps"></div>' +
        '<div class="tool-layout">' +
          '<section class="panel files-panel" aria-labelledby="files-title">' +
            '<h2 id="files-title" class="sr-only">Files</h2>' +
            '<div id="files-body"></div>' +
          "</section>" +
          '<div class="tool-side" id="tool-side-inner"></div>' +
        "</div>" +
        '<section class="panel how-panel" aria-labelledby="how-title">' +
          '<h2 id="how-title" class="panel-title">How it works</h2>' +
          '<div id="how-body"></div>' +
        "</section>" +
        '<section class="other-fits" aria-labelledby="other-fits-title">' +
          '<div class="section-head section-head--tight">' +
            '<h2 id="other-fits-title" class="section-title section-title--sm">Other tools that fit</h2>' +
          '</div>' +
          '<div id="other-fits-body"></div>' +
        "</section>" +
        footerHtml() +
      "</div>" +
    "</div>";

  refreshTool();
}

function refreshTool() {
  const tool = state.route.tool;
  if (!tool) return;

  const steps = document.getElementById("tool-steps");
  if (!steps) return;

  steps.innerHTML = stepStrip(["Files", "Options", "Download"], stepIndexForTool(tool));
  ensurePdfThumbsForCurrentTool(tool);
  ensurePdfUiForTool(tool);

  document.getElementById("files-body").innerHTML = filesBodyHtml(tool);
  const side = document.getElementById("tool-side-inner");
  if (toolState.phase === "done") {
    side.innerHTML = '<section class="panel result-panel" aria-labelledby="result-title">' +
      '<h2 id="result-title" class="sr-only">Result</h2>' +
      processAreaHtml(tool) +
    "</section>";
  } else {
    side.innerHTML = '<section class="panel options-panel" aria-labelledby="options-title">' +
      '<div class="panel-head"><h2 id="options-title" class="panel-title" tabindex="-1">Options</h2></div>' +
      '<div id="options-body">' + optionsHtml(tool) + "</div>" +
      '<div class="process-area" id="process-area">' + processAreaHtml(tool) + "</div>" +
    "</section>";
  }
  document.getElementById("how-body").innerHTML = howHtml(tool);
  document.getElementById("other-fits-body").innerHTML = otherFitsHtml(tool);

  bindDropzone(
    document.querySelector("#files-body [data-dropzone]"),
    addToolFiles,
    openFilePicker
  );
  bindFileReorder(document.querySelector("#files-body .file-grid"));

  if (toolState.phase === "done") {
    const doneHeading = document.getElementById("done-heading");
    if (doneHeading) {
      try { doneHeading.focus({ preventScroll: true }); }
      catch (error) { doneHeading.focus(); }
    }
  }
}

function stepIndexForTool(tool) {
  if (toolState.phase === "done") return 2;
  if (state.files.length && filesMatchTool(tool, state.files)) return 1;
  return 0;
}

function filesBodyHtml(tool) {
  const files = state.files;

  if (!files.length) {
    return filesEmptyHtml(tool) + messagesHtml(state.toolMessages);
  }

  if (!filesMatchTool(tool, files)) {
    const wrong = files.some(function (entry) { return tool.accepts.indexOf(entry.ext) === -1; });
    let message = tool.name + " works with " + acceptsLabel(tool) + " files. Clear these files and add the right ones to continue.";
    if (wrong && tool.id === "image-to-pdf") {
      message = "Image to PDF only takes images. Remove the PDF or pick another tool.";
    } else if (wrong && tool.id === "pdf-merge") {
      message = "Merge PDFs only takes PDF files. Remove the image or pick another tool.";
    }
    return '<div class="panel-head"><h2 id="files-title" class="panel-title">Files</h2></div>' +
      messagesHtml([message]) +
      '<div class="file-grid">' + files.map(function (entry, index) {
        return fileStickerHtml(entry, index, { showThumb: true });
      }).join("") + "</div>" +
      '<div class="panel-actions panel-actions--end"><button type="button" class="btn btn--danger-ghost" data-action="clear-files">Clear files</button></div>' +
      messagesHtml(state.toolMessages);
  }

  return filesListHtml(tool);
}

function filesEmptyHtml(tool) {
  return '<div class="panel-head"><h2 id="files-title" class="panel-title">Files</h2><span class="step-kicker">Step 1</span></div>' +
    '<div class="dropzone dropzone--tool" data-dropzone tabindex="0" role="group" aria-label="' +
      escapeHtml("Drop " + acceptsLabel(tool) + " files here, or press Enter to choose files") + '">' +
      '<span class="dropzone-icon" aria-hidden="true">' + icon("cloud", 28) + "</span>" +
      '<div class="dropzone-copy">' +
        '<p class="dropzone-title" data-drop-title>Drop your files here</p>' +
        '<p class="dropzone-sub">or click to browse</p>' +
      "</div>" +
      '<div class="format-badges">' + tool.accepts.map(function (ext) {
        return '<span class="format-badge">' + escapeHtml(ext.toUpperCase()) + "</span>";
      }).join("") + "</div>" +
      '<p class="dropzone-line">This tool accepts ' + escapeHtml(acceptsLabel(tool)) + " files.</p>" +
      '<div class="dropzone-actions">' +
        '<button type="button" class="btn btn--primary" data-action="choose-files">Choose file <span class="btn-arrow" aria-hidden="true">→</span></button>' +
        '<button type="button" class="btn btn--ghost" data-action="paste">Paste <kbd class="kbd">Ctrl V</kbd></button>' +
      "</div>" +
      '<span class="privacy-badge"><span class="privacy-badge-icon" aria-hidden="true">' + icon("shield", 15) + "</span>100% client-side. Nothing is uploaded.</span>" +
    "</div>" +
    messagesHtml(state.toolMessages);
}

function filesListHtml(tool) {
  const files = state.files;
  const reorder = Boolean(tool.ordered && files.length > 1);
  const messages = state.toolMessages.slice();

  let countMessage = "";
  if (!tool.multiple && files.length > 1) {
    countMessage = tool.name + " takes one file at a time. Remove the extra file to continue.";
  } else if (tool.minFiles && files.length < tool.minFiles) {
    countMessage = tool.id === "pdf-merge"
      ? "Add at least 2 PDFs to merge."
      : "Add at least " + tool.minFiles + " files to continue.";
  }
  if (countMessage && messages.indexOf(countMessage) === -1) messages.push(countMessage);

  if ((tool.id === "image-to-pdf" || tool.id === "image-convert" || tool.id === "image-compress") && files.length > 50) {
    const warn = tool.id === "image-to-pdf"
      ? "That’s a lot of images. This may be slow on your device."
      : "That’s a lot of files. This may be slow on your device.";
    if (messages.indexOf(warn) === -1) messages.push(warn);
  }

  const addMore = tool.multiple
    ? '<button type="button" class="btn btn--sm btn--secondary" data-action="choose-files">Add more files</button>'
    : "";

  // Special page picker for PDF to Images.
  if (tool.id === "pdf-to-images" && files.length === 1 && files[0].type === "pdf") {
    return pdfToImagesFilesHtml(tool, files[0], messages);
  }

  const mergeSummary = (tool.id === "pdf-merge" && files.length)
    ? (function () {
        const totalPages = files.reduce(function (sum, f) { return sum + (Number(f.pageCount) || 0); }, 0);
        const known = files.filter(function (f) { return Number(f.pageCount) > 0; }).length;
        const pagesText = known ? (totalPages + " page" + (totalPages === 1 ? "" : "s") + " total" + (known < files.length ? " (so far)" : "")) : "Counting pages…";
        return '<p class="mono-meta">' + files.length + " PDF" + (files.length === 1 ? "" : "s") + " · " + escapeHtml(pagesText) + "</p>";
      })()
    : "";

  const totalBytes = files.reduce(function (sum, f) { return sum + (f.size || 0); }, 0);
  const heading = files[0].type === "pdf"
    ? plural(files.length, "PDF")
    : files[0].type === "image"
      ? plural(files.length, "image")
      : plural(files.length, "file");

  return '<div class="panel-head">' +
      '<div class="panel-heading">' +
        '<h2 id="files-title" class="panel-title">' + escapeHtml(heading) + "</h2>" +
        '<p class="panel-meta">' + formatBytes(totalBytes) + " total</p>" +
      "</div>" +
      '<div class="panel-actions">' + addMore +
        '<button type="button" class="btn btn--sm btn--danger-ghost" data-action="clear-files">Clear all</button>' +
      "</div>" +
    "</div>" +
    mergeSummary +
    '<div class="file-grid" data-dropzone tabindex="0" role="group" aria-label="Files. Drop more files here, or press Enter to choose files.">' + files.map(function (entry, index) {
      return fileStickerHtml(entry, index, { reorder: reorder, total: files.length, showThumb: true });
    }).join("") + "</div>" +
    messagesHtml(messages);
}

function pdfToImagesFilesHtml(tool, entry, messages) {
  const name = escapeHtml(entry.name);
  const pageCountLabel = pdfUi.loading ? "Loading pages…" : (pdfUi.pageCount ? plural(pdfUi.pageCount, "page") : "PDF");
  const head = '<div class="panel-head">' +
      '<div class="panel-heading">' +
        '<h2 id="files-title" class="panel-title">' + name + "</h2>" +
        '<p class="panel-meta">' + formatBytes(entry.size) + ' <span class="dot-sep" aria-hidden="true">·</span> ' + escapeHtml(pageCountLabel) + "</p>" +
      "</div>" +
      '<div class="panel-actions">' +
        '<button type="button" class="btn btn--sm btn--danger-ghost" data-action="clear-files">Remove</button>' +
      "</div>" +
    "</div>";

  if (pdfUi.error) {
    return head + messagesHtml(messages.concat([pdfUi.error]));
  }
  if (pdfUi.loading || !pdfUi.pageCount) {
    return head + '<p class="quiet-line">Reading pages…</p>' + messagesHtml(messages);
  }

  const selectedCount = getSelectedPdfPages().length;
  const total = pdfUi.pageCount;
  const controls = '<div class="page-picker-head">' +
      '<p class="page-picker-count" aria-live="polite"><strong>' + selectedCount + "</strong> of " + total + " pages selected</p>" +
      '<div class="panel-actions">' +
        '<button type="button" class="btn btn--sm btn--secondary" data-action="select-all-pages">Select all</button>' +
        '<button type="button" class="btn btn--sm btn--ghost" data-action="select-no-pages">Select none</button>' +
      "</div>" +
    "</div>";

  const grid = '<div class="page-grid" id="pdf-page-grid">' + pdfUi.pages.map(function (p) {
    const pressed = p.selected ? "true" : "false";
    const thumb = p.thumbUrl
      ? '<img src="' + escapeHtml(p.thumbUrl) + '" alt="" loading="lazy" decoding="async">'
      : '<span class="page-thumb-placeholder">' + icon("pdf", 24) + "</span>";
    return '<button type="button" class="page-card' + (p.selected ? " is-selected" : " is-dim") + '" data-action="toggle-page" data-page-num="' + p.pageNum + '" aria-pressed="' + pressed + '" aria-label="Page ' + p.pageNum + ', ' + (p.selected ? "selected" : "not selected") + '">' +
      '<span class="page-thumb">' + thumb + "</span>" +
      '<span class="page-num">Page ' + p.pageNum + "</span>" +
      '<span class="page-check" aria-hidden="true">' + (p.selected ? "✓" : "") + "</span>" +
    "</button>";
  }).join("") + "</div>";

  const capNote = pdfUi.capped
    ? messagesHtml(["Showing first 100 pages. All pages will be converted if you keep them selected."])
    : "";

  return head + controls + grid + capNote + messagesHtml(messages);
}

function getSelectedPdfPages() {
  if (!pdfUi || !pdfUi.pages) return [];
  const selected = [];
  for (let i = 0; i < pdfUi.pages.length; i += 1) {
    if (pdfUi.pages[i].selected) selected.push(pdfUi.pages[i].pageNum);
  }
  if (pdfUi.capped && pdfUi.pageCount > pdfUi.pages.length && pdfUi.remainingSelected !== false) {
    for (let n = pdfUi.pages.length + 1; n <= pdfUi.pageCount; n += 1) selected.push(n);
  }
  return selected;
}

/* ---------- Options, processing and result states ---------- */
function ensureToolOptions(tool) {
  if (!toolOptions[tool.id]) {
    const values = {};
    tool.options.forEach(function (option) { values[option.id] = option.default; });
    toolOptions[tool.id] = values;
  }
  return toolOptions[tool.id];
}

function optionsHtml(tool) {
  if (!tool.options.length) {
    return '<p class="options-empty">No settings needed. Add your files and continue.</p>';
  }

  const values = ensureToolOptions(tool);
  const disabled = toolState.phase === "working";
  const visibleOptions = tool.options.filter(function (option) {
    if (!option.showIf) return true;
    return Object.keys(option.showIf).every(function (key) {
      const want = option.showIf[key];
      const val = String(values[key]);
      if (Array.isArray(want)) return want.map(String).indexOf(val) !== -1;
      return val === String(want);
    });
  });

  return visibleOptions.map(function (option) {
    const labelId = "option-label-" + tool.id + "-" + option.id;

    if (option.type === "choice") {
      return '<div class="field">' +
        '<span class="field-label" id="' + labelId + '">' + escapeHtml(option.label) + "</span>" +
        '<div class="segmented" role="group" aria-labelledby="' + labelId + '">' +
        option.choices.map(function (choice) {
          const active = values[option.id] === choice;
          return '<button type="button" class="segment' + (active ? " is-active" : "") + '" data-action="set-option" ' +
            'data-option="' + option.id + '" data-value="' + escapeHtml(choice) + '" ' +
            'aria-pressed="' + (active ? "true" : "false") + '"' +
            (disabled ? " disabled" : "") + ">" + escapeHtml(choice) + "</button>";
        }).join("") +
        "</div></div>";
    }

    if (option.type === "text") {
      const inputId = "option-text-" + tool.id + "-" + option.id;
      return '<div class="field">' +
        '<label class="field-label" for="' + inputId + '">' + escapeHtml(option.label) + "</label>" +
        '<input type="text" class="text-input" id="' + inputId + '" data-action="text-option" data-option="' + option.id + '" ' +
          'value="' + escapeHtml(String(values[option.id] || "")) + '" autocomplete="off" spellcheck="false"' + (disabled ? " disabled" : "") + ">" +
        "</div>";
    }

    const inputId = "option-range-" + tool.id + "-" + option.id;
    return '<div class="field">' +
      '<div class="field-row">' +
        '<label class="field-label" for="' + inputId + '">' + escapeHtml(option.label) + "</label>" +
        '<output class="range-val" for="' + inputId + '">' + values[option.id] + "</output>" +
      "</div>" +
      '<input type="range" class="range" id="' + inputId + '" data-action="range-option" data-option="' + option.id + '" ' +
        'min="' + option.min + '" max="' + option.max + '" value="' + values[option.id] + '"' + (disabled ? " disabled" : "") + ">" +
    "</div>";
  }).join("");
}

function processVerb(tool) {
  return tool.verb || "Convert";
}

function progressHtml(progress) {
  const pct = Math.round(progress * 100);
  return '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" ' +
    'aria-valuenow="' + pct + '" aria-label="Conversion progress">' +
    '<span class="progress-fill" style="width:' + pct + '%"></span>' +
  "</div>";
}

function updateProgress(progress, detail) {
  toolState.progress = progress;
  if (detail) toolState.progressDetail = detail;
  const bar = document.querySelector("#process-area .progress");
  if (!bar) return;
  const fill = bar.querySelector(".progress-fill");
  if (fill) fill.style.width = Math.round(progress * 100) + "%";
  bar.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
  const label = document.querySelector("#process-area .process-detail");
  if (label && toolState.progressDetail) label.textContent = toolState.progressDetail;
}

function processAreaHtml(tool) {
  if (toolState.phase === "working") {
    const detail = toolState.progressDetail || "Getting things ready…";
    return '<button type="button" class="btn btn--primary btn--block" disabled>' +
      escapeHtml(processVerb(tool)) + "</button>" +
      '<div class="process-status" aria-live="polite">' +
        '<p class="process-label">Working…</p>' +
        progressHtml(toolState.progress) +
        '<p class="process-detail">' + escapeHtml(detail) + "</p>" +
      "</div>";
  }

  if (toolState.phase === "done" && toolState.result) {
    const result = toolState.result;
    const files = toolState.resultFiles;
    const successTag = '<span class="success-tag"><span class="success-icon" aria-hidden="true">' + icon("check", 14) + "</span>Done</span>";

    if (files && files.length) {
      const many = files.length > 1;
      const kind = outputKind(tool);
      const heading = many
        ? (files.length + (kind === "pdf" ? " PDFs ready" : kind === "image" ? " images ready" : kind === "json" ? " JSON files ready" : kind === "csv" ? " CSV files ready" : " files ready"))
        : (kind === "pdf" ? "Your PDF is ready" : kind === "image" ? "Your image is ready" : kind === "json" ? "Your JSON is ready" : kind === "csv" ? "Your CSV is ready" : "Your file is ready");

      const listHtml = many ? ('<ul class="result-list">' + files.map(function (f) {
        return '<li class="result-item">' +
          '<span class="result-item-main">' +
            '<span class="result-item-name" title="' + escapeHtml(f.name) + '">' + escapeHtml(f.name) + "</span>" +
            '<span class="result-item-meta">' + formatBytes(f.size) + (f.note ? " · " + escapeHtml(f.note) : "") + "</span>" +
          "</span>" +
          '<a class="btn btn--sm btn--secondary" href="' + f.url + '" download="' + escapeHtml(f.name) + '">Download</a>' +
        "</li>";
      }).join("") + "</ul>") : "";

      const primaryDownload = many
        ? '<button type="button" class="btn btn--primary" data-action="download-zip" id="download-zip-btn">' +
            icon("download", 18) + '<span class="btn-label">Download all (ZIP)</span></button>'
        : '<a class="btn btn--primary" href="' + files[0].url + '" download="' + escapeHtml(files[0].name) + '">' +
            icon("download", 18) + "Download</a>";

      const totalSize = files.reduce(function (sum, f) { return sum + (f.size || 0); }, 0);
      const summary = result.summary ? " · " + escapeHtml(result.summary) : "";

      return '<div class="result" aria-live="polite">' +
        successTag +
        '<h2 class="result-title" id="done-heading" tabindex="-1">' + escapeHtml(heading) + "</h2>" +
        (many
          ? '<p class="result-meta">' + formatBytes(totalSize) + " total" + summary + "</p>"
          : '<p class="result-file">' + escapeHtml(files[0].name) + "</p>" +
            '<p class="result-meta">' + formatBytes(files[0].size) + (files[0].pageCount ? " · " + plural(files[0].pageCount, "page") : "") + (files[0].note ? " · " + escapeHtml(files[0].note) : "") + "</p>") +
        (toolState.message ? messagesHtml([toolState.message]) : "") +
        '<div class="result-actions">' + primaryDownload + previewButtonHtml() + "</div>" +
        (toolState.zipStatus ? '<p class="process-detail" id="zip-status">' + escapeHtml(toolState.zipStatus) + "</p>" : "") +
        listHtml +
        '<div class="result-links">' +
          '<button type="button" class="link" data-action="make-changes">Make changes</button>' +
          '<button type="button" class="link link--danger" data-action="start-over">Start over</button>' +
        "</div>" +
      "</div>";
    }

    const sizeParts = [formatBytes(result.size)];
    if (result.pageCount) sizeParts.push(plural(result.pageCount, "page"));
    if (result.note) sizeParts.push(result.note);
    const singleKind = outputKind(tool);
    const singleHeading = singleKind === "pdf" ? "Your PDF is ready" : singleKind === "image" ? "Your image is ready" : singleKind === "json" ? "Your JSON is ready" : singleKind === "csv" ? "Your CSV is ready" : "Your file is ready";

    return '<div class="result" aria-live="polite">' +
      successTag +
      '<h2 class="result-title" id="done-heading" tabindex="-1">' + singleHeading + "</h2>" +
      '<p class="result-file">' + escapeHtml(result.name) + "</p>" +
      '<p class="result-meta">' + escapeHtml(sizeParts.join(" · ")) + "</p>" +
      (toolState.message ? messagesHtml([toolState.message]) : "") +
      '<div class="result-actions">' +
        '<a class="btn btn--primary" href="' + toolState.downloadUrl + '" download="' + escapeHtml(result.name) + '">' +
          icon("download", 18) + "Download</a>" +
        previewButtonHtml() +
      "</div>" +
      '<div class="result-links">' +
        '<button type="button" class="link" data-action="make-changes">Make changes</button>' +
        '<button type="button" class="link link--danger" data-action="start-over">Start over</button>' +
      "</div>" +
    "</div>";
  }

  if (toolState.phase === "error") {
    const backLabel = toolState.errorAction === "back" ? "Back to options" : "Try again";
    const backAction = toolState.errorAction === "back" ? "make-changes" : "try-again";
    return '<div class="error-box" role="alert">' +
      '<span class="error-icon" aria-hidden="true">' + icon("alert", 18) + "</span>" +
      '<div class="error-copy">' +
        '<h3 class="error-title">Something went wrong</h3>' +
        '<p class="error-text">' + escapeHtml(toolState.message) + "</p>" +
      "</div>" +
      '<button type="button" class="btn btn--secondary" data-action="' + backAction + '">' + backLabel + "</button>" +
    "</div>";
  }

  const ready = toolFits(tool, state.files) && !(tool.id === "pdf-to-images" && getSelectedPdfPages().length === 0);
  let hint = "";
  if (ready) {
    hint = "Your files never leave this device.";
  } else if (!state.files.length) {
    hint = "Add your files to continue.";
  } else if (tool.id === "pdf-merge" && state.files.length < 2) {
    hint = "Add at least 2 PDFs to merge.";
  } else if (tool.minFiles && state.files.length < tool.minFiles) {
    hint = "Add at least " + tool.minFiles + " files to continue.";
  } else if (tool.id === "pdf-to-images" && getSelectedPdfPages().length === 0) {
    hint = "Select at least one page to convert.";
  } else {
    hint = "Add files that match this tool to continue.";
  }

  return '<div class="process-inner">' +
    '<button type="button" class="btn btn--primary btn--block" data-action="process"' +
    (ready ? "" : " disabled") + ">" + escapeHtml(processVerb(tool)) + "</button>" +
    '<p class="process-hint">' + escapeHtml(hint) + "</p>" +
  "</div>";
}

/* ---------- Preview overlay (local only) ---------- */
function previewFiles() {
  if (toolState.resultFiles && toolState.resultFiles.length) return toolState.resultFiles;
  const result = toolState.result;
  if (result && toolState.downloadUrl) {
    return [{
      name: result.name || "file",
      size: result.size || 0,
      blob: result.blob,
      url: toolState.downloadUrl,
      note: result.note || "",
      pageCount: result.pageCount || 0
    }];
  }
  return [];
}

function previewButtonHtml() {
  return '<button type="button" class="btn btn--secondary preview-btn" data-action="open-preview">' +
    icon("eye", 18) + "Preview</button>";
}

function previewKindLabel(kind) {
  if (kind === "image") return "Image";
  if (kind === "pdf") return "PDF";
  if (kind === "json") return "JSON";
  if (kind === "csv") return "CSV";
  return "File";
}

// Count lines without splitting a potentially large string into an array.
function countPreviewLines(text) {
  let lines = 1;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code === 10) {
      lines += 1;
    } else if (code === 13 && text.charCodeAt(i + 1) !== 10) {
      lines += 1;
    }
  }
  return lines;
}

function ensurePreviewOverlay() {
  let overlay = document.getElementById("preview-overlay");
  if (overlay) return overlay;
  overlay = document.createElement("div");
  overlay.id = "preview-overlay";
  overlay.className = "preview-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "preview-title");
  document.body.appendChild(overlay);
  return overlay;
}

// Text previews are read on demand and capped, so huge files stay responsive.
function ensurePreviewText(index) {
  const existing = previewState.textCache[index];
  if (existing) return existing;

  const files = previewFiles();
  const file = files[index];
  if (!file || !file.blob || typeof file.blob.text !== "function") {
    const failed = { loading: false, text: "", totalChars: 0, totalLines: 0, truncated: false, error: "No text preview is available for this file." };
    previewState.textCache[index] = failed;
    return failed;
  }

  const record = { loading: true, text: "", totalChars: 0, totalLines: 0, truncated: false, error: "" };
  previewState.textCache[index] = record;

  file.blob.text().then(function (text) {
    if (!previewState.open) return;
    record.loading = false;
    record.text = text.length > PREVIEW_TEXT_LIMIT ? text.slice(0, PREVIEW_TEXT_LIMIT) : text;
    record.totalChars = text.length;
    record.totalLines = countPreviewLines(text);
    record.truncated = text.length > PREVIEW_TEXT_LIMIT;
    if (previewState.open && previewState.index === index) renderPreview();
  }).catch(function () {
    if (!previewState.open) return;
    record.loading = false;
    record.error = "Couldn’t read this file for preview. Download it below instead.";
    if (previewState.open && previewState.index === index) renderPreview();
  });

  return record;
}

function previewBodyHtml(kind, file, index) {
  if (kind === "image") {
    if (!file.url) return '<p class="preview-fallback">No image preview is available. Download the file below.</p>';
    return '<div class="preview-image-wrap"><img class="preview-image" src="' + escapeHtml(file.url) + '" alt="Preview of ' + escapeHtml(file.name) + '"></div>';
  }

  if (kind === "pdf") {
    if (!file.url) return '<p class="preview-fallback">No PDF preview is available. Download the file below.</p>';
    return '<div class="preview-pdf-wrap">' +
        '<iframe class="preview-pdf" src="' + escapeHtml(file.url) + '#view=FitH" title="Preview of ' + escapeHtml(file.name) + '" loading="lazy"></iframe>' +
      "</div>" +
      '<p class="preview-fallback">If the PDF doesn’t appear, ' +
        '<a class="preview-inline-link" href="' + escapeHtml(file.url) + '" target="_blank" rel="noopener noreferrer">open it in a new tab</a> or download it below.</p>';
  }

  if (kind === "json" || kind === "csv") {
    const cache = ensurePreviewText(index);
    if (cache.loading) return '<p class="preview-loading">Loading preview…</p>';
    if (cache.error) return '<p class="preview-fallback">' + escapeHtml(cache.error) + "</p>";

    const countLabel = cache.totalLines.toLocaleString() + " lines · " + cache.totalChars.toLocaleString() + " chars";
    return '<div class="preview-code">' +
      '<div class="preview-code-bar">' +
        '<span class="preview-count">' + escapeHtml(countLabel) + "</span>" +
        '<button type="button" class="btn btn--sm btn--secondary preview-copy" data-action="copy-preview">' +
          icon("paste", 16) + "Copy</button>" +
      "</div>" +
      '<pre class="preview-pre" tabindex="0" aria-label="' + escapeHtml(kind.toUpperCase()) + ' preview"><code>' + escapeHtml(cache.text) + "</code></pre>" +
      (cache.truncated
        ? '<p class="preview-truncated">Showing the first ' + PREVIEW_TEXT_LIMIT.toLocaleString() + " characters. Download for the full file.</p>"
        : "") +
      "</div>";
  }

  return '<p class="preview-fallback">No visual preview for this file type. Download it below.</p>';
}

function renderPreview() {
  if (!previewState.open || state.route.name !== "tool") { closePreview(false); return; }

  const tool = state.route.tool;
  const files = previewFiles();
  if (!tool || !toolState.result || !files.length) { closePreview(false); return; }
  if (previewState.index < 0 || previewState.index >= files.length) previewState.index = 0;

  const index = previewState.index;
  const file = files[index];
  const kind = outputKind(tool);
  previewState.kind = kind;
  const many = files.length > 1;
  const overlay = ensurePreviewOverlay();
  const hadFocus = overlay.contains(document.activeElement);

  const title = file.name || tool.name;
  const metaParts = [previewKindLabel(kind), formatBytes(file.size || 0)];
  if (file.pageCount) metaParts.push(file.pageCount + " page" + (file.pageCount === 1 ? "" : "s"));
  if (file.note) metaParts.push(file.note);

  const switcher = many
    ? '<div class="preview-switcher">' +
        '<button type="button" class="preview-nav" data-action="preview-prev" aria-label="Previous file" title="Previous file">' + icon("arrowLeft", 16) + "</button>" +
        '<span class="preview-position">' + (index + 1) + " / " + files.length + "</span>" +
        '<button type="button" class="preview-nav" data-action="preview-next" aria-label="Next file" title="Next file">' + icon("arrowRight", 16) + "</button>" +
      "</div>"
    : "";

  const thumbs = (kind === "image" && many)
    ? '<div class="preview-thumbs" role="group" aria-label="Choose an image to preview">' + files.map(function (item, itemIndex) {
        return '<button type="button" class="preview-thumb' + (itemIndex === index ? " is-active" : "") + '" data-action="preview-select" data-index="' + itemIndex + '" aria-label="Preview ' + escapeHtml(item.name) + '" aria-pressed="' + (itemIndex === index ? "true" : "false") + '">' +
          '<img src="' + escapeHtml(item.url) + '" alt="" loading="lazy" decoding="async">' +
        "</button>";
      }).join("") + "</div>"
    : "";

  overlay.innerHTML =
    '<div class="preview-card">' +
      '<div class="preview-head">' +
        '<div class="preview-heading">' +
          '<span class="preview-kicker">Preview</span>' +
          '<h2 class="preview-title" id="preview-title">' + escapeHtml(title) + "</h2>" +
          '<p class="preview-sub">' + escapeHtml(metaParts.join(" · ")) + "</p>" +
        "</div>" +
        '<button type="button" class="preview-close" data-action="close-preview" aria-label="Close preview" title="Close preview (Esc)">' + icon("close", 18) + "</button>" +
      "</div>" +
      switcher +
      '<div class="preview-stage preview-stage--' + escapeHtml(kind) + '">' + previewBodyHtml(kind, file, index) + "</div>" +
      thumbs +
      '<div class="preview-foot">' +
        '<a class="btn btn--primary preview-download" href="' + escapeHtml(file.url || "") + '" download="' + escapeHtml(file.name || "download") + '">' +
          icon("download", 18) + "Download" + (many ? " this file" : "") + "</a>" +
        '<span class="preview-private"><span class="privacy-dot" aria-hidden="true">' + icon("shield", 14) + "</span>Nothing leaves this device.</span>" +
      "</div>" +
    "</div>";

  document.body.classList.add("preview-open");

  const closeBtn = overlay.querySelector(".preview-close");
  if (!hadFocus) {
    if (closeBtn) focusPreviewElement(closeBtn);
  } else {
    // The re-render replaced the focused node, so keep focus inside the dialog.
    const activeThumb = overlay.querySelector(".preview-thumb.is-active");
    if (kind === "image" && many && activeThumb) focusPreviewElement(activeThumb);
    else if (closeBtn) focusPreviewElement(closeBtn);
  }
}

function focusPreviewElement(element) {
  if (!element) return;
  try { element.focus({ preventScroll: true }); }
  catch (error) { element.focus(); }
}

function focusPreviewControl(selector) {
  const element = document.querySelector("#preview-overlay " + selector);
  if (element) focusPreviewElement(element);
}

function openPreview() {
  const tool = state.route.tool;
  if (!tool || toolState.phase !== "done" || !toolState.result) return;
  if (!previewFiles().length) { showToast("No preview is available yet."); return; }

  previewState.open = true;
  previewState.index = 0;
  previewState.kind = outputKind(tool);
  previewState.textCache = {};
  previewState.objectUrls = [];
  renderPreview();
}

function closePreview(returnFocus) {
  if (previewState.open) {
    previewState.open = false;
    previewState.textCache = {};
    (previewState.objectUrls || []).forEach(function (url) {
      try { URL.revokeObjectURL(url); } catch (error) { /* already gone */ }
    });
    previewState.objectUrls = [];
  }

  const overlay = document.getElementById("preview-overlay");
  if (overlay) overlay.remove();
  document.body.classList.remove("preview-open");

  if (returnFocus !== false) {
    const btn = document.querySelector('[data-action="open-preview"]');
    if (btn) {
      try { btn.focus({ preventScroll: true }); }
      catch (error) { btn.focus(); }
    }
  }
}

function switchPreview(delta) {
  const files = previewFiles();
  if (!previewState.open || !files.length) return;
  previewState.index = (previewState.index + delta + files.length) % files.length;
  renderPreview();
  if (previewState.kind === "image") focusPreviewControl(".preview-thumb.is-active");
  else focusPreviewControl(delta < 0 ? '[data-action="preview-prev"]' : '[data-action="preview-next"]');
}

function selectPreview(index) {
  const files = previewFiles();
  if (!previewState.open || !files.length) return;
  if (!Number.isFinite(index) || index < 0 || index >= files.length) return;
  previewState.index = index;
  renderPreview();
  focusPreviewControl(".preview-thumb.is-active");
}

function copyPreviewText() {
  const cache = previewState.textCache[previewState.index];
  if (!cache || cache.loading || cache.error || !cache.text) return;

  const text = cache.text;
  function copied() { showToast("Preview copied to clipboard"); }
  function fallback() {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
      copied();
    } catch (error) {
      showToast("Couldn’t copy. Select the text and copy it manually.");
    }
    area.remove();
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(copied).catch(fallback);
  } else {
    fallback();
  }
}

function makeChanges() {
  resetToolPhase();
  refreshTool();
  const optionsTitle = document.getElementById("options-title");
  if (optionsTitle) {
    try { optionsTitle.focus({ preventScroll: true }); } catch (error) { optionsTitle.focus(); }
  }
}

async function processCurrentTool() {
  const tool = state.route.tool;
  if (!tool || toolState.phase === "working" || !toolFits(tool, state.files)) return;
  if (tool.id === "pdf-to-images" && getSelectedPdfPages().length === 0) return;

  const token = toolState.token + 1;
  revokeDownload();
  toolState = {
    phase: "working",
    progress: 0,
    progressDetail: "Getting things ready…",
    result: null,
    message: "",
    token: token,
    downloadUrl: ""
  };
  refreshTool();

  const files = state.files.slice();
  const options = Object.assign({}, ensureToolOptions(tool));

  let result;
  try {
    result = await runTool(tool.id, files, options, function (progress, detail) {
      if (toolState.token !== token) return;
      updateProgress(progress, detail);
    });
  } catch (error) {
    result = { ok: false, message: "Something went wrong. Try again." };
  }

  if (toolState.token !== token) return;

  if (result && result.ok) {
    toolState.phase = "done";
    toolState.result = result;
    toolState.message = result.message || "";
    if (result.files && result.files.length) {
      toolState.downloadUrl = "";
      toolState.resultFiles = result.files.map(function (f) {
        return {
          name: f.name || f.filename,
          size: f.size,
          blob: f.blob,
          url: URL.createObjectURL(f.blob),
          note: f.note || "",
          pageCount: f.pageCount || 0
        };
      });
    } else {
      toolState.resultFiles = null;
      toolState.downloadUrl = URL.createObjectURL(result.blob);
    }
  } else {
    toolState.phase = "error";
    toolState.message = result && result.message
      ? result.message
      : "Something went wrong. Try again.";
    toolState.errorAction = result && result.errorAction ? result.errorAction : "retry";
  }
  refreshTool();
}

/* ---------- Tool runners ---------- */
function runTool(toolId, files, options, onProgress) {
  if (toolId === "image-to-pdf") return imageToPdf(files, options, onProgress);
  if (toolId === "pdf-to-images") return pdfToImages(files, options, onProgress);
  if (toolId === "image-convert") return imageConvert(files, options, onProgress);
  if (toolId === "image-compress") return imageCompress(files, options, onProgress);
  if (toolId === "pdf-merge") return mergePdfs(files, options, onProgress);
  if (toolId === "pdf-compress") return compressPdf(files, options, onProgress);
  if (toolId === "pdf-split") return splitPdf(files, options, onProgress);
  if (toolId === "pdf-rotate") return rotatePdf(files, options, onProgress);
  if (toolId === "pdf-extract") return extractPdf(files, options, onProgress);
  if (toolId === "pdf-unlock") return unlockPdf(files, options, onProgress);
  if (toolId === "image-crop") return imageCrop(files, options, onProgress);
  if (toolId === "image-resize") return imageResize(files, options, onProgress);
  if (toolId === "image-rotate") return imageRotate(files, options, onProgress);
  if (toolId === "image-adjust") return imageAdjust(files, options, onProgress);
  if (toolId === "image-remove-metadata") return imageRemoveMetadata(files, options, onProgress);
  if (toolId === "csv-to-json") return csvToJson(files, options, onProgress);
  if (toolId === "json-to-csv") return jsonToCsv(files, options, onProgress);
  return runToolStub(toolId, onProgress);
}

/* ---------- Shared image/PDF helpers ---------- */
// Pinned library URLs are intentional. Files are processed locally and never leave the device.
function baseNameOf(name) {
  return String(name || "").replace(/\.[^.]+$/, "");
}

function extOf(name) {
  const m = String(name || "").toLowerCase().match(/\.([a-z0-9]+)$/);
  return m ? (m[1] === "jpeg" ? "jpg" : m[1]) : "";
}

function uniqueName(name, used) {
  const clean = String(name || "");
  if (!used[clean]) { used[clean] = 1; return clean; }
  const m = clean.match(/^(.*?)(\.[^.]+)$/);
  const stem = m ? m[1] : clean;
  const ext = m ? m[2] : "";
  let n = 2;
  let next = stem + "-" + n + ext;
  while (used[next]) { n += 1; next = stem + "-" + n + ext; }
  used[next] = 1;
  return next;
}

function scaleToMaxSide(w, h, maxSide) {
  const longest = Math.max(w, h);
  if (longest <= maxSide) return { w: w, h: h, scale: 1 };
  const scale = maxSide / longest;
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)), scale: scale };
}

async function loadImageSource(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await new Promise(function (resolve, reject) {
      img.onload = function () { resolve(); };
      img.onerror = function () { reject(new Error("decode")); };
    });
    if (typeof img.decode === "function") {
      try { await img.decode(); } catch (e) { /* onload already fired */ }
    }
    return { img: img, url: url, width: img.naturalWidth || img.width, height: img.naturalHeight || img.height };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

function drawToCanvas(img, width, height, fillWhite) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (fillWhite) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);
  return { canvas: canvas, ctx: ctx };
}

function canvasToBlob(canvas, type, quality) {
  return new Promise(function (resolve) {
    canvas.toBlob(function (blob) { resolve(blob); }, type, quality);
  });
}

function hasTransparency(ctx, width, height) {
  // Sample pixels to detect transparency without scanning every pixel on huge images.
  const sampleW = Math.min(width, 64);
  const sampleH = Math.min(height, 64);
  const xStep = Math.max(1, Math.floor(width / sampleW));
  const yStep = Math.max(1, Math.floor(height / sampleH));
  for (let y = 0; y < height; y += yStep) {
    for (let x = 0; x < width; x += xStep) {
      const alpha = ctx.getImageData(x, y, 1, 1).data[3];
      if (alpha < 255) return true;
    }
  }
  return false;
}

async function exportImageCanvas(sourceCanvas, format, quality) {
  // format: 'jpg' | 'png' | 'webp'
  const fmt = format === "jpg" ? "jpeg" : format;
  const mime = "image/" + fmt;
  let canvas = sourceCanvas;
  if (format === "jpg") {
    const flat = document.createElement("canvas");
    flat.width = sourceCanvas.width;
    flat.height = sourceCanvas.height;
    const ctx = flat.getContext("2d");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, flat.width, flat.height);
    ctx.drawImage(sourceCanvas, 0, 0);
    canvas = flat;
  }
  let blob = await canvasToBlob(canvas, mime, (format === "png") ? undefined : quality);
  if (canvas !== sourceCanvas) { canvas.width = 0; canvas.height = 0; }
  if (!blob) throw new Error("export-failed");
  // Some browsers can't encode WebP and silently return PNG.
  if (format === "webp" && blob.type && blob.type !== "image/webp") {
    return { blob: blob, actual: "png", unsupportedWebp: true };
  }
  return { blob: blob, actual: format, unsupportedWebp: false };
}

function imageNote(before, after, keptOriginal) {
  if (keptOriginal) return "Already small, kept the original";
  const pct = before > 0 ? Math.round((1 - (after / before)) * 100) : 0;
  if (pct > 0) return formatBytes(before) + " to " + formatBytes(after) + ", " + pct + "% smaller";
  if (pct < 0) return formatBytes(before) + " to " + formatBytes(after) + ", " + Math.abs(pct) + "% bigger";
  return formatBytes(before) + " to " + formatBytes(after);
}

function shortErrName(entry) { return entry && entry.name ? entry.name : "file"; }

function runToolStub(toolId, onProgress) {
  const tool = toolById(toolId);
  return new Promise(function (resolve) {
    const steps = [0.2, 0.45, 0.7, 0.9, 1];
    let index = 0;
    function tick() {
      if (index >= steps.length) {
        resolve({
          ok: false,
          errorAction: "back",
          message: (tool ? tool.name : "This tool") + " isn’t built yet. It’s coming in the next step."
        });
        return;
      }
      onProgress(steps[index], "Getting things ready…");
      index += 1;
      window.setTimeout(tick, 130);
    }
    tick();
  });
}

let jsPdfPromise = null;
function loadJsPdf() {
  if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
  if (jsPdfPromise) return jsPdfPromise;

  // This is the only external script besides Google Fonts, and it is only loaded
  // when the user presses Create PDF. The version is pinned so the app stays predictable.
  jsPdfPromise = new Promise(function (resolve, reject) {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
    script.async = true;
    script.onload = function () {
      if (window.jspdf && window.jspdf.jsPDF) resolve(window.jspdf.jsPDF);
      else reject(new Error("jsPDF did not load"));
    };
    script.onerror = function () { reject(new Error("jsPDF failed to load")); };
    document.head.appendChild(script);
  }).catch(function (error) {
    jsPdfPromise = null;
    throw error;
  });

  return jsPdfPromise;
}

function readImageFile(file) {
  return new Promise(function (resolve, reject) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = function () {
      if (typeof img.decode === "function") {
        img.decode().then(function () { resolve({ img: img, url: url }); }, function () { resolve({ img: img, url: url }); });
      } else {
        resolve({ img: img, url: url });
      }
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image"));
    };
    img.decoding = "async";
    img.src = url;
  });
}

async function imageToPdf(entries, options, onProgress) {
  let JsPDF;
  try {
    JsPDF = await loadJsPdf();
  } catch (error) {
    return { ok: false, message: "Couldn’t load the PDF library. Check your connection and try again." };
  }

  const total = entries.length;
  const marginMap = { "None": 0, "Small": 24, "Medium": 48 };
  const margin = marginMap[options.margin] != null ? marginMap[options.margin] : 24;
  const pageSize = options.size || "A4";
  const orientPref = options.orient || "Auto";

  let doc = null;

  for (let i = 0; i < total; i += 1) {
    const entry = entries[i];
    onProgress(i / total, "Page " + (i + 1) + " of " + total);

    let loaded;
    try {
      loaded = await readImageFile(entry.file);
    } catch (error) {
      return { ok: false, message: "Couldn’t read \"" + entry.name + "\". Try removing it and adding it again." };
    }

    const img = loaded.img;
    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;

    if (!naturalW || !naturalH) {
      URL.revokeObjectURL(loaded.url);
      return { ok: false, message: "Couldn’t read \"" + entry.name + "\". Try removing it and adding it again." };
    }

    // Scale down very large images to keep memory use sane.
    const maxSide = 4000;
    let drawW = naturalW;
    let drawH = naturalH;
    const longest = Math.max(drawW, drawH);
    if (longest > maxSide) {
      const scale = maxSide / longest;
      drawW = Math.round(drawW * scale);
      drawH = Math.round(drawH * scale);
    }

    const canvas = document.createElement("canvas");
    canvas.width = drawW;
    canvas.height = drawH;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, drawW, drawH);
    URL.revokeObjectURL(loaded.url);

    const ext = (entry.ext || "").toLowerCase();
    const transparent = (ext === "png" || ext === "webp") ? hasTransparency(ctx, drawW, drawH) : false;

    let dataUrl;
    let format;
    if (transparent) {
      format = "PNG";
      dataUrl = canvas.toDataURL("image/png");
    } else {
      format = "JPEG";
      // Fill with white before JPEG export so transparent areas don't turn black.
      const flat = document.createElement("canvas");
      flat.width = drawW;
      flat.height = drawH;
      const fctx = flat.getContext("2d");
      fctx.fillStyle = "#FFFFFF";
      fctx.fillRect(0, 0, drawW, drawH);
      fctx.drawImage(canvas, 0, 0);
      dataUrl = flat.toDataURL("image/jpeg", 0.92);
      flat.width = 0;
      flat.height = 0;
    }

    // Release the source canvas.
    canvas.width = 0;
    canvas.height = 0;

    // Work out the page size.
    let pageW;
    let pageH;
    let orient;
    if (pageSize === "Fit to image") {
      const pxToPt = 72 / 96;
      const maxPt = 14400; // jsPDF limit safety margin
      let wPt = drawW * pxToPt;
      let hPt = drawH * pxToPt;
      const scale = Math.min(1, maxPt / Math.max(wPt, hPt));
      wPt = wPt * scale;
      hPt = hPt * scale;
      const minInner = 10;
      pageW = wPt + margin * 2;
      pageH = hPt + margin * 2;
      if (pageW < margin * 2 + minInner) pageW = margin * 2 + minInner;
      if (pageH < margin * 2 + minInner) pageH = margin * 2 + minInner;
      orient = pageW >= pageH ? "landscape" : "portrait";
    } else {
      const sizes = { "A4": [595.28, 841.89], "Letter": [612, 792] };
      const base = sizes[pageSize] || sizes["A4"];
      if (orientPref === "Landscape") orient = "landscape";
      else if (orientPref === "Portrait") orient = "portrait";
      else orient = drawW >= drawH ? "landscape" : "portrait";
      pageW = orient === "landscape" ? base[1] : base[0];
      pageH = orient === "landscape" ? base[0] : base[1];
    }

    const innerW = Math.max(1, pageW - margin * 2);
    const innerH = Math.max(1, pageH - margin * 2);
    const ratio = Math.min(innerW / drawW, innerH / drawH);
    const imgW = drawW * ratio;
    const imgH = drawH * ratio;
    const x = margin + (innerW - imgW) / 2;
    const y = margin + (innerH - imgH) / 2;

    if (!doc) {
      doc = new JsPDF({ orientation: orient, unit: "pt", format: [pageW, pageH] });
    } else {
      doc.addPage([pageW, pageH], orient);
    }
    doc.addImage(dataUrl, format, x, y, imgW, imgH, undefined, "FAST");

    onProgress((i + 1) / total, "Page " + (i + 1) + " of " + total);
  }

  if (!doc) return { ok: false, message: "Add at least one image to continue." };

  const blob = doc.output("blob");
  const name = sanitizeFileName(options.name || "images") + ".pdf";
  return { ok: true, blob: blob, name: name, filename: name, size: blob.size, pageCount: total };
}

async function imageConvert(entries, options, onProgress) {
  const total = entries.length;
  const outFormat = (options.format || "PNG").toLowerCase(); // jpg/png/webp
  const quality = Math.min(100, Math.max(50, Number(options.quality) || 90)) / 100;
  const usedNames = {};
  const files = [];
  const failed = [];

  for (let i = 0; i < total; i += 1) {
    const entry = entries[i];
    onProgress(i / total, "File " + (i + 1) + " of " + total);
    try {
      const src = await loadImageSource(entry.file);
      const scaled = scaleToMaxSide(src.width, src.height, 8000);
      const { canvas } = drawToCanvas(src.img, scaled.w, scaled.h, false);
      URL.revokeObjectURL(src.url);

      const exported = await exportImageCanvas(canvas, outFormat, quality);
      canvas.width = 0; canvas.height = 0;
      if (exported.unsupportedWebp) {
        files.forEach(function (f) { /* keep */ });
        // Can't create webp in this browser
        // cleanup already done for this file
        return { ok: false, message: "This browser can’t create WebP files. Try JPG or PNG." };
      }

      const ext = outFormat === "jpg" ? "jpg" : outFormat;
      const base = sanitizeFileName(baseNameOf(entry.name)) || "image";
      const name = uniqueName(base + "." + ext, usedNames);
      const note = imageNote(entry.size, exported.blob.size, false) + ((extOf(entry.name) === ext) ? (imageNote(entry.size, exported.blob.size, false) ? " · Same format as the original" : "Same format as the original") : "");
      // simpler: build note as spec
      files.push({ blob: exported.blob, name: name, size: exported.blob.size, note: buildConvertNote(entry, exported.blob, outFormat) });
    } catch (err) {
      failed.push(shortErrName(entry));
    }
    onProgress((i + 1) / total, "File " + (i + 1) + " of " + total);
  }

  if (!files.length) {
    return { ok: false, message: "None of the files could be converted. " + (failed.length ? "Check: " + failed.join(", ") : "") };
  }
  const result = { ok: true, files: files, zipName: "converted-images.zip" };
  if (failed.length) result.message = failed.length + " file" + (failed.length === 1 ? "" : "s") + " couldn’t be converted: " + failed.join(", ") + ". The good files are ready.";
  return result;
}

function buildConvertNote(entry, blob, outFormat) {
  const ext = outFormat === "jpg" ? "jpg" : outFormat;
  const same = extOf(entry.name) === ext;
  const sizeNote = formatBytes(entry.size) + " to " + formatBytes(blob.size);
  return same ? sizeNote + " · Same format as the original" : sizeNote;
}

async function imageCompress(entries, options, onProgress) {
  const total = entries.length;
  const quality = Math.min(95, Math.max(40, Number(options.quality) || 75)) / 100;
  const maxWMap = { "Original": 0, "3840 px": 3840, "1920 px": 1920, "1280 px": 1280 };
  const maxW = maxWMap[options.maxw] || 0;
  const outMode = options.format || "Auto";
  const usedNames = {};
  const files = [];
  const failed = [];
  let beforeTotal = 0;
  let afterTotal = 0;

  for (let i = 0; i < total; i += 1) {
    const entry = entries[i];
    onProgress(i / total, "File " + (i + 1) + " of " + total);
    try {
      const src = await loadImageSource(entry.file);
      let targetW = src.width;
      let targetH = src.height;
      if (maxW && src.width > maxW) {
        const scale = maxW / src.width;
        targetW = Math.max(1, Math.round(src.width * scale));
        targetH = Math.max(1, Math.round(src.height * scale));
      }
      const capped = scaleToMaxSide(targetW, targetH, 8000);
      targetW = capped.w; targetH = capped.h;

      const { canvas, ctx } = drawToCanvas(src.img, targetW, targetH, false);
      URL.revokeObjectURL(src.url);

      const srcExt = extOf(entry.name);
      let targetFormat = "jpg";
      if (outMode === "JPG") targetFormat = "jpg";
      else if (outMode === "WebP") targetFormat = "webp";
      else {
        // Auto
        if (srcExt === "jpg") targetFormat = "jpg";
        else if (srcExt === "webp") targetFormat = "webp";
        else if (srcExt === "png") {
          targetFormat = hasTransparency(ctx, targetW, targetH) ? "png" : "jpg";
        } else {
          targetFormat = "jpg";
        }
      }

      const exported = await exportImageCanvas(canvas, targetFormat, quality);
      canvas.width = 0; canvas.height = 0;
      if (exported.unsupportedWebp) {
        return { ok: false, message: "This browser can’t create WebP files. Try JPG or PNG." };
      }

      let outBlob = exported.blob;
      let outNameExt = targetFormat === "jpg" ? "jpg" : targetFormat;
      let keptOriginal = false;
      // Never make a file bigger. If not smaller, keep original bytes.
      if (outBlob.size >= entry.size) {
        outBlob = entry.file;
        outNameExt = srcExt || "jpg";
        keptOriginal = true;
      }

      const base = sanitizeFileName(baseNameOf(entry.name)) || "image";
      const name = uniqueName(base + "." + outNameExt, usedNames);
      beforeTotal += entry.size;
      afterTotal += outBlob.size;
      files.push({ blob: outBlob, name: name, size: outBlob.size, note: imageNote(entry.size, outBlob.size, keptOriginal) });
    } catch (err) {
      failed.push(shortErrName(entry));
    }
    onProgress((i + 1) / total, "File " + (i + 1) + " of " + total);
  }

  if (!files.length) {
    return { ok: false, message: "None of the files could be compressed. " + (failed.length ? "Check: " + failed.join(", ") : "") };
  }
  const savedPct = beforeTotal > 0 ? Math.round((1 - (afterTotal / beforeTotal)) * 100) : 0;
  const summary = "Total: " + formatBytes(beforeTotal) + " to " + formatBytes(afterTotal) + (savedPct > 0 ? ", " + savedPct + "% smaller" : savedPct < 0 ? ", " + Math.abs(savedPct) + "% bigger" : ", no change");
  const result = { ok: true, files: files, zipName: "compressed-images.zip", summary: summary };
  if (failed.length) result.message = failed.length + " file" + (failed.length === 1 ? "" : "s") + " couldn’t be compressed: " + failed.join(", ") + ". The good files are ready.";
  return result;
}

/* ---------- More image tools (local Canvas processing) ---------- */
function clampNumber(value, min, max) {
  const n = Number(value);
  if (!isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function imageSourceExt(entry) {
  const ext = extOf(entry && entry.name);
  return ext === "jpg" || ext === "png" || ext === "webp" ? ext : "png";
}

function imageFormatForChoice(choice, entry) {
  if (choice === "JPG") return "jpg";
  if (choice === "PNG") return "png";
  if (choice === "WebP") return "webp";
  return imageSourceExt(entry);
}

function signedNumber(n) {
  return (n > 0 ? "+" : "") + n;
}

// Exports a canvas and always releases its bitmap memory.
async function exportCanvasFile(canvas, ext, quality) {
  try {
    const exported = await exportImageCanvas(canvas, ext, quality);
    if (exported.unsupportedWebp) {
      const err = new Error("webp-unsupported");
      err.userMessage = "This browser can’t create WebP files. Try JPG or PNG.";
      throw err;
    }
    return exported.blob;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

// Runs one Canvas transform per image and collects downloadable files.
async function runImageBatch(entries, onProgress, renderOne) {
  const total = entries.length;
  const files = [];
  const failed = [];
  const usedNames = {};
  let fatal = "";

  for (let i = 0; i < total; i += 1) {
    const entry = entries[i];
    onProgress(i / total, "File " + (i + 1) + " of " + total);
    let src = null;

    try {
      src = await loadImageSource(entry.file);
      const out = await renderOne(src, entry);
      if (out && out.blob) {
        const base = sanitizeFileName(baseNameOf(entry.name)) || "image";
        const name = uniqueName(base + (out.suffix || "") + "." + out.ext, usedNames);
        files.push({ blob: out.blob, name: name, size: out.blob.size, note: out.note || "" });
      }
    } catch (err) {
      failed.push(shortErrName(entry));
      if (err && err.userMessage) fatal = err.userMessage;
    } finally {
      if (src) URL.revokeObjectURL(src.url);
    }

    onProgress((i + 1) / total, "File " + (i + 1) + " of " + total);
  }

  return { files: files, failed: failed, fatal: fatal };
}

function batchResult(batch, zipName) {
  if (!batch.files.length) {
    if (batch.fatal) return { ok: false, message: batch.fatal };
    return {
      ok: false,
      message: "None of the images could be processed. " + (batch.failed.length ? "Check: " + batch.failed.join(", ") : "")
    };
  }

  const result = { ok: true, files: batch.files, zipName: zipName };
  if (batch.failed.length) {
    result.message = batch.failed.length + " file" + (batch.failed.length === 1 ? "" : "s") + " couldn’t be processed: " + batch.failed.join(", ") + ". The good files are ready.";
  }
  return result;
}

async function imageCrop(entries, options, onProgress) {
  const entry = entries[0];
  if (!entry) return { ok: false, message: "Add an image to crop." };

  onProgress(0.15, "Reading the image…");
  let src;
  try {
    src = await loadImageSource(entry.file);
  } catch (err) {
    return { ok: false, message: "Couldn’t read \"" + shortErrName(entry) + "\". Try removing it and adding it again." };
  }

  try {
    const W = src.width;
    const H = src.height;
    if (!W || !H) {
      return { ok: false, message: "Couldn’t read \"" + shortErrName(entry) + "\". Try removing it and adding it again." };
    }

    const aspect = options.aspect || "Free";
    let x = clampNumber(options.xPct, 0, 90) / 100 * W;
    let y = clampNumber(options.yPct, 0, 90) / 100 * H;
    let w = clampNumber(options.wPct, 10, 100) / 100 * W;
    let h = clampNumber(options.hPct, 10, 100) / 100 * H;

    // Keep the requested box inside the image before fitting the aspect ratio.
    w = Math.min(w, W - x);
    h = Math.min(h, H - y);

    if (aspect !== "Free") {
      const ratio = aspect === "1:1" ? 1 : (aspect === "4:3" ? 4 / 3 : 16 / 9);
      let cw = w;
      let ch = cw / ratio;
      if (ch > h) { ch = h; cw = ch * ratio; }
      x += (w - cw) / 2;
      y += (h - ch) / 2;
      w = cw;
      h = ch;
    }

    x = Math.max(0, Math.round(x));
    y = Math.max(0, Math.round(y));
    w = Math.max(1, Math.round(w));
    h = Math.max(1, Math.round(h));
    if (x + w > W) w = W - x;
    if (y + h > H) h = H - y;
    if (w < 1 || h < 1) {
      return { ok: false, message: "That crop area is outside the image. Move it back inside and try again.", errorAction: "back" };
    }

    onProgress(0.55, "Cropping…");
    const capped = scaleToMaxSide(w, h, 8000);
    const outW = capped.w;
    const outH = capped.h;
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(src.img, x, y, w, h, 0, 0, outW, outH);

    const ext = imageSourceExt(entry);
    const blob = await exportCanvasFile(canvas, ext, 0.92);
    const base = sanitizeFileName(baseNameOf(entry.name)) || "image";
    onProgress(1, "Done");
    return {
      ok: true,
      blob: blob,
      name: base + "-cropped." + ext,
      size: blob.size,
      note: outW + " × " + outH + " px"
    };
  } catch (err) {
    if (err && err.userMessage) return { ok: false, message: err.userMessage, errorAction: "back" };
    return { ok: false, message: "Couldn’t crop this image. Try another one." };
  } finally {
    URL.revokeObjectURL(src.url);
  }
}

async function imageResize(entries, options, onProgress) {
  const mode = options.mode || "Fit inside";
  const wantFormat = options.format || "Keep original";
  const boundW = Math.round(clampNumber(options.width, 0, 8000));
  const boundH = Math.round(clampNumber(options.height, 0, 8000));
  const scalePct = clampNumber(options.scale, 10, 200);

  const batch = await runImageBatch(entries, onProgress, async function (src, entry) {
    const W = src.width;
    const H = src.height;
    let tw = W;
    let th = H;

    if (mode === "Scale %") {
      const factor = scalePct / 100;
      tw = W * factor;
      th = H * factor;
    } else if (mode === "Exact size") {
      if (boundW > 0 && boundH > 0) {
        tw = boundW;
        th = boundH;
      } else if (boundW > 0) {
        tw = boundW;
        th = H * (boundW / W);
      } else if (boundH > 0) {
        th = boundH;
        tw = W * (boundH / H);
      }
    } else {
      // Fit inside: width and height are maximum bounds, aspect preserved.
      const maxW = boundW > 0 ? boundW : W;
      const maxH = boundH > 0 ? boundH : H;
      const fit = Math.min(maxW / W, maxH / H);
      tw = W * fit;
      th = H * fit;
    }

    tw = Math.max(1, Math.round(tw));
    th = Math.max(1, Math.round(th));
    const capped = scaleToMaxSide(tw, th, 8000);
    tw = capped.w;
    th = capped.h;

    const canvas = document.createElement("canvas");
    canvas.width = tw;
    canvas.height = th;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(src.img, 0, 0, tw, th);

    const ext = imageFormatForChoice(wantFormat, entry);
    const blob = await exportCanvasFile(canvas, ext, 0.92);
    return {
      blob: blob,
      ext: ext,
      suffix: "-resized",
      note: W + " × " + H + " px to " + tw + " × " + th + " px"
    };
  });

  return batchResult(batch, "resized-images.zip");
}

async function imageRotate(entries, options, onProgress) {
  const angleChoice = options.angle || "90° right";
  const angle = angleChoice === "180°" ? 180 : (angleChoice === "90° left" ? 270 : 90);
  const doFlip = options.flip === "Yes";

  const batch = await runImageBatch(entries, onProgress, async function (src, entry) {
    const size = scaleToMaxSide(src.width, src.height, 8000);
    const sW = size.w;
    const sH = size.h;
    const swap = angle === 90 || angle === 270;
    const outW = swap ? sH : sW;
    const outH = swap ? sW : sH;

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    ctx.translate(outW / 2, outH / 2);
    if (doFlip) ctx.scale(-1, 1);
    ctx.rotate(angle * Math.PI / 180);
    ctx.drawImage(src.img, -sW / 2, -sH / 2, sW, sH);

    const ext = imageSourceExt(entry);
    const blob = await exportCanvasFile(canvas, ext, 0.92);
    return {
      blob: blob,
      ext: ext,
      suffix: "-rotated",
      note: angleChoice + (doFlip ? " · flipped" : "")
    };
  });

  return batchResult(batch, "rotated-images.zip");
}

// Pixel fallback for browsers without Canvas 2D filter support.
function applyPixelAdjustments(ctx, w, h, brightness, contrast, saturation) {
  let imageData;
  try {
    imageData = ctx.getImageData(0, 0, w, h);
  } catch (e) {
    return;
  }

  const data = imageData.data;
  const add = brightness * 2.55;
  const cFactor = 1 + contrast / 50;
  const sFactor = 1 + saturation / 50;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i] + add;
    let g = data[i + 1] + add;
    let b = data[i + 2] + add;

    r = (r - 128) * cFactor + 128;
    g = (g - 128) * cFactor + 128;
    b = (b - 128) * cFactor + 128;

    const gray = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    r = gray + (r - gray) * sFactor;
    g = gray + (g - gray) * sFactor;
    b = gray + (b - gray) * sFactor;

    data[i] = r < 0 ? 0 : (r > 255 ? 255 : r);
    data[i + 1] = g < 0 ? 0 : (g > 255 ? 255 : g);
    data[i + 2] = b < 0 ? 0 : (b > 255 ? 255 : b);
  }

  ctx.putImageData(imageData, 0, 0);
}

async function imageAdjust(entries, options, onProgress) {
  const brightness = Math.round(clampNumber(options.brightness, -50, 50));
  const contrast = Math.round(clampNumber(options.contrast, -50, 50));
  const saturation = Math.round(clampNumber(options.saturation, -50, 50));
  const note = "b " + signedNumber(brightness) + " · c " + signedNumber(contrast) + " · s " + signedNumber(saturation);

  const batch = await runImageBatch(entries, onProgress, async function (src, entry) {
    const size = scaleToMaxSide(src.width, src.height, 8000);
    const w = size.w;
    const h = size.h;

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");

    let usedFilter = false;
    if (typeof ctx.filter === "string") {
      ctx.filter = "brightness(" + (100 + brightness) + "%) contrast(" + (100 + contrast) + "%) saturate(" + (100 + saturation) + "%)";
      usedFilter = true;
    }
    ctx.drawImage(src.img, 0, 0, w, h);
    if (usedFilter) {
      ctx.filter = "none";
    } else {
      applyPixelAdjustments(ctx, w, h, brightness, contrast, saturation);
    }

    const ext = imageSourceExt(entry);
    const blob = await exportCanvasFile(canvas, ext, 0.92);
    return { blob: blob, ext: ext, suffix: "-adjusted", note: note };
  });

  return batchResult(batch, "adjusted-images.zip");
}

async function imageRemoveMetadata(entries, options, onProgress) {
  let beforeTotal = 0;

  const batch = await runImageBatch(entries, onProgress, async function (src, entry) {
    const size = scaleToMaxSide(src.width, src.height, 8000);
    const w = size.w;
    const h = size.h;

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(src.img, 0, 0, w, h);

    const ext = imageSourceExt(entry);
    const blob = await exportCanvasFile(canvas, ext, 0.92);
    beforeTotal += entry.size || 0;
    return {
      blob: blob,
      ext: ext,
      suffix: "-clean",
      note: "EXIF removed · " + imageNote(entry.size, blob.size, false)
    };
  });

  const result = batchResult(batch, "cleaned-images.zip");
  if (result.ok) {
    const afterTotal = result.files.reduce(function (sum, file) { return sum + (file.size || 0); }, 0);
    result.summary = "Total: " + formatBytes(beforeTotal) + " to " + formatBytes(afterTotal) + " · metadata removed";
  }
  return result;
}

/* ---------- Data tools (CSV <-> JSON, fully local) ---------- */
// RFC-4180 style parser: quoted fields, doubled quotes, and delimiters or
// newlines inside quotes are all handled. CRLF and LF both work.
function parseCsvText(text, delimiter) {
  let source = String(text || "");
  if (source.charCodeAt(0) === 0xFEFF) source = source.slice(1);

  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  let i = 0;

  while (i < source.length) {
    const ch = source[i];

    if (inQuotes) {
      if (ch === '"') {
        if (source[i + 1] === '"') { field += '"'; i += 2; continue; }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
      continue;
    }

    if (ch === '"') { inQuotes = true; i += 1; continue; }
    if (ch === delimiter) { row.push(field); field = ""; i += 1; continue; }
    if (ch === "\r") {
      if (source[i + 1] === "\n") i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i += 1;
      continue;
    }
    if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i += 1;
      continue;
    }

    field += ch;
    i += 1;
  }

  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }

  // Drop rows that are completely blank (usually trailing newlines).
  return rows.filter(function (cells) {
    return cells.some(function (cell) { return String(cell).trim() !== ""; });
  });
}

function countDelimiterOutsideQuotes(line, delimiter) {
  let inQuotes = false;
  let count = 0;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') i += 1;
      else inQuotes = !inQuotes;
    } else if (!inQuotes && ch === delimiter) {
      count += 1;
    }
  }
  return count;
}

function detectCsvDelimiter(text) {
  const firstLine = String(text || "").split(/\r?\n/)[0] || "";
  const candidates = [",", ";", "\t"];
  let best = ",";
  let bestCount = 0;
  candidates.forEach(function (delimiter) {
    const count = countDelimiterOutsideQuotes(firstLine, delimiter);
    if (count > bestCount) { bestCount = count; best = delimiter; }
  });
  return best;
}

function coerceCsvValue(raw) {
  const value = String(raw == null ? "" : raw).trim();
  if (value === "") return "";
  const lower = value.toLowerCase();
  if (lower === "true") return true;
  if (lower === "false") return false;
  if (lower === "null") return null;
  // Preserve leading-zero codes (zip codes, IDs) as strings.
  if (/^[+-]?0\d/.test(value)) return raw;
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(value)) return Number(value);
  return raw;
}

function csvCellValue(raw, coerce) {
  if (raw === undefined) return "";
  return coerce ? coerceCsvValue(raw) : raw;
}

function uniqueCsvHeaders(firstRow, maxCols) {
  const headers = [];
  const seen = {};
  const count = Math.max(firstRow.length, maxCols);
  for (let i = 0; i < count; i += 1) {
    let key = String(firstRow[i] == null ? "" : firstRow[i]).trim() || ("column" + (i + 1));
    let base = key;
    let n = 2;
    while (seen[key]) { key = base + "_" + n; n += 1; }
    seen[key] = 1;
    headers.push(key);
  }
  return headers;
}

async function csvToJson(entries, options, onProgress) {
  const total = entries.length;
  if (!total) return { ok: false, message: "Add a CSV file to convert." };

  const delimiterChoice = options.delimiter || "Auto-detect";
  const fixedDelimiter = delimiterChoice === "Comma (,)" ? ","
    : delimiterChoice === "Semicolon (;)" ? ";"
    : delimiterChoice === "Tab" ? "\t" : "";
  const useHeaders = (options.header || "First row is headers") === "First row is headers";
  const pretty = (options.format || "Pretty (2 spaces)") !== "Minified";
  const coerce = (options.parseTypes || "Auto (numbers & booleans)") !== "Keep all as strings";

  const files = [];
  const failed = [];
  const usedNames = {};
  let firstError = "";
  let totalRows = 0;
  let totalCols = 0;

  for (let i = 0; i < total; i += 1) {
    const entry = entries[i];
    onProgress(i / total, "File " + (i + 1) + " of " + total);

    let text;
    try {
      text = await entry.file.text();
    } catch (err) {
      firstError = firstError || "Couldn’t read \"" + shortErrName(entry) + "\".";
      failed.push(shortErrName(entry));
      continue;
    }

    if (!text.trim()) {
      firstError = firstError || "That CSV file is empty.";
      failed.push(shortErrName(entry));
      continue;
    }

    const delimiter = fixedDelimiter || detectCsvDelimiter(text);
    const rows = parseCsvText(text, delimiter);
    if (!rows.length) {
      firstError = firstError || "\"" + shortErrName(entry) + "\" has no rows to convert.";
      failed.push(shortErrName(entry));
      continue;
    }

    const maxCols = rows.reduce(function (max, row) { return Math.max(max, row.length); }, 0);
    let data;
    let rowsOut;
    let colsOut;

    if (useHeaders) {
      const headers = uniqueCsvHeaders(rows[0], maxCols);
      const body = rows.slice(1);
      data = body.map(function (row) {
        const obj = {};
        headers.forEach(function (key, index) {
          obj[key] = csvCellValue(row[index], coerce);
        });
        return obj;
      });
      rowsOut = body.length;
      colsOut = headers.length;
    } else {
      data = rows.map(function (row) {
        return row.map(function (cell) { return csvCellValue(cell, coerce); });
      });
      rowsOut = rows.length;
      colsOut = maxCols;
    }

    const json = pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data);
    const blob = new Blob([json], { type: "application/json" });
    const base = sanitizeFileName(baseNameOf(entry.name)) || "data";
    const name = uniqueName(base + ".json", usedNames);
    files.push({
      blob: blob,
      name: name,
      size: blob.size,
      note: rowsOut + " row" + (rowsOut === 1 ? "" : "s") + " × " + colsOut + " column" + (colsOut === 1 ? "" : "s")
    });
    totalRows += rowsOut;
    totalCols = Math.max(totalCols, colsOut);
    onProgress((i + 1) / total, "File " + (i + 1) + " of " + total);
  }

  if (!files.length) {
    return { ok: false, message: firstError || "None of these CSV files could be converted." };
  }

  const result = { ok: true, files: files, zipName: "json-files.zip" };
  if (failed.length) {
    result.message = failed.length + " file" + (failed.length === 1 ? "" : "s") +
      " couldn’t be converted: " + failed.join(", ") + ". The good files are ready.";
  }
  if (files.length > 1) {
    result.summary = files.length + " files · " + totalRows + " rows · up to " + totalCols + " columns";
  }
  onProgress(1, "Done");
  return result;
}

function flattenJsonRow(row) {
  const out = {};
  Object.keys(row).forEach(function (key) {
    const value = row[key];
    const fullKey = key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      const nested = flattenJsonRow(value);
      Object.keys(nested).forEach(function (child) {
        out[fullKey + "." + child] = nested[child];
      });
    } else {
      out[fullKey] = value;
    }
  });
  return out;
}

function jsonCellText(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") {
    try { return JSON.stringify(value); }
    catch (err) { return String(value); }
  }
  return String(value);
}

function escapeCsvCell(value, delimiter) {
  const text = String(value == null ? "" : value);
  if (text.indexOf('"') !== -1 || text.indexOf(delimiter) !== -1 || /[\r\n]/.test(text)) {
    return '"' + text.replace(/"/g, '""') + '"';
  }
  return text;
}

async function jsonToCsv(entries, options, onProgress) {
  const total = entries.length;
  if (!total) return { ok: false, message: "Add a JSON file to convert." };

  const delimiter = options.delimiter === "Semicolon (;)" ? ";"
    : options.delimiter === "Tab" ? "\t" : ",";
  const flatten = (options.flatten || "Flatten nested keys (a.b)") !== "Stringify nested values";
  const includeHeader = (options.includeHeader || "Include header row") !== "Values only";

  const files = [];
  const failed = [];
  const usedNames = {};
  let firstError = "";
  let totalRows = 0;
  let totalCols = 0;

  for (let i = 0; i < total; i += 1) {
    const entry = entries[i];
    onProgress(i / total, "File " + (i + 1) + " of " + total);

    let text;
    try {
      text = await entry.file.text();
    } catch (err) {
      firstError = firstError || "Couldn’t read \"" + shortErrName(entry) + "\".";
      failed.push(shortErrName(entry));
      continue;
    }

    if (!text.trim()) {
      firstError = firstError || "That JSON file is empty.";
      failed.push(shortErrName(entry));
      continue;
    }

    const cleanText = text.replace(/^\uFEFF/, "");

    let parsed;
    try {
      parsed = JSON.parse(cleanText);
    } catch (err) {
      firstError = firstError || "Couldn’t read \"" + shortErrName(entry) + "\": the JSON looks malformed.";
      failed.push(shortErrName(entry));
      continue;
    }

    let rows = null;
    if (Array.isArray(parsed)) {
      rows = parsed;
    } else if (parsed && typeof parsed === "object") {
      const arrayKey = Object.keys(parsed).find(function (key) { return Array.isArray(parsed[key]); });
      if (arrayKey) rows = parsed[arrayKey];
    }

    if (!rows) {
      firstError = firstError || "This JSON isn’t a table. Use an array of objects, or an object with an array property.";
      failed.push(shortErrName(entry));
      continue;
    }

    if (!rows.length) {
      firstError = firstError || "This JSON array is empty.";
      failed.push(shortErrName(entry));
      continue;
    }

    const normalized = rows.map(function (row) {
      if (row && typeof row === "object" && !Array.isArray(row)) {
        return flatten ? flattenJsonRow(row) : row;
      }
      return { value: row };
    });

    const headers = [];
    const seenKeys = {};
    normalized.forEach(function (row) {
      Object.keys(row).forEach(function (key) {
        if (!seenKeys[key]) { seenKeys[key] = 1; headers.push(key); }
      });
    });

    if (!headers.length) {
      firstError = firstError || "This JSON doesn’t have any columns to write.";
      failed.push(shortErrName(entry));
      continue;
    }

    const lines = [];
    if (includeHeader) {
      lines.push(headers.map(function (header) { return escapeCsvCell(header, delimiter); }).join(delimiter));
    }
    normalized.forEach(function (row) {
      lines.push(headers.map(function (header) {
        return escapeCsvCell(jsonCellText(row[header]), delimiter);
      }).join(delimiter));
    });

    const csv = lines.join("\r\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const base = sanitizeFileName(baseNameOf(entry.name)) || "data";
    const name = uniqueName(base + ".csv", usedNames);
    files.push({
      blob: blob,
      name: name,
      size: blob.size,
      note: normalized.length + " row" + (normalized.length === 1 ? "" : "s") + " × " + headers.length + " column" + (headers.length === 1 ? "" : "s")
    });
    totalRows += normalized.length;
    totalCols = Math.max(totalCols, headers.length);
    onProgress((i + 1) / total, "File " + (i + 1) + " of " + total);
  }

  if (!files.length) {
    return { ok: false, message: firstError || "None of these JSON files could be converted." };
  }

  const result = { ok: true, files: files, zipName: "csv-files.zip" };
  if (failed.length) {
    result.message = failed.length + " file" + (failed.length === 1 ? "" : "s") +
      " couldn’t be converted: " + failed.join(", ") + ". The good files are ready.";
  }
  if (files.length > 1) {
    result.summary = files.length + " files · " + totalRows + " rows · up to " + totalCols + " columns";
  }
  onProgress(1, "Done");
  return result;
}

/* ---------- PDF page helpers ---------- */
function isPdfTool(tool) {
  return Boolean(tool) && (tool.category === "pdf" || tool.category === "more-pdf");
}

function outputKind(tool) {
  if (!tool) return "file";
  if (tool.category === "more-images") return "image";
  if (tool.category === "data") return tool.id === "csv-to-json" ? "json" : "csv";
  // These PDF-category tools actually produce images.
  if (tool.id === "pdf-to-images" || tool.id === "image-convert" || tool.id === "image-compress") return "image";
  if (tool.id === "image-to-pdf" || tool.id === "pdf-merge" || tool.id === "pdf-compress" ||
      tool.id === "pdf-split" || tool.id === "pdf-rotate" || tool.id === "pdf-extract" || tool.id === "pdf-unlock") return "pdf";
  return "file";
}

function pdfSafeName(name, fallback) {
  const cleaned = String(name || "").replace(/\.pdf$/i, "").replace(/[\\\/:*?"<>|]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned || fallback;
}

function isEncryptedError(err) {
  const name = err && err.name ? String(err.name) : "";
  const message = err && err.message ? String(err.message) : "";
  return name === "EncryptedPDFError" || /encrypt|password|locked/i.test(message);
}

function isPasswordError(err) {
  const name = err && err.name ? String(err.name) : "";
  const message = err && err.message ? String(err.message) : "";
  return name === "PasswordException" || /password/i.test(message);
}

function pdfLoadMessage(err) {
  if (isEncryptedError(err)) return "This PDF is locked with a password. Unlock it first, then try again.";
  return "Couldn’t read this PDF. It may be damaged.";
}

function resolvePageToken(token, pageCount) {
  const value = String(token || "").trim().toLowerCase();
  if (value === "end" || value === "last") return pageCount;
  if (/^\d+$/.test(value)) return parseInt(value, 10);
  return null;
}

// Parses "1-2, 3-end" into groups of page numbers. Each comma-separated
// token becomes its own group, which is what Split PDF needs.
function parseRangeGroups(input, pageCount) {
  const text = String(input || "").trim();
  if (!text) return { error: "Enter page numbers or ranges, like 1-3, 5." };

  const normalized = text.replace(/[–—]/g, "-").replace(/\s*-\s*/g, "-").toLowerCase();
  const tokens = normalized.split(/[,\s]+/).filter(Boolean);
  if (!tokens.length) return { error: "Enter page numbers or ranges, like 1-3, 5." };

  const groups = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    let start;
    let end;

    if (token === "end" || token === "last") {
      start = end = pageCount;
    } else if (/^\d+$/.test(token)) {
      start = end = parseInt(token, 10);
    } else {
      const match = token.match(/^(\d+|end|last)-(\d+|end|last)$/);
      if (!match) return { error: "\"" + token + "\" isn’t a valid page or range. Try 1-3 or 5." };
      start = resolvePageToken(match[1], pageCount);
      end = resolvePageToken(match[2], pageCount);
    }

    if (start === null || end === null) return { error: "Use page numbers or ranges, like 1-3, 5." };
    if (start < 1 || end < 1 || start > pageCount || end > pageCount) {
      return { error: "Pages must be between 1 and " + pageCount + "." };
    }
    if (start > end) {
      return { error: "\"" + token + "\" is backwards. Try " + end + "-" + start + "." };
    }

    const group = [];
    for (let n = start; n <= end; n += 1) group.push(n);
    groups.push(group);
  }

  return { groups: groups };
}

// Same syntax, but flattened into one ordered, duplicate-free page list.
function parsePageSelection(input, pageCount) {
  const parsed = parseRangeGroups(input, pageCount);
  if (parsed.error) return parsed;

  const pages = [];
  const seen = {};
  parsed.groups.forEach(function (group) {
    group.forEach(function (pageNum) {
      if (!seen[pageNum]) {
        seen[pageNum] = true;
        pages.push(pageNum);
      }
    });
  });

  if (!pages.length) return { error: "Select at least one page." };
  return { pages: pages };
}

function pageGroupLabel(group) {
  if (!group.length) return "";
  if (group.length === 1) return "Page " + group[0];
  return "Pages " + group[0] + "–" + group[group.length - 1];
}

function pageGroupFileName(baseName, group) {
  if (group.length === 1) return baseName + "-page-" + group[0] + ".pdf";
  return baseName + "-pages-" + group[0] + "-" + group[group.length - 1] + ".pdf";
}

// Renders every page with pdf.js and rebuilds a fresh PDF from JPEG images.
// Used by compression and as a fallback for password-protected PDFs.
async function rasterizePdfToPdfBytes(PDFLib, pdfjsLib, data, settings, onProgress) {
  const dpi = Math.max(48, Math.min(300, Number(settings.dpi) || 120));
  const quality = Math.max(0.3, Math.min(0.95, Number(settings.quality) || 0.72));
  const label = settings.label || "Processing";

  const task = pdfjsLib.getDocument({ data: data, password: settings.password || undefined });
  const doc = await task.promise;
  const total = doc.numPages;

  try {
    const out = await PDFLib.PDFDocument.create();
    for (let i = 1; i <= total; i += 1) {
      onProgress((i - 1) / total, label + " page " + i + " of " + total);
      const page = await doc.getPage(i);
      const baseViewport = page.getViewport({ scale: 1 });

      let scale = dpi / 72;
      let viewport = page.getViewport({ scale: scale });
      const maxSide = 5000;
      const longest = Math.max(viewport.width, viewport.height);
      if (longest > maxSide) {
        scale = scale * (maxSide / longest);
        viewport = page.getViewport({ scale: scale });
      }

      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      try {
        await page.render({ canvasContext: ctx, viewport: viewport }).promise;
        const blob = await canvasToBlob(canvas, "image/jpeg", quality);
        if (!blob) throw new Error("render-failed");
        const bytes = await blob.arrayBuffer();
        const image = await out.embedJpg(bytes);
        const outPage = out.addPage([baseViewport.width, baseViewport.height]);
        outPage.drawImage(image, { x: 0, y: 0, width: baseViewport.width, height: baseViewport.height });
      } finally {
        canvas.width = 0;
        canvas.height = 0;
        try { page.cleanup(); } catch (e) {}
      }

      onProgress(i / total, label + " page " + i + " of " + total);
    }

    return await out.save({ useObjectStreams: true });
  } finally {
    try { doc.destroy(); } catch (e) {}
  }
}

async function mergePdfs(entries, options, onProgress) {
  if (!entries || entries.length < 2) {
    return { ok: false, message: "Add at least 2 PDFs to merge." };
  }

  let PDFLib;
  try {
    PDFLib = await loadPdfLib();
  } catch (err) {
    return { ok: false, message: "Couldn’t load the PDF library. Check your connection and try again." };
  }

  try {
    const merged = await PDFLib.PDFDocument.create();
    const total = entries.length;
    let totalPages = 0;

    for (let i = 0; i < total; i += 1) {
      const entry = entries[i];
      onProgress(i / total, "File " + (i + 1) + " of " + total);
      let bytes;
      try {
        bytes = await entry.file.arrayBuffer();
      } catch (err) {
        return { ok: false, message: "Couldn’t read \"" + shortErrName(entry) + "\". It may be damaged." };
      }

      let srcDoc;
      try {
        srcDoc = await PDFLib.PDFDocument.load(bytes);
      } catch (err) {
        const msg = String(err && err.message || "");
        if (/encrypt|password/i.test(msg)) {
          return { ok: false, message: "\"" + shortErrName(entry) + "\" is locked with a password. Unlock it first, then try again." };
        }
        return { ok: false, message: "Couldn’t read \"" + shortErrName(entry) + "\". It may be damaged." };
      }

      try {
        const pageIndices = srcDoc.getPageIndices();
        const copied = await merged.copyPages(srcDoc, pageIndices);
        copied.forEach(function (p) { merged.addPage(p); });
        totalPages += copied.length;
      } catch (err) {
        const msg = String(err && err.message || "");
        if (/encrypt|password/i.test(msg)) {
          return { ok: false, message: "\"" + shortErrName(entry) + "\" is locked with a password. Unlock it first, then try again." };
        }
        return { ok: false, message: "Couldn’t read \"" + shortErrName(entry) + "\". It may be damaged." };
      }

      onProgress((i + 1) / total, "File " + (i + 1) + " of " + total);
    }

    const bytesOut = await merged.save();
    const blob = new Blob([bytesOut], { type: "application/pdf" });
    const name = sanitizeFileName(options.name || "merged") + ".pdf";
    return { ok: true, blob: blob, name: name, size: blob.size, pageCount: totalPages };
  } catch (err) {
    return { ok: false, message: "Something went wrong while merging. Try again." };
  }
}

async function compressPdf(entries, options, onProgress) {
  const entry = entries[0];
  if (!entry) return { ok: false, message: "Add a PDF to compress." };

  let PDFLib;
  try {
    PDFLib = await loadPdfLib();
  } catch (err) {
    return { ok: false, message: "Couldn’t load the PDF library. Check your connection and try again." };
  }

  let bytes;
  try {
    bytes = await entry.file.arrayBuffer();
  } catch (err) {
    return { ok: false, message: "Couldn’t read \"" + shortErrName(entry) + "\". It may be damaged." };
  }

  const level = options.level || "Balanced";
  const baseName = pdfSafeName(options.name, "compressed");

  if (level === "Lossless structure") {
    onProgress(0.15, "Reading the PDF structure…");
    let doc;
    try {
      doc = await PDFLib.PDFDocument.load(bytes);
    } catch (err) {
      return { ok: false, message: pdfLoadMessage(err), errorAction: "back" };
    }

    onProgress(0.65, "Re-saving with compact object streams…");
    try {
      const out = await doc.save({ useObjectStreams: true });
      const blob = new Blob([out], { type: "application/pdf" });
      const pageCount = doc.getPageCount();
      if (blob.size >= entry.file.size) {
        onProgress(1, "Done");
        return {
          ok: true,
          blob: entry.file,
          name: entry.name,
          size: entry.file.size,
          pageCount: pageCount,
          message: "This PDF is already compact, so the original file is ready."
        };
      }
      onProgress(1, "Done");
      return { ok: true, blob: blob, name: baseName + ".pdf", size: blob.size, pageCount: pageCount };
    } catch (err) {
      return { ok: false, message: "Couldn’t save this PDF. It may be damaged." };
    }
  }

  let pdfjsLib;
  try {
    pdfjsLib = await loadPdfJs();
  } catch (err) {
    return { ok: false, message: "Couldn’t load the PDF library. Check your connection and try again." };
  }

  const dpi = parseInt(options.dpi, 10) || 120;
  const quality = level === "Strong" ? 0.55 : 0.75;
  let out;

  try {
    out = await rasterizePdfToPdfBytes(PDFLib, pdfjsLib, bytes, {
      dpi: dpi,
      quality: quality,
      label: "Compressing"
    }, function (progress, detail) {
      onProgress(progress * 0.95, detail);
    });
  } catch (err) {
    if (isEncryptedError(err) || isPasswordError(err)) {
      return { ok: false, message: "This PDF is locked with a password. Unlock it first, then try again.", errorAction: "back" };
    }
    const name = err && err.name ? String(err.name) : "";
    const message = err && err.message ? String(err.message) : "";
    if (/out of memory/i.test(message) || name === "RangeError") {
      return { ok: false, message: "This PDF is too large to compress at that resolution. Try 96 DPI or Strong.", errorAction: "back" };
    }
    return { ok: false, message: "Couldn’t compress this PDF. It may be damaged." };
  }

  const blob = new Blob([out], { type: "application/pdf" });
  if (blob.size >= entry.file.size) {
    onProgress(1, "Done");
    return {
      ok: true,
      blob: entry.file,
      name: entry.name,
      size: entry.file.size,
      message: "This PDF is already compact, so the original file is ready."
    };
  }

  onProgress(1, "Done");
  const saved = Math.round((1 - blob.size / entry.file.size) * 100);
  return {
    ok: true,
    blob: blob,
    name: baseName + ".pdf",
    size: blob.size,
    message: "Saved " + saved + "% (" + formatBytes(entry.file.size) + " to " + formatBytes(blob.size) + ")."
  };
}

async function splitPdf(entries, options, onProgress) {
  const entry = entries[0];
  if (!entry) return { ok: false, message: "Add a PDF to split." };

  let PDFLib;
  try {
    PDFLib = await loadPdfLib();
  } catch (err) {
    return { ok: false, message: "Couldn’t load the PDF library. Check your connection and try again." };
  }

  let bytes;
  try {
    bytes = await entry.file.arrayBuffer();
  } catch (err) {
    return { ok: false, message: "Couldn’t read \"" + shortErrName(entry) + "\". It may be damaged." };
  }

  let srcDoc;
  try {
    srcDoc = await PDFLib.PDFDocument.load(bytes);
  } catch (err) {
    return { ok: false, message: pdfLoadMessage(err), errorAction: "back" };
  }

  const pageCount = srcDoc.getPageCount();
  if (!pageCount) return { ok: false, message: "This PDF has no pages to split.", errorAction: "back" };

  const mode = options.mode || "Every page";
  const baseName = pdfSafeName(baseNameOf(entry.name), "document");
  let groups = [];

  if (mode === "Page ranges") {
    const parsed = parseRangeGroups(options.ranges, pageCount);
    if (parsed.error) return { ok: false, message: parsed.error, errorAction: "back" };
    groups = parsed.groups;
  } else if (mode === "Chunk size") {
    const size = Math.max(1, Math.min(25, Math.round(Number(options.chunk) || 1)));
    for (let start = 1; start <= pageCount; start += size) {
      const group = [];
      for (let n = start; n <= Math.min(pageCount, start + size - 1); n += 1) group.push(n);
      groups.push(group);
    }
  } else {
    for (let n = 1; n <= pageCount; n += 1) groups.push([n]);
  }

  if (!groups.length) return { ok: false, message: "No pages to split.", errorAction: "back" };

  const files = [];
  const usedNames = {};
  try {
    for (let i = 0; i < groups.length; i += 1) {
      const group = groups[i];
      onProgress(i / groups.length, "Part " + (i + 1) + " of " + groups.length);

      const outDoc = await PDFLib.PDFDocument.create();
      const copied = await outDoc.copyPages(srcDoc, group.map(function (n) { return n - 1; }));
      copied.forEach(function (page) { outDoc.addPage(page); });

      const outBytes = await outDoc.save({ useObjectStreams: true });
      const blob = new Blob([outBytes], { type: "application/pdf" });
      const name = uniqueName(pageGroupFileName(baseName, group), usedNames);
      files.push({ blob: blob, name: name, filename: name, size: blob.size, note: pageGroupLabel(group) });

      onProgress((i + 1) / groups.length, "Part " + (i + 1) + " of " + groups.length);
    }
  } catch (err) {
    return { ok: false, message: "Couldn’t split this PDF. It may be damaged." };
  }

  if (files.length === 1) {
    return {
      ok: true,
      blob: files[0].blob,
      name: files[0].name,
      size: files[0].size,
      pageCount: groups[0].length
    };
  }

  return {
    ok: true,
    files: files,
    zipName: baseName + "-split.zip",
    message: "Split into " + files.length + " PDFs."
  };
}

async function rotatePdf(entries, options, onProgress) {
  const entry = entries[0];
  if (!entry) return { ok: false, message: "Add a PDF to rotate." };

  let PDFLib;
  try {
    PDFLib = await loadPdfLib();
  } catch (err) {
    return { ok: false, message: "Couldn’t load the PDF library. Check your connection and try again." };
  }

  let bytes;
  try {
    bytes = await entry.file.arrayBuffer();
  } catch (err) {
    return { ok: false, message: "Couldn’t read \"" + shortErrName(entry) + "\". It may be damaged." };
  }

  let doc;
  try {
    doc = await PDFLib.PDFDocument.load(bytes);
  } catch (err) {
    return { ok: false, message: pdfLoadMessage(err), errorAction: "back" };
  }

  const pageCount = doc.getPageCount();
  if (!pageCount) return { ok: false, message: "This PDF has no pages to rotate.", errorAction: "back" };

  const choice = options.pages || "All pages";
  let pages = [];

  if (choice === "Custom range") {
    const parsed = parsePageSelection(options.range, pageCount);
    if (parsed.error) return { ok: false, message: parsed.error, errorAction: "back" };
    pages = parsed.pages;
  } else if (choice === "Even pages") {
    for (let n = 2; n <= pageCount; n += 2) pages.push(n);
  } else if (choice === "Odd pages") {
    for (let n = 1; n <= pageCount; n += 2) pages.push(n);
  } else {
    for (let n = 1; n <= pageCount; n += 1) pages.push(n);
  }

  if (!pages.length) {
    return { ok: false, message: "This PDF has no " + choice.toLowerCase() + " to rotate.", errorAction: "back" };
  }

  const angleMap = { "90° clockwise": 90, "180°": 180, "90° counter-clockwise": 270 };
  const delta = angleMap[options.angle] || 90;

  onProgress(0.3, "Rotating " + pages.length + " page" + (pages.length === 1 ? "" : "s") + "…");
  try {
    pages.forEach(function (pageNum) {
      const page = doc.getPage(pageNum - 1);
      const current = page.getRotation().angle || 0;
      page.setRotation(PDFLib.degrees((current + delta) % 360));
    });
  } catch (err) {
    return { ok: false, message: "Couldn’t rotate pages in this PDF. It may be damaged.", errorAction: "back" };
  }

  onProgress(0.7, "Saving the PDF…");
  try {
    const outBytes = await doc.save({ useObjectStreams: true });
    const blob = new Blob([outBytes], { type: "application/pdf" });
    const baseName = pdfSafeName(options.name, "rotated");
    onProgress(1, "Done");
    return {
      ok: true,
      blob: blob,
      name: baseName + ".pdf",
      size: blob.size,
      pageCount: pageCount,
      message: "Rotated " + pages.length + " page" + (pages.length === 1 ? "" : "s") + "."
    };
  } catch (err) {
    return { ok: false, message: "Couldn’t save the rotated PDF. Try again." };
  }
}

async function extractPdf(entries, options, onProgress) {
  const entry = entries[0];
  if (!entry) return { ok: false, message: "Add a PDF to extract pages from." };

  let PDFLib;
  try {
    PDFLib = await loadPdfLib();
  } catch (err) {
    return { ok: false, message: "Couldn’t load the PDF library. Check your connection and try again." };
  }

  let bytes;
  try {
    bytes = await entry.file.arrayBuffer();
  } catch (err) {
    return { ok: false, message: "Couldn’t read \"" + shortErrName(entry) + "\". It may be damaged." };
  }

  let srcDoc;
  try {
    srcDoc = await PDFLib.PDFDocument.load(bytes);
  } catch (err) {
    return { ok: false, message: pdfLoadMessage(err), errorAction: "back" };
  }

  const pageCount = srcDoc.getPageCount();
  if (!pageCount) return { ok: false, message: "This PDF has no pages to extract.", errorAction: "back" };

  const parsed = parsePageSelection(options.pages, pageCount);
  if (parsed.error) return { ok: false, message: parsed.error, errorAction: "back" };

  const pages = parsed.pages;
  const baseName = pdfSafeName(options.name, "extracted");
  const separate = options.separate === "Each page as PDF";

  try {
    if (separate) {
      const files = [];
      for (let i = 0; i < pages.length; i += 1) {
        const pageNum = pages[i];
        onProgress(i / pages.length, "Page " + (i + 1) + " of " + pages.length);

        const outDoc = await PDFLib.PDFDocument.create();
        const copied = await outDoc.copyPages(srcDoc, [pageNum - 1]);
        copied.forEach(function (page) { outDoc.addPage(page); });

        const outBytes = await outDoc.save({ useObjectStreams: true });
        const blob = new Blob([outBytes], { type: "application/pdf" });
        const name = baseName + "-page-" + pageNum + ".pdf";
        files.push({ blob: blob, name: name, filename: name, size: blob.size, note: "Page " + pageNum });
      }

      onProgress(1, "Done");
      return {
        ok: true,
        files: files,
        zipName: baseName + "-pages.zip",
        message: "Extracted " + pages.length + " page" + (pages.length === 1 ? "" : "s") + "."
      };
    }

    onProgress(0.45, "Copying pages…");
    const outDoc = await PDFLib.PDFDocument.create();
    const copied = await outDoc.copyPages(srcDoc, pages.map(function (n) { return n - 1; }));
    copied.forEach(function (page) { outDoc.addPage(page); });

    const outBytes = await outDoc.save({ useObjectStreams: true });
    const blob = new Blob([outBytes], { type: "application/pdf" });
    onProgress(1, "Done");
    return {
      ok: true,
      blob: blob,
      name: baseName + ".pdf",
      size: blob.size,
      pageCount: pages.length,
      message: "Extracted " + pages.length + " page" + (pages.length === 1 ? "" : "s") + "."
    };
  } catch (err) {
    return { ok: false, message: "Couldn’t extract pages from this PDF. It may be damaged." };
  }
}

async function unlockPdf(entries, options, onProgress) {
  const entry = entries[0];
  if (!entry) return { ok: false, message: "Add a PDF to unlock." };

  let PDFLib;
  try {
    PDFLib = await loadPdfLib();
  } catch (err) {
    return { ok: false, message: "Couldn’t load the PDF library. Check your connection and try again." };
  }

  let bytes;
  try {
    bytes = await entry.file.arrayBuffer();
  } catch (err) {
    return { ok: false, message: "Couldn’t read \"" + shortErrName(entry) + "\". It may be damaged." };
  }

  const password = String(options.password || "");
  const baseName = pdfSafeName(options.name, "unlocked");
  let doc = null;

  try {
    // pdf-lib accepts a password option where its build supports decryption.
    doc = await PDFLib.PDFDocument.load(bytes, { password: password || undefined });
  } catch (err) {
    if (!isEncryptedError(err)) {
      return { ok: false, message: "Couldn’t read this PDF. It may be damaged." };
    }

    // Some protected PDFs can’t be decrypted by pdf-lib. pdf.js can open them
    // with a password, so rebuild a clean PDF from rendered pages instead.
    let pdfjsLib;
    try {
      pdfjsLib = await loadPdfJs();
    } catch (e) {
      return { ok: false, message: "Couldn’t load the PDF library. Check your connection and try again." };
    }

    let out;
    try {
      out = await rasterizePdfToPdfBytes(PDFLib, pdfjsLib, bytes, {
        dpi: 150,
        quality: 0.82,
        password: password || undefined,
        label: "Unlocking"
      }, function (progress, detail) {
        onProgress(progress * 0.95, detail);
      });
    } catch (err2) {
      const detail = String(err2 && err2.message || "");
      if (!/unsupported/i.test(detail) && isPasswordError(err2)) {
        return {
          ok: false,
          message: password ? "That password didn’t work. Check it and try again." : "This PDF needs a password. Enter it and try again.",
          errorAction: "back"
        };
      }
      return {
        ok: false,
        message: "This PDF is protected in a way this browser can’t unlock. Remove the password in a PDF app, then try again.",
        errorAction: "back"
      };
    }

    const blob = new Blob([out], { type: "application/pdf" });
    onProgress(1, "Done");
    return {
      ok: true,
      blob: blob,
      name: baseName + ".pdf",
      size: blob.size,
      message: "Saved an unlocked copy. Pages were flattened because this PDF was protected."
    };
  }

  onProgress(0.6, "Saving an unlocked copy…");
  try {
    const out = await doc.save({ useObjectStreams: true });
    const blob = new Blob([out], { type: "application/pdf" });
    onProgress(1, "Done");
    return { ok: true, blob: blob, name: baseName + ".pdf", size: blob.size, pageCount: doc.getPageCount() };
  } catch (err) {
    return { ok: false, message: "Couldn’t save an unlocked copy of this PDF." };
  }
}

async function pdfToImages(entries, options, onProgress) {
  const entry = entries[0];
  if (!entry) return { ok: false, message: "Add a PDF to continue." };
  const selectedPages = getSelectedPdfPages();
  if (!selectedPages.length) return { ok: false, message: "Select at least one page to convert." };

  let pdfjsLib;
  try {
    pdfjsLib = await loadPdfJs();
  } catch (err) {
    return { ok: false, message: "Couldn’t load the PDF library. Check your connection and try again." };
  }

  let doc;
  try {
    const data = await entry.file.arrayBuffer();
    const task = pdfjsLib.getDocument({ data: data });
    doc = await task.promise;
  } catch (err) {
    return { ok: false, message: getPdfErrorMessage(err) };
  }

  const total = selectedPages.length;
  const format = (options.format || "JPG").toUpperCase();
  const quality = Math.min(100, Math.max(50, Number(options.quality) || 90)) / 100;
  const scaleBase = options.scale === "High" ? 3 : 2;
  const baseName = sanitizeFileName(entry.name.replace(/\.pdf$/i, "")) || "document";
  const pad = String(Math.max(total, selectedPages[selectedPages.length - 1] || total)).length;
  const files = [];

  try {
    for (let i = 0; i < selectedPages.length; i += 1) {
      const pageNum = selectedPages[i];
      onProgress(i / total, "Page " + (i + 1) + " of " + total);

      let page;
      try {
        page = await doc.getPage(pageNum);
      } catch (err) {
        throw { pageNum: pageNum, err: err };
      }

      const baseViewport = page.getViewport({ scale: 1 });
      let scale = scaleBase;
      let viewport = page.getViewport({ scale: scale });
      const maxSide = 6000;
      const longest = Math.max(viewport.width, viewport.height);
      if (longest > maxSide) {
        scale = scale * (maxSide / longest);
        viewport = page.getViewport({ scale: scale });
      }

      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext("2d");
      if (format === "JPG") {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      try {
        await page.render({ canvasContext: ctx, viewport: viewport }).promise;
      } catch (err) {
        canvas.width = 0; canvas.height = 0;
        try { page.cleanup(); } catch (e) {}
        throw { pageNum: pageNum, err: err };
      }

      const mime = format === "PNG" ? "image/png" : "image/jpeg";
      const ext = format === "PNG" ? "png" : "jpg";
      const blob = await new Promise(function (resolve) { canvas.toBlob(resolve, mime, format === "PNG" ? undefined : quality); });
      canvas.width = 0; canvas.height = 0;
      try { page.cleanup(); } catch (e) {}

      if (!blob) throw { pageNum: pageNum, err: new Error("Render failed") };

      const num = String(pageNum).padStart(Math.max(2, pad), "0");
      const filename = baseName + "-page-" + num + "." + ext;
      files.push({ blob: blob, name: filename, filename: filename, size: blob.size, pageNum: pageNum });

      onProgress((i + 1) / total, "Page " + (i + 1) + " of " + total);
    }
  } catch (err) {
    try { doc.destroy(); } catch (e) {}
    // revoke any created urls/blobs? blobs don't need revoke
    const pageNum = err && err.pageNum ? err.pageNum : null;
    if (pageNum) {
      return { ok: false, message: "Page " + pageNum + " couldn’t be converted. Try Standard resolution or fewer pages." };
    }
    const name = err && err.name ? String(err.name) : "";
    const msg = err && err.message ? String(err.message) : "";
    if (/out of memory/i.test(msg) || name === "RangeError") {
      return { ok: false, message: "This PDF was too much to convert at once. Try Standard resolution or fewer pages." };
    }
    return { ok: false, message: getPdfErrorMessage(err) };
  }

  try { doc.destroy(); } catch (e) {}

  return { ok: true, files: files, name: baseName + "-images", zipName: baseName + "-images.zip" };
}

function sanitizeFileName(name) {
  const cleaned = String(name || "").replace(/[\\\/:*?"<>|]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned || "images";
}

function howHtml(tool) {
  const steps = (tool.how && tool.how.length ? tool.how : [
    "Add your files",
    "Choose your settings",
    "Download the result"
  ]);
  return '<ol class="how-list">' + steps.map(function (step, index) {
    return '<li class="how-step">' +
      '<span class="how-num">' + (index + 1) + "</span>" +
      '<span class="how-text">' + escapeHtml(step) + "</span>" +
    "</li>";
  }).join("") + "</ol>" +
  '<div class="privacy-badge privacy-badge--panel"><span class="privacy-badge-icon" aria-hidden="true">' + icon("shield", 15) + "</span>Your files never leave this device.</div>";
}

function otherFitsHtml(tool) {
  let list;
  if (state.files.length) {
    list = tools.filter(function (item) { return item.id !== tool.id && toolFits(item, state.files); });
  } else {
    list = tools.filter(function (item) { return item.id !== tool.id && item.category === tool.category; });
  }
  if (!list.length) {
    list = tools.filter(function (item) { return item.id !== tool.id && !item.soon; });
  }
  list = list.slice(0, 3);
  if (!list.length) {
    return '<p class="quiet-line">No other tools fit these files yet.</p>' +
      '<p class="other-fits-link"><a class="section-link" href="#/tools"><span>View all tools</span>' + icon("arrowRight", 16) + '</a></p>';
  }
  return '<div class="chip-row">' + list.map(function (item) {
    const cat = categoryOf(item);
    return '<a class="chip" href="#/tool/' + item.id + '">' +
      '<span class="chip-dot" data-cat="' + cat.id + '" aria-hidden="true">' + icon(item.id, 16) + "</span>" +
      "<span>" + escapeHtml(item.name) + "</span>" +
      '<span class="chip-arrow" aria-hidden="true">' + icon("arrowRight", 14) + "</span>" +
    "</a>";
  }).join("") + "</div>" +
  '<p class="other-fits-link"><a class="section-link" href="#/tools"><span>View all tools</span>' + icon("arrowRight", 16) + "</a></p>";
}

/* ---------- PDF libraries (loaded on demand, pinned versions) ---------- */
// These are the only external scripts besides Google Fonts and jsPDF, and they are
// only loaded when a PDF feature needs them. Versions are pinned for predictability.
function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (pdfJsPromise) return pdfJsPromise;
  pdfJsPromise = new Promise(function (resolve, reject) {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    script.async = true;
    script.onload = function () {
      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        resolve(window.pdfjsLib);
      } else {
        reject(new Error("pdf.js did not load"));
      }
    };
    script.onerror = function () { reject(new Error("pdf.js failed to load")); };
    document.head.appendChild(script);
  }).catch(function (err) {
    pdfJsPromise = null;
    throw err;
  });
  return pdfJsPromise;
}

function loadPdfLib() {
  if (window.PDFLib && window.PDFLib.PDFDocument) return Promise.resolve(window.PDFLib);
  if (pdfLibPromise) return pdfLibPromise;
  pdfLibPromise = new Promise(function (resolve, reject) {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js";
    script.async = true;
    script.onload = function () {
      if (window.PDFLib && window.PDFLib.PDFDocument) resolve(window.PDFLib);
      else reject(new Error("pdf-lib did not load"));
    };
    script.onerror = function () { reject(new Error("pdf-lib failed to load")); };
    document.head.appendChild(script);
  }).catch(function (err) {
    pdfLibPromise = null;
    throw err;
  });
  return pdfLibPromise;
}

function loadJsZip() {
  if (window.JSZip) return Promise.resolve(window.JSZip);
  if (jsZipPromise) return jsZipPromise;
  jsZipPromise = new Promise(function (resolve, reject) {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";
    script.async = true;
    script.onload = function () {
      if (window.JSZip) resolve(window.JSZip);
      else reject(new Error("JSZip did not load"));
    };
    script.onerror = function () { reject(new Error("JSZip failed to load")); };
    document.head.appendChild(script);
  }).catch(function (err) {
    jsZipPromise = null;
    throw err;
  });
  return jsZipPromise;
}

async function getPdfDocument(entry) {
  if (pdfDocCache.fileId === entry.id && pdfDocCache.doc) return pdfDocCache.doc;
  if (pdfDocCache.fileId === entry.id && pdfDocCache.promise) return pdfDocCache.promise;

  destroyPdfDocCache();
  pdfDocCache.fileId = entry.id;
  pdfDocCache.promise = (async function () {
    const pdfjsLib = await loadPdfJs();
    const data = await entry.file.arrayBuffer();
    const task = pdfjsLib.getDocument({ data: data });
    const doc = await task.promise;
    pdfDocCache.doc = doc;
    pdfDocCache.promise = null;
    return doc;
  })();
  try {
    return await pdfDocCache.promise;
  } catch (err) {
    pdfDocCache.promise = null;
    pdfDocCache.fileId = "";
    throw err;
  }
}

function destroyPdfDocCache() {
  if (pdfDocCache.doc) {
    try { pdfDocCache.doc.destroy(); } catch (e) {}
  }
  pdfDocCache.doc = null;
  pdfDocCache.promise = null;
  pdfDocCache.fileId = "";
}

async function renderPdfPageToBlobUrl(doc, pageNum, targetWidth) {
  const page = await doc.getPage(pageNum);
  const baseViewport = page.getViewport({ scale: 1 });
  const scale = targetWidth / baseViewport.width;
  const viewport = page.getViewport({ scale: scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext("2d");
  await page.render({ canvasContext: ctx, viewport: viewport }).promise;
  const blob = await new Promise(function (resolve) { canvas.toBlob(resolve, "image/png"); });
  try { page.cleanup(); } catch (e) {}
  canvas.width = 0; canvas.height = 0;
  if (!blob) throw new Error("Thumbnail render failed");
  return URL.createObjectURL(blob);
}

function ensurePdfThumbsForCurrentTool(tool) {
  if (!tool) return;
  // Only load pdf.js on PDF tool pages.
  if (!isPdfTool(tool)) return;
  state.files.forEach(function (entry) {
    if (entry.type !== "pdf") return;
    if (entry.thumbUrl || entry._thumbLoading) return;
    entry._thumbLoading = true;
    generatePdfThumbnail(entry).finally(function () { entry._thumbLoading = false; });
  });
}

async function generatePdfThumbnail(entry) {
  try {
    const doc = await getPdfDocument(entry);
    if (typeof doc.numPages === "number") entry.pageCount = doc.numPages;
    const url = await renderPdfPageToBlobUrl(doc, 1, 300);
    // if file still exists
    const stillThere = state.files.some(function (f) { return f.id === entry.id; });
    if (!stillThere) { URL.revokeObjectURL(url); return; }
    if (entry.thumbUrl) { try { URL.revokeObjectURL(entry.thumbUrl); } catch (e) {} }
    entry.thumbUrl = url;
    refreshCurrent();
  } catch (err) {
    // Keep placeholder. Only surface load error if it's a load failure for pdfjs on a pdf tool.
    if (state.route.name === "tool" && isPdfTool(state.route.tool)) {
      // don't spam; just keep placeholder
    }
  }
}

async function ensurePdfUiForTool(tool) {
  if (!tool || tool.id !== "pdf-to-images") return;
  const entry = state.files[0];
  if (!entry || entry.type !== "pdf") { resetPdfUi(); return; }
  if (pdfUi.fileId === entry.id && (pdfUi.pageCount || pdfUi.loading || pdfUi.error)) return;

  resetPdfUi();
  pdfUi.fileId = entry.id;
  pdfUi.loading = true;
  pdfUi.error = "";
  refreshTool();

  const token = pdfUi.token;
  try {
    const doc = await getPdfDocument(entry);
    if (token !== pdfUi.token || !state.files.find(function (f) { return f.id === entry.id; })) return;
    const count = doc.numPages;
    pdfUi.pageCount = count;
    pdfUi.loading = false;
    pdfUi.capped = count > 100;
    pdfUi.pages = [];
    const limit = Math.min(count, 100);
    for (let i = 1; i <= limit; i += 1) {
      pdfUi.pages.push({ pageNum: i, selected: true, thumbUrl: "", status: "idle" });
    }
    refreshTool();
    renderPdfUiThumbnails(token, entry, doc);
  } catch (err) {
    if (token !== pdfUi.token) return;
    pdfUi.loading = false;
    pdfUi.pageCount = 0;
    const msg = getPdfErrorMessage(err);
    pdfUi.error = msg;
    state.toolMessages = [msg];
    refreshTool();
  }
}

function togglePdfPage(pageNum) {
  const p = pdfUi.pages.find(function (x) { return x.pageNum === pageNum; });
  if (!p) return;
  p.selected = !p.selected;
  if (pdfUi.capped) pdfUi.remainingSelected = pdfUi.remainingSelected; // keep as is
  refreshTool();
}

function setAllPdfPages(selected) {
  pdfUi.pages.forEach(function (p) { p.selected = selected; });
  if (pdfUi.capped) pdfUi.remainingSelected = selected;
  refreshTool();
}

function getPdfErrorMessage(err) {
  const name = err && err.name ? String(err.name) : "";
  const message = err && err.message ? String(err.message) : "";
  if (name === "PasswordException" || /password/i.test(message)) {
    return "This PDF is locked with a password. Unlock it first, then try again.";
  }
  if (/pdf\.js failed to load|pdfjs did not load|JSZip failed to load|JSZip did not load/i.test(message)) {
    return "Couldn’t load the PDF library. Check your connection and try again.";
  }
  return "Couldn’t read this PDF. It may be damaged.";
}

async function renderPdfUiThumbnails(token, entry, doc) {
  for (let i = 0; i < pdfUi.pages.length; i += 1) {
    if (token !== pdfUi.token) return;
    const p = pdfUi.pages[i];
    if (p.thumbUrl || p.status === "loading") continue;
    p.status = "loading";
    try {
      const url = await renderPdfPageToBlobUrl(doc, p.pageNum, 200);
      if (token !== pdfUi.token) { URL.revokeObjectURL(url); return; }
      p.thumbUrl = url;
      p.status = "done";
      // refresh just the grid if possible
      const grid = document.getElementById("pdf-page-grid");
      if (grid) {
        const card = grid.querySelector('[data-page-num="' + p.pageNum + '"]');
        if (card) {
          const imgWrap = card.querySelector(".page-thumb");
          if (imgWrap) imgWrap.innerHTML = '<img src="' + escapeHtml(url) + '" alt="" loading="lazy" decoding="async">';
        }
      }
    } catch (err) {
      if (token !== pdfUi.token) return;
      p.status = "error";
    }
  }
}

async function downloadAllZip() {
  const result = toolState.result;
  const files = toolState.resultFiles;
  if (!result || !files || !files.length) return;
  const btn = document.getElementById("download-zip-btn");
  const label = btn ? btn.querySelector(".btn-label") : null;
  if (btn) btn.disabled = true;
  if (label) label.textContent = "Making ZIP...";
  toolState.zipStatus = "Making ZIP...";
  const statusEl = document.getElementById("zip-status");
  if (statusEl) statusEl.textContent = "Making ZIP...";
  try {
    const JSZip = await loadJsZip();
    const zip = new JSZip();
    files.forEach(function (f) {
      zip.file(f.name, f.blob, { compression: "STORE" });
    });
    const blob = await zip.generateAsync({ type: "blob", compression: "STORE" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = result.zipName || "files.zip";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toolState.zipStatus = "";
  } catch (err) {
    toolState.zipStatus = "Couldn’t make the ZIP. Try downloading the files one by one.";
    showToast("Couldn’t make the ZIP. Try downloading the files one by one.");
  }
  if (btn) btn.disabled = false;
  if (label) label.textContent = "Download all (ZIP)";
  const statusEl2 = document.getElementById("zip-status");
  if (statusEl2) statusEl2.textContent = toolState.zipStatus || "";
  if (!toolState.zipStatus && statusEl2) statusEl2.remove();
}

/* ---------- Drag and drop ---------- */
function hasFileDrag(event) {
  return Boolean(event.dataTransfer) &&
    Array.prototype.indexOf.call(event.dataTransfer.types || [], "Files") !== -1;
}

function bindDropzone(zone, onFiles, onPick) {
  if (!zone) return;

  const title = zone.querySelector("[data-drop-title]");
  const originalTitle = title ? title.textContent : "";
  let depth = 0;

  function setDragging(on) {
    zone.classList.toggle("is-drag", on);
    if (title) title.textContent = on ? "Release to add" : originalTitle;
  }

  zone.addEventListener("dragenter", function (event) {
    if (!hasFileDrag(event)) return;
    event.preventDefault();
    depth += 1;
    setDragging(true);
  });

  zone.addEventListener("dragover", function (event) {
    if (!hasFileDrag(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  });

  zone.addEventListener("dragleave", function (event) {
    if (zone.contains(event.relatedTarget)) return;
    depth = Math.max(0, depth - 1);
    if (depth === 0) setDragging(false);
  });

  zone.addEventListener("drop", function (event) {
    event.preventDefault();
    depth = 0;
    setDragging(false);
    if (event.dataTransfer.files && event.dataTransfer.files.length) {
      onFiles(event.dataTransfer.files);
    }
  });

  zone.addEventListener("keydown", function (event) {
    if (event.target !== zone) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onPick();
    }
  });

  zone.addEventListener("click", function (event) {
    if (event.target.closest("button, a, input, .file-card, .kbd")) return;
    onPick();
  });
}

// Drag-to-reorder for ordered tools (HTML5 drag events; buttons still work too).
function bindFileReorder(grid) {
  if (!grid) return;
  const cards = Array.prototype.slice.call(grid.querySelectorAll('.file-card[draggable="true"]'));
  if (cards.length < 2) return;
  let dragId = "";

  cards.forEach(function (card) {
    card.addEventListener("dragstart", function (event) {
      dragId = card.getAttribute("data-file-id");
      card.classList.add("is-dragging");
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = "move";
        try { event.dataTransfer.setData("text/plain", dragId); } catch (error) { /* ignore */ }
      }
    });

    card.addEventListener("dragend", function () {
      card.classList.remove("is-dragging");
      dragId = "";
    });

    card.addEventListener("dragover", function (event) {
      if (!dragId) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      card.classList.add("is-drop-target");
    });

    card.addEventListener("dragleave", function () {
      card.classList.remove("is-drop-target");
    });

    card.addEventListener("drop", function (event) {
      event.preventDefault();
      card.classList.remove("is-drop-target");
      const targetId = card.getAttribute("data-file-id");
      if (!dragId || dragId === targetId) return;
      const from = state.files.findIndex(function (entry) { return entry.id === dragId; });
      const to = state.files.findIndex(function (entry) { return entry.id === targetId; });
      if (from < 0 || to < 0) return;
      const copy = state.files.slice();
      const moved = copy.splice(from, 1)[0];
      copy.splice(to, 0, moved);
      state.files = copy;
      state.toolMessages = [];
      refreshCurrent();
    });
  });
}

/* ---------- File order and option changes ---------- */
function moveFile(id, direction) {
  const from = state.files.findIndex(function (entry) { return entry.id === id; });
  const to = from + direction;
  if (from < 0 || to < 0 || to >= state.files.length) return;

  const copy = state.files.slice();
  const moved = copy[from];
  copy[from] = copy[to];
  copy[to] = moved;
  state.files = copy;
  state.toolMessages = [];
  refreshTool();
}

function setOptionValue(button) {
  const tool = state.route.tool;
  if (!tool) return;

  const optionId = button.getAttribute("data-option");
  const value = button.getAttribute("data-value");
  ensureToolOptions(tool)[optionId] = value;

  const group = button.closest(".segmented");
  if (group) {
    Array.prototype.forEach.call(group.querySelectorAll(".segment"), function (choiceButton) {
      const on = choiceButton.getAttribute("data-value") === value;
      choiceButton.setAttribute("aria-pressed", on ? "true" : "false");
      choiceButton.classList.toggle("is-active", on);
    });
  }

  // Some options (showIf) depend on other option values, so re-render options.
  const hasShowIf = tool.options.some(function (option) { return option.showIf; });
  if (hasShowIf) {
    const optionsBody = document.getElementById("options-body");
    if (optionsBody) optionsBody.innerHTML = optionsHtml(tool);
  }
}

/* ---------- Router ---------- */
function parseRoute() {
  const hash = window.location.hash || "#/";
  const toolMatch = hash.match(/^#\/tool\/([a-z0-9-]+)\/?$/);
  const catMatch = hash.match(/^#\/category\/([a-z0-9-]+)\/?$/);
  const toolsMatch = hash.match(/^#\/tools(?:\/([a-z0-9-]+))?\/?$/);

  if (toolMatch) {
    const tool = toolById(toolMatch[1]);
    if (tool && !tool.soon) return { name: "tool", tool: tool, category: null };
    return { name: "notfound", tool: null, category: null };
  }

  if (catMatch) {
    const cat = categoryById(catMatch[1]);
    if (cat) return { name: "category", tool: null, category: cat };
    return { name: "notfound", tool: null, category: null };
  }

  if (toolsMatch) {
    const filter = toolsMatch[1] || "all";
    if (filter === "all" || filter === "images" || filter === "pdf" || filter === "data") {
      return { name: "tools", tool: null, category: null, filter: filter };
    }
    return { name: "notfound", tool: null, category: null };
  }

  if (hash === "#/" || hash === "#" || hash === "") return { name: "home", tool: null, category: null };
  return { name: "notfound", tool: null, category: null };
}

function route() {
  closeAllMenus();

  const rawHash = window.location.hash;
  const parsed = parseRoute();

  if (!rawHash) {
    try { history.replaceState(null, "", "#/"); } catch (error) { /* hash routing still works */ }
  }

  state.route = parsed;
  document.body.dataset.route = parsed.name;
  syncNav();
  closeMobileSidebar();
  resetToolPhase();
  state.toolMessages = [];

  if (parsed.name === "tool") {
    ensureToolOptions(parsed.tool);
    renderTool(parsed.tool);
  } else if (parsed.name === "category") {
    renderCategory(parsed.category);
  } else if (parsed.name === "tools") {
    renderAllTools(parsed.filter);
  } else if (parsed.name === "notfound") {
    renderNotFound();
  } else {
    renderHome();
  }

  window.scrollTo(0, 0);
  const headingId = parsed.name === "tool" ? "tool-title"
    : parsed.name === "tools" ? "tools-title"
    : parsed.name === "category" ? "category-title"
    : parsed.name === "notfound" ? "notfound-title"
    : "home-title";
  const heading = document.getElementById(headingId);
  if (heading) {
    try { heading.focus({ preventScroll: true }); }
    catch (error) { heading.focus(); }
  }
}

/* ---------- Events ---------- */
document.addEventListener("click", function (event) {
  if (event.target && event.target.id === "preview-overlay") {
    closePreview();
    return;
  }

  const actionElement = event.target.closest("[data-action]");

  if (actionElement) {
    const action = actionElement.getAttribute("data-action");

    if (action === "theme") toggleTheme();
    else if (action === "home-tab") setHomeTab(actionElement.getAttribute("data-cat"));
    else if (action === "reset-tools") {
      const search = document.getElementById("tool-search");
      if (search) search.value = "";
      homeFilter.query = "";
      setHomeTab("all");
      if (search) search.focus();
    }
    else if (action === "open-mobile-sidebar") openMobileSidebar();
    else if (action === "close-mobile-sidebar") closeMobileSidebar();
    else if (action === "toggle-contact") { event.stopPropagation(); toggleContactMenu(); return; }
    else if (action === "choose-files") openFilePicker();
    else if (action === "paste") pasteFromClipboard();
    else if (action === "clear-files") clearAllFiles();
    else if (action === "remove-file") removeFile(actionElement.getAttribute("data-id"));
    else if (action === "move-file") moveFile(actionElement.getAttribute("data-id"), Number(actionElement.getAttribute("data-dir")));
    else if (action === "set-option") setOptionValue(actionElement);
    else if (action === "process") processCurrentTool();
    else if (action === "try-again") { resetToolPhase(); refreshTool(); }
    else if (action === "make-changes") makeChanges();
    else if (action === "start-over") clearAllFiles();
    else if (action === "toggle-sidebar") toggleSidebar();
    else if (action === "toggle-category") toggleSidebarCategory(actionElement.getAttribute("data-category"));
    else if (action === "open-sidebar-category") openSidebarCategory(actionElement.getAttribute("data-category"));
    else if (action === "soon-tool") showToast((actionElement.getAttribute("data-name") || "This tool") + " is coming soon");
    else if (action === "toggle-page") togglePdfPage(Number(actionElement.getAttribute("data-page-num")));
    else if (action === "select-all-pages") setAllPdfPages(true);
    else if (action === "select-no-pages") setAllPdfPages(false);
    else if (action === "download-zip") downloadAllZip();
    else if (action === "open-preview") openPreview();
    else if (action === "close-preview") closePreview();
    else if (action === "preview-prev") switchPreview(-1);
    else if (action === "preview-next") switchPreview(1);
    else if (action === "preview-select") selectPreview(Number(actionElement.getAttribute("data-index")));
    else if (action === "copy-preview") copyPreviewText();
  }

  if (!event.target.closest(".contact-wrap")) closeAllMenus();
});

document.addEventListener("input", function (event) {
  const search = event.target.closest('[data-role="tool-search"]');
  if (search) {
    setHomeSearch(search.value);
    return;
  }

  const range = event.target.closest('[data-action="range-option"]');
  if (range) {
    const tool = state.route.tool;
    if (!tool) return;
    ensureToolOptions(tool)[range.getAttribute("data-option")] = Number(range.value);
    const output = range.parentElement.querySelector(".range-val");
    if (output) output.textContent = range.value;
    return;
  }

  const textInput = event.target.closest('[data-action="text-option"]');
  if (textInput) {
    const tool = state.route.tool;
    if (!tool) return;
    ensureToolOptions(tool)[textInput.getAttribute("data-option")] = textInput.value;
  }
});

document.addEventListener("paste", function (event) {
  const target = event.target;
  if (target && target.closest && target.closest('input, textarea, [contenteditable="true"]')) return;
  if (!event.clipboardData) return;

  const files = Array.prototype.slice.call(event.clipboardData.files || []);
  if (!files.length) return;
  event.preventDefault();
  addCurrentFiles(files);
});

function init() {
  updateThemeButton();
  renderBrand();

  if (!window.location.hash) {
    try { history.replaceState(null, "", "#/"); } catch (error) { /* ignore */ }
  }

  const fileInput = document.getElementById("file-input");
  fileInput.addEventListener("change", function () {
    if (!fileInput.files || !fileInput.files.length) return;
    addCurrentFiles(fileInput.files);
    fileInput.value = "";
  });

  window.addEventListener("hashchange", route);
  window.addEventListener("beforeunload", function () {
    revokeAllThumbs();
    revokeDownload();
  });
  route();
}

init();



