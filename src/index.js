#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './server.js';

const server = createServer();
const transport = new StdioServerTransport();

server.connect(transport).catch((err) => {
  process.stderr.write(`ibaanalyzer-mcp failed to start: ${err.stack ?? err.message}\n`);
  process.exit(1);
});
