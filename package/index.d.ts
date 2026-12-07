import Controller from "sap/ui/core/mvc/Controller";
import Event from "sap/ui/base/Event";
import Control from "sap/ui/core/Control";

/** Where the library's own launcher goes, when the app does not supply one. */
export interface LauncherOptions {
	/** Which corner of the window. Default `"top-right"`. */
	corner?: "top-right" | "top-left" | "bottom-right" | "bottom-left";
	/** Distance from both edges of that corner, any CSS length. Default `20px`. */
	offset?: string;
	/** Stacking order, for apps with their own fixed overlays. Default `98`. */
	zIndex?: number | string;
}

/**
 * Opens the assistant from the app's own button. Only needed when the app
 * places that button itself and wires its press handler; `initAccessibility`
 * already does this for the launcher it mounts.
 */
export function openAccessPopover(controller: Controller, oEvent: Event): Promise<unknown>;

/**
 * Call once from the consumer's onInit. Puts the launcher on the page,
 * re-applies saved preferences on page load (so a persisted night mode /
 * contrast / colour filter shows immediately, not only after the assistant is
 * first opened) and enables the global Alt+Shift+<key> keyboard shortcuts.
 *
 * The second argument decides who owns the launcher:
 *
 * - omitted, or an options object → the library mounts its own button
 * - a control → that control is the launcher, and nothing is mounted
 */
export function initAccessibility(controller: Controller): void;
export function initAccessibility(controller: Controller, options: LauncherOptions): void;
export function initAccessibility(controller: Controller, oTrigger: Control): void;

/** @deprecated Use initAccessibility — kept as a backwards-compatible alias. */
export function initAccessibilityShortcuts(controller: Controller, oTrigger: Control): void;
