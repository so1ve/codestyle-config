import fs from "node:fs/promises";

import { findUp } from "find-up-simple";

import type { OptionsPnpm, TypedFlatConfigItem } from "../types";
import { interopDefault } from "../utils";

async function _detectCatalogUsage(): Promise<boolean> {
  const workspaceFile = await findUp("pnpm-workspace.yaml");
  if (!workspaceFile) {
    return false;
  }

  const yaml = await fs.readFile(workspaceFile, "utf-8");

  return yaml.includes("catalog:") || yaml.includes("catalogs:");
}

const pnpmWorkspaceStructuredKeys = [
  "supportedArchitectures",
  "overrides",
  "patchedDependencies",
  "packageExtensions",
  "peerDependencyRules",
  "configDependencies",
  "allowBuilds",
  "onlyBuiltDependencies",
  "ignoredBuiltDependencies",
  "neverBuiltDependencies",
  "allowedDeprecatedVersions",
  "ignoredOptionalDependencies",
] as const;

const pnpmWorkspaceLargeKeys = [
  "catalog",
  "catalogs",
  "minimumReleaseAgeExclude",
  "trustPolicyExclude",
] as const;

const pnpmWorkspaceAfterScalarKeys = [
  ...pnpmWorkspaceStructuredKeys,
  ...pnpmWorkspaceLargeKeys,
];

export async function pnpm(
  options: OptionsPnpm,
): Promise<TypedFlatConfigItem[]> {
  const {
    // catalogs = await detectCatalogUsage(),
    json = true,
    yaml = true,
  } = options;

  const [pluginPnpm, yamlParser] = await Promise.all([
    interopDefault(import("eslint-plugin-pnpm")),
    yaml ? interopDefault(import("yaml-eslint-parser")) : undefined,
  ]);

  const configs: TypedFlatConfigItem[] = [];

  if (json) {
    configs.push({
      files: ["package.json", "**/package.json"],
      language: "jsonc/x",
      name: "so1ve/pnpm/package-json",
      plugins: {
        pnpm: pluginPnpm,
      },
      // @keep-sorted
      rules: {
        // ...(catalogs && {
        //   "pnpm/json-enforce-catalog": [
        //     "error",
        //     {
        //       ignores: ["@types/vscode"],
        //     },
        //   ],
        // }),
        "pnpm/json-prefer-workspace-settings": "error",
        // "pnpm/json-valid-catalog": "error",
      },
    });
  }

  if (yaml) {
    configs.push(
      {
        files: ["pnpm-workspace.yaml"],
        languageOptions: {
          parser: yamlParser,
        },
        name: "so1ve/pnpm/pnpm-workspace-yaml",
        plugins: {
          pnpm: pluginPnpm,
        },
        rules: {
          "pnpm/yaml-enforce-settings": [
            "error",
            {
              settings: {
                shellEmulator: true,
              },
            },
          ],
          // "pnpm/yaml-no-duplicate-catalog-item": "error",
          // "pnpm/yaml-no-unused-catalog-item": "error",
        },
      },
      {
        files: ["pnpm-workspace.yaml"],
        name: "so1ve/yaml/pnpm-workspace-yaml-sort",
        rules: {
          "yaml/sort-keys": [
            "error",
            {
              order: [
                // Workspace definition
                "packages",

                // Scalar & general settings (catch-all, sorted alphabetically)
                {
                  keyPattern: `^(?!(?:${pnpmWorkspaceAfterScalarKeys.join("|")})$).+$`,
                  order: { type: "asc" },
                },

                // Structured dependency & build policy blocks
                ...pnpmWorkspaceStructuredKeys,

                // Large reference & exclusion blocks at the bottom
                ...pnpmWorkspaceLargeKeys,
              ],
              pathPattern: "^$",
            },
            {
              order: { type: "asc" },
              pathPattern: ".*",
            },
          ],
          "yaml/sort-sequence-values": [
            "error",
            {
              order: { type: "asc" },
              pathPattern:
                "^(?:minimumReleaseAgeExclude|trustPolicyExclude|onlyBuiltDependencies|ignoredBuiltDependencies|neverBuiltDependencies|ignoredOptionalDependencies)$",
            },
            {
              order: { type: "asc" },
              pathPattern: "^peerDependencyRules\\.(?:allowAny|ignoreMissing)$",
            },
          ],
        },
      },
    );
  }

  return configs;
}
