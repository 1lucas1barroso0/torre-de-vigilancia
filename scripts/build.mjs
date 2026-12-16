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

// Cada publicação carrega o grafo inteiro de módulos da mesma revisão.
const { readdir, readFile } = await import('node:fs/promises');
const { createHash } = await import('node:crypto');
const hash = createHash('sha256');
const modules = (await readdir(new URL('app/',dist))).filter(file=>file.endsWith('.mjs')).sort();
for (const file of [...modules.map(file=>'app/'+file),'index.html','assets/site.css']) {
  hash.update(file).update(await readFile(new URL(file,dist)));
}
const revision = hash.digest('hex').slice(0,16);
const html = new URL('index.html',dist);
await writeFile(html,(await readFile(html,'utf8')).replace('/app/main.mjs','/app/main.mjs?v='+revision)
  .replace('/assets/site.css','/assets/site.css?v='+revision));
for (const file of modules) {
  if (file===masterManualModule.split('/').pop()) continue;
  const path=new URL('app/'+file,dist);
  const source=await readFile(path,'utf8');
  await writeFile(path,source.replace(/(from\s+['"]\.\/[\w.-]+\.mjs)(['"])/g,'$1?v='+revision+'$2'));
}
