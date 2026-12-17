import test from 'node:test';
import assert from 'node:assert/strict';
import {powers,knowledge,equipment,traits,archetypes} from '../app/entropy-data.mjs';
import {newSheet,calculate,normalizeSheet,blockedByOrigin} from '../app/entropy.mjs';
import {powerById} from '../app/entropy-data.mjs';
import {resourceText,skillText} from '../app/hero-guide.mjs';
import {combatValues as live,recordAction,beginCombatRound,receiveDamage,attackOptions} from '../app/combat.mjs';
import {guidedActions,combatDialog} from '../app/combat-view.mjs';
import {useCombatAbility,startSheetEdition} from '../app/combat-abilities.mjs';
import {printableSheet} from '../app/sheet-view.mjs';
import {finishScene} from '../app/play.mjs';

const hero=(key,grade=3)=>newSheet({tier:'A',powers:[{key,grade}]});
const use=(s,id)=>useCombatAbility(s,live(s),id);
const act=(s,title,extra={})=>{
  const choice=guidedActions(s,live(s)).find(r=>r.title===title);
  assert.ok(choice,title);
  return recordAction(s,live(s),{choice,...extra});
};

test('Catálogos completos, custos de ativação e impressão em cada Grau publicado',()=>{
  for(const [type,entries] of Object.entries({traits,knowledge,equipment}))
    for(const item of entries) assert.ok(resourceText(type,item.name).length>10,item.name);
  for(const a of archetypes) for(const skill of a.skills) assert.doesNotMatch(skillText(a,skill),/^$|Confira o efeito/);
  for(const p of powers) for(let grade=1;grade<=Math.min(5,p.max??5);grade++){
    const s=hero(p.id,grade);
    s.powers[0].equipped=true;
    const stats=live(s);
    assert.doesNotMatch(printableSheet(s)+combatDialog('action',s,calculate(s)),/undefined|NaN/,p.id);
    for(const row of guidedActions(s,stats)){
      assert.ok(Number.isInteger(row.det)||['Respiração Aquática','Absorver a Dor'].includes(row.title),row.title);
      assert.ok(Number.isInteger(row.actions)&&row.actions>=0&&row.actions<=3,row.title);
    }
  }
});

test('Custo por alvo, reação e uso único são cobrados pelo sistema',()=>{
  const s=hero('aquamancia',5);
  const start=live(s).currentDeterm;
  assert.ok(act(s,'Respiração Aquática',{quantity:3}));
  assert.equal(s.scene.current,start-3);
  const a=hero('aerocinese',5);
  assert.ok(act(a,'Soberania Atmosférica'));
  assert.equal(a.scene.current,calculate({...a,scene:{...a.scene,current:null}}).currentDeterm-8);
  assert.ok(!act(a,'Soberania Atmosférica'));
  finishScene(a);
  assert.ok(!act(a,'Soberania Atmosférica'));
  startSheetEdition(a);
  assert.ok(act(a,'Soberania Atmosférica'));
});

test('Ampulheta, Égide, Escaravelho e Garra recalculam os efeitos sem duplicar custos',()=>{
  const h=hero('ampulheta-do-homem-hora');
  const budget=calculate(h).spent;
  assert.ok(use(h,'hour'));
  assert.equal(live(h).attrs.Potência,6);
  assert.equal(live(h).spent,budget);
  finishScene(h);
  assert.equal(live(h).attrs.Potência,0);
  assert.equal(h.scene.current,1);
  assert.deepEqual(h.scene.conditions,['Cansado','Ferido']);
  assert.ok(!use(h,'hour'));
  const a=hero('armadura-egide',2);
  a.powers[0].equipped=true;
  assert.equal(live(a).rd,6);
  a.powers[0].equipped=false;
  assert.equal(live(a).rd,0);
  const b=hero('o-escaravelho');
  b.scene.current=2;
  assert.ok(use(b,'scarab'));
  assert.equal(live(b).powerGrade('superforca'),2);
  beginCombatRound(b);
  assert.equal(b.scene.current,1);
  beginCombatRound(b);
  assert.equal(live(b).powerGrade('voo'),0);
  const c=hero('garra-de-horus');
  c.powers[0].equipped=true;
  c.powers.push({key:'voo',grade:2});
  assert.equal(live(c).powerGrade('voo'),3);
});

test('Adaptações mantêm o limite do Grau e expiram no fim da Cena',()=>{
  const s=hero('mimetismo-animal');
  for(const name of ['Garras da Fera','Couro Reforçado','Asas da Águia']) assert.ok(act(s,name));
  assert.ok(!act(s,'Força do Urso'));
  assert.equal(live(s).powerGrade('voo'),3);
  assert.equal(live(s).defense,calculate(s).defense+3);
  assert.equal(attackOptions(s,live(s))[0].sides,10);
  finishScene(s);
  assert.equal(live(s).powerGrade('voo'),0);
});

test('Absorção Cinética usa Reação, contabiliza Carga e impede saldo negativo',()=>{
  const s=hero('absorcao-de-energia',5);
  s.attrs.Resistência=15;
  receiveDamage(s,live(s),{raw:15,absorb:'physical',isAttack:true});
  assert.equal(s.scene.charge,3);
  assert.equal(s.scene.reacted,true);
  assert.ok(!act(s,'Aumento Físico',{boost:'Agilidade'}));
  beginCombatRound(s);
  receiveDamage(s,live(s),{raw:5,absorb:'energy',isAttack:true});
  assert.ok(act(s,'Aumento Físico',{boost:'Agilidade'}));
  assert.equal(live(normalizeSheet(s)).attrs.Agilidade,5);
  finishScene(s);
  assert.equal(live(s).attrs.Agilidade,0);
});

test('Restrições de Amazona e recursos de Vanguard Bay',()=>{
  const s=newSheet({origin:'humano',expansion:true,traits:[{key:'bandoleiro'}]});
  assert.ok(blockedByOrigin(s,powerById['laco-da-verdade']));
  assert.ok(use(s,'car'));
  assert.ok(!use(s,'car'));
  finishScene(s);
  assert.ok(use(s,'car'));
});

import {sheetIssues} from '../app/entropy.mjs';
import {carriedGadgets,combatAbilities} from '../app/combat-abilities.mjs';

test('Ocultismo concedido exige magia, imprime e renova o uso gratuito',()=>{
  assert.ok(sheetIssues(newSheet({origin:'mitico'})).some(t=>t.includes('Amuleto')));
  const s=newSheet({origin:'mitico',knowledge:[{key:'ocultismo',answers:{amulet:'Tranca Mística'}}]});
  assert.match(printableSheet(s),/Tranca Mística/);
  const before=live(s).currentDeterm;
  assert.ok(use(s,'amulet'));
  assert.equal(live(s).currentDeterm,before);
  assert.equal(use(s,'amulet'),false);
  startSheetEdition(s);
  assert.ok(use(s,'amulet'));
});

test('Tecnologia concede um Apetrecho e retira o acesso ao perder o Conhecimento',()=>{
  const s=newSheet({knowledge:[{key:'tecnologia'}]});
  assert.ok(sheetIssues(s).some(t=>t.includes('Apetrecho gratuito')));
  const item=equipment.find(t=>t.group==='Apetrecho');
  s.scene.techGadget=item.id;
  assert.ok(carriedGadgets(s).some(t=>t.id==='tech'&&t.key===item.id));
  assert.ok(printableSheet(s).includes(item.name));
  s.knowledge=[];
  assert.ok(!carriedGadgets(s).some(t=>t.id==='tech'));
});

test('Preparo dá um ponto por Edição e Mundo de Papelão dura uma Cena',()=>{
  for(const skill of ['Preparo','Mundo de Papelão']){
    const s=newSheet({tier:'C',archetype:archetypes.find(a=>a.skills.includes(skill)).id,skills:[skill]});
    const {id}=combatAbilities(s,live(s)).find(t=>t.skill===skill);
    assert.ok(use(s,id));
    if(skill==='Preparo') assert.equal(s.scene.points,1);
    else assert.equal(live(s).die,'1d8');
    finishScene(s);
    assert.equal(live(s).die,'1d6');
    assert.equal(use(s,id),false);
  }
});
