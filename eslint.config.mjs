import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
    ...nextVitals,
    ...nextTs,
    {
        rules: {
            "@typescript-eslint/no-unused-vars": [
                "error",
                { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
            ],
            "@typescript-eslint/consistent-type-imports": [
                "warn",
                { prefer: "type-imports", fixStyle: "inline-type-imports" },
            ],
            "no-console": ["warn", { allow: ["warn", "error"] }],
        },
    },
    // 반드시 마지막: 포맷 관련 규칙은 Prettier에 맡긴다
    prettier,
    globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "components/ui/**"]),
]);

export default eslintConfig;
