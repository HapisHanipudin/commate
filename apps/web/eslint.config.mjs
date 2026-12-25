import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  // GitHub already serves avatars in the right size.
  { rules: { "@next/next/no-img-element": "off" } },
  {
    files: ["**/*.{ts,tsx}"],
    // `{ scroll, ...props }` names a prop to leave it out.
    rules: { "@typescript-eslint/no-unused-vars": ["warn", { ignoreRestSiblings: true }] },
  },
  globalIgnores([".next/**", ".open-next/**", ".wrangler/**", "next-env.d.ts"]),
]);
