import { edgeKinds } from './roll-edges.mjs';
import { attributes } from './entropy-data.mjs';

const integer = (value,min,max) => Math.max(min,Math.min(max,Math.trunc(Number(value))||0));
export const effectTargets = [...attributes,'Defesa','RD','Iniciativa','Determinação máxima'];
export const effectWindows = {'turn':'Turnos','round':'Rodadas','scene':'Até o fim da Cena','manual':'Até ser encerrado'};
const clean=(value,size)=>typeof value==='string'?value.trim().slice(0,size):'';

export function normalizeEffects(raw) {
  return (Array.isArray(raw)?raw:[]).slice(0,30).filter(row=>row&&typeof row.id==='string'&&/^[\w-]{1,95}$/.test(row.id)&&clean(row.name,120))
    .map(row=>({
      id:row.id,name:clean(row.name,120),note:clean(row.note,500),power:clean(row.power,95),
      window:Object.hasOwn(effectWindows,row.window)?row.window:'scene',remaining:integer(row.remaining,1,100),
      target:effectTargets.includes(row.target)?row.target:'',delta:integer(row.delta,-100,100),
      edgeKind:Object.hasOwn(edgeKinds,row.edgeKind)?row.edgeKind:'',
      edgeDirection:integer(row.edgeDirection,-1,1),once:row.once===true||row.once==='on',
    }));
}

export function tickEffects(scene,window) {
  scene.effects=(scene.effects??[]).flatMap(effect=>{
    if (effect.window!==window) return [effect];
    if (effect.window==='scene' || effect.remaining<=1) return [];
    return [{...effect,remaining:effect.remaining-1}];
  });
}

export function applyEffectValues(stats,effects) {
  if (!effects.length) return stats;
  const result={...stats,attrs:{...stats.attrs}};
  const keys={'Defesa':'defense','RD':'rd','Iniciativa':'initiative','Determinação máxima':'maxDeterm'};
  for (const effect of effects) {
    if (attributes.includes(effect.target)) {
      result.attrs[effect.target]+=effect.delta;
      if (effect.target==='Precisão') result.attack+=effect.delta;
      if (effect.target==='Agilidade') result.initiative+=effect.delta;
      if (['Resistência','Espírito'].includes(effect.target)) result.maxDeterm+=effect.delta;
    } else if (Object.hasOwn(keys,effect.target)) result[keys[effect.target]]+=effect.delta;
  }
  result.maxDeterm=Math.max(0,result.maxDeterm);
  if (result.maxDeterm !== stats.maxDeterm) {
    const wasFull=stats.currentDeterm===stats.maxDeterm;
    result.currentDeterm=wasFull?result.maxDeterm:Math.min(result.maxDeterm,stats.currentDeterm);
  }
  result.rd=Math.max(0,result.rd);
  return result;
}
