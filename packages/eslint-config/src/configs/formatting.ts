import { GLOB_PACKAGEJSON, GLOB_TESTS, GLOB_TSCONFIG } from "../globs";
import type { MaybeArray, Options, TypedFlatConfigItem } from "../types";
import { interopDefault } from "../utils";

const packageJsonTopKeys = [
  // Core package header
  "name",
  "displayName",
  "private",
  "preview",
  "version",
  "packageManager",
  "type",

  // Descriptive metadata
  "description",
  "publisher",
  "author",
  "contributors",
  "license",
  "homepage",
  "repository",
  "bugs",
  "funding",
  "keywords",
  "categories",

  // Packaging & entry points (short fields before multi-line exports/imports)
  "sideEffects",
  "icon",
  "files",
  "man",
  "directories",
  "bin",
  "main",
  "module",
  "browser",
  "unpkg",
  "jsdelivr",
  "types",
  "typesVersions",
  "exports",
  "imports",

  // Runtime & publish config
  "engines",
  "devEngines",
  "os",
  "cpu",
  "libc",
  "publishConfig",
  "workspaces",

  // VS Code extension metadata
  "extensionKind",
  "activationEvents",
  "contributes",
] as const;

const packageJsonBottomKeys = [
  "scripts",
  "dependencies",
  "devDependencies",
  "optionalDependencies",
  "peerDependencies",
  "peerDependenciesMeta",
  "bundledDependencies",
  "bundleDependencies",
  "overrides",
  "resolutions",
  "pnpm",
] as const;

const tsconfigCompilerOptionsTopKeys = [
  "composite",
  "incremental",
  "tsBuildInfoFile",
  "target",
  "lib",
  "jsx",
  "jsxFactory",
  "jsxFragmentFactory",
  "jsxImportSource",
  "module",
  "moduleResolution",
  "moduleDetection",
] as const;

const tsconfigCompilerOptionsBottomKeys = [
  "customConditions",
  "moduleSuffixes",
  "rootDirs",
  "typeRoots",
  "types",
  "plugins",
  "paths",
] as const;

export async function formatting(
  options?: Options,
): Promise<TypedFlatConfigItem[]> {
  const pluginStylistic = await interopDefault(
    import("@stylistic/eslint-plugin"),
  );

  return (
    [
      {
        name: "so1ve/formatting/setup",
        plugins: {
          style: pluginStylistic,
        },
      },
      {
        name: "so1ve/formatting/rules",
        // @keep-sorted
        rules: {
          "curly": ["error", "all"],
          "so1ve/function-style": "error",
          "so1ve/import-export-newline": "error",
          "so1ve/no-import-promises-as": "error",
          "so1ve/no-negated-comparison": "error",
          "so1ve/no-useless-template-string": "error",
          "style/lines-between-class-members": [
            "error",
            "always",
            { exceptAfterSingleLine: true },
          ],
          "style/no-extra-parens": ["error", "functions"],
          "style/padding-line-between-statements": [
            "error",
            {
              blankLine: "always",
              prev: "*",
              next: ["return", "continue", "break", "throw", "debugger"],
            },
          ],
          "style/quote-props": ["error", "consistent-as-needed"],
          "style/spaced-comment": [
            "error",
            "always",
            {
              line: {
                markers: ["/"],
                exceptions: ["/", "#"],
              },
              block: {
                markers: ["!"],
                exceptions: ["*"],
                balanced: true,
              },
            },
          ],
        },
      },
      (options?.jsonc ?? true) && [
        {
          name: "so1ve/formatting/rules/sort-package-json",
          files: [GLOB_PACKAGEJSON],
          rules: {
            "jsonc/sort-keys": [
              "error",
              {
                pathPattern: "^$",
                order: [
                  ...packageJsonTopKeys,
                  {
                    keyPattern: `^(?!(?:${packageJsonBottomKeys.join("|")})$).+$`,
                    order: { type: "asc" },
                  },
                  ...packageJsonBottomKeys,
                ],
              },
              {
                pathPattern: "^scripts$",
                order: { type: "asc" },
              },
              {
                pathPattern: "^(?:exports|imports)(?:[.[]|$)",
                order: [
                  "types",
                  {
                    keyPattern:
                      "^(?![.#]|(?:types|import|require|default)$).+$",
                    order: { type: "asc" },
                  },
                  "import",
                  "require",
                  "default",
                ],
              },

              {
                pathPattern:
                  "^(?:dev|peer|optional|bundled)?[Dd]ependencies(Meta)?$",
                order: { type: "asc" },
              },
              {
                pathPattern: "^(?:resolutions|overrides|pnpm\\.overrides)$",
                order: { type: "asc" },
              },
              {
                pathPattern: "^workspaces\\.catalog$",
                order: { type: "asc" },
              },
              {
                pathPattern: "^workspaces\\.catalogs\\.[^.]+$",
                order: { type: "asc" },
              },
              {
                pathPattern: "^(?:gitHooks|husky|simple-git-hooks)$",
                order: [
                  // client hooks only
                  "pre-commit",
                  "prepare-commit-msg",
                  "commit-msg",
                  "post-commit",
                  "pre-rebase",
                  "post-rewrite",
                  "post-checkout",
                  "post-merge",
                  "pre-push",
                  "pre-auto-gc",
                ],
              },
            ],
          },
        },
        {
          name: "so1ve/formatting/rules/sort-tsconfig",
          files: GLOB_TSCONFIG,
          rules: {
            "jsonc/sort-array-values": [
              "error",
              {
                pathPattern: "^compilerOptions\\.types$",
                order: { type: "asc" },
              },
              {
                pathPattern: "^include$",
                order: { type: "asc" },
              },
              {
                pathPattern: "^exclude$",
                order: { type: "asc" },
              },
            ],
            "jsonc/sort-keys": [
              "error",
              {
                pathPattern: "^$",
                order: [
                  "extends",
                  "compilerOptions",
                  "references",
                  "files",
                  "include",
                  "exclude",
                  { order: { type: "asc" } },
                ],
              },
              {
                pathPattern: "^compilerOptions$",
                order: [
                  ...tsconfigCompilerOptionsTopKeys,
                  {
                    keyPattern: `^(?!(?:${tsconfigCompilerOptionsBottomKeys.join("|")})$).+$`,
                    order: { type: "asc" },
                  },
                  ...tsconfigCompilerOptionsBottomKeys,
                ],
              },
              {
                pathPattern: "^compilerOptions\\.paths$",
                order: { type: "asc" },
              },
            ],
          },
        },
      ],
      (options?.test ?? true) && {
        name: "so1ve/formatting/rules/test",
        files: GLOB_TESTS,
        rules: {
          "vitest/padding-around-all": "error",
        },
      },
    ] satisfies (MaybeArray<TypedFlatConfigItem> | boolean)[]
  )
    .flat()
    .filter(Boolean) as any;
}
