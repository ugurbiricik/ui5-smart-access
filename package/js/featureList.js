// The one list of features a shell skin puts on screen.
//
// The docked rail and the radial ring each used to carry their own copy, which
// is how they ended up offering five of the eleven features the panel has -
// the dock in particular is meant to BE the assistant, so a rail that showed
// less than half of it had no reason to exist. Keeping the list here means a
// feature added to the panel reaches both skins.
//
// `kind` says what pressing an entry does:
//   toggle - flips the setting where it stands. Only the features the
//            controller can drive without a rendered panel qualify.
//   page   - opens the panel on that feature's detail page.
export const FEATURES = [
    { key: "font", kind: "page", icon: "sap-icon://text", labelKey: "fontSize.title" },
    { key: "contrast", kind: "page", icon: "sap-icon://paint-bucket", labelKey: "contrastMode.title" },
    { key: "nightMode", kind: "toggle", icon: "sap-icon://dark-mode", labelKey: "nightMode.title", path: "/nightModeActive" },
    { key: "colorBlindness", kind: "page", icon: "sap-icon://palette", labelKey: "colorBlindness.title" },
    { key: "blueLightFilter", kind: "page", icon: "sap-icon://light-mode", labelKey: "blueFilter.title" },
    { key: "tts", kind: "page", icon: "sap-icon://sound-loud", labelKey: "tts.title" },
    { key: "readingGuide", kind: "page", icon: "sap-icon://horizontal-grip", labelKey: "readingGuide.title" },
    { key: "highlightLinks", kind: "toggle", icon: "sap-icon://chain-link", labelKey: "highlightLinks.title", path: "/highlightLinksActive" },
    { key: "stopAnimations", kind: "toggle", icon: "sap-icon://media-pause", labelKey: "stopAnimations.title", path: "/stopAnimationsActive" },
    { key: "toggleImages", kind: "toggle", icon: "sap-icon://background", labelKey: "toggleImages.title", path: "/toggleImagesActive" },
    { key: "bigCursor", kind: "page", icon: "sap-icon://cursor-arrow", labelKey: "bigCursor.title" }
];

// The ring seats its buttons on a quarter arc around a corner button, so its
// list is the one that cannot simply grow: eleven seats would need a radius
// wider than a corner leaves room for, and they would overlap. These five plus
// the way into the full panel are what fits; the rail takes the rest.
const RING_KEYS = ["font", "contrast", "nightMode", "colorBlindness", "tts"];

export const RING_FEATURES = FEATURES.filter((item) => RING_KEYS.indexOf(item.key) !== -1);
