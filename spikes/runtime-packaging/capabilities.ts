export type Database = {
  exec(sql: string): void;
  prepare(sql: string): {
    run(value: string): unknown;
    get(value: string): unknown;
  };
  close(): void;
};

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function readText(reader: ReadableStreamDefaultReader<Uint8Array>) {
  const result = await reader.read();
  assert(!result.done, 'Response body ended before the expected chunk');
  return new TextDecoder().decode(result.value);
}

async function checkStreaming(origin: string) {
  const deadline = AbortSignal.timeout(5000);
  const stream = await fetch(origin + '/stream', { signal: deadline });
  const reader = stream.body?.getReader();
  assert(stream.ok && reader, 'HTTPS streaming response unavailable');
  assert((await readText(reader)) === 'first\n', 'First HTTPS chunk did not arrive');
  // The server cannot send the second chunk until the client consumes the first.
  assert((await fetch(origin + '/release', { signal: deadline })).ok, 'Release failed');
  assert((await readText(reader)) === 'last\n', 'Second HTTPS chunk did not arrive');
  assert((await reader.read()).done, 'HTTPS stream did not end');
}

async function checkCancellation(origin: string) {
  const deadline = AbortSignal.timeout(5000);
  const controller = new AbortController();
  const pending = await fetch(origin + '/cancel', {
    signal: AbortSignal.any([controller.signal, deadline]),
  });
  const pendingReader = pending.body?.getReader();
  assert(pending.ok && pendingReader, 'Cancellation response unavailable');
  assert((await readText(pendingReader)) === 'first\n', 'Cancellation stream did not start');
  const nextChunk = pendingReader.read();
  controller.abort();
  await nextChunk.then(
    () => {
      throw new Error('Aborted body read resolved');
    },
    (error: unknown) => {
      assert(error instanceof Error && error.name === 'AbortError', 'Expected AbortError');
    },
  );

  // Verify the local HTTPS server saw the unfinished response close.
  const closed = await fetch(origin + '/closed', { signal: deadline });
  assert(closed.ok && (await closed.text()) === 'closed', 'Server did not observe cancellation');
}

function checkSQLite(open: (path: string) => Database, path: string) {
  const db = open(path);
  try {
    db.exec('CREATE VIRTUAL TABLE skills USING fts5(body)');
    db.prepare('INSERT INTO skills VALUES (?)').run('Open the notes app');
  } finally {
    db.close();
  }

  const reopened = open(path);
  try {
    const row = reopened.prepare('SELECT body FROM skills WHERE skills MATCH ?').get('notes');
    assert(
      row && typeof row === 'object' && 'body' in row && row.body === 'Open the notes app',
      'SQLite FTS5 row was not persisted',
    );
  } finally {
    reopened.close();
  }
}

export async function checkCapabilities(
  origin: string,
  path: string,
  open: (path: string) => Database,
) {
  const checks = [
    ['streaming HTTPS', () => checkStreaming(origin)],
    ['AbortController with server disconnect', () => checkCancellation(origin)],
    [
      'timer',
      async () => {
        const start = performance.now();
        await new Promise<void>((resolve) => setTimeout(resolve, 25));
        assert(performance.now() - start >= 15, 'Timer fired too early');
      },
    ],
    ['SQLite/FTS5', () => checkSQLite(open, path)],
  ] as const;
  let failed = false;
  for (const [label, check] of checks) {
    try {
      await check();
      console.log(`PASS: ${label}`);
    } catch (error) {
      console.error(`FAIL: ${label}`, error);
      failed = true;
    }
  }
  if (failed) process.exitCode = 1;
}
