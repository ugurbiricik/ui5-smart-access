import { vi } from "vitest";

// sap/ui/core/IconPool stub. The real pool maps an icon URI to the glyph the
// SAP icon font renders; the tests only care that a stable, non-empty string
// comes back per URI, so the last path segment stands in for the character.
export default {
    getIconInfo: vi.fn((uri) => ({
        content: String(uri || "").split("/").pop() || "",
        uri
    }))
};
