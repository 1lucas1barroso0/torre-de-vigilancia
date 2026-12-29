import { edgeKinds } from './roll-edges.mjs';
import { actorFields, publishedActorRows } from './editor-roster.mjs';
import { actorFromBook, actorRules, normalizeActor, runActor } from './editor-actors.mjs';
import { publishedActors } from './published-actors.mjs';
import { buildFields, buildResult, planBuild } from './build-plan.mjs';
import { effectTargets, effectWindows, normalizeEffects, sceneEffectIdentity } from './scene-effects.mjs';
import { consultResult, tensionOptions, updateConsult, updateConsultEdges } from './table-consult.mjs';
import { sheetPdf } from './sheet-pdf.mjs';
import {changeEnvironment} from './origin-play.mjs';
import { watchUpdates } from './updates.mjs';
import { beginTransfer, hasWorkspaceData, mergeWorkspace, receiveTransfer } from './address-transfer.mjs';
import { canonicalUrl, legacyOrigin, publicRoutes, siteName } from './site.mjs';
import { categoryById, dcById } from './dc-data.mjs';
import { available, compatibleDraft, conceptToSheet, nextRouletteStage, normalizeDraft, settle, stages } from './concept.mjs';
import { attributes, conditions, equipmentById, powerById, slug } from './entropy-data.mjs';
import { canRepeatPurchase, removeLinkedPurchase, catalogPlan, normalizeRow, chooseKitPower, archetypeSlots, calculate, inOriginKit, integer, newSheet, normalizeSheet, powerQuote, quotePower, quoteResource, sheetIssues, sheetReview, sign, uid } from './entropy.mjs';
import { pick, randomIndex, weightedChoice } from './randomness.mjs';
import { powerEffects } from './manual-catalog.mjs';
import { powerFacts } from './manual-power-facts.mjs';
import { selectionPower, choiceCount, referenceForPower, statuses, linkedPowers } from './rule-options.mjs';
import {
  actionsForTurn, applyInterlude, conditionAt, damageDieSize, finishScene, markConditions,
  recoverChoices, recoverDetermination, setCurrentDetermination,
} from './play.mjs';
import { analyzeBiochemistry,resolveIncomingAttack,situationAttribute,cloneTest,cloneResolve,payAction,diceText,attackOptions,beginCombatRound, beginCombatTurn, boostInitiative, combatValues, receiveDamage, recordAction, recordPlay, updateGrantAccess, rollAttack, rollAttribute, useAlmost } from './combat.mjs';
import { combatAbilities, hasTrait, obtainGadget, startSheetEdition, useCombatAbility, useGadget } from './combat-abilities.mjs';
import { rollArgs,updateAttackPreview,updateTestPreview,technologyChoice,guidedActions,updateActionFields,combatDialog, gadgetDialog, playCorrectionFields } from './combat-view.mjs';
import { editorTemplates, normalizeEditorScene, resolveEditorScene, reviseEditorScene } from './editor-scenes.mjs';
import { editorSceneFields } from './editor-view.mjs';
import { archiveView, availableUsageRules, powerPriceLines, collections, libraryRows, printableSheet, sheetGuide, sheetView, suggestedSheetStep, tabs } from './sheet-view.mjs';
import { createBackup, loadCrisisEdition, loadWorkspace, parseBackup, saveWorkspace } from './storage.mjs';
import { button, esc, icon, options } from './ui.mjs';
import { dcReferenceView, footer, header, homeView, randomPool, randomView, roletasView, sourcesView } from './views.mjs';
import { crisisResult, manualView } from './manual.mjs';
import { masterManual } from './master-manual.generated.mjs';
import { catalogPath, dcPath, manualLink, rouletteRule, rulePath, sourceLabel } from './jlu-reference.mjs';
import { checkCrisis, nextCrisisEdition, normalizeCrisisEdition, resetCrisisEdition, rollCrisis } from './crisis.mjs';
import { drawWheel, proportions, rotationFor } from './wheel.mjs';

const main = document.querySelector('#conteudo');
const topbar = document.querySelector('#topbar');
const dialog = document.querySelector('#dialog');
const notice = document.querySelector('#toast');
const printArea = document.querySelector('#print-area');
const routes = new Set(publicRoutes);
const titles = {
  '/': 'Torre de Vigilância · Justice League Unlimited RPG',
  '/random': siteName + ' · DC Random',
  '/roletas': siteName + ' · DC Roletas',
  '/fichas': siteName + ' · Fichas de Herói',
  '/manual': siteName + ' · Manual do JLU RPG',
  '/fontes': siteName + ' · Fontes e créditos',
};
const workspace = loadWorkspace();
workspace.history = workspace.history.filter((id) => typeof id === 'string' && Object.hasOwn(dcById, id));
workspace.bookmarks = workspace.bookmarks.filter((id) => Object.hasOwn(dcById, id));
workspace.draft = normalizeDraft(workspace.draft);
const random = { category: 'all', result: '', archive: 'recent' };
const state = { tab: 'tier', busy: false, animation: null, modal: null, saved: true, dialogFocus: null, crisis: [] };
workspace.crisisEdition ??= loadCrisisEdition();
const undos = new Map();
const canUndo = (scope) => Boolean(undos.get(scope)?.valid());

function saveChange(key, next) {
  const previous = workspace[key];
  if (next === previous) return;
  workspace[key] = next;
  undos.set(key, { valid: () => workspace[key] === next, restore: () => { workspace[key] = previous; } });
  if (!persist()) toast('O navegador não conseguiu salvar a alteração.');
  render();
}

function route() {
  const path = location.pathname.replace(/\/$/, '') || '/';
  return routes.has(path) ? path : '/';
}

function currentSheet() {
  const id = new URLSearchParams(location.search).get('heroi');
  return workspace.characters.find((sheet) => sheet.id === id);
}

const stepKey = id => 'torre:etapa:' + id;

function restoredStep(sheet, requested=new URLSearchParams(location.search).get('modo')) {
  if (['play','pdf'].includes(requested)) return requested;
  let step;
  try { step = sessionStorage.getItem(stepKey(sheet.id)); } catch {}
  return tabs.some(([id]) => id === step && !['play','pdf'].includes(id)) ? step : suggestedSheetStep(sheet);
}

// O histórico pode repor controles depois de pageshow e popstate, sem disparar change.
function reconcileSheet() {
  if (route() !== '/fichas' || !currentSheet()) return;
  requestAnimationFrame(() => {
    const editor = main.querySelector('[data-stage]');
    if (!editor) return;
    for (const select of main.querySelectorAll('#sheet-step, .editor-layout select')) {
      const expected = [...select.options].findIndex(option => option.defaultSelected);
      select.selectedIndex = expected < 0 && select.options.length ? 0 : expected;
    }
    for (const input of editor.querySelectorAll('input, textarea')) {
      if (input === document.activeElement && input.matches('textarea,input:not([type=checkbox],[type=radio])')) continue;
      if (input.matches('[type=checkbox],[type=radio]')) input.checked = input.defaultChecked;
      else if (input.type !== 'file') input.value = input.defaultValue;
    }
  });
}

function render() {
  const path = route();
  const referenceId = new URLSearchParams(location.search).get('referencia');
  const reference = Object.hasOwn(dcById, referenceId) ? dcById[referenceId] : null;
  wheelObserver?.disconnect();
  const disclosures = new Map([...main.querySelectorAll('details[data-disclosure]')]
    .map((item) => [item.dataset.disclosure, item.open]));
  document.title = titles[path];
  document.querySelector('link[rel="canonical"]').href = canonicalUrl(path);
  if (topbar.dataset.path !== path) {
    topbar.innerHTML = header(path);
    topbar.dataset.path = path;
  }
  document.querySelector('#footer').innerHTML = footer();
  if (path === '/random') main.innerHTML = reference ? dcReferenceView(reference, workspace, masterManual.profiles) :
    randomView(workspace, random, canUndo('history'), canUndo('bookmarks'), masterManual.profiles);
  else if (path === '/roletas') {
    main.innerHTML = roletasView(workspace.draft, canUndo('draft'), masterManual.profiles);
    redrawWheel();
    wheelObserver?.observe(main.querySelector('.wheel-wrap'));
  } else if (path === '/fichas') {
    const sheet = currentSheet();
    main.innerHTML = sheet ? sheetView(sheet, state.tab, workspace.crisisEdition.locked, canUndo('sheet:' + sheet.id)) :
      archiveView(workspace, canUndo('deletedSheet'));
    if (sheet) {
      state.tab = main.querySelector('[data-stage]').dataset.stage;
      if (!['play','pdf'].includes(state.tab)) {
        try { sessionStorage.setItem(stepKey(sheet.id), state.tab); } catch {}
        if (new URLSearchParams(location.search).has('modo')) history.replaceState({},'', '/fichas?heroi='+encodeURIComponent(sheet.id));
      }
      for (const field of main.querySelectorAll('#sheet-step, .editor-layout :is(select,input,textarea)'))
        field.setAttribute('autocomplete', 'off');
      if (!state.saved) saveLabel();
    }
  } else if (path === '/manual') {
    const full = new URLSearchParams(location.search).get('leitura') === 'completa';
    main.innerHTML = manualView(state.crisis, workspace.crisisEdition, full ? masterManual : null, workspace.editorScenes, {
      crisis: canUndo('crisisEdition'), editor: canUndo('editorScenes'), actors: canUndo('editorActors'),
    }, workspace.editorActors);
  }
  else if (path === '/fontes') main.innerHTML = sourcesView(reference);
  else main.innerHTML = homeView(workspace);
  for (const item of main.querySelectorAll('details[data-disclosure]')) {
    if (disclosures.has(item.dataset.disclosure)) item.open = disclosures.get(item.dataset.disclosure);
  }
  if (location.origin === legacyOrigin && hasWorkspaceData(workspace)) {
    main.insertAdjacentHTML('afterbegin', '<section class="address-notice panel"><div><strong>Novo endereço da Torre de Vigilância</strong>' +
      '<p>Copie suas fichas, seus salvos e o rascunho para continuar no endereço principal.</p></div><div class="button-row">' +
      button('Transferir dados', 'transfer-data', 'copy', 'btn primary') +
      (workspace.characters.length ? button('Exportar fichas', 'export-all', 'download', 'btn') : '') +
      '<a href="' + esc(canonicalUrl(path)) + '" class="btn">Abrir endereço principal</a></div></section>');
  }
}

const wheelObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
  if (!state.busy) redrawWheel();
}) : null;

function paintWheel(canvas, choices, rotation) {
  const labeled = drawWheel(canvas, choices, rotation);
  main.querySelector('#wheel-label-note').hidden = labeled || !choices.length;
}

function redrawWheel() {
  const canvas = document.querySelector('#wheel');
  if (!canvas) return;
  const draft = workspace.draft;
  const choices = available(draft, draft.active);
  const index = choices.findIndex((item) => item.key === draft.picks[draft.active]);
  paintWheel(canvas, choices, rotationFor(choices, index));
}

function saveLabel() {
  const label = document.querySelector('#save-label');
  if (!label) return;
  label.innerHTML = state.saved ? icon('check') + ' Salva neste navegador' : icon('alert') + ' Alterações ainda não salvas';
  label.classList.toggle('unsaved', !state.saved);
}

function persist() {
  state.saved = saveWorkspace(workspace);
  saveLabel();
  return state.saved;
}

let toastTimer;
function toast(text) {
  window.clearTimeout(toastTimer);
  notice.textContent = text;
  notice.hidden = false;
  toastTimer = window.setTimeout(() => { notice.hidden = true; }, 4200);
}

function cancelSpin() {
  window.clearTimeout(state.animation);
  state.animation = null;
  state.busy = false;
}

function scrollToSection() {
  try {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target) return;
    for (let parent = target.parentElement; parent; parent = parent.parentElement) {
      if (parent instanceof HTMLDetailsElement) parent.open = true;
    }
    target.scrollIntoView();
    if (target.tabIndex === -1 && target.hasAttribute('tabindex')) target.focus({ preventScroll: true });
  } catch {
    // Ignore malformed fragments in saved or external links.
  }
}

function navigate(href, replace = false) {
  cancelSpin();
  if (dialog.open) dialog.close();
  const execute = replace ? 'replaceState' : 'pushState';
  history[execute]({}, '', href);
  if (route() === '/fichas' && new URLSearchParams(location.search).has('novo')) {
    addSheet(newSheet(), true);
    return;
  }
  render();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
  if (location.hash) scrollToSection();
}

function addSheet(sheet, replace = false, step = 'tier') {
  workspace.characters.unshift(sheet);
  workspace.activeId = sheet.id;
  state.tab = step;
  const saved = persist();
  navigate('/fichas?heroi=' + encodeURIComponent(sheet.id), replace);
  if (!saved) toast('O navegador não conseguiu salvar. Exporte o JSON para conservar a ficha.');
}

function openSheet(id,mode) {
  const sheet = workspace.characters.find((item) => item.id === id);
  if (!sheet) return;
  workspace.activeId = id;
  const special=['play','pdf'].includes(mode);
  state.tab = restoredStep(sheet,mode || 'edit');
  persist();
  navigate('/fichas?heroi=' + encodeURIComponent(id)+(special?'&modo='+mode:''));
}

function updateSheet(mutator, fullRender = true, undo = false, priorCrisis = workspace.crisisEdition) {
  const sheet = currentSheet();
  if (!sheet) return;
  const next = structuredClone(sheet);
  mutator(next);
  next.updatedAt = new Date().toISOString();
  const saved = normalizeSheet(next);
  workspace.characters[workspace.characters.indexOf(sheet)] = saved;
  if (undo) {
    const currentCrisis = workspace.crisisEdition;
    const changedCrisis = priorCrisis !== currentCrisis;
    undos.set('sheet:' + sheet.id, {
      valid: () => workspace.characters.includes(saved) && (!changedCrisis || workspace.crisisEdition === currentCrisis),
      restore: () => {
        workspace.characters[workspace.characters.indexOf(saved)] = { ...sheet, updatedAt: new Date().toISOString() };
        if (changedCrisis) workspace.crisisEdition = priorCrisis;
      },
    });
  }
  persist();
  if (fullRender) render();
  else updateInline(currentSheet());
}

function updateInline(sheet) {
  const stats = calculate(sheet);
  const guide = main.querySelector('#sheet-step-guide');
  const pending=sheetIssues(sheet, stats).length>0;
  const modeHint=main.querySelector('.mode-hint');
  if(modeHint) modeHint.hidden=!pending;
  for(const control of main.querySelectorAll('.sheet-modes button:not([data-id="edit"])')) control.disabled=pending;
  if (guide) {
    const content = sheetGuide(sheetReview(sheet, stats), state.tab);
    if (guide.innerHTML !== content) guide.innerHTML = content;
  }
  const scope = 'sheet:' + sheet.id;
  const undo = main.querySelector('[data-action="undo"][data-scope="' + CSS.escape(scope) + '"]');
  if (undo && !canUndo(scope)) undo.hidden = true;
  const title = document.querySelector('#sheet-title');
  if (title) title.textContent = sheet.name || 'Novo herói';
  const number = (value) => Number.isInteger(value) ? String(value) : value.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  for (const cell of main.querySelectorAll('[data-stat]')) {
    const value = stats[cell.dataset.stat];
    cell.textContent = cell.dataset.stat === 'attack' && value >= 0 ? '+' + value :
      typeof value === 'number' ? number(value) : value;
  }
  for (const cell of main.querySelectorAll('[data-price-detail]')) {
    const row=stats.powerRows.find(item=>item.id===cell.dataset.priceDetail);
    if (!row) continue;
    const price=powerQuote(sheet,row,stats.gifts);
    const content=powerPriceLines(price);
    if (cell.innerHTML!==content) cell.innerHTML=content;
    const panel=cell.closest('.resource-row');
    const optional=panel?.querySelector('[data-optional-description]');
    if(optional) optional.hidden=price.limitations.mirrored;
    const decision=panel?.querySelector('[data-price-decision]');
    if (decision) {
      decision.hidden=!price.limitations.overlap;
      decision.querySelector('select').value=row.limitationDecision;
    }
  }
  for (const cell of main.querySelectorAll('[data-cost]')) cell.textContent = number(stats.costs[cell.dataset.cost]) + ' PAX';
  for (const cell of main.querySelectorAll('[data-attr]')) {
    const value = stats.attrs[cell.dataset.attr];
    cell.textContent = sign(value);
  }
  document.querySelector('#pax-balance')?.classList.toggle('over', stats.left < 0);
  for (const heading of main.querySelectorAll('[data-row-title]')) {
    const [type, id] = heading.dataset.rowTitle.split(':');
    const row = (type === 'powers' ? stats.powerRows : sheet[type]).find((item) => item.id === id);
    const spec = row && collections[type].index[row.key];
    const name = row?.name || spec?.name || collections[type].singular + ' personalizado';
    heading.textContent = name;
    heading.closest('.resource-row')?.querySelector('[data-action="remove-row"]')?.setAttribute('aria-label', 'Remover ' + name);
  }
  for (const label of main.querySelectorAll('[data-row-value]')) {
    const [type, id] = label.dataset.rowValue.split(':');
    const row = (type === 'powers' ? stats.powerRows : sheet[type]).find((item) => item.id === id);
    if (!row) continue;
    if (type === 'powers') {
      const price = powerQuote(sheet, row, stats.gifts).total;
      label.textContent = (!stats.selected.powers.includes(row)?'Em revisão · fora do total':price == null ? 'Definir custo' : price + ' PAX') + ' · Grau ' + row.grade;
    } else if (type === 'attacks') {
      label.textContent = [sign(stats.attack + row.attack), diceText(row.damage)].filter(Boolean).join(' · ');
    } else {
      label.textContent = quoteResource(sheet, type, row, stats.gifts) + ' PAX';
    }
  }
}

function makeDraw() {
  const pool = randomPool(random.category, workspace.randomScope);
  if (!pool.length) return;
  const item = pick(pool);
  random.result = item.id;
  saveChange('history', [item.id, ...workspace.history.filter((id) => id !== item.id)].slice(0, 30));
  revealResult();
}

function revealResult() {
  const output = main.querySelector('.random-result');
  output?.focus({ preventScroll: true });
  output?.scrollIntoView({ block: 'nearest' });
}

function openDialog(title, content, type = null) {
  state.modal = type;
  state.dialogFocus = document.activeElement;
  dialog.innerHTML = '<div class="dialog-head"><h2 id="dialog-title">' + esc(title) + '</h2>' +
    '<button class="icon-btn" type="button" data-action="close-dialog" aria-label="Fechar">' + icon('x') +
    '</button></div><div class="dialog-body">' + content + '</div>';
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('[autofocus]')?.focus();
}

dialog.addEventListener('close', () => {
  state.modal = null;
  if (state.dialogFocus?.isConnected) state.dialogFocus.focus();
  state.dialogFocus = null;
});

function setDraft(next) {
  saveChange('draft', normalizeDraft(next));
}

function changeDraft(field, value) {
  const next = normalizeDraft({ ...workspace.draft, [field]: value });
  if (!compatibleDraft(next) && Object.keys(next.picks).length) {
    const compatible = settle(next, undefined, undefined, true);
    if (!compatible) {
      render();
      toast('Desafixe as opções incompatíveis antes de mudar a configuração.');
    } else {
      const cleared = stages.filter((item) => next.picks[item.id] && !compatible.picks[item.id]);
      setDraft(compatible);
      toast('Escolhas que precisam de novo giro: ' + cleared.map((item) => item.name).join(', ') + '.');
    }
  } else {
    setDraft(next);
  }
  main.querySelector('[data-draft="' + field + '"]')?.focus({ preventScroll: true });
}

function spin(all) {
  if (state.busy) return;
  const draft = workspace.draft;
  const stage = draft.active;
  let choices = available(draft, stage);
  if (!all && (draft.locks.includes(stage) || !choices.length)) return;
  const chosen = !all ? (choices.length === 1 ? choices[0] : weightedChoice(choices)).key : undefined;
  const next = settle(draft, all ? undefined : stage, chosen);
  if (!next) {
    toast('Essas escolhas fixadas não têm uma combinação disponível.');
    return;
  }
  if (all) choices = available(next, stage);
  const canvas = document.querySelector('#wheel');
  const index = choices.findIndex((item) => item.key === next.picks[stage]);
  if (!canvas || index < 0 || choices.length === 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    finishSpin(next, all);
    return;
  }
  const from = rotationFor(choices, choices.findIndex((item) => item.key === draft.picks[stage]));
  if (all) paintWheel(canvas, choices, from);
  state.busy = true;
  main.querySelectorAll('button, input, select').forEach((control) => { control.disabled = true; });
  canvas.style.transition = 'transform 1.05s cubic-bezier(.1,.67,.11,1)';
  canvas.style.transform = 'rotate(' + (360 * 5 + rotationFor(choices, index) - from) + 'deg)';
  state.animation = window.setTimeout(() => {
    state.busy = false;
    state.animation = null;
    finishSpin(next, all);
  }, 1080);
}

function finishSpin(next, all) {
  const cleared = stages.filter((item) => workspace.draft.picks[item.id] && !next.picks[item.id]);
  setDraft(next);
  const control = main.querySelector('[data-action="' + (all ? 'spin-all' : 'spin-one') + '"]:enabled');
  (control ?? main.querySelector('#wheel-heading'))?.focus({ preventScroll: true });
  if (cleared.length) toast('Escolhas que precisam de novo giro: ' + cleared.map((item) => item.name).join(', ') + '.');
}

function queryMatches(text, query) {
  const normalize = (value) => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  return normalize(text).includes(normalize(query.trim()));
}

function wheelOptionRows(draft, query) {
  const choices = proportions(available(draft, draft.active));
  const fixed = draft.locks.includes(draft.active);
  const chance = ({ share }) => share.toLocaleString('pt-BR', { style: 'percent', maximumFractionDigits: 2 });
  const listed = choices.filter((item) => queryMatches([item.name, item.group, item.sourceName, ...(item.types ?? [])].filter(Boolean).join(' '), query));
  return listed.map((item) => {
    const meta = [item.group, item.detail, ...(item.types ?? [])].filter(Boolean);
    const rule = rouletteRule(draft.active, item);
    const toRule = rule ? manualLink(rule.href, sourceLabel(rule.source, rule.pages), 'wheel-citation inline-link') : '';
    const toCatalog = Object.hasOwn(dcById, item.id) ? manualLink(dcPath(item.id), 'Referência DC', 'wheel-citation inline-link') : '';
    return '<div class="wheel-option"><button class="catalog-row" type="button" data-action="pick-option" data-id="' + esc(item.key) + '"' +
      (fixed ? ' disabled' : '') + '><span><strong>' + esc(item.name) + '</strong>' +
      (meta.length ? '<small>' + esc(meta.join(' · ')) + '</small>' : '') +
      '</span><span>' + chance(item) + '</span></button>' +
      '<div class="wheel-sources">' + toRule + toCatalog + '</div></div>';
  }).join('') || '<p class="fine muted empty-line">Nenhuma opção encontrada.</p>';
}

function wheelOptions() {
  const draft = workspace.draft;
  const stage = stages.find((item) => item.id === draft.active);
  const choices = available(draft, stage.id);
  const fixed = draft.locks.includes(stage.id);
  openDialog('Opções · ' + stage.name, choices.length ? '<p class="fine muted">' +
    (fixed ? 'Desafixe esta roleta para mudar a escolha.' : 'Estas são as chances desta roleta. Girar personagem refaz as escolhas soltas a partir da Origem, mantendo as fixadas.') + '</p>' +
    '<label class="field">Buscar opção<input id="wheel-query" type="search" autofocus placeholder="Nome ou grupo"></label>' +
    '<div id="wheel-results" class="catalog-list">' + wheelOptionRows(draft, '') + '</div>' :
    '<p>Mude uma escolha anterior ou desafixe uma opção para abrir novas combinações.</p>');
}

function powerReference(id) {
  const power = powerById[id];
  const records = referenceForPower(id);
  if (!power || !records.length) return;
  const grades = [...new Set(records.map(([grade]) => grade))].toSorted((a, b) => a - b);
  openDialog(power.name, '<p class="fine muted">' + manualLink(catalogPath('powers', id), 'Abrir verbete de ' + power.name) + '</p>' +
    (power.detail ? '<p>'+esc(power.detail)+'</p>' : '')+grades.map((grade) => '<div class="reference-rank"><h3>' + (grade ? 'Grau ' + grade : 'Referências de uso e escolhas') + '</h3><ul>' +
      records.filter(([rank]) => grade === rank).map(([, page, label]) => '<li><span>' + esc(label) + '<small class="rule-hint">' + esc([...(powerFacts[page]?.[label] ?? []),powerEffects[page]?.[label]].filter(Boolean).join(' · ')) + '</small></span><small>p. ' + page + '</small></li>').join('') +
      '</ul></div>').join(''));
}

function makeEquipped(sheet, list, row) {
  row.equipped = true;
  const armor = list === 'equipment' && equipmentById[row.key]?.group === 'Armadura';
  const suit = list === 'powers' && row.key === 'exoesqueleto';
  if (!armor && !suit) return;
  for (const item of sheet.equipment) {
    if (item.id !== row.id && equipmentById[item.key]?.group === 'Armadura') item.equipped = false;
  }
  for (const item of sheet.powers) {
    if (item.id !== row.id && item.key === 'exoesqueleto') item.equipped = false;
  }
}

function openCatalog(type) {
  const sheet = currentSheet();
  const group = collections[type];
  if (!sheet || !group) return;
  openDialog('Adicionar ' + group.singular, (group.options.length ?
    '<label class="catalog-search field">Buscar no catálogo<input id="catalog-query" type="search" autofocus placeholder="Digite um nome ou categoria"></label>' +
    '<div id="catalog-results" class="catalog-list">' + libraryRows(type, '', sheet) + '</div>' : '') +
    (sheet.homebrew || type === 'attacks' ? '<div class="button-row catalog-footer">' +
      button(type === 'attacks' ? 'Cadastrar ataque' : 'Adicionar personalizado', 'add-row', 'plus', 'btn primary', 'data-list="' + type + '"') + '</div>' : ''),
  { type: 'catalog', list: type });
}

function addRow(type, key) {
  const sheet = currentSheet();
  const group = collections[type];
  if (!sheet || !group || (key && !Object.hasOwn(group.index, key))) return;
  if (!key && type !== 'attacks' && !sheet.homebrew) return;
  if (!canRepeatPurchase(type,key)&&sheet[type].some(item=>item.key===key)) return;
  const plan=catalogPlan(sheet,type,key);
  if(plan.reason && !(sheet.homebrew && type==='powers' && key)) return;
  if (dialog.open) dialog.close();
  const id = uid();
  updateSheet((draft) => {
    const grade = type === 'powers' ? calculate(draft).gifts.powers[key] ?? 1 : 1;
    const entry = { id, key, grade };
    if(plan.row) draft[plan.list].push({...plan.row,id:uid(),addedFor:id});
    draft[type].push(entry);
    if (type === 'equipment' && group.index[key]?.group === 'Armadura' || key === 'equipamento-unico') makeEquipped(draft, type, entry);
  });
  const row = main.querySelector('[data-resource="' + CSS.escape(id) + '"]');
  row?.scrollIntoView({ block: 'nearest' });
  row?.querySelector('input, select, textarea')?.focus({ preventScroll: true });
}

function downloadJson(sheets, name) {
  const blob = new Blob([createBackup(sheets)], { type: 'application/json' });
  downloadBlob(blob,name+'.json');
}

function downloadBlob(blob,filename) {
  const href = URL.createObjectURL(blob);
  const node = document.createElement('a');
  node.href = href;
  node.download = filename;
  document.body.append(node);
  node.click();
  node.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 60000);
}

function chooseFile(accept, onFile) {
  const node = document.createElement('input');
  node.type = 'file';
  node.accept = accept;
  node.addEventListener('change', () => {
    if (node.files?.[0]) onFile(node.files[0]);
  }, { once: true });
  node.click();
}

function importCharacters(imported) {
  workspace.characters.unshift(...imported);
  const saved = persist();
  render();
  toast(saved ? imported.length + (imported.length === 1 ? ' ficha importada.' : ' fichas importadas.') : 'O armazenamento está cheio. Guarde o arquivo original. A importação ainda não foi salva.');
}

async function importFile(file) {
  try {
    if (file.size > 9_000_000) throw new Error('O arquivo ultrapassa o limite de 9 MB.');
    const imported = parseBackup(await file.text());
    if(imported.length===1) return importCharacters(imported);
    openDialog('Importar fichas','<p>O arquivo contém '+imported.length+' fichas. Cada uma será adicionada como uma cópia.</p>'+
      '<label class="field">Qual ficha você quer importar?<select id="import-character">'+
      imported.map((sheet,index)=>'<option value="'+index+'">'+(index+1)+'. '+esc(sheet.name||'Herói sem nome')+' · Tier '+esc(sheet.tier)+'</option>').join('')+
      '</select></label><div class="button-row">'+button('Importar só esta ficha','import-choice',null,'btn primary')+
      button('Importar todas','import-choice',null,'btn','data-all="true"')+button('Cancelar','close-dialog',null,'btn subtle')+'</div>',
      {type:'import',imported});
  } catch (error) { toast(error.message); }
}

async function importPortrait(file) {
  const activeId = currentSheet()?.id;
  try {
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) throw new Error('Use JPG, PNG, WEBP ou GIF.');
    if (file.size > 12_000_000) throw new Error('Escolha uma imagem de até 12 MB.');
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 680 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL('image/webp', .82);
    bitmap.close();
    if (activeId !== currentSheet()?.id) return;
    updateSheet((sheet) => { sheet.portrait = data; }, true, true);
    if (!state.saved) toast('O retrato foi carregado, mas o armazenamento está cheio. Exporte a ficha.');
  } catch (error) { toast(error.message || 'Não foi possível abrir o retrato.'); }
}

function editCounter({key,min,max,value}) {
  const sheet=currentSheet();
  const tracker=main.querySelector('.track-value[data-key="'+CSS.escape(key)+'"]').closest('.tracker');
  const label=tracker.querySelector('span').textContent;
  const full=key==='current'?combatValues(sheet).maxDeterm:Number(max);
  const presets=[[0,'Zerar']];
  if (['actions','current','extra'].includes(key)||key.startsWith('use:')) presets.push([full,'Preencher · '+full]);
  openDialog(label, '<form id="counter-form" data-key="'+esc(key)+'" data-original="'+value+'">'+
    '<label class="field">Novo valor<input type="number" name="amount" step="1" required min="'+min+'" max="'+max+'" value="'+value+'" '+(Number(min)>=0?'inputmode="numeric"':'')+'></label>'+
    '<div class="button-row">'+presets.filter(([n])=>n>=Number(min)).map(([n,title])=>button(title,'counter-preset',null,'btn','data-value="'+n+'"')).join('')+'</div>'+
    (key==='current'?'<p>Chegar a zero marca uma Condição. Preencher a Determinação não remove Condições.</p>':'')+
    '<div class="button-row">'+button('Cancelar','close-dialog',null,'btn')+'<button type="submit" class="btn primary">Salvar</button></div></form>');
  const input=dialog.querySelector('[name=amount]');
  input.focus();
  input.select();
}

function stepTracker(data) {
  const key = data.key;
  const delta = Number(data.delta);
  updateSheet((sheet) => {
    if (key.startsWith('use:')) {
      const id = key.slice(4);
      sheet.scene.uses[id] = integer((sheet.scene.uses[id] ?? 3) + delta, 0, 3);
    } else if (key === 'current') {
      const stats = combatValues(sheet);
      setCurrentDetermination(sheet, stats.currentDeterm, integer(stats.currentDeterm + delta, 0, 100000));
    } else if (key === 'extra') markConditions(sheet, integer(sheet.scene.extraMarked + delta, 0, sheet.extraConditions));
    else if (key === 'reputation') sheet.scene.reputation = integer(sheet.scene.reputation + delta, -3, 3);
    else if (key === 'actions' || key === 'points') {
      sheet.scene[key] = integer(sheet.scene[key] + delta, 0, key === 'actions' ? actionsForTurn(sheet) : 999);
      if (key === 'actions' && delta < 0) sheet.scene.actionTaken = true;
    }
  }, true, true);
  main.querySelector('[data-key="' + CSS.escape(key) + '"][data-delta="' + delta + '"]')?.focus({ preventScroll: true });
}

function openRecovery() {
  const sheet = currentSheet();
  if (!sheet) return;
  const stats = combatValues(sheet);
  const choices = recoverChoices(sheet, stats);
  if (!choices.length) return;
  const options = choices.map((count) => '<option value="' + count + '">' + count + (count === 1 ? ' Ação' : ' Ações') + ' · ' +
    count + 'd' + damageDieSize(stats) + '</option>').join('');
  openDialog('Recuperar-se', '<p class="fine muted">Gaste de 1 a 3 Ações e use o Dado de Dano do seu Tier. Disponível uma vez por Cena.</p>' +
    '<p>' + manualLink(rulePath('Recuperar-se'), 'Recuperar-se · p. 221') + '</p>' +
    '<label class="field">Ações a gastar<select id="recovery-cost" autofocus>' + options + '</select></label>' +
    '<label class="field">Total rolado<input type="number" min="1" max="' + damageDieSize(stats) + '" id="recovery-total" inputmode="numeric"></label>' +
    '<p id="recovery-range" class="fine muted">Role 1d' + damageDieSize(stats) + '.</p><div class="button-row">' +
    button('Rolar dados', 'roll-recovery', 'shuffle', 'btn') + button('Aplicar recuperação', 'apply-recovery', 'plus', 'btn primary', 'disabled') + '</div>');
}

function recoveryForm() {
  const sheet = currentSheet();
  const cost = dialog.querySelector('#recovery-cost');
  const field = dialog.querySelector('#recovery-total');
  if (!sheet || !cost || !field) return null;
  const stats = combatValues(sheet);
  const count = Number(cost.value);
  const die = damageDieSize(stats);
  return { sheet, stats, field, count, die, total: Number(field.value) };
}

function refreshRecovery() {
  const form = recoveryForm();
  if (!form) return;
  const { field, count, die, total } = form;
  field.min = count;
  field.max = count * die;
  dialog.querySelector('#recovery-range').textContent = 'Role ' + count + 'd' + die + ' e registre um total de ' + count + ' a ' + count * die + '.';
  dialog.querySelector('[data-action="apply-recovery"]').disabled = !field.value || !Number.isInteger(total) || total < count || total > count * die;
}

function openInterlude() {
  const sheet = currentSheet();
  if (!sheet) return;
  const hour=sheet.scene.sceneUses.includes('hour');
  const exhausted=sheet.scene.statuses.includes('Exausto');
  const recovery=hour?'Quando A Hora Dourada termina, você fica com 1 de Determinação. Cansado e Ferido ficam marcados.':
    exhausted?'Enquanto estiver Exausto, você não recupera Determinação.':'Ao concluir o interlúdio, você recupera toda a Determinação que falta.';
  openDialog('Recuperação do interlúdio', '<p class="kit-note">'+recovery+'</p><p>Como terminou o interlúdio? ' +
    manualLink(rulePath('Recuperação de Cena'), 'Recuperação de Cena') + '</p>' +
    (sheet.origin==='tamaraneano'&&sheet.scene.environment.rounds===3?'<label class="checkbox"><input type="checkbox" id="interlude-uv">Descansei sob sol direto ou luz UV artificial</label>':'')+'<div class="dialog-options">' +
    '<div>' + button('Concluído', 'apply-interlude', 'check', 'btn primary', 'data-id="completo"') + '<p>Desmarca a última Condição da trilha.'+(hour?' Ferido permanece marcado.':'')+'</p></div>' +
    '<div>' + button('Interrompido', 'apply-interlude', 'alert', 'btn', 'data-id="interrompido"') + '<p>Mantém as Condições marcadas.'+(hour||exhausted?'':' Você recupera metade da Determinação que falta. Se faltam 5 pontos, por exemplo, você recupera 2.')+'</p></div>' +
    '<div>' + button('Tratar suas feridas', 'apply-interlude', 'shield', 'btn', 'data-id="cura"') + '<p>Você dedicou todo o interlúdio à cura. '+(hour?'Remove K.O., mas você continua Ferido.':'Desmarca todas as Condições.')+'</p></div></div>');
}

function showSheetStep(id, resource, target) {
  const sheet = currentSheet();
  if (!sheet) return;
  if (id==='edit' || id==='play' || id==='pdf') {
    if(id!=='edit' && sheetIssues(sheet).length) return showSheetStep('review');
    const href='/fichas?heroi='+encodeURIComponent(sheet.id)+(id==='edit'?'':'&modo='+id);
    if(location.pathname+location.search===href) return;
    state.tab=restoredStep(sheet,id);
    navigate(href);
    return;
  }
  if (!tabs.some(([key]) => key === id)) return;
  state.tab = id;
  render();
  const row = resource && main.querySelector('.resource-row[data-resource="' + CSS.escape(resource) + '"]');
  const control = target && main.querySelector('[data-field="'+CSS.escape(target)+'"]');
  const destination = control || row?.querySelector('[data-action="add-row"]') || row || main.querySelector('#sheet-step');
  destination?.scrollIntoView({ block: row || control ? 'center' : 'nearest' });
  destination?.focus({ preventScroll: true });
}

function applyPlay(change, correction = false) {
  const sheet = currentSheet();
  if (!sheet || (!correction && (state.tab !== 'play' || sheetIssues(sheet).length))) return false;
  const next = structuredClone(sheet);
  const priorCrisis = workspace.crisisEdition;
  const stats = combatValues(next);
  if (change(next, stats) === false) return false;
  if(next.homebrew&&next.powers.some(p=>p.requiredEquipped||p.grantScope==='all'&&p.grantCondition)&&next.scene.current!=null){
    const max= combatValues(next).maxDeterm;
    if(max<stats.maxDeterm) next.scene.current=Math.min(next.scene.current,max);
  }
  updateSheet((saved) => { saved.scene = next.scene; }, true, true, priorCrisis);
  return true;
}

const combatTitles = {
  defend: 'Resolver ataque recebido', biochem: 'Análise Bioquímica', effect: 'Registrar efeito',
  attack: 'Rolar Ataque', damage: 'Receber Dano', test: 'Rolar Teste', pocket: 'Obter Apetrecho',
  plot: 'Gastar Ponto de Roteiro', edition: 'Iniciar Edição nesta ficha', action: 'Registrar Ação', initiative: 'Aumentar Iniciativa',
  scene: 'Encerrar cena', correct: 'Corrigir valores e usos', reset: 'Reiniciar esta mesa',
};
const reviravoltas = ['Queridinho do Roteiro', 'Armadura de Roteiro', 'Reescrever o Roteiro', 'Aumento de Poder', 'Introduzir um Fato'];
const combatReferences = {
  attack: ['Atacar', 'Múltiplos Ataques', 'Página Dupla em Ataque Total'],
  defend: ['Ações livres e Reações','Página Dupla em Ataque Total'],
  damage: ['Dano e RD', 'Escolher uma Condição', 'Lutar sem Determinação'],
  test: ['Quase! e Corte Editorial', 'Teste Oposto'], action: ['Ativar', 'Ações livres e Reações'],
  initiative: ['Iniciativa, Turno e Rodada'], plot: ['Pontos de Roteiro', ...reviravoltas], edition: ['Pontos de Roteiro'],
};

function openCombatDialog({ id, effectId }) {
  const sheet = currentSheet();
  if (!sheet || !Object.hasOwn(combatTitles, id)) return;
  let fields;
  if (id==='effect') {
    const stats=calculate(sheet);
    const effect=sheet.scene.effects.find(item=>item.id===effectId)??{};
    fields='<p>Registre o ajuste que o Editor confirmou. Se duas fontes concedem o mesmo efeito, identifique cada fonte.</p>'+
      '<input type="hidden" name="effectId" value="'+esc(effect.id)+'">'+
      '<div class="form-grid two"><label class="field">Nome<input name="name" required maxlength="120" value="'+esc(effect.name)+'"></label>'+
      '<label class="field">Fonte na cena<input name="source" maxlength="120" value="'+esc(effect.source)+'" placeholder="Ex. nome do aliado"></label></div>'+
      '<label class="field">Poder que sustenta o efeito<select name="power">'+options(stats.selected.powers.filter(row=>powerById[row.key]).map(row=>({id:row.key,name:powerById[row.key].name})),effect.power??'','Independente de Poder')+'</select></label>'+
      '<div class="form-grid two"><label class="field">Duração<select name="window">'+options(Object.entries(effectWindows).map(([id,name])=>({id,name})),effect.window??'scene')+'</select></label>'+
      '<label class="field">Quantidade de Turnos ou Rodadas<input type="number" name="remaining" value="'+(effect.remaining??1)+'" min="1" max="100" required></label>'+
      '<label class="field">Valor que muda<select name="target">'+options(effectTargets,effect.target??'','Só acompanhar')+'</select></label>'+
      '<label class="field">Ajuste<input type="number" name="delta" value="'+(effect.delta??0)+'" min="-100" max="100" required></label></div>'+
      '<div class="form-grid two"><label class="field">Rolagem afetada<select name="edgeKind">'+
      options(Object.entries(edgeKinds).map(([id,name])=>({id,name})),effect.edgeKind??'','Nenhuma')+'</select></label>'+
      '<label class="field">Como afeta a rolagem<select name="edgeDirection">'+
      options([{id:'0',name:'Sem efeito'},{id:'1',name:'Vantagem'},{id:'-1',name:'Desvantagem'}],String(effect.edgeDirection??0))+'</select></label></div>'+
      '<label class="checkbox"><input type="checkbox" name="once"'+(effect.once?' checked':'')+'> Vale apenas para a próxima rolagem desse tipo</label>'+
      '<label class="field">Efeito em jogo<textarea name="note" rows="2" maxlength="500">'+esc(effect.note)+'</textarea></label>';
  }
  else if (id === 'pocket') fields = gadgetDialog(sheet);
  else if (id === 'correct') fields = playCorrectionFields(sheet, combatValues(sheet));
  else if (id === 'scene') fields = '<p>Você vai renovar as Ações, a Reação e os usos por Cena. '+(sheet.scene.sceneUses.includes('hour')?'Quando A Hora Dourada termina, você fica com 1 de Determinação. Cansado e Ferido ficam marcados.':'Se houver Condições marcadas, a Torre desmarca a última. Encerrar a cena não recupera Determinação.')+'</p>'+manualLink(rulePath('Recuperação de Cena'),'Recuperação de Cena');
  else if (id === 'reset') fields = '<p>Volta ao estado inicial da mesa e limpa o histórico, as Condições, os efeitos, os Pontos de Roteiro e os Apetrechos de bolso. Mantém o Apetrecho escolhido em Tecnologia. Os dados de criação e as anotações da ficha são preservados.</p>';
  else if (id === 'edition') fields = '<p>Zera os Pontos de Roteiro desta ficha e repõe os Apetrechos e as habilidades por Edição.</p>'+technologyChoice(sheet);
  else if (id === 'plot') fields = '<label class="field">Reviravolta<select name="id">' +
    reviravoltas.map((name) => '<option>' + name + '</option>').join('') + '</select></label>' +
    '<label class="checkbox"><input name="eligible" type="checkbox" checked> Conta para a Crise</label>' +
    '<p class="fine muted">Resolva o efeito com o Editor. A checagem fica disponível no Dado de Crise quando a Cena terminar.</p>';
  else fields = combatDialog(id, sheet, calculate(sheet));
  const references = combatReferences[id]?.map((title) => manualLink(rulePath(title), title)) ?? [];
  if (id === 'test' && sheet.scene.mode === 'resgate') references.push(manualLink(rulePath('Ações Heroicas'), 'Ações Heroicas de Resgate'));
  if (id === 'pocket') references.push(manualLink(catalogPath('traits', 'apetrechos-de-bolso'), 'Apetrechos de Bolso'));
  openDialog(combatTitles[id], '<form id="combat-form" data-kind="' + id + '">' + fields +
    (references.length ? '<div class="context-rules">' + references.join('') + '</div>' : '') +
    '<div class="button-row"><button type="submit" class="btn primary">'+esc(id==='damage'?'Aplicar dano':id==='correct'?'Salvar correções':combatTitles[id])+'</button>'+button('Cancelar','close-dialog',null,'btn')+'</div></form>');
  if(id==='attack') updateAttackPreview(dialog.querySelector('#combat-form'),sheet);
  if(id==='test') updateTestPreview(dialog.querySelector('#combat-form'),sheet);
}

const combatOperations = {
  effect: (sheet,stats,data) => {
    const list=sheet.scene.effects;
    const before=list.find(item=>item.id===data.get('effectId'));
    const [effect]=normalizeEffects([{...Object.fromEntries(data),id:before?.id??uid()}]);
    if (!effect||!before&&list.length>=30||list.some(item=>item!==before&&sceneEffectIdentity(item)===sceneEffectIdentity(effect))) return false;
    sheet.scene.effects=before?list.map(item=>item===before?effect:item):[...list,effect];
    recordPlay(sheet,(before?'Efeito atualizado':'Efeito em cena')+' · '+effect.name);
  },
  defend: (sheet,stats,data) => resolveIncomingAttack(sheet,stats,{
    total:Number(data.get('total')), face:Number(data.get('face')), fixed:data.has('fixed'),
    reaction:data.get('reaction'), physical:data.has('physical'),
  }),
  biochem: (sheet,stats,data) => analyzeBiochemistry(sheet,stats,{
    subject:data.get('subject'),social:data.has('social'),adjacent:data.has('adjacent'),
  }),
  attack: (sheet, stats, data) => rollAttack(sheet,stats,rollArgs(data,'attack')),
  test: (sheet, stats, data) => rollAttribute(sheet,stats,rollArgs(data,'test')),
  damage: (sheet, stats, data) => receiveDamage(sheet, stats, {
    absorb:data.get('absorb'),physical:data.has('physical'),immune:data.has('immune'),trigger:data.has('trigger'),raw: Number(data.get('raw')), rd: data.get('rdMode')==='projectile'?'projectile':data.get('rdMode')==='ignore'?0:data.get('rdMode')==='custom'?Number(data.get('rd')):undefined, critical: data.has('critical'),
    condition: data.has('condition'), isAttack: data.has('isAttack'),
  }),
  pocket: (sheet, stats, data) => obtainGadget(sheet, stats, data.get('id')),
  action: (sheet, stats, data) => recordAction(sheet, stats, {
    choice:data.has('preset')?guidedActions(sheet,stats)[Number(data.get('preset'))]:null,
    quantity:data.get('quantity'),boost:data.get('boost'),
    label: data.get('label')?.trim(), actions: Number(data.get('actions')), det: Number(data.get('det')),
    attack: data.has('attack'), reaction: data.has('reaction'), power: data.has('power'),
  }),
  initiative: (sheet, stats, data) => boostInitiative(sheet, stats, Number(data.get('det'))),
  correct: (sheet, stats, data) => {
    const { scene } = sheet;
    for (const field of ['current', 'points', 'actions', 'attackCount', 'recoveryActions', 'initiativeBoost', 'lastTest']) {
      scene[field] = Number(data.get(field));
    }
    scene.lastTestCut=data.has('lastTestCut');
    for (const field of ['reacted', 'recovered', 'actionTaken', 'giant', 'brace', 'immortalUsed', 'immortalPending']) {
      scene[field] = data.has(field);
    }
    const marked = integer(data.get('conditions'), 0, sheet.extraConditions + conditions.length);
    scene.extraMarked = Math.min(marked, sheet.extraConditions);
    scene.conditions = conditions.slice(0, Math.max(0, marked - sheet.extraConditions));
    scene.actions = Math.min(scene.actions, actionsForTurn(sheet));
    scene.recoveryTurn = scene.recoveryActions > 0;
    if (!scene.conditions.includes('K.O.')) scene.immortalPending = false;
    if (scene.immortalPending) scene.immortalUsed = false;
    scene.immortalOffered = scene.conditions.includes('K.O.') && !scene.immortalUsed && hasTrait(sheet, stats, 'imortal');
    const usage = combatAbilities(sheet, stats).filter(({ use }) => use);
    if (hasTrait(sheet, stats, 'apetrechos-de-bolso')) usage.push({ id: 'pocket', use: 'sceneUses' });
    for (const { id, use } of usage) {
      scene[use] = scene[use].filter((used) => used !== id);
      if (data.has(use + '-' + id)) scene[use].push(id);
    }
  },
  scene: finishScene,
  reset: (sheet) => {
    const {techGadget} = sheet.scene;
    sheet.scene = normalizeSheet({ id: sheet.id, scene:{techGadget} }).scene;
  },
  edition: (sheet,stats,data)=>{
    startSheetEdition(sheet);
    if(data.has('gadget')) sheet.scene.techGadget=data.get('gadget');
  },
  plot: (sheet, stats, data) => {
    const { crisisEdition } = workspace;
    const name = data.get('id');
    if (!sheet.scene.points || crisisEdition.locked || !reviravoltas.includes(name)) return false;
    sheet.scene.points--;
    if (data.has('eligible')) workspace.crisisEdition = { ...crisisEdition, pending: crisisEdition.pending + 1 };
    recordPlay(sheet, name + ' · 1 Ponto de Roteiro' + (data.has('eligible') ? ' · conta para a Crise' : ' · isento de Crise'));
    return true;
  },
};

document.addEventListener('submit', (event) => {
  const form = event.target;
  if(form.dataset.powerUsage){
    event.preventDefault();
    const rule=form.elements.rule.value;
    updateSheet(sheet=>{
      const item=sheet.powers.find(row=>row.id===form.dataset.powerUsage);
      if(!item||!sheet.homebrew||!availableUsageRules(sheet,item,calculate(sheet)).some(kind=>kind.id===rule)) return;
      if(rule==='ability') item.usageLimits.push({ability:'',when:''});
      else {
        item.usagePanels.push(rule);
        if(rule==='configuration') item.configurationActions=0;
        if(rule==='access'&&!linkedPowers(item).length) item.grantScope='all';
      }
    });
    return;
  }
  if(form.dataset.grantSwitch){
    event.preventDefault();
    const name=form.elements.configuration.value;
    if(!applyPlay((sheet,stats)=>updateGrantAccess(sheet,stats,form.dataset.grantSwitch,name)))
      toast('Escolha uma configuração diferente e confira as Ações disponíveis.');
    return;
  }
  if(form.id==='counter-form'){
    event.preventDefault();
    if(!form.reportValidity()) return;
    const {key,original}=form.dataset;
    const delta=form.elements.amount.valueAsNumber-Number(original);
    dialog.close();
    if(delta) stepTracker({key,delta});
    main.querySelector('.track-value[data-key="'+CSS.escape(key)+'"]')?.focus({preventScroll:true});
    return;
  }
  if(form.dataset.originForm){
    event.preventDefault();
    const data=new FormData(form);
    const ok=applyPlay((sheet,stats)=>{
      const env=sheet.scene.environment;
      if(form.dataset.originForm==='resist') return cloneTest(sheet,stats,Number(data.get('target')));
      if(form.dataset.originForm==='power') return cloneResolve(sheet,stats,data.get('key'),Number(data.get('grade')));
      const language=data.get('language')?.trim();
      if(!language||env.languages.includes(language)||!payAction(sheet,stats,1,0)) return false;
      env.languages.push(language);
      recordPlay(sheet,'Assimilação Tátil · '+language+' · 1 Ação');
    });
    if(!ok) toast('Confira a escolha, o Grau e as Ações disponíveis.');
    return;
  }
  const formId = form.getAttribute('id');
  if (formId==='build-plan') {
    event.preventDefault();
    const sheet=currentSheet();
    if (!sheet) return;
    const data=new FormData(form);
    const option=event.submitter?.name==='save' ? event.submitter.value : '';
    if (!option) {
      form.querySelector('[data-build-result]').innerHTML=buildResult(sheet,data);
      return;
    }
    const plan=planBuild(sheet,{tier:data.get('tier'),earned:data.get('earned'),tokens:data.getAll(option),goal:data.get('goal')});
    if (!plan.good) return;
    const draft=newSheet({...plan.next,id:uid(),name:(sheet.name||'Herói')+' · Evolução '+option,scene:{},favorite:false,
      updatedAt:new Date().toISOString(),createdAt:new Date().toISOString()});
    dialog.close();
    saveChange('characters',[...workspace.characters,draft]);
    navigate('/fichas?heroi='+encodeURIComponent(draft.id));
    return;
  }
  if (formId==='actor-form' || formId==='actor-damage') {
    event.preventDefault();
    const data=new FormData(form);
    const previous=workspace.editorActors.find(actor=>actor.id===form.dataset.actor);
    let actor;
    if (formId==='actor-damage') {
      if (!previous) return;
      actor=runActor(previous,{action:'damage',value:Number(data.get('raw')),
        rd:data.get('rd')===''?undefined:Number(data.get('rd')),condition:data.has('condition'),critical:data.has('critical')});
    } else {
      const raw=Object.fromEntries(data);
      const numbers=['det','defense','rd','initiative','current','marked'];
      for(const name of numbers) if(raw[name]===''||!(name in raw)) delete raw[name];
      const candidate=normalizeActor({...previous,...raw,classes:data.getAll('classes'),
        attr:Object.fromEntries(attributes.map(attr=>[attr,data.get(attr)])),ko:data.has('ko')});
      const fields=['name','kind','tier','classes','attr','area','det','defense','rd','initiative','attacks','powers','notes'];
      actor={...candidate,adapted:!!(previous?.adapted||previous?.source&&fields.some(field=>JSON.stringify(previous[field])!==JSON.stringify(candidate[field])))};
      if (actor.marked && actor.marked>=actorRules(actor).boxes) actor.ko=true;
    }
    if (!actor?.name) return;
    dialog.close();
    saveChange('editorActors',previous?workspace.editorActors.map(item=>item===previous?actor:item):[actor,...workspace.editorActors]);
    return;
  }
  if (formId==='table-consult') {
    event.preventDefault();
    form.querySelector('[data-consult-result]').innerHTML=consultResult(new FormData(form));
    return;
  }
  if (['editor-scene-form', 'editor-scene-edit'].includes(formId)) {
    event.preventDefault();
    const data = new FormData(form);
    const changes = {
      title: data.get('title'), consequence: data.get('consequence'), size: data.get('size'), integrity: data.get('integrity'),
      catastrophe: data.get('kind') === 'catastrophe', combat:data.get('kind')==='combat', target: data.get('target'), disaster: data.get('disaster'),
      impact: data.get('impact'), collateral: data.has('collateral'), tier: data.get('tier'), protocol: data.get('protocol'),
      template: data.has('keepReference') ? data.get('template') : '',
    };
    if (formId === 'editor-scene-edit') {
      const before = workspace.editorScenes.find((item) => item.id === form.dataset.scene);
      if (!before || !changes.title.trim()) return;
      const after = reviseEditorScene(before, { ...changes, clock: data.get('clock'), result: data.get('result') });
      dialog.close();
      saveChange('editorScenes', workspace.editorScenes.map((item) => item === before ? after : item));
    } else {
      const scene = normalizeEditorScene(changes);
      if (scene.title) saveChange('editorScenes', [scene, ...workspace.editorScenes]);
    }
    return;
  }
  if (formId === 'crisis-edit') {
    event.preventDefault();
    const fields = new FormData(form);
    dialog.close();
    saveChange('crisisEdition', normalizeCrisisEdition({
      ...workspace.crisisEdition, total: Number(fields.get('total')), pending: Number(fields.get('pending')), locked: fields.has('locked'),
    }));
    return;
  }
  if (formId !== 'combat-form') return;
  event.preventDefault();
  const operation = combatOperations[form.dataset.kind];
  if (!operation || !form.reportValidity()) return;
  const data = new FormData(form);
  try {
    if (applyPlay((sheet, stats) => operation(sheet, stats, data), ['correct', 'reset'].includes(form.dataset.kind))) {
      dialog.close();
      const notice={scene:'Cena encerrada.',reset:'Mesa reiniciada.',edition:'Nova Edição iniciada.',correct:'Ajustes salvos.'}[form.dataset.kind];
      if(notice) toast(notice+' Você pode desfazer no painel de mesa.');
    }
    else toast(form.dataset.kind==='effect'?
      'Confira se já existe um efeito com esse nome, fonte e finalidade. Edite o efeito existente ou identifique a outra fonte.':
      'Confira as Ações, a Determinação e os usos disponíveis.');
  } catch {
    toast('A operação não pôde ser concluída. Confira o histórico antes de repetir.');
  }
});

function editActor(actor) {
  openDialog(actor?'Editar ficha do Editor':'Criar ficha do Editor','<form id="actor-form" data-actor="'+esc(actor?.id)+'">'+
    actorFields(actor,workspace.editorScenes)+'<button type="submit" class="btn primary">Salvar ficha</button></form>');
}

const actions = {
  'build-plan': () => {
    const sheet=currentSheet();
    if (sheet) openDialog('Planejar evolução',buildFields(sheet));
  },
  'remove-power-usage': ({id,rule})=>updateSheet(sheet=>{
    const item=sheet.powers.find(row=>row.id===id);
    if(!sheet.homebrew||!item) return;
    if(/^ability-\d+$/.test(rule)){
      item.usageLimits.splice(Number(rule.slice(8)),1);
      return;
    }
    if(!item.usagePanels.includes(rule)) return;
    item.usagePanels=item.usagePanels.filter(panel=>panel!==rule);
    if(rule==='access'){
      item.grantCondition='';
      item.grantActions=0;
      item.grantScope='grants';
      delete sheet.scene.customGrantStates[id];
    }
    if(rule==='configuration'){
      item.configurationActions=null;
      item.configureOnce=false;
      delete sheet.scene.grantConfigurations[id];
      sheet.scene.grantSwitches=sheet.scene.grantSwitches.filter(row=>row!==id);
    }
    if(rule==='offense') item.offenseBlockedWhen='';
    if(rule==='written') item.usageNote='';
    if(rule==='dependency') item.requiredEquipped='';
  },true,true),
  'scene-grant': ({id}) => applyPlay((sheet,stats)=>updateGrantAccess(sheet,stats,id)),
  'scene-flight': () => applyPlay(sheet=>{
    sheet.scene.airborne=!sheet.scene.airborne;
    recordPlay(sheet,sheet.scene.airborne?'Em voo':'Em solo');
  }),
  'scene-block-power': ({id}) => applyPlay(sheet=>{
    if (!calculate(sheet).powerRows.some(row=>row.key===id)) return false;
    const blocked=sheet.scene.blockedPowers;
    sheet.scene.blockedPowers=blocked.includes(id)?blocked.filter(key=>key!==id):[...blocked,id];
    recordPlay(sheet,powerById[id].name+(blocked.includes(id)?' · voltou a estar disponível':' · suspenso nesta Cena'));
  }),
  'scene-edit-effect': ({id})=>openCombatDialog({id:'effect',effectId:id}),
  'scene-end-effect': ({id}) => applyPlay(sheet=>{
    sheet.scene.effects=sheet.scene.effects.filter(effect=>effect.id!==id);
  }),
  'editor-actor-new': () => editActor(),
  'editor-actor-book': ({id}) => {
    const actor=actorFromBook(publishedActors.find(entry=>entry.id===id));
    if (actor) saveChange('editorActors',[actor,...workspace.editorActors]);
  },
  'editor-actor': ({id,value}) => {
    const actor=workspace.editorActors.find(item=>item.id===id);
    if (!actor) return;
    if (value==='edit') return editActor(actor);
    if (value==='damage') {
      openDialog('Dano em '+actor.name,'<form id="actor-damage" data-actor="'+esc(id)+'">'+
        '<label class="field">Dano bruto<input type="number" name="raw" min="0" max="100000" required></label>'+
        '<label class="field">RD deste ataque<input type="number" name="rd" min="0" max="1000" value="'+actor.rd+'"></label>'+
        '<label class="checkbox"><input type="checkbox" name="condition"> Absorver dano de ataque marcando Condição</label>'+
        '<label class="checkbox"><input type="checkbox" name="critical"> Foi uma Página Dupla de Ataque</label>'+
        '<button type="submit" class="btn primary">Aplicar Dano</button></form>');
      return;
    }
    if (value==='delete') return saveChange('editorActors',workspace.editorActors.filter(item=>item!==actor));
    const next=runActor(actor,value.startsWith('extra-')?{action:'extra',hero:Number(value.slice(6))}:{action:value});
    if (next!==actor) saveChange('editorActors',workspace.editorActors.map(item=>item===actor?next:item));
  },
  undo: ({ scope }) => {
    if (!canUndo(scope)) return;
    const entry = undos.get(scope);
    undos.delete(scope);
    entry.restore();
    if (!persist()) toast('O navegador não conseguiu salvar a restauração.');
    else toast('Alteração desfeita.');
    render();
  },
  'editor-template': ({ id }) => {
    const form = main.querySelector('#editor-scene-form');
    if (!form || !Object.hasOwn(editorTemplates, id)) return;
    for (const [key, value] of Object.entries(editorTemplates[id])) form.elements.namedItem(key).value = value;
    form.elements.kind.value = 'catastrophe';
    form.elements.kind.dispatchEvent(new Event('change', { bubbles: true }));
    form.elements.template.value = id;
    form.elements.keepReference.checked = true;
    form.querySelector('[data-template-source]').hidden = false;
    form.elements.title.focus();
  },
  'editor-scene': ({ id, value }) => {
    const scene = workspace.editorScenes.find((item) => item.id === id);
    if (!scene) return;
    if (value==='rodada' && scene.combat) {
      const active=workspace.editorActors.filter(actor=>actor.scene===scene.id);
      if (active.length) saveChange('editorActors',workspace.editorActors.map(actor=>active.includes(actor)?runActor(actor,{action:'round'}):actor));
      else toast('Vincule uma ficha à Cena em Ameaças e Legados.');
    } else if (value === 'editar') {
      openDialog('Editar Cena', '<form id="editor-scene-edit" data-scene="' + esc(id) + '">' + editorSceneFields(scene) +
        '<div class="button-row"><button type="submit" class="btn primary">Salvar Cena</button></div></form>');
    } else if (value === 'excluir') {
      saveChange('editorScenes', workspace.editorScenes.filter((item) => item !== scene));
    } else {
      const next = resolveEditorScene(scene, value);
      if (next !== scene) saveChange('editorScenes', workspace.editorScenes.map((item) => item === scene ? next : item));
    }
  },
  'edit-crisis': () => {
    const { total, pending, locked } = workspace.crisisEdition;
    openDialog('Editar contagem e Crise', '<form id="crisis-edit"><div class="form-grid two">' +
      '<label class="field">Pontos já checados nesta Edição<input type="number" min="0" required name="total" value="' + total + '"></label>' +
      '<label class="field">Pontos pendentes desta Cena<input type="number" min="0" required name="pending" value="' + pending + '"></label></div>' +
      '<label class="checkbox"><input type="checkbox" name="locked"' + (locked ? ' checked' : '') + '> Crise ativa</label>' +
      '<p class="fine muted">Ajusta o contador da mesa. O saldo registrado em cada ficha pode ser corrigido em Acompanhar.</p>' +
      '<div class="button-row"><button type="submit" class="btn primary">Salvar ajustes</button></div></form>');
  },
  'reset-crisis': () => saveChange('crisisEdition', resetCrisisEdition(workspace.crisisEdition)),
  'remove-crisis-log': ({ index }) => saveChange('crisisEdition', {
    ...workspace.crisisEdition, log: workspace.crisisEdition.log.filter((_, i) => i !== Number(index)),
  }),
  'clear-crisis-log': () => saveChange('crisisEdition', { ...workspace.crisisEdition, log: [] }),
  'clear-direct-crisis': () => {
    state.crisis = [];
    main.querySelector('#crisis-result').replaceChildren();
    main.querySelector('[data-action="clear-direct-crisis"]').hidden = true;
  },
  'check-crisis': () => {
    const spent = main.querySelector('#crisis-spent');
    if (!spent?.validity.valid) return;
    try {
      const updated = checkCrisis(workspace.crisisEdition, Number(spent.value));
      if (updated === workspace.crisisEdition) return;
      saveChange('crisisEdition', updated);
      const focus = updated.locked ? '[data-action="next-crisis-edition"]' : '#crisis-spent';
      main.querySelector(focus)?.focus({ preventScroll: true });
    } catch {
      toast('Faça a checagem com um d6 na mesa. Se disparar uma Crise, role também o d20.');
    }
  },
  'next-crisis-edition': () => {
    saveChange('crisisEdition', nextCrisisEdition(workspace.crisisEdition));
    main.querySelector('#crisis-spent')?.focus({ preventScroll: true });
  },
  'roll-crisis': () => {
    const output = main.querySelector('#crisis-result');
    if (!output) return;
    try {
      state.crisis = rollCrisis();
      output.innerHTML = crisisResult(state.crisis);
      main.querySelector('[data-action="clear-direct-crisis"]').hidden = false;
    } catch {
      toast('O navegador não disponibilizou a fonte aleatória. Faça a rolagem com um d20 na mesa.');
    }
  },
  'transfer-data': () => beginTransfer(workspace, toast),
  draw: makeDraw,
  category: ({ id }) => {
    if (id !== 'all' && !Object.hasOwn(categoryById, id)) return;
    if (random.category !== id) random.result = '';
    random.category = id;
    render();
    main.querySelector('[data-action="category"][data-id="' + id + '"]')?.focus({ preventScroll: true });
  },
  'random-scope': ({ scope }) => {
    workspace.randomScope = scope;
    random.result = '';
    persist();
    render();
    main.querySelector('[data-action="random-scope"][data-scope="' + scope + '"]')?.focus({ preventScroll: true });
  },
  'random-archive': ({ id }) => { random.archive = id; render(); },
  'random-show': ({ id }) => { if (dcById[id]) { random.result = id; render(); revealResult(); } },
  'clear-random-result': () => { random.result = ''; render(); },
  'remove-random-entry': ({ id }) => {
    const key = random.archive === 'saved' ? 'bookmarks' : 'history';
    saveChange(key, workspace[key].filter((item) => item !== id));
  },
  'clear-random-archive': () => saveChange(random.archive === 'saved' ? 'bookmarks' : 'history', []),
  bookmark: ({ id }) => {
    const saved = workspace.bookmarks.includes(id);
    saveChange('bookmarks', saved ? workspace.bookmarks.filter((key) => key !== id) : [id, ...workspace.bookmarks]);
    toast(saved ? 'Referência removida dos salvos.' : 'Referência salva.');
  },
  stage: ({ id }) => {
    workspace.draft.active = id;
    persist();
    render();
    main.querySelector('#wheel-heading')?.focus({ preventScroll: true });
  },
  'next-stage': () => {
    const next = nextRouletteStage(workspace.draft);
    if (!next) return;
    workspace.draft.active = next.id;
    persist();
    render();
    main.querySelector('#wheel-heading')?.focus({ preventScroll: true });
  },
  lock: ({ id }) => {
    const draft = workspace.draft;
    if (!draft.picks[id]) return;
    const locks = draft.locks.includes(id) ? draft.locks.filter((key) => key !== id) : [...draft.locks, id];
    setDraft({ ...draft, locks });
  },
  'clear-reference': () => setDraft({ ...workspace.draft, ref: '' }),
  'clear-stage': ({ id }) => {
    if (!Object.hasOwn(workspace.draft.picks, id)) return;
    const picks = { ...workspace.draft.picks };
    delete picks[id];
    setDraft({ ...workspace.draft, picks });
  },
  'reset-concept': () => {
    setDraft({ ...workspace.draft, active: 'origin', picks: {}, locks: [] });
    main.querySelector('#wheel-heading')?.focus({ preventScroll: true });
  },
  'spin-all': () => spin(true),
  'spin-one': () => spin(false),
  'wheel-options': wheelOptions,
  'pick-option': ({ id }) => {
    const draft = workspace.draft;
    const next = settle(draft, draft.active, id);
    if (!next) return;
    dialog.close();
    finishSpin(next, false);
  },
  'concept-sheet': () => {
    const sheet = conceptToSheet(workspace.draft);
    if (sheet) addSheet(sheet, false, suggestedSheetStep(sheet));
  },
  'open-sheet': ({ id, mode }) => openSheet(id,mode),
  'new-sheet': () => addSheet(newSheet()),
  'table-jump': ({id}) => {
    const selector = {turn:'[data-field="scene.mode"]',roll:'[data-id="attack"]',health:'[data-condition]',manage:'[data-scene-flow]',notes:'[data-field="notes"]'}[id];
    const panel = main.querySelector('[data-stage="play"] .editor-content '+selector)?.closest('.sheet-section');
    if (!panel) return;
    const heading=panel.querySelector('h2');
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    panel.scrollIntoView({block:'start'});
  },
  'sheet-tab': ({ id, resource, target }) => showSheetStep(id, resource, target),
  'close-dialog': () => dialog.close(),
  'open-catalog': ({ list }) => openCatalog(list),
  'power-reference': ({ id }) => powerReference(id),
  'add-row': ({ list, id }) => addRow(list, id ?? ''),
  'remove-row': ({ list, id }) => {
    if (!Object.hasOwn(collections, list)) return;
    updateSheet((sheet) => {
      removeLinkedPurchase(sheet,list,id);
      if (list === 'powers' && sheet.freePower!=='sem-beneficio' && !calculate(sheet).powerRows.some((item) => item.key === sheet.freePower)) sheet.freePower = '';
    }, true, true);
  },
  portrait: () => chooseFile('image/jpeg,image/png,image/webp,image/gif', importPortrait),
  'remove-portrait': () => updateSheet((sheet) => { sheet.portrait = ''; }, true, true),
  'remove-sheet-reference': ({ id }) => updateSheet((sheet) => {
    sheet.inspiration = sheet.inspiration.filter((item) => item !== id);
  }, true, true),
  'clear-personal-limit': () => updateSheet((sheet) => {
    sheet.limitChoice = '';
    sheet.limitName = '';
    sheet.limitType = '';
    sheet.limitNote = '';
  }, true, true),
  'import-sheet': () => chooseFile('.json,application/json', importFile),
  'import-choice': ({all}) => {
    if(state.modal?.type!=='import') return;
    const {imported}=state.modal;
    const selected=imported[dialog.querySelector('#import-character').selectedIndex];
    if(!selected) return;
    dialog.close();
    importCharacters(all==='true'?imported:[selected]);
  },
  'export-all': () => downloadJson(workspace.characters, 'torre-de-vigilancia-fichas'),
  'export-one': ({id}) => {
    const sheet = id ? workspace.characters.find(item=>item.id===id) : currentSheet();
    if (sheet) downloadJson([sheet], slug(sheet.name) || 'ficha-de-heroi');
  },
  favorite: () => updateSheet((sheet) => { sheet.favorite = !sheet.favorite; }),
  duplicate: () => {
    const sheet = currentSheet();
    if (!sheet) return;
    const now = new Date().toISOString();
    addSheet(newSheet({ ...sheet, id: uid(), name: (sheet.name || 'Herói') + ' (cópia)', favorite: false, createdAt: now, updatedAt: now }));
  },
  'delete-sheet': () => {
    const sheet = currentSheet();
    if (!sheet) return;
    openDialog('Excluir ficha', '<p>Excluir ' + esc(sheet.name || 'este herói') + ' do arquivo deste navegador?</p><div class="button-row">' +
      button('Cancelar', 'close-dialog', null, 'btn') + button('Excluir ficha', 'confirm-delete', 'trash', 'btn danger-btn') + '</div>');
  },
  'confirm-delete': () => {
    const sheet = currentSheet();
    if (!sheet) return;
    workspace.characters = workspace.characters.filter((item) => item.id !== sheet.id);
    undos.set('deletedSheet', {
      valid: () => !workspace.characters.some((item) => item.id === sheet.id),
      restore: () => { workspace.characters.unshift({ ...sheet, updatedAt: new Date().toISOString() }); },
    });
    workspace.activeId = '';
    persist();
    navigate('/fichas', true);
  },
  'download-pdf': async () => {
    const sheet=currentSheet();
    const control=main.querySelector('[data-action="download-pdf"]');
    const preview=main.querySelector('.document-view .print-sheet');
    if(!sheet || !control || !preview || sheetIssues(sheet).length) return;
    const label=control.querySelector('span');
    control.disabled=true;
    label.textContent='Preparando PDF…';
    let timer;
    try {
      const timeout=new Promise((_,reject)=>{timer=setTimeout(reject,45000)});
      const blob=await Promise.race([sheetPdf(preview),timeout]);
      if(control.isConnected) downloadBlob(blob,(slug(sheet.name)||'ficha-de-heroi')+'.pdf');
    }catch{
      if(control.isConnected) toast('Não foi possível gerar o PDF. Tente novamente ou use Imprimir e escolha Salvar como PDF.');
    }finally{
      clearTimeout(timer);
      label.textContent='Baixar PDF';
      control.disabled=false;
    }
  },
  print: async () => {
    const id = currentSheet()?.id;
    if (!(await checkVersion()) || route()!=='/fichas' || currentSheet()?.id!==id || dialog.open) return;
    const sheet = currentSheet();
    if (!sheet || sheetIssues(sheet).length) { showSheetStep('review'); return; }
    printArea.innerHTML = printableSheet(sheet);
    await Promise.allSettled([document.fonts.ready,...Array.from(printArea.querySelectorAll('img'),img=>img.decode())]);
    if(currentSheet()?.id!==id || route()!=='/fichas') return;
    window.print();
  },
  'edit-counter': editCounter,
  'counter-preset': ({value})=>{dialog.querySelector('#counter-form input').value=value;},
  'clear-notes': ()=>{
    if(!currentSheet()?.notes) return;
    openDialog('Limpar anotações?', '<p>Isso apaga apenas o texto das anotações deste herói.</p><div class="button-row">'+button('Cancelar','close-dialog',null,'btn')+button('Limpar','confirm-notes',null,'btn danger')+'</div>');
  },
  'confirm-notes': ()=>{dialog.close();updateSheet(sheet=>{sheet.notes='';},true,true);},
  track: stepTracker,
  turn: () => { if(applyPlay(sheet=>beginCombatTurn(sheet))) toast('Seu turno começou. Ações renovadas.'); },
  'combat-dialog': openCombatDialog,
  'origin-action': ({id})=>applyPlay((sheet,stats)=>{
    if(id==='damage') return cloneResolve(sheet,stats);
    if(id==='external') sheet.scene.environment.tests++;
    if(id==='restore') changeEnvironment(sheet,id);
  }),
  'combat-round': () => { if(applyPlay(beginCombatRound)) toast('Rodada iniciada. Use Novo turno quando chegar sua vez.'); },
  'combat-ability': ({ id }) => applyPlay((sheet, stats) => useCombatAbility(sheet, stats, id)),
  'combat-gadget': ({ id }) => applyPlay((sheet, stats) => useGadget(sheet, stats, id)),
  'drop-gadget': ({ id }) => applyPlay((sheet) => {
    sheet.scene.pocket = sheet.scene.pocket.filter((item) => item !== id);
  }),
  'clear-combat-log': () => applyPlay((sheet) => { sheet.scene.log = []; }),
  'remove-combat-log': ({ index }) => applyPlay((sheet) => {
    sheet.scene.log = sheet.scene.log.filter((_, i) => i !== Number(index));
  }),
  'clear-statuses': () => applyPlay((sheet) => {
    sheet.scene.statuses = [];
    sheet.scene.status = '';
    sheet.scene.confusion = 0;
  }),
  'clear-conditions': () => applyPlay((sheet) => markConditions(sheet, 0)),
  'combat-almost': () => applyPlay(useAlmost),
  'combat-immortal': () => applyPlay((sheet) => {
    if (!sheet.scene.immortalOffered || !sheet.scene.conditions.includes('K.O.')) return false;
    sheet.scene.immortalPending = !sheet.scene.immortalPending;
  }),
  recover: openRecovery,
  'roll-recovery': () => {
    const form = recoveryForm();
    if (!form) return;
    form.field.value = Array.from({ length: form.count }, () => randomIndex(form.die) + 1).reduce((sum, die) => sum + die, 0);
    refreshRecovery();
  },
  'apply-recovery': () => {
    const form = recoveryForm();
    if (!form) return;
    const result = structuredClone(form.sheet);
    if (!recoverDetermination(result, form.stats, form.count, form.total)) return;
    dialog.close();
    updateSheet((sheet) => { sheet.scene = result.scene; }, true, true);
    toast('Recuperação aplicada.');
  },

  interlude: openInterlude,
  'apply-interlude': ({ id }) => {
    if (!['completo', 'interrompido', 'cura'].includes(id)) return;
    const uv=dialog.querySelector('#interlude-uv')?.checked;
    dialog.close();
    applyPlay((sheet,stats) => applyInterlude(sheet,stats,id,uv));
    toast('Interlúdio registrado.');
  },
};

document.addEventListener('click', (event) => {
  const control = event.target.closest('[data-action]');
  if (control && actions[control.dataset.action]) {
    if (!control.disabled && !state.busy) {
      actions[control.dataset.action](control.dataset);
      if (!control.isConnected && document.activeElement === document.body) {
        const selector = Object.entries(control.dataset).map(([key, value]) =>
          '[data-' + key.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase()) + '="' + CSS.escape(value) + '"]').join('');
        main.querySelector(selector + ':enabled')?.focus({ preventScroll: true });
      }
    }
    return;
  }
  const anchor = event.target.closest('a[href]');
  if (!anchor || anchor.target === '_blank' || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
  const href = anchor.getAttribute('href');
  if (['#dado-de-crise', '#mesa-do-editor', '#resolver-na-mesa', '#fichas-do-editor'].includes(href) && route() === '/manual') {
    const search = main.querySelector('#manual-find');
    search.value = '';
    findManual('');
  }
  if (!href.startsWith('/') || href.startsWith('//') || !routes.has(new URL(anchor.href).pathname)) return;
  event.preventDefault();
  navigate(href);
});

function updateField(control, fullRender) {
  const sheet = currentSheet();
  const path = control.dataset.field?.split('.');
  if (!sheet || !path?.length) return;
  const raw = control.type === 'checkbox' ? control.checked : control.multiple ?
    [...control.selectedOptions].map((item) => item.value) : control.value;
  updateSheet((next) => {
    if(path[0]==='limitChoice'){
      next.limitChoice=raw;
      next.limitName=raw==='custom'?'':raw;
      next.limitNote=next.limitType='';
      return;
    }
    if(path[0]==='freePower'){ chooseKitPower(next,raw); return; }
    if(['knowledge','traits'].includes(path[0]) && path[1]?.startsWith('grant-') && !next[path[0]].some(t=>t.id===path[1])){
      const key=path[1].slice(6);
      if(calculate(next).gifts[path[0]].has(key)) next[path[0]].push({key,id:path[1],answers:{},note:''});
    }
    if(path[0]==='powers' && path[1]?.startsWith('origin-') && !next.powers.some(t=>t.id===path[1])){
      const grant=calculate(next).powerRows.find(t=>t.granted && t.id===path[1]);
      if(grant) next.powers.push(normalizeRow(grant));
    }
    let target = next;
    let field = path[0];
    if (path.length === 2) [target, field] = [next[path[0]], path[1]];
    if (path.length >= 3) {
      target = (path[0]==='temporary'?next.scene.environment.temporary:next[path[0]]).find((item) => item.id === path[1]);
      field = path[2];
    }
    if(target && path.length===4 && field==='answers' && /^[a-z][a-zA-Z0-9]{0,32}$/.test(path[3])){
      if(['magic','sense'].includes(path[3]) && target.answers[path[3]]!==raw) target.choices=[];
      if(path[3]==='model' && raw!=='custom') target.name=target.weaponType='';
      if(path[3]==='weaponId') target.answers.subject='';
      target.answers[path[3]]=raw;
      return;
    }
    if(target&&path.length===5&&field==='usageLimits'){
      target=target.usageLimits[Number(path[3])];
      field=path[4];
    }
    if (target && path.length === 5 && field === 'choices') {
      const slot = integer(path[3], 0, 14);
      target.choices[slot] ??= { key: '', detail: '' };
      target = target.choices[slot];
      field = path[4];
    }
    if (!target || !Object.hasOwn(target, field)) return;
    if (field === 'archetype' && raw !== next.archetype) next.skills = [];
    if (field === 'key' && path.length === 5 && raw !== target.key) target.detail = '';
    if(field==='embeddedPower' && target.embeddedPower!==raw){
      target.choices=[]; target.answers={}; target.damageAttribute='';
    }
    if(field==='grade' && path[0]==='powers' && Number(raw)<target.grade){
      const count=choiceCount(selectionPower(target).key,Number(raw));
      if(count) target.choices=target.choices.slice(0,count);
    }
    if(field==='origin' && target.origin==='mitico' && raw!=='mitico' && !target.limitName) target.limitType='';
    if (path[0]==='powers'&&['note','approvedLimitations','limited'].includes(field)&&target[field]!==raw) target.limitationDecision='';
    if(field==='grantCondition'&&target[field]!==raw) delete next.scene.customGrantStates[target.id];
    target[field] = raw;
    if (field === 'equipped' && raw) makeEquipped(next, path[0], target);
    if(['equipped','requiredEquipped','grantScope','grantCondition'].includes(field)&&next.homebrew&&next.powers.some(p=>p.requiredEquipped||p.grantScope==='all'&&p.grantCondition)&&next.scene.current!=null){
      const max=combatValues(normalizeSheet(next)).maxDeterm;
      if(max<combatValues(sheet).maxDeterm) next.scene.current=Math.min(next.scene.current,max);
    }
    if (field==='approvedAccess' && !raw && next.freePower===target.key && !inOriginKit(next,powerById[target.key])) next.freePower='';
    if (field === 'origin' && !inOriginKit(next, powerById[next.freePower]) &&
        !(next.homebrew && next.powers.some(row=>row.key===next.freePower && row.approvedAccess))) next.freePower = '';
  }, fullRender);
  if (fullRender) main.querySelector('[data-field="' + CSS.escape(control.dataset.field) + '"]')?.focus({ preventScroll: true });

}

function findManual(query) {
  const reader = main.querySelector('#manual-reader');
  const lookup = main.querySelector('#manual-results');
  const words = query.trim().split(/\s+/).filter(Boolean);
  const active = words.length > 0;
  reader.hidden = active;
  lookup.hidden = !active;
  if (!active) return;

  const matches = [];
  const quickTitles = new Set();
  function add(title, text, content) {
    if (!words.every((word) => queryMatches(text, word))) return false;
    const score = queryMatches(title, query) ? 2 : Number(words.every((word) => queryMatches(title, word)));
    matches.push({ score, content });
    return true;
  }
  for (const entry of reader.querySelectorAll('[data-manual-record]')) {
    const title = entry.dataset.manualRecord;
    const matched = add(title, entry.textContent, () => {
      const result = entry.cloneNode(true);
      result.removeAttribute('id');
      const details = result.querySelector('details');
      if (details && words.some((word) => !queryMatches(title, word))) details.open = true;
      return result;
    });
    if (matched) quickTitles.add(slug(title));
  }
  for (const { title, body, id } of masterManual.records) {
    if (quickTitles.has(slug(title))) continue;
    add(title, title + ' ' + body, () => {
      const result = document.createElement('article');
      result.className = 'manual-rule';
      result.innerHTML = '<h3>' + esc(title) + '</h3><p>' +
        esc(body.length > 370 ? body.slice(0, 367).trimEnd() + '…' : body) +
        '</p><a href="/manual?leitura=completa#' + encodeURIComponent(id) + '">Ver no manual mestre</a>';
      return result;
    });
  }
  matches.sort((a, b) => b.score - a.score);
  const shown = matches.slice(0, 40);
  lookup.querySelector('#manual-match-count').textContent = matches.length ?
    matches.length + (matches.length === 1 ? ' resultado' : ' resultados') +
      (shown.length < matches.length ? ' · refine a busca para ver outros trechos' : '') : 'Nenhum resultado.';
  lookup.querySelector('#manual-matches').replaceChildren(...shown.map(({ content }) => content()));
}

document.addEventListener('input', (event) => {
  const control = event.target;
  if(control.form?.dataset.kind==='attack' && (control.name==='modifier'||/^(roll|damage)-(advantage|disadvantage)$/.test(control.name)))
    updateAttackPreview(control.form,currentSheet());
  if(control.name==="quantity" && control.form?.dataset.kind==="action") updateActionFields(control.form,currentSheet(),false);
  if (control.form?.id==='table-consult' && control.name.startsWith('consult-')) updateConsultEdges(control.form);
  if (control.id==='actor-query') {
    main.querySelector('#actor-catalog').innerHTML=publishedActorRows(control.value);
    return;
  }
  if (control.id === 'manual-find') {
    findManual(control.value);
    return;
  }
  if (control.id === 'crisis-spent') {
    main.querySelector('[data-action="check-crisis"]').disabled =
      !control.validity.valid || Number(control.value) + workspace.crisisEdition.pending === 0;
    return;
  }
  if (control.id === 'manual-query') {
    let count = 0;
    const query = control.value.trim();
    for (const group of main.querySelectorAll('.manual-group')) {
      let matches = 0;
      for (const entry of group.querySelectorAll('.manual-entry')) {
        entry.hidden = !queryMatches(entry.textContent, query);
        if (!entry.hidden) matches++;
      }
      group.hidden = matches === 0;
      group.open = query !== '' && matches > 0;
      count += matches;
    }
    document.querySelector('#manual-empty').hidden = count > 0;
    return;
  }
  if (control.id === 'wheel-query') {
    dialog.querySelector('#wheel-results').innerHTML = wheelOptionRows(workspace.draft, control.value);
    return;
  }
  if (control.id === 'recovery-total') {
    refreshRecovery();
    return;
  }
  if(control.form?.dataset.kind==='test' && ['context','attribute'].includes(control.name)){
    const {context,attribute}=control.form.elements;
    const locked=situationAttribute(context?.value);
    if(locked && locked!==attribute.value){
      attribute.value=locked;
      attribute.dispatchEvent(new Event('input',{bubbles:true}));
    }
    for(const opt of attribute.options) opt.disabled=!!locked&&opt.value!==locked;
  }
  if(control.name==='context' && control.form?.id==='combat-form' && ['track','search','wild'].includes(control.value)){
    const attr=control.form.elements.attribute;
    if(control.value==='search'||attr.value!=='Agilidade'||control.value==='track'&&currentSheet().origin!=='meta-animal'){
      attr.value='Mente';
      attr.dispatchEvent(new Event('input',{bubbles:true}));
    }
  }
  if(control.name==='attribute' && dialog.contains(control)){
    const current=currentSheet();
    const difficulty=control.form.elements.difficulty;
    difficulty.innerHTML=tensionOptions(current.tier,combatValues(current).attrs[control.value]);
    const group=dialog.querySelector('.mind-options');
    if(group) group.hidden=group.disabled=control.value!=='Mente';
  }
  if(control.form?.dataset.kind==='test') updateTestPreview(control.form,currentSheet());
  if (control.id === 'catalog-query' && state.modal?.type === 'catalog') {
    const list=dialog.querySelector('#catalog-results');
    list.innerHTML=libraryRows(state.modal.list,control.value,currentSheet());
    list.scrollTop=0;
    return;
  }
  if (control.dataset.field && ['text', 'number', 'textarea'].includes(control.type)) updateField(control, false);
});

document.addEventListener('change', (event) => {
  const control = event.target;
  if(control.form?.dataset.originForm==='power' && control.name==='key'){
    const grade=control.form.elements.grade;
    grade.disabled=!control.value;
    const max=powerById[control.value]?.max??100;
    grade.replaceChildren(...Array.from({length:max},(_,i)=>new Option(String(i+1),String(i+1))));
    if(max>1) grade.prepend(new Option('Escolha o Grau','',false,true));
    return;
  }
  if(control.dataset.environment){
    applyPlay((sheet,stats)=>{
      const key=control.dataset.environment;
      if(!changeEnvironment(sheet,key,control.value)) return false;
      if(key==='sister' && sheet.scene.current!=null && sheet.scene.current>0)
        setCurrentDetermination(sheet,stats.currentDeterm,Math.max(0,sheet.scene.current+combatValues(sheet).maxDeterm-stats.maxDeterm));
    });
    return;
  }
  if (control.form?.id==='table-consult') updateConsult(control.form);
  if (control.form?.dataset.kind==='test' && control.name==='difficulty' && control.value)
    control.form.elements.target.value=control.value;
  if(control.name==='rdMode' && control.form?.id==='combat-form')
    control.form.querySelector('[data-rd-custom]').hidden=control.value!=='custom';
  if(control.name==='quantity' && control.form?.dataset.kind==='action') updateActionFields(control.form,currentSheet(),false);
  if(control.name==='preset' && control.form?.id==='combat-form') updateActionFields(control.form,currentSheet());
  if(control.name==='id' && control.form?.dataset.kind==='attack') {
    const form=control.form;
    const attack=attackOptions(currentSheet(),combatValues(currentSheet())).find(a=>a.id===control.value);
    if (!attack) return;

    const required=attack.required||1;
    for(const opt of form.elements.actions.options) {
      opt.disabled=!!attack.det && Number(opt.value)!==required;
      if(opt.value==='2') opt.textContent=attack.required?'2 · Custo do Poder':'2 · Concentrado';
    }
    if(attack.det || form.elements.actions.dataset.fixed) form.elements.actions.value=String(required);
    form.elements.actions.dataset.fixed=attack.required?'yes':'';
    for(const [key,ids] of [['precise',['natural','unarmed']],['powerful',['natural','unarmed','instant']],['reroll',['natural']]]){
      const input=form.elements.namedItem(key);
      if(input) input.disabled=key==='powerful'?!attack.melee:!ids.includes(control.value);
    }
  }
  if(control.form?.dataset.kind==='attack') updateAttackPreview(control.form,currentSheet());
  if(control.form?.dataset.kind==='test') updateTestPreview(control.form,currentSheet());
  if (control.name === 'kind' && ['editor-scene-form', 'editor-scene-edit'].includes(control.form?.id)) {
    const catastrophe = control.value === 'catastrophe';
    control.form.querySelector('[data-catastrophe-fields]').hidden = !catastrophe;
    control.form.querySelector('[data-rescue-collateral]').hidden = catastrophe;
    return;
  }
  if (control.id === 'sheet-step') showSheetStep(control.value);
  else if (control.id === 'recovery-cost') {
    dialog.querySelector('#recovery-total').value = '';
    refreshRecovery();
  }
  else if (control.dataset.draft) changeDraft(control.dataset.draft, control.type === 'checkbox' ? control.checked : control.value);
  else if (control.dataset.field && (['select-one', 'select-multiple', 'checkbox'].includes(control.type)||/\.(?:approvedGrade|grantCondition)$/.test(control.dataset.field))) updateField(control, true);
  else if (control.dataset.skill) {
    const skill = control.dataset.skill;
    const sheet = currentSheet();
    if (control.checked && sheet.skills.length >= archetypeSlots(sheet)) {
      control.checked = false;
      toast('Você já selecionou todas as Habilidades disponíveis para este Tier.');
      return;
    }
    updateSheet((next) => {
      next.skills = control.checked ? [...next.skills, skill] : next.skills.filter((item) => item !== skill);
    }, true);
    main.querySelector('[data-skill="' + CSS.escape(skill) + '"]')?.focus({ preventScroll: true });
  } else if (control.dataset.condition) {
    const condition = control.dataset.condition;
    if (!conditions.includes(condition)) return;
    applyPlay((sheet) => conditionAt(sheet, condition, control.checked));
    main.querySelector('[data-condition="' + CSS.escape(condition) + '"]')?.focus({ preventScroll: true });
  } else if (statuses.includes(control.dataset.status)) {
    const status = control.dataset.status;
    const active = currentSheet();
    const stats = active && combatValues(active);
    if (control.checked && status === 'Exausto' && stats?.powerGrade('autossustento') >= 3) {
      control.checked = false;
      toast('Autossustento Grau 3 torna o herói imune a Exausto.');
      return;
    }
    if (control.checked && status === 'Assustado' && active && hasTrait(active, stats, 'moral-de-aco')) {
      control.checked = false;
      toast('Moral de Aço torna o herói imune a Assustado.');
      return;
    }
    applyPlay((sheet) => {
      const set = new Set(sheet.scene.statuses);
      if (control.checked) set.add(status);
      else set.delete(status);
      sheet.scene.statuses = [...set];
      sheet.scene.actions = Math.min(sheet.scene.actions, actionsForTurn(sheet));
    });
    main.querySelector('[data-status="' + CSS.escape(status) + '"]')?.focus({ preventScroll: true });
  }
});

document.addEventListener('reset', (event) => {
  const form = event.target;
  if (form.id !== 'editor-scene-form') return;
  form.querySelector('[data-catastrophe-fields]').hidden = true;
  form.querySelector('[data-rescue-collateral]').hidden = false;
  form.querySelector('[data-template-source]').hidden = true;
});

window.addEventListener('pageshow', event => {
  if (event.persisted && state.saved && route() === '/fichas' && currentSheet()) {
    const latest = loadWorkspace();
    const id = currentSheet().id;
    if (latest.characters.some(sheet => sheet.id === id)) {
      workspace.characters = latest.characters;
      workspace.crisisEdition = latest.crisisEdition ?? loadCrisisEdition();
      state.tab = restoredStep(currentSheet());
      render();
    }
  }
  reconcileSheet();
});
window.addEventListener('popstate', () => {
  cancelSpin();
  if (route() === '/fichas' && currentSheet()) state.tab = restoredStep(currentSheet());
  render();
  reconcileSheet();
  if (location.hash) scrollToSection();
});
window.addEventListener('beforeprint', () => {
  const sheet = currentSheet();
  if (route() === '/fichas' && sheet && !printArea.childElementCount) printArea.innerHTML = printableSheet(sheet);
});
window.addEventListener('afterprint', () => { printArea.replaceChildren(); });
main.addEventListener('error', (event) => {
  const image = event.target;
  const visual = image.closest?.('.random-visual');
  if (!visual || image.tagName !== 'IMG') return;
  visual.closest('.random-result')?.classList.add('no-art');
  visual.remove();
}, true);
document.fonts?.ready.then(() => { if (route() === '/roletas' && !state.busy) redrawWheel(); });

if (route() === '/fichas' && currentSheet()) state.tab = restoredStep(currentSheet());
const resumeKey = 'torre:retomar-etapa';
try {
  const resume = JSON.parse(sessionStorage.getItem(resumeKey));
  sessionStorage.removeItem(resumeKey);
  if (resume && currentSheet()?.id === resume.id && tabs.some(([tab])=>tab===resume.tab))
    state.tab = resume.tab === 'play' && sheetIssues(currentSheet()).length ? 'review' : resume.tab;
} catch { /* O navegador pode bloquear armazenamento de sessão. */ }
const checkVersion = watchUpdates({
  ready: () => state.saved && !state.busy,
  automatic: () => !currentSheet() && ['/', '/fontes', '/fichas'].includes(route()) && !location.hash,
  beforeReload: () => {
    const sheet=currentSheet();
    if (sheet) try { sessionStorage.setItem(resumeKey,JSON.stringify({id:sheet.id,tab:state.tab})); } catch {}
  },
});

if (location.origin === legacyOrigin && !hasWorkspaceData(workspace)) {
  location.replace(canonicalUrl(route() + location.search + location.hash));
} else {
  receiveTransfer((incoming) => {
    const merged = mergeWorkspace(state.saved ? loadWorkspace() : workspace, incoming);
    if (!saveWorkspace(merged)) {
      toast('O armazenamento local atingiu o limite. As fichas continuam no endereço anterior.');
      return false;
    }
    Object.assign(workspace, merged);
    workspace.draft = normalizeDraft(workspace.draft);
    render();
    toast('Dados transferidos para este endereço.');
    return true;
  });
  if (route() === '/fichas' && new URLSearchParams(location.search).has('novo')) addSheet(newSheet(), true);
  else {
    render();
    if (location.hash) scrollToSection();
  }
}
