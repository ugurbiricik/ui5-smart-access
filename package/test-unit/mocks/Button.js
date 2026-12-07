// Just enough of sap.m.Button for ownLauncher.js: it only ever sets a style
// class, registers a delegate, places the control and fires press.
export default class Button {
    constructor(settings = {}) {
        this.settings = settings;
        this.classes = [];
        this.delegates = [];
        this.placedAt = null;
        this.destroyed = false;
        this.domRef = document.createElement("button");
    }

    getMetadata() {
        return { getName: () => "sap.m.Button" };
    }

    addStyleClass(name) {
        this.classes.push(name);
        this.domRef.classList.add(name);
        return this;
    }

    addEventDelegate(oDelegate) {
        this.delegates.push(oDelegate);
        return this;
    }

    placeAt(host) {
        this.placedAt = host;
        const el = typeof host === "string" ? document.getElementById(host) : host;
        if (el) el.appendChild(this.domRef);
        this.delegates.forEach((d) => d.onAfterRendering && d.onAfterRendering());
        return this;
    }

    getDomRef() {
        return this.domRef;
    }

    getFocusDomRef() {
        return this.domRef;
    }

    getTooltip_AsString() {
        return this.settings.tooltip || "";
    }

    firePress(oEvent) {
        if (this.settings.press) this.settings.press(oEvent || { getSource: () => this });
    }

    destroy() {
        this.destroyed = true;
        this.domRef.remove();
    }
}
