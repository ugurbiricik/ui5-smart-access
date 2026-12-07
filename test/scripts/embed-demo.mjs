// Prepares webapp/embed.html by putting a copy of the package where the page
// can load it from, exactly the way a customer unpacks it next to their app.
//
// It is a copy rather than a symlink for the same reason test/node_modules
// holds one: @ui5/cli 4.x treats a symlinked folder as a UI5 project of its own
// and refuses to serve it. The copy is gitignored and excluded from both ui5
// builds, from eslint and from ui5lint, so it only ever exists to be served.
//
// Run: npm run embed-demo   (then open http://localhost:8080/embed.html)

import { cp, rm, mkdir, access } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const pkg = join(here, "..", "..", "package");
const dest = join(here, "..", "webapp", "sa");

// Exactly what package.json ships, minus the things only a bundler consumes.
const ITEMS = [
    "index.js",
    "embed.js",
    "Popover.fragment.xml",
    "css",
    "dist",
    "fragments",
    "i18n",
    "js"
];

try {
    await access(join(pkg, "dist", "ui5-smart-access.js"));
} catch {
    console.error(
        "The embed needs the AMD build. Run `npm run build` in ../package first."
    );
    process.exit(1);
}

await rm(dest, { recursive: true, force: true });
await mkdir(dest, { recursive: true });

for (const item of ITEMS) {
    await cp(join(pkg, item), join(dest, item), { recursive: true });
}

console.log("Copied the package to webapp/sa — open /embed.html to try the script embed.");
