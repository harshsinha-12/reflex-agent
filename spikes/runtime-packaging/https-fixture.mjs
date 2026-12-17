import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:https';

const [key, cert, ready] = process.argv.slice(2);
let stream;
let cancellationClosed;
let acknowledgeCancellation;

const server = createServer({ key: readFileSync(key), cert: readFileSync(cert) }, (req, res) => {
  switch (req.url) {
    case '/stream':
      stream = res;
      res.write('first\n');
      break;
    case '/release':
      stream.end('last\n');
      res.end();
      break;
    case '/cancel':
      cancellationClosed = false;
      acknowledgeCancellation = undefined;
      res.on('close', () => {
        cancellationClosed = !res.writableEnded;
        acknowledgeCancellation?.end(cancellationClosed ? 'closed' : 'completed');
      });
      res.write('first\n');
      break;
    case '/closed':
      if (cancellationClosed) res.end('closed');
      else acknowledgeCancellation = res;
      break;
    default:
      res.writeHead(404).end();
  }
});
server.listen(0, '127.0.0.1', () => writeFileSync(ready, String(server.address().port)));
