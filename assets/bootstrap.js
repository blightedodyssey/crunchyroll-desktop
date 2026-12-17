
if (window.top !== window.self ||
    !["https://www.crunchyroll.com", "https://crunchyroll.com"].includes(location.origin)) return;

const theme = new CSSStyleSheet();
theme.replaceSync(bentoCSS);
const frame = new CSSStyleSheet();
frame.replaceSync([
  "html:not([data-cr-native-theater]) { scroll-padding-top: 32px; }",
  "html:not([data-cr-native-theater]) body { margin-top: 32px !important; }",
  'html:not([data-cr-native-theater]) header[data-t="header-default"] .header-content { top: 32px !important; }',
  "html[data-cr-native-theater] cr-native-caption { display: none !important; }",
  "html[data-cr-native-theater], html[data-cr-native-theater] :is(body, main, .erc-page-layout) { background: #000 !important; }",
  "html[data-cr-native-theater] video { object-fit: contain !important; }",
  'html[data-cr-native-theater] :is(#vilos-player, [data-t="video-player"], [class*="video-player-container"]) { aspect-ratio: 16 / 9; max-width: min(100vw, 177.778vh); max-height: 100vh; margin-inline: auto; }',
].join("\n"));

const send = action => window.chrome?.webview?.postMessage("cr-window:" + action);

function addCaption() {
  if (document.querySelector("cr-native-caption")) return;
  const host = document.createElement("cr-native-caption");
  const shadow = host.attachShadow({mode: "closed"});
  const caption = new CSSStyleSheet();
  caption.replaceSync([
    ":host { all: initial; position: fixed; z-index: 2147483647; top: 0; left: 0; right: 0; }",
    "div { display: flex; align-items: center; height: 32px; background: linear-gradient(105deg, #382052, #1a102b 65%); color: #f8e7b7; box-shadow: inset 0 -1px #a58148; font: 12px system-ui; user-select: none; }",
    "span { flex: 1; align-self: stretch; display: flex; align-items: center; gap: 9px; padding-left: 14px; font-weight: 600; letter-spacing: .03em; }",
    "span::before { content: ''; width: 7px; height: 7px; transform: rotate(45deg); background: #f4cc72; box-shadow: 0 0 7px #f4cc7280; }",
    "button { width: 44px; height: 32px; border: none; background: #1a102b; color: inherit; font: inherit; cursor: pointer; }",
    "button:hover, button:focus-visible { background: #4b2c62; }",
    'button[data-action="close"]:hover { background: #8a345e; }',
  ].join("\n"));
  shadow.adoptedStyleSheets = [caption];

  const row = document.createElement("div");
  const drag = document.createElement("span");
  drag.textContent = "CrunchyrollPG";
  drag.addEventListener("pointerdown", event => {
    if (event.isTrusted && event.button === 0) send("drag");
  });
  drag.addEventListener("dblclick", event => {
    if (event.isTrusted) send("maximize");
  });
  row.append(drag);
  for (const [action, label, glyph] of [
    ["minimize", "Minimize", "−"],
    ["maximize", "Maximize or restore", "□"],
    ["close", "Close", "×"],
  ]) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.action = action;
    button.setAttribute("aria-label", label);
    button.title = label;
    button.textContent = glyph;
    button.addEventListener("click", event => {
      if (event.isTrusted) send(action);
    });
    row.append(button);
  }
  shadow.append(row);
  document.documentElement.append(host);
}

const authPage = /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:login|signin|sign-in|register|signup|sign-up|account|activate|auth|oauth)(?:[/-]|$)/i;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const scanTiles = startTileEffects();
const recolor = startRecolor();
let updatePending = false;

function reconcile() {
  updatePending = false;
  recolor();
  const useTheme = !authPage.test(location.pathname) &&
    !document.querySelector('input[type="password"]');
  const sheets = document.adoptedStyleSheets;
  if (sheets.includes(theme) !== useTheme) {
    document.adoptedStyleSheets = useTheme ? [...sheets, theme] : sheets.filter(sheet => sheet !== theme);
  }
  document.documentElement.toggleAttribute("data-cr-bento", useTheme);
  if (useTheme && !reducedMotion.matches) scanTiles();
}

function schedule() {
  if (!updatePending) {
    updatePending = true;
    requestAnimationFrame(reconcile);
  }
}

// Cloudflare's "Just a moment..." / Turnstile page fingerprints the page it runs in, so it
// must see an untouched browser: no patched natives, rewritten stylesheets or extra layout.
// Only the window caption is added, so the frameless window stays movable and closable.
function isCloudflareChallenge() {
  return /^just a moment|^attention required|verify(ing)? you are human/i.test(document.title) ||
    !!document.querySelector('#challenge-form, #challenge-running, #challenge-stage, .cf-turnstile, [name="cf-turnstile-response"], iframe[src*="challenges.cloudflare.com"]') ||
    typeof window._cf_chl_opt !== "undefined" ||
    location.pathname.startsWith("/cdn-cgi/") || location.search.includes("__cf_chl");
}

function enhance() {
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, frame];
  for (const key of ["pushState", "replaceState"]) {
    const original = history[key];
    history[key] = function (...args) {
      const result = Reflect.apply(original, this, args);
      schedule();
      return result;
    };
  }
  document.addEventListener("load", schedule, true); // late stylesheets
  addEventListener("popstate", schedule);
  addEventListener("pageshow", schedule);
  reducedMotion.addEventListener("change", schedule);
  reconcile();
  new MutationObserver(schedule).observe(document.body, {childList: true, subtree: true});
}

function start() {
  addCaption();
  if (isCloudflareChallenge()) {
    // Solving the challenge reloads the page, which runs this script again without it.
    document.documentElement.setAttribute("data-cr-challenge", "");
    return;
  }
  enhance();
}

if (document.readyState === "loading") {
  addEventListener("DOMContentLoaded", start, {once: true});
} else {
  start();
}
