import { attributes, tiers } from './entropy-data.mjs';
import { integer, uid } from './entropy.mjs';
import { randomIndex } from './randomness.mjs';
import { resolveCheck } from './check-resolution.mjs';

export const actorRoles = ['Brutamonte','Capanga','Chefão','Furtivo','General','Gênio','Gigante','Grupo','Monstro Imortal','Predador','Vilão'];
export const groupAreas = ['','Próximo','Afastado','Distante','Zona inteira'];
const groupFactors = [1,3,4,5,10];
const bases = {E:{determ:5,defense:12,attack:0,die:'1d6'},...tiers};
const clonePowers = ['Presas/Garras','Telecinese','Forma Gigante','Voo','Teletransporte','Metamorfose Corporal'];
const clean = (value,limit=1400) => typeof value === 'string' ? value.trim().slice(0,limit) : '';
const has = (actor,role) => actor.classes.includes(role);

export function actorRules(actor) {
  const capanga = has(actor,'Capanga');
  const villain = has(actor,'Vilão');
  const boss = has(actor,'Chefão');
  return {
    boxes:capanga?0:villain?Math.min(10,2+actor.heroes):3,
    actions:capanga?1:3+Number(villain&&boss),
    extra:!capanga&&(villain||boss),
  };
}

export function actorDefaults(tier, attr={}) {
  const base=bases[tier] || bases.D;
  return { det:base.determ,defense:base.defense,rd:0,initiative:10+(attr.Agilidade||0),
    attacks:'Ataque '+(base.attack+(attr.Precisão||0))+' · '+base.die };
}

export function normalizeActor(raw) {
  const classes=actorRoles.filter(role=>raw?.classes?.includes?.(role));
  const tier=Object.hasOwn(bases,raw?.tier)||['S+','Especial'].includes(raw?.tier)? raw.tier:'D';
  const attr=Object.fromEntries(attributes.map(key=>[key,integer(raw?.attr?.[key],-300,300)]));
  const defaults=actorDefaults(tier,attr);
  const group=classes.includes('Grupo');
  const area=group && groupAreas.includes(raw?.area) ? raw.area : group ? groupAreas[1] : '';
  const defaultDet=defaults.det*groupFactors[groupAreas.indexOf(area)];
  const actor={
    id:typeof raw?.id==='string'&&/^[\w-]{1,95}$/.test(raw.id)?raw.id:uid(),
    name:clean(raw?.name,130),kind:raw?.kind==='legado'?'legado':'ameaca',
    tier,classes,attr,area,heroes:integer(raw?.heroes??4,1,20),scene:clean(raw?.scene,95),
    source:clean(raw?.source,100),adapted:raw?.adapted===true,
    det:integer(raw?.det??defaultDet,0,100000),defense:integer(raw?.defense??defaults.defense,0,1000),
    rd:integer(raw?.rd??defaults.rd,0,1000),initiative:integer(raw?.initiative??defaults.initiative,-300,1000),
    attacks:clean(raw?.attacks??defaults.attacks),powers:clean(raw?.powers),notes:clean(raw?.notes,3000),
    status:clean(raw?.status,300),currentArea:group && groupAreas.includes(raw?.currentArea)?raw.currentArea:area,
    groupReference:raw?.groupReference==null?null:integer(raw.groupReference,0,100000),
    ko:raw?.ko===true,reaction:raw?.reaction===true,returned:raw?.returned===true,
    turn:integer(raw?.turn,0,100000),expires:integer(raw?.expires,0,100000),
    extraUsed:integer(raw?.extraUsed,0,1048575),last:clean(raw?.last,500),
    temporary:clonePowers.includes(raw?.temporary)?raw.temporary:'',
  };
  const rules=actorRules(actor);
  actor.current=integer(raw?.current??actor.det,0,100000);
  actor.marked=integer(raw?.marked,0,rules.boxes);
  actor.actions=integer(raw?.actions??rules.actions,0,rules.actions);
  return actor;
}

export function actorFromBook(entry, heroes=4) {
  if (!entry || entry.referenceOnly) return null;
  return normalizeActor({...entry,id:undefined,source:entry.id,heroes,notes:[
    entry.origin,entry.role,entry.pax&&entry.pax+' PAX',entry.notes,
    entry.special?.length&&'Habilidades da ficha: '+entry.special.join(', '),
  ].filter(Boolean).join(' · ')});
}

function mark(actor,rules,crypto) {
  if (actor.marked>=rules.boxes) return;
  actor.marked++;
  if (actor.source==='clone-defeituoso') {
    actor.temporary=clonePowers[randomIndex(6,crypto)];
    actor.expires=actor.turn+2;
  }
  if (actor.marked===rules.boxes) actor.ko=true;
}

export function runActor(previous, {action, value, rd, condition, critical, hero, face, target}, crypto) {
  const actor={...previous};
  const rules=actorRules(actor);
  if (action==='reset') return normalizeActor({...actor,current:null,marked:0,actions:null,extraUsed:0,ko:false,
    currentArea:actor.area,groupReference:null,temporary:'',turn:0,expires:0,reaction:false,returned:false,last:''});
  if (action==='round') {
    actor.extraUsed=0;
    actor.reaction=false;
    if (actor.ko && has(actor,'Monstro Imortal') && !actor.returned) {
      actor.returned=true;
      actor.ko=false;
      actor.marked=Math.max(0,actor.marked-1);
      actor.current=Math.floor(actor.det/2);
      actor.last='Monstro Imortal voltou com '+actor.current+' DET.';
    }
    return actor;
  }
  if (action==='turn') {
    if (actor.ko) return previous;
    actor.turn++;
    actor.actions=rules.actions;
    if (actor.temporary && actor.turn>=actor.expires) {
      actor.last=actor.temporary+' expirou.';
      actor.temporary='';
    }
    return actor;
  }
  if (actor.ko) return previous;
  if (action==='extra' && rules.extra && Number.isInteger(hero) && hero>=1 && hero<=actor.heroes) {
    const mask=1<<(hero-1);
    if (actor.extraUsed & mask) return previous;
    actor.extraUsed|=mask;
    actor.last='Ação ao final do turno do Herói '+hero+'.';
    return actor;
  }
  if (action==='action' && actor.actions>0) {
    actor.actions--;
    actor.last='Gastou 1 Ação.';
    return actor;
  }
  if (action==='block'||action==='dodge') {
    if (actor.actions<1||actor.reaction) return previous;
    actor.actions--;
    actor.reaction=true;
    actor.last=(action==='block'?'Bloqueio físico · ':'Esquiva · ')+(actor.defense+actor.attr[action==='block'?'Resistência':'Agilidade']);
    return actor;
  }
  if (action==='check' && Number.isInteger(value) && Number.isInteger(target)) {
    actor.last=value+' contra '+target+' · '+resolveCheck({total:value,target,face,attack:true}).outcome;
    return actor;
  }
  if (action!=='damage' || !Number.isInteger(value) || value<0) return previous;
  const net=Math.max(0,value-(rd??actor.rd));
  actor.last=net+' de Dano depois da RD.';
  if (!net) return actor;
  if (has(actor,'Capanga')) actor.ko=true;
  else if (critical && actor.current===0) {
    actor.marked=rules.boxes;
    actor.ko=true;
  } else if (condition || actor.current===0) mark(actor,rules,crypto);
  else {
    actor.current=Math.max(0,actor.current-net);
    if (!actor.current) mark(actor,rules,crypto);
    let area=groupAreas.indexOf(actor.currentArea);
    let threshold=actor.groupReference??actor.det;
    while (area>0 && threshold>0 && actor.current<=Math.floor(threshold/2)) {
      area--;
      threshold=Math.floor(threshold/2);
    }
    if (area!==groupAreas.indexOf(actor.currentArea)) {
      actor.currentArea=groupAreas[area];
      actor.groupReference=threshold;
      if (!area && !actor.ko) actor.current=bases[actor.tier]?.determ??actor.current;
      actor.last+=' '+(area?'O Grupo recuou para '+actor.currentArea+'.':'Os sobreviventes agem como uma Ameaça comum.');
    }
  }
  if (actor.ko) actor.last+=' K.O.';
  else if (actor.temporary) actor.last+=' Poder temporário: '+actor.temporary+' G1.';
  return actor;
}
