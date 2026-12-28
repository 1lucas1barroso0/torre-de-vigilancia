import test from 'node:test';
import assert from 'node:assert/strict';
import {newSheet,normalizeSheet,calculate,sheetIssues} from '../app/entropy.mjs';
import {printableSheet,sheetView} from '../app/sheet-view.mjs';
import {decisions,decisionText} from '../app/decisions.mjs';
import {attributeOptions,choicesForPower} from '../app/rule-options.mjs';
import {powers,traits,knowledge} from '../app/entropy-data.mjs';
import {powerEffects} from '../app/manual-catalog.mjs';
import {guidedActions} from '../app/combat-view.mjs';
import {combatValues} from '../app/combat.mjs';
const issues=s=>sheetIssues(s).join(' ');
test('Perene concedido precisa de escolha e Acadêmico exige especialidade',()=>{
 const s=newSheet({origin:'novo-deus'});
 assert.match(issues(s),/Perene/);
 s.pereneKnowledge='academico';
 assert.match(issues(s),/Configure Acadêmico/);
 const t=normalizeSheet({...s,knowledge:[{key:'academico',answers:{subject:'Linguística'}}]});
 assert.match(printableSheet(t),/Linguística/);
 assert.doesNotMatch(issues(t),/Acadêmico|Perene/);
});
test('Treinamento incorporado exige só as técnicas adquiridas e seus detalhes',()=>{
 const s=newSheet({powers:[{key:'equipamento-unico',name:'Teste',equipmentKind:'Apetrecho',embeddedPower:'armas-brancas',choices:choicesForPower('armas-brancas',1).slice(0,2).map(c=>({key:c.id}))}]});
 assert.match(issues(s),/Tipo de arma/);
 s.powers[0].choices[0].detail='Espadas';
 assert.doesNotMatch(issues(s),/Tipo de arma/);
 const html=printableSheet(s);
 assert.match(html,/Espadas/);
 assert.doesNotMatch(html,/Ataque Violento/);
});
test('Metalutador concede o treinamento e abre a revisão de técnicas',()=>{
 const s=newSheet({origin:'metahumano',traits:[{key:'metalutador',answers:{training:'Artes Marciais'}}]});
 assert.equal(calculate(s).gifts.powers['artes-marciais'],1);
 assert.match(issues(s),/Artes Marciais ainda/);
});
test('atributos específicos, inclusive ao incorporar',()=>{
 assert.deepEqual(attributeOptions({key:'fotocinese'}),['Precisão','Mente','Espírito']);
 assert.deepEqual(attributeOptions({key:'equipamento-unico',embeddedPower:'telepatia'}),['Espírito','Mente']);
});
test('escolhas persistem e chegam à impressão após recarregar',()=>{
 for(const [type,list] of Object.entries({traits,knowledge,powers})) for(const {id:key} of list){
  const s=newSheet({[type]:[{key,grade:5}]});
  const item=s[type][0];
  for(let pass=0;pass<3;pass++) for(const f of decisions(item,s)) item.answers[f.id]=f.options?.[0]??'Exemplo';
  const t=normalizeSheet(JSON.parse(JSON.stringify(s)));
  assert.equal(decisionText(item,s),decisionText(t[type][0],t));
  for(const f of decisions(item,s)) {
   assert.ok(f.value,key);
   assert.ok(printableSheet(t).includes(f.value),key+' '+f.value);
  }
 }
});
test('artefatos abrem as escolhas dos Poderes concedidos',()=>{
 for(const [key,answers,expected] of [['elmo-do-destino',{magic:'Artes Ocultas'},'Ritual'],['totem-tantu',{sense:'Olfato Especial'},'Faro Rastreador'],['tridente-de-poseidon',{},'Arma Emblemática']]){
  const s=newSheet({powers:[{key,answers}]});
  assert.match(issues(s),/escolhas a preencher/);
  assert.ok(!printableSheet(s).includes(expected),key);
 }
});
test('compras adicionais de Pet e veículo concedem uma escolha cada',()=>{
 for(const key of ['pet','veiculo-especial']){
  const s=newSheet({traits:[{key},{key}]});
  assert.equal(decisions(s.traits[0],s).filter(f=>f.id.startsWith('upgrade')).length,2);
  assert.equal(decisions(s.traits[1],s).length,1);
 }
});
test('Grau do kit precisa ser aplicado ou recusado conscientemente',()=>{
 const hero={name:'Aurora',origin:'novo-deus',archetype:'viajante',skills:['Olhar do Forasteiro','Lá Na Minha Terra…'],knowledge:[{key:'ocultismo',answers:{amulet:'Tranca Mística'}}],pereneKnowledge:'ocultismo'};
 const pending=newSheet(hero);
 assert.match(issues(pending),/Grau gratuito/);
 assert.doesNotMatch(sheetView(pending,'review'),/data-action="print"/);
 assert.match(sheetView(pending,'review'),/data-target="freePower"/);
 assert.match(issues(newSheet({...hero,freePower:'autossustento'})),/ainda não reduziu/);
 for(const choice of [{freePower:'sem-beneficio'},{freePower:'voo',powers:[{key:'voo',grade:1}]}]){
   const ready=normalizeSheet(newSheet({...hero,...choice}));
   assert.deepEqual(sheetIssues(ready),[]);
   assert.doesNotMatch(sheetView(ready,'review'),/data-action="print"|class="print-sheet"/);
   assert.doesNotMatch(sheetView(ready,'play'),/sheet-step-picker|class="print-sheet"|Orçamento da ficha/);
   assert.match(sheetView(ready,'pdf'),/data-action="print"/);
   assert.doesNotMatch(sheetView(ready,'pdf'),/sheet-step-picker|combat-dialog|Orçamento da ficha/);
 }
});


test('Androide oferece as nove opções da p. 93 tanto por compra como pela Pedra',()=>{
 const names=['Protocolo de Combate Avançado','Estrutura Robusta','Sistemas Aprimorados','Escudo de Energia',
  'Canhão Integrado','Módulo de Voo','Blindagem Reforçada','Sincronicidade','Conexão Remota'];
 for(const name of names) assert.ok(powerEffects[93]['Lista de Aprimoramentos'].includes(name),name);
 assert.match(powerEffects[93]['Lista de Aprimoramentos'],/Canhão Integrado[^.]*Potência/);
 const upgrades=(row,sheet)=>decisions(row,sheet).filter(({id})=>/^android[1-5]$/.test(id));
 for(const key of ['criacao-tecnologica','pedra-filosofal']){
  const s=newSheet({tier:'A',origin:'humano',powers:[{key,grade:3,pax:key==='pedra-filosofal'?12:null}]});
  let row=s.powers[0];
  assert.deepEqual([2,3,4,5].map(grade=>upgrades({...row,grade},s).length),[0,3,4,5]);
  assert.deepEqual(upgrades(row,s)[0].options,names);
  Object.assign(row.answers,{android1:'Módulo de Voo',android2:'Blindagem Reforçada',android3:'Sincronicidade'});
  const restored=normalizeSheet(JSON.parse(JSON.stringify(s)));
  row=restored.powers[0];
  assert.doesNotMatch(issues(restored),/Androide/);
  const action=guidedActions(restored,combatValues(restored)).find(entry=>entry.title==='Androide de Combate');
  for(const output of [sheetView(restored,'powers'),printableSheet(restored),printableSheet(restored,calculate(restored),true),action.text]){
   assert.match(output,/Módulo de Voo/);
   assert.match(output,/Voo no Grau 1/);
   assert.match(output,/Blindagem Reforçada/);
   assert.match(output,/3 de Redução de Dano/);
   assert.match(output,/Sincronicidade/);
   assert.match(output,/Mente como Atributo para calcular o Dano do androide/);
  }
  assert.doesNotMatch(printableSheet(restored),/Protocolo de Combate Avançado/);
  row.answers.android3='Blindagem Reforçada';
  assert.match(issues(restored),/Androide · aprimoramento 3/);
  assert.doesNotMatch(upgrades(row,restored)[2].options.join(),/Blindagem Reforçada/);
  Object.assign(row.answers,{android1:'Caixa extra',android2:'Estrutura Robusta',android3:'Atributo físico',android3attr:'Potência'});
  assert.doesNotMatch(issues(restored),/Androide|Atributo físico/);
  assert.deepEqual(upgrades(row,restored).map(field=>field.value),['Estrutura Robusta','Estrutura Robusta','Sistemas Aprimorados']);
  assert.match(decisionText(row,restored),/receber \+4/);
  row.grade=5;
  Object.assign(row.answers,{android4:'Sistemas Aprimorados',android4attr:'Resistência',android5:'Disparo Energético'});
  assert.doesNotMatch(issues(restored),/Androide|Atributo físico/);
  assert.match(decisionText(row,restored),/receber \+6/);
  assert.match(decisionText(row,restored),/Canhão Integrado.*Potência/);
 }
});
