import test from 'node:test';
import assert from 'node:assert/strict';
import {removeLinkedPurchase,catalogPlan,calculate,newSheet,normalizeSheet,sheetReview} from '../app/entropy.mjs';
import {libraryRows,sheetView,printableSheet} from '../app/sheet-view.mjs';
import {attackOptions,combatValues,receiveDamage,rollAttribute} from '../app/combat.mjs';
import {useCombatAbility} from '../app/combat-abilities.mjs';
import {limitationExamples,personalLimit} from '../app/rule-options.mjs';

test('Limitações pedem só as escolhas restantes e levam o efeito à impressão',()=>{
  for(const e of limitationExamples){
    const s=newSheet({limitName:e.name,limitType:e.types[0]});
    assert.equal(s.limitType,e.types[0]);
    assert.ok(printableSheet(s).includes(personalLimit(s).effect));
    assert.equal(sheetReview(s).some(i=>i.field==='limitNote'),!!personalLimit(s).question);
  }
  const s=newSheet({origin:'mitico',limitName:'Magia'});
  assert.doesNotMatch(sheetView(s,'identity'),/data-field="limit(Type|Note)"/);
  assert.equal(s.limitType,'Vulnerabilidade');
  assert.equal(newSheet({limitName:'Fobia',limitType:'Anulação'}).limitType,'Fraqueza');
});

test('Arma Icônica acompanha a arma renomeada e não passa a uma homônima',()=>{
  const weapon={id:'primeira',key:'arma-marcial',answers:{model:'Espada'}};
  let s=newSheet({equipment:[weapon],traits:[{key:'arma-iconica'}]});
  assert.equal(s.equipment[0].weaponType,'Cortante');
  s.equipment[0].answers.model='Tridente';
  s.equipment.push({...weapon,id:'segunda',answers:{model:'Tridente'}});
  s=normalizeSheet(s);
  assert.equal(s.traits[0].answers.subject,'Tridente');
  const [,a,b]=attackOptions(s,combatValues(s));
  assert.equal(a.attack-b.attack,2);
  assert.equal(a.bonus-b.bonus,2);
  s.equipment.shift();
  assert.equal(normalizeSheet(s).traits[0].answers.subject,'');
});

test('RD automática só soma Aguentar o Tranco contra ataque',()=>{
  const s=newSheet({bonus:{rd:2},powers:[{key:'resistencia-aprimorada',grade:2}]});
  s.scene.brace=true;
  const stats=combatValues(s);
  receiveDamage(s,stats,{raw:6,isAttack:false});
  assert.equal(s.scene.current,stats.currentDeterm-6+stats.rd);
  receiveDamage(s,combatValues(s),{raw:6,isAttack:true});
  assert.equal(s.scene.current,stats.currentDeterm-12+2*stats.rd+2);
});

test('Olfato previamente ativado não cobra duas vezes',()=>{
  const s=newSheet({powers:[{key:'olfato-especial'}]});
  const initial=combatValues(s).currentDeterm;
  assert.ok(useCombatAbility(s,combatValues(s),'scent'));
  for(const n of [1,2]){
    rollAttribute(s,combatValues(s),{attribute:'Mente',sense:'olfato-especial',target:15,edge:0,modifier:0});
    assert.equal(s.scene.current,initial-n);
  }
});


test('O catálogo inclui um pré-requisito pago uma única vez e antecipa o total',()=>{
  for(const [type,key,total] of [['powers','elmo-do-destino',18],['traits','motorista-fantastico',8],['traits','atirador-nato',16]]){
    const s=newSheet({tier:'C',origin:'metahumano'});
    const plan=catalogPlan(s,type,key);
    assert.ok(libraryRows(type,'',s).includes('Total inicial '+total+' PAX'));
    s[plan.list].push(plan.row);
    s[type].push({key});
    const saved=normalizeSheet(s);
    assert.equal(calculate(saved).spent,total);
    assert.ok(!catalogPlan(saved,type,key).row);
    if(type==='powers'){
      assert.ok(catalogPlan(saved,type,'totem-tantu').reason);
      assert.match(sheetView(saved,'resources'),/Vinculado a <b>Elmo do Destino/);
    }
  }
});

test('Benefícios retirados ficam fora do orçamento e retornam com as escolhas anteriores',()=>{
  let s=newSheet({origin:'metahumano',traits:[{key:'metalutador',answers:{training:'Artes Marciais'}}],
    powers:[{id:'origin-artes-marciais',key:'artes-marciais',choices:[{key:'artes-marciais:pugilista'}]}]});
  s.traits[0].answers.training='Atirador';
  s=normalizeSheet(s);
  assert.equal(calculate(s).costs.powers,0);
  assert.equal(s.powers.length,0);
  assert.match(sheetView(s,'resources'),/powers.origin-atirador.choices.0.key/);
  s.traits[0].answers.training='Artes Marciais';
  s=normalizeSheet(JSON.parse(JSON.stringify(s)));
  assert.equal(s.powers[0].choices[0].key,'artes-marciais:pugilista');
  assert.equal(normalizeSheet(s).powers.length,1);
});

test('Versatilidade e Pilotagem concedidas dispensam a compra',()=>{
  const s=newSheet({origin:'humano',humanTrait:'motorista-fantastico',originKnowledge:'pilotagem'});
  assert.equal(calculate(s).spent,0);
  assert.ok(!catalogPlan(s,'traits','motorista-fantastico').row);
  assert.ok(catalogPlan(s,'traits','metalutador').reason);
  assert.ok(catalogPlan(s,'traits','intelecto-brilhante').reason);
});

test('Remoção preserva pré-requisitos personalizados e desfaz compras automáticas intactas',()=>{
  for(const note of ['','Minha técnica']){
    const s=newSheet({traits:[{key:'atirador-nato',id:'nato'}],powers:[{key:'atirador',addedFor:'nato',note}]});
    removeLinkedPurchase(s,'traits','nato');
    assert.equal(s.powers.length,Number(!!note));
    assert.equal(s.traits.length,0);
  }
});
