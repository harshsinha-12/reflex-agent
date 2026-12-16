import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

const appDir = path.dirname(fileURLToPath(import.meta.url));

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    settings: {
      next: { rootDir: appDir },
    },
  },
  {
    files: ['**/components/demo/Demo.tsx'],
    rules: {
      // useVoiceDemo() returns refs beside the view state, so this rule treats the whole object as a ref.
      'react-hooks/refs': 'off',
    },
  },
  {
    files: [
      '**/components/Pricing.tsx',
      '**/components/demo/Demo.tsx',
      '**/components/system/Foundations.tsx',
    ],
    rules: {
      // Client-only values (saved currency, the menu-bar clock, live CSS tokens) are published after hydration.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
]);

export default eslintConfig;
