import IconPool from "sap/ui/core/IconPool";
import { oSettingsModel } from "./settingsModel.js";
import { getText } from "./i18nModel.js";
import { countActiveFeatures, BADGE_PATHS, markLaunchers } from "./launcherBadge.js";
import { currentUiTheme } from "./uiTheme.js";
import { setLaunchAnchor } from "./launchAnchor.js";
import { FEATURES } from "./featureList.js";
import { watchPageInset, unwatchPageInset, freezePageInset } from "./pageMetrics.js";

// The docked skin's resting state. The popover alone cannot provide it: while
// the assistant is closed there is no popover in the DOM at all, so the strip
// and the icon rail are plain elements this module owns, mounted on <body>
// next to #sap-ui-static and removed again as soon as another skin is chosen.
//
// Three states, matching the design:
//   rest  - a thin gradient strip on the right edge, always there
//   hover - the strip widens into a rail of icon buttons (CSS :hover/:focus-within)
//   open  - the full panel; the rail steps aside so the two never overlap

const ROOT_ID = "sa-dock-rail";

// The rail carries every feature, not a selection of them. A docked skin is
// meant to replace the panel for everything a single press can do, so a rail
// that showed five of eleven left the other six reachable only through the
// panel it was supposed to save you from opening.
const ITEMS = FEATURES;

let handlers = { openPanel: null, toggleFeature: null };
let rootEl = null;
let boundModel = false;

// IconPool stores the glyph as a character on the icon info; the rail writes it
// into data-sap-ui-icon-content exactly like a rendered sap.ui.core.Icon, so it
// picks up the same icon font the rest of the assistant uses.
const glyph = (uri) => {
    const info = IconPool.getIconInfo(uri);
    return (info && info.content) || "";
};

const iconSpan = (uri) => {
    const el = document.createElement("span");
    el.className = "saDockIcon";
    el.setAttribute("aria-hidden", "true");
    el.setAttribute("data-sap-ui-icon-content", glyph(uri));
    return el;
};

const makeButton = (item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "saDockBtn";
    btn.setAttribute("data-key", item.key);
    btn.setAttribute("aria-label", getText(item.labelKey));
    btn.title = getText(item.labelKey);
    if (item.kind === "toggle") btn.setAttribute("aria-pressed", "false");
    btn.appendChild(iconSpan(item.icon));
    btn.addEventListener("click", () => {
        if (item.kind === "toggle") {
            if (handlers.toggleFeature) handlers.toggleFeature(item.key);
            syncDockRail();
            return;
        }
        if (handlers.openPanel) handlers.openPanel(item.key);
    });
    return btn;
};

const build = () => {
    const root = document.createElement("div");
    root.id = ROOT_ID;
    root.className = "saDock";

    // The strip is a real button: it is the only way to reach the assistant in
    // this skin, so it has to be focusable and operable from the keyboard.
    const strip = document.createElement("button");
    strip.type = "button";
    strip.className = "saDockStrip";
    strip.setAttribute("aria-label", getText("dock.open"));
    strip.title = getText("dock.open");
    strip.addEventListener("click", () => {
        if (handlers.openPanel) handlers.openPanel(null);
    });
    root.appendChild(strip);

    const rail = document.createElement("div");
    rail.className = "saDockRail";
    rail.setAttribute("role", "toolbar");
    rail.setAttribute("aria-label", getText("dock.rail"));
    ITEMS.forEach((item) => rail.appendChild(makeButton(item)));

    const sep = document.createElement("span");
    sep.className = "saDockSep";
    sep.setAttribute("aria-hidden", "true");
    rail.appendChild(sep);

    const more = document.createElement("button");
    more.type = "button";
    more.className = "saDockBtn saDockMore";
    more.setAttribute("aria-label", getText("dock.more"));
    more.title = getText("dock.more");
    more.appendChild(iconSpan("sap-icon://slim-arrow-left"));
    more.addEventListener("click", () => {
        if (handlers.openPanel) handlers.openPanel(null);
    });
    rail.appendChild(more);

    root.appendChild(rail);
    return root;
};

// Keeps the pressed states and the active-feature count in step with the model
// so the rail never claims a feature is off while the panel says it is on.
export const syncDockRail = () => {
    if (!rootEl) return;
    ITEMS.forEach((item) => {
        if (item.kind !== "toggle") return;
        const btn = rootEl.querySelector('.saDockBtn[data-key="' + item.key + '"]');
        if (!btn) return;
        const on = !!oSettingsModel.getProperty(item.path);
        btn.setAttribute("aria-pressed", String(on));
        btn.classList.toggle("saDockBtnOn", on);
    });
    const count = countActiveFeatures(oSettingsModel.getData());
    rootEl.setAttribute("data-active", String(count));
    rootEl.classList.toggle("saDockHasActive", count > 0);
};

export const unmountDockRail = () => {
    if (!rootEl) return;
    setLaunchAnchor(null);
    unwatchPageInset();
    rootEl.remove();
    rootEl = null;
};

export const mountDockRail = () => {
    if (rootEl || typeof document === "undefined" || !document.body) return;
    rootEl = build();
    document.body.appendChild(rootEl);
    // The host's button is hidden in this skin, so the strip is what the panel
    // opens by.
    setLaunchAnchor(rootEl.querySelector(".saDockStrip"));
    // Both the strip and the panel sit inside the page's own scrollbar rather
    // than on top of it; this is what measures how far in that is.
    watchPageInset();
    if (!boundModel) {
        boundModel = true;
        BADGE_PATHS.forEach((p) => oSettingsModel.bindProperty("/" + p).attachChange(syncDockRail));
    }
    syncDockRail();
};

// While the panel is open the rail would sit on top of it, so it steps aside.
export const setDockRailSuppressed = (suppressed) => {
    if (!rootEl) return;
    rootEl.classList.toggle("saDockAway", !!suppressed);
    // The open panel pushes the page aside, which takes the page's scrollbar
    // off the window edge; the inset has to keep the value it had just before.
    freezePageInset(!!suppressed);
};

// Single entry point: mounts the rail for the docked skin and removes it for
// every other one. Safe to call on every skin change and after a reload.
export const refreshDockRail = (opts) => {
    if (opts) handlers = Object.assign({}, handlers, opts);
    // The CSS that stands the launcher down keys on a class this adds.
    markLaunchers();
    if (currentUiTheme() === "dock") {
        mountDockRail();
        syncDockRail();
    } else {
        unmountDockRail();
    }
};
