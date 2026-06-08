import vue from "eslint-plugin-vue";
import tseslint from "@vue/eslint-config-typescript";

export default [
  {
    ignores: ["dist/**", "node_modules/**", "src/types/auto-imports.d.ts", "src/types/components.d.ts"],
  },
  ...vue.configs["flat/recommended"],
  ...tseslint(),
  {
    rules: {
      "vue/multi-word-component-names": "off",
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
];
