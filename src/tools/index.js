import { register as registerFile } from './file.js';
import { register as registerPrint } from './print.js';
import { register as registerExtract } from './extract.js';
import { register as registerReport } from './report.js';
import { register as registerSql } from './sql.js';
import { register as registerDatabase } from './database.js';
import { register as registerTree } from './tree.js';
import { register as registerLive } from './live.js';
import { register as registerLanguage } from './language.js';
import { register as registerSystem } from './system.js';

export function registerAllTools(server) {
  registerFile(server);
  registerPrint(server);
  registerExtract(server);
  registerReport(server);
  registerSql(server);
  registerDatabase(server);
  registerTree(server);
  registerLive(server);
  registerLanguage(server);
  registerSystem(server);
}
