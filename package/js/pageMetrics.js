// How much of the window's right edge the host page's own scrollbar takes.
//
// The docked skin sits against that edge, and a panel pinned to the outside of
// the window reads as stuck onto the browser rather than as part of the page -
// it covers the scrollbar the reader is using. Insetting it by exactly the
// width of that scrollbar puts it where the page itself ends.
//
// Only an element's scrollbar is ever in the way. A classic document
// scrollbar is outside the containing block of a fixed element, so `right: 0`
// already lands on the inner edge of it and no inset is wanted. A UI5 app
// normally has exactly that kind of scrollbar and no document one: sap.m.Page
// scrolls inside a container, so the bar the reader sees belongs to an element
// and sits inside the viewport, where a fixed panel can cover it. Those
// containers all carry the framework's own scroll class, so finding them is
// one selector rather than a walk of the DOM.

const UI5_SCROLLERS = ".sapUiScrollDelegate, .sapMPageEnableScrolling";
const VAR = "--sa-page-inset";

// A scrollbar wider than this is not a scrollbar - it is a layout we have
// misread - and insetting the panel by it would look like a mistake.
const MAX_INSET = 24;

// How close to the window's right edge a scroller has to reach before its
// scrollbar counts as the one in the panel's way.
const EDGE_SLACK = 2;

let watching = false;
let frozen = false;
let last = 0;

const measure = () => {
    if (typeof window === "undefined" || typeof document === "undefined") return 0;
    let widest = 0;
    document.querySelectorAll(UI5_SCROLLERS).forEach((el) => {
        const bar = el.offsetWidth - el.clientWidth;
        if (bar <= 0) return;
        const box = el.getBoundingClientRect();
        if (box.right < window.innerWidth - EDGE_SLACK) return;
        if (bar > widest) widest = bar;
    });
    return Math.min(widest, MAX_INSET);
};

// Writes the measurement as a custom property on <html>, where the dock's own
// rules pick it up. Returns the value in pixels.
export const applyPageInset = () => {
    if (typeof document === "undefined" || !document.documentElement) return last;
    // Nothing to measure while the panel is open: it has already pushed the
    // page aside, which moves the page's scrollbar off the window edge and
    // would measure the inset back down to zero - the panel would jump to the
    // edge the moment it opened. The value from just before the open still
    // describes the page the reader is looking at, so it stands.
    if (frozen) return last;
    last = measure();
    document.documentElement.style.setProperty(VAR, last + "px");
    return last;
};

// How long the dock takes to hand the page back, from the CSS transition on
// the body margin. Measuring before it finishes reads a page that is still
// sliding and reports no scrollbar at the edge.
const SETTLE_MS = 260;

// Held while the panel is open, for the reason above.
export const freezePageInset = (freeze) => {
    const next = !!freeze;
    if (next === frozen) return;
    frozen = next;
    if (frozen || typeof window === "undefined") return;
    window.setTimeout(applyPageInset, SETTLE_MS);
};

const onResize = () => applyPageInset();

export const watchPageInset = () => {
    applyPageInset();
    if (watching || typeof window === "undefined") return;
    watching = true;
    window.addEventListener("resize", onResize);
};

export const unwatchPageInset = () => {
    if (typeof window !== "undefined") window.removeEventListener("resize", onResize);
    watching = false;
    frozen = false;
    last = 0;
    if (typeof document !== "undefined" && document.documentElement) {
        document.documentElement.style.removeProperty(VAR);
    }
};
