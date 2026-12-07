// The assistant's own skin — how the popover LOOKS, never what it does.
// Every feature, handler and setting stays identical across skins; a skin only
// re-points the --sa-* design tokens and, for "dock" and "radial", the shell's
// position and shape.
//
// The attribute lives on <html> rather than on the popover control: UI5 renders
// the popover into #sap-ui-static, a sibling of the app root, so a class on the
// control alone cannot reach the launcher or its badge.

// Only skins that have a stylesheet belong here. Offering one without CSS
// sets the attribute, persists it and changes nothing, which leaves the
// assistant stuck on the stock look across reloads - and because the
// value is persisted, every later visit stays stuck too. Dropping an
// unbuilt skin from this list also makes normalizeUiTheme() heal a value
// an earlier build already saved.
export const UI_THEMES = ["horizon", "glass", "dock", "radial"];

export const DEFAULT_UI_THEME = "horizon";

const ATTR = "data-sa-skin";

export const isUiTheme = (value) => UI_THEMES.indexOf(value) !== -1;

export const normalizeUiTheme = (value) => (isUiTheme(value) ? value : DEFAULT_UI_THEME);

// Writes the skin attribute and returns the value that was actually applied.
// "horizon" removes the attribute instead of setting it, so the stock SAP look
// needs no CSS of its own and stays the zero-cost default.
export const applyUiTheme = (value) => {
    const applied = normalizeUiTheme(value);
    const root = typeof document !== "undefined" && document.documentElement;
    if (!root) return applied;
    if (applied === DEFAULT_UI_THEME) {
        root.removeAttribute(ATTR);
    } else {
        root.setAttribute(ATTR, applied);
    }
    return applied;
};

export const currentUiTheme = () => {
    const root = typeof document !== "undefined" && document.documentElement;
    return normalizeUiTheme(root && root.getAttribute(ATTR));
};

// Rows for the theme picker. Labels stay as i18n keys so the fragment resolves
// them through the resource bundle like every other list in the assistant.
export const buildUiThemes = () => UI_THEMES.map((key) => ({
    key,
    titleKey: `theme.${key}.title`,
    descKey: `theme.${key}.desc`
}));

// "dock" and "radial" replace the popover shell instead of only recolouring it,
// so the controller has to know which skins need the alternative open path.
export const isShellTheme = (value) => {
    const applied = normalizeUiTheme(value);
    return applied === "dock" || applied === "radial";
};

// While the dock is open the host page is pushed aside so the panel never
// covers content. The class sits on <html> next to the skin attribute; the
// margin itself is a CSS rule, so a non-dock skin ignores it.
const OPEN_CLASS = "saDockOpen";

export const setDockOpen = (isOpen) => {
    const root = typeof document !== "undefined" && document.documentElement;
    if (!root) return;
    root.classList.toggle(OPEN_CLASS, Boolean(isOpen) && currentUiTheme() === "dock");
};
