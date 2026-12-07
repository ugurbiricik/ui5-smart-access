import { describe, it, expect, vi, afterEach } from "vitest";
import { mountOwnLauncher, unmountOwnLauncher, ownLauncher, normalizeCorner } from "../js/ownLauncher.js";

afterEach(() => {
    unmountOwnLauncher();
    document.body.innerHTML = "";
});

describe("ownLauncher — corner", () => {
    it("keeps the four supported corners", () => {
        ["top-right", "top-left", "bottom-right", "bottom-left"]
            .forEach((c) => expect(normalizeCorner(c)).toBe(c));
    });

    // A typo in an app's config must not leave the button somewhere it cannot
    // be seen, so anything unknown falls back instead of being written through.
    it("falls back to top-right for anything else", () => {
        expect(normalizeCorner("middle")).toBe("top-right");
        expect(normalizeCorner(undefined)).toBe("top-right");
        expect(normalizeCorner(null)).toBe("top-right");
    });
});

describe("ownLauncher — mounting", () => {
    it("places a button in a fixed host at the requested corner", () => {
        const btn = mountOwnLauncher({ corner: "bottom-left" }, () => {});
        const host = document.getElementById("sa-own-launcher");

        expect(btn).toBeTruthy();
        expect(host).toBeTruthy();
        expect(host.getAttribute("data-corner")).toBe("bottom-left");
        expect(host.contains(btn.getDomRef())).toBe(true);
        expect(ownLauncher()).toBe(btn);
    });

    it("writes offset and z-index onto the host so no stylesheet is needed", () => {
        mountOwnLauncher({ offset: "2rem", zIndex: 1500 }, () => {});
        const host = document.getElementById("sa-own-launcher");

        expect(host.style.getPropertyValue("--sa-launcher-offset")).toBe("2rem");
        expect(host.style.getPropertyValue("--sa-launcher-z")).toBe("1500");
    });

    it("gives the button an accessible name, not only a tooltip", () => {
        const btn = mountOwnLauncher({}, () => {});
        expect(btn.getFocusDomRef().getAttribute("aria-label")).toBeTruthy();
    });

    it("calls back on press", () => {
        const onPress = vi.fn();
        const btn = mountOwnLauncher({}, onPress);
        btn.firePress();
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    // A launchpad runs several apps at once and each one calls
    // initAccessibility. The user wants one assistant, not one per tile.
    it("mounts only once per page", () => {
        const first = mountOwnLauncher({}, () => {});
        const second = mountOwnLauncher({}, () => {});

        expect(second).toBe(first);
        expect(document.querySelectorAll("#sa-own-launcher")).toHaveLength(1);
    });

    // The second copy of the library on a page has no button of its own to
    // hand back, and must say so rather than returning a stray control.
    it("returns null when another copy already owns the launcher", () => {
        const foreign = document.createElement("div");
        foreign.id = "sa-own-launcher";
        document.body.appendChild(foreign);

        expect(mountOwnLauncher({}, () => {})).toBe(null);
    });
});
