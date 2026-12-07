import { describe, it, expect, afterEach } from "vitest";
import {
    openAccessPopover,
    initAccessibility,
    initAccessibilityShortcuts
} from "../index.js";
import { ownLauncher, unmountOwnLauncher } from "../js/ownLauncher.js";

// Importing index pulls the whole module graph (all sap/* specifiers are
// aliased to mocks). We only exercise the argument-guard branches — the guards
// throw before Fragment.load / setShortcutContext run, so no full open occurs.

describe("openAccessPopover — argument validation", () => {
    it("rejects when the controller is missing/invalid", async () => {
        await expect(openAccessPopover(null, {})).rejects.toThrow(/controller/i);
    });

    it("rejects when the controller lacks getView()", async () => {
        await expect(openAccessPopover({}, {})).rejects.toThrow(/controller/i);
    });

    it("rejects when oEvent is missing/invalid", async () => {
        await expect(openAccessPopover({ getView() {} }, null)).rejects.toThrow(/oEvent/);
    });

    it("rejects when oEvent lacks getSource()", async () => {
        await expect(openAccessPopover({ getView() {} }, {})).rejects.toThrow(/oEvent/);
    });
});

describe("index — public API surface", () => {
    it("exports initAccessibility as a function", () => {
        expect(typeof initAccessibility).toBe("function");
    });

    it("exports initAccessibilityShortcuts as a function", () => {
        expect(typeof initAccessibilityShortcuts).toBe("function");
    });
});

describe("initAccessibility — who owns the launcher", () => {
    afterEach(() => {
        unmountOwnLauncher();
        document.body.innerHTML = "";
    });

    // The headline of the integration: one call, no markup, button on screen.
    it("mounts its own launcher when the app gives none", () => {
        initAccessibility({ getView: () => null });

        expect(ownLauncher()).toBeTruthy();
        expect(document.getElementById("sa-own-launcher")).toBeTruthy();
    });

    it("passes placement options through to that launcher", () => {
        initAccessibility({ getView: () => null }, { corner: "bottom-left", offset: "1rem" });

        const host = document.getElementById("sa-own-launcher");
        expect(host.getAttribute("data-corner")).toBe("bottom-left");
        expect(host.style.getPropertyValue("--sa-launcher-offset")).toBe("1rem");
    });

    // The opt-out: an app that wants its own icon in its own shell bar keeps
    // full control, and the library must not add a second button beside it.
    it("uses the app's control and mounts nothing when one is passed", () => {
        const oTrigger = {
            getMetadata: () => ({ getName: () => "sap.m.Button" }),
            addEventDelegate: () => {},
            getDomRef: () => null
        };

        initAccessibility({ getView: () => null }, oTrigger);

        expect(ownLauncher()).toBe(null);
        expect(document.getElementById("sa-own-launcher")).toBe(null);
    });
});
