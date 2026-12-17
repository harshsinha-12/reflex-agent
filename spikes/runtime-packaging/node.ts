import { DatabaseSync } from 'node:sqlite';
import { runRuntime } from './socket';

runRuntime((path) => new DatabaseSync(path));
