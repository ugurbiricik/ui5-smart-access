import BaseController from "./BaseController";
import { initAccessibility } from "ui5-smart-access";
import JSONModel from "sap/ui/model/json/JSONModel";

/**
 * @namespace test.controller
 */
export default class Main extends BaseController {

	public onInit(): void {
		const oData = {
			// The eight capabilities the accessibility assistant ships with.
			features: [
				{ name: "Schriftgröße", category: "Anzeige", icon: "sap-icon://text", desc: "Vergrößern oder verkleinern Sie die Schrift der gesamten Seite – stufenlos, auch unter die Ausgangsgröße.", status: "Verfügbar", statusState: "Success" },
				{ name: "Vorlesen (TTS)", category: "Audio", icon: "sap-icon://sound-loud", desc: "Liest markierten oder überfahrenen Text vor – mit einstellbarem Tempo und Lautstärke.", status: "Verfügbar", statusState: "Success" },
				{ name: "Farbschwäche-Filter", category: "Farbe", icon: "sap-icon://palette", desc: "Kompensiert Rot-Grün- und Blau-Gelb-Sehschwächen über Farbmatrizen.", status: "Verfügbar", statusState: "Success" },
				{ name: "Blaulichtfilter", category: "Farbe", icon: "sap-icon://filter", desc: "Reduziert den Blauanteil der Anzeige für angenehmeres Lesen bei wenig Licht.", status: "Verfügbar", statusState: "Success" },
				{ name: "Nachtmodus", category: "Anzeige", icon: "sap-icon://lightbulb", desc: "Schaltet die Anwendung in ein augenschonendes dunkles Design um.", status: "Verfügbar", statusState: "Success" },
				{ name: "Bilder ausblenden", category: "Anzeige", icon: "sap-icon://hide", desc: "Blendet alle Bilder aus, um Ablenkungen und kognitive Last zu reduzieren.", status: "Verfügbar", statusState: "Success" },
				{ name: "Kontrastmodus", category: "Farbe", icon: "sap-icon://color-fill", desc: "Setzt frei wählbare Hinter- und Vordergrundfarben für maximale Lesbarkeit.", status: "Verfügbar", statusState: "Success" },
				{ name: "Großer Mauszeiger", category: "Navigation", icon: "sap-icon://cursor-arrow", desc: "Vergrößert und färbt den Mauszeiger für bessere Sichtbarkeit und Orientierung.", status: "Verfügbar", statusState: "Success" }
			],
			// Resolve the app-local logo against the app's own resource root. A bare
			// relative "img/..." resolves against the FLP shell in a Work Zone iframe
			// (→ /cp.portal/img/... → 404), so toUrl keeps it app-relative everywhere.
			logoUrl: sap.ui.require.toUrl("test/img/abics-logo.png")
		};
		const oModel = new JSONModel(oData);
		this.getView()?.setModel(oModel);

		// One call is the whole integration: it mounts the launcher, re-applies
		// saved preferences on load and enables the global Alt+Shift+<key>
		// shortcuts. An app that would rather place the button itself passes
		// that control as the second argument.
		initAccessibility(this);
	}
}
