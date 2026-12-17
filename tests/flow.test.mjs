import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate,chooseKitPower,normalizeSheet,newSheet,sheetIssues,kitChoices} from '../app/entropy.mjs';
import {attackOptions,combatValues,rollAttribute,receiveDamage,attributeEdge} from '../app/combat.mjs';
import {sheetView,libraryRows,printableSheet} from '../app/sheet-view.mjs';
import {origins,tierOrder} from '../app/entropy-data.mjs';
const rng={getRandomValues(a){a[0]=10;return a;}};
test('Mítico e Campeão do Amanhã · Feitiçaria é concedida uma vez e a Vulnerabilidade já vem definida',()=>{
 const s=newSheet({knowledge:[{key:'ocultismo',answers:{amulet:'Tranca Mística'}}],tier:'C',origin:'mitico',name:'Aurora',mythicSource:'Sol',archetype:'campeao-do-amanha',skills:['Heroísmo Clássico','Verdade e Justiça'],conductCode:'Proteção',limitName:'Prata',limitNote:'Por contato'});
 chooseKitPower(s,'feiticaria');
 assert.deepEqual(sheetIssues(s),[]);
 assert.equal(calculate(s).spent,0);
 assert.equal(s.limitType,'Vulnerabilidade');
 assert.doesNotMatch(sheetView(s,'identity'),/data-field="limitType"/);
 assert.match(printableSheet(s),/Truques Baratos/);
 assert.match(printableSheet(s),/Ocultismo/);
 chooseKitPower(s,'superforca');
 assert.deepEqual(s.powers.map(p=>p.key),['superforca']);
 assert.equal(calculate(s).attrs.Potência,2);
});
test('cada opção de kit de cada Origem e Tier é gratuita na criação',()=>{
 for(const {id:origin} of origins) for(const tier of tierOrder){
  const base=newSheet({origin,tier,cloneKit:['voo'],cloneExtra:'superforca'});
  for(const p of kitChoices(base)){
    const s=structuredClone(base);
    chooseKitPower(s,p.id);
    const stats=calculate(s);
    assert.equal(stats.costs.powers,0,origin+' '+tier+' '+p.id);
    assert.equal(stats.powerRows.find(row=>row.key===p.id).grade,(stats.gifts.powers[p.id]||0)+1);
  }
 }
});
test('Meta-Animal · Adaptação Superior se soma ao kit e vale com qualquer sentido',()=>{
 const s=newSheet({origin:'meta-animal',originGift:'olfato-especial',tier:'C'});
 chooseKitPower(s,'olfato-especial');
 assert.equal(s.powers[0].grade,2);
 assert.equal(calculate(s).spent,0);
 assert.equal(attackOptions(s,combatValues(s)).find(a=>a.id==='natural').bonus,1);
 s.powers[0].choices=[{key:'olfato-especial:faro-rastreador',detail:''}];
 chooseKitPower(s,'voo');
 assert.equal(s.freePower,'olfato-especial');
 chooseKitPower(s,'superforca');
 assert.equal(s.powers[0].choices.length,1);
 assert.equal(s.powers[0].grade,2);
});
test('Sobrevivência Selvagem, Hiperosmia, Faro Rastreador e estímulo intenso',()=>{
 const s=newSheet({tier:'C',origin:'meta-animal',originGift:'presas-garras',attrs:{Mente:6},powers:[{key:'hiperosmia'},{key:'olfato-especial',choices:[{key:'olfato-especial:faro-rastreador'}]}]});
 const args={attribute:'Mente',target:15,edge:0,modifier:0,context:'track',sense:'olfato-especial'};
 const original=calculate(s).currentDeterm;
 const result=rollAttribute(s,combatValues(s),args,rng);
 assert.equal(result.modifier,12);
 assert.equal(result.dice.length,2);
 assert.equal(s.scene.current,original-1);
 rollAttribute(s,combatValues(s),{...args,paid:true},rng);
 assert.equal(s.scene.current,original-1);
 receiveDamage(s,combatValues(s),{isAttack:true,trigger:true,raw:1,rd:0});
 assert.deepEqual(s.scene.conditions,['Cansado']);
 assert.equal(attributeEdge(s,'Mente'),-1);
 assert.equal(normalizeSheet(s).scene.sensoryPenalty,true);
 rollAttribute(s,combatValues(s),{...args,context:'wild',sense:'',attribute:'Agilidade'},rng);
 assert.equal(attributeEdge(s,'Mente'),0);
 assert.equal(rollAttribute(s,combatValues(s),{...args,context:'wild',sense:'',attribute:'Agilidade'},rng).dice.length,2);
});
test('Exoesqueleto equipado modifica os totais e reverte ao retirar',()=>{
 const s=newSheet({tier:'C',powers:[{key:'exoesqueleto',grade:2,equipped:true,choices:[{key:'exoesqueleto:sistemas-de-forca'},{key:'exoesqueleto:blindagem-composta'}]}]});
 const on=calculate(s);
 assert.deepEqual([on.attrs.Potência,on.defense,on.rd],[13,20,2]);
 s.powers[0].equipped=false;
 assert.equal(calculate(s).attrs.Potência,0);
});
test('passivas não duplicam caixas ao restaurar o JSON',()=>{
 const s=newSheet({powers:[{key:'artes-marciais',grade:5,choices:[{key:'artes-marciais:corpo-perfeito'},{key:'artes-marciais:fortificacao-corporal'}]}],scene:{conditions:['Ferido']}});
 assert.equal(calculate(s).rd,10);
 assert.equal(attributeEdge(s,'Agilidade'),0);
 assert.equal(normalizeSheet(normalizeSheet(s)).extraConditions,1);
});
test('catálogo prioriza nomes e mostra os PAX com desconto',()=>{
 const s=newSheet({traits:[{key:'intelecto-brilhante'}]});
 assert.match(libraryRows('knowledge','L',s),/Liderança[\s\S]*2 PAX/);
 assert.doesNotMatch(libraryRows('knowledge','L',s),/Acrobacia/);
});

import {guidedActions} from '../app/combat-view.mjs';
import {combatAbilities,useCombatAbility} from '../app/combat-abilities.mjs';
test('Feitiçaria oferece ações no Grau correto e Raio Místico usa Espírito',()=>{
 const s=newSheet({tier:'C',origin:'mitico',attrs:{Espírito:6,Precisão:3}});
 chooseKitPower(s,'feiticaria');
 const stats=combatValues(s);
 const list=guidedActions(s,stats);
 const spell=list.find(a=>a.label.startsWith('Tranca Mística'));
 assert.equal(spell.actions,1);
 assert.equal(spell.det,1);
 assert.ok(!list.some(a=>a.label.startsWith('Luz Restauradora')));
 const ray=attackOptions(s,stats).find(a=>a.id==='mystic');
 assert.deepEqual([ray.attack,ray.bonus,ray.det],[8,6,1]);
});
test('Presença Inspiradora cobra uma vez na Rodada',()=>{
 const s=newSheet({tier:'C',archetype:'campeao-do-amanha',skills:['Presença Inspiradora']});
 assert.ok(useCombatAbility(s,combatValues(s),'inspire'));
 assert.equal(s.scene.current,12);
 assert.ok(combatAbilities(s,combatValues(s)).find(a=>a.id==='inspire').disabled);
});
test('Ataque atlante, arma icônica e arma acoplada variam com a ficha',()=>{
 const s=newSheet({tier:'C',origin:'atlante',equipment:[{name:'Tridente',key:'arma-marcial',atlante:true}],traits:[{key:'arma-iconica',answers:{subject:'Tridente'}}]});
 const strike=()=>attackOptions(s,combatValues(s)).find(a=>a.id.startsWith('gear-'));
 assert.deepEqual([strike().attack,strike().bonus],[6,3]);
 s.origin='construto';s.constructUpgrade='Arma Acoplada';
 assert.deepEqual([strike().attack,strike().bonus],[6,5]);
 s.constructUpgrade='IA Tática';
 assert.deepEqual([strike().attack,strike().bonus],[4,3]);
});
