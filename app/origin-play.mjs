import {powerById,tierNumber,tierOrder} from './entropy-data.mjs';

export function originState(origin,raw={}) {
  const v=raw?.owner===origin?raw:{};
  const count=(x,max)=>Math.max(0,Math.min(max,Math.trunc(Number(x)||0)));
  const state={owner:origin};
  for(const key of ['submerged','lost','red','green','dark','fire','deprived','broken','emotion'])
    state[key]=v[key]===true;
  state.sister=tierOrder.includes(v.sister)?v.sister:'';
  state.drain=count(v.drain,100);
  state.rounds=count(v.rounds,3);
  state.languages=Array.isArray(v.languages)?v.languages.filter(x=>typeof x==='string').slice(0,100).map(x=>x.slice(0,80)):[];
  state.tests=count(v.tests,100);
  state.damage=count(v.damage,12);
  state.temporary=[];
  return state;
}

export function originEffects(sheet) {
  const s=sheet.scene.environment;
  const effects=[];
  switch(sheet.origin){
    case 'amazona': if(s.sister) effects.push('Irmandade · +'+Math.max(tierNumber(sheet.tier),tierNumber(s.sister))+' DET');break;
    case 'atlante': if(s.submerged) effects.push('Submerso · +1 Grau em Velocidade Sobre-Humana');break;
    case 'mitico': if(s.lost) effects.push('Sem Fonte de Poder · todos os Poderes suspensos');break;
    case 'kryptoniano':
      if(s.green) effects.push('Kryptonita verde · Vulnerável e sem Superpoderes');
      if(s.red) effects.push('Sol vermelho · sem Superpoderes');
      if(s.dark) effects.push('Sem sol amarelo · −1 Grau ao encerrar a Cena');
      if(s.drain) effects.push('Superpoderes · −'+s.drain+' Grau(s)');
      break;
    case 'marciano': if(s.fire) effects.push('Fogo Próximo · Assustado');break;
    case 'thanagariano': if(s.broken) effects.push('Asas destruídas · Voo suspenso');break;
    case 'tamaraneano':
      if(s.rounds===3) effects.push('Voo e Disparo Energético suspensos até um Interlúdio sob sol ou luz UV');
      else if(s.deprived) effects.push('Privação UV · '+s.rounds+'/3 Rodadas concluídas');
      if(s.emotion) effects.push('Empatia Volátil · Vantagem na próxima rolagem de ataque ou teste');
      if(s.languages.length) effects.push('Idiomas até o fim da Edição · '+s.languages.join(', '));
      break;
    case 'clone':
      if(s.tests) effects.push('Matriz Imperfeita · teste de Resistência pendente');
      if(s.damage) effects.push('Dano pendente · '+s.damage);
      for(const row of s.temporary) effects.push('Até o fim da Cena · '+powerById[row.key].name+' '+row.grade);
  }
  return effects;
}

export function activePowers(sheet,rows){
  const s=sheet.scene.environment;
  const origin=sheet.origin;
  if(origin==='mitico' && s.lost) return [];
  if(origin==='thanagariano' && s.broken) return rows.filter(p=>p.key!=='voo');
  if(origin==='tamaraneano' && s.rounds===3) return rows.filter(p=>!['voo','disparo-energetico'].includes(p.key));
  if(origin==='kryptoniano' && (s.green||s.red||s.drain))
    return rows.map(p=>powerById[p.key]?.group==='Superpoder'?{...p,grade:s.green||s.red?0:p.grade-s.drain}:p).filter(p=>p.grade>0);
  if(origin==='clone' && s.temporary.length) return [...rows,...s.temporary.filter(p=>!rows.some(r=>r.key===p.key))];
  const bonus=origin==='atlante'&&s.submerged?'velocidade-sobre-humana':'';
  if(!bonus) return rows;
  if(rows.some(p=>p.key===bonus)) return rows.map(p=>p.key===bonus?{...p,grade:p.grade+1}:p);
  return [...rows,{key:bonus,id:'scene-'+bonus,grade:1,choices:[],answers:{},granted:true,pax:null}];
}

export function changeEnvironment(sheet,key,value){
  const s=sheet.scene.environment;
  if(key==='sister') s.sister=tierOrder.includes(value)?value:'';
  else if(key==='restore') s.drain=0;
  else if(key==='emotion' && sheet.scene.sceneUses.includes('emotion')) return false;
  else if(typeof s[key]==='boolean') s[key]=!s[key];
  else return false;
  if(key==='deprived' && !s.deprived && s.rounds<3) s.rounds=0;
  return true;
}
