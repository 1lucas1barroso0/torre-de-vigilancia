import {originById,powers,tierOrder} from './entropy-data.mjs';
import {originEffects} from './origin-play.mjs';
import {button,esc,options,section} from './ui.mjs';

export function originPanel(sheet,stats){
  const s=sheet.scene.environment;
  const toggle=(key,title)=>'<label class="checkbox"><input type="checkbox" data-environment="'+key+'" '+(s[key]?'checked':'')+'> '+esc(title)+'</label>';
  const action=(key,title)=>button(title,'origin-action',null,'btn compact','data-id="'+key+'"');
  const form=(id,body,label)=>'<form data-origin-form="'+id+'">'+body+'<button class="btn" type="submit">'+label+'</button></form>';
  let content='';
  switch(sheet.origin){
    case 'amazona':
      content='<label class="field">Irmandade · maior Tier entre as outras Amazonas neste Local<select data-environment="sister">'+options(tierOrder,s.sister,'Nenhuma outra Amazona')+'</select></label>';break;
    case 'atlante': content=toggle('submerged','Estou submerso');break;
    case 'mitico': content=toggle('lost','Perdi a conexão com '+sheet.mythicSource);break;
    case 'thanagariano': content=toggle('broken','Minhas asas foram destruídas');break;
    case 'kryptoniano':
      content=toggle('green','Exposição a kryptonita verde')+toggle('red','Sob sol vermelho')+toggle('dark','Cena longe do sol amarelo')+
        (s.drain?action('restore','Carga solar recuperada'):'');break;
    case 'marciano': content=toggle('fire','Fogo em alcance Próximo')+(s.fire?'<p>Não se aproxime da fonte de medo. Indique quando agir contra ela na rolagem.</p>':'');break;
    case 'tamaraneano':
      content=(s.rounds<3?toggle('deprived','Escuridão total, submersão sem luz ou frio de zero absoluto')+'<small>Use Nova Rodada ao concluir cada Rodada nessas condições.</small>':'')+
        (sheet.scene.sceneUses.includes('emotion')?'<p>Empatia Volátil já usada nesta Cena.</p>':toggle('emotion','Empatia Volátil · agir por emoção intensa'))+
        form('language','<label class="field">Assimilação Tátil · idioma nativo da criatura tocada<input name="language" maxlength="80" required placeholder="Contato pele a pele"></label>','Assimilar · 1 Ação');break;
    case 'clone':
      if(s.damage) content=action('damage','Sofrer '+s.damage+' de Dano sem RD')+
        form('power','<label class="field">Ou marque uma Condição. Qual Superpoder o Editor concedeu?<select name="key" required>'+
          options(powers.filter(p=>p.group==='Superpoder'&&p.id!=='forca-de-aceleracao'&&!stats.powerGrade(p.id)),'','Escolha o Superpoder')+'</select></label><label class="field">Grau definido pelo Editor<select name="grade" required disabled><option value="">Escolha o Poder primeiro</option></select></label>','Marcar Condição e receber Poder');
      else if(s.tests) content=form('resist','<label class="field">Saiu 1 no d20. Qual a Tensão definida pelo Editor?<input type="number" name="target" required></label>','Testar Resistência');
      else content=action('external','Tirei 1 em um d20 fora da Torre');break;
  }
  if(!content) return '';
  return section(originById[sheet.origin].name,'',content+originEffects(sheet).map(x=>'<p class="rule-hint">'+esc(x)+'</p>').join(''),'orbit');
}
