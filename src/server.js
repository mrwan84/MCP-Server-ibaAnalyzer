import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerAllTools } from './tools/index.js';

export function createServer() {
  const server = new McpServer(
    {
      name: 'ibaanalyzer-mcp',
      version: '0.1.0',
    },
    {
      capabilities: { tools: {} },
    },
  );
  registerAllTools(server);
  return server;
}
