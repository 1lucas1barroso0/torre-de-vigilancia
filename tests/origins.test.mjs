import test from 'node:test';
import assert from 'node:assert/strict';
import {newSheet,normalizeSheet,calculate,sheetIssues} from '../app/entropy.mjs';
import {origins,tierOrder,tierNumber} from '../app/entropy-data.mjs';
import {combatValues as live,attackOptions,beginCombatRound,receiveDamage,rollAttribute,cloneTest,cloneResolve,recordAction} from '../app/combat.mjs';
import {originPanel} from '../app/origin-view.mjs';
import {changeEnvironment as toggle} from '../app/origin-play.mjs';
import {applyInterlude,finishScene} from '../app/play.mjs';
import {printableSheet} from '../app/sheet-view.mjs';
import {guidedActions} from '../app/combat-view.mjs';
const hero=(origin,...keys)=>newSheet({origin,tier:'C',powers:keys.map(key=>({key,grade:2}))});
const rng=n=>({getRandomValues(a){a[0]=n-1;return a;}});
const roll=(s,n)=>rollAttribute(s,live(s),{attribute:'Mente',edge:0,target:12,modifier:0},rng(n));

test('Todas as Origens nos cinco Tiers preservam custos, regras impressas e estado de Cena',()=>{
  for(const {id,limit,detail} of origins) for(const tier of tierOrder){
    const s=newSheet({origin:id,tier});
    const print=printableSheet(s);
    for(const text of [limit,detail].filter(Boolean)) assert.ok(print.includes(text),id);
    assert.deepEqual(normalizeSheet(s).scene,s.scene);
    assert.equal(live(s).spent,calculate(s).spent);
    originPanel(s);
  }
});

test('Mítico desconectado perde ataques, passivas e ações de Poder até recuperar a Fonte',()=>{
  const s=hero('mitico','feiticaria','superforca','invulnerabilidade');
  const a=live(s);
  toggle(s,'lost');
  const b=live(s);
  assert.equal(b.powerRows.length,0);
  assert.equal(b.attrs.Potência,a.attrs.Potência-4);
  assert.equal(b.rd,a.rd-2);
  assert.ok(!attackOptions(s,b).some(x=>x.id==='mystic'));
  assert.equal(guidedActions(s,b).length,0);
  assert.equal(recordAction(s,b,{label:'Magia',power:true,actions:1,det:0}),false);
  assert.equal(b.spent,a.spent);
  assert.match(printableSheet(s),/Feitiçaria · Grau 2 · suspenso/);
  toggle(s,'lost');
  assert.deepEqual(live(s).powerRows,a.powerRows);
});

test('Kryptoniano separa perda solar, kryptonita, treinamento e Sangue de Krypton',()=>{
  const s=hero('kryptoniano','superforca','artes-marciais');
  toggle(s,'dark');finishScene(s);
  assert.equal(live(s).powerGrade('superforca'),1);
  toggle(s,'green');
  assert.equal(live(s).attrs.Potência,tierNumber(s.tier));
  assert.equal(live(s).powerGrade('artes-marciais'),2);
  receiveDamage(s,live(s),{raw:15,isAttack:true});
  assert.deepEqual(s.scene.conditions,['Cansado']);
  toggle(s,'green');toggle(s,'red');toggle(s,'restore');
  assert.equal(live(s).powerGrade('superforca'),0);
  toggle(s,'red');
  assert.equal(live(s).powerGrade('superforca'),2);
});

test('Amazona usa o maior Tier e Atlante recebe velocidade e bônus do tridente',()=>{
  const a=hero('amazona');
  toggle(a,'sister','A');
  assert.equal(live(a).maxDeterm,calculate(a).maxDeterm+tierNumber('A'));
  const s=newSheet({origin:'atlante',tier:'C',equipment:[{key:'arma-marcial',answers:{model:'Tridente'}}]});
  toggle(s,'submerged');
  assert.equal(live(s).powerGrade('velocidade-sobre-humana'),1);
  assert.equal(attackOptions(s,live(s))[1].attack,live(s).attack+2);
  toggle(s,'submerged');
  assert.equal(live(s).powerGrade('velocidade-sobre-humana'),0);
});

test('Asas, Empatia Volátil e Privação Ultravioleta respeitam duração e recuperação',()=>{
  const a=hero('thanagariano');toggle(a,'broken');
  assert.equal(live(a).powerGrade('voo'),0);
  assert.equal(live(a).powerGrade('armas-brancas'),1);
  const s=hero('tamaraneano','voo','disparo-energetico');
  toggle(s,'emotion');assert.equal(roll(s,10).dice.length,2);
  assert.equal(toggle(s,'emotion'),false);
  toggle(s,'deprived');beginCombatRound(s);beginCombatRound(s);
  assert.equal(live(s).powerGrade('voo'),2);
  beginCombatRound(s);toggle(s,'deprived');
  assert.equal(live(s).powerGrade('voo'),0);
  applyInterlude(s,live(s),'completo');
  assert.equal(live(s).powerGrade('disparo-energetico'),0);
  applyInterlude(s,live(s),'completo',true);
  assert.equal(live(s).powerGrade('voo'),2);
});

test('Clone resolve Corte, Dano sem RD ou Condição com Superpoder temporário',()=>{
  const s=hero('clone','invulnerabilidade');
  assert.ok(!sheetIssues(s).some(x=>x.includes('Limitação pessoal')));
  for(const key of ['','superforca']){
    roll(s,1);
    assert.equal(s.scene.environment.tests,1);
    cloneTest(s,live(s),30,rng(3));
    const before=live(s).currentDeterm;
    const loss=s.scene.environment.damage;
    assert.ok(loss>0);
    cloneResolve(s,live(s),key,1);
    assert.equal(live(s).currentDeterm,before-(key?0:loss));
  }
  assert.equal(live(s).powerGrade('superforca'),1);
  finishScene(s);
  assert.equal(live(s).powerGrade('superforca'),0);
});

test('Vulnerabilidade por fogo ou frio e imunidade ambiental com exceção de Rádion',()=>{
  for(const origin of ['marciano','velocista']){
    const s=hero(origin);
    receiveDamage(s,live(s),{trigger:true,raw:2,isAttack:true});
    assert.ok(s.scene.statuses.includes('Vulnerável'));
  }
  const s=hero('novo-deus');
  receiveDamage(s,live(s),{raw:4,immune:true});
  assert.equal(s.scene.current,null);
  receiveDamage(s,live(s),{raw:4,rd:20,trigger:true,immune:true});
  assert.deepEqual(s.scene.conditions,['Cansado']);
});

test('Superpoderes de duas falhas distintas do Clone coexistem, conservam escolhas e expiram juntos',()=>{
  const s=hero('clone');
  for(const key of ['superforca','disparo-energetico']){
    s.scene.environment.damage=2;
    assert.ok(cloneResolve(s,live(s),key,1));
  }
  s.scene.environment.temporary[1].damageAttribute='Potência';
  const restored=normalizeSheet(JSON.parse(JSON.stringify(s)));
  assert.equal(live(restored).attrs.Potência,2);
  assert.ok(attackOptions(restored,live(restored)).some(a=>a.id==='beam-scene-disparo-energetico'));
  assert.equal(live(restored).spent,0);
  finishScene(restored);
  assert.equal(live(restored).powerRows.length,0);
});

test('Retirar a Fonte não remove o Conhecimento de Herança Sobrenatural',()=>{
  const s=hero('mitico','elmo-do-destino');
  toggle(s,'lost');
  assert.ok(live(s).gifts.knowledge.has('ocultismo'));
  assert.equal(live(s).powerGrade('elmo-do-destino'),0);
});

test('Aptidão Mágica, IA Tática, Ascensão Divina e limites de compra',()=>{
  const magi=newSheet({origin:'homo-magi',magicTradition:'feiticaria',powers:[{key:'feiticaria'}]});
  assert.equal(calculate(magi).costs.powers,calculate({...magi,magicTradition:''}).costs.powers-1);
  const ai=newSheet({origin:'construto',tier:'C',constructUpgrade:'IA Tática'});
  const args={attribute:'Mente',target:10,modifier:0,edge:0};
  assert.equal(rollAttribute(ai,live(ai),{...args,tactical:5}),false);
  assert.equal(rollAttribute(ai,live(ai),{...args,tactical:4},rng(10)).modifier,4);
  const god=newSheet({origin:'novo-deus',tier:'A',exclusivePower:'telepatia',powers:[{key:'telepatia'}]});
  assert.equal(calculate(god).costs.powers*2,calculate({...god,tier:'B'}).costs.powers);
  const meta=newSheet({origin:'metahumano',tier:'C',powers:[{key:'voo',grade:3},{key:'superforca',grade:3}]});
  assert.ok(calculate(meta).errors.some(e=>e.includes('apenas um Poder')));
  for(const origin of ['humano','velocista']) assert.ok(calculate(hero(origin,'superforca')).errors.some(e=>e.includes('fora do kit')));
});
