import { getText } from "./i18nModel.js";

// The panel hides its scrollbar in every skin, so something else has to say
// "there is more below". This is that something: a double chevron pinned just
// above the footer, bobbing gently while the view can still scroll down and
// disappearing once it cannot.
//
// It is a real button, not decoration. Hiding a scrollbar takes away the one
// affordance a mouse-only user has for "there is more, and you can drag it";
// keyboard scrolling never stopped working, so the chevron gives the pointer
// back an equivalent. Its motion is a CSS animation, which the assistant's own
// "stop animations" feature and prefers-reduced-motion both already neutralise.

const HINT_CLASS = "saScrollHint";
const ON_CLASS = "saScrollHintOn";

// A couple of pixels of slack: sub-pixel layout means scrollTop + clientHeight
// rarely lands exactly on scrollHeight at the bottom.
const EPSILON = 6;

let hintEl = null;
let scrollEl = null;
let popoverEl = null;
let resizeObserver = null;

const canScrollMore = () => !!scrollEl &&
    scrollEl.scrollHeight - scrollEl.scrollTop - scrollEl.clientHeight > EPSILON;

// The footers are sticky INSIDE the scroll container, so the chevron has to
// clear whichever one the current page shows or it lands on top of the buttons.
const footerOffset = () => {
    if (!popoverEl) return 0;
    const footers = popoverEl.querySelectorAll(".saMainFooter, .saDetailFooter");
    let tallest = 0;
    footers.forEach((f) => {
        const rect = f.getBoundingClientRect();
        if (rect.height > tallest && rect.width > 0) tallest = rect.height;
    });
    return Math.round(tallest);
};

// The same selector popoverController uses. .sapMPopoverScroll looks like the
// scroller and is not: UI5 leaves it overflow:visible and puts the real
// overflow on .sapMPopoverCont, so picking by class order alone binds the hint
// to an element that never scrolls. On a phone the ResponsivePopover renders
// as a Dialog instead, hence the second class - and when both are present the
// one that actually overflows wins.
const SCROLLER = ".sapMPopoverCont, .sapMDialogSection";

const findScroller = (root) => {
    const candidates = Array.prototype.slice.call(root.querySelectorAll(SCROLLER));
    return candidates.filter((el) => el.scrollHeight > el.clientHeight)[0] || candidates[0] || null;
};

export const refreshScrollHint = () => {
    if (!hintEl || !popoverEl) return;
    popoverEl.style.setProperty("--sa-hint-bottom", (footerOffset() + 8) + "px");
    hintEl.classList.toggle(ON_CLASS, canScrollMore());
};

const onScroll = () => refreshScrollHint();

const build = () => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = HINT_CLASS;
    btn.setAttribute("aria-label", getText("scroll.more"));
    btn.title = getText("scroll.more");
    // Two chevrons drawn from borders: no icon font, and they stay crisp at
    // any zoom level the font-size feature puts the page through.
    btn.innerHTML = '<span class="saScrollHintArrow" aria-hidden="true"></span>' +
                    '<span class="saScrollHintArrow" aria-hidden="true"></span>';
    btn.addEventListener("click", () => {
        if (!scrollEl) return;
        scrollEl.scrollBy({ top: Math.round(scrollEl.clientHeight * 0.8), behavior: "smooth" });
    });
    return btn;
};

export const detachScrollHint = () => {
    if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
    }
    if (scrollEl) scrollEl.removeEventListener("scroll", onScroll);
    if (hintEl) hintEl.remove();
    hintEl = null;
    scrollEl = null;
    popoverEl = null;
};

export const attachScrollHint = (oPopover) => {
    const root = oPopover && typeof oPopover.getDomRef === "function" ? oPopover.getDomRef() : null;
    if (!root) return;
    detachScrollHint();

    popoverEl = root;
    scrollEl = findScroller(root);
    if (!scrollEl) {
        popoverEl = null;
        return;
    }

    hintEl = build();
    root.appendChild(hintEl);
    scrollEl.addEventListener("scroll", onScroll, { passive: true });

    // Content height changes whenever a panel expands or a page is swapped in,
    // and neither fires a scroll event; observing both the viewport and the
    // content keeps the chevron honest without polling.
    if (typeof ResizeObserver === "function") {
        resizeObserver = new ResizeObserver(refreshScrollHint);
        resizeObserver.observe(scrollEl);
        if (scrollEl.firstElementChild) resizeObserver.observe(scrollEl.firstElementChild);
    }

    refreshScrollHint();
};
