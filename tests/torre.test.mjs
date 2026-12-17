import assert from 'node:assert/strict';
import test from 'node:test';
import { hasWorkspaceData, mergeWorkspace } from '../app/address-transfer.mjs';
import { available, compatibleDraft, conceptToSheet, currentConcept, nextRouletteStage, normalizeDraft, settle, stages } from '../app/concept.mjs';
import { checkCrisis, crisisTable, nextCrisisEdition, normalizeCrisisEdition, rollCrisis } from '../app/crisis.mjs';
import { categoryById, dcById, dcEntries, illustrationFor } from '../app/dc-data.mjs';
import { archetypes, equipment, knowledge, originElements, origins, powers, tiers, traits } from '../app/entropy-data.mjs';
import { calculate, equipmentCost, newSheet, quotePower, sheetIssues, sheetReview } from '../app/entropy.mjs';
import { applyInterlude, conditionAt, conditionCount, finishScene, newTurn, recoverChoices, recoverDetermination, setCurrentDetermination } from '../app/play.mjs';
import { randomIndex, weightedChoice } from '../app/randomness.mjs';
import { choiceCount, choicesForPower, limitationExamples, missionTypes, referenceForPower, statuses, uniqueEquipmentPowers } from '../app/rule-options.mjs';
import { printableSheet, sheetView, suggestedSheetStep } from '../app/sheet-view.mjs';
import { createBackup, normalizeWorkspace, parseBackup } from '../app/storage.mjs';
import { dcReferenceView, homeView, randomPool, randomView, roletasView, sourcesView } from '../app/views.mjs';
import { drawWheel, proportions, rotationFor } from '../app/wheel.mjs';
import { masterManualJavaScript } from '../scripts/compile-manual.mjs';
import { catalogPath, dcRule, jluSources, rouletteRule } from '../app/jlu-reference.mjs';
import { manualView } from '../app/manual.mjs';
import { publicRoutes } from '../app/site.mjs';

test('o manual mestre completo mantém os links internos e as referências de busca', async () => {
  const source = await masterManualJavaScript();
  const { masterManual } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  const ids = [...masterManual.html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, target] of masterManual.html.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(ids.includes(decodeURIComponent(target)), 'Link para #' + target);
  }
  assert.ok(masterManual.records.some(({ title, body }) => title === 'Grande Barda' && body.includes('247')));
  assert.ok(masterManual.records.some(({ body }) => body.includes('Gigantificação')));
  assert.ok(masterManual.records.every(({ id }) => ids.includes(id)));
});

test('catálogos, roletas e fichas publicadas levam aos verbetes correspondentes', async () => {
  const source = await masterManualJavaScript();
  const { masterManual } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  const idSet = (html) => new Set([...html.matchAll(/ id="([^" ]+)"/g)].map((match) => match[1]));
  const ids = idSet(manualView([], normalizeCrisisEdition(null)));
  const masterIds = idSet(masterManual.html);
  const destination = (href) => {
    const url = new URL(href, 'https://torre-de-vigilancia.vercel.app');
    const target = decodeURIComponent(url.hash.slice(1));
    assert.ok((url.searchParams.has('leitura') ? masterIds : ids).has(target), href);
  };
  for (const [group, entries] of Object.entries({ origins, archetypes, powers, knowledge, traits, equipment })) {
    for (const { id } of entries) destination(catalogPath(group, id));
  }
  for (const picks of [{}, ...origins.map(({ id }) => ({ origin: id }))]) {
    const draft = normalizeDraft({ expansion: true, picks });
    for (const { id } of stages) {
      for (const option of available(draft, id)) {
        const rule = rouletteRule(id, option);
        if (rule) destination(rule.href);
        else assert.ok(['place', 'team'].includes(id), option.name);
      }
    }
  }
  const linked = new Set();
  for (const item of dcEntries) {
    const rule = dcRule(item, masterManual.profiles);
    if (!rule) continue;
    destination(rule.href);
    linked.add(new URL(rule.href, 'https://torre-de-vigilancia.vercel.app').hash.slice(1));
    assert.ok(rule.pages && Object.hasOwn(jluSources, rule.source), item.name);
  }
  assert.equal(Object.keys(masterManual.profiles).length, 50);
  for (const { id } of Object.values(masterManual.profiles)) assert.ok(linked.has(id), id);
  assert.equal(dcRule(dcById['characters:big-barda'], masterManual.profiles).pages, '247');
  assert.equal(dcRule(dcById['characters:green-arrow-connor-hawke'], masterManual.profiles).pages, '234');
  assert.equal(dcRule(dcById['places:vanguard-bay']).source, 'vanguard');
  const byStage = normalizeDraft({ picks: { origin: 'marciano' } });
  assert.equal(rouletteRule('limit', available(byStage, 'limit')[0]).href, '/manual#ficha-origins-marciano-limitacao');
  assert.equal(dcRule(dcById['places:gotham-city']).href, '/manual#cenario-places-gotham-city');
  assert.equal(rouletteRule('job', available(byStage, 'job').find(({ key }) => key === 'resgate')).href, '/manual#regra-missao-resgate');
});

test('os links do site e do manual ficam na Torre e apontam para registros existentes', async () => {
  const { masterManual } = await import('data:text/javascript;base64,' + Buffer.from(await masterManualJavaScript()).toString('base64'));
  const workspace = normalizeWorkspace({});
  const edition = normalizeCrisisEdition(null);
  const overview = [homeView(workspace), roletasView(normalizeDraft()), sourcesView(), manualView([], edition), manualView([], edition, masterManual)];
  const sample = dcById['characters:big-barda'];
  const state = { category: 'all', result: sample.id, archive: 'recent' };
  const views = [...overview, randomView(workspace, state, false, false, masterManual.profiles),
    dcReferenceView(sample, workspace, masterManual.profiles), sourcesView(sample),
    sheetView(newSheet({ inspiration: [sample.id] }), 'identity')];
  const hrefs = views.flatMap((view) => [...view.matchAll(/<a\b[^>]*\bhref="([^" ]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&')));
  for (const href of hrefs) {
    assert.match(href, /^(?:\/(?!\/)|#)/, href);
    if (href.startsWith('#') || href.startsWith('/assets/')) continue;
    const url = new URL(href, 'https://torre-de-vigilancia.vercel.app');
    assert.ok(publicRoutes.includes(url.pathname), href);
    const id = url.searchParams.get('referencia');
    if (id) assert.ok(Object.hasOwn(dcById, id), href);
    if (!id && url.hash && url.pathname === '/fontes') assert.ok(overview[2].includes(' id="' + decodeURIComponent(url.hash.slice(1)) + '"'), href);
  }
});

test('a Crise acumula pontos elegíveis, bloqueia novas checagens e preserva o histórico', () => {
  const samples = [5, 2, 3, 5, 8];
  const crypto = { getRandomValues(buffer) { buffer[0] = samples.shift(); } };
  let edition = normalizeCrisisEdition(null);
  assert.equal(checkCrisis(edition, 0, crypto), edition);
  edition = checkCrisis(edition, 1, crypto);
  assert.deepEqual(edition.log[0], { edition: 1, total: 1, d6: 6, rolls: [] });
  edition = checkCrisis(edition, 2, crypto);
  assert.deepEqual(edition.log[0], { edition: 1, total: 3, d6: 3, rolls: [4, 6, 9] });
  assert.equal(edition.locked, true);
  assert.equal(checkCrisis(edition, 1, crypto), edition);
  const next = nextCrisisEdition(normalizeCrisisEdition(JSON.parse(JSON.stringify(edition))));
  assert.deepEqual(next, { edition: 2, total: 0, locked: false, pending: 0, log: edition.log });
});

test('Corpo de Aço soma Defesa e RD e Armas Naturais preservam o Ataque base', () => {
  const stats = calculate(newSheet({ tier: 'C', attrs: { Precisão: 3 }, powers: [
    { key: 'invulnerabilidade', grade: 2 },
    { key: 'presas-garras', grade: 1 },
  ] }));
  assert.equal(stats.defense, 20);
  assert.equal(stats.rd, 2);
  assert.equal(stats.attack, 5);
  assert.equal(stats.naturalWeaponBonus, 1);
});

test('a rejeição da cauda evita viés para um tamanho que não divide 2³²', () => {
  const samples = [0xffffffff, 10];
  const cryptoProvider = { getRandomValues(buffer) { buffer[0] = samples.shift(); } };
  assert.equal(randomIndex(3, cryptoProvider), 1);
  assert.equal(samples.length, 0);
});

test('o d20 de crise usa 20 faces e descarta a cauda que introduziria viés', () => {
  assert.equal(crisisTable.length, 20);
  const values = [0xffffffff, 0xfffffff0, 0xffffffef];
  const source = { getRandomValues(buffer) { buffer[0] = values.shift(); } };
  assert.deepEqual(rollCrisis(source), [20]);
  assert.equal(values.length, 0);
  for (let sample = 0; sample < 20; sample++) {
    assert.equal(randomIndex(20, { getRandomValues(buffer) { buffer[0] = sample; } }), sample);
  }
});

test('Múltiplas Crises resolve todos os d20 e conserva resultados repetidos', () => {
  const values = [3, 3, 19, 19, 0];
  const source = { getRandomValues(buffer) { buffer[0] = values.shift(); } };
  assert.deepEqual(rollCrisis(source), [4, 4, 20, 20, 1]);
  assert.equal(values.length, 0);
});

test('a união tem registros únicos e todo recorte recebe as categorias que anuncia', () => {
  assert.equal(new Set(dcEntries.map(({ id }) => id)).size, dcEntries.length);
  for (const entry of dcEntries) {
    assert.ok(Object.hasOwn(categoryById, entry.category));
    assert.equal(new URL(entry.url, 'https://torre-de-vigilancia.vercel.app').protocol, 'https:');
  }
  const current = randomPool('all', 'current');
  assert.ok(current.length > 130);
  assert.ok(current.every((row) => row.current));
  assert.ok(randomPool('all', 'all').length > current.length);
  for (const category of Object.keys(categoryById)) {
    const curated = randomPool(category, 'current');
    assert.ok(curated.length > 0, category);
    assert.ok(curated.every((row) => row.category === category && row.current));
    assert.ok(randomPool(category, 'all').length >= curated.length);
  }
  const editions = randomPool('issues', 'current');
  for (let number = 1; number <= 25; number++) {
    assert.ok(editions.some((row) => row.name === 'Justice League Unlimited #' + number));
  }
});

test('o Tier define os valores-base em uma ficha vazia', () => {
  for (const [tier, data] of Object.entries(tiers)) {
    const values = calculate(newSheet({ tier }));
    assert.deepEqual(
      [values.budget, values.maxDeterm, values.defense, values.attack, values.die, values.initiative],
      [data.pax, data.determ, data.defense, data.attack, data.die, 10],
    );
  }
});

test('orçamento e passivas aplicam compra, kit gratuito e equipamento em uso', () => {
  const sheet = newSheet({
    name: 'Tide', origin: 'atlante', archetype: 'emissario-da-paz', freePower: 'superforca',
    attrs: { Resistência: 3, Precisão: 3 }, determinationPax: 2,
    powers: [{ key: 'superforca', grade: 2 }, { key: 'resistencia-aprimorada', grade: 1 }],
    equipment: [{ key: 'traje-reforcado-com-kevlar', equipped: true }],
  });
  const stats = calculate(sheet);
  assert.equal(stats.spent, 22);
  assert.equal(stats.attrs.Potência, 4);
  assert.equal(stats.attrs.Resistência, 5);
  assert.equal(stats.maxDeterm, 19);
  assert.equal(stats.rd, 2);
  assert.equal(stats.defense, 17);
  assert.equal(stats.attack, 4);
  assert.deepEqual(stats.errors, []);
});

test('detecta limite de Grau, acesso fora da Origem e orçamento excedido', () => {
  const sheet = newSheet({
    origin: 'humano', attrs: { Mente: 9 }, powers: [{ key: 'superforca', grade: 2 }, { key: 'exoesqueleto', grade: 5 }],
  });
  const { errors } = calculate(sheet);
  for (const match of [/Mente/, /fora do kit permitido/, /excede o Grau/, /orçamento/]) {
    assert.ok(errors.some((message) => match.test(message)), match.source);
  }
});

test('um giro isolado preenche somente a roleta e respeita escolhas fixadas', () => {
  const draft = normalizeDraft();
  const first = settle(draft, 'origin', 'humano');
  assert.deepEqual(first.picks, { origin: 'humano' });
  assert.equal(currentConcept(first), null);
  first.locks = ['origin'];
  assert.equal(settle(first, 'origin', 'construto'), null);
  for (const element of available(first, 'power')) {
    const result = settle(first, 'power', element.key);
    assert.equal(result.picks.origin, 'humano');
    assert.ok(compatibleDraft(result));
  }
});

test('a roleta sugere a próxima escolha em aberto sem substituir as já preenchidas', () => {
  const draft = normalizeDraft({ active: 'power', picks: { archetype: 'detetive', power: 'telepatia', place: 'gotham' } });
  assert.equal(nextRouletteStage(draft).id, 'team');
  assert.equal(nextRouletteStage({ ...draft, active: 'limit' }).id, 'origin');
  assert.equal(nextRouletteStage(settle(draft)), undefined);
});

test('a revisão leva às etapas e aos itens que precisam de ajuste', () => {
  const draft = newSheet({ origin: 'marciano', archetype: 'detetive', tier: 'C',
    powers: [{ id: 'absorcao', key: 'absorcao-de-poderes', limited: true }], attacks: [{ id: 'ataque-1', name: 'Investida' }] });
  assert.equal(suggestedSheetStep(newSheet()), 'origin');
  assert.equal(suggestedSheetStep(draft), 'archetype');
  const issues = sheetReview(draft);
  assert.equal(issues.find(({ resource }) => resource === 'absorcao').step, 'powers');
  assert.equal(issues.find(({ resource }) => resource === 'ataque-1').step, 'resources');
  assert.equal(issues.find(({ message }) => message.includes('nome de herói')).step, 'identity');
  assert.match(sheetView(draft, 'review'), /data-id="powers" data-resource="absorcao"/);
  assert.match(sheetView(draft, 'review'), /data-id="resources" data-resource="ataque-1"/);
  const [power] = draft.powers;
  assert.equal(quotePower(draft, { ...power, limited: false }), 14);
  assert.equal(quotePower(draft, power), 12);
  assert.equal(quotePower(newSheet({ origin: 'metahumano' }), power), 6);
});

test('conceitos completos das quinze origens chegam como rascunhos coerentes em todos os tiers', () => {
  const draft = normalizeDraft({ expansion: true, ref: 'places:themyscira' });
  for (const option of available(draft, 'origin')) {
    for (const tier of Object.keys(tiers)) {
      const fixed = { ...draft, tier, picks: { origin: option.key }, locks: ['origin'] };
      const rolled = settle(fixed);
      const idea = currentConcept(rolled);
      const sheet = conceptToSheet(rolled);
      assert.ok(idea?.city?.name);
      assert.equal(sheet.origin, option.key);
      assert.equal(sheet.tier, tier);
      assert.equal(sheet.place, idea.city.name);
      assert.ok(sheet.inspiration.includes(fixed.ref));
      assert.deepEqual(calculate(sheet).errors, []);
    }
  }
});

test('as sete roletas mantêm setores, chances e resultados alinhados com qualquer conjunto de escolhas fixadas', () => {
  const ids = stages.map(({ id }) => id);
  const source = { origin: 'marciano', archetype: 'detetive', power: 'telepatia', place: 'gotham', team: 'liga', job: 'resgate', limit: 'fogo' };
  for (const expansion of [false, true]) {
    for (let mask = 0; mask < 2 ** ids.length; mask++) {
      const locks = ids.filter((_, i) => mask & (1 << i));
      const draft = normalizeDraft({ expansion, picks: source, locks, ref: 'places:gotham-city' });
      const full = settle(draft);
      assert.ok(currentConcept(full));
      for (const id of locks) assert.equal(full.picks[id], source[id]);
      for (const id of ids) {
        const options = available(draft, id);
        const sectors = proportions(options);
        const total = options.reduce((sum, option) => sum + option.weight, 0);
        assert.ok(total > 0, id);
        assert.equal(new Set(options.map(({ key }) => key)).size, options.length, id);
        let ticket = 0;
        for (const [index, sector] of sectors.entries()) {
          assert.ok(Number.isSafeInteger(sector.weight) && sector.weight > 0, sector.name);
          assert.equal(sector.share, sector.weight / total);
          assert.ok(Math.abs(sector.start - 2 * Math.PI * ticket / total) < 1e-12);
          const angle = (rotationFor(options, index) + sector.mid * 180 / Math.PI) % 360;
          assert.ok(Math.min(angle, 360 - angle) < 1e-9);
          for (const draw of [ticket, ticket + sector.weight - 1]) {
            const rng = { getRandomValues(buffer) { buffer[0] = draw; } };
            assert.equal(weightedChoice(options, rng).key, sector.key);
          }
          ticket += sector.weight;
        }
        for (const option of [options[0], options.at(-1)]) {
          const result = settle(draft, id, option.key);
          assert.equal(result.picks[id], option.key);
          for (const locked of locks) assert.equal(result.picks[locked], source[locked]);
          assert.ok(compatibleDraft(result));
        }
      }
    }
  }
});

test('as limitações de Origem têm 100% de chance e uma roleta unitária não desenha divisórias', () => {
  const inherent = { kryptoniano: 'krypt', velocista: 'frio', marciano: 'fogo', 'novo-deus': 'radion', tamaraneano: 'sombra', 'meta-animal': 'estimulo' };
  for (const [origin, key] of Object.entries(inherent)) {
    const draft = normalizeDraft({ picks: { origin } });
    const options = available(draft, 'limit');
    assert.deepEqual(proportions(options).map(({ key, share }) => [key, share]), [[key, 1]]);
    assert.equal(settle(draft, 'limit').picks.limit, key);
    assert.ok(!Object.hasOwn(draft.picks, 'limit'));
  }
  const calls = [];
  const ctx = new Proxy({ measureText: (line) => ({ width: 10 * line.length }) }, {
    get(target, method) {
      return target[method] ?? (() => calls.push(method));
    },
  });
  const canvas = { width: 790, clientWidth: 390, getContext: () => ctx };
  assert.ok(drawWheel(canvas, available(normalizeDraft({ picks: { origin: 'marciano' } }), 'limit')));
  assert.ok(!calls.includes('moveTo'));
  drawWheel(canvas, [{ name: 'Um' }, { name: 'Dois' }]);
  assert.equal(calls.filter((method) => method === 'moveTo').length, 2);
});

test('importar um backup preserva a ficha sem substituir a original', () => {
  const sheet = newSheet({ name: 'Vigília', attrs: { Mente: 6 }, scene: { points: 2, conditions: ['Cansado'] } });
  const [copy] = parseBackup(createBackup([sheet]));
  assert.notEqual(copy.id, sheet.id);
  assert.deepEqual(copy.attrs, sheet.attrs);
  assert.deepEqual(copy.scene, sheet.scene);
  assert.throws(() => parseBackup(createBackup([sheet, sheet])), /duplicados/);
});

test('as roletas levam todas as combinações válidas de Origem, Poder e Tier à ficha', () => {
  const editorOnly = new Set(['treinamento-adicional', 'pedra-filosofal']);
  const reachable = new Set();
  for (const { id: origin } of origins) {
    for (const tier of Object.keys(tiers)) {
      const draft = normalizeDraft({ tier, picks: { origin }, locks: ['origin'] });
      for (const { key: power } of available(draft, 'power')) {
        const rolled = settle({ ...draft, picks: { origin, power }, locks: ['origin', 'power'] });
        const sheet = conceptToSheet(rolled);
        const stats = calculate(sheet);
        reachable.add(power);
        assert.ok(sheet.powers.some((item) => item.key === power), power);
        assert.deepEqual(stats.errors, [], [origin, tier, power].join(' · '));
        if (origin === 'construto' && originElements.includes(power)) {
          assert.equal(sheet.constructElement, power);
          assert.equal(sheet.freePower, power);
          assert.equal(stats.costs.powers, 0);
        }
      }
    }
  }
  assert.deepEqual(new Set(powers.map((power) => power.id)), new Set([...editorOnly, ...reachable]));
  for (const power of editorOnly) {
    assert.ok(!reachable.has(power));
    const draft = normalizeDraft({ picks: { origin: 'humano', power }, locks: ['origin', 'power'] });
    assert.deepEqual(draft.picks, { origin: 'humano' });
    assert.deepEqual(draft.locks, ['origin']);
    assert.ok(currentConcept(settle(draft)));
  }
});

test('todo poder tem referência e Equipamento Único calcula o poder incorporado por Grau', () => {
  for (const { id } of powers) assert.ok(referenceForPower(id).length > 0, id);
  assert.equal(choiceCount('aliado-robotico', 1), 2);
  assert.equal(choiceCount('exoesqueleto', 2), 3);
  for (const id of ['anel-do-lanterna-verde', 'forca-de-aceleracao', 'feiticaria']) {
    assert.ok(!uniqueEquipmentPowers.some((item) => item.id === id));
  }
  const equipment = { key: 'arma-a-distancia', material: 'promecio', expandedReach: true };
  assert.equal(equipmentCost(equipment), 13);
  const sheet = newSheet({
    origin: 'humano', tier: 'C',
    powers: [{ key: 'equipamento-unico', name: 'Escudo', equipmentKind: 'Apetrecho', embeddedPower: 'campo-de-forca', grade: 2, equipped: true }],
    equipment: [equipment],
  });
  assert.equal(calculate(sheet).costs.powers, 10);
  assert.match(printableSheet(sheet), /Promécio/);
  assert.match(printableSheet(sheet), /Alcance Afastado/);
});

test('graduações de Treinamento Marcial não aceitam duas passivas iniciais', () => {
  const passives = choicesForPower('artes-marciais', 1).filter((choice) => choice.passive);
  const sheet = newSheet({ powers: [{ key: 'artes-marciais', grade: 1, choices: passives.slice(0, 2).map(({ id }) => ({ key: id })) }] });
  assert.ok(calculate(sheet).errors.some((message) => message.includes('passiva')));
});

test('recuperação é limitada à Cena e usa o Dado de Dano e ações disponíveis', () => {
  const sheet = newSheet({ tier: 'D', scene: { current: 2, actions: 3 } });
  assert.deepEqual(recoverChoices(sheet, calculate(sheet)), [1, 2, 3]);
  assert.equal(recoverDetermination(sheet, calculate(sheet), 2, 13), false);
  assert.equal(recoverDetermination(sheet, calculate(sheet), 2, 7), true);
  assert.equal(sheet.scene.current, 9);
  assert.equal(sheet.scene.actions, 1);
  assert.ok(sheet.scene.recoveryTurn);
  assert.equal(sheet.scene.recoveryActions, 2);
  newTurn(sheet);
  assert.equal(sheet.scene.actions, 3);
  assert.equal(sheet.scene.recoveryTurn, false);
  assert.equal(sheet.scene.recoveryActions, 0);
  assert.deepEqual(recoverChoices(sheet, calculate(sheet)), []);
  finishScene(sheet);
  assert.deepEqual(recoverChoices(sheet, calculate(sheet)), [1, 2, 3]);
  sheet.scene.statuses = ['Exausto', 'Atordoado'];
  newTurn(sheet);
  assert.equal(sheet.scene.actions, 2);
  assert.deepEqual(recoverChoices(sheet, calculate(sheet)), []);
  assert.equal(statuses.length, 19);
});

test('esgotamento, Caixas adicionais e interlúdios seguem a ordem de Condições', () => {
  const sheet = newSheet({ tier: 'D', extraConditions: 2, scene: { current: 3, statuses: ['Adormecido'] } });
  setCurrentDetermination(sheet, 3, 0);
  assert.deepEqual(sheet.scene.statuses, []);
  assert.equal(sheet.scene.extraMarked, 1);
  assert.equal(conditionCount(sheet), 1);
  assert.match(printableSheet(sheet), /Vulnerável/);
  conditionAt(sheet, 'Ferido', true);
  assert.deepEqual(sheet.scene.conditions, ['Cansado', 'Ferido']);
  assert.equal(conditionCount(sheet), 4);
  sheet.scene.current = 5;
  applyInterlude(sheet, calculate(sheet), 'interrompido');
  assert.equal(sheet.scene.current, 8);
  assert.equal(conditionCount(sheet), 4);
  applyInterlude(sheet, calculate(sheet), 'completo');
  assert.equal(calculate(sheet).currentDeterm, 12);
  assert.equal(conditionCount(sheet), 3);
  applyInterlude(sheet, calculate(sheet), 'cura');
  assert.equal(conditionCount(sheet), 0);
});

test('migrar duas vezes preserva a ficha mais recente, os salvos e o rascunho em uso', () => {
  const older = newSheet({ id: 'a', name: 'Antes', updatedAt: '2026-12-01T15:00:00.000Z' });
  const newer = newSheet({ id: 'a', name: 'Agora', updatedAt: '2026-12-02T15:00:00.000Z' });
  const incoming = normalizeWorkspace({ characters: [older, newSheet({ id: 'b' })], bookmarks: ['characters:superman'], draft: { picks: { origin: 'clone' } } });
  const current = normalizeWorkspace({ characters: [newer], bookmarks: ['characters:batman'], draft: { picks: { origin: 'humano' } } });
  const result = mergeWorkspace(current, incoming);
  assert.deepEqual(mergeWorkspace(result, incoming), result);
  assert.deepEqual(result.characters.map(({ id }) => id), ['a', 'b']);
  assert.equal(result.characters[0].name, 'Agora');
  assert.equal(result.draft.picks.origin, 'humano');
  assert.deepEqual(result.bookmarks, ['characters:batman', 'characters:superman']);
  assert.equal(hasWorkspaceData(normalizeWorkspace()), false);
  assert.equal(hasWorkspaceData(incoming), true);
  for (const draft of [{ tier: 'C' }, { expansion: true }]) {
    const configured = normalizeWorkspace({ draft });
    assert.equal(hasWorkspaceData(configured), true);
    assert.deepEqual(mergeWorkspace(configured, incoming).draft, draft);
  }
});

test('o JSON exportado importa todos os registros de um arquivo pessoal grande', () => {
  const sheets = Array.from({ length: 151 }, (_, index) => newSheet({ name: 'Herói ' + (index + 1) }));
  const imported = parseBackup(createBackup(sheets));
  assert.equal(imported.length, sheets.length);
  assert.equal(imported.at(-1).name, sheets.at(-1).name);
});

test('a Origem muda o catálogo e o peso dos Poderes sem excluir combinações permitidas', () => {
  const draft = normalizeDraft({ picks: { origin: 'novo-deus' } });
  const choices = available(draft, 'power');
  assert.ok(choices.some(({ key }) => key === 'presas-garras'));
  assert.ok(choices.find(({ key }) => key === 'voo').weight > choices.find(({ key }) => key === 'presas-garras').weight);
  assert.deepEqual(available(draft, 'limit').map(({ key }) => key), ['radion']);
  assert.equal(available(normalizeDraft({ picks: { origin: 'humano' } }), 'power').some(({ key }) => key === 'voo'), false);
});

test('a revisão bloqueia escolhas faltantes e exige registro das regras de Homebrew', () => {
  const hero = {
    freePower: 'sem-beneficio', knowledge:[{key:'ocultismo',answers:{amulet:'Tranca Mística'}}],pereneKnowledge: 'ocultismo', name: 'Aurora', origin: 'novo-deus', archetype: 'viajante', skills: ['Olhar do Forasteiro', 'Lá Na Minha Terra…'],
  };
  assert.deepEqual(sheetIssues(newSheet(hero)), []);
  const custom = { ...hero, powers: [{ name: 'Eco', pax: 3, note: 'Escuta sons do outro lado de portas.' }] };
  assert.ok(sheetIssues(newSheet(custom)).some((value) => value.includes('habilite Homebrew')));
  assert.ok(sheetIssues(newSheet({ ...custom, homebrew: true })).some((value) => value.includes('Editor')));
  assert.deepEqual(sheetIssues(newSheet({ ...custom, homebrew: true, homebrewNote: 'Eco aprovado pelo Editor.' })), []);
});

test('cada resultado do DC Random tem uma ilustração com fonte', () => {
  for (const entry of dcEntries) {
    const picture = illustrationFor(entry);
    assert.ok(picture?.src && picture?.href && picture?.label, entry.id);
  }
});

test('opções das roletas têm fonte e rascunhos antigos deixam de sugerir conteúdo inventado', () => {
  const draft = normalizeDraft({ active: 'drive', picks: { origin: 'metahumano', team: 'comunidade', drive: 'casa', limit: 'excesso' },
    locks: ['origin', 'team', 'drive', 'limit'] });
  assert.equal(draft.active, 'job');
  assert.deepEqual(draft.picks, { origin: 'metahumano' });
  assert.deepEqual(draft.locks, ['origin']);
  for (const stage of stages) {
    const options = available(draft, stage.id);
    assert.ok(options.length > 0);
    for (const item of options) {
      assert.ok(item.sourceName && (rouletteRule(stage.id, item) || Object.hasOwn(dcById, item.id)), item.name);
    }
  }
  assert.deepEqual(new Set(available(draft, 'job').map(({ name }) => name)), new Set(missionTypes.map(({ name }) => name)));
  assert.deepEqual(new Set(available(draft, 'limit').map(({ name }) => name)), new Set(limitationExamples.map(({ name }) => name)));
  assert.ok(!available(draft, 'team').some(({ name }) => /Contato com|Watchmen|Rede comunitária/.test(name)));
  const saved = conceptToSheet(settle(draft));
  assert.ok(missionTypes.some(({ id }) => id === saved.missionType));
  assert.equal(saved.mission, '');
});
