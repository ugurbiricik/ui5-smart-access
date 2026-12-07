import IconPool from "sap/ui/core/IconPool";
import { oSettingsModel } from "./settingsModel.js";
import { getText } from "./i18nModel.js";
import { countActiveFeatures, BADGE_PATHS, markLaunchers } from "./launcherBadge.js";
import { currentUiTheme } from "./uiTheme.js";
import { setLaunchAnchor } from "./launchAnchor.js";

// The radial skin: no list at all. A centre button sits in the corner and the
// features fan out around it on a ring. Like the dock, this lives outside the
// popover as plain DOM on <body>, because it has to exist while the assistant
// is closed.
//
// Two things a ring gets wrong unless they are designed for, and both are
// handled here:
//   * touch targets - a 32px dot on a ring is below any sane minimum, so the
//     buttons are 40px and grow to 44px on a coarse pointer
//   * keyboard order - "clockwise" means nothing to a screen reader, so the
//     ring is a toolbar with arrow-key roving focus and Escape to leave

const ROOT_ID = "sa-radial-ring";
const OPEN_CLASS = "saRingOpen";

// Six seats on the ring. Five features plus the way into the full panel: more
// than that and the arc between buttons closes up to where they merge.
const ITEMS = [
    { key: "font", kind: "page", icon: "sap-icon://text", labelKey: "fontSize.title" },
    { key: "contrast", kind: "page", icon: "sap-icon://paint-bucket", labelKey: "contrastMode.title" },
    { key: "nightMode", kind: "toggle", icon: "sap-icon://dark-mode", labelKey: "nightMode.title", path: "/nightModeActive" },
    { key: "colorBlindness", kind: "page", icon: "sap-icon://palette", labelKey: "colorBlindness.title" },
    { key: "tts", kind: "page", icon: "sap-icon://sound-loud", labelKey: "tts.title" },
    { key: "__more", kind: "more", icon: "sap-icon://menu2", labelKey: "ring.more" }
];

// The centre button sits in the bottom-right corner, so a full 360-degree ring
// is impossible: two thirds of it would be off-screen. The seats take the one
// quarter that has room instead - the one pointing up and to the left. It
// still opens out of the centre, which is the point of the skin; it just does
// not waste its seats on the edges of the window.
//
// Angles are the usual mathematical ones, so 90 is up and 180 is left. Screen
// y grows downwards, which is why the seat offset below negates the sine.
const ARC_FROM = 90;
const ARC_TO = 180;

// Minimum gap between two neighbouring seats, measured along the chord.
const SEAT_GAP = 8;
const RADIUS_MIN = 96;
const RADIUS_MAX = 190;
const EDGE_MARGIN = 12;

let handlers = { openPanel: null, toggleFeature: null };
let rootEl = null;
let ringEl = null;
let centreEl = null;
let boundModel = false;

const glyph = (uri) => {
    const info = IconPool.getIconInfo(uri);
    return (info && info.content) || "";
};

const iconSpan = (uri) => {
    const el = document.createElement("span");
    el.className = "saRingIcon";
    el.setAttribute("aria-hidden", "true");
    el.setAttribute("data-sap-ui-icon-content", glyph(uri));
    return el;
};

const buttons = () => (ringEl ? Array.prototype.slice.call(ringEl.querySelectorAll(".saRingBtn")) : []);

const isOpen = () => !!rootEl && rootEl.classList.contains(OPEN_CLASS);

// Wide enough that two neighbouring seats cannot touch, and never wider than
// the space actually left between the centre and the top/left edges. The seat
// size is measured rather than assumed, because a coarse pointer gets bigger
// buttons and they need a bigger circle to sit on.
const radius = (seatCount, seatSize) => {
    const steps = Math.max(seatCount - 1, 1);
    const stepRad = ((ARC_TO - ARC_FROM) / steps) * Math.PI / 180;
    const needed = (seatSize + SEAT_GAP) / (2 * Math.sin(stepRad / 2));

    let room = RADIUS_MAX;
    if (centreEl && typeof window !== "undefined") {
        // Measured from the CENTRE, never from the root: the root's box grows
        // to contain the seats, so feeding it back in would make every layout
        // depend on the previous one and the ring would drift on each open.
        const box = centreEl.getBoundingClientRect();
        const cx = box.left + box.width / 2;
        const cy = box.top + box.height / 2;
        // The seats only ever go left and up, so only those two edges matter.
        room = Math.min(cx, cy) - seatSize / 2 - EDGE_MARGIN;
    }
    return Math.max(RADIUS_MIN, Math.min(RADIUS_MAX, Math.min(needed, room)));
};

// Seats the buttons along the arc. Index 0 sits straight above the centre and
// the rest sweep round to its left, which is also their DOM order, so what the
// eye follows and what the keyboard walks are the same sequence.
const layout = () => {
    const list = buttons();
    if (!list.length) return;
    // offsetWidth, not a bounding rect: the seats sit at scale(0.6) until the
    // ring opens, and a rect would report that shrunken size, which collapses
    // the radius and makes the buttons overlap.
    const seatSize = list[0].offsetWidth || 40;
    const r = radius(list.length, seatSize);
    const steps = Math.max(list.length - 1, 1);
    const step = (ARC_TO - ARC_FROM) / steps;
    list.forEach((btn, i) => {
        const angle = (ARC_FROM + step * i) * Math.PI / 180;
        btn.style.setProperty("--sa-ring-x", Math.round(Math.cos(angle) * r) + "px");
        btn.style.setProperty("--sa-ring-y", Math.round(-Math.sin(angle) * r) + "px");
        // Staggering the reveal makes the fan read as one motion rather than
        // six things appearing at once. Harmless when animations are stopped.
        btn.style.setProperty("--sa-ring-delay", (i * 28) + "ms");
    });
};

export const setRingOpen = (open) => {
    if (!rootEl) return;
    rootEl.classList.toggle(OPEN_CLASS, !!open);
    if (centreEl) {
        centreEl.setAttribute("aria-expanded", String(!!open));
        centreEl.setAttribute("aria-label", getText(open ? "ring.close" : "ring.open"));
        centreEl.title = getText(open ? "ring.close" : "ring.open");
        const icon = centreEl.querySelector(".saRingIcon");
        if (icon) {
            icon.setAttribute("data-sap-ui-icon-content",
                glyph(open ? "sap-icon://decline" : "sap-icon://accessibility"));
        }
    }
    buttons().forEach((b) => { b.tabIndex = open ? 0 : -1; });
    if (open) layout();
};

const focusSibling = (from, delta) => {
    const list = buttons();
    if (!list.length) return;
    const i = list.indexOf(from);
    const next = list[(i + delta + list.length) % list.length];
    if (next) next.focus();
};

const onRingKeyDown = (e) => {
    if (e.key === "Escape") {
        setRingOpen(false);
        if (centreEl) centreEl.focus();
        e.preventDefault();
        return;
    }
    const forward = e.key === "ArrowRight" || e.key === "ArrowDown";
    const back = e.key === "ArrowLeft" || e.key === "ArrowUp";
    if (!forward && !back) return;
    focusSibling(e.target, forward ? 1 : -1);
    e.preventDefault();
};

const makeButton = (item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "saRingBtn";
    btn.tabIndex = -1;
    btn.setAttribute("data-key", item.key);
    btn.setAttribute("aria-label", getText(item.labelKey));
    btn.title = getText(item.labelKey);
    if (item.kind === "toggle") btn.setAttribute("aria-pressed", "false");
    btn.appendChild(iconSpan(item.icon));
    btn.addEventListener("click", () => {
        if (item.kind === "toggle") {
            if (handlers.toggleFeature) handlers.toggleFeature(item.key);
            syncRadialRing();
            return;
        }
        setRingOpen(false);
        if (handlers.openPanel) handlers.openPanel(item.kind === "page" ? item.key : null);
    });
    return btn;
};

const build = () => {
    const root = document.createElement("div");
    root.id = ROOT_ID;
    root.className = "saRing";

    ringEl = document.createElement("div");
    ringEl.className = "saRingSeats";
    ringEl.setAttribute("role", "toolbar");
    ringEl.setAttribute("aria-label", getText("ring.label"));
    ringEl.addEventListener("keydown", onRingKeyDown);
    ITEMS.forEach((item) => ringEl.appendChild(makeButton(item)));
    root.appendChild(ringEl);

    centreEl = document.createElement("button");
    centreEl.type = "button";
    centreEl.className = "saRingCentre";
    centreEl.setAttribute("aria-expanded", "false");
    centreEl.setAttribute("aria-label", getText("ring.open"));
    centreEl.appendChild(iconSpan("sap-icon://accessibility"));
    const badge = document.createElement("span");
    badge.className = "saRingBadge";
    badge.setAttribute("aria-hidden", "true");
    centreEl.appendChild(badge);
    centreEl.addEventListener("click", () => setRingOpen(!isOpen()));
    root.appendChild(centreEl);

    return root;
};

export const syncRadialRing = () => {
    if (!rootEl) return;
    ITEMS.forEach((item) => {
        if (item.kind !== "toggle") return;
        const btn = rootEl.querySelector('.saRingBtn[data-key="' + item.key + '"]');
        if (!btn) return;
        const on = !!oSettingsModel.getProperty(item.path);
        btn.setAttribute("aria-pressed", String(on));
        btn.classList.toggle("saRingBtnOn", on);
    });
    const count = countActiveFeatures(oSettingsModel.getData());
    const badge = rootEl.querySelector(".saRingBadge");
    if (badge) {
        badge.textContent = count > 99 ? "99+" : String(count);
        badge.classList.toggle("saRingBadgeOn", count > 0);
    }
};

export const unmountRadialRing = () => {
    if (!rootEl) return;
    setLaunchAnchor(null);
    if (ringEl) ringEl.removeEventListener("keydown", onRingKeyDown);
    if (typeof window !== "undefined") window.removeEventListener("resize", layout);
    rootEl.remove();
    rootEl = null;
    ringEl = null;
    centreEl = null;
};

export const mountRadialRing = () => {
    if (rootEl || typeof document === "undefined" || !document.body) return;
    rootEl = build();
    document.body.appendChild(rootEl);
    // The host's button is hidden in this skin, so the centre is what the panel
    // opens by.
    setLaunchAnchor(centreEl);
    if (typeof window !== "undefined") window.addEventListener("resize", layout);
    if (!boundModel) {
        boundModel = true;
        BADGE_PATHS.forEach((p) => oSettingsModel.bindProperty("/" + p).attachChange(syncRadialRing));
    }
    layout();
    syncRadialRing();
};

// While the panel is open the ring would sit on top of it, so it folds away.
export const setRadialRingSuppressed = (suppressed) => {
    if (!rootEl) return;
    rootEl.classList.toggle("saRingAway", !!suppressed);
    if (suppressed) setRingOpen(false);
};

export const refreshRadialRing = (opts) => {
    if (opts) handlers = Object.assign({}, handlers, opts);
    markLaunchers();
    if (currentUiTheme() === "radial") {
        mountRadialRing();
        syncRadialRing();
    } else {
        unmountRadialRing();
    }
};
