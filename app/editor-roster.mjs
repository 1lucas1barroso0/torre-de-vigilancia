import { actorRoles, actorRules, groupAreas } from './editor-actors.mjs';
import { publishedActors } from './published-actors.mjs';
import { attributes, slug } from './entropy-data.mjs';
import { button, esc, options } from './ui.mjs';

const pageURL = '/manual?leitura=completa#legados-ameaças-e-vilões-publicados';
const link = (entry) => '<a href="'+pageURL+'">Livro Básico · p. '+esc(entry.page)+'</a>';
const number = (label,name,value,min=0,max=100000,required=true) => '<label class="field">'+label+
  '<input type="number" name="'+name+'" value="'+esc(value??'')+'" min="'+min+'" max="'+max+'" step="1"'+(required?' required':'')+'></label>';
const note = (label,name,value,max=1400) => '<label class="field">'+label+'<textarea name="'+name+'" rows="2" maxlength="'+max+'">'+esc(value)+'</textarea></label>';

export function actorFields(actor,scenes) {
  return '<div class="form-grid two"><label class="field">Nome<input name="name" required maxlength="130" value="'+esc(actor?.name)+'"></label>'+
    '<label class="field">Ficha<select name="kind">'+options([{id:'ameaca',name:'Ameaça'},{id:'legado',name:'Legado'}],actor?.kind??'ameaca')+'</select></label>'+
    '<label class="field">Tier<select name="tier">'+options(['E','D','C','B','A','S','S+','Especial'],actor?.tier??'D')+'</select></label>'+
    '<label class="field">Cena<select name="scene">'+options(scenes.map(scene=>({id:scene.id,name:scene.title})),actor?.scene,'Sem cena')+'</select></label>'+
    number('Heróis em cena','heroes',actor?.heroes??4,1,20)+
    '<label class="field">Área inicial do Grupo<select name="area">'+options(groupAreas.slice(1),actor?.area||'Próximo')+'</select></label></div>'+
    '<fieldset><legend>Arquétipos da Ameaça</legend><div class="form-grid three">'+actorRoles.map(role=>'<label class="checkbox"><input type="checkbox" name="classes" value="'+role+'"'+(actor?.classes.includes(role)?' checked':'')+'> '+role+'</label>').join('')+'</div></fieldset>'+
    '<div class="form-grid three">'+attributes.map(attr=>number(attr,attr,actor?.attr[attr]??0,-300,300)).join('')+'</div>'+
    '<p class="fine muted">Campos vazios usam as referências do Tier. Ajuste o que o bloco ou a mesa definir.</p>'+
    '<div class="form-grid two">'+number('DET máxima','det',actor?.det,0,100000,false)+number('Defesa','defense',actor?.defense,0,1000,false)+
    number('RD','rd',actor?.rd,0,1000,false)+number('Iniciativa','initiative',actor?.initiative,-300,1000,false)+'</div>'+
    note('Ataques e dano','attacks',actor?.attacks)+note('Poderes e configurações','powers',actor?.powers)+
    note('Habilidades, táticas e consequências','notes',actor?.notes,3000)+
    (actor?'<div class="form-grid two">'+number('DET atual','current',actor.current)+
      number('Condições marcadas','marked',actor.marked,0,10)+note('Status em cena','status',actor.status,300)+
      '<label class="checkbox"><input type="checkbox" name="ko"'+(actor.ko?' checked':'')+'> K.O.</label></div>':'');
}

function actorCard(actor,scenes) {
  const rules=actorRules(actor);
  const entry=publishedActors.find(item=>item.id===actor.source);
  const attrs=Object.entries(actor.attr).map(([name,value])=>name+' '+(value>=0?'+':'')+value).join(' · ');
  const act=(value,label,disabled=false)=>button(label,'editor-actor',null,'btn compact',
    'data-id="'+esc(actor.id)+'" data-value="'+value+'"'+(disabled?' disabled':''));
  const scene=scenes.find(scene=>scene.id===actor.scene);
  const windows=rules.extra?Array.from({length:actor.heroes},(_,i)=>act('extra-'+(i+1),'Fim do turno do Herói '+(i+1),actor.ko || !!(actor.extraUsed&(1<<i)))).join(''):'';
  return '<details class="manual-rule editor-card" data-disclosure="actor-'+esc(actor.id)+'" open><summary><strong>'+esc(actor.name)+'</strong></summary>'+
    '<p>'+esc([actor.kind==='legado'?'Legado':actor.classes.join(' · ')||'Ameaça','Tier '+actor.tier,scene?.title].filter(Boolean).join(' · '))+'</p>'+
    (entry?'<p>'+(actor.adapted?'Adaptação da ficha publicada · ':'Valores publicados · ')+link(entry)+'</p>':'')+
    '<dl class="combat-numbers">'+[['DET',actor.current+' / '+actor.det],['DEF',actor.defense],['RD',actor.rd],
      ['Iniciativa',actor.initiative],['Ações',actor.actions+' / '+rules.actions],['Condições',rules.boxes?actor.marked+' / '+rules.boxes:'—']]
      .map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>'+
    '<p>'+esc(attrs)+'</p>'+
    [actor.status,actor.ko?'K.O.':actor.current===0?'Vulnerável':'',actor.currentArea?'Área do Grupo · '+actor.currentArea:'',
      actor.temporary?actor.temporary+' G1 até o fim do próximo turno do Clone':'',actor.last].filter(Boolean).map(value=>'<p>'+esc(value)+'</p>').join('')+
    (actor.attacks?'<p><strong>Ataques</strong> '+esc(actor.attacks)+'</p>':'')+
    (actor.powers?'<p><strong>Poderes</strong> '+esc(actor.powers)+'</p>':'')+(actor.notes?'<p>'+esc(actor.notes)+'</p>':'')+
    '<div class="button-row">'+act('turn','Novo turno',actor.ko)+act('round','Nova Rodada')+act('action','Gastar 1 Ação',actor.ko||actor.actions<1)+
    act('block','Bloquear · '+(actor.defense+actor.attr.Resistência),actor.ko||actor.reaction||!actor.actions)+
    act('dodge','Esquivar · '+(actor.defense+actor.attr.Agilidade),actor.ko||actor.reaction||!actor.actions)+
    act('damage','Receber Dano',actor.ko)+act('edit','Editar')+act('reset','Reiniciar')+act('delete','Excluir')+'</div>'+
    (windows?'<details><summary>Ações fora do próprio turno</summary><div class="button-row">'+windows+'</div></details>':'')+'</details>';
}

export function publishedActorRows(query='') {
  const terms=slug(query).split('-').filter(Boolean);
  return publishedActors.filter(entry=>{
    const hint=entry.kind==='legado'?'Legado':entry.kind==='vilao'?'Vilão':'Ameaça';
    const text=slug([entry.name,'Tier '+entry.tier,hint,...entry.classes].join(' '));
    return terms.every(term=>text.includes(term));
  }).map(entry=>'<article class="manual-rule"><h4>'+esc(entry.name)+'</h4><p>'+esc([entry.kind==='legado'?'Legado':entry.classes.join(' · ')||'Ameaça',entry.tier&&'Tier '+entry.tier].filter(Boolean).join(' · '))+' · '+link(entry)+'</p>'+
    (entry.referenceOnly?'<p>'+esc(entry.notes)+'</p>':'<p>DET '+entry.det+' · DEF '+entry.defense+' · Iniciativa '+entry.initiative+'</p>'+
      button('Usar na mesa','editor-actor-book',null,'btn compact','data-id="'+entry.id+'"'))+'</article>').join('')||
    '<p>Nenhuma ficha encontrada.</p>';
}

export function rosterView(actors,scenes,undo) {
  return '<section id="fichas-do-editor" class="panel manual-chapter"><h3>Ameaças e Legados</h3>'+
    (undo?button('Desfazer alteração de ficha','undo','history','btn','data-scope="editorActors"'):'')+
    '<div class="manual-reference-grid">'+actors.map(actor=>actorCard(actor,scenes)).join('')+'</div>'+
    '<div class="button-row">'+button('Criar ficha do Editor','editor-actor-new',null,'btn primary')+
    '<a class="btn" href="#resolver-na-mesa">Resolver uma rolagem</a></div>'+
    '<details data-disclosure="actor-catalog"><summary>Consultas e fichas publicadas</summary>'+
    '<label class="field">Buscar por nome, Tier ou papel<input id="actor-query" type="search"></label>'+
    '<div id="actor-catalog" class="manual-reference-grid">'+publishedActorRows()+'</div></details></section>';
}
