import Fragment from "sap/ui/core/Fragment";

import { loadCustomStyleOnce } from "./js/cssLoader.js";
import { createI18nModel } from "./js/i18nModel.js";
import {
    oSettingsModel,
    restoreSavedState,
    restoreActiveFeatureClasses
} from "./js/settingsModel.js";
import { popoverInternalController } from "./js/popoverController.js";
import { labelRowGroups } from "./js/popoverHelpers.js";
import { initFontSizer } from "./js/fontsize.js";
import { initTextToSpeech, stopReading } from "./js/textToSpeech.js";
import { initImageHider, areImagesHidden } from "./js/imageHider.js";
import { prefetchDarkTheme } from "./js/nightMode.js";
import { attachHoverHints, hideHint } from "./js/hoverHints.js";
import { attachScrollHint, detachScrollHint, refreshScrollHint } from "./js/scrollHint.js";
import { buildColorBlindnessModes } from "./js/cbSwatches.js";
import { buildBigCursorColors } from "./js/bigCursor.js";
import { registerShortcuts, setShortcutContext, applyRowKeyShortcuts, ensureOpen } from "./js/keyboardShortcuts.js";
import { SHORTCUT_ROWS } from "./js/shortcutList.js";
import { attachLauncherBadge } from "./js/launcherBadge.js";
import { buildUiThemes, setDockOpen, currentUiTheme, panelWidthFor } from "./js/uiTheme.js";
import { refreshDockRail, setDockRailSuppressed, syncDockRail } from "./js/dockRail.js";
import { refreshRadialRing, setRadialRingSuppressed, syncRadialRing } from "./js/radialRing.js";
import { launchAnchor } from "./js/launchAnchor.js";
import { mountOwnLauncher } from "./js/ownLauncher.js";

// Where the loaded popover and its fragment id are kept. Normally that is the
// host app's controller, so the panel lives and dies with its view. When the
// assistant is embedded as a plain script there is no controller and no view,
// so it keeps its own: the panel then belongs to the page.
const standaloneHost = {};
const STANDALONE_FRAGMENT_ID = "saStandalone";

const hostFor = (controller) =>
    (controller && typeof controller.getView === "function" ? controller : standaloneHost);

// Opens the popover using the given controller, anchored to `trigger`. Shared
// by the public entry point and the keyboard shortcut handler.
const openByTrigger = (controller, trigger) =>
    openPanel(controller, trigger);

// One-time setup: init feature modules and RE-APPLY saved preferences. Runs on
// page load (via initAccessibility) so persisted filters take effect
// immediately — NOT only after the popover is first opened. Idempotent.
let _initialized = false;
const ensureInitialized = () => {
    if (_initialized) return;
    _initialized = true;
    // Create the i18n model first so the localized labels below (and any
    // restored feature text) resolve instead of falling back to raw keys.
    createI18nModel();
    loadCustomStyleOnce();
    initFontSizer(oSettingsModel);
    initTextToSpeech(oSettingsModel);
    initImageHider();
    oSettingsModel.setProperty("/toggleImagesActive", areImagesHidden());
    restoreSavedState();
    // Warm up the dark theme stylesheet cache so toggling night mode later is
    // near-instant (avoids a visible delay on panel chevrons etc.).
    prefetchDarkTheme();
    oSettingsModel.setProperty("/colorBlindnessModes", buildColorBlindnessModes());
    oSettingsModel.setProperty("/bigCursorColors", buildBigCursorColors());
    oSettingsModel.setProperty("/shortcutRows", SHORTCUT_ROWS);
    oSettingsModel.setProperty("/uiThemes", buildUiThemes());
    popoverInternalController.initProfiles();
};

// sap.m.Popover watches the control it was opened by and closes itself as soon
// as that control moves. For a launcher in the page flow that is sensible; for
// this assistant it is a bug, because the launcher is a FIXED corner button in
// every skin and what moves it has nothing to do with the user: opening a
// taller page makes the host's scrollbar appear, the viewport narrows by its
// width, and a right-anchored fixed launcher shifts with it. UI5 reads that as
// "the opener moved" and shuts the panel mid-navigation - the user presses a
// feature and the assistant vanishes.
//
// ResponsivePopover does not forward the property, so it has to be set on the
// Popover it wraps. On a phone it wraps a Dialog instead, which has no opener
// to follow and no such property, hence the capability check.
const stopClosingWhenTheLauncherMoves = (oPopover) => {
    const inner = oPopover.getAggregation && oPopover.getAggregation("_popup");
    if (inner && typeof inner.setFollowOf === "function") {
        inner.setFollowOf(false);
    }
};

// Load + wire the popover (and its flyout) once, storing the promise on the
// controller. Idempotent, and safe to call from onInit (via initAccessibility)
// to warm the fragment in the background — so the first open is instant even on
// a cold page load, where the fragment/css/i18n otherwise only start loading on
// the first click (a visible 2-3s delay in a deployed app).
const ensurePopoverLoaded = (host) => {
    if (host._pPopover) {
        return host._pPopover;
    }

    // No view means the assistant was embedded without a UI5 controller. The
    // fragment then gets a fixed id of its own, which is safe because only one
    // copy of the library ever owns the assistant on a page.
    const oView = typeof host.getView === "function" ? host.getView() : null;
    const sFragmentId = oView ? oView.getId() : STANDALONE_FRAGMENT_ID;
    const i18nModel = createI18nModel();

    host._pPopover = Fragment.load({
        id: sFragmentId,
        name: "ui5-smart-access.Popover",
        controller: popoverInternalController
    }).then((oPopover) => {
        if (!oPopover) {
            throw new Error("Popover Fragment could not be loaded!");
        }
        // Apply our own models BEFORE adding the popover to the view.
        // addDependent makes the popover inherit the host app's models,
        // including its own "i18n" ResourceModel. If we add first, the
        // fragment's {i18n>...} bindings propagate against the host bundle
        // (which lacks our keys) and flood the console with "text not
        // found" assertions until our model is set. Setting first means the
        // first propagation already resolves against our bundle.
        oPopover.setModel(oSettingsModel, "settings");
        oPopover.setModel(i18nModel, "i18n");

        if (oView) oView.addDependent(oPopover);

        popoverInternalController._oPopover = oPopover;
        popoverInternalController._sFragmentId = sFragmentId;

        stopClosingWhenTheLauncherMoves(oPopover);

        restoreActiveFeatureClasses(sFragmentId);
        labelRowGroups(sFragmentId);

        oPopover.attachAfterOpen(() => {
            setDockOpen(true);
            setDockRailSuppressed(true);
            setRadialRingSuppressed(true);
            attachScrollHint(oPopover);
        });

        oPopover.attachAfterClose(() => {
            setDockOpen(false);
            setDockRailSuppressed(false);
            setRadialRingSuppressed(false);
            detachScrollHint();
            syncDockRail();
            syncRadialRing();
            stopReading();
            hideHint();
            popoverInternalController.navToMain(true);
        });

        // The docked skin replaces the launcher with its own edge strip, so the
        // rail has to be able to open the panel and flip a feature on its own.
        refreshDockRail({
            // ensureOpen() reuses the trigger the host registered and resolves
            // only once the panel is really open, so navigating afterwards can
            // never race the NavContainer's first render.
            openPanel: (key) => {
                void ensureOpen().then((oPop) => {
                    if (oPop && key) popoverInternalController.navToDetail(key);
                });
            },
            toggleFeature: (key) => popoverInternalController.toggleFeature(key)
        });

        // The ring is the radial skin's launcher and needs the same two ways
        // back into the assistant as the dock's rail.
        refreshRadialRing({
            openPanel: (key) => {
                void ensureOpen().then((oPop) => {
                    if (oPop && key) popoverInternalController.navToDetail(key);
                });
            },
            toggleFeature: (key) => popoverInternalController.toggleFeature(key)
        });

        // Wire per-feature hover hints once the panels have a DOM ref.
        oPopover.attachAfterOpen(function _hintsOnce() {
            attachHoverHints(sFragmentId);
            applyRowKeyShortcuts(sFragmentId);
            oPopover.detachAfterOpen(_hintsOnce);
        });

        return oPopover;
    }).catch((err) => {
        host._pPopover = null;
        console.error("[ui5-smart-access] Failed to load popover fragment:", err);
        throw err;
    });

    return host._pPopover;
};

// Where the panel sits relative to the launcher. The fragment asks for
// "Bottom", which is only right while the launcher is near the top of the
// window: the library's own button can be put in a bottom corner, and the
// radial skin's centre button always is, and then "below the launcher" is off
// the bottom edge of the screen. This asks UI5 for below-if-it-fits and above
// otherwise, which is correct wherever the launcher ends up - no table of
// skins and corners to keep in step with the CSS.
const PANEL_PLACEMENT = "VerticalPreferredBottom";

// The one path that actually opens the panel. `oSource` is the launcher
// control it is anchored to; `controller` may be null when the assistant was
// embedded without one.
const openPanel = async (controller, oSource) => {
    // Enable the global Alt+Shift+<key> shortcuts (idempotent) and remember the
    // controller + trigger so they can re-open the assistant later.
    setShortcutContext(openByTrigger, controller, oSource);
    registerShortcuts();
    ensureInitialized();

    attachLauncherBadge(oSource);

    const oPopover = await ensurePopoverLoaded(hostFor(controller));

    // The docked skin needs the content to fill its fixed column instead of
    // keeping the fragment's own width; every other skin keeps that width.
    oPopover.setContentWidth(panelWidthFor(currentUiTheme()));

    // A skin that brings its own launcher registers it as the anchor; every
    // other skin falls back to the control the host app pressed.
    oPopover.setPlacement(PANEL_PLACEMENT);
    oPopover.openBy(launchAnchor() || oSource);
    return oPopover;
};

// Public entry point for an app that presses its own button. Wires the popover
// to the consumer's controller and opens it anchored to the event source.
export const openAccessPopover = async (controller, oEvent) => {
    if (!controller || typeof controller.getView !== "function") {
        throw new Error("The controller parameter must be a UI5 Controller!");
    }
    if (!oEvent || typeof oEvent.getSource !== "function") {
        throw new Error("The oEvent parameter must be a UI5 Event!");
    }

    // Capture the launcher control now. UI5 resets the event after the press
    // handler returns, so oEvent.getSource() can be null by the time the popover
    // promise resolves.
    return openPanel(controller, oEvent.getSource());
};

// A UI5 control, as opposed to an options object. Both are accepted as the
// second argument, so they have to be told apart; every UI5 control has
// getMetadata() and a plain object does not.
const isControl = (value) =>
    !!value && typeof value.getMetadata === "function";

// Call once from the consumer's onInit. Does three things without opening the
// popover: (1) puts the launcher on the page, unless the app supplies its own;
// (2) re-applies saved preferences immediately on page load (so a persisted
// night mode / contrast / colour filter is visible right away, not only after
// the assistant is first opened); (3) enables the global Alt+Shift+<key>
// shortcuts (so keyboard-only users can open it with Alt+Shift+A).
//
// The second argument decides who owns the launcher:
//
//   initAccessibility(this)                       the library mounts its own
//   initAccessibility(this, { corner: "..." })    ditto, placed to taste
//   initAccessibility(this, this.byId("myBtn"))   the app's own control
//
// Options: `corner` ("top-right" | "top-left" | "bottom-right" |
// "bottom-left"), `offset` (any CSS length) and `zIndex`.
export const initAccessibility = (controller, oTriggerOrOptions) => {
    ensureInitialized();

    const given = oTriggerOrOptions;
    const oTrigger = isControl(given)
        ? given
        : mountOwnLauncher(given, (oEvent) => {
            void openPanel(controller, oEvent.getSource());
        });

    // No trigger and none mounted means another copy of the library already
    // owns the assistant on this page - several apps can share one launchpad.
    // Loading a second popover nobody can open would only cost memory.
    if (!oTrigger) return;

    setShortcutContext(openByTrigger, controller, oTrigger);
    registerShortcuts();
    attachLauncherBadge(oTrigger);
    // Warm the popover fragment in the background so the first open is instant
    // even on a cold page load — otherwise the fragment/css/i18n only start
    // loading on the first click, blocking the UI for 2-3s in a deployed app.
    // Warming is an optimisation, never a reason to take the host app down, so
    // a failure is reported and swallowed and the first open retries.
    try {
        ensurePopoverLoaded(hostFor(controller)).catch(() => { /* first open will retry */ });
    } catch (err) {
        console.error("[ui5-smart-access] Could not prepare the panel:", err);
    }
};

// Backwards-compatible alias. `initAccessibility` is the preferred name.
export const initAccessibilityShortcuts = (controller, oTrigger) =>
    initAccessibility(controller, oTrigger);
