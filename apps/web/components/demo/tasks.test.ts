import { describe, expect, it } from 'vitest';
import { FILES, FOLDERS, ORDER, TASKS } from './tasks';

describe('scripted demo tasks', () => {
  it('offers every task exactly once', () => {
    expect([...ORDER].sort()).toEqual(Object.keys(TASKS).sort());
  });

  it('asks to move the files it really shows', () => {
    const { approve } = TASKS.tidy;
    const named = approve!.list.filter((line) => line.includes(' to '));

    expect(approve!.text).toBe(`Move ${FILES.length} files into ${FOLDERS.length} folders?`);
    expect(approve!.list.at(-1)).toBe(`and ${FILES.length - named.length} more`);
    for (const line of named) {
      const [name, folder] = line.split(' to ');
      const file = FILES.find(([candidate]) => candidate === name);
      expect(FOLDERS[file![1]]).toBe(folder);
    }
  });
});
