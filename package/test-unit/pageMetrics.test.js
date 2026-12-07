import { describe, it, expect, afterEach, vi } from "vitest";
import {
    applyPageInset,
    freezePageInset,
    watchPageInset,
    unwatchPageInset
} from "../js/pageMetrics.js";

const INSET = "--sa-page-inset";

const inset = () => document.documentElement.style.getPropertyValue(INSET);

// A UI5 scroll container with a scrollbar of its own. jsdom gives every element
// a zero box, so the two things the measurement reads - the gap between offset
// and client width, and where the right edge lands - are supplied here.
const scroller = ({ bar, right }) => {
    const el = document.createElement("div");
    el.className = "sapUiScrollDelegate";
    Object.defineProperty(el, "offsetWidth", { value: 400 + bar });
    Object.defineProperty(el, "clientWidth", { value: 400 });
    el.getBoundingClientRect = () => ({ right, left: right - 400, width: 400, top: 0, bottom: 0, height: 0 });
    document.body.appendChild(el);
    return el;
};

afterEach(() => {
    unwatchPageInset();
    document.body.innerHTML = "";
    vi.useRealTimers();
});

describe("pageMetrics", () => {
    it("reports no inset when nothing scrolls", () => {
        expect(applyPageInset()).toBe(0);
        expect(inset()).toBe("0px");
    });

    it("takes the width of a scrollbar that reaches the window edge", () => {
        scroller({ bar: 19, right: window.innerWidth });
        expect(applyPageInset()).toBe(19);
        expect(inset()).toBe("19px");
    });

    // A scroller in the middle of the page has a scrollbar too, and the panel
    // is nowhere near it.
    it("ignores a scroller that stops short of the edge", () => {
        scroller({ bar: 19, right: window.innerWidth - 200 });
        expect(applyPageInset()).toBe(0);
    });

    it("takes the widest of several at the edge", () => {
        scroller({ bar: 8, right: window.innerWidth });
        scroller({ bar: 17, right: window.innerWidth });
        expect(applyPageInset()).toBe(17);
    });

    // Something that wide is a layout we have misread, and insetting the panel
    // by it would look like a mistake rather than like the page's edge.
    it("refuses an implausible width", () => {
        scroller({ bar: 90, right: window.innerWidth });
        expect(applyPageInset()).toBe(24);
    });

    // The open panel pushes the page aside, which takes its scrollbar off the
    // window edge; measuring then would send the panel to the edge mid-open.
    it("holds the last value while frozen", () => {
        const el = scroller({ bar: 19, right: window.innerWidth });
        applyPageInset();
        freezePageInset(true);
        el.remove();
        expect(applyPageInset()).toBe(19);
        expect(inset()).toBe("19px");
    });

    it("re-measures once the page has settled back", () => {
        vi.useFakeTimers();
        const el = scroller({ bar: 19, right: window.innerWidth });
        watchPageInset();
        freezePageInset(true);
        el.remove();
        freezePageInset(false);
        expect(inset()).toBe("19px");
        vi.runAllTimers();
        expect(inset()).toBe("0px");
    });

    it("clears up after itself", () => {
        scroller({ bar: 19, right: window.innerWidth });
        watchPageInset();
        expect(inset()).toBe("19px");
        unwatchPageInset();
        expect(inset()).toBe("");
    });
});
