import Fragment from "sap/ui/core/Fragment";
import { oSettingsModel } from "./settingsModel.js";
import { popoverInternalController, DETAIL_PAGES } from "./popoverController.js";
import { SHORTCUTS, TOGGLE_SHORTCUT, shortcutAria } from "./shortcutList.js";

// Global keyboard shortcuts for the accessibility assistant. A single keydown
// listener on the document maps Alt+Shift+<letter> combos to features:
//   Alt+Shift+A         → open / close the assistant
//   any other feature   → open the assistant (if needed) and act on that row
//                         EXACTLY as if it had been clicked (same toggle /
//                         default-activation / flyout behaviour).
// Alt+Shift is used (not plain Alt) because Alt+<letter> triggers the browser
// menu-bar accelerators. The physical key `code` (e.g. "KeyF") is matched so
// the mapping stays correct regardless of the active keyboard layout.

let _openFn = null;      // (controller, trigger) => Promise<Popover>
let _controller = null;  // consumer controller (needed to open the popover)
let _trigger = null;     // control the popover anchors to (the launch button)
let _registered = false;

// Each shortcut maps to a feature panel. Pressing it fires that panel's header
// row — identical to a mouse click — so every feature behaves consistently
// (toggle on/off, activate a default value, or open its flyout).
const FEATURE_PANELS = Object.fromEntries(SHORTCUTS.map((s) => [s.code, s.panelId]));

const isOpen = () => {
    const pop = popoverInternalController._oPopover;
    return !!(pop && pop.isOpen && pop.isOpen());
};

const DETAIL_KEY_BY_PANEL = Object.fromEntries(
    Object.entries(DETAIL_PAGES).map(([key, page]) => [page.panelId, key])
);

const detailOpenFor = (key) => isOpen() && popoverInternalController.getCurrentPageKey() === key;

// Longest we will wait for the opening animation before letting the caller
// carry on regardless. Comfortably past UI5's own open transition.
const OPEN_TIMEOUT_MS = 1500;

// Resolves once the popover is open, opening it first if needed. Resolves to
// null when there is no controller/anchor to open by (init never ran).
export const ensureOpen = () => {
    if (isOpen()) return Promise.resolve(popoverInternalController._oPopover);
    if (!_openFn || !_controller || !_trigger) return Promise.resolve(null);
    return Promise.resolve(_openFn(_controller, _trigger)).then((oPop) => {
        if (!oPop) return null;
        // isOpen() cannot be the gate here: UI5 reports a popover as open from
        // the first frame of its opening animation. Navigating inside that
        // window swaps out the page the popup is still positioning against and
        // UI5 closes the popover again - from the outside the panel flashes and
        // disappears, as if the button did nothing. afterOpen is the first
        // moment the panel is really there. openBy has just been called when we
        // get here, so the event is still ahead of us; the timeout is only a
        // safety net so a caller can never be left waiting forever if some
        // future skin manages to suppress the open altogether.
        return new Promise((resolve) => {
            let settled = false;
            const finish = () => {
                if (settled) return;
                settled = true;
                resolve(oPop);
            };
            oPop.attachEventOnce("afterOpen", finish);
            setTimeout(finish, OPEN_TIMEOUT_MS);
        });
    });
};

// Fires a feature row's header press (same as clicking it) and scrolls it into
// view. firePress goes through UI5's event system with proper focus handling,
// so flyout-opening rows (contrast) stay open — invoking the handler with a
// synthetic event instead would let the flyout auto-close.
const pressPanel = (panelId) => {
    const sFragmentId = popoverInternalController._sFragmentId;
    if (!sFragmentId) return;
    const panel = Fragment.byId(sFragmentId, panelId);
    if (!panel) return;
    const dom = panel.getDomRef && panel.getDomRef();
    if (dom && dom.scrollIntoView) dom.scrollIntoView({ block: "nearest" });
    const tb = panel.getHeaderToolbar && panel.getHeaderToolbar();
    if (tb && tb.firePress) tb.firePress();
};

const handleKey = (code) => {
    // Open / close the assistant.
    if (code === TOGGLE_SHORTCUT.code) {
        if (isOpen()) {
            popoverInternalController._oPopover.close();
        } else {
            void ensureOpen();
        }
        return true;
    }
    // Any other feature: open the assistant, then click that row.
    if (FEATURE_PANELS[code]) {
        const panelId = FEATURE_PANELS[code];
        const detailKey = DETAIL_KEY_BY_PANEL[panelId];
        if (detailKey && detailOpenFor(detailKey)) {
            popoverInternalController.navToMain();
            return true;
        }
        void ensureOpen().then((oPop) => {
            if (!oPop) return;
            // Let a just-opened popover settle its focus before firing the row,
            // otherwise a flyout-opening row could auto-close.
            setTimeout(() => pressPanel(panelId), 50);
        });
        return true;
    }
    return false;
};

const onKeyDown = (e) => {
    if (e.repeat) return;
    // Require exactly Alt+Shift (no Ctrl/Meta) so we don't hijack other combos.
    if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey) return;
    const code = e.code;
    if (!code) return;
    if (handleKey(code)) {
        e.preventDefault();
    }
};

// Stores the opener function plus the controller and anchor used to open the
// assistant via keyboard. Safe to call repeatedly (keeps the latest values).
export const setShortcutContext = (openFn, controller, trigger) => {
    if (openFn) _openFn = openFn;
    if (controller) _controller = controller;
    if (trigger) _trigger = trigger;
};

// Attaches the global keydown listener exactly once.
export const registerShortcuts = () => {
    if (_registered) return;
    document.addEventListener("keydown", onKeyDown, true);
    _registered = true;
};

const markRow = (dom, value) => {
    if (dom && dom.getAttribute("aria-keyshortcuts") !== value) {
        dom.setAttribute("aria-keyshortcuts", value);
    }
};

const markedFragments = new Set();

export const applyRowKeyShortcuts = (sFragmentId) => {
    if (!sFragmentId || markedFragments.has(sFragmentId)) return;
    let markedAny = false;
    SHORTCUTS.forEach(({ code, panelId }) => {
        const panel = Fragment.byId(sFragmentId, panelId);
        const tb = panel && panel.getHeaderToolbar && panel.getHeaderToolbar();
        if (!tb) return;
        const value = shortcutAria(code);
        if (tb.addEventDelegate) {
            tb.addEventDelegate({ onAfterRendering: () => markRow(tb.getDomRef(), value) });
        }
        markRow(tb.getDomRef && tb.getDomRef(), value);
        markedAny = true;
    });
    const toggle = Fragment.byId(sFragmentId, "closePopoverButton");
    if (toggle && toggle.addEventDelegate) {
        const value = shortcutAria(TOGGLE_SHORTCUT.code);
        toggle.addEventDelegate({ onAfterRendering: () => markRow(toggle.getDomRef(), value) });
        markRow(toggle.getDomRef && toggle.getDomRef(), value);
    }
    if (markedAny) markedFragments.add(sFragmentId);
};
