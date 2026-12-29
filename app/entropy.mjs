import { usageContexts, powerAccessEnabled, equippedDependencies } from './power-play.mjs';
import { powerLimitations } from './power-limitations.mjs';
import { normalizeEffects } from './scene-effects.mjs';
import {originState} from './origin-play.mjs';
import { decisions } from './decisions.mjs';
import { weaponModels, personalLimit, selectionPower, attributeOptions, attributeLabel, techniqueField } from './rule-options.mjs';
import {
  archetypeById, attributes, conditions, equipmentById, improvements, knowledgeById, limitationTypes, originElements,
  originById, slug, pereneKnowledge, powerById, tierNumber, tiers, traitById,
} from './entropy-data.mjs';
import {
  additionalTrainingOptions, needsAttribute, maxChoiceRank, choiceCount, choicesForPower, damageTypes, embeddedPowerById, martialPowers, missionTypes, statuses,
  uniqueEquipmentKinds, weaponTypes,
} from './rule-options.mjs';

export const uid = () => globalThis.crypto?.randomUUID?.() ?? 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2);
export const sign = (value) => value >= 0 ? '+' + value : '−' + Math.abs(value);
const record = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const clean = (value, size = 1000) => typeof value === 'string' ? value.slice(0, size) : '';
export const integer = (value, min = 0, max = 100000) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(min, Math.min(max, Math.trunc(number))) : min;
};
const safeId = (value) => typeof value === 'string' && /^[A-Za-z0-9_-]{1,95}$/.test(value) ? value : uid();
const takeList = (value, length = 100) => Array.isArray(value) ? value.slice(0, length) : [];
const known = (value, index) => typeof value === 'string' && Object.hasOwn(index, value) ? value : '';
const textFields = [
  'homebrewNote', 'name', 'civil', 'place', 'team', 'mission', 'concept', 'history', 'appearance', 'notes',
  'limitChoice', 'limitName', 'limitType', 'limitNote', 'cloneMatrix', 'mythicSource', 'constructUpgrade', 'constructElement',
  'originGift', 'cloneExtra', 'exclusivePower', 'originKnowledge', 'humanTrait', 'freePower',
  'magicTradition', 'pereneKnowledge', 'detectiveCase', 'caseImpact', 'conductCode', 'manifesto', 'skillPower', 'labKnowledge', 'legacySkill', 'royalForm', 'royalPower', 'experimentAlly',
];
const bonusFields = ['determ', 'defense', 'rd', 'initiative', 'attack'];
const listFields = ['powers', 'knowledge', 'traits', 'equipment', 'attacks'];

export function newSheet(seed = {}) {
  const date = new Date().toISOString();
  return normalizeSheet({
    id: uid(), createdAt: date, updatedAt: date, tier: 'D', identity: 'Secreta', ...seed,
  });
}

export function normalizeRow(raw) {
  const value = record(raw);
  const usageLimits=takeList(value.usageLimits,12).map(row=>({
    ability:clean(row?.ability,180),when:Object.hasOwn(usageContexts,row?.when)?row.when:'',
  }));
  if(value.repairOnGround===true&&!usageLimits.some(row=>row.ability==='167|Protocolos de Autorreparo'&&row.when==='airborne'))
    usageLimits.unshift({ability:'167|Protocolos de Autorreparo',when:'airborne'});
  return {
    id: safeId(value.id),
    conflictId: typeof value.conflictId==='string'&&/^[\w-]{1,95}$/.test(value.conflictId)?value.conflictId:'',
    key: clean(value.key, 95),
    addedFor: clean(value.addedFor,95),
    name: clean(value.name, 180),
    note: clean(value.note, 1500),
    grade: integer(value.grade ?? 1, 1, 100),
    pax: value.pax === '' || value.pax == null ? null : integer(value.pax),
    limited: value.limited === true,
    gradePax: value.gradePax === '' || value.gradePax == null ? null : integer(value.gradePax, 0, 10000),
    gradeDiscount: integer(value.gradeDiscount, 0, 10000),
    extraFreeGrades: integer(value.extraFreeGrades, 0, 100),
    approvedLimitations: clean(value.approvedLimitations, 4000),
    limitationDecision: ['distinct','included'].includes(value.limitationDecision)?value.limitationDecision:'',
    approvedAccess: value.approvedAccess === true,
    grantCondition: clean(value.grantCondition, 350).trim(),
    grantActions: integer(value.grantActions, 0, 3),
    grantScope: value.grantScope==='all'?'all':'grants',
    configurationActions: value.configurationActions==null||value.configurationActions===''?null:integer(value.configurationActions, 0, 3),
    configureOnce: value.configureOnce === true,
    requiredEquipped:clean(value.requiredEquipped,95).trim(),
    usagePanels:[...new Set([
      ...takeList(value.usagePanels,5).filter(panel=>['access','configuration','offense','written','dependency'].includes(panel)),
      ...(value.grantCondition?['access']:[]),...(value.configurationActions!=null&&value.configurationActions!==''?['configuration']:[]),
      ...(value.proneOffense===true||value.offenseBlockedWhen?['offense']:[]),...(value.usageNote?['written']:[]),...(value.requiredEquipped?['dependency']:[]),
    ])],
    offenseBlockedWhen:Object.hasOwn(usageContexts,value.offenseBlockedWhen)?value.offenseBlockedWhen:value.proneOffense===true?'prone':'',
    usageLimits:usageLimits.filter(({ability,when},index)=>!ability||!when||
      usageLimits.findIndex(rule=>rule.ability===ability&&rule.when===when)===index).slice(0,12),
    usageNote:clean(value.usageNote,1500),
    approvedGrade: integer(value.approvedGrade, 0, 100),
    kitAdded: value.kitAdded === true,
    equipped: value.equipped === true,
    attack: integer(value.attack, -100, 100),
    damage: clean(value.damage, 85),
    answers: Object.fromEntries(Object.entries(record(value.answers)).filter(([k])=>/^[a-z][a-zA-Z0-9]{0,32}$/.test(k)).slice(0,60).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,clean(v,350)])),
    damageAttribute: ['Potência', 'Espírito','Mente','Precisão'].includes(value.damageAttribute) ? value.damageAttribute : '',
    reach: clean(value.reach, 50),
    damageType: damageTypes.includes(value.damageType) ? value.damageType : '',
    weaponType: weaponTypes.includes(value.weaponType) ? value.weaponType : '',
    material: ['kryptonita', 'metal-enesimo', 'promecio'].includes(value.material) ? value.material : '',
    atlante: value.atlante === true,
    expandedReach: value.expandedReach === true,
    embeddedPower: known(value.embeddedPower, embeddedPowerById),
    equipmentKind: uniqueEquipmentKinds.includes(value.equipmentKind) ? value.equipmentKind : '',
    choices: Array.from(takeList(value.choices, 15), (row) => ({ key: clean(row?.key, 170), detail: clean(row?.detail, 120) })),
  };
}

function normalizePurchases(raw,type) {
  const entries=new Set();
  const versions=new Map();
  const ids=new Set();
  const result=[];
  for (const row of takeList(raw).map(normalizeRow)) {
    const {id,conflictId,...contents}=row;
    const identity=conflictId||id;
    const signature=JSON.stringify(contents);
    if (!canRepeatPurchase(type,row.key)&&entries.has(signature)) continue;
    entries.add(signature);
    if (!versions.has(identity)) versions.set(identity,new Set());
    const group=versions.get(identity);
    if (group.has(signature)) continue;
    group.add(signature);
    if (ids.has(id)) {
      row.id=uid();
      row.conflictId=identity;
    }
    ids.add(row.id);
    result.push(row);
  }
  for (const row of result) {
    if (row.conflictId&&versions.get(row.conflictId).size===1) row.conflictId='';
  }
  return result;
}

const repeatablePurchases = {
  powers:['treinamento-adicional','equipamento-unico'],
  knowledge:['academico'],
  traits:['pet','veiculo-especial'],
  equipment:[],
  attacks:[],
};

export const canRepeatPurchase=(type,key)=>!key||['equipment','attacks'].includes(type)||repeatablePurchases[type]?.includes(key);

export function appliedPurchases(rows,type) {
  const keys=new Set();
  const identities=new Set();
  const seen=rows.filter(row=>{
    const identity=row.conflictId||row.id;
    if (identities.has(identity)||(!canRepeatPurchase(type,row.key)&&keys.has(row.key))) return false;
    if (identity) identities.add(identity);
    keys.add(row.key);
    return true;
  });
  return seen.length===rows.length?rows:seen;
}

function validDataImage(value) {
  return typeof value === 'string' && value.length < 800000 && /^data:image\/(?:png|jpeg|webp|gif);base64,[\w+/=]+$/.test(value);
}

export function normalizeSheet(raw) {
  const value = record(raw);
  const tracked = record(value.scene);
  const manualBoxes = integer(value.manualBoxes ?? value.extraConditions ?? 0, 0, 20);
  const grantFlags=entries=>Object.fromEntries(Object.entries(record(entries)).filter(([id,enabled])=>
    /^[A-Za-z0-9_-]{1,95}$/.test(id)&&typeof enabled==='boolean').slice(0,100));
  const grantStates=grantFlags(tracked.grantStates);
  const customGrantStates=grantFlags(tracked.customGrantStates);
  if(!tracked.customGrantStates&&value.homebrew===true) for(const row of takeList(value.powers)){
    if(row?.grantCondition&&Object.hasOwn(grantStates,row.id)){
      customGrantStates[row.id]=grantStates[row.id];
      delete grantStates[row.id];
    }
  }
  const suspended=value.origin==='mitico' && tracked.environment?.owner==='mitico' && tracked.environment.lost===true;
  const accessSheet={...value,scene:{...tracked,customGrantStates}};
  const perfectBody=!suspended && takeList(value.powers).some(p=>p?.key==='artes-marciais'&&powerAccessEnabled(accessSheet,p)) &&
    takeList(value.powers).some(p=>['artes-marciais','treinamento-adicional'].includes(p?.key) && powerAccessEnabled(accessSheet,p) &&
      takeList(p.choices,15).some(c=>c?.key==='artes-marciais:corpo-perfeito'));
  const extraConditions=manualBoxes+Number(perfectBody);
  const marked = conditions.findLastIndex((item) => takeList(tracked.conditions, 6).includes(item));
  const sheet = {
    id: safeId(value.id),
    createdAt: clean(value.createdAt, 60),
    updatedAt: clean(value.updatedAt, 60),
    tier: known(value.tier, tiers) || 'D',
    origin: known(value.origin, originById),
    archetype: known(value.archetype, archetypeById),
    identity: value.identity === 'Pública' ? 'Pública' : 'Secreta',
    expansion: value.expansion === true,
    homebrew: value.homebrew === true,
    missionType: missionTypes.find((item) => item.id === value.missionType)?.id ?? '',
    favorite: value.favorite === true,
    earned: integer(value.earned),
    determinationPax: integer(value.determinationPax),
    extraConditions,manualBoxes,perfectBody,
    portrait: validDataImage(value.portrait) ? value.portrait : '',
    inspiration: takeList(value.inspiration, 20).filter((id) => typeof id === 'string').map((id) => clean(id, 150)),
    skills: [...new Set(takeList(value.skills, 20).filter((item) => typeof item === 'string').map((item) => clean(item, 110)))],
    cloneKit: [...new Set(takeList(value.cloneKit, Object.keys(powerById).length).map((item) => known(item, powerById)).filter(Boolean))],
    attrs: Object.fromEntries(attributes.map((attr) => [attr, integer(record(value.attrs)[attr], 0, 300)])),
    bonus: Object.fromEntries(bonusFields.map((field) => [field, integer(record(value.bonus)[field] ?? 0, -100, 100)])),
    scene: {
      environment: originState(known(value.origin,originById),tracked.environment),
      charge: integer(tracked.charge,0,500),
      energyRounds: integer(tracked.energyRounds,0,100),
      energyBoost: ['Potência','Agilidade','Resistência'].includes(tracked.energyBoost)?tracked.energyBoost:'',
      adaptations: [...new Set(takeList(tracked.adaptations,8).filter(x=>typeof x==='string').map(x=>clean(x,60)))],
      current: tracked.current == null ? null : integer(tracked.current, 0, 100000),
      actions: integer(tracked.actions ?? 3, 0, 3),
      mode: ['resgate','livre'].includes(tracked.mode) ? tracked.mode : 'combate',
      actionTaken: tracked.actionTaken === true,
      points: integer(tracked.points, 0, 999),
      conditions: conditions.slice(0, marked + 1),
      extraMarked: marked >= 0 ? extraConditions : integer(tracked.extraMarked ?? 0, 0, extraConditions),
      statuses: statuses.filter((item) => takeList(tracked.statuses, statuses.length).includes(item)),
      status: clean(tracked.status, 350),
      recovered: tracked.recovered === true,
      recoveryTurn: tracked.recoveryTurn === true,
      recoveryActions: integer(tracked.recoveryActions, 0, 3),
      attackCount: integer(tracked.attackCount, 0, 30),
      initiativeBoost: integer(tracked.initiativeBoost, 0, 100000),
      firstAttackDone: tracked.firstAttackDone===true || tracked.attackCount>0,
      sensoryPenalty: value.origin==='meta-animal' && tracked.sensoryPenalty===true,
      reacted: tracked.reacted === true,
      confusion: integer(tracked.confusion, 0, 6),
      giant: tracked.giant === true,
      airborne: tracked.airborne === true,
      brace: tracked.brace === true,
      immortalOffered: tracked.immortalOffered === true,
      immortalPending: tracked.immortalPending === true,
      immortalUsed: tracked.immortalUsed === true,
      roundUses: takeList(tracked.roundUses, 20).map((id) => clean(id, 60)),
      turnUses: takeList(tracked.turnUses, 20).map((id) => clean(id, 60)),
      sceneUses: takeList(tracked.sceneUses, 150).map((id) => clean(id, 60)),
      editionUses: takeList(tracked.editionUses, 150).map((id) => clean(id, 60)),
      techGadget:equipmentById[tracked.techGadget]?.group==='Apetrecho'?tracked.techGadget:'',
      pocket: [...new Set(takeList(tracked.pocket, 20).filter((id) =>
        Object.hasOwn(equipmentById, id) && equipmentById[id].group === 'Apetrecho'))],
      log: takeList(tracked.log, 20).map((entry) => clean(entry, 1500)).filter(Boolean),
      lastTest: integer(tracked.lastTest, 0, 1000),
      lastTestCut: tracked.lastTestCut === true,
      biochemicalTarget: clean(tracked.biochemicalTarget,120),
      grantStates,customGrantStates,
      grantConfigurations: Object.fromEntries(Object.entries(record(tracked.grantConfigurations)).filter(([id,name])=>
        /^[A-Za-z0-9_-]{1,95}$/.test(id)&&typeof name==='string'&&name.trim()).slice(0,100).map(([id,name])=>[id,clean(name.trim(),100)])),
      grantSwitches: [...new Set(takeList(tracked.grantSwitches,100).filter(id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,95}$/.test(id)))],
      blockedPowers: [...new Set(takeList(tracked.blockedPowers,100).map(id=>known(id,powerById)).filter(Boolean))],
      effects: normalizeEffects(tracked.effects),
      reputation: integer(tracked.reputation ?? 0, -3, 3),
      uses: Object.fromEntries(Object.entries(record(tracked.uses)).slice(0, 120).map(([id, count]) => [clean(id, 95), integer(count, 0, 3)])),
    },
  };
  if(sheet.origin==='clone' && tracked.environment?.owner==='clone'){
    const seen=new Set();
    for(const row of takeList(tracked.environment.temporary).map(normalizeRow)){
      if(row.key==='forca-de-aceleracao'||powerById[row.key]?.group!=='Superpoder'||seen.has(row.key)) continue;
      seen.add(row.key);
      sheet.scene.environment.temporary.push({...row,id:'scene-'+row.key,grade:Math.min(row.grade,powerById[row.key].max??100)});
    }
  }
  for (const field of textFields) sheet[field] = clean(value[field], ['history', 'notes'].includes(field) ? 9000 : 1200);
  for (const field of listFields) sheet[field] = normalizePurchases(value[field],field);
  // Guarde respostas de benefícios inativos sem convertê-los em compras.
  sheet.savedGrants={};
  for(const type of ['traits','knowledge','powers']){
    const gifts=originBenefits(sheet);
    const prefix=type==='powers'?'origin-':'grant-';
    const active=row=>type==='powers'?!!gifts.powers[row.key]:gifts[type].has(row.key);
    const stored=takeList(value.savedGrants?.[type]).map(normalizeRow)
      .filter(row=>row.id===prefix+row.key && !sheet[type].some(t=>t.key===row.key));
    const waiting=[];
    sheet[type]=[...sheet[type],...stored].filter(row=>{
      if(row.id!==prefix+row.key || active(row) || row.pax!=null) return true;
      if(type==='powers' && (row.grade>1 || row.kitAdded || row.key===sheet.freePower)) return true;
      waiting.push(row);
      return false;
    });
    if(waiting.length) sheet.savedGrants[type]=waiting;
  }
  const carrier=sheet.traits.find(t=>t.key==='portador');
  if(carrier && !carrier.answers.artifact){
    const gifts=originBenefits(sheet);
    const needed=sheet.powers.filter(p=>p.key!=='equipamento-unico' && powerById[p.key]?.group==='Artefato' &&
      !inOriginKit(sheet,powerById[p.key]) && !gifts.powers[p.key]);
    if(needed.length===1) carrier.answers.artifact=powerById[needed[0].key].name;
  }
  const limit=personalLimit(sheet);
  sheet.limitChoice=limit.example?.name || (sheet.limitName || sheet.limitChoice==='custom' ? 'custom' : '');
  if(limit.types?.length===1) sheet.limitType=limit.types[0];
  else if(limit.types && !limit.types.includes(sheet.limitType)) sheet.limitType='';
  const weapons=sheet.equipment.filter(w=>equipmentById[w.key]?.group==='Arma');
  for(const weapon of weapons){
    const models=weaponModels[weapon.key];
    const model=weapon.answers.model;
    if(models && Object.hasOwn(models,model)){
      weapon.name=model;
      weapon.weaponType=models[model];
    } else if(!weapon.name.trim() && model!=='custom') weapon.name=equipmentById[weapon.key].name;
  }
  for(const trait of sheet.traits.filter(t=>t.key==='arma-iconica')){
    const a=trait.answers;
    if(a.weaponId==='custom') continue;
    const matches=weapons.filter(w=>a.weaponId?w.id===a.weaponId:!a.subject||slug(w.name)===slug(a.subject));
    if(matches.length===1){
      a.weaponId=matches[0].id;
      a.subject=matches[0].name;
    } else if(a.weaponId || matches.length>1) a.subject='';
    else if(a.subject) a.weaponId='custom';
  }
  return sheet;
}

export function inOriginKit(sheet, power) {
  const origin = originById[sheet.origin];
  if (!origin || !power) return false;
  if (power.id === 'forca-de-aceleracao') return origin.id === 'velocista';
  if (origin.id === 'metahumano') return power.group === 'Superpoder' && power.id !== 'forca-de-aceleracao';
  if (origin.id === 'clone') return sheet.cloneKit.includes(power.id) || sheet.cloneExtra === power.id;
  if (origin.id === 'construto' && sheet.constructElement === power.id) return true;
  return origin.kit.includes(power.id) || origin.kit.includes(power.group);
}

export function blockedByOrigin(sheet, power) {
  if (!power) return false;
  if(['braceletes-da-submissao','laco-da-verdade'].includes(power.id)&&sheet.origin!=='amazona') return true;
  if(inOriginKit(sheet,power)||originBenefits(sheet).powers[power.id]) return false;
  if (power.id === 'forca-de-aceleracao' && sheet.origin) return true;
  return originById[sheet.origin]?.strict === true || (sheet.origin === 'velocista' && power.group === 'Superpoder');
}

export function grantedOptions(sheet) {
  if (sheet.skills.includes('Artista Marcial')) return martialPowers;
  if (sheet.skills.includes('Fluidez Marcial')) return ['artes-marciais','armas-brancas'];
  if (sheet.skills.includes('Conhecimento Tecnológico')) return Object.keys(powerById).filter(id => powerById[id].group === 'Tecnologia');
  return [];
}
export const labOptions = ['ciencias-biologicas','medicina','tecnologia'];
export const royalOptions = ['aerocinese','criocinese','eletrocinese','hidrocinese','pirocinese','voo','manipulacao-de-sombras','teletransporte'];
export function originBenefits(sheet) {
  const origin = originById[sheet.origin];
  const spec = origin?.grants ?? {};
  const powers = {};
  const powerSources = {};
  const addPower=(key,amount,source)=>{
    if (amount<=0) return;
    powers[key]=(powers[key]??0)+amount;
    (powerSources[key]??=[]).push({amount,source});
  };
  for (const [key,amount] of Object.entries(spec.powers??{})) addPower(key,amount,'Origem '+origin.name);
  const skills = new Set(spec.knowledge ?? []);
  const traits = new Set(spec.traits ?? []);
  if (origin?.gift?.powers.includes(sheet.originGift)) addPower(sheet.originGift,1-(powers[sheet.originGift]??0),origin.gift.label);
  if (sheet.origin === 'humano' || sheet.origin === 'clone') {
    if (known(sheet.originKnowledge, knowledgeById)) skills.add(sheet.originKnowledge);
  }
  if (sheet.origin === 'humano' && traitById[sheet.humanTrait]?.pax === 4) traits.add(sheet.humanTrait);
  if (sheet.origin === 'construto' && sheet.constructUpgrade === 'Computador Embutido') skills.add('tecnologia');
  if(sheet.powers.some(t=>t.key==='elmo-do-destino')) skills.add('ocultismo');
  if (sheet.skills.includes('Olhar do Forasteiro')) skills.add('investigacao');
  if (sheet.skills.includes('Criado em Laboratório') && labOptions.includes(sheet.labKnowledge)) skills.add(sheet.labKnowledge);
  if (sheet.skills.some(name => ['Sangue Azul','Auxílio da Tropa'].includes(name))) traits.add('afiliacao');
  if (grantedOptions(sheet).includes(sheet.skillPower)) {
    const skill=['Artista Marcial','Fluidez Marcial','Conhecimento Tecnológico'].find(name=>sheet.skills.includes(name));
    addPower(sheet.skillPower,1,skill);
  }
  if (sheet.skills.includes('Herança Real') && royalOptions.includes(sheet.royalPower))
    addPower(sheet.royalPower,Math.min(3,tierNumber(sheet.tier))-(powers[sheet.royalPower]??0),'Herança Real');
  const hasTrait = (id) => traits.has(id) || sheet.traits.some(({ key }) => key === id);
  const training=sheet.traits.find(t=>t.key==='metalutador')?.answers?.training;
  const martial=martialPowers.find(id=>powerById[id].name===training);
  if(martial) addPower(martial,1,'Metalutador');
  if (hasTrait('bilionario')) traits.add('recursos-financeiros');
  if (hasTrait('perene') && pereneKnowledge.includes(sheet.pereneKnowledge)) skills.add(sheet.pereneKnowledge);
  return { powers, powerSources, knowledge: skills, traits };
}

const accessException = (sheet, item) => sheet.homebrew && item?.approvedAccess;
const qualifiesForFreeGrade = (sheet, power, item) => inOriginKit(sheet, power) || accessException(sheet, item);

export function maxPowerGrade(sheet, power) {
  let ceiling = tiers[sheet.tier].grade ?? Infinity;
  if (!inOriginKit(sheet, power)) ceiling -= 1;
  if (sheet.origin === 'metahumano' && sheet.powers.some(t=>t.key!==power?.id && t.grade===tiers[sheet.tier].grade)) ceiling=Math.min(ceiling,tiers[sheet.tier].grade-1);
  if (sheet.origin === 'clone' && sheet.cloneKit.includes(power?.id) && sheet.cloneExtra !== power.id) ceiling = Math.min(ceiling, 4);
  if (sheet.archetype === 'cavaleiro-das-trevas' && !['Tecnologia','Treinamento Marcial'].includes(power?.group)) ceiling = Math.min(1, ceiling);
  const approved = sheet.homebrew && sheet.powers.find(row => row.key === power?.id)?.approvedGrade;
  return Math.max(Math.min(ceiling, power?.max ?? ceiling), approved || 0);
}

export function archetypeSlots(sheet) {
  const value = tierNumber(sheet.tier);
  return 2 + Number(value >= 3) + Number(value >= 5);
}

export function resolvedPowers(sheet, gifts = originBenefits(sheet).powers) {
  const rows = sheet.powers.map((item) => ({
    ...item, grade: Math.max(item.grade, gifts[item.key] ?? 0),
  }));
  for (const [key, grade] of Object.entries(gifts)) {
    if (!rows.some((entry) => entry.key === key)) rows.push({ id: 'origin-' + key, key, grade, choices:[], answers:{}, pax: null, granted: true });
  }
  return rows;
}

export function kitChoices(sheet, gifts=originBenefits(sheet).powers) {
  return Object.values(powerById).filter(p=>(accessException(sheet,sheet.powers.find(row=>row.key===p.id)) || (inOriginKit(sheet,p) && !blockedByOrigin(sheet,p))) &&
    !['treinamento-adicional','equipamento-unico'].includes(p.id) &&
    maxPowerGrade(sheet,p)>(gifts[p.id]||0) && !sheet.powers.some(t=>t.key===p.id && t.pax!=null));
}

export function chooseKitPower(sheet,key){
  if(sheet.freePower===key) return;
  const gifts=originBenefits(sheet).powers;
  if(key && key!=='sem-beneficio' && !kitChoices(sheet,gifts).some(p=>p.id===key)) return;
  // Só descarte uma linha criada automaticamente que nunca foi personalizada.
  const old=sheet.powers.find(t=>t.key===sheet.freePower);
  if(old?.kitAdded){
    if(old.grade<=(gifts[old.key]||0)+1 && !old.note && !old.limited && !old.equipped && !old.choices.length &&
       !old.damageAttribute && !Object.keys(old.answers).length && old.pax==null && old.gradePax==null &&
       !old.approvedAccess && !old.usagePanels.length && !old.usageLimits.length && !old.approvedGrade && !old.approvedLimitations && !old.gradeDiscount && !old.extraFreeGrades)
      sheet.powers=sheet.powers.filter(t=>t!==old);
    else old.kitAdded=false;
  }
  sheet.freePower=key;
  if(!key || key==='sem-beneficio') return;
  const grade=(gifts[key]||0)+1;
  const item=sheet.powers.find(t=>t.key===key);
  if(item) item.grade=Math.max(item.grade,grade);
  else sheet.powers.push(normalizeRow({key,grade,kitAdded:true}));
}

export function powerQuote(sheet,item,gifts=originBenefits(sheet)) {
  const option=powerById[item.key];
  const inherent=gifts.powers[item.key]??0;
  const inside=inOriginKit(sheet,option);
  const exception=accessException(sheet,item);
  const free=Number(Boolean(item.key&&sheet.freePower===item.key&&qualifiesForFreeGrade(sheet,option,item)));
  const extra=sheet.homebrew?item.extraFreeGrades||0:0;
  const paid=Math.max(0,item.grade-inherent-free-extra);
  const sources=[
    ...(gifts.powerSources?.[item.key]??[]),...(free?[{amount:free,source:'Kit de Origem'}]:[]),
    ...(extra?[{amount:extra,source:'Acordo da mesa'}]:[]),
  ];
  let slots=item.grade-paid;
  const freeSources=sources.flatMap(({amount,source})=>{
    const used=Math.min(slots,amount);
    slots-=used;
    return used?[{amount:used,source}]:[];
  });
  const unique=item.key==='equipamento-unico';
  const base=unique?embeddedPowerById[item.embeddedPower]?.pax:option?.pax;
  const custom=sheet.homebrew?item.gradePax:null;
  const initialRate=custom??(base==null?null:base+(unique?2:0));
  const limitations=powerLimitations(sheet,item,option);
  const magicDiscount=Number(sheet.origin==='homo-magi'&&option?.group==='Magia'&&option.id===sheet.magicTradition);
  const discount=sheet.homebrew?item.gradeDiscount||0:0;
  const quoted=(total,rate=null,{manual=false,minimum=0,multiplier=1,rebates=[]}={})=>({
    total,rate,paid,free:item.grade-paid,freeSources,initialRate,customRate:custom!=null,
    limitations,manual,minimum,multiplier,rebates,
  });
  if (item.pax!=null&&(sheet.homebrew||item.key==='pedra-filosofal')) return quoted(item.pax,null,{manual:true});
  if (item.key==='treinamento-adicional'&&!sheet.homebrew) {
    const multiplier=inside||!sheet.origin?1:2;
    return quoted(option.pax*multiplier,option.pax*multiplier,{multiplier});
  }
  if (unique&&custom==null&&!(sheet.homebrew&&(discount||extra||item.approvedLimitations)))
    return quoted(base==null?null:item.grade*(base+2),base==null?null:base+2);
  if (!paid) return quoted(0);
  if (initialRate==null) return quoted(null);
  const elevated=sheet.origin==='novo-deus'&&tierNumber(sheet.tier)>=4&&sheet.exclusivePower===item.key;
  const carrier=option?.group==='Artefato'&&sheet.traits.some(t=>t.key==='portador'&&t.answers?.artifact===option.name);
  // Livro, pp. 53 e 191. Graus concedidos não alteram a tarifa das compras seguintes.
  const martialRate=sheet.origin==='metahumano'&&martialPowers.includes(item.key)&&
    sheet.traits.some(t=>t.key==='metalutador'&&t.answers?.training===option.name);
  const multiplier=inside||exception||martialRate||elevated||carrier||!sheet.origin||!option||unique?1:2;
  const minimum=limitations.entries.length?2:0;
  const requests=[
    {kind:'magic',amount:magicDiscount},
    {kind:'limitations',amount:limitations.entries.length},
    {kind:'extra',amount:discount},
  ];
  let available=Math.max(0,initialRate-minimum);
  const rebates=requests.filter(({amount})=>amount>0).map(({kind,amount})=>{
    const applied=Math.min(available,amount);
    available-=applied;
    return {kind,amount,applied};
  });
  const rate=(minimum+available)*multiplier;
  return quoted(paid*rate,rate,{minimum:available===0?minimum:0,multiplier,rebates});
}

export function powerPrice(sheet,item,powers) {
  const benefits=originBenefits(sheet);
  const {total,rate,paid,free}=powerQuote(sheet,item,powers?{...benefits,powers}:benefits);
  return {total,rate,paid,free};
}

export function quotePower(sheet,item,powers) {
  return powerPrice(sheet,item,powers).total;
}

export function equipmentCost(item) {
  const gear = equipmentById[item.key];
  if (gear?.group !== 'Arma') return gear?.pax ?? 0;
  const material = equipmentById[item.material]?.pax ?? 0;
  const range = item.key === 'arma-a-distancia' && item.expandedReach ? 5 : 0;
  return gear.pax + material + range;
}

export function quoteResource(sheet, type, item, gifts = originBenefits(sheet)) {
  if (type === 'equipment') return (sheet.homebrew ? item.pax : null) ?? equipmentCost(item);
  if (gifts[type].has(item.key) && (item.key!=='academico'||sheet.knowledge.find(t=>t.key==='academico')?.id===item.id)) return 0;
  if (sheet.homebrew && item.pax != null) return item.pax;
  const hasTrait = (id) => gifts.traits.has(id) || sheet.traits.some(({ key }) => key === id);
  if (type === 'knowledge') {
    const base = knowledgeById[item.key]?.pax ?? 4;
    return hasTrait('intelecto-brilhante') ? Math.max(1, Math.floor(base / 2)) : base;
  }
  const base = traitById[item.key]?.pax ?? 4;
  const discounted = hasTrait('bilionario') && ['base-de-operacoes', 'fortaleza-oculta', 'veiculo-especial', 'veiculo-lendario'].includes(item.key);
  return discounted ? Math.max(1, base - 3) : base;
}

export function calculate(sheet, activeRows) {
  const tier = tiers[sheet.tier];
  const number = tierNumber(sheet.tier);
  const gifts = originBenefits(sheet);
  const allPowerRows=activeRows??resolvedPowers(sheet,gifts.powers);
  const powerRows=appliedPurchases(allPowerRows,'powers');
  const activePowerRows=powerRows.filter(item=>powerAccessEnabled(sheet,item));
  const warnings = [];
  const errors = [];
  const review = [];
  const report = (list, message, step, resource, field) => {
    list.push(message);
    if (step&&!review.some(item=>item.message===message&&item.step===step&&item.resource===resource&&item.field===field))
      review.push({ message, step, resource, field });
  };
  const warn = (...args) => report(warnings, ...args);
  const error = (message, step, resource) => report(errors, message, step, resource);
  const selected={
    powers:powerRows,knowledge:appliedPurchases(sheet.knowledge,'knowledge'),
    traits:appliedPurchases(sheet.traits,'traits'),equipment:appliedPurchases(sheet.equipment,'equipment'),
    attacks:appliedPurchases(sheet.attacks,'attacks'),
  };
  for (const [type,rows,index] of [['powers',allPowerRows,powerById],['knowledge',sheet.knowledge,knowledgeById],
    ['traits',sheet.traits,traitById],['equipment',sheet.equipment,equipmentById],['attacks',sheet.attacks,{}]]) {
    for (const row of rows.filter(item=>!selected[type].includes(item))) {
      const name=row.name||index[row.key]?.name||'Item sem nome';
      error(name+' tem outro registro na ficha. Confira qual deve contar.',type==='powers'?'powers':'resources',row.id);
    }
  }
  const attributeCost = attributes.reduce((sum, attr) => {
    const level = sheet.attrs[attr];
    if (level % 3 || (sheet.tier !== 'S' && level > tier.attribute)) {
      error(attr + ' deve ser comprado em múltiplos de +3 dentro do limite do Tier.', 'stats');
    }
    const regular = Math.min(level, tier.attribute);
    return sum + (regular / 3) * 5 + (Math.max(0, level - regular) / 3) * 10;
  }, 0);
  const costs = { attributes: attributeCost, powers: 0, knowledge: 0, traits: 0, equipment: 0, determination: sheet.determinationPax * 2 };
  const activeAttrs = { ...sheet.attrs };
  let defense = tier.defense + sheet.bonus.defense;
  let rd = sheet.bonus.rd;
  let initiative = 10 + sheet.bonus.initiative;
  let attackBonus = sheet.bonus.attack;
  const effects=[];
  let naturalWeaponBonus = 0;
  const attached = sheet.origin==='construto' && sheet.constructUpgrade==='Arma Acoplada' ? number : 0;
  if (sheet.origin === 'kryptoniano') {
    activeAttrs.Potência += number;
    rd += number;
    effects.push('Sangue de Krypton • Potência e RD +'+number);
  }
  if (sheet.origin === 'construto' && sheet.constructUpgrade === 'Arma Acoplada') {
    activeAttrs.Precisão += number;
    effects.push('Arma Acoplada • Precisão e Dano dos ataques calculados +'+number);
  }

  const origin = originById[sheet.origin];
  const archetype = archetypeById[sheet.archetype];
  if (!sheet.name.trim()) warn('Dê um nome de herói ao personagem.', 'identity',undefined,'name');
  if (!origin) warn('Escolha uma Origem.', 'origin',undefined,'origin');
  if (!archetype) warn('Escolha um Arquétipo.', 'archetype',undefined,'archetype');
  if (archetype?.source === 'Vanguard Bay' && !sheet.expansion) error('Ative Vanguard Bay para usar o Arquétipo Experimento.', 'tier');
  if (archetype) {
    const allowed = archetypeSlots(sheet);
    if (sheet.skills.length > allowed || sheet.skills.some((skill) => !archetype.skills.includes(skill))) {
      error('Revise as Habilidades de Arquétipo para o Arquétipo e Tier escolhidos.', 'archetype');
    } else if (sheet.skills.length < Math.min(allowed, archetype.skills.length)) warn('Habilidades de Arquétipo selecionadas: '+sheet.skills.length+' de '+Math.min(allowed,archetype.skills.length)+'. Marque as que faltam.', 'archetype');
  }
  if (((origin && !origin.limit) || sheet.limitChoice==='custom') && !sheet.limitName.trim()) warn(sheet.origin==='mitico'?'Qual elemento, cor ou palavra deixa você Vulnerável?':'Registre a Limitação pessoal do herói.', 'identity', undefined,sheet.limitChoice==='custom'?'limitName':'limitChoice');
  if (origin?.gift && !origin.gift.powers.includes(sheet.originGift)) warn('Escolha o benefício de ' + origin.gift.label + '.', 'origin', undefined, 'originGift');
  const choices = {
    humano: [['originKnowledge','Escolha o Conhecimento que você ganha com Versatilidade.'],['humanTrait','Escolha o Traço Simples que você ganha com Versatilidade.']],
    construto: [['constructElement','Escolha o Poder elemental que entra no seu kit.'],['constructUpgrade','Escolha a Melhoria do Construto.']],
    clone: [['cloneMatrix','Quem serviu de matriz para o Clone? Escreva o nome do herói ou vilão.'],['originKnowledge','Escolha o Conhecimento herdado da matriz.'],['cloneExtra','Escolha o Superpoder extra do Clone.'],['cloneKit','Marque os Poderes que fazem parte do kit da matriz.']],
    mitico: [['mythicSource','De onde vêm seus Poderes? Descreva a Fonte de Poder do Mítico.']],
  };
  for (const [field,message] of choices[origin?.id] ?? []) {
    if (!(Array.isArray(sheet[field]) ? sheet[field].length : sheet[field]?.trim())) warn(message,'origin',undefined,field);
  }

  if (origin && sheet.freePower !== 'sem-beneficio') {
    const picked = powerRows.find(p=>p.key===sheet.freePower);
    if (!picked || !qualifiesForFreeGrade(sheet,powerById[picked.key],picked) || ['treinamento-adicional','equipamento-unico'].includes(picked.key)) {
      warn('Escolha qual Poder do kit recebe o Grau gratuito ou indique que prefere seguir sem ele.', 'powers', undefined, 'freePower');
    } else if (picked.grade <= (gifts.powers[picked.key] ?? 0) || picked.pax != null) {
      warn('O Grau gratuito ainda não reduziu o custo de '+powerById[picked.key].name+'. Escolha um Grau acima do já concedido, sem custo manual, ou mude a seleção.', 'powers', picked.id, 'freePower');
    }
  }

  let metaMax = 0;
  const portador = sheet.traits.some((item) => item.key === 'portador');
  let outsideArtifacts = 0;
  let uniqueItems = 0;
  const learnedExtra = new Set();
  for (const item of powerRows) {
    const power = powerById[item.key];
    const title = power?.name || item.name || 'Poder personalizado';
    const inside = inOriginKit(sheet, power);
    const configured=selectionPower(item);
    const attrsForPower=attributeOptions(item);
    if(attrsForPower.length && !attrsForPower.includes(item.damageAttribute)) warn('Escolha '+attrsForPower.join(' ou ')+' em '+title+' para definir '+attributeLabel(item)+'.', 'powers',item.id,'powers.'+item.id+'.damageAttribute');
    if(power?.group==='Artefato' && !inside && !gifts.powers[item.key] && !accessException(sheet,item) && item.key!=='equipamento-unico' && portador && !sheet.traits.some(t=>t.key==='portador' && t.answers?.artifact===power.name)) warn('Selecione '+title+' no Traço Portador.', 'resources');
    const inherent = gifts.powers[item.key] ?? 0;
    if (!power && !item.name.trim()) warn('Dê um nome ao Poder personalizado.', 'powers', item.id);
    if (item.key === 'equipamento-unico') {
      if (item.equipped) uniqueItems++;
      if (!item.embeddedPower || !item.equipmentKind || !item.name?.trim()) warn('Identifique o Equipamento Único e escolha o tipo e o Poder incorporado.', 'powers', item.id);
    }
    if (item.key === 'treinamento-adicional') {
      const extra = additionalTrainingOptions(sheet).find((choice) => choice.id === item.choices?.[0]?.key);
      if (!extra || (learnedExtra.has(extra.id) && !extra.repeatable)) warn('Escolha uma técnica válida de Treinamento Adicional.', 'powers', item.id);
      else learnedExtra.add(extra.id);
    }
    if (power && (choiceCount(configured.key, item.grade)||configured.key==="treinamento-adicional")) {
      const options = configured.key==="treinamento-adicional"?additionalTrainingOptions(sheet):choicesForPower(configured.key, item.grade);
      const selected = (item.choices ?? []).filter((choice) => choice.key);
      const count = configured.key==="treinamento-adicional"?1:choiceCount(configured.key, item.grade);
      if (selected.length < count) {
        const slot=Array.from({length:count},(_,i)=>i).find(i=>!item.choices?.[i]?.key);
        warn(title+' ainda tem escolhas a preencher. Você selecionou '+selected.length+' de '+count+'.','powers',item.id,'powers.'+item.id+'.choices.'+slot+'.key');
      }
      if (selected.length > count || selected.some((choice) => !options.some((entry) => entry.id === choice.key))) {
        error('Revise as escolhas e o Grau em ' + title + '.', 'powers', item.id);
      }
      const keys = new Set();
      let firstPassives = 0;
      for (const [slot, choice] of (item.choices ?? []).entries()) {
        const exact = options.find((entry) => entry.id === choice.key);
        if (!exact) continue;
        if (keys.has(choice.key) && !exact.repeatable) error(title + ' tem uma escolha repetida.', 'powers', item.id);
        const detail=techniqueField(exact.name);
        if(detail && (!choice.detail.trim() || detail[1]&&!detail[1].includes(choice.detail))) warn(title+' · '+exact.name+' — '+detail[0]+'.','powers',item.id,'powers.'+item.id+'.choices.'+slot+'.detail');
        if (martialPowers.includes(configured.key) && slot < 2 && exact.passive) firstPassives++;
        if (configured.key!=="treinamento-adicional" && exact.rank > maxChoiceRank(configured.key,slot,item.grade)) error('Há uma escolha acima do Grau disponível nesta posição.', 'powers', item.id);
        keys.add(choice.key);
      }
      if (firstPassives > 1) error('Escolha até uma técnica passiva entre as duas iniciais de ' + title + '.', 'powers', item.id);
    }
    const price=powerQuote(sheet,item,gifts);
    const cost=price.total;
    if (price.limitations.conflict) warn('Confirme se a limitação opcional de '+title+' já está nas limitações aprovadas.',
      'powers',item.id,'powers.'+item.id+'.limitationDecision');
    if (cost == null) warn('Informe o custo de ' + title + ' em PAX.', 'powers', item.id);
    else costs.powers += cost;
    if (power && origin) {
      const isArtifact = power.group === 'Artefato';
      if (isArtifact && item.key !== 'equipamento-unico' && !inside && !inherent && !accessException(sheet,item)) outsideArtifacts++;
      if (blockedByOrigin(sheet, power) && !accessException(sheet,item)) {
        error(title + ' fica fora do kit permitido para ' + origin.name + '.', 'powers', item.id);
      }
      if (item.grade > Math.max(inherent, maxPowerGrade(sheet, power))) {
        error(title + ' excede o Grau disponível para este Tier e Origem.', 'powers', item.id);
      }
      if (origin.id === 'metahumano' && item.grade === tier.grade && !(sheet.homebrew && item.approvedGrade >= item.grade)) metaMax++;
      if (item.limited && isArtifact) error('A Limitação de Poder com desconto não se aplica a Artefatos.', 'powers', item.id);
      if (item.limited && !item.note?.trim()) warn('Descreva a Limitação de ' + title + ' nas notas do Poder.', 'powers', item.id);
    }
    if(sheet.homebrew&&item.usagePanels?.includes('dependency')&&!equippedDependencies(sheet,item).some(target=>target.id===item.requiredEquipped)) warn('Escolha o equipamento em uso exigido por '+title+'.','powers',item.id);
    if(!powerAccessEnabled(sheet,item)) continue;
    if (item.key === 'superforca') {
      activeAttrs.Potência += 2 * item.grade;
      effects.push('Superforça • Potência +'+2*item.grade);
    }
    if (item.key === 'forca-de-aceleracao') {
      activeAttrs.Agilidade += 3 * item.grade;
      effects.push('Força de Aceleração • Agilidade +'+3*item.grade);
    }
    if(item.key==='armadura-egide' && item.equipped){
      rd+=item.grade;
      effects.push('Ressonador Defletor • RD +'+item.grade);
    }
    if (item.key === 'invulnerabilidade') {
      effects.push('Invulnerabilidade • Defesa e RD +'+item.grade);
      defense += item.grade;
      rd += item.grade;
    }
    if (item.key === 'presas-garras') naturalWeaponBonus = item.grade;
    if (item.key === 'resistencia-aprimorada') {
      effects.push('Resistência Aprimorada • Resistência +2, Defesa e RD +'+item.grade);
      activeAttrs.Resistência += 2;
      defense += item.grade;
      rd += item.grade;
    }
    if (item.key === 'velocidade-sobre-humana') {initiative += 5;effects.push('Velocidade Sobre-Humana • Iniciativa +5');}
  }
  const martial = activePowerRows.find(item => item.key === 'artes-marciais')?.grade ?? 0;
  const trained = name => martial && activePowerRows.some(item =>
    ['artes-marciais', 'treinamento-adicional'].includes(item.key) &&
    item.choices?.some(choice => choice.key === 'artes-marciais:' + name)) ? martial : 0;
  const mastered=(key,id)=>activePowerRows.some(t=>[key,'treinamento-adicional'].includes(t.key)&&t.choices?.some(c=>c.key===key+':'+id))?
    activePowerRows.find(t=>t.key===key)?.grade||0:0;
  const blades=id=>mastered('armas-brancas',id);
  const shooter=id=>mastered('atirador',id);
  const fortification=trained('fortificacao-corporal');
  const quickDraw=blades('saque-rapido');
  const rhythm=blades('ritmo-afiado');
  const aim=shooter('mira-mortifera');
  rd+=fortification+trained('corpo-perfeito');
  initiative+=quickDraw;
  activeAttrs.Potência+=rhythm;
  activeAttrs.Precisão+=aim;
  if(fortification) effects.push('Fortificação Corporal • RD e Determinação +'+fortification);
  if(trained('corpo-perfeito')) effects.push('Corpo Perfeito • RD +'+martial+', uma caixa adicional e sem penalidade de Ferido');
  if(quickDraw) effects.push('Saque Rápido • Iniciativa +'+quickDraw+' e Vantagem no primeiro ataque da Cena');
  if(rhythm) effects.push('Ritmo Afiado • Potência e Dano com armas brancas +'+rhythm);
  if(aim) effects.push('Mira Mortífera • Precisão e Dano com armas à distância +'+aim);
  const pugilist = trained('pugilista');
  const martialArtist = trained('artista-marcial');
  activeAttrs.Potência += pugilist;
  activeAttrs.Espírito += martialArtist;
  defense += trained('lutador-acrobata');
  if (powerRows.some(({ key }) => key === 'forca-de-aceleracao')) {
    if (powerRows.some(({ key }) => key === 'velocidade-sobre-humana')) error('Força de Aceleração e Velocidade Sobre-Humana são incompatíveis.', 'powers');
  }
  if (uniqueItems > Math.max(1, Math.floor(activeAttrs.Espírito / 3))) error('O limite de Equipamentos Únicos portados depende do Espírito. Confira quais o herói leva.', 'powers');
  if (metaMax > 1) error('Na criação de Metahumano, apenas um Poder pode alcançar o teto do Tier.', 'powers');
  if (outsideArtifacts > Number(portador)) error('Artefatos fora do kit exigem Portador para cada acesso permitido.', 'powers');
  const hasTrait=(id)=>gifts.traits.has(id)||selected.traits.some(({key})=>key===id);
  const hasKnowledge=(id)=>gifts.knowledge.has(id)||selected.knowledge.some(({key})=>key===id);
  if (hasTrait('forca-interior')) {
    if (sheet.origin !== 'humano') error('Força Interior exige a Origem Humano.', 'resources');
    activeAttrs.Mente += 2;
    activeAttrs.Espírito += 2;
  }
  const intellect = hasTrait('intelecto-brilhante');
  if (intellect) {
    if (activeAttrs.Mente < 9) error('Intelecto Brilhante exige Mente 9 ou maior.', 'resources');
    activeAttrs.Mente += 3;
  }
  if (hasTrait('atirador-nato') && !powerRows.some(({ key }) => key === 'atirador')) error('Atirador Nato exige Atirador.', 'resources');
  if (hasTrait('magia-falada') && !powerRows.some(({ key }) => powerById[key]?.group === 'Magia')) error('Magia Falada exige Magia.', 'resources');
  if (hasTrait('motorista-fantastico') && !hasKnowledge('pilotagem')) error('Motorista Fantástico exige Pilotagem.', 'resources');
  if (hasTrait('metalutador') && sheet.origin !== 'metahumano') error('Metalutador exige a Origem Metahumano.', 'resources');
  for (const item of selected.knowledge) {
    const option = knowledgeById[item.key];
    costs.knowledge += quoteResource(sheet, 'knowledge', item, gifts);
    if (!option && !item.name.trim()) warn('Complete o nome de um Conhecimento.', 'resources', item.id);
  }
  for (const item of selected.traits) {
    const option = traitById[item.key];
    if (option?.expansion && !sheet.expansion) error('Ative Vanguard Bay para usar ' + option.name + '.', 'tier');
    costs.traits += quoteResource(sheet, 'traits', item, gifts);
    if (item.key === 'fama' && sheet.tier === 'D') error('Fama exige Tier C ou superior.', 'resources', item.id);
    if (!option && !item.name.trim()) warn('Complete o nome de um Traço.', 'resources', item.id);
  }
  if (hasTrait('casca-grossa')) rd += 2;
  let armorCount = 0;
  for (const item of selected.equipment) {
    const gear = equipmentById[item.key];
    costs.equipment += quoteResource(sheet, 'equipment', item, gifts);
    if (gear?.group === 'Arma' && item.key === 'arma-marcial' && !item.weaponType) warn('Escolha o tipo da arma marcial.', 'resources', item.id);
    if (gear?.group === 'Arma' && item.key === 'arma-a-distancia' && item.material === 'metal-enesimo') error('Metal Enésimo para armas se aplica às marciais.', 'resources', item.id);
    if ((!gear || gear.group==='Arma') && !item.name.trim()) warn('Complete o nome de um Equipamento.', 'resources', item.id);
    if(gear?.group==='Arma' && (item.atlante||item.answers.model==='Tridente') && sheet.origin==='atlante') effects.push('Treinamento Atlante • Ataque com '+(item.name||gear.name)+' +'+number);
    if(gear?.group==='Arma' && slug(item.name||'') && sheet.traits.some(t=>t.key==='arma-iconica' && t.answers?.weaponId===item.id)) effects.push('Arma Icônica • Ataque e Dano com '+item.name+' +2');
    if (item.equipped && gear?.group === 'Armadura') {
      armorCount++;
      effects.push(gear.name+' • Defesa '+sign(gear.defense)+', RD '+sign(gear.rd)+', Agilidade '+sign(gear.agility));
      defense += gear.defense;
      rd += gear.rd;
      activeAttrs.Agilidade += gear.agility;
    }
  }
  if (armorCount > 1) error('Use uma armadura por vez.', 'resources');
  if (armorCount && powerRows.some((item) => item.key === 'exoesqueleto' && item.equipped)) error('Armadura e Exoesqueleto não podem ser usados ao mesmo tempo.', 'powers');
  const spent = Object.values(costs).reduce((sum, value) => sum + value, 0);
  const budget = tier.pax + sheet.earned;
  const left = budget - spent;
  if (left < 0) error('O gasto passou em ' + Math.ceil(-left) + ' PAX do orçamento. Reduza uma compra ou confira onde aplicou o Grau gratuito em Poderes.', 'review');
  let suitStrength=false;
  for(const item of activePowerRows.filter(p=>p.key==='exoesqueleto' && p.equipped)){
    const has=key=>item.choices?.some(c=>c.key==='exoesqueleto:'+key);
    if(has('sistemas-de-forca')){
      suitStrength=true;
      activeAttrs.Potência=10+3*(item.grade-1);
      effects.push('Exoesqueleto em uso • Potência definida em '+activeAttrs.Potência);
    }
    if(has('blindagem-composta')){
      defense+=item.grade;
      rd+=2;
      effects.push('Blindagem Composta • Defesa +'+item.grade+' e RD +2');
    }
  }
  if(hasTrait('casca-grossa')) effects.push('Casca-Grossa • RD +2');
  if(hasTrait('forca-interior')) effects.push('Força Interior • Mente e Espírito +2');
  if(intellect) effects.push('Intelecto Brilhante • Mente +3 e desconto em Conhecimentos');
  if(sheet.archetype==='genio') effects.push('Gênio • Iniciativa −'+activeAttrs.Mente);
  if(pugilist) effects.push('Pugilista • '+(suitStrength?'':'Potência +'+pugilist+' e ')+'Dano desarmado +'+pugilist);
  if(martialArtist) effects.push('Artista Marcial • Espírito e Ataque desarmado +'+martialArtist);
  if(trained('lutador-acrobata')) effects.push('Lutador Acrobata • Defesa +'+trained('lutador-acrobata'));
  const maxDeterm = Math.max(0, tier.determ + fortification + activeAttrs.Resistência + activeAttrs.Espírito + sheet.determinationPax + sheet.bonus.determ);
  const currentDeterm = sheet.scene.current ?? maxDeterm;
  initiative += activeAttrs.Agilidade - (sheet.archetype === 'genio' ? activeAttrs.Mente : 0);
  attackBonus += tier.attack + activeAttrs.Precisão;
  return {
    effects,attached,quickDraw,aim,rhythm,impact:blades('mestre-do-impacto'),pierce:blades('mestre-da-perfuracao'),
    sniper:shooter('franco-atirador'),precise: !!trained('golpe-preciso'), jab: !!trained('jab-direto'), pugilist, martialArtist, suitStrength, budget, spent, left, costs, attrs: activeAttrs, powerRows:allPowerRows, selected, gifts, warnings, errors, review, maxDeterm, currentDeterm,
    defense, rd: Math.max(0, rd), initiative, attack: attackBonus, die: tier.die, naturalWeaponBonus,
  };
}

export function sheetReview(sheet, stats = calculate(sheet)) {
  const issues = [...stats.review];
  const add = (message, step, resource, field) => issues.push({ message, step, resource, field });
  for(const [type,index] of [['traits',traitById],['knowledge',knowledgeById],['powers',powerById]]) {
    const rows=type==='powers'?stats.powerRows:sheet[type];
    const step=type==='powers'?'powers':'resources';
    for(const row of rows) for(const f of decisions(row,sheet)){
      if(!f.value.trim() || f.options&&!f.options.includes(f.value)) add((index[row.key]?.name||row.name)+' — '+f.label,step,row.id,type+'.'+row.id+'.answers.'+f.id);
    }
    if(type!=='powers') for(const key of stats.gifts[type]){
      if(!rows.some(t=>t.key===key)) for(const f of decisions({key},sheet))
        add('Configure '+index[key].name+' — '+f.label,step,'grant-'+key,type+'.grant-'+key+'.answers.'+f.id);
    }
  }
  if((stats.gifts.knowledge.has('tecnologia')||sheet.knowledge.some(t=>t.key==='tecnologia'))&&!sheet.scene.techGadget)
    add('Tecnologia — escolha o Apetrecho gratuito desta Edição.','resources',undefined,'scene.techGadget');
  if((stats.gifts.traits.has('perene')||sheet.traits.some(t=>t.key==='perene'))&&!pereneKnowledge.includes(sheet.pereneKnowledge)) add('Perene — escolha o Conhecimento gratuito.','resources',undefined,'pereneKnowledge');
  if(sheet.origin==='homo-magi' && powerById[sheet.magicTradition]?.group!=='Magia') add('Escolha a tradição mágica com desconto.','origin');
  const grants = grantedOptions(sheet);
  if (grants.length && !grants.includes(sheet.skillPower)) add('Escolha o Poder concedido pela Habilidade.', 'archetype');
  if (sheet.skills.includes('Criado em Laboratório') && !labOptions.includes(sheet.labKnowledge)) add('Escolha o Conhecimento de laboratório.', 'archetype');
  if (sheet.skills.includes('Herança Real') && (!sheet.royalForm.trim() || !royalOptions.includes(sheet.royalPower))) add('Defina a forma e o Poder da Herança Real.', 'archetype');
  if (sheet.skills.includes('Passos Ancestrais') && !Object.values(archetypeById).some(a => a.id !== sheet.archetype && (a.source !== 'Vanguard Bay' || sheet.expansion) && a.skills.includes(sheet.legacySkill))) add('Escolha uma Habilidade herdada.', 'archetype');
  if (sheet.skills.includes('Cobaia Número 10') && !sheet.experimentAlly.trim()) add('Combine o aliado com o Editor.', 'archetype');
  if (sheet.archetype === 'revolucionario' && !sheet.manifesto.trim()) add('Escreva as diretrizes do Manifesto.', 'archetype');
  if (sheet.archetype === 'detetive' && (!sheet.detectiveCase?.trim() || !sheet.caseImpact?.trim()))
    add(sheet.detectiveCase?.trim()?'Caso Arquivado — combine com o Editor como o caso afeta seu herói quando volta à tona.':'Caso Arquivado — qual caso seu herói ainda precisa resolver?', 'archetype', undefined, sheet.detectiveCase?.trim()?'caseImpact':'detectiveCase');
  if (sheet.archetype === 'campeao-do-amanha' && !['Dar o Exemplo','A César o que é de César','Proteção'].includes(sheet.conductCode))
    add('Escolha o Código de Conduta que o herói segue.', 'archetype');
  if (sheet.homebrew && !sheet.homebrewNote.trim()) add('Registre as regras combinadas com o Editor na etapa Tier.', 'tier');
  if (sheet.limitName.trim() &&
      (!limitationTypes.includes(sheet.limitType) || (personalLimit(sheet).question && !sheet.limitNote.trim()))) {
    add(!limitationTypes.includes(sheet.limitType)?'Escolha o tipo da Limitação.':personalLimit(sheet).question, 'identity',undefined,!limitationTypes.includes(sheet.limitType)?'limitType':'limitNote');
  }
  if (sheet.origin === 'humano' &&
      (!knowledgeById[sheet.originKnowledge] || traitById[sheet.humanTrait]?.pax !== 4 ||
        (traitById[sheet.humanTrait]?.expansion && !sheet.expansion))) {
    if (sheet.originKnowledge && sheet.humanTrait) add('Use um Conhecimento do catálogo e um Traço Simples disponível para Versatilidade.', 'origin');
  }
  if (sheet.origin === 'clone' &&
      (!knowledgeById[sheet.originKnowledge] || powerById[sheet.cloneExtra]?.group !== 'Superpoder' || sheet.cloneExtra==='forca-de-aceleracao' || sheet.cloneKit.includes('forca-de-aceleracao'))) {
    if (sheet.originKnowledge && sheet.cloneExtra) add('Escolha o Conhecimento herdado e o Superpoder de Algo Mais.', 'origin');
  }
  if(sheet.origin==='novo-deus' && ['A','S'].includes(sheet.tier) && sheet.exclusivePower &&
    (!powerById[sheet.exclusivePower] || inOriginKit(sheet,powerById[sheet.exclusivePower]) || sheet.exclusivePower==='forca-de-aceleracao'))
    add('Escolha um Poder exclusivo disponível fora do kit ou deixe em branco.','origin',undefined,'exclusivePower');
  if (sheet.origin === 'construto' && (!originElements.includes(sheet.constructElement) || !improvements.includes(sheet.constructUpgrade))) {
    if (sheet.constructElement && sheet.constructUpgrade) add('Escolha um elemento e uma Melhoria do catálogo do Construto.', 'origin');
  }
  for (const [rows, options, label] of [
    [sheet.powers, powerById, 'Poder'], [sheet.knowledge, knowledgeById, 'Conhecimento'],
    [sheet.traits, traitById, 'Traço'], [sheet.equipment, equipmentById, 'Equipamento'],
  ]) {
    for (const item of rows) {
      const spec = options[item.key];
      const name = item.name.trim() || spec?.name || label + ' sem nome';
      const variableCost = item.key === 'pedra-filosofal';
      const step = label === 'Poder' ? 'powers' : 'resources';
      if (!spec && (!item.name.trim() || (item.pax == null && (label !== 'Poder' || item.gradePax == null)) || !item.note.trim())) {
        add('Preencha nome, PAX e efeito de ' + name + '.', step, item.id);
      }
      if ((!spec || (item.pax != null && !variableCost)) && !sheet.homebrew) {
        add(name + ' usa uma opção personalizada. Remova o ajuste ou habilite Homebrew na etapa Tier.', step, item.id);
      }
    }
  }
  if (!sheet.homebrew && Object.values(sheet.bonus).some(Boolean)) {
    add('Zere os ajustes manuais em Atributos ou registre a regra em Homebrew.', 'stats');
  }
  for (const attack of sheet.attacks) {
    if (!attack.name.trim() || !attack.damage.trim() || !attack.damageType || !attack.reach.trim()) {
      add('Preencha nome, dano, tipo e alcance dos ataques cadastrados.', 'resources', attack.id);
    }
  }
  return [...new Map(issues.map((issue) => [issue.message + ':' + (issue.resource ?? '') + ':' + (issue.field ?? ''), issue])).values()];
}

export function sheetIssues(sheet, stats = calculate(sheet)) {
  return [...new Set(sheetReview(sheet, stats).map(({ message }) => message))];
}

// A mesma proposta alimenta o catálogo e a inclusão. Compras extras aparecem antes do toque.
export function catalogPlan(sheet,type,key,stats=calculate(sheet)) {
  const gifts=stats.gifts;
  const power=powerById[key];
  if(type==='traits'){
    if(key==='metalutador' && sheet.origin!=='metahumano') return {reason:'Exige Origem Metahumano'};
    if(key==='forca-interior' && sheet.origin!=='humano') return {reason:'Exige Origem Humano'};
    if(key==='intelecto-brilhante' && stats.attrs.Mente<9) return {reason:'Exige Mente +9 ou mais'};
    if(key==='fama' && sheet.tier==='D') return {reason:'Exige Tier C ou superior'};
    if(key==='magia-falada' && !stats.powerRows.some(p=>powerById[p.key]?.group==='Magia'))
      return {reason:'Escolha uma tradição em Poderes primeiro'};
    if(key==='motorista-fantastico' && !gifts.knowledge.has('pilotagem') && !sheet.knowledge.some(k=>k.key==='pilotagem'))
      return {list:'knowledge',row:{key:'pilotagem'},name:'Pilotagem',cost:quoteResource(sheet,'knowledge',{key:'pilotagem'},gifts)};
    if(key==='atirador-nato' && !stats.powerRows.some(p=>p.key==='atirador')){
      const row={key:'atirador',grade:1};
      if(blockedByOrigin(sheet,powerById.atirador)||maxPowerGrade(sheet,powerById.atirador)<1)
        return {reason:'Atirador indisponível para esta ficha'};
      return {list:'powers',row,name:'Atirador · Grau 1',cost:quotePower(sheet,row,gifts.powers)};
    }
  }
  if(type!=='powers'||!power) return {};
  if(blockedByOrigin(sheet,power)) return {reason:'Indisponível para esta Origem'};
  if(power.group!=='Artefato'||key==='equipamento-unico'||!sheet.origin||inOriginKit(sheet,power)||gifts.powers[key]) return {};
  const existing=sheet.traits.find(t=>t.key==='portador');
  if(existing?.answers.artifact && existing.answers.artifact!==power.name)
    return {reason:'Portador já vinculado a '+existing.answers.artifact};
  if(sheet.powers.some(p=>p.key!==key && p.key!=='equipamento-unico' && powerById[p.key]?.group==='Artefato' &&
    !inOriginKit(sheet,powerById[p.key]) && !gifts.powers[p.key])) return {reason:'Só um Artefato fora do kit'};
  if(existing) return {authorized:true};
  return {list:'traits',row:{key:'portador',answers:{artifact:power.name}},name:'Portador',cost:traitById.portador.pax};
}


// Desfaça apenas a compra vinculada que ainda está intacta.
export function removeLinkedPurchase(sheet,list,id){
  const parent=sheet[list].find(row=>row.id===id);
  if(!parent) return;
  sheet[list]=sheet[list].filter(row=>row.id!==id);
  const type=list==='powers'?'traits':parent.key==='atirador-nato'?'powers':'knowledge';
  const expected=list==='powers' && powerById[parent.key]?.group==='Artefato'?'portador':
    parent.key==='atirador-nato'?'atirador':parent.key==='motorista-fantastico'?'pilotagem':'';
  if(!expected) return;
  sheet[type]=sheet[type].filter(row=>{
    if(row.addedFor!==id || row.key!==expected) return true;
    const initial=normalizeRow({id:row.id,addedFor:id,key:expected,
      answers:expected==='portador'?{artifact:powerById[parent.key].name}:{}});
    const keep=JSON.stringify(normalizeRow(row))!==JSON.stringify(initial) ||
      (type==='powers' && sheet.freePower===row.key);
    if(keep) row.addedFor='';
    return keep;
  });
}
