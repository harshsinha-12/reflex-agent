import { handleLine } from './runtime';

Object.assign(globalThis, {
  handleLine,
  checkCapabilities: () =>
    JSON.stringify(
      Object.fromEntries(
        ['fetch', 'ReadableStream', 'AbortController', 'setTimeout', 'sqlite3', 'openDatabase'].map(
          (name) => [name, typeof Reflect.get(globalThis, name)],
        ),
      ),
    ),
});
