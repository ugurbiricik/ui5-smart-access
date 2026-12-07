import Main from "test/controller/Main.controller";

QUnit.module("Sample Main controller test");

// The accessibility assistant is wired up in onInit and brings its own
// launcher, so the controller has no handler of its own to assert on any more.
QUnit.test("The Main controller has an onInit method", function (assert) {
	assert.strictEqual(typeof Main.prototype.onInit, "function");
});
