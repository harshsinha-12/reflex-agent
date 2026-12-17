type Request = { op: 'ping' } | { op: 'echo'; payload: string };

export function handleLine(line: string): string {
  const request = JSON.parse(line) as Request;
  switch (request.op) {
    case 'ping':
      return '{"op":"pong"}\n';
    case 'echo':
      return JSON.stringify({ op: 'echo', payload: request.payload }) + '\n';
    default:
      throw new Error('Unknown operation');
  }
}
