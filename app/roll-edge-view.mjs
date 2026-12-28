import { edgeInstruction, edgeLabel, settleEdges } from './roll-edges.mjs';
import { esc } from './ui.mjs';

export function edgeFields(prefix='roll',title='Vantagens e Desvantagens',fromSheet=true) {
  return '<fieldset class="edge-sources"><legend>'+title+'</legend>'+
    '<div class="form-grid two">'+['advantage','disadvantage'].map((name,index)=>
      '<label class="field">'+(index?'Desvantagens da situação':'Vantagens da situação')+
      '<textarea name="'+prefix+'-'+name+'" rows="2" maxlength="1800" placeholder="'+(index?'Ex. Cobertura inimiga':'Ex. Ajuda de um aliado')+'"></textarea></label>').join('')+
    '</div><p class="fine muted">Escreva uma fonte por linha. '+(fromSheet?'As fontes da ficha entram automaticamente quando se aplicam.':'Inclua todas as fontes desta rolagem.')+'</p>'+
    '<div class="rule-hint" data-edges="'+prefix+'" aria-live="polite"></div></fieldset>';
}

export function edgeResult(result, die='d20',instruction=edgeInstruction(result,die)) {
  const {advantages,disadvantages,excluded,canceled}=result;
  return '<p><strong>'+esc(instruction)+'</strong></p>'+
    (advantages.length||disadvantages.length?'<p>'+advantages.length+' '+(advantages.length===1?'Vantagem':'Vantagens')+
      ' · '+disadvantages.length+' '+(disadvantages.length===1?'Desvantagem':'Desvantagens')+
      (canceled?' · '+canceled+(canceled===1?' par cancelado':' pares cancelados'):'')+'</p>':'')+
    (advantages.length?'<p>Vantagens · '+advantages.map(item=>esc(edgeLabel(item))).join(', ')+'</p>':'')+
    (disadvantages.length?'<p>Desvantagens · '+disadvantages.map(item=>esc(edgeLabel(item))).join(', ')+'</p>':'')+
    excluded.map(item=>'<p>'+esc(edgeLabel(item))+' · '+esc(item.reason)+'</p>').join('');
}

export function showEdges(form,prefix,result=settleEdges(),die='d20',instruction) {
  const block=form.querySelector('[data-edges="'+prefix+'"]');
  const content=edgeResult(result,die,instruction);
  if (block&&block.innerHTML!==content) block.innerHTML=content;
}
