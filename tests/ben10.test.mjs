import assert from 'node:assert/strict';
import test from 'node:test';
import { summarizeSheet, resolveTest } from '../app/ben10-rules.mjs';
test('Categoria D calcula as compras sem usar a economia da DC',()=>{
  assert.deepEqual(summarizeSheet({AGI:3,FOR:1,extraEnergy:2,skills:1,basicTraits:1,intermediateTraits:1,other:4}),{spent:30,remaining:0,energy:12,initiative:13,defense:12,tierDie:6});
  assert.equal(summarizeSheet({AGI:3,FOR:3,MND:3,PRE:3}).remaining,-6);
});
test('Resultados naturais prevalecem e margens definem críticos',()=>{
  assert.equal(resolveTest(20,-100,12).outcome,'Sucesso crítico');
  assert.equal(resolveTest(1,100,12).outcome,'Falha crítica');
  assert.equal(resolveTest(10,7,12).outcome,'Sucesso crítico');
  assert.equal(resolveTest(10,2,12).outcome,'Sucesso');
  assert.equal(resolveTest(7,0,12).outcome,'Falha crítica');
});
