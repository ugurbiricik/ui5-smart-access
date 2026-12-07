import eslint from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
	eslint.configs.recommended,
	...tseslint.configs.recommended,
	...tseslint.configs.recommendedTypeChecked,
	{
		languageOptions: {
			globals: {
				...globals.browser,
				sap: "readonly"
			},
			ecmaVersion: 2023,
			parserOptions: {
				project: true,
				tsconfigRootDir: import.meta.dirname
			}
		}
	},
	{
		// webapp/sa is a copy of the package itself, served so embed.html can
		// load it like a customer would. It has its own lint rules in package/.
		ignores: ["eslint.config.mjs", "webapp/test/e2e/**", "webapp/sa/**"]
	}
);
