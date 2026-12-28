import assert from 'node:assert/strict';
import test from 'node:test';
import { attackOptions, attackQuote, combatValues, rollAttack, rollAttribute, rollDamage, testQuote } from '../app/combat.mjs';
import { newSheet, normalizeSheet } from '../app/entropy.mjs';
import { edgeSource, settleEdges } from '../app/roll-edges.mjs';
import { consultResult } from '../app/table-consult.mjs';

const rng=(...faces)=>({getRandomValues(values){
  assert.ok(faces.length,'O motor pediu um dado a mais');
  values[0]=faces.shift()-1;
}});
const attack={id:'unarmed',actions:1,target:15,modifier:0};
const check={attribute:'Mente',target:15,modifier:0};

test('Fontes independentes se cancelam em pares e a primeira fonte restante muda os dados',()=>{
  const advantages=['Treinamento','Apoio','Ferramenta'].map(name=>edgeSource(name));
  const disadvantages=['Ferido','Exausto','Cego','Fumaça'].map(name=>edgeSource(name,-1));
  const both=settleEdges([...advantages,edgeSource('treinamento'),disadvantages[0]]);
  assert.equal(both.net,2);
  assert.equal(both.canceled,1);
  assert.equal(both.adjustment,2);
  assert.equal(both.dice,2);
  assert.equal(both.excluded[0].reason,'Fonte já contada');
  const worse=settleEdges([advantages[0],...disadvantages]);
  assert.equal(worse.adjustment,-4);
  assert.equal(worse.dice,2);
  const tied=settleEdges([...advantages,...disadvantages.slice(0,3)]);
  assert.equal(tied.dice,1);
  assert.equal(tied.adjustment,0);
});

test('Olfato do Duke, Lupa e condições mostram as fontes antes de rolar e usam o mesmo cálculo no resultado',()=>{
  const duke=newSheet({name:'Duke',tier:'C',origin:'meta-animal',knowledge:[{key:'investigacao'}],
    powers:[{key:'hiperosmia',grade:2},{key:'olfato-especial',choices:[{key:'olfato-especial:faro-rastreador'}]}],
    scene:{conditions:['Ferido'],statuses:['Cego','Abalado']}});
  const args={...check,context:'track',sense:'olfato-especial',visual:true,sources:[edgeSource('Investigação')]};
  const quote=testQuote(duke,combatValues(duke),args);
  assert.deepEqual(quote.edges.advantages.map(item=>item.label),['Lupa na Mão (Investigação)','Sobrevivência Selvagem','Rastreador Supremo','Faro Rastreador']);
  assert.deepEqual(quote.edges.disadvantages.map(item=>item.label),['Ferido','Abalado']);
  assert.deepEqual(quote.edges.excluded.map(item=>item.reason),['Visão Olfativa','Fonte já contada']);
  const rolled=rollAttribute(duke,combatValues(duke),args,rng(8,13));
  assert.equal(rolled.total,17);
  assert.deepEqual(rolled.edges,quote.edges);
  assert.match(duke.scene.log[0],/2 pares cancelados/);
});

test('Alcance, Ataque Concentrado e Dano são calculados separadamente, inclusive no 20 fixo',()=>{
  const hero=newSheet({equipment:[{key:'arma-a-distancia',name:'Pistola'}],scene:{statuses:['Caído']}});
  const stats=combatValues(hero);
  const gear=attackOptions(hero,stats).find(item=>item.ranged);
  const quote=attackQuote(hero,stats,gear,{actions:2,range:'Afastado',damageSources:[edgeSource('Ponto fraco')]});
  assert.deepEqual(quote.edges.disadvantages.map(item=>item.label),['Caído','Alcance do ataque à distância']);
  assert.equal(quote.edges.net,-1);
  assert.equal(quote.damageEdges.net,1);
  const rolled=rollAttack(hero,stats,{...attack,actions:3,id:gear.id,range:'Afastado',target:20},rng(2));
  assert.ok(rolled.edges.fixed);
  assert.equal(rolled.edges.dice,0);
  assert.equal(rolled.edges.adjustment,-2);
  assert.equal(rolled.total,20);
  assert.equal(rolled.outcome,'Sucesso');
});

test('Vantagem de uso único em Dano persiste em um erro e expira após uma rolagem de Dano',()=>{
  const hero=normalizeSheet(newSheet({scene:{effects:[{
    id:'sombra',name:'Ponto fraco revelado',edgeKind:'damage',edgeDirection:1,once:true,
  }]}}));
  assert.equal(rollAttack(hero,combatValues(hero),{...attack,target:20},rng(5)).damage,undefined);
  assert.equal(hero.scene.effects.length,1);
  const result=rollAttack(hero,combatValues(hero),{...attack,target:9},rng(19,2,6));
  assert.equal(result.damage.total,6);
  assert.equal(hero.scene.effects.length,0);
});

test('O método escolhido para vários dados de Dano aplica a penalidade extra uma vez',()=>{
  const edges=settleEdges([edgeSource('Proteção',-1),edgeSource('Ritual',-1)]);
  const die=rollDamage({count:2,sides:6,modifier:1,edges},rng(6,1,2,5));
  const pool=rollDamage({count:2,sides:6,modifier:1,edges,mode:'pool'},rng(6,1,2,5));
  assert.equal(die.total,2);
  assert.equal(pool.total,6);
  assert.equal(die.modifier,-1);
});

test('Consulta sem ficha usa a mesma conta e mostra as fontes ao Editor',()=>{
  const report=consultResult(new URLSearchParams({
    type:'edges',edgeDie:'d20','consult-advantage':'Lupa na Mão\nFaro Rastreador\nEquipe',
    'consult-disadvantage':'Ferido',
  }));
  assert.match(report,/2d20 e fique com o maior e some \+2/);
  assert.match(report,/3 Vantagens · 1 Desvantagem · 1 par cancelado/);
});
