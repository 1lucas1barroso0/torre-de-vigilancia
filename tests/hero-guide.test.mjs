import test from 'node:test';
import assert from 'node:assert/strict';
import { newSheet,calculate,sheetIssues,normalizeSheet } from '../app/entropy.mjs';
import { attackOptions,combatValues } from '../app/combat.mjs';
import { archetypes, powers } from '../app/entropy-data.mjs';
import { guides,learned } from '../app/hero-guide.mjs';
import { printableSheet,sheetView } from '../app/sheet-view.mjs';
const duke = newSheet({
 name:'Detetive Duke',tier:'C',origin:'meta-animal',identity:'Pública',archetype:'detetive',
 skills:['Elementar!','Só Mais Uma Coisa…'],detectiveCase:'Caso de teste',caseImpact:'Insônia',
 originGift:'presas-garras',freePower:'presas-garras',
 attrs:{Agilidade:3,Potência:3,Mente:6,Precisão:3,Resistência:0,Espírito:3},
 powers:[{key:'presas-garras',grade:3},{key:'olfato-especial',choices:[{key:'olfato-especial:faro-rastreador'}]},
 {key:'artes-marciais',choices:[{key:'artes-marciais:pugilista'},{key:'artes-marciais:golpe-preciso'}]}],
 knowledge:['espionagem','mundo-do-crime','subterfugio','investigacao'].map(key=>({key})),
 equipment:[{key:'arma-a-distancia',name:'Equipamento de teste'}]
});
test('Duke mantém custos, efeitos e escolhas em jogo e no PDF',()=>{
 const s=normalizeSheet(JSON.parse(JSON.stringify(duke)));
 assert.deepEqual(sheetIssues(s),[]);
 const stats=calculate(s);
 assert.equal(stats.spent,59);
 assert.equal(stats.attrs.Potência,4);
 assert.deepEqual(attackOptions(s,combatValues(s)).map(a=>[a.attack,a.bonus]),[[8,5],[8,6],[6,0]]);
 const pdf=printableSheet(s);
 for(const word of ['Insônia','Rasgar Armadura','Fúria Feral','Tudo Pode Ser Cortado','Faro Rastreador','Quando o teste de Mente depender do olfato, role 1d20 + 8','Mente (+6) e o bônus do Poder (+2)','Golpe Preciso','Sobrevivência Selvagem','Herói do Povo','documentos falsos','Ignora 3 de RD','Esquiva 21']) assert.ok(pdf.includes(word),word);
 assert.doesNotMatch(pdf,/Garras Elementais|Análise Química|Inquisidor|Confira o efeito/);
 assert.match(sheetView(s,'play'),/Faro Rastreador/);
 assert.match(sheetView({...s,caseImpact:''},'review'),/Caso Arquivado — combine/);
});
test('todos os arquétipos, graus e escolhas têm consulta segura',()=>{
 for(const a of archetypes) {
  assert.equal(guides[a.id].length,a.skills.length+1);
  assert.ok(sheetView(newSheet({archetype:a.id,skills:a.skills}),'archetype').includes('Limitação do Arquétipo'));
 }
 for(const power of powers) learned(duke,{key:power.id,grade:5},calculate(duke));
});

import { useCombatAbility,startSheetEdition } from '../app/combat-abilities.mjs';
import { finishScene } from '../app/play.mjs';
import { rollAttack,actionPenalty } from '../app/combat.mjs';
test('a ficha respeita os usos por Cena e Edição e cobra Golpe Preciso uma vez',()=>{
 const s=normalizeSheet(duke);
 const use=id=>useCombatAbility(s,combatValues(s),id);
 assert.ok(use('hint'));
 assert.equal(use('hint'),false);
 assert.ok(use('feral'));
 assert.equal(s.scene.current,16);
 const hit={id:'natural',actions:1,precise:true,modifier:0,edge:0,target:18};
 assert.ok(rollAttack(s,combatValues(s),hit,{getRandomValues(a){a[0]=3;}}));
 assert.equal(s.scene.actions,0);
 assert.equal(s.scene.current,15);
 assert.equal(actionPenalty(s),4);
 finishScene(s);
 assert.equal(use('hint'),false);
 assert.ok(use('feral'));
 startSheetEdition(s);
 assert.ok(use('hint'));
});

import { powerIndex } from '../app/power-index.mjs';
import { powerEffects } from '../app/manual-catalog.mjs';
import { choicesForPower, choiceCount } from '../app/rule-options.mjs';

test('Duke atualizado com 60 PAX, Disparo herdado e Hiperosmia',()=>{
 const s=newSheet({...duke,attrs:{...duke.attrs,Potência:0},equipment:[],
  knowledge:duke.knowledge.filter(k=>k.key!=='subterfugio'),
  powers:[...duke.powers,{key:'arma-de-energia'},{key:'hiperosmia'}],
  limitName:'Impulsos Caninos',limitType:'Impossibilidade',limitNote:'Corre atrás de objetos arremessados.'});
 assert.match(sheetIssues(s).join(' '),/Potência ou Espírito em Arma de Energia/);
 s.powers[3].damageAttribute='Espírito';
 assert.deepEqual(sheetIssues(s),[]);
 const stats=calculate(s);
 assert.equal(stats.spent,60);
 assert.equal(stats.attrs.Potência,1);
 const pdf=printableSheet(s);
 for(const name of ['Análise Bioquímica','Faro Rastreador','Rastreador Supremo','Disparo Amplificado','Disparo Básico','Disparo simples','Impulsos Caninos','Rasgar Armadura','Tenho um Palpite','Caso em aberto'])assert.ok(pdf.includes(name),name);
 assert.doesNotMatch(pdf,/Disparo Brutamonte|Golpe Desprevenido|Visão Olfativa|undefined|NaN/);
 assert.deepEqual(attackOptions(s,combatValues(s)).map(a=>[a.attack,a.bonus]),[[8,2],[8,3],[7,5],[5,0]]);
});
test('todos os poderes têm efeitos por Grau e o seletor respeita as opções',()=>{
 let total=0;
 for(const {id} of powers){
  for(const [rank,page,name] of powerIndex[id]){
    const effect=powerEffects[page]?.[name];
    assert.ok(effect?.length>10 && !/Confira o efeito|Consulte o poder|undefined/.test(effect),id+' '+name);
    total++;
  }
  for(let grade=1;grade<=5;grade++){
    const rows=choicesForPower(id,grade);
    assert.ok(rows.length>=choiceCount(id,grade),id+' '+grade);
    const choices=rows.slice(0,choiceCount(id,grade)).map(row=>({key:row.id}));
    const result=learned(duke,{key:id,grade,choices},calculate(duke));
    assert.ok(result.length>0 && result.every(([,body])=>body.length>0),id+' '+grade);
  }
 }
 assert.equal(total,770);
});

test('Duke | Adaptação Superior e Grau do kit juntos, separados ou independentes',()=>{
  for(const [originGift,freePower,cost,spent] of [
    ['presas-garras','presas-garras',23,60],
    ['presas-garras','olfato-especial',25,62],
    ['presas-garras','sem-beneficio',27,64],
    ['','presas-garras',27,64],
  ]){
    const s=newSheet({...duke,originGift,freePower,attrs:{...duke.attrs,Potência:0},equipment:[],
      knowledge:duke.knowledge.filter(k=>k.key!=='subterfugio'),
      powers:[...duke.powers,{key:'arma-de-energia',damageAttribute:'Espírito'},{key:'hiperosmia'}]});
    const copy=normalizeSheet(JSON.parse(JSON.stringify(s)));
    const stats=calculate(copy);
    assert.equal(copy.freePower,freePower);
    assert.equal(copy.originGift,originGift);
    assert.equal(stats.costs.powers,cost);
    assert.equal(stats.spent,spent);
    assert.equal(stats.left,60-spent);
    assert.equal(sheetIssues(copy).some(t=>t.includes('do orçamento')),spent>60);
    assert.ok(printableSheet(copy).includes(spent+' / 60'));
  }
});

test('Graus concedidos não isentam a evolução fora do kit do multiplicador',()=>{
  const tech={skills:['Conhecimento Tecnológico'],skillPower:'arma-de-energia'};
  const price=(fields,key,grade,extra={})=>calculate(newSheet({tier:'B',...fields,powers:[{key,grade,...extra}]})).costs.powers;
  assert.equal(price({...tech,origin:'meta-animal'},tech.skillPower,1),0);
  assert.equal(price({...tech,origin:'meta-animal'},tech.skillPower,2),8);
  assert.equal(price({...tech,origin:'meta-animal'},tech.skillPower,2,{limited:true}),6);
  assert.equal(price({...tech,origin:'humano',freePower:tech.skillPower},tech.skillPower,3),4);
  assert.equal(price({origin:'metahumano',traits:[{key:'metalutador',answers:{training:'Artes Marciais'}}]},'artes-marciais',2),6);
  assert.equal(price({origin:'meta-animal'},'equipamento-unico',2,{embeddedPower:'campo-de-forca'}),10);
});
