import { Database } from 'bun:sqlite';
import { runRuntime } from './socket';

runRuntime((path) => new Database(path));
