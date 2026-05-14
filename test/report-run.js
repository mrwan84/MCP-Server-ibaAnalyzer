import { runCli } from '../src/ibaAnalyzer.js';

const dataFile = String.raw`C:\Users\Admin\Desktop\iba_file\Öl\KW42.dat`;
const pdo = String.raw`C:\Users\Admin\Desktop\iba_file\Konfig.pdo`;
const out = String.raw`C:\Users\Admin\Desktop\iba_file\Öl\KW42_report.pdf`;

const args = [dataFile, pdo, `/report:"${out}"`];
console.log('args:', args);
const r = await runCli(args, { timeoutMs: 600000 });
console.log('exitCode:', r.exitCode);
console.log('durationMs:', r.durationMs);
console.log('stdout:', JSON.stringify(r.stdout));
console.log('stderr:', JSON.stringify(r.stderr));
