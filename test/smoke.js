// Manual smoke test: boots the server in-process and exercises a couple of tools via the SDK client.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createServer } from '../src/server.js';

const server = createServer();
const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

await server.connect(serverTransport);

const client = new Client({ name: 'smoke', version: '0.0.0' }, { capabilities: {} });
await client.connect(clientTransport);

const { tools } = await client.listTools();
console.log(`Tool count: ${tools.length}`);

const installation = await client.callTool({ name: 'check_installation', arguments: {} });
console.log('\ncheck_installation:');
console.log(installation.content[0].text);

const running = await client.callTool({ name: 'list_running_instances', arguments: {} });
console.log('\nlist_running_instances:');
console.log(running.content[0].text);

const validate = await client.callTool({
  name: 'validate_files',
  arguments: {
    paths: [
      'C:\\Program Files\\iba\\ibaAnalyzer\\ibaAnalyzer.exe',
      'C:\\does\\not\\exist.dat',
      'C:\\Program Files\\iba\\ibaAnalyzer\\ibaAnalyzer.exe.config',
    ],
  },
});
console.log('\nvalidate_files:');
console.log(validate.content[0].text);

// Negative test: open_analysis with relative path should fail safely.
const bad = await client.callTool({
  name: 'open_analysis',
  arguments: { dataFiles: ['relative\\path.dat'] },
});
console.log('\nopen_analysis with relative path (expected isError):');
console.log(`isError = ${bad.isError}`);
console.log(bad.content[0].text);

// Password redaction check.
const pw = await client.callTool({
  name: 'open_password_protected',
  arguments: {
    files: [{ file: 'C:\\nonexistent.dat', password: 'TopSecret123' }],
  },
});
console.log('\nopen_password_protected with bogus file (expected isError, no password leak):');
console.log(`isError = ${pw.isError}`);
console.log(pw.content[0].text);
const leaked = JSON.stringify(pw).includes('TopSecret123');
console.log(`password leaked in response? ${leaked}`);

await client.close();
await server.close();
