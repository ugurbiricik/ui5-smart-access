import { describe, it, expect, afterEach } from "vitest";
import {
    UI_THEMES,
    DEFAULT_UI_THEME,
    applyUiTheme,
    currentUiTheme,
    isShellTheme,
    panelWidthFor,
    DEFAULT_PANEL_WIDTH
} from "../js/uiTheme.js";

afterEach(() => {
    applyUiTheme(DEFAULT_UI_THEME);
    document.documentElement.style.removeProperty("--sa-dock-width");
    document.documentElement.classList.remove("saDockOpen");
});

describe("uiTheme", () => {
    // The stock SAP look needs no CSS of its own, so it is the absence of the
    // attribute rather than a value of it.
    it("writes the attribute for every skin but the default", () => {
        UI_THEMES.filter((k) => k !== DEFAULT_UI_THEME).forEach((key) => {
            applyUiTheme(key);
            expect(document.documentElement.getAttribute("data-sa-skin")).toBe(key);
            expect(currentUiTheme()).toBe(key);
        });
        applyUiTheme(DEFAULT_UI_THEME);
        expect(document.documentElement.hasAttribute("data-sa-skin")).toBe(false);
        expect(currentUiTheme()).toBe(DEFAULT_UI_THEME);
    });

    it("heals a value it does not offer", () => {
        expect(applyUiTheme("neon")).toBe(DEFAULT_UI_THEME);
        expect(applyUiTheme(undefined)).toBe(DEFAULT_UI_THEME);
    });

    it("knows which skins replace the shell", () => {
        expect(isShellTheme("dock")).toBe(true);
        expect(isShellTheme("radial")).toBe(true);
        expect(isShellTheme("horizon")).toBe(false);
        expect(isShellTheme("glass")).toBe(false);
    });
});

describe("uiTheme — panel width", () => {
    it("keeps the fragment's own width for a floating panel", () => {
        ["horizon", "glass", "radial"].forEach((key) => {
            expect(panelWidthFor(key)).toBe(DEFAULT_PANEL_WIDTH);
        });
    });

    // The docked panel is a column of a fixed width, and UI5 would resolve a
    // percentage content width against the window instead of against it, so
    // the width has to be handed over as a real length.
    it("hands the dock a length, never a percentage", () => {
        expect(panelWidthFor("dock")).toMatch(/^\d+(\.\d+)?(px|vw)$/);
    });

    it("falls back to the stylesheet's own column width", () => {
        expect(panelWidthFor("dock")).toBe("320px");
    });
});
