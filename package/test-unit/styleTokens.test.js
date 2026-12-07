import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const raw = readFileSync(resolve(__dirname, "../css/style.css"), "utf8");
const css = raw.replace(/\/\*[\s\S]*?\*\//g, "");
const rootMatch = css.match(/:root\s*\{([^}]*)\}/);
const rootBlock = rootMatch ? rootMatch[1] : "";
const rules = css.replace(rootMatch ? rootMatch[0] : "", "");
const COLOR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/g;

const tokens = Object.fromEntries(
    [...rootBlock.matchAll(/(--sa-[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()])
);

// Tokens that are deliberately NOT bound to a SAP theme parameter. A skin is
// a chosen look, so its palette must stay put when the host app switches
// theme - the same reason the read-aloud and high-contrast colours are fixed.
const SKIN_PALETTE = /^--sa-(skin|glass|dock|ring|swatch)-/;

const FIXED = new Set([
    // Not a colour at all: the gap the scroll chevron keeps above the current
    // page's footer. js/scrollHint.js measures that footer and overwrites this
    // per page, so there is no theme parameter to bind it to.
    "--sa-hint-bottom",
    // Geometry of the library's own launcher: a size, a margin and a stacking
    // order. None of them is a colour, so none has a theme parameter to bind
    // to; initAccessibility overwrites them per page.
    "--sa-launcher-size",
    "--sa-launcher-offset",
    "--sa-launcher-z",
    "--sa-launcher-icon",
    // The width of the host page's own scrollbar, measured at runtime by
    // js/pageMetrics.js so the docked skin can stop short of it.
    "--sa-page-inset",
    // A shape, not a colour: the launcher's figure as a mask image.
    "--sa-mark",
    "--sa-tts-read",
    "--sa-tts-hover",
    "--sa-bluefilter-cool",
    "--sa-bluefilter-warm",
    "--sa-hcw-bg",
    "--sa-hcw-text",
    "--sa-hcb-bg",
    "--sa-hcb-text",
    "--sa-spectrum"
]);

describe("style.css design tokens", () => {
    it("declares the --sa-* tokens in a single :root block", () => {
        expect(rootMatch).toBeTruthy();
        expect(Object.keys(tokens).length).toBeGreaterThan(20);
        expect(css.match(/:root\s*\{/g)).toHaveLength(1);
    });

    it("has no literal colour outside the token block", () => {
        expect(rules.match(COLOR) || []).toEqual([]);
    });

    it("binds every theme-dependent token to a SAP theme parameter with a fallback", () => {
        Object.entries(tokens)
            .filter(([name]) => !FIXED.has(name) && !SKIN_PALETTE.test(name))
            .forEach(([name, value]) => {
                expect(value, name).toMatch(/^var\(--sap[A-Za-z0-9_]+,\s*.+\)$/);
            });
    });

    it("only references tokens that are declared", () => {
        const used = new Set([...rules.matchAll(/var\((--sa-[\w-]+)/g)].map((m) => m[1]));
        expect(used.size).toBeGreaterThan(0);
        [...used].forEach((name) => expect(tokens, name).toHaveProperty(name));
    });

    it("keeps the popover header flat (no gradient)", () => {
        const header = rules.match(/\.abicsAccessibilityPopover \.sapMPopoverHeader\s*\{([^}]*)\}/);
        expect(header).toBeTruthy();
        expect(header[1]).not.toMatch(/gradient/);
        expect(header[1]).toContain("var(--sa-header-bg)");
    });

    it("styles the active row with the list selection tokens", () => {
        const active = rules.match(/\.sapMPanel\.activeFeature \.sapMTB\.sapMPanelHeaderTB\s*\{([^}]*)\}/);
        expect(active).toBeTruthy();
        expect(active[1]).toContain("var(--sa-row-active)");
        expect(active[1]).toContain("var(--sa-row-active-line)");
    });

    // The ratchet only ever goes down, with one documented exception: the
    // docked skin is positioned against the top/left UI5 writes INLINE on the
    // popover, and inline styles can only be beaten by !important. Those ten
    // geometry declarations are why the budget moved from 167 to 177; hiding
    // the scrollbar in favour of the scroll chevron then removed nine of the
    // old scrollbar overrides, so it comes back down to 168.
    it("keeps !important below the pre-token budget (257)", () => {
        expect((css.match(/!important/g) || []).length).toBeLessThanOrEqual(168);
    });
});
