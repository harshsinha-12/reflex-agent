import path from 'node:path';

const quote = (value) => `'${value.replaceAll("'", `'\\''`)}'`;

const config = {
  '**/*.{js,mjs,cjs,ts,tsx,json,md,yml,yaml}': (files) => {
    const relativeToRoot = files.map((file) => path.relative(process.cwd(), file));
    const lintable = relativeToRoot.filter(
      (file) => file.startsWith('apps/web/') && /\.(?:[cm]?js|tsx?)$/.test(file),
    );
    const commands = [];

    if (lintable.length > 0) {
      commands.push(
        `apps/web/node_modules/.bin/eslint --fix --max-warnings 0 --config apps/web/eslint.config.mjs ${lintable.map(quote).join(' ')}`,
      );
    }

    commands.push(
      `apps/web/node_modules/.bin/prettier --write ${relativeToRoot.map(quote).join(' ')}`,
    );
    return commands;
  },
};

export default config;
