/* eslint-env browser */
/* global sap */

// The no-code way in.
//
//   <script src=".../ui5-smart-access/embed.js"></script>
//
// One tag in index.html and the assistant is on the page: no import, no
// controller change, no build step. It is meant for teams who will add a line
// to their index.html but not touch their application code.
//
// An app that wants the button somewhere of its own choosing, or its own icon
// in its own shell bar, should call initAccessibility(this, myButton) from a
// controller instead - that is the other half of the same feature, and it needs
// the code change this file exists to avoid.
//
// Options come off the tag itself:
//
//   <script src=".../embed.js"
//           data-corner="bottom-right"
//           data-offset="2rem"
//           data-z-index="1500"></script>
//
// This file is a classic script on purpose. It is the one piece that runs
// before anything is loaded, so it cannot be an ES module (the host page has no
// build step) nor an AMD module (UI5's loader is what it is about to configure).

(function () {
    "use strict";

    var MODULE = "ui5-smart-access";
    var BUNDLE = MODULE + "/dist/ui5-smart-access";
    var FLAG = "__ui5SmartAccessEmbedded";

    // How long to keep waiting for UI5 to appear. The tag may well be placed
    // above the bootstrap, and a cold UI5 start on a slow connection is a few
    // seconds, so this is generous - and finite, because a page that never
    // boots UI5 deserves a clear message rather than a silent poll forever.
    var WAIT_TOTAL_MS = 30000;
    var WAIT_STEP_MS = 50;

    var warn = function (message) {
        if (window.console && console.error) {
            console.error("[ui5-smart-access] " + message);
        }
    };

    // The folder this script was served from. Everything else the assistant
    // needs - the fragments, the stylesheet, the texts - sits next to it and is
    // resolved by UI5 against this one path.
    var baseUrl = function (script) {
        if (!script || !script.src) return null;
        return script.src.replace(/\/[^/]*$/, "");
    };

    var options = function (script) {
        var data = (script && script.dataset) || {};
        var opts = {};
        if (data.corner) opts.corner = data.corner;
        if (data.offset) opts.offset = data.offset;
        if (data.zIndex) opts.zIndex = data.zIndex;
        return opts;
    };

    // document.currentScript is only correct while the script is executing, so
    // it is read now and closed over; by the time UI5 is ready it would be null.
    var self = document.currentScript;

    if (window[FLAG]) {
        // Two tags, or the same tag in an app that was itself embedded twice.
        // One assistant per page is the point of it, so the second one stops.
        return;
    }
    window[FLAG] = true;

    var base = baseUrl(self);
    if (!base) {
        warn("could not work out where it was loaded from, so the assistant's "
            + "fragments and styles cannot be found. Load embed.js with a "
            + "src attribute rather than inline.");
        return;
    }

    var start = function () {
        if (!sap.ui.loader || !sap.ui.loader.config) {
            warn("needs SAPUI5 1.58 or newer for the script embed. On an older "
                + "runtime, install the npm package and call initAccessibility "
                + "from a controller instead.");
            return;
        }

        // Point the loader at the unpacked package. Every path the library asks
        // for - "ui5-smart-access/css/style.css", the fragments, the texts -
        // resolves from here, which is why the embed needs no other config.
        var paths = {};
        paths[MODULE] = base;
        sap.ui.loader.config({ paths: paths });

        sap.ui.require([BUNDLE], function (lib) {
            // No controller: the panel belongs to the page rather than to a
            // view, and the library mounts its own launcher.
            lib.initAccessibility(null, options(self));
        }, function (err) {
            warn("could not load the assistant from " + base + " - " + err);
        });
    };

    // UI5 may not have booted yet, and may not even be on the page yet: the tag
    // is often placed above the bootstrap script. Waiting beats demanding a
    // particular tag order from someone whose whole reason for using the embed
    // is not wanting to edit anything.
    var waited = 0;
    var tick = function () {
        if (window.sap && sap.ui && typeof sap.ui.require === "function") {
            // Present is not the same as ready. Core.ready() resolves once the
            // core has finished booting, which is the earliest moment a control
            // can safely be created.
            sap.ui.require(["sap/ui/core/Core"], function (Core) {
                if (Core && typeof Core.ready === "function") Core.ready().then(start);
                else if (Core && typeof Core.attachInit === "function") Core.attachInit(start);
                else start();
            }, start);
            return;
        }
        waited += WAIT_STEP_MS;
        if (waited >= WAIT_TOTAL_MS) {
            warn("no SAPUI5 runtime appeared on this page. The assistant is a "
                + "UI5 library and needs one.");
            return;
        }
        window.setTimeout(tick, WAIT_STEP_MS);
    };

    tick();
}());
