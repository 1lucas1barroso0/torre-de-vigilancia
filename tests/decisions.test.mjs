import test from 'node:test';
import assert from 'node:assert/strict';
import {newSheet,normalizeSheet,calculate,sheetIssues} from '../app/entropy.mjs';
import {printableSheet,sheetView} from '../app/sheet-view.mjs';
import {decisions,decisionText} from '../app/decisions.mjs';
import {attributeOptions,choicesForPower} from '../app/rule-options.mjs';
import {powers,traits,knowledge} from '../app/entropy-data.mjs';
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
