import { tickEffects } from './scene-effects.mjs';
import { conditions } from './entropy-data.mjs';

export function conditionCount(sheet) {
  const last = conditions.findLastIndex((item) => sheet.scene.conditions.includes(item));
  return last < 0 ? sheet.scene.extraMarked : sheet.extraConditions + last + 1;
}

export function markConditions(sheet, count) {
  const chosen = Math.min(sheet.extraConditions + conditions.length, Math.max(0, count));
  const wasKnockedOut = sheet.scene.conditions.includes('K.O.');
  if (chosen > conditionCount(sheet)) wake(sheet);
  sheet.scene.extraMarked = Math.min(sheet.extraConditions, chosen);
  sheet.scene.conditions = conditions.slice(0, Math.max(0, chosen - sheet.extraConditions));
  const isKnockedOut = sheet.scene.conditions.includes('K.O.');
  if (isKnockedOut) sheet.scene.giant = false;
  if (isKnockedOut && !wasKnockedOut && !sheet.scene.immortalUsed &&
      !sheet.scene.immortalOffered && sheet.traits.some(({ key }) => key === 'imortal')) {
    sheet.scene.immortalOffered = true;
  }
  if (!isKnockedOut) sheet.scene.immortalPending = false;
  sheet.scene.actions = Math.min(sheet.scene.actions, actionsForTurn(sheet));
}

export function conditionAt(sheet, name, checked) {
  const index = conditions.indexOf(name);
  if (index < 0) return;
  markConditions(sheet, sheet.extraConditions + index + Number(checked));
}

export function actionsForTurn(sheet) {
  const status = sheet.scene.statuses;
  if (sheet.scene.conditions.includes('K.O.') || status.includes('Adormecido')) return 0;
  if (status.includes('Atordoado') || status.includes('Envenenado')) return 2;
  return 3;
}

export function setCurrentDetermination(sheet, previous, amount) {
  sheet.scene.current = amount;
  if (amount < previous) wake(sheet);
  if (previous > 0 && amount === 0) {
    sheet.scene.giant = false;
    sheet.scene.sceneUses=sheet.scene.sceneUses.filter(id=>!['scarab','green-flight'].includes(id));
    markConditions(sheet, conditionCount(sheet) + 1);
  }
}

function wake(sheet) {
  sheet.scene.statuses = sheet.scene.statuses.filter((name) => name !== 'Adormecido');
}

export function recoverChoices(sheet, stats) {
  if (sheet.scene.recovered || sheet.scene.statuses.includes('Exausto') ||
      sheet.scene.statuses.includes('Adormecido') || sheet.scene.conditions.includes('K.O.') ||
      stats.currentDeterm >= stats.maxDeterm) return [];
  return Array.from({ length: Math.min(3, sheet.scene.actions) }, (_, i) => i + 1);
}

export const damageDieSize = (stats) => Number(stats.die.slice(2));

export function recoverDetermination(sheet, stats, actions, rolled) {
  const die = damageDieSize(stats);
  if (!recoverChoices(sheet, stats).includes(actions) || !Number.isInteger(rolled) || rolled < actions || rolled > actions * die) return false;
  sheet.scene.current = Math.min(stats.maxDeterm, stats.currentDeterm + rolled);
  sheet.scene.actions -= actions;
  sheet.scene.actionTaken = true;
  sheet.scene.recovered = true;
  sheet.scene.recoveryTurn = true;
  sheet.scene.recoveryActions = actions;
  return true;
}

export function newTurn(sheet) {
  tickEffects(sheet.scene,'turn');
  sheet.scene.actions = actionsForTurn(sheet);
  sheet.scene.recoveryTurn = false;
  sheet.scene.recoveryActions = 0;
  sheet.scene.attackCount = 0;
  sheet.scene.brace = false;
  sheet.scene.lastTest = 0;
  sheet.scene.lastTestCut = false;
  sheet.scene.turnUses = [];
  sheet.scene.grantSwitches = [];
  sheet.scene.confusion = 0;
}

function resetScene(sheet) {
  const env=sheet.scene.environment;
  env.temporary=[];
  sheet.scene.charge=sheet.scene.energyRounds=0;
  sheet.scene.energyBoost='';
  sheet.scene.adaptations=[];
  if(sheet.scene.sceneUses.includes('exhaustion')) sheet.scene.statuses=sheet.scene.statuses.filter(s=>s!=='Exausto');
  env.emotion=false;
  if(env.rounds<3) env.rounds=0;
  sheet.scene.firstAttackDone=false;
  if (sheet.scene.immortalOffered) sheet.scene.immortalUsed = true;
  sheet.scene.immortalOffered = false;
  sheet.scene.immortalPending = false;
  sheet.scene.giant = false;
  sheet.scene.airborne = false;
  sheet.scene.initiativeBoost = 0;
  sheet.scene.actionTaken = false;
  sheet.scene.reacted = false;
  sheet.scene.roundUses = [];
  sheet.scene.sceneUses = [];
  sheet.scene.biochemicalTarget = '';
  sheet.scene.blockedPowers = [];
  sheet.scene.effects=sheet.scene.effects.filter(effect=>effect.window==='manual');
  sheet.scene.recovered = false;
  newTurn(sheet);
}

export function finishScene(sheet) {
  const env=sheet.scene.environment;
  if(sheet.origin==='kryptoniano'&&env.dark) env.drain=Math.min(100,env.drain+1);
  markConditions(sheet, conditionCount(sheet) - 1);
  if(sheet.scene.sceneUses.includes('hour')){
    sheet.scene.current=1;
    markConditions(sheet,Math.max(conditionCount(sheet),sheet.extraConditions+2));
  }
  resetScene(sheet);
}

export function applyInterlude(sheet, stats, kind, uv=false) {
  if(sheet.origin==='tamaraneano' && uv && kind!=='interrompido'){
    sheet.scene.environment.rounds=0;
    sheet.scene.environment.deprived=false;
  }
  if (kind === 'cura') markConditions(sheet, 0);
  else if (kind === 'completo') markConditions(sheet, conditionCount(sheet) - 1);
  if (!sheet.scene.statuses.includes('Exausto')) {
    if (kind === 'interrompido') {
      const missingDeterm = Math.max(0, stats.maxDeterm - stats.currentDeterm);
      sheet.scene.current = stats.currentDeterm + Math.floor(missingDeterm / 2);
    } else {
      sheet.scene.current = stats.currentDeterm <= stats.maxDeterm ? null : stats.currentDeterm;
    }
  }
  if(sheet.scene.sceneUses.includes('hour')){
    sheet.scene.current=1;
    markConditions(sheet,Math.max(conditionCount(sheet),sheet.extraConditions+2));
  }
  resetScene(sheet);
}
