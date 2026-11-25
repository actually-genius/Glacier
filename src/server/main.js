#!/usr/bin/env node
/**
 * CLI entrypoint for glacier-server.
 */

import path from 'node:path';
import { parseArgs } from 'node:util';
import { createGlacierServer } from './app.js';

const { values } = parseArgs({
  options: {
    host: { type: 'string', default: '127.0.0.1' },
    port: { type: 'string', default: '8080' },
    'auth-file': { type: 'string', default: path.join(process.cwd(), 'data', 'auth.json') },
  },
});

const host = values.host;
const port = Number(values.port) || 8080;

const app = createGlacierServer({
  host,
  port,
  seedJams: false,
  authStoragePath: values['auth-file'],
});
await app.start();
console.log(`Glacier server listening on http://${app.state.publicHost}`);

const shutdown = async () => {
  app.state.flushAllRooms();
  await app.stop();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
