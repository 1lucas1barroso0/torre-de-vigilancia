import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { publicRoutes } from '../app/site.mjs';
import { watchUpdates } from '../app/updates.mjs';

test('todas as entradas e o manifesto de revisão exigem conteúdo atual',async()=>{
  const config=JSON.parse(await readFile(new URL('../vercel.json',import.meta.url),'utf8'));
  for(const path of [...publicRoutes,'/index.html','/revision.json','/app/(.*)']){
    const rule=config.headers.find(entry=>entry.source===path);
    assert.match(rule?.headers.find(h=>h.key==='Cache-Control')?.value,/no-store/,path);
  }
});
test('o servidor de desenvolvimento dispensa o manifesto publicado',async()=>{
  assert.equal(await watchUpdates({})(),true);
});
