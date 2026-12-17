import { createServer } from 'node:net';
import { createInterface } from 'node:readline';
import { checkCapabilities, type Database } from './capabilities';
import { handleLine } from './runtime';

function serve(path: string) {
  createServer((socket) => {
    socket.on('error', () => socket.destroy());
    const lines = createInterface({ input: socket, crlfDelay: Infinity });
    lines.on('line', (line) => {
      if (!socket.write(handleLine(line))) {
        lines.pause();
        socket.once('drain', () => lines.resume());
      }
    });
  }).listen(path);
}

export function runRuntime(open: (path: string) => Database) {
  const [command, endpoint, db] = process.argv.slice(2);
  if (command === 'probe') {
    void checkCapabilities(endpoint, db, open);
  } else {
    serve(endpoint);
  }
}
