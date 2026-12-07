import Button from "sap/m/Button";
import { getText } from "./i18nModel.js";

// The assistant's own launcher.
//
// By default the library puts its button on the page itself, so adding the
// assistant to an app is one call and no markup. An app that would rather place
// the button itself - its own icon, its own spot in a shell bar - passes that
// control to initAccessibility instead and nothing here is mounted.
//
// It is a real sap.m.Button rather than a plain element on purpose: the badge,
// the hover hint and the skins all expect a UI5 control, and so does
// Popover.openBy, which positions the panel against it.

const HOST_ID = "sa-own-launcher";
const HOST_CLASS = "saOwnLauncherHost";
const BUTTON_CLASS = "saOwnLauncher";

const CORNERS = ["top-right", "top-left", "bottom-right", "bottom-left"];
const DEFAULT_CORNER = "top-right";

export const normalizeCorner = (value) =>
    (CORNERS.indexOf(value) !== -1 ? value : DEFAULT_CORNER);

let hostEl = null;
let button = null;

export const ownLauncher = () => button;

// Removes the launcher again. Only the tests need this; a page keeps its
// launcher for as long as it lives.
export const unmountOwnLauncher = () => {
    if (button) {
        button.destroy();
        button = null;
    }
    if (hostEl) {
        hostEl.remove();
        hostEl = null;
    }
};

// Mounts the button and returns it. Returns null when there is already one on
// the page: a Fiori launchpad can run several apps at once, each calling
// initAccessibility, and the user wants one assistant, not one per tile. The
// first app to ask owns it; the rest get null and leave it alone.
export const mountOwnLauncher = (options, onPress) => {
    if (button) return button;
    if (typeof document === "undefined" || !document.body) return null;
    if (document.getElementById(HOST_ID)) return null;

    const opts = options || {};

    hostEl = document.createElement("div");
    hostEl.id = HOST_ID;
    hostEl.className = HOST_CLASS;
    hostEl.setAttribute("data-corner", normalizeCorner(opts.corner));
    // Both are plain CSS lengths/numbers written into the host's own style, so
    // an app can nudge the button away from something of its own without
    // needing a stylesheet of its own.
    if (opts.offset) hostEl.style.setProperty("--sa-launcher-offset", String(opts.offset));
    if (opts.zIndex !== undefined && opts.zIndex !== null) {
        hostEl.style.setProperty("--sa-launcher-z", String(opts.zIndex));
    }
    document.body.appendChild(hostEl);

    button = new Button({
        icon: "sap-icon://accessibility",
        tooltip: getText("launcher.name"),
        press: (oEvent) => {
            if (onPress) onPress(oEvent);
        }
    });
    // The accessible name has to be on the control, not only in the tooltip: a
    // tooltip is not announced reliably and never shows on touch. The guard
    // matters - once a feature is on, launcherBadge.js rewrites this same
    // attribute to "<name>, 3 settings active", and re-rendering must not
    // throw that away.
    button.addEventDelegate({
        onAfterRendering: () => {
            const focusRef = button.getFocusDomRef();
            if (focusRef && !focusRef.hasAttribute("aria-label")) {
                focusRef.setAttribute("aria-label", getText("launcher.name"));
            }
        }
    });
    button.addStyleClass(BUTTON_CLASS);
    button.placeAt(hostEl);

    return button;
};
