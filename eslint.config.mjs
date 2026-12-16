// Root rules for packages/ and repo tooling. apps/web has its own config, which ESLint
// picks up for files inside it.
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier/flat';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  { languageOptions: { globals: globals.node } },
  globalIgnores(['**/.next/**', '**/dist/**', '**/coverage/**']),
]);
