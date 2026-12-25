import tseslint from "typescript-eslint";

import { GLOB_SVELTE, GLOB_SVELTE_JS, GLOB_SVELTE_TS } from "../globs";
import type {
  OptionsHasTypeScript,
  OptionsSvelte,
  TypedFlatConfigItem,
} from "../types";
import { interopDefault } from "../utils";

export async function svelte({
  overrides,
  svelteConfig,
  typeAware = false,
  typescript,
}: OptionsHasTypeScript & OptionsSvelte = {}): Promise<TypedFlatConfigItem[]> {
  const [parserSvelte, pluginSvelte] = await Promise.all([
    interopDefault(import("svelte-eslint-parser")),
    interopDefault(import("eslint-plugin-svelte")),
  ]);

  const getConfigRules = (configs: TypedFlatConfigItem[]) =>
    configs
      .filter((config) => config.name !== "svelte:base:setup-for-svelte")
      .map((config) => config.rules)
      .filter(Boolean)
      .reduce((a, b) => ({ ...a, ...b }), {});

  const recommendedRules = getConfigRules(pluginSvelte.configs.recommended);
  const prettierRules = getConfigRules(pluginSvelte.configs.prettier);

  return [
    {
      name: "so1ve/svelte/setup",
      plugins: {
        svelte: pluginSvelte,
      },
    },
    {
      name: "so1ve/svelte/processor",
      files: [GLOB_SVELTE],
      processor: pluginSvelte.processors[".svelte"],
      rules: {
        "no-self-assign": "off",
        ...(typescript ? { "ts/prefer-nullish-coalescing": "off" } : {}),
      },
    },
    {
      name: "so1ve/svelte/rules",
      files: [GLOB_SVELTE, GLOB_SVELTE_JS, GLOB_SVELTE_TS],
      languageOptions: {
        parser: parserSvelte,
        parserOptions: {
          ...(typescript
            ? {
                ...(typeAware ? { extraFileExtensions: [".svelte"] } : {}),
                parser: tseslint.parser as any,
              }
            : {}),
          ...(svelteConfig ? { svelteConfig } : {}),
        },
      },
      // @keep-sorted
      rules: {
        ...recommendedRules,
        ...prettierRules,

        "no-inner-declarations": "off",
        "prefer-const": "off",
        "svelte/no-at-html-tags": "off",
        "svelte/no-bind-value-on-checkable-inputs": "error",
        "svelte/no-conflicting-module-names": "error",
        "svelte/no-nested-style-tag": "error",
        "svelte/prefer-const": [
          "error",
          {
            destructuring: "all",
            ignoreReadBeforeAssign: true,
          },
        ],
        "svelte/prefer-svelte-reactivity": "off",
        "svelte/spaced-html-comment": ["error", "always"],

        ...overrides,
      },
    },
  ];
}
