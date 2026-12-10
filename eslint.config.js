// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*", "web-admin/*", "supabase/functions/*", "scripts/*"],
  },
  // 피넛 하네스 규칙 — 근거는 docs/memory/LESSONS.md
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        paths: [{
          name: "react-native",
          importNames: ["Alert"],
          message: "RN Alert 은 웹에서 동작하지 않는다 — AppAlert·toast(@/lib/feedback), confirmDestructive(@/lib/confirm) 를 쓴다.",
        }],
      }],
    },
  },
  {
    // L10: interface 는 Supabase GenericTable 제약을 못 맞춰 쿼리 타입이 never 가 된다.
    files: ["src/lib/types.ts"],
    rules: {
      "no-restricted-syntax": ["error", {
        selector: "TSInterfaceDeclaration[id.name!='Database']",
        message: "types.ts 에서는 interface 대신 type X = { … } 를 쓴다 (LESSONS L10).",
      }],
    },
  },
]);
