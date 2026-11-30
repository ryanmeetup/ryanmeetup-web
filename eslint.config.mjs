import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

// Lints the shared workspace packages, which have no config of their own.
// ESLint uses the nearest config for each file, so every app keeps its own.
export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  {
    // Packages have no pages directory for the rule to resolve links against.
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },
  globalIgnores([
    "apps/**",
    "**/node_modules/**",
    "**/.next*/**",
    "**/dist/**",
  ]),
]);
