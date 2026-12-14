import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { masterManualJavaScript, masterManualModule, masterManualName, masterManualSource } from './compile-manual.mjs';

const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
await rm(dist, { force: true, recursive: true });
await mkdir(dist, { recursive: true });
for (const path of ['index.html', 'ben10.html', 'assets', 'app']) {
  await cp(new URL(path, root), new URL(path, dist), { recursive: true });
}
await writeFile(new URL('.' + masterManualModule, dist), await masterManualJavaScript());
await cp(masterManualSource, new URL('assets/' + masterManualName, dist));
console.log('Site estático gerado em dist/.');
