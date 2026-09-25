// @ts-check
import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  {
    ignores: ["apps/api/src/infrastructure/prisma/generated/**"],
  },
  {
    files: ["**/*.{js,ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.recommendedTypeChecked,
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
      },
    },
  },
  {
    files: ["apps/api/src/domain/**/*.ts", "apps/api/src/application/**/*.ts"],
    rules: {
      "no-restricted-imports": "off",
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["fastify", "fastify/*", "@fastify/*"],
              message: "Business logic must not import the web framework.",
            },
            {
              group: ["prisma", "@prisma/*"],
              message: "Business logic must not import the ORM.",
            },
          ],
        },
      ],
    },
  },
);
