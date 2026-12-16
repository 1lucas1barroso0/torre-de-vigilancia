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
 for(const word of ['Insônia','Rasgar Armadura','Fúria Feral','Tudo Pode Ser Cortado','Faro Rastreador','Mente pelo olfato +8','Golpe Preciso','Sobrevivência Selvagem','Herói do Povo','documentos falsos','Ignora 3 de RD','Esquiva 21']) assert.ok(pdf.includes(word),word);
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
