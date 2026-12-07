import { describe, it, expect } from "vitest";
import { FEATURES, RING_FEATURES } from "../js/featureList.js";
import { SHORTCUTS } from "../js/shortcutList.js";

describe("featureList", () => {
    it("gives every entry the four things a shell skin needs to draw it", () => {
        FEATURES.forEach((item) => {
            expect(item.key, JSON.stringify(item)).toBeTruthy();
            expect(item.icon).toMatch(/^sap-icon:\/\//);
            expect(item.labelKey).toMatch(/\.title$/);
            expect(["toggle", "page"]).toContain(item.kind);
        });
    });

    it("uses each key once", () => {
        const keys = FEATURES.map((item) => item.key);
        expect(new Set(keys).size).toBe(keys.length);
    });

    // A "toggle" entry is flipped where it stands, with no panel rendered, so
    // it has to say which setting to flip. A "page" entry never does - it
    // opens the panel and the detail page takes over from there.
    it("gives every toggle a settings path and no page one", () => {
        FEATURES.filter((i) => i.kind === "toggle").forEach((i) => expect(i.path).toMatch(/^\//));
        FEATURES.filter((i) => i.kind === "page").forEach((i) => expect(i.path).toBeUndefined());
    });

    // The point of keeping one list: a feature added to the panel must reach
    // the dock rail too. The keyboard shortcuts cover exactly the panel's
    // features, so they are the yardstick - if these two ever drift apart,
    // something was added in one place and forgotten in the other.
    it("offers exactly the features the panel has shortcuts for", () => {
        const fromRail = FEATURES.map((i) => i.labelKey).sort();
        const fromPanel = SHORTCUTS.map((s) => s.titleKey).sort();
        expect(fromRail).toEqual(fromPanel);
    });
});

describe("featureList — the ring's shortlist", () => {
    it("is a subset of the full list, in the same order", () => {
        const order = FEATURES.map((i) => i.key);
        const ring = RING_FEATURES.map((i) => i.key);
        ring.forEach((key) => expect(order).toContain(key));
        expect(ring).toEqual(order.filter((key) => ring.indexOf(key) !== -1));
    });

    // Six seats is what a quarter arc round a corner button holds before the
    // buttons start overlapping, and one of the six is the way into the panel.
    it("leaves room for the more button on the arc", () => {
        expect(RING_FEATURES.length).toBeLessThanOrEqual(5);
        expect(RING_FEATURES.length).toBeGreaterThan(0);
    });
});
