import assert from 'node:assert/strict';
import test from 'node:test';
import { attackOptions, beginCombatRound, beginCombatTurn, combatValues, receiveDamage, rollAttack, rollAttribute, useAlmost } from '../app/combat.mjs';
import { obtainGadget, startSheetEdition, useCombatAbility, useGadget } from '../app/combat-abilities.mjs';
import { checkCrisis, normalizeCrisisEdition, resetCrisisEdition } from '../app/crisis.mjs';
import { normalizeEditorScene, resolveEditorScene, reviseEditorScene } from '../app/editor-scenes.mjs';
import { calculate, newSheet, normalizeSheet, sheetIssues } from '../app/entropy.mjs';
import { finishScene, recoverDetermination } from '../app/play.mjs';
import { createBackup, parseBackup } from '../app/storage.mjs';

const rng = (...faces) => ({ getRandomValues(buffer) {
  assert.ok(faces.length > 0, 'A operação pediu uma rolagem adicional');
  buffer[0] = faces.shift() - 1;
} });
const hit = (overrides = {}) => ({
  id: 'unarmed', actions: 1, target: 15, modifier: 0, edge: 0, reroll: false, powerful: false, ...overrides,
});

test('Velocista C combina concessões e calcula o orçamento, a Agilidade e os ataques', () => {
  const sheet = newSheet({
    name: 'Velocista de Teste', conductCode: 'Proteção', tier: 'C', origin: 'velocista', archetype: 'campeao-do-amanha',
    skills: ['Heroísmo Clássico', 'Verdade e Justiça'], freePower: 'eletrocinese', determinationPax: 1,
    attrs: { Agilidade: 9, Potência: 3, Precisão: 3, Resistência: 3 },
    powers: [{ key: 'forca-de-aceleracao', grade: 3 }, { key: 'eletrocinese', grade: 1, damageAttribute: 'Potência' }],
    traits: [{ key: 'apetrechos-de-bolso' }],
  });
  const stats = combatValues(sheet);
  assert.deepEqual(sheetIssues(sheet, stats), []);
  assert.equal(stats.spent, 60);
  assert.equal(stats.attrs.Agilidade, 18);
  assert.equal(stats.initiative, 28);
  assert.equal(stats.maxDeterm, 19);
  assert.equal(stats.defense + stats.attrs.Agilidade, 36);
  const options = attackOptions(sheet, stats);
  assert.equal(options.find((attack) => attack.id === 'tornado').fixedDamage, 9);
  assert.equal(rollAttack(sheet, stats, hit({ id: 'arc-espirito', target: 18 }), rng(20, 2, 3)).total, 22);
  assert.match(sheet.scene.log[0], /Dano 8 Elemental.*Atordoado por 1 Rodada/);
  assert.equal(sheet.scene.current, 18);
});

test('o terceiro ataque inclui as Ações de recuperação e dobra apenas dados na Página Dupla', () => {
  const sheet = newSheet({ tier: 'C', attrs: { Potência: 3, Precisão: 3 }, scene: { current: 5 } });
  assert.ok(recoverDetermination(sheet, calculate(sheet), 2, 4));
  assert.equal(rollAttack(sheet, combatValues(sheet), hit(), rng(20, 2, 3)).outcome, 'Página Dupla');
  assert.equal(sheet.scene.actions, 0);
  assert.match(sheet.scene.log[0], /20 − 5 = 15.*Dano 8/);
  beginCombatTurn(sheet);
  assert.equal(sheet.scene.attackCount, 0);
  assert.equal(rollAttack(sheet, combatValues(sheet), hit({ actions: 3, target: 25 }), rng(2)).outcome, 'Sucesso');
  assert.match(sheet.scene.log[0], /Dano 5/);
});

test('Reação fica bloqueada até Nova Rodada e Faz Cócegas continua limitado à Cena', () => {
  const sheet = newSheet({ powers: [{ key: 'invulnerabilidade' }] });
  assert.equal(useCombatAbility(sheet, combatValues(sheet), 'tickles'), true);
  assert.equal(sheet.scene.current, 11);
  assert.equal(sheet.scene.actions, 2);
  beginCombatTurn(sheet);
  assert.equal(useCombatAbility(sheet, combatValues(sheet), 'dodge'), false);
  beginCombatRound(sheet);
  assert.equal(useCombatAbility(sheet, combatValues(sheet), 'tickles'), false);
  assert.equal(useCombatAbility(sheet, combatValues(sheet), 'dodge'), true);
  finishScene(sheet);
  assert.equal(useCombatAbility(sheet, combatValues(sheet), 'tickles'), true);
});

test('Gigantificação, dano e Imortal preservam os estados durante a batalha', () => {
  const sheet = newSheet({ tier: 'C', traits: [{ key: 'imortal' }], powers: [{ key: 'forma-gigante', grade: 3 }] });
  assert.ok(useCombatAbility(sheet, combatValues(sheet), 'giant'));
  assert.equal(combatValues(sheet).attrs.Resistência, 6);
  assert.equal(combatValues(sheet).rd, 3);
  assert.equal(sheet.scene.current, 13);
  beginCombatTurn(sheet);
  assert.equal(sheet.scene.current, 12);
  assert.ok(receiveDamage(sheet, combatValues(sheet), { raw: 16, rd: 3, isAttack: true }));
  assert.equal(sheet.scene.current, 0);
  assert.deepEqual(sheet.scene.conditions, ['Cansado']);
  assert.ok(receiveDamage(sheet, combatValues(sheet), { raw: 8, rd: 0, isAttack: true, critical: true }));
  assert.ok(sheet.scene.immortalOffered);
  sheet.scene.immortalPending = true;
  beginCombatRound(sheet);
  assert.deepEqual(sheet.scene.conditions, ['Cansado', 'Ferido']);
  assert.equal(sheet.scene.current, 1);
  assert.equal(sheet.scene.immortalUsed, true);
  assert.equal(combatValues(sheet).rd, 0);
});

test('Apetrechos de Bolso cobram DET por aquisição e Ação e uso por efeito', () => {
  const sheet = newSheet({ traits: [{ key: 'apetrechos-de-bolso' }] });
  assert.ok(obtainGadget(sheet, combatValues(sheet), 'arpeu'));
  assert.equal(sheet.scene.current, 11);
  assert.equal(sheet.scene.actions, 3);
  assert.equal(obtainGadget(sheet, combatValues(sheet), 'respirador'), false);
  assert.ok(useGadget(sheet, combatValues(sheet), 'pocket:arpeu'));
  assert.equal(sheet.scene.actions, 2);
  assert.equal(sheet.scene.uses['pocket:arpeu'], 2);
  const [copy] = parseBackup(createBackup([sheet]));
  assert.deepEqual(copy.scene, sheet.scene);
  startSheetEdition(copy);
  assert.deepEqual(copy.scene.uses, {});
  assert.equal(copy.scene.pocket[0], 'arpeu');
});

test('Testes comuns oferecem Quase! e Testes Opostos se resolvem pelo total', () => {
  const sheet = newSheet({ scene: { conditions: ['Cansado', 'Ferido'] } });
  const options = { attribute: 'Mente', target: 15, modifier: 0, edge: 0 };
  assert.equal(rollAttribute(sheet, combatValues(sheet), options, rng(19, 12)).outcome, 'Fracasso');
  assert.equal(sheet.scene.lastTest, 3);
  assert.ok(useAlmost(sheet, combatValues(sheet)));
  assert.equal(sheet.scene.current, 9);
  assert.equal(rollAttribute(sheet, combatValues(sheet), { ...options, opposed: true }, rng(15, 18)).outcome, 'Empate · repita o Teste');
  assert.equal(sheet.scene.lastTest, 0);
});

test('Heroísmo Clássico isenta a primeira Ação de Resgate e o modo aplica a sobretaxa do Anti-Herói', () => {
  const hero = newSheet({ origin: 'velocista', skills: ['Heroísmo Clássico'], scene: { mode: 'resgate' } });
  assert.ok(useCombatAbility(hero, combatValues(hero), 'speed-rescue'));
  assert.equal(combatValues(hero).currentDeterm, 12);
  assert.equal(hero.scene.actions, 2);
  assert.ok(useCombatAbility(hero, combatValues(hero), 'rapid-mind'));
  assert.equal(combatValues(hero).currentDeterm, 11);
  const antihero = newSheet({ archetype: 'anti-heroi', powers: [{ key: 'forma-gigante' }], scene: { mode: 'resgate' } });
  assert.ok(useCombatAbility(antihero, combatValues(antihero), 'giant'));
  assert.equal(combatValues(antihero).currentDeterm, 8);
  const roll = rollAttribute(antihero, combatValues(antihero), {
    attribute: 'Potência', target: 15, modifier: 0, edge: 0, actions: 2,
  }, rng(4, 13));
  assert.equal(roll.outcome, 'Sucesso');
  assert.equal(antihero.scene.actions, 0);
});

test('uma checagem incorpora o gasto das fichas sem duplicá-lo', () => {
  const pending = normalizeCrisisEdition({ pending: 2 });
  const checked = checkCrisis(pending, 1, rng(6));
  assert.equal(checked.total, 3);
  assert.equal(checked.pending, 0);
  assert.equal(checkCrisis(checked, 0), checked);
});

test('Relógio, Desastre e Impacto seguem os resultados finais de uma Catástrofe', () => {
  const scene = normalizeEditorScene({ title: 'Apagão', catastrophe: true, size: 6, target: 15, disaster: 4, impact: 2 });
  const near = resolveEditorScene(scene, 'dupla');
  assert.equal(near.disaster, 1);
  assert.equal(resolveEditorScene(near, 'sucesso').result, 'contida');
  const first = resolveEditorScene(scene, 'corte');
  const second = resolveEditorScene(first, 'corte');
  const complete = resolveEditorScene(second, 'corte');
  assert.equal(complete.result, 'consequencia');
  assert.equal(complete.integrity, 8);
  assert.equal(resolveEditorScene(complete, 'corte'), complete);
});

test('apagar a exibição de uma checagem preserva a Crise e reiniciar a Edição limpa o estado', () => {
  const old = { edition: 1, total: 1, d6: 5, rolls: [] };
  const latest = { edition: 2, total: 6, d6: 3, rolls: [2] };
  const legacy = normalizeCrisisEdition({ edition: 2, log: [latest, old] });
  const cleared = normalizeCrisisEdition({ ...legacy, log: [old] });
  assert.equal(cleared.total, 6);
  assert.equal(cleared.locked, true);
  assert.deepEqual(resetCrisisEdition(cleared), { edition: 2, total: 0, locked: false, pending: 0, log: [old] });
});

test('corrigir uma Catástrofe reabre o Relógio e permite editar o dano sem aplicar Impacto outra vez', () => {
  const finished = normalizeEditorScene({ id: 'apagao', title: 'Apagão', catastrophe: true, size: 4,
    clock: 4, disaster: 4, impact: 2, integrity: 8, result: 'consequencia' });
  const revised = reviseEditorScene(finished, { title: 'Pane', integrity: 9, clock: 2, result: '', consequence: '' });
  assert.equal(revised.id, finished.id);
  assert.equal(revised.title, 'Pane');
  assert.equal(revised.integrity, 9);
  assert.equal(revised.clock, 2);
  assert.equal(revised.result, '');
  assert.equal(resolveEditorScene(revised, 'corte').integrity, 7);
});

test('Concessões e descontos de Perene, Homo Magi e Intelecto Brilhante entram no orçamento', () => {
  const sheet = newSheet({
    tier: 'C', origin: 'homo-magi', magicTradition: 'feiticaria', attrs: { Mente: 9 }, pereneKnowledge: 'sobrevivencia',
    powers: [{ key: 'feiticaria', grade: 2 }, { key: 'artes-ocultas', grade: 1 }],
    traits: [{ key: 'perene' }, { key: 'intelecto-brilhante' }],
    knowledge: [{ key: 'sobrevivencia' }, { key: 'pilotagem' }, { key: 'ocultismo' }],
  });
  const stats = calculate(sheet);
  assert.equal(stats.costs.powers, 16);
  assert.equal(stats.costs.knowledge, 2);
  assert.equal(stats.attrs.Mente, 12);
  assert.ok(stats.gifts.knowledge.has('sobrevivencia'));
  assert.equal(normalizeSheet({}).scene.reacted, false);
});

import {attackText,defenseValues} from '../app/combat.mjs';
import {printableSheet} from '../app/sheet-view.mjs';

test('Ataques da ficha e da mesa usam a mesma notação, inclusive armas e ataques personalizados',()=>{
  const s=newSheet({tier:'C',equipment:[{key:'arma-a-distancia',name:'Arco',material:'promecio'}],
    attacks:[{name:'Eco',damage:'2d6-3',attack:-4,reach:'Próximo',damageType:'Físico',note:'Só no escuro'}]});
  const list=attackOptions(s,combatValues(s));
  const pdf=printableSheet(s);
  for(const attack of list) assert.ok(pdf.includes(attackText(attack)));
  assert.match(pdf,/Ataque 1d20 − 2 · Dano 2d6 − 3/);
  assert.match(pdf,/Ignora 2 de RD/);
  assert.match(pdf,/Só no escuro/);
});

test('Impacto Sônico paga duas Ações sem Vantagem automática e Barreira Sônica usa o Bloqueio',()=>{
  const s=newSheet({tier:'C',attrs:{Resistência:3,Espírito:6},powers:[{key:'ataque-supersonico',grade:2,damageAttribute:'Espírito'}]});
  const stats=combatValues(s);
  assert.equal(defenseValues(s,stats).sonic,24);
  assert.match(printableSheet(s),/Barreira Sônica.*Defesa 24/);
  assert.equal(rollAttack(s,stats,hit({id:'sonic'})),false);
  assert.ok(rollAttack(s,stats,hit({id:'sonic',actions:2}),rng(14,3)));
  assert.equal(s.scene.actions,1);
  assert.match(s.scene.log[0],/Dano 9/);
  assert.ok(useCombatAbility(s,combatValues(s),'sonic'));
  assert.match(s.scene.log[0],/Distância · 24/);
  assert.equal(s.scene.current,stats.currentDeterm-3);
});

test('Ataques específicos dependem do Grau, da forma e da Fonte de Poder',()=>{
  const s=newSheet({origin:'mitico',tier:'A',powers:[{key:'voo',grade:3},{key:'superforca',grade:5},
    {key:'forma-gigante',grade:4},{key:'pirocinese',grade:1,damageAttribute:'Espírito'}]});
  const ids=()=>attackOptions(s,combatValues(s)).map(a=>a.id);
  assert.deepEqual(ids(),['unarmed','fire','super-punch','dive']);
  s.scene.giant=true;
  assert.ok(ids().includes('hurl'));
  s.powers[0].grade=2;
  assert.ok(!ids().includes('dive'));
  s.scene.environment.lost=true;
  assert.deepEqual(ids(),['unarmed']);
});

test('Atirador Nato respeita Precisão e o Kevlar só reforça a proteção contra projéteis',()=>{
  const s=newSheet({tier:'C',attrs:{Precisão:3},traits:[{key:'atirador-nato'}],
    equipment:[{key:'arma-a-distancia',name:'Arco'},{key:'traje-reforcado-com-kevlar',equipped:true}]});
  const stats=combatValues(s);
  const [base,extra]=attackOptions(s,stats).slice(1);
  assert.equal(extra.bonus,base.bonus+3);
  assert.ok(rollAttack(s,stats,hit({id:extra.id,target:14}),rng(10,3)));
  assert.equal(s.scene.current,stats.currentDeterm-1);
  assert.ok(receiveDamage(s,combatValues(s),{raw:5,rd:'projectile',isAttack:true}));
  assert.equal(s.scene.current,stats.currentDeterm-1-(5-stats.rd-2));
});

import {attackQuote} from '../app/combat.mjs';
import {combatAbilities} from '../app/combat-abilities.mjs';
test('O custo mostrado acompanha o Resgate e o uso da primeira Ação',()=>{
  const s=newSheet({skills:['Heroísmo Clássico'],scene:{mode:'resgate'},powers:[{key:'pirocinese',damageAttribute:'Espírito'}]});
  const stats=combatValues(s);
  const shot=attackOptions(s,stats).find(a=>a.id==='fire');
  assert.equal(attackQuote(s,stats,shot,{actions:1}).costDet,0);
  assert.ok(rollAttack(s,stats,hit({id:'fire'}),rng(2)));
  assert.equal(attackQuote(s,stats,shot,{actions:1}).costDet,2);
  assert.equal(attackQuote(s,stats,shot,{actions:1}).penalty,5);
});
test('A explicação da Reação acompanha o motivo do bloqueio',()=>{
  const s=newSheet();
  const why=()=>combatAbilities(s,combatValues(s)).find(a=>a.id==='block').reason;
  s.scene.actions=0;
  assert.match(why(),/Ações insuficientes/);
  s.scene.reacted=true;
  assert.match(why(),/já reagiu/);
  beginCombatRound(s);
  assert.match(why(),/Ações insuficientes/);
  beginCombatTurn(s);
  assert.equal(why(),'');
});
