// Builds the single AMD file the <script> embed loads.
//
// The npm package ships ES modules, which is what a UI5 app's build step wants.
// A page that only drops in a <script> tag has no build step, and UI5's own
// loader cannot read ES modules - so the embed needs one AMD file instead.
//
// Everything under sap/ stays external: those come from the UI5 runtime the
// host page already has, and bundling a copy would give the assistant its own
// second UI5. Rollup turns them into the AMD dependency list, which is exactly
// what sap.ui.define expects.

// UI5's loader has no global define(). It can be made to publish one with
// sap.ui.loader.config({ amd: true }), but that is a page-wide switch, and the
// embed is dropped into applications we do not own - flipping a global on
// someone else's page to save a string replacement here is the wrong trade.
// The module stays anonymous so the loader binds it to whatever path it was
// requested under.
const ui5Define = {
    name: "ui5-define",
    renderChunk(code) {
        return code.replace(/^define\(/, "sap.ui.define(");
    }
};

export default {
    input: "index.js",
    external: (id) => id === "sap" || id.startsWith("sap/"),
    output: {
        file: "dist/ui5-smart-access.js",
        format: "amd",
        exports: "named",
        generatedCode: "es2015",
        plugins: [ui5Define]
    }
};
